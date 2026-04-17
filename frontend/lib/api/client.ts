import { getFrontendConfig } from "@/lib/config";

export function buildApiUrl(path: string): string {
  const { apiBaseUrl } = getFrontendConfig();
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;

  return `${apiBaseUrl}${normalizedPath}`;
}
