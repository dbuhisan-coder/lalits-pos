# Lalits Lechon Manok POS

- `www/` is the app. GitHub Pages serves it at `https://<your-username>.github.io/lalits-pos/`.
- `android/` is the Android shell that opens that address full screen.
- Every push to `main` republishes the app and rebuilds `Lalits-POS.apk` under **Releases → Lalits POS App**.
- Phones get new versions with the **Update App** button (raise the version in `www/version.json` and `APP_VERSION` in `www/app.js`).
