/**
 * Creator Studio — Fish Audio voice-clone records (Programme S2).
 *
 * One row per clone per user in `public.fish_cloned_voices`. The
 * Fish model itself lives in the OWNER's Fish account (the worker
 * key is his; visibility is always private); this table only maps a
 * user to their clone ids so the Studio can list, preview,
 * generate with and delete them. The audio sample itself is never
 * stored — it goes to Fish once at creation and then is gone.
 *
 * Storage pattern follows social_accounts: RLS is enabled with NO
 * user policies (service-role only; ownership is enforced here in
 * the API layer by filtering every query on user_id).
 *
 * The table is created by supabase/migrations/
 * 20261202000001_fish_cloned_voices.sql, applied by the owner in
 * the Supabase SQL editor. Until it exists every helper throws
 * FishCloneStorageError('missing_table') and the clone route fails
 * honestly instead of creating an orphaned Fish model.
 */

import type { SupabaseClient } from "@supabase/supabase-js";

export const FISH_CLONE_MAX_PER_USER = 3;

export const FISH_CLONE_TABLE = "fish_cloned_voices";

export type FishCloneState = "created" | "trained" | "failed";

export type FishCloneSampleLanguage = "en" | "hi";

export interface ClonedVoiceRecord {
  id: string;
  user_id: string;
  fish_voice_id: string;
  title: string;
  state: FishCloneState;
  sample_language: FishCloneSampleLanguage;
  created_at: string;
}

export class FishCloneStorageError extends Error {
  constructor(
    public readonly code: "missing_table" | "unavailable",
    message: string
  ) {
    super(message);
    this.name = "FishCloneStorageError";
  }
}

function mapStorageError(
  err: { code?: string; message?: string } | null
): FishCloneStorageError {
  // 42P01 undefined_table — the migration has not been applied yet.
  if (err?.code === "42P01") {
    return new FishCloneStorageError(
      "missing_table",
      "The cloned-voices table has not been created yet."
    );
  }
  return new FishCloneStorageError(
    "unavailable",
    err?.message ?? "The cloned-voices store could not be reached."
  );
}

function isCloneState(value: unknown): value is FishCloneState {
  return value === "created" || value === "trained" || value === "failed";
}

function normalizeRecord(row: Record<string, unknown>): ClonedVoiceRecord {
  return {
    id: String(row["id"] ?? ""),
    user_id: String(row["user_id"] ?? ""),
    fish_voice_id: String(row["fish_voice_id"] ?? ""),
    title: String(row["title"] ?? ""),
    state: isCloneState(row["state"]) ? row["state"] : "created",
    sample_language: row["sample_language"] === "hi" ? "hi" : "en",
    created_at: String(row["created_at"] ?? ""),
  };
}

export async function listClonedVoices(
  db: SupabaseClient,
  userId: string
): Promise<ClonedVoiceRecord[]> {
  const { data, error } = await db
    .from(FISH_CLONE_TABLE)
    .select("id, user_id, fish_voice_id, title, state, sample_language, created_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });
  if (error) throw mapStorageError(error);
  return (data ?? []).map((row) =>
    normalizeRecord(row as Record<string, unknown>)
  );
}

export async function countClonedVoices(
  db: SupabaseClient,
  userId: string
): Promise<number> {
  const { count, error } = await db
    .from(FISH_CLONE_TABLE)
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId);
  if (error) throw mapStorageError(error);
  return count ?? 0;
}

export async function getClonedVoice(
  db: SupabaseClient,
  userId: string,
  fishVoiceId: string
): Promise<ClonedVoiceRecord | null> {
  const { data, error } = await db
    .from(FISH_CLONE_TABLE)
    .select("id, user_id, fish_voice_id, title, state, sample_language, created_at")
    .eq("user_id", userId)
    .eq("fish_voice_id", fishVoiceId)
    .maybeSingle();
  if (error) throw mapStorageError(error);
  if (!data) return null;
  return normalizeRecord(data as Record<string, unknown>);
}

export async function insertClonedVoice(
  db: SupabaseClient,
  row: {
    user_id: string;
    fish_voice_id: string;
    title: string;
    state: FishCloneState;
    sample_language: FishCloneSampleLanguage;
  }
): Promise<ClonedVoiceRecord> {
  const { data, error } = await db
    .from(FISH_CLONE_TABLE)
    .insert(row)
    .select("id, user_id, fish_voice_id, title, state, sample_language, created_at")
    .single();
  if (error) throw mapStorageError(error);
  if (!data) {
    throw new FishCloneStorageError(
      "unavailable",
      "The cloned voice could not be saved."
    );
  }
  return normalizeRecord(data as Record<string, unknown>);
}

export async function updateClonedVoiceState(
  db: SupabaseClient,
  userId: string,
  fishVoiceId: string,
  state: FishCloneState
): Promise<void> {
  const { error } = await db
    .from(FISH_CLONE_TABLE)
    .update({ state })
    .eq("user_id", userId)
    .eq("fish_voice_id", fishVoiceId);
  if (error) throw mapStorageError(error);
}

export async function deleteClonedVoice(
  db: SupabaseClient,
  userId: string,
  fishVoiceId: string
): Promise<void> {
  const { error } = await db
    .from(FISH_CLONE_TABLE)
    .delete()
    .eq("user_id", userId)
    .eq("fish_voice_id", fishVoiceId);
  if (error) throw mapStorageError(error);
}
