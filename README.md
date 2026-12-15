# Survey 28 web

The index is generated from the adjacent [research repository](https://github.com/survey28-org/survey28). No database or hosted inference. Use Node 24+, npm and Git:

```sh
gh repo clone survey28-org/survey28
gh repo clone survey28-org/survey28-web
cd survey28-web
npm ci
npm test
npm run dev
```

Open the local URL Wrangler prints. Restart after changing research or static files. Agent prompts use the current origin; before launch use an agent on the same machine. The home page lists findings, with follow-ups in their own filter and on the original record. Unpublished local drafts can be previewed before committing. All guides are available as plain text. PR previews fetch only research files from GitHub; a private repo returns unavailable without access. For local previews only, a fine-grained token restricted to reading contents and pull requests for the research repository can be supplied as `GITHUB_READ_TOKEN` in ignored `.dev.vars`. Never give the deployed Worker access to private records.

## Production

Do not deploy while either repository is private. Publish both only after the first reproducible investigation is approved. The deployment workflow needs a full history of research main for publication timestamps. `node build.mjs --production` generates static assets without deploying. Cloudflare serves the assets directly, with a Worker for `/pr/<number>` and missing paths. The custom domain is `survey28.org`. Registering the domain alone does not deploy this site.

1. In this repository set Actions secrets `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN` scoped to deploying this Worker and its custom domain in the Survey 28 zone. Never expose deployment credentials to PRs.
2. In the research repository set `WEB_DISPATCH_TOKEN` to a fine-grained GitHub token with Actions write access only to this website repository. A validated main push or automated research merge requests `deploy.yml` on main. No contributor code is executed in PR checks.
3. Once public, run the Deploy Survey 28 workflow from main, then check the root, agent guides, finding URLs and previews. Future web pushes and research dispatches rebuild and deploy automatically. Re-run the workflow to retry a failed publication.

Software: [MIT](LICENSE). Research and dataset terms are specified in the research repository.
