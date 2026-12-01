# A2UI Lab and codelab: MeghManthan 2026

Hands-on material for "Building Dynamic Interfaces with Gemini and A2UI", GDG Cloud New Delhi, 5 Dec 2026.

- `lab/`: the A2UI Lab page (React, Vite). Official `@a2ui/react` renderer, `@a2ui/agent` SDK for prompt and validation, Gemini called from the browser with the attendee's own key.
- `codelab/codelab.md`: the codelab in claat markdown. `codelab/img/`: screenshots taken from the real lab.
- `scripts/build-codelab.mjs`: builds the codelab into claat's HTML on Google's open-source codelab elements.
- `scripts/record.mjs`: records real Gemini answers for the "recorded answers" mode.
- `HELPERS.md`: one-page sheet for workshop helpers.
- `scripts/shoot.mjs`: retakes the codelab screenshots (needs the dev server on :5174 and `dist/` served on :4174).

```bash
npm install
GEMINI_API_KEY=... npm run dev      # lab at http://localhost:5174 (dev only: your key is injected)
npm run build                       # dist/lab and dist/codelab, no key inside
python3 -m http.server 4174 --directory dist   # http://localhost:4174/codelab/ and /lab/
npm run deploy                      # build, check for keys, publish to GitHub Pages
```

Live: https://ishan-1010.github.io/a2ui-codelab/ (codelab) and https://ishan-1010.github.io/a2ui-codelab/lab/ (lab).

This is a community codelab, not an official Google codelab. `lab/src/data/catalog.json` is the A2UI basic catalog v1 from [a2ui-project/a2ui](https://github.com/a2ui-project/a2ui) (Apache-2.0). The codelab page uses Google's open-source [codelab elements](https://github.com/googlecodelabs/tools) (Apache-2.0).
