# solotick-labs

SoloTick Labs — Modern glassmorphism fintech & trading analytics web platform.

![CI](https://github.com/zbirali52-art/solotick-labs/actions/workflows/ci.yml/badge.svg) ![License](https://img.shields.io/badge/License-MIT-yellow.svg) ![Stack](https://img.shields.io/badge/Stack-JavaScript-blue)

## Problem & Use Case

SoloTick Labs — Modern glassmorphism fintech & trading analytics web platform. Built and maintained by `zbirali52-art` as a focused, production-oriented tool — see the architecture and original notes below for the exact workflow it serves.

## Architecture & Features

- `.env.example`
- `.github`
- `.gitignore`
- `BRAND_AND_GLASSMORPHISM_GUIDE.md`
- `LICENSE`
- `README.md`
- `app.js`

```mermaid
flowchart LR
    User[User / Operator]
    envexample[.env.example]
    github[.github]
    gitignore[.gitignore]
    BRANDANDGLASSMORPHISMGUIDEmd[BRAND_AND_GLASSMORPHISM_GUIDE.md]
    LICENSE[LICENSE]
    READMEmd[README.md]
    appjs[app.js]
    User --> envexample
    envexample --> github
    github --> gitignore
    gitignore --> BRANDANDGLASSMORPHISMGUIDEmd
    BRANDANDGLASSMORPHISMGUIDEmd --> LICENSE
    LICENSE --> READMEmd
    READMEmd --> appjs
```

## Tech Stack & Project Structure

- **Primary stack:** JavaScript
- **License:** MIT

```
.github/
  workflows/
    ci.yml
fonts/
  inter-latin-ext.woff2
  inter-latin.woff2
  jakarta-latin-ext.woff2
  jakarta-latin.woff2
images/
  favicon.svg
lib/
  lenis.css
  lenis.min.js
  lightweight-charts.js
  open-book.js
  open-forms.js
pinescript/
  SoloTick_Labs_Pro.pine
  SoloTick_Labs_Pro.txt
stream/
  stream_to_youtube.py
  youtube_stream.log
  youtube_thumbnail.jpg
  youtube_thumbnail.png
  youtube_thumbnail_nifty.jpg
  youtube_thumbnail_nifty.png
.env.example
.gitignore
app.js
BRAND_AND_GLASSMORPHISM_GUIDE.md
deploy_netlify.py
index.html
LICENSE
manifest.webmanifest
netlify.toml
README.md
styles.css
tailwind.config.js
tailwind.css
tailwind.input.css
test_suite.py
webgl-bg.js
```

## Quick Start

```bash
cp .env.example .env   # fill in your values; never commit .env
python3 -m http.server 8000   # then open http://localhost:8000
open index.html directly in a browser
node --test tests/   # run the test suite
```

## Configuration

All configuration is via environment variables. Copy `.env.example` to `.env` and fill in values — real secrets are never committed.

## Roadmap / Security Notes

- Keep dependencies pinned and environment-variable driven; rotate any credential that was ever committed.
- Run the test suite and CI on every change; keep entrypoints (`index.html`, `manifest.json`, deployment configs) intact.

