# Wali Ur Rehman Ahmad · Portfolio

Personal portfolio for Wali Ur Rehman Ahmad: Customer Integration Consultant at NielsenIQ Brandbank and former Atlassian Implementation Expert.

Plain HTML, CSS and JavaScript, built from `content.json` by a small Node script. Hosted on Vercel.

## Pages

- Home, with an animated integration sync
- About: summary, integration loop, experience timeline, education
- Skills: filterable skill groups
- Contact: email, CV download, and a contact form that opens the visitor's mail app

There's one broken integration hidden on each page. Fix all four.

## Run locally

Build, then serve `public/`:

```sh
node build.mjs && npx serve public
```

## Content and the admin dashboard

All page text lives in `content.json`. `build.mjs` turns it into the pages in `public/` on every Vercel deploy (`node build.mjs` builds locally).

The dashboard at https://wali-portfolio-admin.vercel.app edits `content.json` and the CV PDF. Each save is one commit on `main`, and Vercel then redeploys the site. It lives in `admin/` and is its own Vercel project (`wali-portfolio-admin`), deployed from that folder with `npx vercel deploy --prod`.

Its secrets are Vercel environment variables, never in the repo: `ADMIN_PASSWORD`, `SESSION_SECRET` and `GITHUB_TOKEN` (fine-grained, this repo only: Contents read & write, Commit statuses read). `admin/.env.hosted` (git-ignored) holds the generated password.

To test the dashboard without touching GitHub: `node admin/dev.mjs`, then open http://localhost:4790 (password `local-test-password` unless `admin/.env` sets one). Saves go to the local `content.json`.
