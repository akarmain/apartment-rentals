import { loadEnvConfig } from "@next/env";
import type { NextConfig } from "next";
import fs from "node:fs";
import path from "node:path";

const cwd = process.cwd();
const envRoot = path.basename(cwd) === "frontend" ? path.resolve(cwd, "..") : cwd;
const rootEnv = readPublicRootEnv(envRoot);

loadEnvConfig(envRoot);

const nextConfig: NextConfig = {
  env: {
    NEXT_PUBLIC_API_BASE_URL: publicEnvValue(
      "NEXT_PUBLIC_API_BASE_URL",
      "http://localhost:8000/api",
    ),
    NEXT_PUBLIC_YANDEX_MAPS_API_KEY: publicEnvValue("NEXT_PUBLIC_YANDEX_MAPS_API_KEY", ""),
  },
};

export default nextConfig;

function readPublicRootEnv(root: string) {
  const envFile = path.join(root, ".env");
  const values: Record<string, string> = {};

  if (!fs.existsSync(envFile)) {
    return values;
  }

  for (const line of fs.readFileSync(envFile, "utf8").split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;

    const separatorIndex = trimmed.indexOf("=");
    if (separatorIndex === -1) continue;

    const key = trimmed.slice(0, separatorIndex).trim();
    if (!key.startsWith("NEXT_PUBLIC_")) continue;

    values[key] = stripEnvQuotes(trimmed.slice(separatorIndex + 1).trim());
  }

  return values;
}

function stripEnvQuotes(value: string) {
  if (
    (value.startsWith('"') && value.endsWith('"')) ||
    (value.startsWith("'") && value.endsWith("'"))
  ) {
    return value.slice(1, -1);
  }
  return value;
}

function publicEnvValue(key: string, fallback: string) {
  return process.env[key]?.trim() || rootEnv[key] || fallback;
}
