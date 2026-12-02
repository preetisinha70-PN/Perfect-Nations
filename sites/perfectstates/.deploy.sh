#!/bin/sh
# perfectstates.com: bring the website up to date with the branch perfectstates-site of the Perfect Nations repository.
# Written by tools/build_perfect_states_site.py; never edit by hand. The website keeps a clone of the branch in
# public_html/_deploy; a cron job of the hosting account runs this file every 10 minutes:
#   /bin/sh <public_html>/_deploy/.deploy.sh
# It fetches the branch and copies it over the website (the clone, .well-known and this file are left out).
set -e
DIR=$(cd "$(dirname "$0")" && pwd)
ROOT=$(cd "$DIR/.." && pwd)
cd "$DIR"
git fetch -q origin perfectstates-site
git reset -q --hard origin/perfectstates-site
rsync -a --delete --exclude=/_deploy/ --exclude=/.well-known/ --exclude=/.git/ --exclude=/.deploy.sh "$DIR/" "$ROOT/"
