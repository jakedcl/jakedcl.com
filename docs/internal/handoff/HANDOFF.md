# Agent runbook: design lab picks into jakedcl.com (unattended run)

Jake's instruction (2026-12-02): "build it so i can hand it off and it runs autonomous does everything it can possibly do until its on final pr and tell me to go review everything".

## Brief
- **Repo and branch/PR:** https://github.com/jakedcl/jakedcl.com, branch `design-lab-build` (this folder is on it). No PR yet: open it as a draft.
- **Goal and done condition:** All four phases in `PLAN.md` (next to this file) built on **one branch, one draft PR, at least one commit per phase**. Done means: `npm run lint` and `npm run build` pass, every item under "Review checklist" below is checked or listed as unchecked with the reason, the PR is marked ready, and your last message tells Jake to review everything, with the preview links.
- **Completed:** Lab review and agreed plan. The branch holds only this temporary folder; no site code has changed.
- **Checks and evidence:** Lab pieces were only checked locally, not in Safari. No site build yet.
- **Next action:** Start below and keep going through Phase 4 without waiting for Jake.

## Running unattended
- First, while Jake may still be at the keyboard, get every permission you will need: run `npm install` and start the dev server.
- Do not stop to ask questions. Where something is unclear, pick the option closest to the plan and Jake's words, and record it under "Decisions I made" in the PR description.
- If something is blocked, record it in the PR under "Not done", and carry on with everything else.
- Never merge. Never push to `main`. Never delete branches, files you did not create, or Sanity data.
- **No writes to the production Sanity dataset and no `sanity schema deploy`.** Put those under "After you merge" in the PR with the exact steps. New Studio fields stay empty, and an empty field renders nothing.
- No Co-authored-by or AI attribution lines in commits or the PR.
- The repo is public: do not commit `.claude/`, local absolute paths, or anything private.
- Free tier: push once per finished phase, not on every commit.
- Open PR https://github.com/jakedcl/jakedcl.com/pull/83 (photos page) is separate work. Leave it and Dependabot PRs alone. If `main` moves, rebase your branch.
- Read the site's `AGENTS.md` and the Next docs it points to before writing code. Update `AGENTS.md` for every new rule exception in the plan.

## Visual reference
A temporary copy of the needed lab pieces is in `lab/` next to this file: open the files in `lab/pieces/` directly; shared code is in `lab/lib/`. When the lab and Jake's words below differ, Jake's words win.

Jake's own words from the review:
- Header globe: "i want this to be aligned right at the JAKE DCL header ... in your 'TILTED (3D)' 'SIGNAL' mode. it would be nice to be at a globe angle spinning slowly like it is here. it should appear in the animation after JAKE DCL is spelt out, and should like zap out of thin air from atom to full size, already spinning really fast and slowing down to this slow speed you have here as its final state."
- 404: "implement it but the 404 text underneath is not visible on the parts that go over black lines maybe it needs some time of inversion effect when they overlap?" and "combine this [Poster 404] into the 404 page with the broken rings that make the net globe."
- Icons: "the '128' is my favorite choice of colors for each ring ... for the 32x6, can you replace the vertical black ring with blue and the horizontal black ring at the bottom with yellow. 64,32,and 16x12 all look great ... i plan to change the color arrangement so it would be nice to code this correctly where its not a mess to change everything that depends on this globe." (The "32" he likes there is the 1x view; the change is to the 32px icon, shown zoomed as 32x6.)
- Footer: "implement this and replace what we have now but make it work for sanity if thats how it was built before. make the font a bit smaller"
- Magnetic tiles: "code it right so we can have as many rectangles as we want and maybe change shapes down the line"
- Cursor: "put crosshair in /lab but not for trail i would like it if it showed our 4 colors trailing instead of this purplish mess"
- Globe SVG: "i plan on changing some of the rings but idk yet so we'll leave that open"

