1. npx sv add sveltekit-adapter="adapter:cloudflare" --install npm, then npm i -D cf
2. Add cloudflare.config.ts with the name from package.json:
   ```ts
   import { defineConfig } from 'cf/config';

   export default defineConfig({
     worker: {
       name: '<name>',
       compatibilityDate: '2026-12-10',
       observability: { enabled: true }
     }
   });
   ```
3. Add two GitHub Actions workflows in .github/workflows/.
   deploy-production.yml deploys to production on every push to main:
   ```yaml
   name: Deploy

   on:
     push:
       branches: [main]

   permissions:
     contents: read

   jobs:
     deploy:
       runs-on: ubuntu-latest
       steps:
         - uses: actions/checkout@v7
         - uses: actions/setup-node@v7
           with:
             node-version: lts/*
             cache: npm
         - run: npm ci
         - name: Deploy to Cloudflare
           run: npx cf deploy
           env:
             CLOUDFLARE_API_TOKEN: ${{ secrets.CLOUDFLARE_API_TOKEN }}
             CLOUDFLARE_ACCOUNT_ID: ${{ secrets.CLOUDFLARE_ACCOUNT_ID }}
   ```
   deploy-preview.yml gives every pull request its own Workers Preview, shown on the pull request as a deployment:
   ```yaml
   name: Deploy preview

   on:
     pull_request:
       types: [opened, synchronize, reopened]

   permissions:
     contents: read
     deployments: write

   concurrency:
     group: preview-${{ github.event.number }}

   jobs:
     deploy:
       if: github.event.pull_request.head.repo.full_name == github.repository
       runs-on: ubuntu-latest
       environment:
         name: pr-${{ github.event.number }}
         url: ${{ steps.preview.outputs.url }}
       steps:
         - uses: actions/checkout@v7
         - uses: actions/setup-node@v7
           with:
             node-version: lts/*
             cache: npm
         - run: npm ci
         - name: Deploy preview
           id: preview
           shell: bash
           run: |
             url=$(npx cf previews deploy --preview-name pr-${{ github.event.number }} | jq -er '.preview_urls[0]')
             echo "url=$url" >> "$GITHUB_OUTPUT"
           env:
             CLOUDFLARE_API_TOKEN: ${{ secrets.CLOUDFLARE_API_TOKEN }}
             CLOUDFLARE_ACCOUNT_ID: ${{ secrets.CLOUDFLARE_ACCOUNT_ID }}
   ```
4. If the app has a database, update the workflows for the database: every pull request preview gets its own Neon branch from Neon's create-branch action; migrations run against it before the preview deploys and against production before each production deploy; the preview's env vars, with its own DATABASE_URL and ORIGIN (https://pr-<number>-<name>.<subdomain>.workers.dev), go up as secrets in a JSON file passed to cf previews deploy --secrets-file; the pull request fails if the schema changed without a committed migration; and a new cleanup-preview.yml deletes the branch when the pull request closes. Builds get placeholder values for the env vars; real values live on the Workers. Production's go up the same way with cf deploy --secrets-file, because cf can't set secrets on a Worker that doesn't exist yet. If the app has better-auth, sign-in works on previews through its OAuth Proxy plugin: productionURL is the production origin, OAUTH_PROXY_SECRET is a new env var every environment shares, and the previews' URL pattern is a trusted origin. Only the production callback URL is registered with Google.
5. Update AGENTS.md for what you just added, in an existing section or a new one, and add it to the Tech Stack section of README.md.
6. Last of all, when every other step in this prompt is finished and committed, prompt the user to add two repository secrets on GitHub: CLOUDFLARE_ACCOUNT_ID, and CLOUDFLARE_API_TOKEN from an Account API token made with the "Edit Cloudflare Workers" template, plus any the database steps need.
