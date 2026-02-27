import { requireAccessToken, requirePersonId, type AppRole } from "../config.js";
import { linkedinApi } from "../api.js";

export async function listComments(postUrn: string, count: number): Promise<void> {
  const token = requireAccessToken("reader");
  const encodedUrn = encodeURIComponent(postUrn);

  try {
    const result = (await linkedinApi("GET", `/rest/socialActions/${encodedUrn}/comments`, {
      params: { count: count.toString() },
      token,
    })) as { elements: Array<Record<string, unknown>> };

    if (!result.elements || result.elements.length === 0) {
      console.log("No comments found.");
      return;
    }

    for (const comment of result.elements) {
      const actor = comment.actor as string;
      const message = comment.message as Record<string, unknown> | undefined;
      const text = message?.text as string || "(no text)";
      const created = comment.created as Record<string, unknown> | undefined;
      const time = created?.time ? new Date(created.time as number).toLocaleString() : "unknown";

      console.log(`─────────────────────────────────`);
      console.log(`Author: ${actor}`);
      console.log(`Date:   ${time}`);
      console.log(`Text:   ${text}`);
    }
    console.log(`─────────────────────────────────`);
    console.log(`${result.elements.length} comment(s)`);
  } catch (err: unknown) {
    if (err instanceof Error && (err.message.includes("ACCESS_DENIED") || err.message.includes("Not enough permissions"))) {
      console.error("❌ Access denied. Reading comments requires the Community Management API product.");
      console.error("   Request it at: https://www.linkedin.com/developers/apps → Products → Community Management API");
      process.exit(1);
    }
    throw err;
  }
}

export async function createComment(postUrn: string, text: string): Promise<void> {
  const token = requireAccessToken("reader");
  const personId = requirePersonId();
  const encodedUrn = encodeURIComponent(postUrn);

  try {
    await linkedinApi("POST", `/rest/socialActions/${encodedUrn}/comments`, {
      body: {
        actor: `urn:li:person:${personId}`,
        message: { text },
      },
      token,
    });
    console.log("✅ Comment posted.");
  } catch (err: unknown) {
    if (err instanceof Error && (err.message.includes("ACCESS_DENIED") || err.message.includes("Not enough permissions"))) {
      console.error("❌ Access denied. Commenting requires the Community Management API product.");
      console.error("   Request it at: https://www.linkedin.com/developers/apps → Products → Community Management API");
      process.exit(1);
    }
    throw err;
  }
}

export async function deleteComment(postUrn: string, commentId: string): Promise<void> {
  const token = requireAccessToken("reader");
  const encodedPostUrn = encodeURIComponent(postUrn);
  const encodedCommentId = encodeURIComponent(commentId);

  try {
    await linkedinApi("DELETE", `/rest/socialActions/${encodedPostUrn}/comments/${encodedCommentId}`, { token });
    console.log("✅ Comment deleted.");
  } catch (err: unknown) {
    if (err instanceof Error && (err.message.includes("ACCESS_DENIED") || err.message.includes("Not enough permissions"))) {
      console.error("❌ Access denied. Requires the Community Management API product.");
      process.exit(1);
    }
    throw err;
  }
}
