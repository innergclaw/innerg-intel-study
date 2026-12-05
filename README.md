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
