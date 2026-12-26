# Agency dashboard

React web dashboard for each agency (owner and dashboard users). Talks to `/api/v1/dashboard/auth` and `/api/v1/dashboard/agency` (see `backend/README.md`).

```bash
npm install
npm run dev      # http://localhost:5174, proxies /api to the backend on :4000
npm run build    # static files in dist/
```

Pages adapt to the agency type (supply or receiving). Every record has its own page:
- Dashboard and team report.
- Candidates (supply).
- Submitted or received CVs, with full detail.
- Hirings: procedures, arrival and guarantee.
- Activity timeline.
- App employees: list, add and edit pages, and a page per employee with their numbers, candidates, CVs and actions.
- Dashboard users and roles: list, detail and edit pages.
- Agency profile.

- Dashboard: KPIs and pipeline charts.
- Team report: activity per employee for a period, with a chart, a table and CSV export.
- App employees: create, edit, suspend, reset password, unlock.
- Dashboard users.
- Roles & permissions.
- Agency profile (read-only).
- Own profile.

After `npm run seed:demo` in `backend/`, sign in with `owner@nile-manpower.example` (supply) or `owner@riyadh-talent.example` (receiving). The password is `Demo12345`.

`src/shared/` is identical to the admin dashboard's. Only `src/config.js`, `src/App.jsx` and `src/pages/` differ.

## Production deployment

The dashboard is a static site. It calls the API on the same domain (`/api/...`), so the web server serves `dist/` and forwards `/api/` to the backend.

```bash
git clone <this repo> /var/www/<dashboard-folder> && cd /var/www/<dashboard-folder>
npm ci && npm run build          # output in dist/
```

Web server setup:
- Serve `dist/` as the document root.
- Send unknown paths to `index.html` (client-side routing).
- Proxy `/api/` to the backend, for example `http://127.0.0.1:<api-port>/api/`.
- Use HTTPS.

**Update:** `git pull && npm ci && npm run build`. No restart is needed; the new files are served right away. `node_modules` can be deleted after the build to save disk space.
