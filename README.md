# PriceRoster landing

Waitlist page for PriceRoster, a Shopify B2B wholesale app.

- Live (temporary): once deployed, the Render URL is reported in the chat.
- Custom domain (planned): `b2b.alphapick.in` — DNS is added by the owner, not in this repo.

## Swap in Formspree

Signups use a single placeholder. In `index.html`, find:

```js
const FORMSPREE_ENDPOINT = "FORMSPREE_ENDPOINT";
```

Replace it with the Formspree form URL, for example `"https://formspree.io/f/xxxxxxxx"`. That is the only line that needs to change. Then commit and push; Render auto-deploys the `main` branch.

Until that value is a real Formspree URL, the form tells visitors that signups are not open yet, so no addresses are lost.

## noindex

The page currently includes `<meta name="robots" content="noindex">` so the temporary `onrender.com` URL is not indexed. Remove that tag when Formspree is wired and `b2b.alphapick.in` is live.
