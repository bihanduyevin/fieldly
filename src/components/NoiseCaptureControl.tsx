"use client";

import React, { useRef, useState } from "react";
import { Mic, Sliders, Square } from "lucide-react";
import { NoiseAnswer } from "@/lib/domain";
import { PcmEnergyMeter } from "@/lib/media";

export function NoiseCaptureControl({
  value,
  onChange,
}: {
  value?: NoiseAnswer;
  onChange: (next: NoiseAnswer) => void;
}) {
  const [tab, setTab] = useState<"phone" | "meter">(
    value?.method === "external_meter" ? "meter" : "phone"
  );
  const [duration, setDuration] = useState<30 | 60>(30);
  const [measuring, setMeasuring] = useState(false);
  const [remaining, setRemaining] = useState(0);
  const [error, setError] = useState<string | null>(null);

  // External meter state
  const [meterVal, setMeterVal] = useState(
    value?.method === "external_meter" ? String(value.value) : ""
  );
  const [meterDur, setMeterDur] = useState(
    value?.method === "external_meter" ? String(value.duration_s) : "60"
  );
  const [meterSource, setMeterSource] = useState(
    value?.method === "external_meter" ? value.source ?? "" : ""
  );
  const [calibration, setCalibration] = useState<"operator_reported" | "unknown">(
    value?.calibration === "operator_reported" ? "operator_reported" : "unknown"
  );

  const stopRef = useRef<(() => void) | null>(null);

  const startPhoneCapture = async () => {
    setError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setError("Browser microphone access unavailable. Enter an external meter reading instead.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          autoGainControl: false,
          echoCancellation: false,
          noiseSuppression: false,
        },
      });
      const ctx = new AudioContext();
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 2048;
      source.connect(analyser);

      const meter = new PcmEnergyMeter();
      const buf = new Float32Array(analyser.fftSize);
      const started = Date.now();
      setMeasuring(true);
      setRemaining(duration);

      const sampleTimer = window.setInterval(() => {
        analyser.getFloatTimeDomainData(buf);
        meter.addFloat32(buf);
        const elapsed = (Date.now() - started) / 1000;
        const left = Math.max(0, Math.ceil(duration - elapsed));
        setRemaining(left);
        if (elapsed >= duration) {
          cleanup();
          const db = meter.relativeDbfs;
          if (db === null || !Number.isFinite(db)) {
            setError("No usable microphone signal detected. Retry or use an external meter.");
          } else {
            onChange({
              value: Number(Math.min(0, db).toFixed(1)),
              duration_s: duration,
              device_model: navigator.userAgent.slice(0, 80) || "Web browser",
              method: "microphone_relative",
              units: "dBFS",
              calibration: "uncalibrated",
            });
          }
        }
      }, 150);

      const cleanup = () => {
        window.clearInterval(sampleTimer);
        stream.getTracks().forEach((t) => t.stop());
        void ctx.close();
        setMeasuring(false);
        stopRef.current = null;
      };

      stopRef.current = () => {
        cleanup();
        setError("Measurement canceled. Existing draft preserved.");
      };
    } catch {
      setError("Microphone permission denied. Allow microphone access or enter an external meter reading.");
    }
  };

  const saveExternalMeter = () => {
    const num = Number(meterVal);
    const dur = Number(meterDur);
    if (!Number.isFinite(num) || num < 0 || num > 160) {
      setError("Enter a valid sound level in dB(A) (0–160).");
      return;
    }
    if (!Number.isFinite(dur) || dur < 1 || dur > 86400) {
      setError("Enter a duration between 1 and 86,400 seconds.");
      return;
    }
    if (!meterSource.trim()) {
      setError("Enter the meter model or source name.");
      return;
    }
    setError(null);
    onChange({
      value: Number(num.toFixed(1)),
      duration_s: Math.round(dur),
      device_model: "External Sound Level Meter",
      method: "external_meter",
      units: "dB(A)",
      calibration,
      source: meterSource.trim(),
    });
  };

  return (
    <div className="space-y-3">
      {value && (
        <div className="rounded-2xl bg-[var(--status-verified-bg)] text-[var(--status-verified-text)] px-4 py-3 text-xs font-semibold">
          Saved reading: {value.value} {value.units} · {value.duration_s}s (
          {value.method === "microphone_relative"
            ? "Phone microphone · uncalibrated relative dBFS"
            : `External meter · ${value.source} (${value.calibration})`}
          )
        </div>
      )}

      <div className="inline-flex rounded-full bg-[var(--bg-surface-muted)] p-1 border border-[var(--border-subtle)]">
        <button
          type="button"
          onClick={() => setTab("phone")}
          className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold ${
            tab === "phone" ? "bg-[var(--accent-pill)] text-[var(--bg-surface)]" : "text-[var(--text-secondary)]"
          }`}
        >
          <Mic className="h-3.5 w-3.5" />
          Phone (dBFS)
        </button>
        <button
          type="button"
          onClick={() => setTab("meter")}
          className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold ${
            tab === "meter" ? "bg-[var(--accent-pill)] text-[var(--bg-surface)]" : "text-[var(--text-secondary)]"
          }`}
        >
          <Sliders className="h-3.5 w-3.5" />
          External meter dB(A)
        </button>
      </div>

      {error && (
        <p role="alert" className="text-xs font-medium text-red-600">
          {error}
        </p>
      )}

      {tab === "phone" ? (
        <div className="rounded-2xl border border-[var(--border-subtle)] p-4 space-y-3">
          <p className="text-xs text-[var(--text-secondary)]">
            Computes uncalibrated relative dBFS from live PCM energy. Raw audio is never saved or uploaded.
          </p>
          <div className="flex items-center gap-2">
            {([30, 60] as const).map((sec) => (
              <button
                key={sec}
                type="button"
                disabled={measuring}
                onClick={() => setDuration(sec)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold border ${
                  duration === sec
                    ? "bg-[var(--bg-soft-blue)] border-[var(--accent-blue)] text-[var(--text-primary)]"
                    : "border-[var(--border-subtle)] text-[var(--text-secondary)]"
                }`}
              >
                {sec}s window
              </button>
            ))}
          </div>
          {measuring ? (
            <button
              type="button"
              onClick={() => stopRef.current?.()}
              className="inline-flex items-center gap-2 rounded-full bg-red-600 px-5 py-2.5 text-xs font-semibold text-white"
            >
              <Square className="h-3.5 w-3.5" />
              Measuring… {remaining}s remaining (Cancel)
            </button>
          ) : (
            <button
              type="button"
              onClick={() => void startPhoneCapture()}
              className="fieldly-pill-btn px-5 py-2.5 text-xs"
            >
              <Mic className="h-3.5 w-3.5" />
              Start {duration}s measurement
            </button>
          )}
        </div>
      ) : (
        <div className="rounded-2xl border border-[var(--border-subtle)] p-4 space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                Reading dB(A)
              </label>
              <input
                type="number"
                step="0.1"
                value={meterVal}
                onChange={(e) => setMeterVal(e.target.value)}
                placeholder="65.2"
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                Duration (s)
              </label>
              <input
                type="number"
                value={meterDur}
                onChange={(e) => setMeterDur(e.target.value)}
                placeholder="60"
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
              Meter model or source
            </label>
            <input
              type="text"
              value={meterSource}
              onChange={(e) => setMeterSource(e.target.value)}
              placeholder="e.g. Extech 407730 Class 2"
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-3 py-2 text-sm"
            />
          </div>
          <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
            <input
              type="checkbox"
              checked={calibration === "operator_reported"}
              onChange={(e) =>
                setCalibration(e.target.checked ? "operator_reported" : "unknown")
              }
              className="accent-[#111318]"
            />
            Operator confirms meter calibration status
          </label>
          <button
            type="button"
            onClick={saveExternalMeter}
            className="fieldly-pill-btn px-5 py-2 text-xs"
          >
            Save meter reading
          </button>
        </div>
      )}
    </div>
  );
}
