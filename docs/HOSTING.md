# Hosting

## Demo on Render Free (no card, no cost)  [prepared, NOT yet deployed]
1. Put the project in a GitHub repository (the `data/` folder and `*.db` files are excluded by `.gitignore` / `.dockerignore`).
2. Render: New > Blueprint > pick the repo (uses `render.yaml` and the `Dockerfile`), plan Free.
3. In the Render dashboard enter the secret variables yourself: `OWNER_BOOTSTRAP_EMAIL`, `OWNER_BOOTSTRAP_PASSWORD`, and `PUBLIC_URL` after the first deploy. Optional: `GEMINI_API_KEY`.
4. Open `https://YOUR-SERVICE.onrender.com/owner` and sign in. Change the owner password in Settings, then delete `OWNER_BOOTSTRAP_PASSWORD`.

Limits of the free demo (be honest with students): the service sleeps after about 15 minutes without traffic (first request takes up to a minute to wake it), and the free plan has no persistent disk, so **every restart or redeploy erases all accounts and progress**. Use it to show the app, not to collect real students. For real data use a host with a persistent disk (Oracle Cloud Always Free VM with a block volume, or a paid Render disk) and keep off-box backups (backups are made by `POST /api/owner/backup` or the daily timer, but a backup on the same disk is lost with the disk).

## Real launch on a VM (Oracle Always Free or any Linux box)
Install Node 22.5+, ffmpeg, python3 and `pip install edge-tts`; `npm ci`; run `node server/server.mjs` under systemd behind a reverse proxy with HTTPS (Caddy is simplest); create the owner with `tools/create-owner.mjs`; copy the `data/` folder off the machine regularly.