## Exact globe values
- Colors, latitudes: `#0a0a0a #e10600 #0a0a0a #e10600 #0a0a0a`. Longitudes: `#0066ff #f5c518 #0066ff #00a651`.
- Tilt 0.31076385555421465 rad (about 17.8 degrees). Spin 2.8198628761160256 rad (about 161.6 degrees). Rotation order: spin about vertical first, then tilt.
- Slow spin in the 3D view: 0.0003 rad per millisecond (one turn in about 21 s). Rings flat color, no lighting, thickness about 0.07 on a radius of 2.
- Header ring latitudes -50,-25,0,25,50; icons use the presets in `lib/globe3d.js`.
- **Mirror trap:** a three.js longitude `l` is azimuth `-l` in the canvas engine. To match the 3D view with the canvas engine, give the header longitudes 0,135,90,45 in the color order above. Icons keep the canvas presets, which is what Jake saw in Favicon & Tab. Compare both side by side with the lab.
- 32px preset after the change: latitudes (-45,0,45) = yellow, red, blue; longitudes (0,60,120) = yellow, green, blue. 16px stays as `coverColors` draws it now. Write every preset's colors explicitly in the config.

## Per-phase notes
1. **Globe + header.** Keep colors, angles and presets in one plain data file that the app and the `/lab` pages both read (for example a route that serves it as a script to the static pages). Pause drawing when off screen or the tab is hidden. Check the header with long section titles and at 320px wide.
2. **Icons.** `/favicon.ico` and the Apple icon come from the config. Keep the favicon route's note about Vercel and cached redirects in mind. Hide the Studio favicon field, keep its data.
3. **Footer + 404.** Footer marquee spans the window width. `not-found.tsx` is outside the portfolio layout. Check a real 404 status and that Studio redirects still work.
4. **/lab.** Static files under `public/lab/` plus a rewrite so `/lab` works and relative paths resolve. Copy only what the listed pieces need (`shared.css`, `lab-kit.js`, `globe3d.js`; check each piece for `three.min.js`). Leave out review notes, verdicts, `archive/`, and anything that reads like a note to Jake ("on the site these come from Studio"). Contact is `jake@dcldev.com`, no phone number. Email signature image URL must point at a file that exists on jakedcl.com. Add `noindex`, keep it out of the sitemap and menu, reserve `lab` in `routes.ts`.

## Review checklist (put it in the PR with results)
- Home: name types, globe zaps in and eases to slow spin; other pages show it spinning; reduced motion is still.
- Home still fits one screen on desktop; no sideways scroll at 320 and 390px.
- Tab icon at 16 and 32px, and `/apple-icon`.
- Footer links come from Studio, are keyboard reachable once each, and stop for reduced motion.
- A made-up URL gives the new 404; text readable over black rings.
- `/lab` and every piece load with no console errors; download and copy buttons click-tested.
- `/work`, a work item, `/experience`, `/skills`, `/about`, `/studio` still load.
- Review your own diff for bugs and fix them before marking the PR ready.

## Cleanup (required, last commit)
- `docs/internal/handoff/` is temporary. Once all phases are built and compared against it, delete the whole folder in a final commit. `lab` pieces that ship must already live in `public/lab/` and must not point into this folder.
- Then run `npm run lint` and `npm run build` again (lint may complain about the temporary folder before this).
- Confirm `git diff origin/main --stat` shows nothing under `docs/internal/handoff/`, and no stray scripts, screenshots, `.claude/` or scratch files. Delete only files this work created.
- Stop any dev server you started. After Jake squash-merges, GitHub removes the branch if auto-delete is on; do not delete it yourself.

## Finishing
Verify on a local production build, then on the Vercel preview (use the Vercel connector if the preview is protected; if you cannot reach it, say so). Real phones and Safari cannot be checked from here: list them for Jake. Put in the PR description: what changed per phase, checklist results, Decisions I made, Not done, After you merge. Then tell Jake to go review everything, with the full preview URLs for `/`, a 404 address and `/lab`, plus the PR link.
