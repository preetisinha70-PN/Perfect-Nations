#!/bin/sh
# perfectstates.com: bring the website up to date with the branch perfectstates-site of the Perfect Nations repository.
# Written by tools/build_perfect_states_site.py; never edit by hand. The website keeps a clone of the branch in
# public_html/_deploy; a cron job of the hosting account runs this file every 10 minutes:
#   /bin/sh <public_html>/_deploy/.deploy.sh
# It fetches the branch, writes its files over the website with Git itself (a separate index, so the clone stays as it
# is), and removes any file the branch no longer has. The clone and .well-known are never touched.
set -e
DIR=$(cd "$(dirname "$0")" && pwd)
ROOT=$(cd "$DIR/.." && pwd)
cd "$DIR"
git fetch -q origin perfectstates-site
git reset -q --hard FETCH_HEAD
GIT_INDEX_FILE="$DIR/.git/website-index"
export GIT_INDEX_FILE
cd "$ROOT"
git --git-dir="$DIR/.git" --work-tree="$ROOT" read-tree FETCH_HEAD
git --git-dir="$DIR/.git" --work-tree="$ROOT" checkout-index -a -f
git --git-dir="$DIR/.git" --work-tree="$ROOT" clean -fdq -e /_deploy/ -e /.well-known/
