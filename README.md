# Lingua Academy (Phase 1)
Run: `ADMIN_EMAIL=you@example.com GEMINI_API_KEY=... node server/server.mjs` (Node >= 22.5, ffmpeg on PATH, python3 + `pip install edge-tts` only for the fallback voice). Open http://localhost:8080.
Env: PORT, DB_PATH, AUTH_SECRET, ADMIN_EMAIL (that email becomes admin on registration), GEMINI_API_KEY, GEMINI_TTS_MODEL (default gemini-3.8-flash-lite-tts), TTS_VOICE_FEMALE (Erinome), TTS_VOICE_MALE (Charon), FFMPEG, PUBLIC_URL.
Tests: `node tests/api.test.mjs`, `node tests/gemini-mock.test.mjs`.
Content: JSON in content/ is seeded into SQLite on first start; later edits go through the admin page (no rebuild).
Not yet built: AI teacher chat, speech-to-text, placement test, essay grading, gamification beyond XP/streak, plan, reports, APK, subscriptions, email delivery of reset links.
Voice caveat: fallback voices (Microsoft Edge online voices via edge-tts) are an unofficial free route for development only.

## Owner sign-up digest (email)
Set on the server: OWNER_REPORT_EMAIL (the only recipient), SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, SMTP_FROM, optional SIGNUP_REPORT_HOUR (Cairo hour, default 9), ADMIN_EMAIL. Once a day after that hour the server emails an .xlsx of NEW registered users (guests excluded, no password data). Nothing is sent if there are no new sign-ups. The first run sends everyone registered so far. The recipient cannot be changed through the app, only by editing the server setting. Admin can trigger or check it: POST /api/admin/signup-report-run {"force":true}, GET /api/admin/signup-report.


## Owner dashboard (phase 16)
A separate owner app is served at `/owner` on the same database. Full documentation: [docs/OWNER-DASHBOARD.md](docs/OWNER-DASHBOARD.md). First owner: `OWNER_PASSWORD='...' node tools/create-owner.mjs you@example.com`, or `OWNER_BOOTSTRAP_EMAIL` / `OWNER_BOOTSTRAP_PASSWORD` on hosts without a shell.
