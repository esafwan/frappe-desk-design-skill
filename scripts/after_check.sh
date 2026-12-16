#!/usr/bin/env bash
# after_check.sh <evidence-dir> <repo> <first-commit-sha> - RB-2 evidence guard. Exit 1 on any refusal.
# Refuses: identical before/after pairs; a before file newer than the lane's first commit; a -scrolled shot
# identical to its unscrolled twin; a dirty tree (git status --porcelain non-empty).
# Pairs: before<sfx> / after<sfx> (e.g. before-1440.png / after-1440.png, before-1440-scrolled.png / after-1440-scrolled.png).
set -u
ev=${1:?evidence dir}; repo=${2:?repo}; first=${3:?first commit sha}
fail=0; say() { echo "REFUSE: $*"; fail=1; }
sum() { sha256sum "$1" | cut -d' ' -f1; }
ct=$(git -C "$repo" show -s --format=%ct "$first") || { echo "bad first commit $first"; exit 2; }
shopt -s nullglob
n=0
for b in "$ev"/before*; do
	f=$(basename "$b"); sfx=${f#before}; a="$ev/after$sfx"; n=$((n+1))
	[ -f "$a" ] || { say "$f has no after twin"; continue; }
	[ "$(sum "$b")" = "$(sum "$a")" ] && say "identical before/after: $f vs after$sfx"
	mt=$(stat -c %Y "$b"); [ "$mt" -gt "$ct" ] && say "$f is newer than the lane's first commit (before must be captured before the first edit)"
done
[ "$n" -eq 0 ] && say "no before* files in $ev"
for a in "$ev"/after*-scrolled*; do
	f=$(basename "$a"); twin="$ev/${f/-scrolled/}"
	[ -f "$twin" ] && [ "$(sum "$a")" = "$(sum "$twin")" ] && say "scrolled shot identical to its unscrolled twin: $f"
done
for a in "$ev"/before*-scrolled*; do
	f=$(basename "$a"); twin="$ev/${f/-scrolled/}"
	[ -f "$twin" ] && [ "$(sum "$a")" = "$(sum "$twin")" ] && say "scrolled shot identical to its unscrolled twin: $f"
done
[ -n "$(git -C "$repo" status --porcelain)" ] && say "dirty tree in $repo (commit first, capture from the committed state)"
[ -f "$ev/fingerprint-diff.txt" ] || say "fingerprint-diff.txt missing"
[ $fail -eq 0 ] && echo "after_check OK ($n pairs)"
exit $fail
