import { Command } from "commander";

const program = new Command();
program.name("linkedin").description("CLI tool for posting to LinkedIn and checking engagement").version("0.1.0");

const auth = program.command("auth").description("Authenticate with LinkedIn");
auth.command("login", { isDefault: true }).description("Run OAuth flow for writer app (posts create/delete)").action(async () => {
  const { runAuth } = await import("./commands/auth.js"); await runAuth("writer");
});
auth.command("reader").description("Run OAuth flow for reader app (posts list/get, comments)").action(async () => {
  const { runAuth } = await import("./commands/auth.js"); await runAuth("reader");
});
auth.command("refresh").description("Refresh the access token").option("--reader", "Refresh the reader app token instead").action(async (opts) => {
  const { refreshAuth } = await import("./commands/auth.js"); await refreshAuth(opts.reader ? "reader" : "writer");
});
auth.command("status").description("Check token validity for both apps").action(async () => {
  const { authStatus } = await import("./commands/auth.js"); await authStatus();
});

program.command("profile").description("Show your LinkedIn profile info").option("--save", "Save person ID to .env")
  .action(async (opts) => { const { showProfile } = await import("./commands/profile.js"); await showProfile(opts.save); });

const posts = program.command("posts").description("Manage LinkedIn posts");
posts.command("create").description("Create a new LinkedIn post")
  .requiredOption("--text <text>", "Post text / commentary")
  .option("--link <url>", "Attach a link (article preview)")
  .option("--image <path>", "Attach an image file (JPG/PNG)")
  .option("--visibility <type>", "Post visibility: public (default) or connections", "public")
  .action(async (opts) => {
    const { createPost } = await import("./commands/posts.js");
    await createPost({ text: opts.text, link: opts.link, imagePath: opts.image, visibility: opts.visibility });
  });
posts.command("list").description("List your recent posts").option("-n, --count <number>", "Number of posts to fetch", "10")
  .action(async (opts) => { const { listPosts } = await import("./commands/posts.js"); await listPosts(parseInt(opts.count, 10)); });
posts.command("get <urn>").description("Get a specific post with engagement stats")
  .action(async (urn: string) => { const { getPost } = await import("./commands/posts.js"); await getPost(urn); });
posts.command("delete <urn>").description("Delete a post")
  .action(async (urn: string) => { const { deletePost } = await import("./commands/posts.js"); await deletePost(urn); });

// --- comments ---
const comments = program.command("comments").description("Manage comments on LinkedIn posts (requires Community Management API)");
comments.command("list <post-urn>").description("List comments on a post")
  .option("-n, --count <number>", "Number of comments to fetch", "20")
  .action(async (postUrn: string, opts: { count: string }) => {
    const { listComments } = await import("./commands/comments.js");
    await listComments(postUrn, parseInt(opts.count, 10));
  });
comments.command("create <post-urn>").description("Add a comment to a post")
  .requiredOption("--text <text>", "Comment text")
  .action(async (postUrn: string, opts: { text: string }) => {
    const { createComment } = await import("./commands/comments.js");
    await createComment(postUrn, opts.text);
  });
comments.command("delete <post-urn> <comment-id>").description("Delete a comment")
  .action(async (postUrn: string, commentId: string) => {
    const { deleteComment } = await import("./commands/comments.js");
    await deleteComment(postUrn, commentId);
  });

program.parse();
