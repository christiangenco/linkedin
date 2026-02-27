import http from "node:http";
import { getConfig, getAppConfig, updateEnvVar, type AppRole } from "../config.js";
import open from "open";

const REDIRECT_URI = "http://localhost:3457/callback";
const WRITER_SCOPES = "openid profile email w_member_social";
const READER_SCOPES = "r_organization_social w_member_social w_organization_social r_1st_connections_size openid profile email";

export async function runAuth(role: AppRole = "writer"): Promise<void> {
  const appConfig = getAppConfig(role);
  const scopes = role === "reader" ? READER_SCOPES : WRITER_SCOPES;
  const prefix = role === "reader" ? "LINKEDIN_READER" : "LINKEDIN";
  const label = role === "reader" ? "reader (Community Management API)" : "writer (Share on LinkedIn)";

  const authUrl =
    `https://www.linkedin.com/oauth/v2/authorization?` +
    `response_type=code` +
    `&client_id=${appConfig.clientId}` +
    `&redirect_uri=${encodeURIComponent(REDIRECT_URI)}` +
    `&scope=${encodeURIComponent(scopes)}` +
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
          client_id: appConfig.clientId,
          client_secret: appConfig.clientSecret,
          redirect_uri: REDIRECT_URI,
        }),
      });
      const tokenData = (await tokenRes.json()) as Record<string, unknown>;
      if (tokenData.error) throw new Error((tokenData.error_description as string) || (tokenData.error as string));

      const accessToken = tokenData.access_token as string;
      const expiresIn = tokenData.expires_in as number;
      const refreshToken = tokenData.refresh_token as string | undefined;

      updateEnvVar(`${prefix}_ACCESS_TOKEN`, accessToken);
      if (refreshToken) updateEnvVar(`${prefix}_REFRESH_TOKEN`, refreshToken);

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
      console.log(`✅ ${label} access token saved to .env (expires in ${daysLeft} days)`);
      if (refreshToken) console.log("✅ Refresh token saved to .env");

      res.writeHead(200, { "Content-Type": "text/html" });
      res.end(`<h1>Success!</h1><p>LinkedIn ${label} authenticated. You can close this tab.</p>`);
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
    console.log(`Authenticating ${label} app...`);
    console.log("Opening browser for LinkedIn login...");
    console.log(`If it doesn't open, visit:\n${authUrl}\n`);
    open(authUrl);
  });
}

export async function refreshAuth(role: AppRole = "writer"): Promise<void> {
  const appConfig = getAppConfig(role);
  const prefix = role === "reader" ? "LINKEDIN_READER" : "LINKEDIN";
  if (!appConfig.refreshToken) {
    console.error(`Error: No refresh token for ${role}. Run \`linkedin auth${role === "reader" ? " reader" : ""}\` to authenticate.`);
    process.exit(1);
  }
  const tokenRes = await fetch("https://www.linkedin.com/oauth/v2/accessToken", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "refresh_token",
      refresh_token: appConfig.refreshToken,
      client_id: appConfig.clientId,
      client_secret: appConfig.clientSecret,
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
  updateEnvVar(`${prefix}_ACCESS_TOKEN`, accessToken);
  if (newRefreshToken) updateEnvVar(`${prefix}_REFRESH_TOKEN`, newRefreshToken);
  console.log(`✅ ${role} token refreshed (expires in ${Math.round(expiresIn / 86400)} days)`);
}

export async function authStatus(): Promise<void> {
  // Check writer app
  const writerConfig = getAppConfig("writer");
  console.log("Writer app (Genco Poster — posts create/delete):");
  if (!writerConfig.accessToken) {
    console.log("  ❌ No access token. Run `linkedin auth` to authenticate.");
  } else {
    const res = await fetch("https://api.linkedin.com/v2/userinfo", {
      headers: { Authorization: `Bearer ${writerConfig.accessToken}` },
    });
    if (!res.ok) {
      console.log("  ❌ Token is expired or invalid.");
    } else {
      const profile = (await res.json()) as Record<string, unknown>;
      console.log(`  ✅ Valid — ${profile.name || "unknown"} (${profile.email || "unknown"})`);
    }
  }

  // Check reader app
  const readerConfig = getAppConfig("reader");
  const hasReaderCreds = !!process.env.LINKEDIN_READER_CLIENT_ID;
  console.log("\nReader app (Genco Reader — posts list/get, comments):");
  if (!hasReaderCreds) {
    console.log("  ⚠️  Not configured. Set LINKEDIN_READER_CLIENT_ID/SECRET in .env");
    console.log("     (falling back to writer app for read operations)");
  } else if (!readerConfig.accessToken) {
    console.log("  ❌ No access token. Run `linkedin auth reader` to authenticate.");
  } else {
    const res = await fetch("https://api.linkedin.com/v2/userinfo", {
      headers: { Authorization: `Bearer ${readerConfig.accessToken}` },
    });
    if (!res.ok) {
      console.log("  ❌ Token is expired or invalid. Run `linkedin auth reader`.");
    } else {
      const profile = (await res.json()) as Record<string, unknown>;
      console.log(`  ✅ Valid — ${profile.name || "unknown"} (${profile.email || "unknown"})`);
    }
  }
}
