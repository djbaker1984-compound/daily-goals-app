# Daily Goals

A installable iPhone web app for tracking daily yes/no goals, numeric goals, and weight — synced to a Google Sheet you can open outside the app.

## What's in this folder

- `index.html`, `styles.css`, `app.js` — the app
- `manifest.json`, `service-worker.js` — makes it installable/offline on iPhone
- `icons/` — home screen icons
- `serve.ps1` — local test server (not needed once deployed)

## 1. Create the Google Sheet

1. Go to [sheets.google.com](https://sheets.google.com) and create a new blank spreadsheet (name it whatever you like, e.g. "Daily Goals Data").
2. Copy the **Spreadsheet ID** from its URL: `https://docs.google.com/spreadsheets/d/`**`THIS_PART`**`/edit`
3. Keep this tab open — you'll paste the ID into the app later. The app will auto-create the `Goals` and `Data` tabs inside it the first time it connects.

## 2. Create a Google OAuth Client ID

This lets the app write to *your* sheet using *your* Google login — no server, no shared secrets.

1. Go to [console.cloud.google.com](https://console.cloud.google.com) and create a new project (top-left project picker → New Project). Any name is fine.
2. In the search bar, open **"Google Sheets API"** and click **Enable**.
3. Go to **APIs & Services → OAuth consent screen**.
   - User type: **External**
   - Fill in app name (e.g. "Daily Goals"), your email for support/contact.
   - Under **Test users**, add your own Google account email.
   - Save through the remaining steps (scopes can be left default).
4. Go to **APIs & Services → Credentials → Create Credentials → OAuth client ID**.
   - Application type: **Web application**
   - Name: anything (e.g. "Daily Goals Web")
   - Under **Authorized JavaScript origins**, add:
     - `http://localhost:8080` (for local testing)
     - `https://YOUR-GITHUB-USERNAME.github.io` (once deployed — see step 4)
   - Click **Create**, then copy the **Client ID** (ends in `.apps.googleusercontent.com`).

Note: while your OAuth app is in "Testing" mode, only accounts you added as test users can sign in — that's fine for a personal app. You can leave it in Testing indefinitely.

## 3. Connect the app

1. Open the app, go to the **Goals** tab, scroll to **Google Sheets Sync**.
2. Paste your **OAuth Client ID**, **Spreadsheet ID**, and the exact **Tab name** (e.g. `2026 Daily Tracker`) — this must match the tab's title exactly. Tap **Save**.
3. Tap **Connect Google Account** and sign in / grant access.
4. The app writes into that tab in the same layout you already use: one row per question, one column per date. It reads the whole tab first and only fills in cells for dates you've logged in the app — your existing hand-entered history is never overwritten.

You can tap **Open spreadsheet ↗** any time to view/export your data in Google Sheets directly.

### How the data maps to your sheet

- Yes/No goals write `Y` / `N` into their row.
- Numeric goals (like Drinks) write the plain number.
- **Weight**, **BP** (written as `systolic-diastolic`, e.g. `118-76`), and **Notes** (written into the `Other` row) are fixed fields at the top of the Today screen, separate from the goal list.
- New goals added in the app appear as new rows the next time it syncs.

## 4. Deploy to GitHub Pages (so it works on your iPhone)

From this folder:

```
git init
git add .
git commit -m "Daily goals app"
git branch -M main
git remote add origin https://github.com/YOUR-USERNAME/daily-goals-app.git
git push -u origin main
```

Then on GitHub: repo → **Settings → Pages** → Source: **Deploy from a branch** → Branch: `main`, folder `/ (root)` → Save.

Your app will be live at `https://YOUR-USERNAME.github.io/daily-goals-app/` within a minute or two. Go back to Google Cloud Console → your OAuth client → add that exact URL (no trailing path) to **Authorized JavaScript origins** if you haven't already.

## 5. Install on iPhone

1. Open the GitHub Pages URL in **Safari** on your iPhone.
2. Tap the Share icon → **Add to Home Screen**.
3. Launch it from the home screen icon — it opens full-screen, no browser chrome.

## Notes

- Data lives in the phone's local storage first (instant, works offline), then syncs to the sheet in the background.
- If you use the app on a second device with the same Client ID + Sheet ID, connecting there will pull existing data down from the sheet the first time (only if that device's local storage is empty).
- The Google sign-in token expires after about an hour; reopening the app will silently reconnect if you're still signed into Google in Safari, otherwise tap **Connect Google Account** again.
