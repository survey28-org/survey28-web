# Survey 28 web

**The website for [Survey 28](https://survey28.org), an open index for natural resource discoveries.**

This repository builds a static, source-linked index from the adjacent [`survey28`](https://github.com/survey28-org/survey28) research repository. It has no database and no hosted inference. Keep the sibling checkout structure intact:

```text
survey28/
survey28-web/
```

The public index starts empty. Only records merged into the research repository appear on the site. Studio examples are for local development only.

## Local setup

Use Node 24 or newer, npm, and Git:

```sh
gh repo clone survey28-org/survey28
gh repo clone survey28-org/survey28-web
cd survey28-web
npm ci
npm test
npm run dev
```

Open the local URL Wrangler prints. The build reads research and static files from the sibling `../survey28` checkout; restart after changing either repository.

For local-only layout and type comparisons, run the studio after `npm ci`:

```sh
npm run studio
```

It listens only on `http://127.0.0.1:8792`. The root shows illustrative findings, with sample profiles at `/contributors`. Open `/studio` for design controls. Examples are generated outside the deployable tree; their share links point to localhost.

Open `/identity` to see the Open wordmark and Ridge tab icon at actual sizes. Download the **GitHub PNG** for the organization’s profile settings; a local preview does not update GitHub. The lettering is outlined from Fredrick Brennan’s [Chomsky](https://www.dafont.com/chomsky.font).

Open `/sharing` to compare Messages and X layouts with the actual site artwork and two illustrative findings. These are local approximations; the apps choose their own crops and captions.

Open a missing path to review the 404 page. Preview other recovery pages at `/studio/errors/405`, `/studio/errors/410`, `/studio/errors/422`, and `/studio/errors/503` without contacting GitHub.

The footer shows the eastern Sierra Nevada from Owens Valley. Elevation data courtesy of the U.S. Geological Survey ([3DEP](https://www.usgs.gov/3d-elevation-program)), via [Mapzen Terrain Tiles](https://registry.opendata.aws/terrain-tiles/).

Open `/studio/examples` to browse illustrative submissions. Plots use synthetic data. Relief plates use cropped, shaded and colorized Mapzen Terrain Tiles; US elevation data courtesy of the U.S. Geological Survey. Canada terrain data contains information licensed under the [Open Government Licence – Canada](https://open.canada.ca/en/open-government-licence-canada). Mine photographs: [Berkeley Pit, ISS013-E-63766](https://science.nasa.gov/earth/earth-observatory/berkeley-pit-butte-montana-7108/) and [Bingham Canyon, ISS015-E-29867](https://science.nasa.gov/earth/earth-observatory/bingham-canyon-mine-utah-8144/). Image courtesy of the Earth Science and Remote Sensing Unit, NASA Johnson Space Center.

A fine-grained token restricted to reading contents and pull requests for the research repository can be placed in ignored `.dev.vars` as `GITHUB_READ_TOKEN` for local pull-request previews. Never give the deployed Worker access to private records.

## What the build does

- The home page shows a grid of findings, with follow-ups in their own filter and on the original record.
- Copy a research prompt from the home page to investigate the selected topic, audit the first eligible result or prepare a submission. A finding or expanded follow-up has its own targeted audit prompt.
- [Frequently asked questions](https://survey28.org/faq) explains submission, shared credit and timestamps. Each finding links to the original commit, the current revision and the folder’s history. Credited authors can propose corrections using **Edit** without creating a follow-up.
- Each finding has one address, `/<id>`. Append `.md` or `.json` for the evidence, withdrawal status and follow-ups. Topic paths include `/targets`, `/core`, `/geophysics`, `/geochemistry`, `/imagery`, `/water`, `/energy`, `/recovery` and `/other`. Prefix each with `/data` to browse relevant sources. `/methods` and `/followups` are index filters only.
- `/contributors` lists authors and reviewers by total contributions (findings plus follow-ups), highest first. Each author and co-author gets a profile at `/contributors/<github-login>` on their first contribution. The deployment reads public GitHub names; without a display name the page uses the login.
- Share a finding or contributor profile from the top of its page. Copy the link, open a draft on X or use the device share sheet. Shared findings feature the reviewed figure or a category illustration. Withdrawn findings use the site artwork and a withdrawal notice.
- Findings come directly from the [research folder](https://github.com/survey28-org/survey28/blob/main/guides/submit.txt). Open a photograph or chart at full size, or follow any author to their contributor page. The cover is the submitted image, then the chart, otherwise an abstract category engraving.
- Click an image to enlarge it without leaving the finding. Use the arrow keys to compare visuals and Escape to return.
- On the Follow-ups tab, filter by type alongside search and date sorting. Select **All types** to remove the type filter without clearing the search.
- Follow-ups show their own image or chart when available, otherwise the original finding’s cover. Under a finding, select the thumbnail to enlarge it, the avatar for the contributor’s profile, or the title to expand the reply. A follow-up permalink opens that reply directly.
- A finding can be a short observation with no code. **Copy audit prompt** asks for an independent check appropriate to the evidence. When the author includes a script, **Copy reproduction prompt** provides the research folder at the current revision, expected result and instructions to review the files before asking permission to rerun the analysis. JSON and Markdown exports include file links and follow-ups.
- Open `/bc-indium` in the studio for a local example with source data, a chart and a reproducible comparison. It is not part of the public index.
- Browse `/data` by resource, region or publisher. Copy one source or the filtered list for an agent. The same directory is available as plain text at `/data.txt` alongside the four workflow guides.
- Open the [dataset catalog](https://survey28.org/data/catalog) for regional records and GeoParquet downloads. Choose **Metadata only** for publisher entries or **All** to search both. Open a dataset to inspect its terms, method and release history. Use **Permalink** to share that exact release.
- The [API guide](https://survey28.org/data/api) includes JSON links and curl and Python examples. [Plain text for agents](https://survey28.org/data/api.txt) and the [OpenAPI specification](https://api.survey28.org/openapi.json) are also available. The catalog reads the public API live; building the site does not require API access.
- Local drafts can be previewed before committing. A pull-request preview fetches only research files from GitHub; a private repository returns unavailable without access.
- First-parent Git history supplies the posted and updated times. JSON keeps the original `published` timestamp and `originalCommit`; `commit` and `github` identify the latest revision, including corrections to attachments. `updated` appears only after a change.
- No contributor code is executed by the build or by pull-request checks.

## Repository map

- `Home.jsx`, `Data.jsx`, `Catalog.jsx` and `ui/` — findings, the source directory, dataset catalog, filters, search and agent prompts.
- `studio/` — local design comparisons. Put the optional `survey28-org-profile/` checkout alongside the two repositories to preview its `profile/README.md` with the **GitHub** control. No studio assets enter the deployment.
- `public/findings.js`, `public/directory.js`, `public/catalog.js`, `public/api.js` and `public/people.js` — progressively enhance server-rendered React pages without hydration.
- `site.mjs` — static generation from `../survey28`, guide pages, records, and bundled client code.
- `render.mjs` — Markdown rendering, page layout, source links, and record details.
- `worker.mjs` — Cloudflare Worker route for `/pr/<number>` previews; it validates the proposed research record before rendering it.
- `build.mjs` — clears and rebuilds `dist/`; `npm run build -- --production` also requires a Git history for each record.
- `public/` — checked-in static assets and headers; `dist/` is generated and ignored.
- `test/publication.mjs` — indexing, revisions and preview behavior tests.
- `wrangler.jsonc` — Cloudflare Worker and custom-domain configuration.
- `.github/workflows/deploy.yml` — public-only production deployment workflow.

## Production

Do not deploy while either repository is private. A production build without deploying is:

```sh
npm run build -- --production
```

The deployment workflow runs the research structural check, then `npm ci && npm test` here, and finally `npm run deploy`. Cloudflare serves `dist/` directly, with the Worker handling `/pr/<number>` and missing paths. The configured custom domain is `survey28.org`; registering a domain alone does not deploy this site.

Deployment requires both repositories to be public:

1. This repository's Actions secrets provide `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN`, scoped only to this Worker and its custom domain in the Survey 28 zone. Deployment credentials never enter pull-request code.
2. The research repository's `WEB_DISPATCH_TOKEN` is a fine-grained token with Actions write access only to this repository. A validated `main` push or automated research merge requests `deploy.yml` on `main`.
3. Run the **Deploy Survey 28** workflow from `main`, then check the root, guide pages, finding URLs, and pull-request previews. A failed publication can be retried from the workflow.

The workflow checks out full research history because posted and updated dates are derived from commits. Local preview credentials stay in ignored `.dev.vars`; the deployed Worker never receives them.

## Licenses

The software is [MIT licensed](LICENSE). Research and dataset terms are specified in the [research repository](https://github.com/survey28-org/survey28#licensing). Font files bundled under `public/fonts` and `studio/type` retain their individual type licenses; consult their accompanying notices before redistribution. The ornamental letters on About and FAQ were made with [Initiālis](https://github.com/azlen/initialis). Third-party reports, datasets, maps, and other evidence retain their publishers' terms.
