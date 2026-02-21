# linkedin

CLI tool for posting to LinkedIn and checking engagement.

## Setup

### 1. Create a LinkedIn App

1. Go to https://www.linkedin.com/developers/
2. Create a new app (associate with a LinkedIn Company Page)
3. Under **Products**, request access to:
   - **Share on LinkedIn** (grants `w_member_social` scope — for posting)
   - **Sign In with LinkedIn using OpenID Connect** (grants `openid`, `profile`, `email`)
4. Under **Auth** settings, add `http://localhost:3457/callback` as an **Authorized redirect URL**
5. Copy your Client ID and Client Secret

### 2. Configure credentials

```bash
cp .env.example .env
# Edit .env with your Client ID and Client Secret
```

### 3. Authenticate

```bash
linkedin auth              # Opens browser for OAuth flow
```

## Usage

```bash
# Auth
linkedin auth              # OAuth login flow
linkedin auth status       # Check if token is valid
linkedin auth refresh      # Refresh an expired token

# Profile
linkedin profile           # Show your profile info
linkedin profile --save    # Save person ID to .env

# Posts
linkedin posts create --text "Hello LinkedIn!"
linkedin posts create --text "Check this out" --link "https://example.com"
linkedin posts create --text "New photo" --image ./photo.jpg
linkedin posts create --text "..." --visibility connections

linkedin posts list
linkedin posts list -n 20
linkedin posts get <post-urn>
linkedin posts delete <post-urn>
```

## Token Expiration

- **Access tokens** expire in **2 months** (60 days)
- **Refresh tokens** expire in **365 days** (if available)
- Run `linkedin auth status` to check validity
- Run `linkedin auth refresh` to refresh without re-authenticating

## Development

```bash
npm run dev -- posts list   # Run from TypeScript directly
npm run build               # Compile to dist/
```
