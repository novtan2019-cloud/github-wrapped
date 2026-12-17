# GitHub Wrapped

**What kind of coder were you this year?** A Wrapped-style card for your GitHub profile.

![My card](wrapped.svg)

## Story cards (website)
1. Deploy the API: `cd worker`, then `npx wrangler deploy`, then `npx wrangler secret put GITHUB_TOKEN`. Use a token with no private repo access.
2. Put the Worker URL and your repo URL in `config.js`.
3. In **Settings > Pages**, deploy from branch `main`, folder `/ (root)`.

## Auto-updating profile card
1. Fork this repo.
2. Open the **Actions** tab, enable workflows, then run **Update wrapped card**.
3. Add this to your profile README:

   `![My year](https://raw.githubusercontent.com/YOUR_USERNAME/github-wrapped/main/wrapped.svg)`

Run locally: `GITHUB_TOKEN=... node wrapped.mjs <username>`, or `node wrapped.mjs --demo`.

## Add a persona
Add one line to `personas.mjs` and open a pull request.

Unofficial fan project, not affiliated with GitHub.
