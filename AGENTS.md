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

- `/` — intro (big title, name, homepage contact links from Site-wide footer links, bio, featured projects rotator)
- `/work`, `/experience`, `/skills`, `/about` — one section each. A section is hidden (menu + page 404) when its page name is empty in Studio.
- `/work/[slug]` — one page per work item (slug = the item's Page address in Studio). 404 for an unknown slug or when the Work page name is empty.
- Permanent redirects in `next.config.ts`: `/projects` → `/work` and `/projects/:slug*` → `/work/:slug*`.
- `/studio` — Sanity Studio.
- `/lab` — static design experiments in `public/lab/` (index + `pieces/*.html`), served by a rewrite in `next.config.ts`. Not in the menu or sitemap, `noindex`, `lab` is a reserved path. Their text lives in code (exception below). They read the globe from `/lab/lib/globe-config.js`, a route that serves `src/lib/globe/config.json`. `public/lab/email/globe-128.png` is a snapshot for the email signature piece and does not follow recolors.
- `/photos` — photo gallery from Studio (`photosPage`). Not in the menu or sitemap when **Show in menu** is off (default); page metadata uses `noindex,nofollow`; `photos` is a reserved path. 404 when the gallery has no images.
- Anything else goes to `src/app/[...path]/page.tsx`: the rules in Studio > Redirects (exact path, or `/old/*` → `/new/*`), else 404. Redirects cannot take over a real page path (`RESERVED_FIRST_SEGMENTS` in `src/lib/routes.ts`; Studio blocks them).

## Content (do not mix sources)

Jake edits only in Studio. **No copy, SEO text, URLs, or redirects in code, and no fallbacks: an empty field renders nothing.** One singleton document per Studio item (fixed `_id` = type name):

| Studio item | Document | Powers |
| --- | --- | --- |
| Site-wide | `siteGlobals` | Big title, name, tagline, footer links (shown as the running footer strip), screen-reader texts, 404 page (heading, text, link, click hint) |
| Homepage | `homePage` | Bio, links, featured block label, home SEO. Featured projects = projects with `featured` on, in list order |
| Work | `projectsPage` + `project` docs | Page name/SEO and shared work-item-page labels (visit site link, GitHub source link, screenshot viewer); work items (name, slug, short description, link, featured + optional homepage pitch, photos, rich-text `details`, per-item SEO). Order = drag-and-drop (`orderRank`, @sanity/orderable-document-list). Item facts only from `docs/PROJECT_BRIEFS.md`. |
| Experience / Skills / About | `experiencePage` / `skillsPage` / `aboutPage` | Page name (menu label + tab title), content, SEO |
| Photos | `photosPage` | Optional intro, image grid, lightbox labels, SEO; **Show in menu** adds the nav button (default off) |
| Search & sharing | `seoSettings` | Site address/name, keywords, author, share image, generated card text, app/manifest text (the old favicon field is hidden; icons are drawn from the globe config), indexing + hidden paths |
| Redirects | `redirects` | Redirect rules (from, to, permanent) |

The old `settings` doc (`9dae2a8c-ff4f-4d8c-8cf6-411f02301eaf`) is kept read-only and hidden from Studio; nothing reads it. Do not delete it. `caseStudyPage` (old /showcase) is a read-only archive, out of the Studio menu; its content lives in the Logiparty project.

Queries: `src/sanity/lib/queries.ts`. Normalizing: `src/lib/content.ts`.

### Allowed to stay in code (keep this list current)

Menu colors and order (`src/lib/sections.ts`), portfolio type/color/spacing tokens (`globals.css`, `src/lib/portfolioUi.ts`), fonts/layout/animation/design colors, the dcldev footer mark (`Footer.tsx`, `public/by-dcldev.png`), all text on the `/lab` pages (public design experiments, contact is `jake@dcldev.com`, no phone number), the “404” numeral and the footer ★ separator (decorative), the “could not load” texts (`LoadError.tsx`, `error.tsx`, shown when Sanity is down), Sanity connection config (`env.ts`), the net globe (colors, ring angles, tilt, spin: `src/lib/globe/config.json`; one file feeds the header globe, the browser tab and phone icons, the 404 page and `/lab`), plus technical constants: `lang="en"`, og locale `en_US`, manifest colors/start_url/display, googleBot directives, JSON-LD `@type: Person`, separators (` - `, `, `), gallery counter (1 / 3), decorative arrows (← ↗), the 3-second screenshot rotation timing, image size defaults, OG card + phone icon layout, the reserved route list, `/photos` and `/lab` `noindex,nofollow` metadata.

## Design — Signal Max (live)

Cream paper stage (`#f6f3ec` / `--background`), ink, signal yellow/blue/red/green, paper grain. Text-first page. Tokens in `src/app/globals.css`.

Fonts (`src/app/layout.tsx`): Syne (display — never remove), Bricolage Grotesque (shape), IBM Plex Mono (utility), Helvetica (body).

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