# Lingua Owner Dashboard (Language Academy Admin Dashboard)

A separate web app for the academy owner. It is served by the same server at `/owner` and reads **the same SQLite database** as the learner app. There is no second database and no copied users: anyone who registers in the learner app shows up here automatically.

## 1. Create the first owner account
Owner accounts live in their own table (`owners`), apart from student accounts. There is no public owner sign-up.

Option A (any host with a shell, e.g. Oracle VM):
```
OWNER_PASSWORD='a long password, 10+ characters' node tools/create-owner.mjs you@example.com
```
(Start the server once first so the database exists. Run the same command again to reset the owner password.)

Option B (Render and similar hosts without a shell): set two environment variables once, `OWNER_BOOTSTRAP_EMAIL` and `OWNER_BOOTSTRAP_PASSWORD` (mark the password as secret). The owner is created only if no owner exists yet. After the first login, change the password in Settings and delete the password variable.

Open `https://YOUR-HOST/owner` (works on phone and desktop). Never put the password in code or in chat.

## 2. How it is linked to the learner app
| Dashboard data | Source table (same DB) |
|---|---|
| Account, registration time, status, plan | `users` (`registered_at`, `status`, `plan`, `last_login_at`) |
| Lessons completed, current unit/lesson | `progress`, `lessons` |
| Level | `level_results` (passed exams) and `placements` |
| Exams, scores, skills | `level_results` |
| XP | `xp_log` (sum) |
| Activity, learning time | `xp_log`, `activity`, `progress`, `users.last_login_at` |
| Words learned / mastered | `vocab` |
| Missed lessons | `errors` |

The same `users.id` is used everywhere. Students never see or touch the owner tables (`owners`, `owner_sessions`, `audit_log`, `owner_notifs`).

Definitions: **Level** = the level the student is working on now (the next level after the highest passed exam, or the placement level, or A1 once started). **Language learned** = the language has progress, a placement, an exam or tracked activity. A language not started shows "Not set". **Progress** = lessons done / all published lessons of that language. **Active** = learning activity or login within the inactive-days setting (default 7). Week = last 7 days, month = calendar month, in Cairo time. Subscriptions are not active in the learner app yet, so free/paid only reflects the `plan` field.

## 3. Pages
- **Dashboard**: 12 live KPI cards, growth charts (daily/weekly/monthly), new registrations, students by level (EN, DE), by language, 30-day activity, latest registrations. All numbers come from the database.
- **Users**: SQL-side search (name, email, ID, level, language, date such as 2026-11 or 2026-11-30), filters (today / 7 days / month / active / inactive, language, level, status, plan, date range), sort (newest, oldest, XP high/low, progress, activity), paging (25 per page), Export Excel for the current filters.
- **User page**: personal data, per-language level, current unit and lesson, last completed lesson, level completion, words, grammar studied, weak skills, missed lessons, exam results, skill averages, activity chart, learning days and time, achievements (derived from certificates, XP and lesson counts; the learner app has no badges table), activity log, admin actions on this user.
- **Notifications**: new sign-up, unusual activity (10+ sign-ups in 10 minutes, repeated failed owner logins), technical issues (voice provider fallback), subscription/plan changes. Read/unread, mark all, search, filter by type. Click opens the student.
- **Audit log**: every sensitive event with time and admin: user registered, owner login (and failures), user updated, status changed, points changed (old, new, reason), export, settings changed, owner password changed, backup, reset link, deletion.
- **Settings**: change password, idle timeout (5 to 240 min), inactive-days rule, default alert sound, backup, status of email/webhook alerts.

## 4. Real-time alerts (no reload)
The server pushes events to the open dashboard with Server-Sent Events (`/api/owner/stream`, one-time ticket, auto reconnect). A new account creates one notification (unique per user, so no duplicates; a guest who later registers counts once). The dashboard shows a toast, raises the unread counter and can play a sound (toggle in the top bar). No setup is needed. The server also checks the `users` table every 5 seconds, so accounts created by any path appear.
Optional extra alerts to the owner only: `OWNER_REPORT_EMAIL` + SMTP (`SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`) for an email per sign-up and a daily Excel digest; `OWNER_WEBHOOK_URL` (https) for a webhook.

## 5. Excel export
Users page, "Export Excel" button. Real `.xlsx` (not CSV), two sheets (Users, Info), bilingual Arabic/English headers, real date cells, percent and number formats, filter row, frozen header, RTL sheet when the dashboard is in Arabic. It respects the current search, filters, language, level and date range (clear the filters to export everyone). Columns: ID, name, email, registered date, registered time, last activity, language, English level, German level, current unit, current lesson, progress, XP, lessons completed, exam results, account status, plan. No passwords, tokens or hashes are ever included. Each export is written to the audit log.

## 6. Account actions
Edit name / plan / note; suspend (blocks login and existing sessions at once); reactivate; archive; change points (reason required, 5+ characters, audited with old and new totals, cannot go below 0); one-hour password-reset link; permanent delete only after archiving and by typing the exact email. Exam results and scores cannot be edited.

## 7. Security
Separate owner accounts and opaque server-side sessions (hashed in the DB), scrypt password hashing, login limits (failures only), idle timeout enforced by the server, password change revokes other sessions, all permissions decided by the server, owner API closed to students and anonymous users, no secrets in code or front end, HTTPS comes from the host (Render/Oracle with a proxy). Backups contain password hashes: keep them private.

## 8. Run and test
```
npm start            # learner app at /, owner dashboard at /owner
node tests/dashboard.test.mjs   # 16 checks: realtime, counts, search, filters, Excel, audit, auth, performance with 5000 users
```
Environment variables: see README.md.
