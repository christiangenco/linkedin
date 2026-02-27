# Waiting on Community Management API Approval

**Status**: Pending LinkedIn review as of Feb 21, 2026

## What we're waiting for

LinkedIn is reviewing the Community Management API access request for the **Genco Reader** app (Client ID: `86avo2pb3dm1rk`). They'll email **christian@gen.co** when approved.

The access request form was submitted via Qualtrics. LinkedIn said they will:
1. Verify the business registration (Fileinbox LLC)
2. Possibly email for additional documentation
3. Notify by email once the review is complete

## How to check if it's been approved

### Option 1: Check the developer portal

Visit https://www.linkedin.com/developers/apps/230868384/products

- If **Community Management API** appears under "Added products" → approved ✅
- If it still shows "Access request form" link → still pending

### Option 2: Try authenticating

```bash
linkedin auth reader
```

If the OAuth flow succeeds and grants the Community Management scopes, it's approved.

## What to do once approved

### 1. Authenticate the reader app

```bash
linkedin auth reader
```

This opens a browser to authorize the Genco Reader app. Click "Allow" to grant the new permissions. The token will be saved to `LINKEDIN_READER_ACCESS_TOKEN` in `.env`.

### 2. Verify posts list works

```bash
linkedin posts list -n 3
```

Expected: your recent posts printed with ID, date, visibility, and text. If you still get ACCESS_DENIED, the product hasn't been provisioned yet.

### 3. Verify post detail + engagement works

Take a post URN from the list output and run:

```bash
linkedin posts get "urn:li:share:XXXXXXXXXXXX"
```

Expected: post details plus engagement stats (likes count, comments count).

### 4. Verify comments work

```bash
linkedin comments list "urn:li:activity:7018346317269667840"
```

This is the "open to work" post from 2023. Expected: 2 comments (Brandon Bayer and Antonio R.).

### 5. Test comment creation and deletion

```bash
linkedin comments create "urn:li:activity:7018346317269667840" --text "test comment"
linkedin comments list "urn:li:activity:7018346317269667840"
linkedin comments delete "urn:li:activity:7018346317269667840" <comment-urn-from-list>
```

### 6. Verify both apps work together

```bash
linkedin auth status          # Both should show ✅
linkedin posts create --text "Test post from CLI"   # Uses writer app
linkedin posts list -n 1      # Uses reader app — should show the post you just created
```

Then delete the test post using the URN from the list output.

## Background: Why two apps?

LinkedIn's Community Management API requires being the **only product** on a developer app. Our existing app (Genco Poster) already had "Share on LinkedIn" + "Sign In with OpenID Connect" provisioned, and there's no way to remove provisioned products.

So we created a second app (Genco Reader) dedicated to the Community Management API. The CLI automatically routes commands to the right app:

| Command | App used |
|---------|----------|
| `posts create`, `posts delete` | Writer (Genco Poster) |
| `posts list`, `posts get` | Reader (Genco Reader) |
| `comments list/create/delete` | Reader (Genco Reader) |
| `auth`, `profile` | Writer (Genco Poster) |

If the reader app isn't configured or has no token, it falls back to the writer app.
