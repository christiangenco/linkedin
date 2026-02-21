# Enable Community Management API

## Why

The "Share on LinkedIn" product only grants `w_member_social`, which allows **creating and deleting posts**. To **read posts, read/write comments, and get engagement stats**, we need the **Community Management API** product, which adds the `r_organization_social` and broader social action permissions.

## Current state

Working:
- `linkedin posts create` ✅
- `linkedin posts delete` ✅
- `linkedin auth` / `linkedin profile` ✅

Blocked (403 ACCESS_DENIED):
- `linkedin posts list`
- `linkedin posts get <urn>`
- `linkedin comments list <post-urn>`
- `linkedin comments create <post-urn> --text "..."`
- `linkedin comments delete <post-urn> <comment-id>`

## Steps to request

1. Open https://www.linkedin.com/developers/apps/230873369/products
2. Find **Community Management API** in the "Available products" list
3. Click **Request access**
4. Check the terms checkbox and click **Request access** in the modal
5. LinkedIn may either:
   - **Auto-approve** (instant — you'll see it under "Added products")
   - **Require review** (shows "Access Requested" with a pending state; they'll email you). If review is required, they may ask for a use-case description. Use something like:
     > "Personal automation tool for publishing content to my own LinkedIn profile and monitoring engagement (likes, comments) on my posts. Single-user app for my own account only."

## After approval

### Re-authenticate to pick up new scopes

The Community Management API may add new scopes. Re-run the OAuth flow:

```bash
linkedin auth
```

Then click "Allow" again in the browser to grant the new permissions.

### Verify posts list works

```bash
linkedin posts list -n 3
```

Expected: your recent posts printed with ID, date, visibility, and text. If you still get ACCESS_DENIED, the product hasn't been provisioned yet.

### Verify post detail + engagement works

Take a post URN from the list output and run:

```bash
linkedin posts get "urn:li:share:XXXXXXXXXXXX"
```

Expected: post details plus engagement stats (likes count, comments count).

### Verify comments list works

```bash
linkedin comments list "urn:li:activity:7018346317269667840"
```

This is your "open to work" post from 2023. Expected: 2 comments (Brandon Bayer and Antonio R.).

### Verify commenting works

```bash
linkedin comments create "urn:li:activity:7018346317269667840" --text "test comment"
```

Then verify it shows up:

```bash
linkedin comments list "urn:li:activity:7018346317269667840"
```

Then delete the test comment using the comment ID from the list output:

```bash
linkedin comments delete "urn:li:activity:7018346317269667840" <comment-urn>
```

### If URN format issues

LinkedIn uses different URN formats for different APIs:
- `urn:li:activity:XXXX` — the activity feed ID (visible in LinkedIn URLs)
- `urn:li:share:XXXX` — the share/post ID (used by Posts API)
- `urn:li:ugcPost:XXXX` — older UGC post format

The `posts list` command returns the correct URN format to use with `posts get`, `posts delete`, and `comments` commands. If a URN doesn't work, try swapping the prefix (`share` ↔ `ugcPost`).

## Fallback if Community Management API is denied

If LinkedIn denies the request (they sometimes restrict it to verified businesses), the alternatives are:

1. **Use agent-chrome** to scrape posts and comments from the LinkedIn UI directly (already works — we used it to find your last post)
2. **Apply with a different justification** — emphasize it's a single-user personal tool, not a third-party integration
3. **Create a company page app** — some products are easier to get when the app is associated with a verified company page where you're an admin
