import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PKG_ROOT = path.resolve(__dirname, "..");

dotenv.config({ path: path.join(PKG_ROOT, ".env") });

export const LINKEDIN_VERSION = "202503";

export interface AppConfig {
  clientId: string;
  clientSecret: string;
  accessToken?: string;
  refreshToken?: string;
}

export interface Config {
  clientId: string;
  clientSecret: string;
  accessToken?: string;
  refreshToken?: string;
  personId?: string;
}

/** Which LinkedIn app to use */
export type AppRole = "writer" | "reader";

/**
 * Get config for a specific app role.
 * - "writer" = Genco Poster (Share on LinkedIn + Sign In) — for creating/deleting posts
 * - "reader" = Genco Reader (Community Management API) — for listing posts, reading engagement, comments
 * Falls back to writer credentials if reader is not configured.
 */
export function getAppConfig(role: AppRole): AppConfig {
  if (role === "reader") {
    const clientId = process.env.LINKEDIN_READER_CLIENT_ID;
    const clientSecret = process.env.LINKEDIN_READER_CLIENT_SECRET;
    if (clientId && clientSecret) {
      return {
        clientId,
        clientSecret,
        accessToken: process.env.LINKEDIN_READER_ACCESS_TOKEN || undefined,
        refreshToken: process.env.LINKEDIN_READER_REFRESH_TOKEN || undefined,
      };
    }
    // Fall back to writer if reader not configured
  }
  const clientId = process.env.LINKEDIN_CLIENT_ID;
  const clientSecret = process.env.LINKEDIN_CLIENT_SECRET;
  if (!clientId) throw new Error("LINKEDIN_CLIENT_ID is required in .env");
  if (!clientSecret) throw new Error("LINKEDIN_CLIENT_SECRET is required in .env");
  return {
    clientId,
    clientSecret,
    accessToken: process.env.LINKEDIN_ACCESS_TOKEN || undefined,
    refreshToken: process.env.LINKEDIN_REFRESH_TOKEN || undefined,
  };
}

export function getConfig(): Config {
  const app = getAppConfig("writer");
  return {
    ...app,
    personId: process.env.LINKEDIN_PERSON_ID || undefined,
  };
}

export function requireAccessToken(role: AppRole = "writer"): string {
  if (role === "reader") {
    const token = process.env.LINKEDIN_READER_ACCESS_TOKEN || process.env.LINKEDIN_ACCESS_TOKEN;
    if (!token) {
      console.error("Error: No access token set. Run `linkedin auth` or `linkedin auth reader` first.");
      process.exit(1);
    }
    return token;
  }
  const token = process.env.LINKEDIN_ACCESS_TOKEN;
  if (!token) {
    console.error("Error: LINKEDIN_ACCESS_TOKEN is not set. Run `linkedin auth` first.");
    process.exit(1);
  }
  return token;
}

export function requirePersonId(): string {
  const id = process.env.LINKEDIN_PERSON_ID;
  if (!id) {
    console.error("Error: LINKEDIN_PERSON_ID is not set. Run `linkedin profile --save` first.");
    process.exit(1);
  }
  return id;
}

export function envFilePath(): string {
  return path.join(PKG_ROOT, ".env");
}

export function updateEnvVar(key: string, value: string): void {
  const envPath = envFilePath();
  let content: string;
  try { content = fs.readFileSync(envPath, "utf-8"); } catch { content = ""; }
  const line = `${key}=${value}`;
  const regex = new RegExp(`^${key}=.*`, "m");
  if (regex.test(content)) {
    content = content.replace(regex, line);
  } else {
    content += (content.endsWith("\n") ? "" : "\n") + line + "\n";
  }
  fs.writeFileSync(envPath, content);
}
