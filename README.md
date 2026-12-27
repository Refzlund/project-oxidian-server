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

**Updates:** your copy updates itself. Its workflow **Update Oxidian server** (in *your* copy of this repository, the
one the Deploy button made) runs every 6 hours: it takes the newest release from `Refzlund/project-oxidian-server`, keeps your Worker and
bucket names, and pushes; Cloudflare then redeploys by itself. To update straight away, open **Actions → Update Oxidian
server → Run workflow**. If GitHub asks, enable Actions for the repository first. (GitHub pauses scheduled workflows
in repositories with no activity for 60 days; running it once by hand starts it again.)

**No "Update Oxidian server" under Actions?** Cloudflare's Deploy button can leave the workflow out of your copy.
Add it once: in your copy, create the file `.github/workflows/update.yml` with the contents of
[the public repository's](https://github.com/Refzlund/project-oxidian-server/blob/next/.github/workflows/update.yml), or let Oxidian's
button below add it.

**Updating from Obsidian:** **Settings → Oxidian → Updates → Check for server updates** runs that workflow for you
when a newer server is out, then waits until your server reports the new version; if your copy has no workflow, it
adds it first. It needs a fine-grained GitHub token (GitHub → Settings → Developer settings → Fine-grained tokens)
with access to only your copy and the permissions **Actions**, **Contents** and **Workflows** set to **Read and
write** (Actions alone is enough once the workflow is there), kept in Obsidian's keychain under **GitHub token**.
Without a token the button opens this workflow's page (if your copy has none yet, add it as above).

**Turning automatic updates off:** switch off "Update the server automatically" in Oxidian's settings, and add a
repository variable `OXIDIAN_SERVER_URL` with your server's address (Settings → Secrets and variables → Actions →
Variables), so the scheduled run can read that setting. Without the variable, scheduled runs always update.

**Live updates on the phone app:** when a note changes, the server asks Uidini's push relay
(`https://push.oxidian.app`) to wake each paired phone, which then fetches the change from this server. The relay
gets only a device id, that phone's push token and a signature; never a note. To turn it off, add the Worker
variable `PUSH_RELAY` = `off` (Cloudflare → your Worker → Settings → Variables and Secrets); phones then fetch
every 15 minutes and whenever the app is opened. A failed wake is logged in the Worker's logs, at most once every
10 minutes.

This repository is generated from the Project Oxidian sources; changes here are overwritten by the next release.
Server 0.11.14.
