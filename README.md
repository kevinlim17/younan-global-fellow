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
| `src/pages/index.astro` | Page shell: header, footer, styles |
| `src/components/Network.tsx` | Intro, globe, pins and panel (React island) |
| `src/components/geo.ts` | Natural Earth land dots and borders (generated, do not edit) |
| `src/design/` | Soople System components and CSS |
| `src/assets/` | NanumSquare Neo fonts, logo |
| `data/organizations.json` | The organizations shown on the globe |
| `tools/check-base.ts` | Subpath URL check |

## Updating the organizations

`data/organizations.json` is the source of truth. It is built from the spreadsheet export:

```bash
python3 scripts/build_organizations.py   # data/raw/organizations.csv → data/organizations.json
```

Commit the regenerated JSON; CI does not run Python.
A new country needs a pin position: add it to `PLACE_POS` in `src/components/Network.tsx`
(the build warns `No globe position for …` and skips that country until you do).
A country also needs borders in `src/components/geo.ts` to light up on hover.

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
