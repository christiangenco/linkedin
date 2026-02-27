# linkedin

CLI for posting to LinkedIn and checking engagement on a personal account.

## Commands

```bash
linkedin auth                                        # OAuth login for writer app (posting)
linkedin auth reader                                 # OAuth login for reader app (reading/comments)
linkedin auth status                                 # Check if both tokens are valid
linkedin auth refresh                                # Refresh expired writer access token
linkedin auth refresh --reader                       # Refresh expired reader access token

linkedin profile                                     # Show profile info (name, email, person ID)
linkedin profile --save                              # Save person ID to .env

linkedin posts create --text "Hello LinkedIn!"       # Create a text post
linkedin posts create --text "Read this" --link "https://example.com"   # Post with link preview
linkedin posts create --text "Check this" --image ./photo.jpg           # Post with image
linkedin posts create --text "..." --visibility connections             # Connections-only

linkedin posts list                                  # List recent posts (default 10)
linkedin posts list -n 20                            # List more
linkedin posts get <post-urn>                        # Get post details + engagement
linkedin posts delete <post-urn>                     # Delete a post

linkedin comments list <post-urn>                    # List comments on a post (default 20)
linkedin comments list <post-urn> -n 50              # List more comments
linkedin comments create <post-urn> --text "..."     # Add a comment
linkedin comments delete <post-urn> <comment-id>     # Delete a comment
```

## Two-App Architecture

LinkedIn requires the Community Management API to be the only product on a developer app. We use two apps:

| App | Env prefix | Product | Commands |
|-----|-----------|---------|----------|
| Genco Poster | `LINKEDIN_` | Share on LinkedIn + Sign In | `posts create`, `posts delete` |
| Genco Reader | `LINKEDIN_READER_` | Community Management API | `posts list`, `posts get`, `comments *` |

The CLI automatically picks the right app for each command. If reader credentials aren't set, it falls back to writer.

## Credentials

`.env` with:

```bash
# Writer app (Genco Poster)
LINKEDIN_CLIENT_ID=...
LINKEDIN_CLIENT_SECRET=...
LINKEDIN_ACCESS_TOKEN=...        # set by `linkedin auth`
LINKEDIN_REFRESH_TOKEN=...
LINKEDIN_PERSON_ID=...           # set by `linkedin auth` automatically

# Reader app (Genco Reader) — requires Community Management API approval
LINKEDIN_READER_CLIENT_ID=...
LINKEDIN_READER_CLIENT_SECRET=...
LINKEDIN_READER_ACCESS_TOKEN=... # set by `linkedin auth reader`
LINKEDIN_READER_REFRESH_TOKEN=...
```

## Setup

### Writer app (already done)
1. App at https://www.linkedin.com/developers/ — "Genco Poster"
2. Products: "Share on LinkedIn" + "Sign In with LinkedIn using OpenID Connect"
3. Redirect URL: `http://localhost:3457/callback`
4. Run `linkedin auth`

### Reader app
1. App at https://www.linkedin.com/developers/ — "Genco Reader"
2. Product: "Community Management API" (requires company verification + access request form)
3. Redirect URL: `http://localhost:3457/callback`
4. Run `linkedin auth reader` (after API approval)
