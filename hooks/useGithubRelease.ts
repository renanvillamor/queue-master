import { GITHUB_OWNER, GITHUB_REPO } from "@/app.constants";
import { compareVersions } from "@/shared/version";
import Constants from "expo-constants";
import { useCallback, useEffect, useState } from "react";

const API_BASE = `https://api.github.com/repos/${GITHUB_OWNER}/${GITHUB_REPO}`;
export const RELEASES_PAGE = `https://github.com/${GITHUB_OWNER}/${GITHUB_REPO}/releases`;

export type ReleaseStatus =
  | "loading"
  | "up-to-date"
  | "update-available"
  | "no-release"
  | "error";

export interface LatestRelease {
  version: string;
  name: string;
  notes: string;
  publishedAt: string;
  pageUrl: string;
  /** Direct download URL of the first .apk asset, if the release has one. */
  apkUrl?: string;
}

export const currentAppVersion: string =
  Constants?.expoConfig?.version ?? "1.0.0";

async function fetchLatestRelease(signal: AbortSignal): Promise<LatestRelease | null> {
  const res = await fetch(`${API_BASE}/releases/latest`, {
    headers: { Accept: "application/vnd.github+json" },
    signal,
  });
  // 404: repo has no published (non-draft, non-prerelease) release, or is private.
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`GitHub responded ${res.status}`);
  const data = await res.json();
  const apk = (data.assets ?? []).find((a: any) =>
    String(a?.name ?? "").toLowerCase().endsWith(".apk")
  );
  return {
    version: String(data.tag_name ?? "").replace(/^v/i, ""),
    name: data.name || data.tag_name,
    notes: data.body ?? "",
    publishedAt: data.published_at ?? "",
    pageUrl: data.html_url ?? RELEASES_PAGE,
    apkUrl: apk?.browser_download_url,
  };
}

export function useGithubRelease() {
  const [status, setStatus] = useState<ReleaseStatus>("loading");
  const [latest, setLatest] = useState<LatestRelease | null>(null);
  const [nonce, setNonce] = useState(0);

  useEffect(() => {
    let cancelled = false;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);
    setStatus("loading");
    fetchLatestRelease(controller.signal)
      .then((release) => {
        if (cancelled) return;
        setLatest(release);
        if (!release) setStatus("no-release");
        else
          setStatus(
            compareVersions(release.version, currentAppVersion) > 0
              ? "update-available"
              : "up-to-date"
          );
      })
      .catch(() => {
        if (!cancelled) setStatus("error");
      })
      .finally(() => clearTimeout(timeout));
    return () => {
      cancelled = true;
      clearTimeout(timeout);
      controller.abort();
    };
  }, [nonce]);

  const refresh = useCallback(() => setNonce((n) => n + 1), []);

  return { status, latest, currentVersion: currentAppVersion, refresh };
}
