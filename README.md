# Tessil Web

[![CI](https://github.com/tessil-app/tessil-web/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/tessil-app/tessil-web/actions/workflows/ci.yml)

Frontend application for Tessil - a secure, end-to-end encrypted file sharing service.

## Status

In production. [tessil.app](https://tessil.app) is built from `main`: a merge to `main` deploys. Development continues on branches.

## Features

- Drag and drop file upload
- Client-side AES-GCM encryption (files encrypted before upload)
- Encrypted filenames
- Optional password protection
- Expiry from 1 hour to 3 days without an account, longer with one
- Progress tracking for encryption and upload
- Dark mode UI

## Tech Stack

- [SvelteKit](https://kit.svelte.dev/) - Web framework
- [Svelte 5](https://svelte.dev/) - UI framework with runes
- [Tailwind CSS](https://tailwindcss.com/) - Styling
- [Web Crypto API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Crypto_API) - Encryption

## Prerequisites

- [Bun](https://bun.sh/) 1.0 or higher

## Environment Variables

Create a `.env` file in the root directory:

```env
VITE_API_URL=http://localhost:3000
```

## Installation

```bash
# Install dependencies
bun install

# Start development server
bun run dev

# Type check
bun run check

# Build for production
bun run build

# Preview production build
bun run preview
```

The app will be available at `http://localhost:5173`.

## Project Structure

```
src/
├── routes/              # SvelteKit pages
│   ├── +page.svelte     # Transfer page
│   └── d/[id]/          # Download page
├── lib/
│   ├── api/             # API client
│   ├── components/      # Reusable UI components
│   ├── crypto/          # Encryption/decryption utilities
│   └── stores/          # Svelte stores
├── app.css              # Global styles and design tokens
└── app.html             # HTML template
```

## Security model

A short version for someone reviewing the project. The long versions are the
[security page](https://tessil.app/security) and [tessil.app/verify](https://tessil.app/verify),
which shows how to check these claims in your own browser.

### What is encrypted, and where

Everything below happens in the browser, before anything is uploaded.

- **A transfer's key.** A random 256-bit AES-GCM key per transfer
  ([`src/lib/crypto/key.ts`](https://github.com/tessil-app/tessil-web/blob/main/src/lib/crypto/key.ts)). It goes into the link after the
  `#`. Browsers do not send that part to a server, and the site never puts it in a request.
- **File contents.** Encrypted as a stream of 1 MiB chunks, each with its own nonce and
  authentication tag, so a file is never held in memory whole and chunks cannot be reordered
  or dropped unnoticed ([`src/lib/crypto/streaming.ts`](https://github.com/tessil-app/tessil-web/blob/main/src/lib/crypto/streaming.ts)).
  Decryption on the way down: [`src/lib/download/streamDownload.ts`](https://github.com/tessil-app/tessil-web/blob/main/src/lib/download/streamDownload.ts).
- **File names and the optional title.** Encrypted with the same key
  ([`src/lib/crypto/encrypt.ts`](https://github.com/tessil-app/tessil-web/blob/main/src/lib/crypto/encrypt.ts)).
- **An optional password.** It never leaves the browser. Argon2id stretches it, then HKDF
  splits the result in two: a verifier that is sent to the server, and a key that wraps the
  transfer key inside the link. So a protected link does not contain a usable key without
  the password, and the server, which only has the verifier, cannot derive the wrapping key
  from it ([`src/lib/crypto/transferPassword.ts`](https://github.com/tessil-app/tessil-web/blob/main/src/lib/crypto/transferPassword.ts)).
  The server also refuses to hand out download addresses until the verifier matches.
- **The vault (optional, with an account).** One random vault key, wrapped by a password, a
  recovery phrase and any passkeys. It holds a copy of each transfer key so the account's own
  list can show names and rebuild links ([`src/lib/vault/crypto.ts`](https://github.com/tessil-app/tessil-web/blob/main/src/lib/vault/crypto.ts)).
- **Forms and portals.** Each has a key pair made in the browser; the private key lives in the
  vault. What a visitor sends is encrypted with a fresh key that is sealed to the public key
  with HPKE, so only the owner can open it ([`src/lib/crypto/seal.ts`](https://github.com/tessil-app/tessil-web/blob/main/src/lib/crypto/seal.ts),
  [`src/lib/portal/keys.ts`](https://github.com/tessil-app/tessil-web/blob/main/src/lib/portal/keys.ts),
  [`src/lib/portal/deposit.ts`](https://github.com/tessil-app/tessil-web/blob/main/src/lib/portal/deposit.ts)).

### What the server sees

Ciphertext, and the facts it needs to store and serve it: how many files a transfer has, each
file's size and the content type the browser reported for it, when it was made and when it
expires, how often it was downloaded, and whether it has a password. For an account: the
email address and sign-in records. Addresses are not stored; each request's address is turned
into a keyed fingerprint for rate limiting.

It does not see file contents, file names, titles, a form's questions or answers, the
password, or any key. Every stored field is listed on
[tessil.app/what-we-store](https://tessil.app/what-we-store); the API side is in
[tessil-api](https://github.com/tessil-app/tessil-api).

### What you still have to trust

- **The code your browser is given.** The encryption runs in JavaScript served by tessil.app,
  through Cloudflare. Whoever serves that page could serve a changed version that sends a key
  away. Open source does not prevent that by itself. What limits it: the code is public, the
  checks on [tessil.app/verify](https://tessil.app/verify) can be done by anyone at any time,
  and the [command-line tool](https://github.com/tessil-app/tessil-cli) runs code you
  installed instead of code served per visit.
- **The link.** The link is the key. Anyone who gets it can open the transfer, and we cannot
  tell them apart from the person you meant. A password helps only if it travels another way.
- **The devices at both ends.** Files are plain again once downloaded.
- **No independent audit yet.** Nobody outside the project has reviewed the cryptography.

Report a vulnerability: [SECURITY.md](SECURITY.md).

## Security & Governance

- Security policy: [SECURITY.md](SECURITY.md)
- Change history: [CHANGELOG.md](CHANGELOG.md)
- Brand guide: [docs/brand.md](docs/brand.md)
- Cloudflare indexing runbook: [docs/cloudflare-edge-rules.md](docs/cloudflare-edge-rules.md)
- Security overview page: `/security`

## Author

Built by Jimmy Verburgt. Contact via [jimmyverburgt@gmail.com](mailto:jimmyverburgt@gmail.com) or [GitHub](https://github.com/VerburgtJimmy).

## License

Copyright © 2024–2026 Jimmy Verburgt.

Source code is licensed under the **GNU Affero General Public
License v3.0** - see [LICENSE](LICENSE) for the full text. AGPL-3.0
is a strong copyleft license: anyone who runs a modified version
of Tessil as a network service must make the source of their
modifications available to users of that service.

The **Tessil name, logo, and visual identity are trademarks**
and are **not** licensed under AGPL - see [TRADEMARK.md](TRADEMARK.md)
for what you can and cannot do with the brand. Forks must rename
and re-brand before being run as a service.
