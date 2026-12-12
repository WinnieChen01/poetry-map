import { createHash } from "node:crypto";

/** Hash the exact normalized content we store, never the file name. */
export function imageSourceHash(bytes: Uint8Array): string {
  return createHash("sha256").update(bytes).digest("hex");
}
export function needsImageDescription(value: string | null | undefined): boolean {
  return !value?.trim() || /^(uploaded photo|uploaded image)$/i.test(value.trim());
}
export function normalizeImageDescription(value: string): string {
  const text = value.replace(/\s+/g, " ").trim();
  if (!text || needsImageDescription(text)) throw new Error("Image description was empty.");
  if (text.length <= 200) return text;
  return text.slice(0, 200).replace(/\s+\S*$/, "").trimEnd();
}
