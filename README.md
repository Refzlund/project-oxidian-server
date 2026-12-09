# Project Oxidian sync server

The sync server for [Project Oxidian](https://github.com/Refzlund), an Obsidian plugin: every file in your vault,
live notes with cursors, and sharing with the people you invite, on your own Cloudflare account.

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/Refzlund/project-oxidian-server)

1. Press the button, sign in to Cloudflare and GitHub, and deploy. R2 must be enabled in your Cloudflare account
   (the free tier covers a personal vault; Cloudflare may ask for a card on file).
2. Open your Worker's address (`https://oxidian-sync.<you>.workers.dev`) on the device you'll use most, and tap
   **Open in Obsidian**. That device becomes the first admin. The link works once, within an hour of the page first
   opening; until then anyone who finds the address could claim it, so do this straight after deploying.
3. Invite your other devices and people from **Settings → Oxidian → Sync**.

**Updates:** when Oxidian says a server update is available, open *your* copy of this repository on GitHub
(the one the Deploy button made), go to **Actions → Update Oxidian server → Run workflow**. It takes the newest
release from `Refzlund/project-oxidian-server`, keeps your Worker and bucket names, and pushes; Cloudflare then redeploys by itself.
If GitHub asks, enable Actions for the repository first.

This repository is generated from the Project Oxidian sources; changes here are overwritten by the next release.
Server 0.1.7.
