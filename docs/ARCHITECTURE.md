# Architecture notes

## Application boundaries

The project is intentionally a single modular Next.js application. Public routes and admin routes share the same codebase and PostgreSQL database, while domain logic is organised by feature.

## Locale routing

The URL prefix is authoritative: `/fr`, `/ha`, `/en`, `/kan`, `/ff`. French is the default. UI dictionaries live in `/messages`.

Article translations are separate database records connected to the original article. Do not overwrite the French source article. If a requested translation is unavailable, render the French source with a clear fallback notice while preserving the selected interface locale.

## Editorial safeguards

- Journalists submit work; they do not publish directly by default.
- A journalist must not approve their own article.
- Approval and publication permissions must be checked on the server.
- Keep revision history and audit records.
- AI-generated translations remain drafts until reviewed by qualified speakers.

## Media and video

Store media metadata and storage keys in PostgreSQL, not binary image files. Choose persistent object storage before implementing uploads. YouTube videos are embedded; do not implement video-file hosting.

## Security

Implement Auth.js, secure password/session handling, server-side RBAC, schema validation, rate limiting, upload validation, audit logs and backups before production use. Never expose private credentials to the browser.
