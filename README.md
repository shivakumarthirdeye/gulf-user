This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://github.com/vercel/next.js/tree/canary/packages/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.js`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

Production builds validate the API, dealer and website URLs. `next build` uses
production mode even when run on your computer, so localhost values in `.env`
will fail validation. For a local production build, create the git-ignored
`.env.production.local` file with:

```env
NEXT_PUBLIC_API_BASE_URL=https://api.gulfincart.com/api/v1
NEXT_PUBLIC_DEALER_DASHBOARD_URL=https://dealer.gulfincart.com
NEXT_PUBLIC_SITE_URL=https://gulfincart.com
NEXT_PUBLIC_API_WITH_CREDENTIALS=true
NEXT_PUBLIC_UI_ASSET_BASE_URL=<your asset bucket base URL>
```

Every image/asset URL (including the S3 asset host used by `next/image`, the
CSP and `remotePatterns`) is read from `NEXT_PUBLIC_UI_ASSET_BASE_URL`. No
bucket is hardcoded in the source, so set it in `.env.local` for development
and in the hosting environment for production.

Then run `npm run build`. These values connect the built app to production
services; `npm run dev` continues to use your development environment files.

On Vercel, set these same variables in the project's Environment Variables for
the deployment's environment (Production or Preview), then redeploy. The ignored
local file is not uploaded through Git. Keep the existing Firebase and asset
configuration. Public variables are embedded at build time, so changing them
requires a new build.

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
