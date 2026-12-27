/** Public offer artwork from the existing typed projection. Never fabricate a product photo. */
export function offerArtwork(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const source = value.trim();
  if (!source || /[\\\x00-\x1f]/u.test(source)) return null;
  if (source.startsWith("/") && !source.startsWith("//")) return source;
  try {
    const url = new URL(source);
    return url.protocol === "https:" && !url.username && !url.password ? source : null;
  } catch { return null; }
}
