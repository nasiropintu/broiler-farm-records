# Broiler Farm Records (Shedline)

Batch-linked broiler farm recordkeeping web app built with React, Vite, TypeScript, Express, tRPC, and Drizzle ORM.

It supports two modes:
- **Static / GitHub Pages mode** (default when no OAuth backend is configured): stores all farm records in browser `localStorage` with JSON backup export and import.
- **Full-stack server mode**: Express + tRPC + MySQL (`drizzle-orm`) with Manus OAuth authentication.

## Google Sheets sync

The **Google Sheets sync** page sends records manually to a spreadsheet. Each row includes the device ID, batch ID, record type, record date, recorder ID, recorder name and the record fields. Each contributor should use a distinct device and recorder ID, enter their name, and select the same batch when contributing to it. Matching device and record keys update existing rows on repeat sync. Fixed expenses and other unlinked records have an empty batch ID. Sync is one-way and does not delete spreadsheet rows when records are deleted in the app.

1. Create a Google Sheet. Copy its spreadsheet ID from the URL between `/d/` and `/edit`.
2. Open **Extensions → Apps Script**. Copy the script from the app’s sync page or from `client/public/google-sheets-sync.gs`. Replace `PASTE_SPREADSHEET_ID` with the spreadsheet ID.
3. Choose **Deploy → New deployment → Web app**. Set **Execute as** to **Me** and **Who has access** to **Anyone**. Authorize the deployment and copy its `/exec` URL. Some Workspace accounts may restrict these options.
4. Open **Google Sheets sync** in the app, paste the URL, enter a distinct device ID and recorder ID plus the recorder name, then save. Select a batch or all records and press **Sync to Google Sheets**.

No secret key is configured. Anyone with the web app URL can submit records to the spreadsheet, so share the URL only with intended users. The script creates a **Shedline Records** tab. Keep the device ID stable on each device for repeat updates. This setup has to be completed in your Google account before sync can run.

## Deploy to GitHub Pages

This repository includes a GitHub Actions workflow at `.github/workflows/deploy-pages.yml`.

1. Create a new GitHub repository and push this project to the `main` branch.
2. In your GitHub repository, open **Settings → Pages**.
3. Under **Build and deployment → Source**, select **GitHub Actions**.
4. Push to `main` (or run **Actions → Deploy to GitHub Pages → Run workflow**).

Your site will be published at `https://<your-username>.github.io/<your-repo-name>/` with client-side browser storage and JSON backup export/import.

## Android APK (GitHub Actions)

This repository includes `.github/workflows/build-android.yml` using Capacitor to package the offline-ready app as an Android APK.

1. Push to `main` (or trigger **Actions → Build Android APK → Run workflow**).
2. Open the completed workflow run and download the **`broiler-farm-records-android-apk`** artifact (`app-debug.apk`).
3. Install the APK on your Android device (enable *Install unknown apps* if prompted).

## Local Development

```bash
pnpm install
```

### Static mode (browser storage, no database required)

```bash
pnpm dev:static
```

To build the static bundle locally:

```bash
VITE_STATIC_MODE=true pnpm build:static
```

### Full-stack mode (Node + MySQL)

1. Copy `.env.example` to `.env` and configure `DATABASE_URL` (and optional OAuth settings).
2. Run database migrations and start the server:

```bash
pnpm db:migrate
pnpm dev
```

### Checks & Tests

- `pnpm check`: Run TypeScript typechecking (`tsc --noEmit`).
- `pnpm test`: Run Vitest tests.
- `pnpm build`: Build both client (`dist/public`) and server (`dist/index.js`).

## Docker Deployment

```bash
docker build -t broiler-farm-records .
docker run -p 3000:3000 --env-file .env broiler-farm-records
```
