# AGENTS.md

Jake DCL portfolio (`jakedcl.com`). Next.js 16 App Router, React 19, Tailwind v4, Sanity v6 Studio at `/studio`. One service. Package manager: `npm`.

## Run

- `npm run dev` → `http://localhost:3000` (site + `/studio`)
- Also: `npm run build` | `start` | `lint`
- No `.env` needed for the public site. Fallbacks in `src/sanity/env.ts`: `projectId` `we7xgg1a`, `dataset` `production`. Needs outbound `*.sanity.io` / `cdn.sanity.io`.
- Pages read published content with `revalidate = 60` (`src/sanity/lib/fetch.ts`), so Studio edits show up within about a minute, no redeploy.
- `/studio` needs a Sanity login to author. Public pages do not.
- After changing schema files, run `npx sanity schema deploy` so Sanity tools/agents see the same schema.

## Routes

- `/` — overview (full-width hero: typed `myInfo.name` + globe, paragraph from `shortBio` only, CTAs, project cards). The sidebar matches other pages (globe + `bigTitle`, then Overview). Mobile has no top bar on `/`: the hero globe is the menu button.
- `/work` — mobile project index; wide view opens the first project (list + detail shell).
- `/work/[slug]` — one page per work item (slug = the item's Page address in Studio). Desktop keeps the project list beside the detail. 404 for an unknown slug or when the Work menu name is empty.
- `/about` — bio, About photos (only when there are some), unified equal-weight Stack icon grid (`#stack`, two rows of up to 13; names under the icons when wide, icon-only with the name on hover, focus or tap when narrow; from `skillsPage` `stackItems`), experience rows (from `myInfo` roles), education, optional AI workflow block; no separate Experience nav item.
- `/experience`, `/skills`, `/stack` — permanent redirects to `/about#stack` (`next.config.ts` plus app-route fallbacks).
- Permanent redirects in `next.config.ts`: `/projects` → `/work` and `/projects/:slug*` → `/work/:slug*`. Temporary host redirects (302): `dcldev.com` and `www.dcldev.com` → `https://www.jakedcl.com/work?client=1` (any path).
- Portfolio chrome: sticky sidebar (Overview, Work, Photos, About). On mobile, inner pages show the logo text (`bigTitle`, e.g. DCL DEV), the net globe beside the name, and a hamburger that opens the same sidebar panel (`MobileMenu.tsx`, `PortfolioSidebar.tsx`). The homepage hero globe is still the menu button there. The top bar is sticky on every page except `/`.
- `/studio` — Sanity Studio.
- `/lab` — static design experiments in `public/lab/` (index + `pieces/*.html`), served by a rewrite in `next.config.ts`. Not in the menu or sitemap, `noindex`, `lab` is a reserved path. Their text lives in code (exception below). They read the globe from `/lab/lib/globe-config.js`, a route that serves `src/lib/globe/config.json`. `public/lab/email/globe-128.png` is a snapshot for the email signature piece and does not follow recolors.
- `/photos` — photo gallery from Studio (`photosPage`). Opens on a full-screen satellite map when any photo has a location, else on the grid (also without WebGL, with a note). Map: MapLibre (`PhotoMaps.tsx`, `src/lib/photoMap*.ts`), zoomed out it is a globe that turns while idle; clustered photo pins, a Grid view button in the same spot as the grid's Map view button with Photos and Heatmap checkboxes under it, and a strip of the photos in view (first press on a photo moves the map to it, second opens the viewer, whose small map leads back to the large one). Grid: edge-to-edge CSS masonry in reading order (3 to 10 columns, `PhotosGallery.module.css`) with a floating Map view button. Must stay smooth with about 1,700 photos. In the main menu (label from Settings > Menu names). Page metadata uses `noindex,nofollow`; `photos` is a reserved path. 404 when the gallery has no images.
- Anything else goes to `src/app/[...path]/page.tsx`: the rules in Studio > Redirects (exact path, or `/old/*` → `/new/*`), else 404. Redirects cannot take over a real page path (`RESERVED_FIRST_SEGMENTS` in `src/lib/routes.ts`; Studio blocks them).

## Content (do not mix sources)

Jake edits only in Studio. **Text about Jake or his work, URLs, and redirects never go in code, and one fact lives in one place: an empty field renders nothing.** Small interface text (buttons, section headings, screen-reader names, 404, contact form) lives in `src/lib/labels.ts`. One singleton document per Studio item (fixed `_id` = type name):

| Studio item | Document | Powers |
| --- | --- | --- |
| My info | `myInfo` | Name, `title` (“What you do”), short bio, contact links, long bio, About photos, jobs, schools, certifications. Homepage paragraph = `shortBio` only; `title` follows the name in Google and browser tab titles and on the link preview card; Google, sharing, and app descriptions use `shortBio` |
| Homepage | `homePage` | Hero button labels, projects heading, optional all-projects link. Cards = featured projects |
| Work | `project` docs | Name, slug, one `description` (+ optional shorter `featuredPitch` for the homepage), links, `trait`, `isClientWork`, `traitNote`, `techStack` (keys from Stack), `howItWorks`, `details`, `demo`, photos, optional `search` text. Order = drag-and-drop (`orderRank`). Item facts only from `docs/PROJECT_BRIEFS.md` |
| Stack | `skillsPage` | `stackItems` (grid on `/about#stack`), optional AI workflow diagram |
| Photos | `photosPage` | Optional intro, photo uploads, grid, location map |
| Settings > Menu & site name | `siteGlobals` | Logo text (`bigTitle`), `menu` names (also the Work and About headings; empty hides Work or About) |
| Settings > Search & sharing | `seoSettings` | Link preview card, optional per-page replacement text (`pages`), site address, indexing, hidden paths, keywords |
| Settings > Redirects | `redirects` | Redirect rules (from, to, permanent) |

Google titles and descriptions are built by `autoSeo` (`src/lib/metadata.ts`). Do not add per-page SEO fields that repeat the bio.

Retired fields are `hidden` in the schema and retired documents (`aboutPage`, `experiencePage`, `projectsPage`, `caseStudyPage`) are read-only in `schemaTypes/archive.ts`, so no text is lost. Until the Studio Hub's one-time “Move my text into My info” button has run (`copyToMyInfo.ts`), `queries.ts` falls back to them and My info is locked.

The old `settings` doc (`9dae2a8c-ff4f-4d8c-8cf6-411f02301eaf`) is kept read-only and hidden from Studio; nothing reads it. Do not delete it.

Queries: `src/sanity/lib/queries.ts`. Normalizing: `src/lib/content.ts`.

### Allowed to stay in code (keep this list current)

Interface text in `src/lib/labels.ts` and live-demo status text (`src/lib/projectDemo.ts`), menu colors and order (`src/lib/sections.ts`), sidebar rotating nav bars (Work Menu lab pattern; `PortfolioSidebar.tsx`, `globals.css` `.sidebar-bar-nav`), Signal Cursor trail overlay (`SignalCursorTrail.tsx`; sidebar rail only; main column keeps native cursor), homepage hero CTA hover color rolls (`Opt1SignalCtaLink.tsx`, `src/lib/opt1CtaHoverColors.ts`), pointer fisheye experiment (`PointerFisheye.tsx`; off on `/photos`, where a full-height canvas and filter freeze the browser; SVG displacement on `.portfolio-fisheye-filter-target`, warp-grid canvas behind main content + colored ripple waves on `.portfolio-fisheye-surface`; Safari and iOS skip the SVG displacement and keep the grid; tunables in `POINTER_FISHEYE_TUNING` in `src/lib/pointerFisheye.ts`), whole-page 35mm film grain (`FilmGrainOverlay.tsx`, `filmGrain.ts`; static tiled `feTurbulence` data-URI on `.portfolio-film-grain`, plain blending, no page SVG filter), sidebar layout breakpoints and flow-diagram chrome (`globals.css` `.portfolio-opt1`, `FlowDiagram.tsx`), stack icon files (`public/stack-icons/*.svg`, resolved by `iconSlug` in `src/lib/stackIcon.ts`), portfolio type/color/spacing tokens (`globals.css`, `src/lib/portfolioUi.ts`), fonts/layout/animation/design colors, the dcldev footer mark (`PortfolioSidebar.tsx`, `public/by-dcldev.png`), all text on the `/lab` pages (public design experiments, contact is `jake@dcldev.com`, no phone number), the “404” numeral and the footer ★ separator (decorative), the “could not load” texts (`LoadError.tsx`, `error.tsx`, shown when Sanity is down), Sanity connection config (`env.ts`), the net globe (colors, ring angles, tilt, spin: `src/lib/globe/config.json`; feeds sidebar/mobile globe, browser tab and phone icons, 404, `/lab`), plus technical constants: `HOME_HERO_NAME_FALLBACK` (`src/lib/content.ts`, empty My info name on `/`), `lang="en"`, og locale `en_US`, manifest colors/start_url/display, googleBot directives, JSON-LD `@type: Person`, separators (` - `, `, `), gallery counter (1 / 3), photo map controls, default map view and map status messages, heatmap data and colors (`src/data/heatmap-*.geo.json`, coarse grids made by `scripts/heatmap-geojson.mjs`; exact routes never go in the repo; `src/lib/photoMapHeatmap.ts`), accessible photo control defaults, decorative arrows (← ↗), flow step arrows, the 3-second screenshot rotation timing, image size defaults, OG card + phone icon layout, the reserved route list, `/photos` and `/lab` `noindex,nofollow` metadata, desktop `/work` first-project redirect width (`WorkDesktopRedirect.tsx`).

## Design — Signal Max (live)

Cream paper stage (`#f6f3ec` / `--background`), ink, signal yellow/blue/red/green, paper grain. Text-first page. Tokens in `src/app/globals.css`.

Fonts (`src/app/layout.tsx`): Geist Sans (site sans, display, shape via CSS tokens), Geist Mono (utility/mono). `/lab` static pieces keep their own stack in `public/lab/lib/shared.css`.

## Code map

- Pages: `src/app/(portfolio)/` (home, sections, project pages), metadata routes in `src/app/`
- UI: `src/app/components/`
- Content + SEO: `src/lib/content.ts`, `src/lib/metadata.ts`
- Sanity: `src/sanity/schemaTypes/`, `structure.ts`, `singletons.ts`, `lib/`, `env.ts`

## How to work here

- Explain the approach before large UI or architecture changes; Jake wants to articulate the direction.
- Real copy only (no lorem). Every surface needs empty, loading, and error states.
- Preserve Signal Max. No new component library, auth, or database unless the task needs it.
- Prefer CSS + existing patterns over adding motion libraries.
- Keep this file short. Long briefs stay in `docs/` and are read only when the task needs them.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->