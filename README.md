# MehfilMap — Expanded Pakistan MVP

**Find. Compare. Book. Celebrate.**

A Pakistan-focused event-services marketplace starter. Customers can discover approved event vendors by city, service category, event type and keyword; vendors can manage their listing and booking inquiries; admins can approve or unpublish listings.

## What's expanded in this version
- 80+ selectable cities/towns across Pakistan (coverage options, not a claim that vendors are active in every city).
- 25+ service categories, including photographers, decorators, caterers, makeup artists, venues, florists, DJs, videographers, cake artists, transport, sound/lighting and more.
- Event-type discovery for weddings, birthdays, engagements, mehndi, mayun, barat, walima, nikkah, corporate events, graduations, baby showers, concerts and more.
- Search across vendor name, description, city, category and supported event types.
- 16 clearly labelled demo/sample vendor listings across multiple cities for testing search and filters.
- Customer registration/login and booking inquiries.
- Vendor registration, profile editing, package details and inquiry status management.
- Admin vendor approval and inquiry overview.

> City options are marketplace coverage options. A city can show no results until a real vendor is onboarded there. Sample vendors are demo data, not verified businesses and must be replaced before public launch.

## Requirements
- Node.js 20+ (Node.js 26 is also suitable)
- npm

## Run in VS Code on Windows PowerShell
Open the `mehfilmap` project root (the folder containing this `package.json`) in VS Code, then run:

```powershell
npm.cmd install
npm.cmd run install:all
npm.cmd run dev
```

Keep the terminal open while using the app. Open **http://localhost:5173** in your browser. The API runs on **http://localhost:4000**. The Vite dev server proxies `/api` requests to the API.

Stop both development servers with `Ctrl + C` in the terminal.

## Demo accounts (local testing only)
- Admin: `admin@mehfilmap.test` / `Admin123!`
- Vendor: `vendor@mehfilmap.test` / `Vendor123!`
- Customer: create an account from **Join MehfilMap**.

Do not publish these demo credentials or keep them on a public deployment.

## How to use
### Customer
1. Open the home page.
2. Select a city (or All Pakistan), service category and event type; optionally type a keyword.
3. Press **Find services** to open filtered vendor results.
4. Open a vendor card, review the profile and package details.
5. Create/login to a customer account and send a booking inquiry with event date, city and phone number.
6. Use **Dashboard / My booking inquiries** to track requests.

### Vendor
1. Register with account type **I provide event services**.
2. Log in and open **Dashboard**.
3. Edit business name, city, category, phone, cover image URL, starting price, events served and description.
4. Save the listing. Changes go to admin review and are hidden from public results until approved.
5. Review booking inquiries and update status to Contacted, Confirmed or Declined.

### Admin
1. Log in using the local demo admin credentials.
2. Open **Dashboard** (or `/admin`).
3. Review vendor rows and use **Approve / Unpublish** to control public visibility.
4. Review the booking inquiry overview.

## Main project structure
- `client/` — React + Vite frontend.
- `client/src/App.jsx` — page components, search controls, role dashboards and routes.
- `client/src/api.js` — frontend API helper and auth token header.
- `client/src/Auth.jsx` — login/session state.
- `client/src/styles.css` — responsive visual styling.
- `server/` — Express API.
- `server/src/index.js` — authentication, vendor, booking and admin API routes.
- `server/src/middleware.js` — JWT authentication and role checks.
- `server/src/db.js` — local JSON data persistence and demo seed data.
- `server/data/db.json` — generated local data file after first server run.

## Current limitations — read before launch
This is an expanded MVP starter, not a production-ready marketplace. It has not been independently security-audited or tested with real customers. In this build:
- Local JSON storage is used; use PostgreSQL/Supabase for a multi-user live service.
- Demo listings and stock demo images are illustrative, not verified vendors or actual portfolios.
- The city list enables filtering but does not mean vendor supply exists in every listed city.
- No online payments, refunds, escrow, chat, email/SMS notifications, password reset, vendor identity verification, reviews, favorites persistence, dispute workflow or mobile apps are implemented.
- Booking inquiries are not payment or confirmed reservations; customer and vendor must agree directly.
- Before deployment: set a strong private `JWT_SECRET`, configure `CLIENT_ORIGIN`, replace demo credentials/data, add rate limiting and validation, HTTPS, backups, privacy/terms pages and a managed database.

## Build check
From project root run:

```powershell
npm.cmd run build
```

This builds the frontend. The backend runs separately through `npm.cmd run dev` or `npm.cmd start` after dependencies are installed.
