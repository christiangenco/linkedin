import { LINKEDIN_VERSION, requireAccessToken } from "./config.js";

const BASE_URL = "https://api.linkedin.com";

export class LinkedInAPIError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.name = "LinkedInAPIError";
    this.status = status;
  }
}

export async function linkedinApi(
  method: string,
  endpoint: string,
  options?: {
    body?: Record<string, unknown>;
    params?: Record<string, string>;
    token?: string;
  }
): Promise<unknown> {
  const token = options?.token ?? requireAccessToken();
  const url = new URL(`${BASE_URL}${endpoint}`);
  if (options?.params) {
    for (const [k, v] of Object.entries(options.params)) {
      url.searchParams.set(k, v);
    }
  }
  const headers: Record<string, string> = {
    Authorization: `Bearer ${token}`,
    "LinkedIn-Version": LINKEDIN_VERSION,
    "X-Restli-Protocol-Version": "2.0.0",
  };
  if (options?.body) headers["Content-Type"] = "application/json";

  const res = await fetch(url.toString(), {
    method,
    headers,
    body: options?.body ? JSON.stringify(options.body) : undefined,
  });

  if (res.status === 204) return null;
  const text = await res.text();
  if (!text) {
    if (!res.ok) throw new LinkedInAPIError(res.status, `HTTP ${res.status} ${res.statusText}`);
    return null;
  }
  const json = JSON.parse(text);
  if (!res.ok) throw new LinkedInAPIError(res.status, json.message || `HTTP ${res.status}`);
  return json;
}

export async function initializeImageUpload(
  personUrn: string, token?: string
): Promise<{ uploadUrl: string; imageUrn: string }> {
  const result = (await linkedinApi("POST", "/rest/images", {
    body: { initializeUploadRequest: { owner: personUrn } },
    params: { action: "initializeUpload" },
    token,
  })) as { value: { uploadUrl: string; image: string } };
  return { uploadUrl: result.value.uploadUrl, imageUrn: result.value.image };
}

export async function uploadImageBinary(
  uploadUrl: string, imageBuffer: Buffer, token?: string
): Promise<void> {
  const accessToken = token ?? requireAccessToken();
  const res = await fetch(uploadUrl, {
    method: "PUT",
    headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/octet-stream" },
    body: new Uint8Array(imageBuffer),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Image upload failed: HTTP ${res.status} — ${text}`);
  }
}
