# Email Footprint Finder

Email Footprint Finder is a full-stack Next.js 15 application for public-only email OSINT research. It accepts an email address, validates and normalizes it, then builds a report from public DNS, RDAP, Gravatar, GitHub public API, optional Google Places business data, and optional public web search APIs.

The app intentionally does not implement password lookup, breach databases, credential leaks, private social media scraping, hidden profile discovery, phone tracking, IP tracking, device fingerprinting, location tracking, or authentication circumvention.

## Stack

- Next.js 15 App Router, React, TypeScript
- Tailwind CSS, shadcn/ui-style components, Lucide icons, Framer Motion
- React Hook Form and Zod
- Next.js API routes, Axios, Node.js services
- PostgreSQL with Prisma ORM
- Vercel and Neon-ready deployment

## Features

- Dark responsive lookup dashboard
- Email validation, normalization, and disposable-domain flagging
- Domain extraction, HTTPS check, public MX records, and RDAP summary
- SHA-256 Gravatar lookup
- Public GitHub email search through the official API
- Google Maps business listings and public review excerpts through Google Places API
- LinkedIn profile link discovery through configured search APIs only
- Broader public profile discovery grouped into professional pages, social handles, and documents
- Optional public web search through Brave Search or SerpApi
- Confidence score with visible point breakdown
- Timeline of dated public signals
- Local search history with delete, re-search, and export
- JSON and PDF report export
- Clerk sign-up, sign-in, and account menu
- Auth-gated lookup and PDF export API routes
- Rate limiting, cache, input sanitization, and server-side validation
- Docker and GitHub Actions CI

## Installation

```bash
npm install
cp .env.example .env
npm run db:generate
npm run dev
```

Open `http://localhost:3000`.

## Environment Variables

```bash
DATABASE_URL="postgresql://USER:PASSWORD@HOST.neon.tech/email_footprint?sslmode=require"
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=""
CLERK_SECRET_KEY=""
NEXT_PUBLIC_CLERK_SIGN_IN_URL="/sign-in"
NEXT_PUBLIC_CLERK_SIGN_UP_URL="/sign-up"
NEXT_PUBLIC_CLERK_SIGN_IN_FALLBACK_REDIRECT_URL="/"
NEXT_PUBLIC_CLERK_SIGN_UP_FALLBACK_REDIRECT_URL="/"
GITHUB_TOKEN=""
SEARCH_PROVIDER="none"
BRAVE_SEARCH_API_KEY=""
SERPAPI_KEY=""
GOOGLE_MAPS_API_KEY=""
LOOKUP_RATE_LIMIT="12"
LOOKUP_RATE_LIMIT_WINDOW_MS="600000"
LOOKUP_CACHE_TTL_MS="900000"
```

`DATABASE_URL` is optional for local UI/API testing. When present, the API stores hashed lookup metadata and the public report JSON. It does not store passwords or breach data.

`GITHUB_TOKEN` is optional but recommended to raise official GitHub API rate limits.

Set `SEARCH_PROVIDER` to `brave` or `serpapi` and provide the matching key to enable public website search. The application does not scrape search result pages.

Set `GOOGLE_MAPS_API_KEY` to enable Google Maps business listings and public review excerpts through the official Google Places API. This is intended for organizational domains, not consumer mailbox domains such as `gmail.com`.

LinkedIn support is intentionally limited to publicly indexed search-result links and snippets. The app does not scrape LinkedIn profiles or use unauthorized automation.

## Database

```bash
npm run db:push
```

The Prisma model stores:

- SHA-256 email hash
- Domain
- Confidence score
- JSON summary
- Public report JSON

## API

### `POST /api/lookup`

Request:

```json
{
  "email": "person@example.com"
}
```

Response:

```json
{
  "report": {
    "email": "person@example.com",
    "emailHash": "sha256...",
    "domain": {},
    "gravatar": {},
    "github": {},
    "web": {},
    "confidence": {},
    "timeline": [],
    "notices": []
  }
}
```

### `POST /api/report/pdf`

Request:

```json
{
  "report": {}
}
```

Response: `application/pdf`

## Deployment

### Vercel + Neon

1. Create a Neon PostgreSQL database.
2. Add `DATABASE_URL` to Vercel project environment variables.
3. Add optional `GITHUB_TOKEN`, `SEARCH_PROVIDER`, and search API keys.
4. Run `npm run db:push` locally or in a controlled deployment step.
5. Deploy the repository to Vercel.

### Docker

```bash
docker compose up --build
```

## Verification

```bash
npm run typecheck
npm test
npm run build
```

## Public-Only Data Policy

Email Footprint Finder is designed for legitimate research, verification, and security awareness. It only queries public sources and displays public fields. It does not access Gmail inboxes or Google account data, bypass access controls, scrape private pages, reveal private email addresses, or enrich reports with sensitive breach or credential data.
