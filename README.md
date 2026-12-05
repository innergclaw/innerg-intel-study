# INNERG INTEL

Official institutional homepage for innergintel.study, separate from the existing
InnerG Intelligence landing page. The six sections work as a simple directory
to our research, education, platforms, membership, and media.

Hosted solely on GitHub Pages from the root of main. Keep the apex Pages domain
configured as innergintel.study and do not change sibling subdomain or email
records when maintaining this site. Link the founder's visible name to NAS ~ Hub.

## Newsletter component

The existing HTML/CSS homepage stays static. A small Vite React island renders
the signup at the end of the directory. Source: `components/ui/wordmark-newsletter-signup.tsx`.
That is the shadcn `ui` alias so installs and imports resolve to
`@/components/ui` consistently. The React entry point is `newsletter.tsx`;
Tailwind and newsletter-specific styles are in `assets/newsletter.css`.
The homepage’s original styles are in `assets/style.css`. Tailwind preflight
is not loaded, so it does not restyle the existing homepage.

To work locally: `npm ci`, then `npm run dev`. Run `npm test` and
`npm run build` before committing. The built island is checked in at
`assets/generated/` because GitHub Pages serves the root of main.
For a fresh Vite TypeScript project, run `npm create vite@latest -- --template react-ts`,
install `tailwindcss @tailwindcss/vite`, and use `npx shadcn@latest init`
with `@/components/ui` as the UI alias. This repo is already configured;
do not rerun init over it.

Pulse uses the origin-restricted bridge deployed in `innergclaw/innerg-pulse`
and only confirms after the existing eight-digit email verification.
The newsletter uses Substack’s own embed; Substack owns its signup result.
Selecting both does not enroll a reader in both without the separate
Substack step. The site never stores email addresses itself.

Browser checks use isolated, mocked provider responses and never enroll a real
email. To run them, install the test browser with `npx playwright install chromium`
and run `npm run test:browser`. The component design is adapted from
[Kedhareswer Naidu’s Wordmark Newsletter Signup](https://preview.21st.dev/@kedhareswer/components/wordmark-newsletter-signup).

## Layout

The homepage uses a sticky sidebar (desktop, 960px and up) that becomes a drawer behind a Menu button on smaller screens. Sidebar behavior lives in `assets/nav.js`; layout and Style A colors live in `assets/style.css`. The footer holds the existing INNERG Pulse + Newsletter sign-up (`newsletter.tsx`, rebuilt with `npm run build` into `assets/generated/`). The display face is a Latin subset of Fraunces (SIL OFL) in `assets/fonts/`.

## Shared navigation (all INNERG INTEL sites)

Every INNERG INTEL site shows the same sidebar links, with innergintel.study as home. The one source for those links is **`assets/hub-nav.js`** in this repo (the `LINKS` list near the top), styled by **`assets/hub-nav.css`**.

Each site keeps an identical copy of both files next to its pages and loads it with one tag before `</body>`:

```html
<script src="hub-nav.js" defer></script>
```

Copies are vendored (not loaded from innergintel.study) so the nav still works on pages with a strict Content Security Policy and never depends on another site being up.

**Two modes**

- **Shell** (default, used by Pulse, InnerGReads, Market Pulse, SI Workshops, the Program, But SI Can, Team, Learn and Ecosystem): the script adds the sticky sidebar at 960px and up, an Explore button with a drawer below 960px, a footer with the INNERG Pulse and INNERG Newsletter sign-up, and the scroll-to-top arrow. There is no "Back to the hub" link.
- **Mount** (used here and on research.innergintel.study, which have their own sidebar shell): the script only fills `[data-innerg-nav="side"]` and `[data-innerg-nav="footer"]`. Page-only links go in `[data-innerg-local="before"]` or `[data-innerg-local="after"]` blocks inside the side container and are kept.

Optional attributes on the script tag: `data-no-top` (page has its own top button), `data-footer="off"` (no injected footer, for example an unsubscribe page), `data-layout="drawer"` (no persistent sidebar, for full-screen apps).

**Canonical links**

| Section | Link | URL |
|---|---|---|
| INNERG INTEL | Home | https://innergintel.study/ |
| | About INNERG INTEL | https://innergintel.study/#about |
| Learn | INNERG LEARN | https://innergclaw.github.io/innerg-learn/ |
| | SI Workshops | https://innergclaw.github.io/innerg-ai-classes/ |
| | InnerG Intelligence Program | https://innergclaw.github.io/innerg-ai-program-signup/ |
| Research + news | INNERG RESEARCH | https://research.innergintel.study/ |
| | INNERG PULSE | https://pulse.innergintel.study/ |
| | Labor brief | https://pulse.innergintel.study/labor/ |
| | INNERG Market Pulse | https://innergclaw.github.io/innerg-watchlist/ |
| Read + watch | InnerGReads | https://www.innergreads.study/ |
| | INNERG Newsletter | https://innergintelligence.substack.com/ |
| | YouTube | https://www.youtube.com/@innergintel |
| Community | INNERG ID membership | https://nasirr.innergintel.study/membership/ |
| | INNERG ECOSYSTEM | https://innergclaw.github.io/innerg-ecosystem/ |

**To change a link**

1. Edit `LINKS` in `assets/hub-nav.js` (and bump the version in its first line and in `assets/hub-nav.css`).
2. Merge that change here.
3. Run `scripts/sync-hub-nav.sh --check` to see which sites are out of date, then `scripts/sync-hub-nav.sh` to open one PR per site that copies the two files. Nothing is merged automatically.
