# Asia’s NextGen Democracy Movements & Initiatives

The "Our network" globe page: youth-led organizations working for democracy across Asia, on a turnable globe.
Astro + React, ported from the design board "Our network — globe page" (claude.ai Design artifact "Younan Global Fellows network").

## Develop

```bash
npm ci
npm run dev          # http://localhost:4321
npm run check        # type-check (astro check)
npm run build        # type-check, then build → dist/
npm run preview      # serve dist/
npm run check:base   # build under /test-base/ and check every asset URL resolves there
```

Node 22.18+ (runs `tools/check-base.ts` with Node's built-in TypeScript support).

## Layout

| Path | What |
|---|---|
| `src/pages/` | `/` (English) and `/ko/` (Korean); both render `src/components/site/Page.astro`, which puts the pieces below together |
| `src/components/site/` | Header with the About menu, footer with credits and open-source list (Astro, static) |
| `src/components/network/` | The interactive part (React). `Network.tsx` holds which place is open; `Globe.tsx` turns, zooms and draws; `Panel.tsx` shows the organizations |
| `src/i18n/` | Page text in English and Korean, and which data to show in which language |
| `src/globe/` | Everything behind the globe that isn't UI: places and pin positions, projection, motion, drawing |
| `src/globe/geo.ts` | Natural Earth land dots and borders (generated, do not edit) |
| `src/styles/` | One stylesheet per part; shared colours and spacing in `base.css` |
| `src/design/` | Soople System components and CSS |
| `src/assets/` | NanumSquare Neo fonts, logo, favicon, and the link-preview images `share-en.png` / `share-ko.png` (1200 × 630) |
| `data/organizations.json` | The organizations shown on the globe |
| `tools/check-base.ts` | Subpath URL check |
| `tools/build-land.ts` | Regenerates the land dots in `geo.ts` |

## Languages

English is at `/`, Korean at `/ko/`; the toggle in the header links the two. Astro's `ClientRouter` swaps the text
in place and the globe island is persisted, so the open organization, filter, globe position and scroll stay. All page text is in `src/i18n/messages.ts`.

In `data/raw/organizations.csv`, the columns `유형(EN)`, `핵심 테마(EN)` and `주요 활동·성과(EN)` hold the English text
(themes separated by commas). While a cell is empty, the English page shows the label with "—", and the list cards leave it out.
Korean notes and contact labels are left out of the English page. Fill a cell, then run the script below.

## Updating the organizations

`data/organizations.json` is the source of truth. It is built from the spreadsheet export:

```bash
python3 scripts/build_organizations.py   # data/raw/organizations.csv → data/organizations.json
```

Commit the regenerated JSON; CI does not run Python.
A new country needs a pin position: add it to `PLACE_POS` in `src/globe/places.ts`
(the build warns `No globe position for …` and skips that country until you do).
A country also needs borders in `src/globe/geo.ts` to light up on hover.

## Deploy (GitHub Pages)

`.github/workflows/deploy.yml` builds every pull request, and builds and deploys on push to `main` (or a manual run).

One-time setup, by hand: **Settings → Pages → Build and deployment → Source: GitHub Actions**.

Until a custom domain is set, the site is served at `https://<owner>.github.io/<repo>/`; the workflow takes that base path
from `actions/configure-pages`, so nothing needs to change when the repo is renamed.

### Custom domain

1. Point the domain's DNS at GitHub Pages ([docs](https://docs.github.com/pages/configuring-a-custom-domain-for-your-github-pages-site)).
2. Settings → Pages → Custom domain: enter it.
3. Settings → Secrets and variables → Actions → Variables: add `SITE_DOMAIN` = the domain (e.g. `network.example.org`).

With `SITE_DOMAIN` set, the build uses base `/`, site `https://<SITE_DOMAIN>`, and writes `dist/CNAME`.
Locally: `SITE_DOMAIN=network.example.org npm run build`.

## License

The source code is under the [MIT License](LICENSE). It does not cover:

- `data/`: information about the organizations, including their contacts; no license is granted
- `src/assets/younan-logo.png`, `favicon.svg`, `share-en.png`, `share-ko.png`: Younan's name and branding; all rights reserved
- `src/assets/fonts/`: NanumSquare Neo, © NAVER Corp., [SIL Open Font License 1.1](src/assets/fonts/OFL.txt)

Other third-party work and its licenses are listed under "Open source & data" in the site footer (`src/components/site/OpenSource.astro`).
