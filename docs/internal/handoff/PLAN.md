# jakedcl.com: bringing the design lab to the site (agreed 2026-12-02)

- Site repo: https://github.com/jakedcl/jakedcl.com (public repo). Live: https://jakedcl.com
- Lab reference: temporary copy in `lab/` next to this file.
- Read the site's `AGENTS.md` first. Local main was 1 commit behind `origin/main` when this was written.
- Built unattended on one branch and one PR, a commit per phase (changed from one PR per phase, 2026-12-02). Jake reviews at the end and merges. Runbook: `HANDOFF.md`.

## Phase 1: one globe, plus the header globe
- One source of truth for globe colors, ring angles, tilt and spin (Jake plans to recolor). Header, icons, 404 and /lab all read it.
- Port `lib/globe3d.js` (small canvas engine, flat colors) instead of adding three.js (about 600 KB file). Match the look of the lab's Net Globe "Tilted (3D)" view, "Signal" mode (`pieces/globe-spin.html`): ring latitudes -50,-25,0,25,50, longitudes 0,45,90,135.
- Header: globe right-aligned on the JAKE DCL line (`IntroName.tsx`, `PortfolioChrome.tsx`). After the name finishes typing it zaps out of nothing to full size, spinning fast, and eases down to the slow spin. This replaces the older caret-turns-into-globe idea.
- Agreed: about 72px desktop / 56px phone, sitting on the ink rule. Zap only on the home intro; other pages show it already spinning slowly. Reduced motion: still globe.

## Phase 2: favicon and phone icon
- Colors as in the lab's Favicon & Tab piece. 128, 64 and 16 unchanged.
- 32px change: bottom horizontal black ring becomes yellow (small preset `lat[0]`, latitude -45), vertical black ring becomes blue (`lon[2]`). Set these explicitly in the config instead of `coverColors`.
- Agreed: generate icons from the globe config, so a recolor updates them. Today they come from Studio > Search & sharing > Browser tab icon; that field would be hidden (data kept) and AGENTS.md's allowed-in-code list updated.
- Agreed: static icon only, no tab animations.

## Phase 3: footer and 404
- Footer: lab Footer Marquee replaces the current footer link row, smaller type than the lab. Labels and links stay from Studio (`siteGlobals.footerLinks`). Keep the dcldev mark. First copy focusable, repeats hidden from screen readers, stops for reduced motion. Check the one-screen home layout (`.home-fit`) and phone widths.
- 404: combine Broken Globe (rings drift apart, click to reassemble) with Poster 404 (four color plates / Riso feel). Text over dark rings must stay readable (try an inversion blend). Heading, text and home link stay from Studio; any new words (the click hint) need a Studio field. The "404" numeral goes on the allowed-in-code list.

## Phase 4: jakedcl.com/lab
- Agreed: static copies of the lab pieces under `public/lab/`, with one index page at `/lab`. Not in the menu, not indexed, `lab` added to `RESERVED_FIRST_SEGMENTS`. Needs an AGENTS.md exception: lab text lives in code.
- Pieces: Warp Grid (multicolor pulse), Goo Blobs (maybe a playground later), Magnetic Tiles (any number of tiles, shapes changeable later), Globe SVG, Loaders (all), Signal Cursor (crosshair; trail in the four signal colors, replacing the purple mix), Work Menu, Scroll Globe, Globe Share Cards, App Icons, Globe Sprite, Business Card, Email Signature, Wallpapers.
- Public repo and public page: contact email is `jake@dcldev.com`; no phone number.

## Not in this build
- Cut: Nav Slider, Work Listings.
- Extruded Wordmark with a pixelated, Sony VX1000-style globe: explore in the lab first.
- Future recolor, undecided: horizontals blue, yellow, green, red, blue top to bottom; verticals all black; maybe one ring removed as in Wallpapers.
- Not reviewed: Motion Map, Stroke Globe, Copy Stamp, Sticker Sheet.

## Answered
- The unfinished Loaders note is dropped: bring the loaders to /lab as they are.
- The business card email is `jake@dcldev.com` (already changed in the lab).
