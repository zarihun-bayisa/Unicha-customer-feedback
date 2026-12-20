# UniCash Customer Feedback (Next.js + PostgreSQL)

The supporter calls an enterprise (water company), fills ONE form, and the
report page exports everything as a PDF.

## What one feedback call holds
- Enterprise name (typed), contact person name and phone, call date, supporter name
- UniCash billing system issues: what happened (e.g. customer paid but status not changed)
- Bank side issues: which bank, which branch, what issue occurred
- Features they need (optional, e.g. SMS)
- Good things in the system
- How UniCash support supported them (rating 1-5 + comment)

## Login
Every page needs a login (`middleware.js` checks a signed cookie before every page and API call,
like the AuthenticationFilter in the Java projects). The session lasts 8 hours; **Log out** is in the top bar.

## Pages
| URL | What |
|---|---|
| http://localhost:3001/        | list of calls, filter by date / enterprise |
| http://localhost:3001/new     | the feedback form |
| http://localhost:3001/feedback/1 | one call (can be exported as PDF on its own) |
| http://localhost:3001/report  | the report: summary, by enterprise, top issue areas, details. "Export PDF" -> Save as PDF |

## Folders (same layers as the UniCash Java projects)
| Folder | Like Java | Does |
|---|---|---|
| `app/api/...`        | rest      | REST endpoints (GET/POST/PATCH) |
| `lib/service/`       | service   | validation, transaction, report calculations |
| `lib/dao/`           | dao       | SQL only |
| `db/schema.sql`      | model/table | 4 tables: enterprise, feedback, feedback_issue, feedback_feature |
| `lib/db.js`          | datasource | PostgreSQL connection pool |
| `app/*.js` pages     | UI (Angular screens) | what the supporter sees |

## Setup (Windows, once)
```cmd
call C:\Users\user\Desktop\unicash-billing\setenv.bat
cd /d C:\Users\user\Desktop\unicash-feedback
%PSQL% -h localhost -U root -d postgres -c "CREATE DATABASE unicash_feedback OWNER root;"
%PSQL% -h localhost -U root -d unicash_feedback -f db\schema.sql
copy .env.local.example .env.local
notepad .env.local
```
`.env.local` holds the database password (same as PGPASSWORD in setenv.bat), the app login
(APP_USERNAME / APP_PASSWORD, default Unicash / password) and SESSION_SECRET.
Restart `npm run dev` after every change to `.env.local`.

```cmd
npm install
npm run dev
```
Open http://localhost:3001

## Export the report as PDF
Report page -> choose period / enterprise -> Apply -> **Export PDF** ->
in the print window choose **Destination: Save as PDF** -> Save.
(Tip: turn off "Headers and footers" in "More settings" for a clean PDF.)

## Notes
- Real customer names and phone numbers are stored here: keep the database
  and the PDFs inside the team.
- For several supporters to use it, it must run on a shared server
  (ask the team lead), not only on one laptop.

## Deploy on Vercel (free)
1. Push this folder to GitHub (`.env.local` is NOT pushed: it is in .gitignore).
2. vercel.com -> Add New -> Project -> import the GitHub repo -> Environment Variables:
   APP_USERNAME, APP_PASSWORD (a strong one!), SESSION_SECRET (long random text) -> Deploy.
3. Project -> Storage -> Create Database -> Neon (free) -> connect to this project
   (this adds DATABASE_URL automatically).
4. Neon console -> SQL Editor -> paste db/schema.sql -> Run.
5. Project -> Deployments -> Redeploy. Open the .vercel.app link and log in.
