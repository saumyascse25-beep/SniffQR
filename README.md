# SniffQR

**Pause before you tap.** SniffQR is a browser-first QR code and link checker built for a student hackathon MVP. It highlights common URL warning signs and explains them in plain language. It does not claim to prove that a link is safe.

## Features

- URL analysis with weighted, tunable rules for HTTP, IP hosts, `@`, encoded text, punycode, lookalike brand names, risky TLDs, shorteners, subdomains, URL length, pressure language, hyphens, and digits.
- QR image upload (PNG, JPEG, WebP) with `jsQR`, plus mobile camera scanning with `html5-qrcode`.
- UPI `upi://pay` field parsing. SniffQR displays the payee, VPA, amount, and note, and warns that QR scanning is for paying, not receiving.
- A risk score, verdict, plain-language explanations, recommendation, copy action, and confirmation before opening any link.
- Optional serverless checks for domain registration age, Google Safe Browsing, and shortened-link destinations. These run only after an explicit confirmation in the app.
- Local-only recent checks, scam awareness cards, responsive layout, dark mode, and English/Hindi interface.
- Copyable and downloadable scan reports.
- No login, database, or server-side scan history.

## Tech stack

React, Vite, plain CSS, jsQR, html5-qrcode, Node serverless functions, RDAP, Google Safe Browsing, and Vitest. The default analysis runs in the browser.

## Run locally

```sh
npm install
npm run dev
```

Open the local URL printed by Vite. Vite serves the local API routes too. To create a production build, run `npm run build`. To run the analyzer tests, run `npm test`.

Set `GOOGLE_SAFE_BROWSING_API_KEY` in your Vercel project environment to enable that optional check. For local development, copy `.env.example` to `.env.local` and add a key. Restrict the key to the Safe Browsing API and configure a quota. Never commit a real key. RDAP and redirect expansion do not need an API key.

## Tests and expected score ranges

Analyzer tests cover 16 URL samples and four behavior checks; server guard tests cover private-address and input validation. Ranges are in `src/lib/analyzer.test.js`; scores depend on the weights in `src/lib/rules.config.js`.

## Project structure

```text
src/
  lib/              # analyzer, rules, brands, UPI parser, distance function
  App.jsx
  style.css
api/                # RDAP domain age, Safe Browsing, safe redirect expansion
server/             # shared request validation and private-network blocking
```

## Privacy and limitations

Basic scans are analyzed in the browser and history is stored in this browser's `localStorage`. Optional online checks show a confirmation first: the URL is sent to SniffQR's serverless functions and Google Safe Browsing, and the domain is sent to RDAP. The functions do not persist scan data. External providers may process requests under their own policies. Results are risk indicators, not a guarantee of safety. Newly created sites, compromised trusted sites, and other threats may not be detected. Camera scanning requires HTTPS or localhost and browser camera permission. SniffQR never opens a scanned URL automatically.

## Deployment and demo

The project is configured for Vercel's Vite build and `/api` functions. Live demo: https://sniff-qr.vercel.app/ (Vercel deployment). A demo video should show a normal link, a lookalike warning, an uploaded QR, and a UPI payment QR warning.

## Project abstract

See [`PROJECT_ABSTRACT.md`](PROJECT_ABSTRACT.md).
