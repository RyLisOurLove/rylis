# RyLis deployment handoff

This file replaces the previous deployment checklist. Never store credentials or secret values in repository files.

## Current release state
- Local implementation is complete for the latest UI, calendar, spiritual, family-date, event, profile emoji, financial, and account-setting requests.
- `npx prisma validate` passed; `npx tsc --noEmit` passed; `git diff --check` passed.
- This handoff is included with the release changes on `main`; confirm the pushed commit and Vercel production status.
- Vercel project `rylis` is connected to GitHub repo `RyLisOurLove/rylis`; production URL is `https://rylis.vercel.app/`.
- A production build runs `prisma generate && prisma db push && next build`. The current schema changes are additive, but do not run `npm run build` locally because it may target the configured production database.

## Security action before release
The repository is public, and a tracked historical deployment handoff contains exposed credential values. That old file is now redacted in the current tree, but its Git history still contains those values. Ryan rotated the Vercel environment variables for all environments before this release, and the replacement `AUTH_SECRET` is held only in ignored local `.env`. Rotating it signs out existing sessions. Check whether any historical default account passwords remain active and change them if so. Do not put secrets in Git, this file, or chat.

GitHub integration should deploy the release from `main`. Verify the deployment status and open the production URL before marking release complete.

## One-time in-app actions after release
- Calendar → Important dates → **Add family dates** saves the 11 idempotent starter dates.
- Calendar → Important dates → **Add requested December plans** saves counseling, fellowships, and the concert.
- The counseling event is set to 20:00–21:00 WIB because only its start time was provided.

## Latest implementation notes
- Bible plan events collapse legacy morning/evening reminders to one 07:00 WIB event per day; importer now creates one daily event and deletes the pair it replaces.
- Calendar supports Birthday category, visibility per person, Ryan/Lisa/Both attendees, larger controls, and private event filtering.
- Spiritual reflection action bar has equal Insight/Prayer/Action/Worship controls plus a wider Save button.
- Account supports profile emoji updates; priorities edit button loses its pressed focus appearance; Today insights use bullet points.
- Financial planner, view-as-Lisa mode, family date management, and earlier requested UI changes are also included in the pending working tree.

## Next chat checklist
1. Confirm the Vercel production deployment is ready and any default passwords still active have been changed.
2. Review `git status`, run `npx tsc --noEmit` and `npx prisma validate` if code changed after this handoff.
3. Commit and push the pending changes to `main`.
4. Verify Vercel deployment and confirm the current production URL serves the new build.
5. Tell Ryan to run the two one-time calendar seed buttons after deployment.

## Latest mobile home fix
- Added min-width constraints and narrow-screen single-column previews to prevent horizontal overflow.
- The local date label now emphasizes the date in bold while leaving the time regular-weight.
- These newest changes are included in the release; production secret rotation has been completed in Vercel.

## Credential rotation status
- A new 256-bit AUTH_SECRET has been generated in the ignored local .env; copy it directly into Vercel Settings → Environment Variables for Production, Preview, and Development. Do not paste it into chat or commit it.
- After saving, existing sessions must sign in again. If Ryan or Lisa still use any old default password from the historical handoff, change it before release.
