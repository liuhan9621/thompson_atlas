const rawBasePath = (process.env.NEXT_PUBLIC_BASE_PATH ?? "").trim();

export const BASE_PATH =
  rawBasePath && rawBasePath !== "/" ? rawBasePath.replace(/\/+$/, "") : "";

export const GITHUB_REPO =
  (process.env.NEXT_PUBLIC_GITHUB_REPO ?? "liuhan9621/thompson_atlas").trim();

export const GITHUB_REPO_URL = `https://github.com/${GITHUB_REPO}`;
export const GITHUB_ISSUES_URL = `${GITHUB_REPO_URL}/issues`;

export function assetPath(path: string): string {
  const normalized = path.startsWith("/") ? path : `/${path}`;
  return `${BASE_PATH}${normalized}`;
}
