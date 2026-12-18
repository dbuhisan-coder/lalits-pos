# Lalits Lechon Manok POS — Setup Guide

An offline-first POS for your Android phone or tablet. Every sale, restock, and opening and closing record is saved on the phone first. When there's internet, the records sync to your Google Sheet by themselves.

## What's Inside

| File | What It Is |
|---|---|
| `index.html`, `app.js` | The POS app |
| `sw.js`, `manifest.json`, `icon-*.png` | Let it install like an app and open with no internet |
| `Code.gs` | The script that goes in your Google Sheet |

## Step 1 — Make The Google Sheet (5 Minutes)

1. Open sheets.google.com and create a blank sheet named **Lalits POS Records**.
2. Go to **Extensions → Apps Script**, delete what's there, paste all of `Code.gs`, and click **Save**.
3. Click **Deploy → New deployment**, then the gear icon → **Web app**.
   - Execute as: **Me**
   - Who has access: **Anyone**
4. Click **Deploy**, allow the permissions, and **copy the Web App URL** (it ends in `/exec`).

The tabs **Sales**, **Stock Movements**, **Daily Stock Status** and **Opening & Closing** are created automatically on the first sync.

## Step 2 — Put The App Online Once (Free)

The phone has to download the app once from a web address. After that it opens and works with no signal. The free and simple way is GitHub Pages:

1. Sign in at github.com and create a new **public** repository named `lalits-pos`.
2. Click **Add file → Upload files** and upload every file in this folder, then click **Commit**.
3. Go to **Settings → Pages**. Under Branch, pick **main** and **/(root)**, then click **Save**.
4. After about 1 minute your app is live at `https://YOUR-USERNAME.github.io/lalits-pos/`.

## Step 3 — Install On The Android Phone

1. Open that address in **Chrome** on the phone.
2. Tap the **⋮ menu → Add to Home screen → Install**.
3. Open **Lalits POS** from the home screen, go to **Settings**, paste the Web App URL from Step 1, and tap **Save Settings**.
4. In **Settings → Materials Per Order**, enter how much of each item one Whole and one Half use. The app starts with sample amounts, so change them to your real usage. Suka and Toyo are in % of a bottle; the rest are in pieces, and decimals are allowed (for example, 0.05 of a foil roll).

Done. Try it once in airplane mode to confirm it opens and sells offline.

## Sending Data To The Owner

- Every phone sends its sales, stock changes and stock status to your Google Sheet **by itself every 3 minutes** whenever there's internet, and right after each sale.
- Staff can also tap **Sync Now** on the **Sync To Owner** card (Benta screen) to send right away. The card shows how many records are waiting and when they were last sent.
- The owner sees everything in **Reports → Live From All Phones**: today's sales per phone, stock left and the last stock status. It refreshes every 3 minutes while open, or tap **Refresh**.
- Each phone needs the same Google Sheet link in **Settings → Google Sheets Sync** (owner logs in once on that phone to paste it), and its own **Device name** so you can tell the phones apart.

**If you already set up the Google Sheet script before version 1.1.0:** open the Sheet → **Extensions → Apps Script**, replace the code with the new `Code.gs`, save, then **Deploy → Manage deployments → ✎ Edit → Version: New version → Deploy**. The link stays the same.

## Logging In

| Account | Username | Password | Can Use |
|---|---|---|---|
| Staff | `staff` | `1234` | Benta, Stocks, Daily Stock Status, Open and Close Store |
| Owner | `owner` | `0000` (change it right away) | Everything, plus Reports, Settings, and voiding sales |

Change both passwords and the display names in **Settings → Accounts** (owner only). If staff need to void a sale, the owner types the owner password on the phone to approve it. Tap the name pill at the top right to log out. **Staff cannot log out until they save the End Of Day Stock Status** (needed again if they sold anything after their last status). The form shows the day's sales and pre-fills each item with the suggested count (start of day − sales + restocks); staff only fix the numbers that don't match what's really there.

## Getting It As An Android App (APK)

The app must be online at a web address first (Step 2), because that address is where updates come from.

- **Easiest:** in Chrome on the phone, open the app address and tap **⋮ → Install app**. Chrome turns it into a real Android app with its own icon, full screen, no browser bar.
- **A .apk file you can send to other phones:** on a computer, go to **pwabuilder.com**, paste the app address, choose **Package for stores → Android**, and download. Copy the .apk to the phone, allow **Install unknown apps** for your Files app, and install it.

Either way, the installed app runs the files from your GitHub address. That is what lets it be updated after it's installed.

## Updating The App

1. Ask Claude for the change in this chat. Claude edits the files and raises the version number in `version.json` and in `app.js`.
2. The new files go up to your GitHub repository (Claude can upload them for you, or you upload them in **Add file → Upload files**).
3. On each phone, with internet, tap **Update App** (on the login screen, or **Settings → App Version** for the owner). A **New!** tag shows when an update is waiting. Sales and stock records stay on the phone.

## Daily Use

1. **Open Store**: enter the starting cash and check the opening stock count.
2. **Benta**: tap Whole (₱295) or Half (₱150), enter the cash received, and the app shows the **sukli**. Tap **Save Sale**. Each sale automatically deducts the chicken and every material it uses (Uling, Tanglad, Foil, Cellophane, Suka, Toyo, Sili, Calamansi and so on). Voiding a sale puts them back.
3. **Daily Stock Status**: once a day (the Benta screen reminds you), tap **Enter Status** and count every item. Suka and Toyo use a slider for how full the bottle is (0–100%); everything else is counted in pieces. Each status is saved to the **Daily Stock Status** tab of your Google Sheet.
4. **Stocks**: use **+ Restock** when you buy supplies. Tick "Paid with cash from the drawer" if the money came from the register. Use **− Used / Waste** as you use items. For Suka and Toyo, use **+ New Bottle** when you open a new one (back to 100%) and **Set Level** to update how full it is.
5. **Close Store**: count the actual cash on hand. The app compares it with what the cash should be and shows **Over** or **Short**:
   *Cash should be = Starting cash + Sales − Restocks paid from the drawer*
   Then count the leftover stock. Any differences are saved as adjustments.
6. **Reports**: sales for the last 7 days, Whole and Half counts, restock spending, and every opening and closing record.

## Good To Know

- The header shows **Offline · N Waiting** while records are queued, and **✓ Synced** once they're in the Sheet. Tap it to sync right away.
- Records sync once, with no duplicates. A voided sale is marked **Voided** in the Sheet, not deleted.
- **Don't clear Chrome's data for this site.** That erases records that haven't synced yet. Use **Settings → Download Backup** now and then.
- Your Lalits logo is built in. To use a different image, go to **Settings → Logo**.
- If you change an app file later, also change `VERSION` in `sw.js` so the phones pick up the update.
