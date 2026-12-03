# TT Solutions — website

Static site built with [Astro](https://astro.build).

## Develop

Requires Node 24.

```bash
npm install
npm run dev      # http://localhost:4321
npm run build    # output in dist/
```

## Deploy

Import the repository in Vercel. No settings are needed; `vercel.json` holds them.

## Environment variables (optional)

| Name | Purpose |
| --- | --- |
| `PUBLIC_CONTACT_ENDPOINT` | Address the contact form posts to (JSON). Until it is set, the form does not send. |
| `SITE_URL` | The site's address, if it is not `https://ttsolutionsintl.com`. |
