import { NextResponse } from "next/server";
import { z } from "zod";
import {
  createSupabaseServerClient,
  createSupabaseServiceClient,
} from "@/lib/supabase/server";

const deleteBodySchema = z.object({
  projectId: z.string().uuid(),
  surveyId: z.string().uuid().optional().nullable(),
  confirmationName: z.string().min(1).max(200),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = deleteBodySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid deletion request payload." },
        { status: 400 }
      );
    }

    const supabase = await createSupabaseServerClient();
    if (!supabase) {
      return NextResponse.json(
        { error: "Supabase backend is not configured on this server." },
        { status: 503 }
      );
    }

    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }

    const { projectId, surveyId, confirmationName } = parsed.data;

    // Server-enforced authorization & exact-name validation inside Postgres RPC
    const { data, error } = await supabase.rpc("fl_delete_permanently", {
      p_project_id: projectId,
      p_confirmation_name: confirmationName,
      p_survey_id: surveyId ?? null,
    });

    if (error) {
      const status = error.code === "42501" ? 403 : 400;
      return NextResponse.json({ error: error.message }, { status });
    }

    // Best-effort storage cleanup using server-only service key if configured
    const cleanupItems = (data?.storage_cleanup ?? []) as Array<{
      bucket: string;
      path: string;
    }>;
    let storageCleanupCount = 0;
    const storageWarnings: string[] = [];

    if (cleanupItems.length > 0) {
      const service = createSupabaseServiceClient();
      if (service) {
        const byBucket = new Map<string, string[]>();
        for (const item of cleanupItems) {
          const list = byBucket.get(item.bucket) ?? [];
          list.push(item.path);
          byBucket.set(item.bucket, list);
        }
        for (const [bucket, paths] of byBucket.entries()) {
          const { error: rmErr } = await service.storage.from(bucket).remove(paths);
          if (rmErr) {
            storageWarnings.push(`Could not remove ${paths.length} objects from ${bucket}: ${rmErr.message}`);
          } else {
            storageCleanupCount += paths.length;
          }
        }
      } else {
        storageWarnings.push(
          "Database records were removed, but SUPABASE_SERVICE_ROLE_KEY is not set for automatic storage object cleanup."
        );
      }
    }

    return NextResponse.json({
      deleted: true,
      storageCleanupCount,
      storageWarnings,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Deletion failed." },
      { status: 500 }
    );
  }
}
