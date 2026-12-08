# Alevel-tutor

[![Open in Bolt](https://bolt.new/static/open-in-bolt.svg)](https://bolt.new/~/sb1-vppcq7ar)


## AceLevel visual refresh

This is the original Next.js app, not the static guest website. All original page routes, API routes, middleware, Supabase migrations, dependencies and application logic are retained. The changes are limited to the stylesheet and presentation of the landing page, login, signup, success screen and navigation.

To run locally: `npm ci`, configure `.env.local` with your original values using `.env.example` as a checklist, then `npm run dev`. To host, import this full source into a Next.js-capable host such as Vercel and configure the original environment variables. GitHub Pages cannot execute the server routes or middleware.

Before making the service public: review the original `/api/chat` route, which does not authenticate requests or enforce the free-plan quota server-side. Protect it against unauthorised requests and API spend. Verify Supabase policies, Stripe configuration, redirect URLs, and perform a dependency/security review. Existing integrations and endpoints are preserved, not verified live. Never commit `.env.local` or secret keys.
