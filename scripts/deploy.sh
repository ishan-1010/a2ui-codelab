#!/bin/sh
# Builds and publishes dist/ to the gh-pages branch of ishan-1010/a2ui-codelab.
# The GitHub CLI must have ishan-1010 signed in. It is switched back afterwards.
set -e
cd "$(dirname "$0")/.."
npm run build
# The public deck (built in ../deck with scripts/public-copy.py) goes under /slides/.
if [ -d ../deck/dist-public ]; then rm -rf dist/slides; cp -R ../deck/dist-public dist/slides; fi
if grep -rqE "AIza[0-9A-Za-z_-]{20,}" dist; then echo "A key is in dist/. Not publishing."; exit 1; fi
before=$(gh auth status 2>/dev/null | grep -B1 "Active account: true" | grep -o "account [^ ]*" | cut -d' ' -f2)
gh auth switch -h github.com -u ishan-1010 >/dev/null
# Always switch back, even if the push fails.
trap '[ -n "$before" ] && gh auth switch -h github.com -u "$before" >/dev/null' EXIT
tmp=$(mktemp -d)
cp -R dist/. "$tmp"
cd "$tmp"
git init -q -b gh-pages
git add -A
git -c user.name="Ishan Katoch" -c user.email="98383932+ishan-1010@users.noreply.github.com" commit -q -m "Publish site"
for try in 1 2 3; do git -c http.postBuffer=524288000 push -q -f https://github.com/ishan-1010/a2ui-codelab.git gh-pages && break; echo "push failed, retrying ($try)"; sleep 5; done
echo "Published. Live in about a minute: https://ishan-1010.github.io/a2ui-codelab/"
