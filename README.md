# Jake DCL

Portfolio for Jake DeCore-Lurker at [jakedcl.com](https://jakedcl.com). Next.js App Router, Tailwind, and Sanity Studio.

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). No `.env` file is required. Sanity falls back to project `we7xgg1a`, dataset `production`.

Sanity images are resized by `cdn.sanity.io` (`src/lib/sanityImageLoader.ts`), not by Vercel image transformations.

Everything on the site is edited in Studio at `/studio` (Sanity login needed): each page's text and SEO, Search & sharing, the favicon, Work items (drag to reorder), and Redirects. Nothing is hardcoded; an empty field is simply not shown. Changes go live within about a minute without a redeploy. See `AGENTS.md` for the Studio map and the short list of things that stay in code.

`npm run lint` and `npm run build` cover the site and Studio.

## Contact form (production)

The homepage contact modal posts to `/api/contact` and sends mail through the [Cloudflare Email Sending REST API](https://developers.cloudflare.com/email-service/api/send-emails/rest-api/). The sending domain must be onboarded in Cloudflare Email Service (DNS is on Cloudflare for `jakedcl.com`).

Set these in Vercel (and locally if you test sends):

| Variable | Required | Purpose |
| --- | --- | --- |
| `CLOUDFLARE_ACCOUNT_ID` | Yes | Cloudflare account that owns Email Sending |
| `CLOUDFLARE_EMAIL_API_TOKEN` | Yes | API token with permission to send email |
| `CONTACT_FROM_EMAIL` | Yes | Verified sender address, e.g. `contact@jakedcl.com` |
| `CONTACT_FROM_NAME` | No | Display name for `from` (default `jakedcl.com`) |
| `CONTACT_TO_EMAIL` | No | Inbox for submissions (default `jake@dcldev.com`) |

Without the required variables, the API returns a generic error and the form shows its Studio error message.
