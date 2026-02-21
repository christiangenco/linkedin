import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PKG_ROOT = path.resolve(__dirname, "..");

dotenv.config({ path: path.join(PKG_ROOT, ".env") });

export const LINKEDIN_VERSION = "202503";

export interface Config {
  clientId: string;
  clientSecret: string;
  accessToken?: string;
  refreshToken?: string;
  personId?: string;
}

export function getConfig(): Config {
  const clientId = process.env.LINKEDIN_CLIENT_ID;
  const clientSecret = process.env.LINKEDIN_CLIENT_SECRET;
  if (!clientId) throw new Error("LINKEDIN_CLIENT_ID is required in .env");
  if (!clientSecret) throw new Error("LINKEDIN_CLIENT_SECRET is required in .env");
  return {
    clientId,
    clientSecret,
    accessToken: process.env.LINKEDIN_ACCESS_TOKEN || undefined,
    refreshToken: process.env.LINKEDIN_REFRESH_TOKEN || undefined,
    personId: process.env.LINKEDIN_PERSON_ID || undefined,
  };
}

export function requireAccessToken(): string {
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
