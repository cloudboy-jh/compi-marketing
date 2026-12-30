# Compi website

Static HTML, CSS and JavaScript for Compi. No application framework or runtime dependencies.

## Build and check

```sh
npm ci
npm run build
npm run check
```

The build generates `docs.html`, the chapters and search index in `guide/`, validates local links and search destinations, and copies allowlisted public files into `dist/`. Markdown rendering uses a pinned build-time dependency; the deployed site has no runtime package dependencies.

## Preview

After building, serve `dist/` with any static HTTP server, for example:

```sh
python -m http.server 8791 --bind 127.0.0.1 --directory dist
```

Open `http://127.0.0.1:8791` in a browser. Use `python3` instead of `python` where appropriate.

## Deploy to Cloudflare Pages

Requires Node.js and an authenticated Wrangler CLI with Pages access.

```sh
npm ci
npm run build
npm run check
wrangler pages deploy dist --project-name compi-marketing --branch main
```

Only `dist/` is deployed. The build checks local asset references and copies an explicit public-file allowlist, excluding design drafts, local skills and repository metadata.

Production: https://compi.dev (the custom domain of the `compi-marketing` Pages project; `/docs.html` redirects to `/docs`).

This is a direct-upload Pages project. Pushing to GitHub does not automatically deploy it; run the deployment command after approving a change. Custom-domain attachment is separate.

## Documentation sources

`/docs.html` opens the field guide. Search covers all chapters, including collapsed details and individual commands. Old chapter bookmarks such as `/docs.html#chat` open the corresponding guide page. `tools/generate-docs.mjs` uses the checked-in `content/0.12.0/` snapshots. The CLI reference comes from the release's actual `help.rs` catalogue, with `{programs}` and `{agents}` expanded to every chat agent the release names, and provenance in `cli.json`.

Keep chapters task-focused. Link to the relevant release manual for advanced settings and exceptions rather than copying sections into the guide. Search lists matching manual sections after local results. Keep `content/guides/AGENT_WORKFLOW.md` identical to the product repository’s `docs/user/AGENT_WORKFLOW.md`.

To refresh the pinned sources from a local Compi checkout:

```sh
node tools/import-docs.mjs PATH_TO_COMPI_REPOSITORY v0.12.0
npm run build
npm run check
```

For a new release, update the version in the generator as well as importing that tag, then delete the previous release's `content/` snapshot. Keep documentation claims tied to the published release, not development `main`. Do not edit generated `docs.html` or `guide/` directly. Shared `theme.js` keeps the saved appearance consistent between the landing page and documentation.

## Content and appearance

- Downloads and platform caveats are pinned to the published Compi 0.12.0 release.
- The site follows the system appearance until a visitor selects Light or Dark. The terminal theme preview is separate and uses real Compi captures, never recolored screenshots.
- The pixel-art Compis follow the site’s day and night settings. Pause the animation on the illustration, or use your system’s reduced-motion preference for a still scene.
- Choose an agent below the desk to copy its native chat command or open its sign-in instructions.
- The product tour shows Compi 0.12.0 running two OMP threads, a three-terminal split, four terminal themes and notification settings. Phones show a crop of each chat instead of a wide window. The file and browser split and the diff for commit `77d6899` show earlier sessions. The silent reconnection clip follows one process through closing and reopening the window.
- The five agent marks come from Compi’s `crates/compi-client/assets`. Claude and OpenAI use [LobeHub Icons](https://github.com/lobehub/lobe-icons) under the [MIT license](assets/lobehub-LICENSE.txt).
- `assets/compi-social-preview.png` is the shared 1280×640 preview from the product repository. Older source captures are kept out of the public build.
