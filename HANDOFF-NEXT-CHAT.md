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
- Financial planner, view-as-Lisa mode, family date management, and earlier requested UI changes are included in commit `0837008`.

## Release status at handoff (Dec 7, 2026)
- Changes are committed and pushed to `main` as `0837008 feat: refine mobile home and family planning`; local branch is clean and aligned with `origin/main`.
- Vercel shows commit `0837008` Ready in Production at `https://rylis.vercel.app`.
- Ryan updated `DATABASE_URL`, `VAULT_PASSCODE`, and `AUTH_SECRET` in Vercel for all environments. Vercel requires an emailed 6-digit identity verification code for manual redeploy; a Git-triggered deployment from the next pushed commit can apply the latest Project Settings without using that manual flow. Verify the next deployment is Ready.
- Do not read, print, or paste secret values into chat. The replacement `AUTH_SECRET` is stored only in ignored local `.env` and Vercel.
- Confirm whether any old default Ryan/Lisa login passwords are still active; if so, change them through the app before release confirmation.
- After deployment, tell Ryan to run the two one-time calendar seed buttons.

## Next chat checklist
1. Verify the next Git-triggered Production deployment is Ready and visit `https://rylis.vercel.app`.
2. Confirm old default passwords were changed if applicable.
3. Tell Ryan to run the two one-time calendar seed buttons after deployment.

## Latest mobile home fix
- Added min-width constraints and narrow-screen single-column previews to prevent horizontal overflow.
- The local date label now emphasizes the date in bold while leaving the time regular-weight.
- These newest changes are included in the release; production secret rotation has been completed in Vercel.

## Credential rotation status
- A new 256-bit `AUTH_SECRET` was generated in ignored local `.env`; Ryan has set it in Vercel across Production, Preview, and Development. Never paste it into chat or commit it.
- Sessions established with the previous auth secret will need to sign in again after the redeployment becomes active.
