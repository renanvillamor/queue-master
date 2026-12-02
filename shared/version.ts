/** Strips a leading "v"/"V" and any pre-release/build suffix, e.g. "v1.2.3-beta" -> "1.2.3". */
export function normalizeVersion(version: string): string {
  return version.trim().replace(/^v/i, "").split(/[-+]/)[0];
}

/** Returns 1 if a > b, -1 if a < b, 0 if equal. Missing parts count as 0. */
export function compareVersions(a: string, b: string): number {
  const pa = normalizeVersion(a).split(".").map((n) => parseInt(n, 10) || 0);
  const pb = normalizeVersion(b).split(".").map((n) => parseInt(n, 10) || 0);
  const len = Math.max(pa.length, pb.length);
  for (let i = 0; i < len; i++) {
    const diff = (pa[i] ?? 0) - (pb[i] ?? 0);
    if (diff !== 0) return diff > 0 ? 1 : -1;
  }
  return 0;
}
