# Broiler Farm Records (Shedline)

Batch-linked broiler farm recordkeeping web app built with React, Vite, TypeScript, Express, tRPC, and Drizzle ORM.

It supports two modes:
- **Static / GitHub Pages mode** (default when no OAuth backend is configured): stores all farm records in browser `localStorage` with JSON backup export and import.
- **Full-stack server mode**: Express + tRPC + MySQL (`drizzle-orm`) with Manus OAuth authentication.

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
