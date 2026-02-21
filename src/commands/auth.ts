import http from "node:http";
import { getConfig, updateEnvVar } from "../config.js";
import open from "open";

const REDIRECT_URI = "http://localhost:3457/callback";
const SCOPES = "openid profile email w_member_social";

export async function runAuth(): Promise<void> {
  const config = getConfig();
  const authUrl =
    `https://www.linkedin.com/oauth/v2/authorization?` +
    `response_type=code` +
    `&client_id=${config.clientId}` +
    `&redirect_uri=${encodeURIComponent(REDIRECT_URI)}` +
    `&scope=${encodeURIComponent(SCOPES)}` +
    `&state=${Math.random().toString(36).substring(7)}`;

  const server = http.createServer(async (req, res) => {
    const url = new URL(req.url || "/", "http://localhost:3457");
    if (url.pathname !== "/callback") { res.writeHead(404); res.end("Not found"); return; }

    const code = url.searchParams.get("code");
    const error = url.searchParams.get("error");
    const errorDescription = url.searchParams.get("error_description");

    if (error || !code) {
      const msg = errorDescription || error || "No authorization code received";
      res.writeHead(400, { "Content-Type": "text/html" });
      res.end(`<h1>Error</h1><p>${msg}</p>`);
      console.error("Error:", msg);
      server.close(); process.exit(1);
    }

    try {
      const tokenRes = await fetch("https://www.linkedin.com/oauth/v2/accessToken", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          grant_type: "authorization_code",
          code,
          client_id: config.clientId,
          client_secret: config.clientSecret,
          redirect_uri: REDIRECT_URI,
        }),
      });
      const tokenData = (await tokenRes.json()) as Record<string, unknown>;
      if (tokenData.error) throw new Error((tokenData.error_description as string) || (tokenData.error as string));

      const accessToken = tokenData.access_token as string;
      const expiresIn = tokenData.expires_in as number;
      const refreshToken = tokenData.refresh_token as string | undefined;

      updateEnvVar("LINKEDIN_ACCESS_TOKEN", accessToken);
      if (refreshToken) updateEnvVar("LINKEDIN_REFRESH_TOKEN", refreshToken);

      const profileRes = await fetch("https://api.linkedin.com/v2/userinfo", {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      const profile = (await profileRes.json()) as Record<string, unknown>;
      if (profile.sub) {
        updateEnvVar("LINKEDIN_PERSON_ID", profile.sub as string);
        console.log(`👤 Person ID: ${profile.sub}`);
        console.log(`   Name: ${profile.name || "unknown"}`);
      }

      const daysLeft = Math.round(expiresIn / 86400);
      console.log(`✅ Access token saved to .env (expires in ${daysLeft} days)`);
      if (refreshToken) console.log("✅ Refresh token saved to .env");

      res.writeHead(200, { "Content-Type": "text/html" });
      res.end("<h1>Success!</h1><p>LinkedIn authenticated. You can close this tab.</p>");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error("Error:", msg);
      res.writeHead(500, { "Content-Type": "text/html" });
      res.end(`<h1>Error</h1><p>${msg}</p>`);
    } finally {
      server.close();
    }
  });

  server.listen(3457, () => {
    console.log("Opening browser for LinkedIn login...");
    console.log(`If it doesn't open, visit:\n${authUrl}\n`);
    open(authUrl);
  });
}

export async function refreshAuth(): Promise<void> {
  const config = getConfig();
  if (!config.refreshToken) {
    console.error("Error: No refresh token. Run `linkedin auth` to authenticate.");
    process.exit(1);
  }
  const tokenRes = await fetch("https://www.linkedin.com/oauth/v2/accessToken", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "refresh_token",
      refresh_token: config.refreshToken,
      client_id: config.clientId,
      client_secret: config.clientSecret,
    }),
  });
  const tokenData = (await tokenRes.json()) as Record<string, unknown>;
  if (tokenData.error) {
    console.error("Error:", (tokenData.error_description as string) || (tokenData.error as string));
    process.exit(1);
  }
  const accessToken = tokenData.access_token as string;
  const expiresIn = tokenData.expires_in as number;
  const newRefreshToken = tokenData.refresh_token as string | undefined;
  updateEnvVar("LINKEDIN_ACCESS_TOKEN", accessToken);
  if (newRefreshToken) updateEnvVar("LINKEDIN_REFRESH_TOKEN", newRefreshToken);
  console.log(`✅ Token refreshed (expires in ${Math.round(expiresIn / 86400)} days)`);
}

export async function authStatus(): Promise<void> {
  const config = getConfig();
  if (!config.accessToken) { console.error("No access token set. Run `linkedin auth` first."); process.exit(1); }
  const res = await fetch("https://api.linkedin.com/v2/userinfo", {
    headers: { Authorization: `Bearer ${config.accessToken}` },
  });
  if (!res.ok) {
    if (res.status === 401) {
      console.log("❌ Token is expired or invalid.");
      console.log(config.refreshToken ? "   Run `linkedin auth refresh` to refresh it." : "   Run `linkedin auth` to re-authenticate.");
    } else { console.error(`Error: HTTP ${res.status} ${res.statusText}`); }
    process.exit(1);
  }
  const profile = (await res.json()) as Record<string, unknown>;
  console.log("✅ Token is valid");
  console.log(`   Name:  ${profile.name || "unknown"}`);
  console.log(`   Email: ${profile.email || "unknown"}`);
  console.log(`   Sub:   ${profile.sub || "unknown"}`);
}
