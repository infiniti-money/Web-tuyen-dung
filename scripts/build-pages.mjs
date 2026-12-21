name: Validate recruitment website
on:
  pull_request:
    branches: [main]
  push:
    branches: [main, feature/fullstack-recruitment-v2]
permissions:
  contents: read
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '22'
      - run: |
          set -euo pipefail
          node --check src/app.js
          node --check src/marketplace.js
          node --check src/bookmarks.js
          node --check src/account-features.js
          node --check src/push-notifications.js
          node --check src/pdf-safety.js
          node --check src/privacy-rights.js
          node --check src/turnstile-auth.js
          node --check src/google-auth.js
          node --check src/profile-contact.js
          node --check sw.js
          node --check scripts/build-pages.mjs
          node --check scripts/cv-storage-manifest.mjs
          node --check scripts/cv-storage-backup.mjs
          node --check scripts/cv-storage-manifest.mjs
          node --check scripts/cv-storage-backup.mjs
          node --check cloudflare/supabase-keepalive/src/index.mjs
          node --test tests/smoke.test.mjs
          node --test tests/cloudflare-keepalive.test.mjs
          node --test tests/notification-security.test.mjs
          node --test tests/account-sync-race.test.mjs
          node --test tests/cv-storage-backup.test.mjs
          node --test tests/accessibility-css.test.mjs
          node --test tests/query-indexes.test.mjs
          node --test tests/security-regression.test.mjs
          node --test tests/cv-storage-backup.test.mjs
          node scripts/build-pages.mjs
          test -f dist/index.html
          test -f dist/app.html
          test -f dist/sw.js
          test ! -e dist/supabase
          test ! -e dist/.github
      - name: Validate cron Worker bundle without deploying or accessing secrets
        working-directory: cloudflare/supabase-keepalive
        env:
          WRANGLER_SEND_METRICS: 'false'
        run: |
          npm ci
          npm run dry-run
