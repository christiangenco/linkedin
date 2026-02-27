# linkedin

CLI tool for posting to LinkedIn and checking engagement.

## Setup

This CLI uses **two LinkedIn Developer apps** because LinkedIn's Community Management API (for reading posts/comments) cannot coexist with other products on the same app:

| App | Product | Used for |
|-----|---------|----------|
| **Genco Poster** | Share on LinkedIn + Sign In with OpenID | `posts create`, `posts delete` |
| **Genco Reader** | Community Management API | `posts list`, `posts get`, `comments *` |

The CLI automatically picks the right app for each command. If the reader app isn't configured, it falls back to the writer app.

### 1. Configure credentials

```bash
cp .env.example .env
# Edit .env with credentials for both apps
```

### 2. Authenticate

```bash
linkedin auth              # Authenticate writer app (for posting)
linkedin auth reader       # Authenticate reader app (for reading/comments)
```

### 3. Verify

```bash
linkedin auth status       # Shows status of both apps
```

## Usage

```bash
# Auth
linkedin auth              # OAuth login for writer app
linkedin auth reader       # OAuth login for reader app
linkedin auth status       # Check both app tokens
linkedin auth refresh      # Refresh writer token
linkedin auth refresh --reader  # Refresh reader token

# Profile
linkedin profile           # Show your profile info
linkedin profile --save    # Save person ID to .env

# Posts (create/delete use writer app, list/get use reader app)
linkedin posts create --text "Hello LinkedIn!"
linkedin posts create --text "Check this out" --link "https://example.com"
linkedin posts create --text "New photo" --image ./photo.jpg
linkedin posts create --text "..." --visibility connections

linkedin posts list
linkedin posts list -n 20
linkedin posts get <post-urn>
linkedin posts delete <post-urn>

# Comments (all use reader app — requires Community Management API)
linkedin comments list <post-urn>
linkedin comments create <post-urn> --text "Great post!"
linkedin comments delete <post-urn> <comment-id>
```

## Token Expiration

- **Access tokens** expire in **2 months** (60 days)
- **Refresh tokens** expire in **365 days** (if available)
- Run `linkedin auth status` to check validity
- Run `linkedin auth refresh` / `linkedin auth refresh --reader` to refresh

## Two-App Architecture

LinkedIn requires the Community Management API to be the **only product** on a developer app. Since we also need "Share on LinkedIn" for post creation, we use two apps:

- **Writer app** (`LINKEDIN_CLIENT_ID` / `LINKEDIN_CLIENT_SECRET`) — has "Share on LinkedIn" + "Sign In with OpenID Connect"
- **Reader app** (`LINKEDIN_READER_CLIENT_ID` / `LINKEDIN_READER_CLIENT_SECRET`) — has "Community Management API"

Both use the same OAuth redirect URL (`http://localhost:3457/callback`) and authenticate the same LinkedIn account.

## Development

```bash
npm run dev -- posts list   # Run from TypeScript directly
npm run build               # Compile to dist/
```
