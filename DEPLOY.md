Written for: whoever is at the server terminal — Sean, or Alfred.

# Deploying selenos.world

The apex is plain static files served by the nginx already running for
StudyOS. There is no container, no port and no process for this site.

```
push to main  →  GitHub Actions builds  →  `deploy` branch holds out/
                                       →  server pulls it to /srv/selene-www
```

The server never runs `npm`. It clones one branch that contains only
finished files, so a broken build fails in CI instead of halfway through
overwriting the live web root.

## First time, on the server

```bash
sudo mkdir -p /srv/selene-www
sudo chown "$USER":"$USER" /srv/selene-www

# Clone the built branch straight into the web root.
git clone --branch deploy --single-branch --depth 1 \
  https://github.com/Kwendo-sean/selene-labs.git /tmp/selene-www
sudo rsync -a --delete /tmp/selene-www/ /srv/selene-www/ --exclude .git
sudo chown -R www-data:www-data /srv/selene-www
```

The repo is public, so no deploy key and no token. That is the reason it
is public.

Nothing in nginx changes. `deploy/nginx-selene.conf` in the AkilliFinal
repo already serves this directory with `try_files $uri $uri/ =404`, and
`trailingSlash: true` in `next.config.ts` means every route exports as
`<path>/index.html` so those clean URLs resolve with no rewrite rule.

**Do not** add an SPA fallback to `/index.html`. The apex still 301s every
moved app path to `study.selenos.world` via the `$selene_moved` map; a
catch-all would answer those with the company page and a 200 instead —
a soft 404 that Google indexes as duplicate content.

## Every time after

```bash
cd /tmp/selene-www
git fetch origin deploy
git reset --hard origin/deploy
sudo rsync -a --delete /tmp/selene-www/ /srv/selene-www/ --exclude .git
sudo chown -R www-data:www-data /srv/selene-www
```

**`fetch` + `reset --hard`, never `git pull`.** Each CI run builds the
export in a fresh `git init` and force-pushes it, so every build has
unrelated history — there is no common ancestor, and both `git pull` and
`git pull --ff-only` fail with "Need to specify how to reconcile
divergent branches" on every deploy, not just occasionally. That history
is correct for an artifact branch: it holds the current build, not a
record of past ones. `reset --hard` says "match the remote exactly",
which is what a web root wants.

`--delete` on the rsync is deliberate too: without it, a file you removed
from the site stays live forever and keeps being served and indexed.

Save it as `/usr/local/bin/pull-www` and it becomes one command.

## Checking it worked

```bash
curl -sI  https://selenos.world/ | head -1          # 200
curl -s   https://selenos.world/robots.txt          # Sitemap: …/sitemap.xml
curl -s   https://selenos.world/sitemap.xml | head  # one <loc>
curl -sI  https://selenos.world/dashboard/ | head -1  # 301 → study.
curl -sI  https://selenos.world/nope/ | head -1       # 404, not 200
```

That last one matters most. A 200 there means the SPA fallback crept back
in and the 301s are being swallowed.

## After the first deploy — Search Console

These cannot be done from a terminal, and the site will not rank properly
until they are:

1. Add `selenos.world` as a property (it was previously the app's).
2. Submit `https://selenos.world/sitemap.xml`.
3. Request indexing for `https://selenos.world/`.
4. Confirm `study.selenos.world` is a **separate** property with its own
   sitemap. Two hosts, two properties — merging them hides which one is
   actually ranking.

## What is NOT deployed here

The outreach agent in [`agent/`](agent/README.md) is a local command-line
tool. It holds personal data about real people and an email credential,
and there is deliberately nothing to deploy and no endpoint to expose.
