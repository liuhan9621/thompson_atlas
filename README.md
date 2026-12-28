# Thompson Atlas

An English reference catalogue for Richard Thompson’s groups **F**, **T** and **V**. Browse by property, topic or year. The A–Z index groups shared terms on one line. Each record number opens the corresponding statement, definitions, proof attribution and source location.

| Group | Model | Records in the initial catalogue |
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

Use Node.js 22.13 or later and npm. From a fresh checkout, install the locked dependencies, build the app and initialize the local D1 database.

```sh
npm ci
npm run build
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0000_redundant_marvex.sql
npm run dev -- --host 127.0.0.1
```

Open [the local catalogue](http://127.0.0.1:5173/). Run the initial migration once per fresh local database. On subsequent visits, start the development server with the last command.

## Authentication and data

The catalogue ships as JSON. The submission and review features use a Cloudflare D1 binding named `DB`. The migration creates empty tables. Deployment metadata, account records, editorial data, local secrets and database files are excluded from this repository.

Local development uses a simulated sign-in on loopback. Production requires a trusted authentication gateway that strips incoming identity headers and supplies authenticated user details to the application. Keep the worker behind that gateway. Configure `ATLAS_OWNER_EMAIL` privately in the hosting environment. This full-stack app requires a server runtime for the review workflow.

## Contributing

For a correction, identify the record by its ID and include the statement with all hypotheses, a primary source, a version-specific theorem or page reference, and evidence for any priority claim. Use the existing index term when the same property holds for another group.
