# PulsePrep FMGE

A 100% free, offline-first Progressive Web App (PWA) for FMGE aspirants to log daily Subject-Wise and 300-mark Grand Test (GT) MCQ attempts, track their Readiness Rate, analyze custom topic tags, get weak-area recommendations, set daily reminders, and sync directly with their own Google Spreadsheet.

## 100% Free Stack Breakdown
- **Offline Storage ($0):** Browser IndexedDB stores all MCQ attempts, custom tags, and settings locally on your device.
- **Spreadsheet Database ($0):** Connect your own Google Sheet (`Attempts`, `Tags`, `Settings` tabs) or import/export `.csv` files anytime.
- **Analytics & Recommendations ($0):** Readiness score, graphs, and weak-area study recommendations run 100% locally in your browser with zero paid API or LLM calls.
- **Hosting & Installable Web App ($0):** Deployable to GitHub Pages as a standalone Chrome / Android / iOS PWA.

## Deploy to GitHub Pages & Install in Chrome
1. Push this repository to your GitHub account (`main` or `master` branch).
2. **Important (avoids blank white page):** In your GitHub repository, open **Settings → Pages** and set **Source** to **GitHub Actions** (do **not** use *Deploy from a branch*, because Vite source files must be compiled first).
3. The included `.github/workflows/deploy.yml` workflow builds the `dist/` bundle automatically and publishes your app to `https://<your-username>.github.io/<repo-name>/`.
4. (For Google Sheets sync on GitHub Pages) Add `<your-username>.github.io` under **Authentication → Settings → Authorized domains** in your Firebase Console.
5. Open the published HTTPS URL in **Google Chrome** (Desktop or Android) and click **Install App** in the address bar, Start Page, or Chrome's `⋮` menu.
