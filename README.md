# Thompson Atlas

An English reference catalogue for Richard Thompson’s groups **F**, **T** and **V**. Browse by property, topic or year. The A–Z index groups shared terms on one line. Each record number opens the corresponding statement, definitions, proof attribution and source location.

| Group | Model | Records in the catalogue |
| --- | --- | ---: |
| F | Unit interval | 280 |
| T | Circle | 94 |
| V | Cantor space | 128 |

## Catalogue and references

The initial catalogue contains 502 records under 444 index terms. The coverage is ongoing. A dated preprint documents a public version of a result. Priority can remain uncertain, especially when a proof circulated in unpublished notes. Check the edition and theorem locator before citing a result.

| File | Contents |
| --- | --- |
| [app/f.json](app/f.json) | Statements and sources for F |
| [app/tv.json](app/tv.json) | Statements and sources for T and V |
| [app/terms.json](app/terms.json) | A–Z terms keyed by stable record IDs |
| [app/recent.json](app/recent.json) | Selected arXiv papers, versions and related records |

## Run locally

Use Node.js 22 or later and npm.

```sh
npm ci
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

To build the static site into `out/`:

```sh
npm run build
```

For a subpath preview matching GitHub Pages:

```sh
NEXT_PUBLIC_BASE_PATH=/thompson_atlas npm run build
```

## Deploy to GitHub Pages

This repository is configured as a fully static Next.js export (`output: "export"`) with automated deployment in [.github/workflows/deploy.yml](.github/workflows/deploy.yml).

1. Ensure the repository visibility is **Public** (required for free GitHub Pages and public GitHub Issue submissions).
2. Open repository **Settings → Pages**.
3. Under **Build and deployment → Source**, select **GitHub Actions**.
4. Push to `main` (or trigger **Deploy Thompson Atlas to GitHub Pages** manually in the **Actions** tab).

The workflow automatically configures `NEXT_PUBLIC_BASE_PATH` (including seamless switching to `/` if you later attach a custom domain) and publishes `out/` with `public/.nojekyll`.

## Contributing

Use **Contribute** or **Suggest a revision** on the website (with live KaTeX preview) to open a pre-filled public GitHub Issue, or open an issue directly using the templates in `.github/ISSUE_TEMPLATE/`.

For a correction, identify the record by its ID and include the statement with all hypotheses, a primary source, a version-specific theorem or page reference, and evidence for any priority claim. Use the existing index term when the same property holds for another group. Maintainers merge approved submissions into `app/f.json`, `app/tv.json`, and `app/terms.json`, after which pushing to `main` automatically rebuilds and publishes the site.
