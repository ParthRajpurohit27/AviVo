# 05 — Convert AviVo to a Free Native Android APK (Synced with Website)

Yes! Because AviVo is built with React + Vite + Supabase, **both your Website and Android App share the exact same code and the exact same Supabase database**. If you log in with the same email/Google account on both, your XP, streaks, hearts, and mistakes stay 100% synced automatically.

---

## Option 1: Free Native Android `.apk` via Capacitor (Recommended)

**Capacitor** wraps your `dist/` production build inside a lightweight native Android WebView container (`app-debug.apk` or Play Store `.aab`). Cost: **₹0**.

### 1. One-Time Setup Commands (Inside Project Folder)

```powershell
# Install Capacitor core & Android platform
npm.cmd install @capacitor/core @capacitor/cli @capacitor/android

# Initialize Capacitor for AviVo
npx.cmd cap init "AviVo" "com.avivo.app" --web-dir dist

# Build the React app and create the android/ native project
npm.cmd run build
npx.cmd cap add android
```

### 2. Sync Changes Anytime

Whenever you update the website code:

```powershell
npm.cmd run build
npx.cmd cap sync android
```

### 3. Build the `.apk` Free Without Installing Android Studio (GitHub Actions)

If your laptop is low on storage, push your repo (including the `android/` folder generated above) to GitHub and add `.github/workflows/android-apk.yml`:

```yaml
name: Build AviVo Android APK

on:
  workflow_dispatch:
  push:
    branches: [ main ]

jobs:
  build-apk:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4

      - uses: actions/setup-node@v4
        with:
          node-version: 22

      - uses: actions/setup-java@v4
        with:
          distribution: temurin
          java-version: 17

      - name: Install & Build Web Bundle
        env:
          VITE_SUPABASE_URL: ${{ secrets.VITE_SUPABASE_URL }}
          VITE_SUPABASE_ANON_KEY: ${{ secrets.VITE_SUPABASE_ANON_KEY }}
        run: |
          npm ci
          npm run build
          npx cap sync android

      - name: Build Debug APK
        working-directory: android
        run: ./gradlew assembleDebug

      - name: Upload APK Artifact
        uses: actions/upload-artifact@v4
        with:
          name: AviVo-Android-APK
          path: android/app/build/outputs/apk/debug/app-debug.apk
```

1. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` under **GitHub Repo → Settings → Secrets and variables → Actions**.
2. Go to **GitHub → Actions → Build AviVo Android APK → Download `AviVo-Android-APK`**.
3. Transfer `app-debug.apk` to any Android phone and install!

---

## Option 2: Zero-Build PWA Install (Already Built-In)

1. Deploy `dist/` to Vercel / Cloudflare Pages (free HTTPS).
2. Open the live URL in **Chrome on Android** and tap **Install** in the AviVo header.
3. Chrome installs AviVo as a standalone full-screen Android app with its own home-screen icon (`public/icons/icon-512.png`) and offline caching (`public/sw.js`).
