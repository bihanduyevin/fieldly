// Client-side media sanitization, WAV encoding, and uncalibrated relative dBFS PCM energy calculation

export const INTERVIEW_SAMPLE_RATE = 16000;
export const INTERVIEW_MAX_SECONDS = 90;

/**
 * Strips EXIF metadata and rescales an image file into a clean JPEG Blob (max 1600px, quality 0.84).
 */
export async function sanitizeImageToJpeg(file: Blob, maxDimension = 1600): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxDimension / Math.max(bitmap.width, bitmap.height));
  const width = Math.max(1, Math.round(bitmap.width * scale));
  const height = Math.max(1, Math.round(bitmap.height * scale));

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D context unavailable.");
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();

  return await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) reject(new Error("Could not encode JPEG."));
        else resolve(blob);
      },
      "image/jpeg",
      0.84
    );
  });
}

/**
 * Computes uncalibrated relative dBFS from Float32 PCM samples:
 * 10 * log10(mean(sample^2)). Never claims calibrated dB(A) or LAeq.
 */
export class PcmEnergyMeter {
  public samples = 0;
  private squares = 0;

  addFloat32(chunk: Float32Array): void {
    for (let i = 0; i < chunk.length; i++) {
      const s = chunk[i];
      this.squares += s * s;
      this.samples++;
    }
  }

  get relativeDbfs(): number | null {
    if (this.samples === 0 || this.squares === 0) return null;
    return 10 * Math.log10(this.squares / this.samples);
  }
}

/**
 * Encodes Float32 mono audio samples into a standard 16-bit PCM WAV Blob.
 */
export function encodeMonoWav(samples: Float32Array, sampleRate = INTERVIEW_SAMPLE_RATE): Blob {
  const dataBytes = samples.length * 2;
  const buffer = new ArrayBuffer(44 + dataBytes);
  const view = new DataView(buffer);

  const writeStr = (offset: number, value: string) => {
    for (let i = 0; i < value.length; i++) {
      view.setUint8(offset + i, value.charCodeAt(i));
    }
  };

  writeStr(0, "RIFF");
  view.setUint32(4, 36 + dataBytes, true);
  writeStr(8, "WAVE");
  writeStr(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // Mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, "data");
  view.setUint32(40, dataBytes, true);

  let offset = 44;
  for (let i = 0; i < samples.length; i++) {
    const clamped = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(offset, clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff, true);
    offset += 2;
  }

  return new Blob([buffer], { type: "audio/wav" });
}
