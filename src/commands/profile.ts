import { requireAccessToken, updateEnvVar } from "../config.js";

export async function showProfile(save: boolean): Promise<void> {
  const token = requireAccessToken();
  const res = await fetch("https://api.linkedin.com/v2/userinfo", {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) { console.error(`Error: HTTP ${res.status} ${res.statusText}`); process.exit(1); }
  const profile = (await res.json()) as Record<string, unknown>;
  console.log(`Name:      ${profile.name || "unknown"}`);
  console.log(`Email:     ${profile.email || "unknown"}`);
  console.log(`Person ID: ${profile.sub || "unknown"}`);
  if (save && profile.sub) {
    updateEnvVar("LINKEDIN_PERSON_ID", profile.sub as string);
    console.log(`\n✅ Saved LINKEDIN_PERSON_ID=${profile.sub} to .env`);
  }
}
