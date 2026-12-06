# RyLis deployment notes

Keep credentials in the Vercel Environment Variables UI and in ignored local environment files only. Never put their values in this repository.

The Vercel project `rylis` is linked to the public GitHub repository `RyLisOurLove/rylis` and deploys from `main`.

Ryan has rotated Vercel environment variables across all environments, including `AUTH_SECRET`; the replacement value is held only in ignored local `.env`. The old tracked handoff remains in Git history, so removing its values from the current file does not erase the historical copy. Change any account passwords from the old checklist that remain active. Do not store replacement values in Git or chat.

The Vercel build command is `prisma generate && prisma db push && next build`; it synchronizes the Prisma schema during deployment. Avoid running `npm run build` locally when the configured `DATABASE_URL` could point at production.

See [HANDOFF-NEXT-CHAT.md](./HANDOFF-NEXT-CHAT.md) for the implementation summary, checks, and release checklist.
