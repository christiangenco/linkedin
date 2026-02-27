import fs from "node:fs";
import { requireAccessToken, requirePersonId, type AppRole } from "../config.js";
import { linkedinApi, initializeImageUpload, uploadImageBinary } from "../api.js";

interface CreatePostOptions {
  text: string;
  link?: string;
  imagePath?: string;
  visibility?: string;
}

export async function createPost(opts: CreatePostOptions): Promise<void> {
  const token = requireAccessToken();
  const personId = requirePersonId();
  const authorUrn = `urn:li:person:${personId}`;
  const visibility = opts.visibility === "connections" ? "CONNECTIONS" : "PUBLIC";

  const body: Record<string, unknown> = {
    author: authorUrn,
    commentary: opts.text,
    visibility,
    distribution: { feedDistribution: "MAIN_FEED", targetEntities: [], thirdPartyDistributionChannels: [] },
    lifecycleState: "PUBLISHED",
  };

  if (opts.link && !opts.imagePath) {
    body.content = { article: { source: opts.link, title: opts.link } };
  }

  if (opts.imagePath) {
    if (!fs.existsSync(opts.imagePath)) { console.error(`Error: File not found: ${opts.imagePath}`); process.exit(1); }
    console.log("Uploading image...");
    const { uploadUrl, imageUrn } = await initializeImageUpload(authorUrn, token);
    const imageBuffer = fs.readFileSync(opts.imagePath);
    await uploadImageBinary(uploadUrl, imageBuffer, token);
    console.log("Image uploaded.");
    body.content = { media: { id: imageUrn, title: opts.link || "Image" } };
  }

  const result = await linkedinApi("POST", "/rest/posts", { body, token });
  console.log("✅ Post created!");
  if (result && typeof result === "object" && "id" in result) {
    console.log(`   Post URN: ${(result as Record<string, unknown>).id}`);
  }
}

export async function listPosts(count: number): Promise<void> {
  const token = requireAccessToken("reader");
  const personId = requirePersonId();
  const authorUrn = `urn:li:person:${personId}`;

  let result: { elements: Array<Record<string, unknown>> };
  try {
    result = (await linkedinApi("GET", "/rest/posts", {
      params: { author: authorUrn, q: "author", count: count.toString() },
      token,
    })) as { elements: Array<Record<string, unknown>> };
  } catch (err: unknown) {
    if (err instanceof Error && (err.message.includes("ACCESS_DENIED") || err.message.includes("Not enough permissions"))) {
      console.error("❌ Access denied. Reading posts requires the Community Management API product.");
      console.error("   Request it at: https://www.linkedin.com/developers/apps → Products → Community Management API");
      process.exit(1);
    }
    throw err;
  }

  if (!result.elements || result.elements.length === 0) { console.log("No posts found."); return; }

  for (const post of result.elements) {
    const id = post.id as string;
    const text = (post.commentary as string) || "(no text)";
    const created = post.createdAt ? new Date(post.createdAt as number).toLocaleDateString() : "unknown";
    const visibility = post.visibility as string;
    console.log(`─────────────────────────────────`);
    console.log(`ID:         ${id}`);
    console.log(`Date:       ${created}`);
    console.log(`Visibility: ${visibility}`);
    console.log(`Text:       ${text.substring(0, 200)}${text.length > 200 ? "..." : ""}`);
    const content = post.content as Record<string, unknown> | undefined;
    if (content?.article) { const a = content.article as Record<string, unknown>; console.log(`Link:       ${a.source}`); }
    if (content?.media) { console.log(`Media:      (image/video attached)`); }
  }
  console.log(`─────────────────────────────────`);
  console.log(`${result.elements.length} post(s)`);
}

export async function getPost(postUrn: string): Promise<void> {
  const token = requireAccessToken("reader");
  const encodedUrn = encodeURIComponent(postUrn);
  const post = (await linkedinApi("GET", `/rest/posts/${encodedUrn}`, { token })) as Record<string, unknown>;

  console.log(`ID:         ${post.id}`);
  console.log(`Date:       ${post.createdAt ? new Date(post.createdAt as number).toLocaleString() : "unknown"}`);
  console.log(`Visibility: ${post.visibility}`);
  console.log(`State:      ${post.lifecycleState}`);
  console.log(`Text:\n${(post.commentary as string) || "(no text)"}`);

  const content = post.content as Record<string, unknown> | undefined;
  if (content?.article) { const a = content.article as Record<string, unknown>; console.log(`\nLink: ${a.source}`); }

  try {
    const sa = (await linkedinApi("GET", `/rest/socialActions/${encodedUrn}`, { token })) as Record<string, unknown>;
    console.log(`\n📊 Engagement:`);
    const likes = sa.likesSummary as Record<string, unknown> | undefined;
    const comments = sa.commentsSummary as Record<string, unknown> | undefined;
    if (likes) console.log(`   Likes:    ${likes.totalLikes ?? "unknown"}`);
    if (comments) console.log(`   Comments: ${comments.totalFirstLevelComments ?? "unknown"}`);
  } catch {
    console.log("\n(Could not fetch engagement stats)");
  }
}

export async function deletePost(postUrn: string): Promise<void> {
  const token = requireAccessToken();
  await linkedinApi("DELETE", `/rest/posts/${encodeURIComponent(postUrn)}`, { token });
  console.log("✅ Post deleted.");
}
