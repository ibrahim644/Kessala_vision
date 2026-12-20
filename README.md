# KESSALA VISION — Starter Project

A modular Next.js foundation for the KESSALA VISION multilingual digital news portal.

## Brand and product decisions

- Brand: KESSALA VISION
- Slogan: UNE FAÇON DE VOIR CLAIR
- Motto: INFORMER – ÉDUQUER – TRANSFORMER
- Headquarters: Maïné-Soroa, Niger
- Default language: French (`fr`)
- Locales: French (`fr`), Hausa (`ha`), English (`en`), Kanuri (`kan`), Fulfulde (`ff`)
- Stack: Next.js App Router, TypeScript, Tailwind CSS, next-intl, PostgreSQL, Prisma
- Video: YouTube embeds; no video-file hosting
- Permanent images: persistent object storage provider to be selected; do not use Vercel local filesystem

## Requirements

Install Node.js 20.9 or newer and npm. You also need access to a PostgreSQL database before database commands can run.

## First run (PowerShell)

Open PowerShell in the extracted `kessala-vision` folder:

```powershell
Copy-Item .env.example .env
npm install
npm run dev
```

Open http://localhost:3000. The app should redirect to `/fr`.

## Connect PostgreSQL

1. Create a PostgreSQL database named `kessala_vision` (or use a hosted PostgreSQL provider).
2. Open `.env` and replace `DATABASE_URL` with your actual connection string.
3. Generate Prisma Client:

```powershell
npx prisma generate
```

4. Create the initial database tables during development:

```powershell
npx prisma migrate dev --name init
```

Do not run database migrations against production until reviewed and backed up.

## Useful commands

```powershell
npm run dev
npm run typecheck
npm run lint
npm run build
npm run db:studio
```

## Project map

- `src/app/[locale]`: locale-aware public routes
- `src/app/[locale]/admin`: admin dashboard route area
- `src/components`: reusable UI components
- `src/features`: domain modules (articles, editorial, translations, media, videos, etc.)
- `src/lib`: shared server/client utilities
- `src/i18n`: locale routing and request configuration
- `messages`: translated interface dictionaries
- `prisma`: PostgreSQL data model
- `public`: static public assets (logos, icons, etc.)

## Important implementation notes

- This is a starter scaffold, not a complete CMS.
- Authentication and role enforcement must be implemented server-side before exposing admin functions.
- Do not put secrets in files under `src` or in `NEXT_PUBLIC_*` variables.
- Permanent uploads must use persistent object storage. Vercel's deployment filesystem is not suitable for permanent uploads.
- AI translations must be saved as drafts and reviewed by qualified human speakers before publication, especially for Kanuri and Fulfulde.
- Missing translated articles should fall back to the French original with a visible notice while keeping the selected interface language.
- Analytics must use real measured data; do not display fabricated metrics.

## Initial build sequence

1. Verify this scaffold and install dependencies.
2. Connect PostgreSQL and review the Prisma schema.
3. Implement Auth.js authentication and server-side roles/permissions.
4. Build the admin shell and article editor.
5. Implement editorial workflow and translation review.
6. Add persistent media storage and YouTube embeds.
7. Build the public news portal and SEO.
8. Add newsletter, contact, advertising and analytics features.
9. Test security, accessibility, mobile layouts and production build.
