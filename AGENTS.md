# linkedin

CLI for posting to LinkedIn and checking engagement on a personal account.

## Commands

```bash
linkedin auth                                        # OAuth login flow (opens browser)
linkedin auth status                                 # Check if token is valid
linkedin auth refresh                                # Refresh expired access token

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
```

## Credentials

`.env` with:
- `LINKEDIN_CLIENT_ID` — from LinkedIn Developer App
- `LINKEDIN_CLIENT_SECRET` — from LinkedIn Developer App
- `LINKEDIN_ACCESS_TOKEN` — set by `linkedin auth` (expires in ~60 days)
- `LINKEDIN_REFRESH_TOKEN` — set by `linkedin auth` (if available)
- `LINKEDIN_PERSON_ID` — set by `linkedin auth` automatically

## Setup

1. Create app at https://www.linkedin.com/developers/
2. Request "Share on LinkedIn" + "Sign In with LinkedIn using OpenID Connect" products
3. Add `http://localhost:3457/callback` as redirect URL in Auth settings
4. Copy Client ID + Secret to `.env`
5. Run `linkedin auth`
