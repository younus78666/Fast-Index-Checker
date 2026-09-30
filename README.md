# Fast Index Checker

A small Next.js tool that checks whether the pages in a sitemap are indexed by Google, and exports the results to Google Sheets.

Paste a sitemap URL, sign in with the Google account that owns the property in Search Console, and the tool asks Google's URL Inspection API about every page. You get a table with the verdict for each URL, plus summary numbers, so you can see at a glance which pages are indexed and which need attention.

## What it does

- Reads a sitemap (including sitemap indexes) and lists every URL in it
- Signs in with Google (OAuth) and inspects each URL through the Search Console URL Inspection API
- Shows, per URL: verdict, coverage state, indexing state, last crawl time, whether it's crawlable and the robots.txt state
- Shows progress while it runs, and summary cards for indexed and not indexed pages
- Exports the results to a Google Sheet

## Stack

Next.js 16, React 19, TypeScript, Tailwind CSS 4, the `googleapis` client and `fast-xml-parser` for sitemaps.

## Run it locally

1. Create a project in Google Cloud and enable the **Google Search Console API** and the **Google Sheets API**.
2. Create an OAuth 2.0 Client ID (Web application) with `http://localhost:3000/api/auth/callback` as a redirect URI.
3. Copy `.env.local.example` to `.env.local` and fill in the client ID and secret.
4. Install and start it:

```bash
npm install
npm run dev
```

Then open http://localhost:3000.

## Notes

- The URL Inspection API has a daily quota per Search Console property, so large sitemaps should be checked in batches.
- The tool only reads properties your Google account already has access to. Your Google tokens are kept in browser cookies for the session.

## Author

Built by [Muhammad Younus](https://wptechnicalseoconsultant.com), a WordPress developer focused on technical SEO and page speed.
