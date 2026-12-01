# PriceRoster landing

Waitlist page for PriceRoster, a Shopify B2B wholesale app.

- Live (temporary): https://priceroster.onrender.com
- Custom domain (planned): `b2b.alphapick.in` — DNS is added by the owner, not in this repo.
- Signup API: Neon Function at `https://br-spring-king-aon8i3be-waitlist.compute.c-2.ap-southeast-1.aws.neon.tech/`
- Signups are stored in the `waitlist` table of the `comments` database on the existing Neon project `alphapick-comments` (free plan). The function reads `DATABASE_URL` from Neon at runtime; it is not in this repo.

## noindex

The page currently includes `<meta name="robots" content="noindex">` so the temporary `onrender.com` URL is not indexed. Remove that tag when `b2b.alphapick.in` is live.

## Function source

`function/index.mjs` is the Neon Function source. Redeploy it with the Neon MCP `deploy_function` tool (or the Neon CLI) after bundling with esbuild; do not put a connection string in the repo.
