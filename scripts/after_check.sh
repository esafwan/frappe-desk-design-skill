#!/usr/bin/env bash
# after_check.sh <evidence-dir> <app-repo> <first-commit-sha> [--profile desk|touch] [--no-before] [--strict]
# RB-2 evidence guard. Exit 1 on any refusal, 2 on bad arguments.
#
# Always refuses (legacy rules): identical before/after pairs; a before file newer than the lane's first commit; a -scrolled shot
# identical to its unscrolled twin; a dirty <app-repo> (git status --porcelain; point it at the APP worktree, never the workspace
# repo: evidence files make that one dirty on purpose); missing fingerprint-diff.txt.
#
# Probe-gaps rules (opt-in behind --strict or AFTER_CHECK_STRICT=1 until the switch-over date in docs/ui-program/STEWARD.md; without it they only print WARN(lenient)) (PROGRAM.md standing checks 5-8, specs/probe-gaps-spec.md section C1):
#   missing cells (desk: 1440/1024/390 light + 1440 dark; touch: 1440/1024/390 light + 1024 and 390 dark), byte-identical PNGs,
#   dark shot not dark (probe JSON missing / theme.dark_applied false / touch prefers_dark false), probe HF-E0 / route.match false /
#   expect_missing, missing focus capture at the judging width, and capture integrity from meta.json (bench_state.sh output:
#   clean app tree, no pending patches, no stale doctypes, assets built, app_head still in the app repo's history).
# Without --strict those rules still run but only print `WARN(lenient): ...` and never change the exit code (migration aid).
#
# --profile: desk | touch. Absent -> meta.json .profile, else auto (touch when the evidence path contains counter, public, guest or
#   customer-app). --no-before: allowed only for touch or meta.json "new_surface": true; skips the before/after pairing rules and
#   nothing else (fingerprint-diff.txt is then required only for desk).
# Pairs: before<sfx> / after<sfx> (e.g. before-1440.png / after-1440.png, before-1440-scrolled.png / after-1440-scrolled.png).
set -u
STRICT_DEFAULT=0         # 2026-12-17: strict is opt-in (--strict) until the switch-over date in STEWARD.md, then flip this to 1
ev=""; repo=""; first=""; profile=""; nobefore=0; strict=${AFTER_CHECK_STRICT:-$STRICT_DEFAULT}
pos=()
while [ $# -gt 0 ]; do
	case $1 in
		--profile) profile=${2:?--profile needs desk|touch}; shift 2;;
		--no-before) nobefore=1; shift;;
		--strict) strict=1; shift;;
		--lenient) strict=0; shift;;
		-*) echo "unknown flag $1" >&2; exit 2;;
		*) pos+=("$1"); shift;;
	esac
done
[ ${#pos[@]} -eq 3 ] || { echo "usage: after_check.sh <evidence-dir> <app-repo> <first-commit-sha> [--profile desk|touch] [--no-before] [--strict]" >&2; exit 2; }
ev=${pos[0]}; repo=${pos[1]}; first=${pos[2]}
case $profile in ""|desk|touch) ;; *) echo "bad --profile $profile" >&2; exit 2;; esac
fail=0; warns=0
say() { echo "REFUSE: $*"; fail=1; }
# sx: a strict-only refusal. Under --strict it refuses; otherwise it warns and the set still passes.
sx() { if [ "$strict" = 1 ]; then say "$*"; else echo "WARN(lenient): $*"; warns=$((warns+1)); fi; }
sum() { sha256sum "$1" | cut -d' ' -f1; }
ct=$(git -C "$repo" show -s --format=%ct "$first") || { echo "bad first commit $first"; exit 2; }
shopt -s nullglob
meta="$ev/meta.json"
jqf() { jq -r "$@" 2>/dev/null; }

# ---- profile ----------------------------------------------------------------------------------------------------------
psrc="flag"
if [ -z "$profile" ] && [ -f "$meta" ]; then profile=$(jqf '.profile // empty' "$meta"); psrc="meta.json"; fi
if [ -z "$profile" ]; then
	case $(readlink -f "$ev") in *counter*|*public*|*guest*|*customer-app*) profile=touch;; *) profile=desk;; esac; psrc="auto (path)"
fi
echo "after_check profile: $profile ($psrc)"
if [ "$nobefore" = 1 ]; then
	ns=false; [ -f "$meta" ] && ns=$(jqf '.new_surface // false' "$meta")
	{ [ "$profile" = touch ] || [ "$ns" = true ]; } || say "--no-before is allowed only for the touch profile or meta.json new_surface:true (profile is $profile)"
fi

# ---- legacy rules ------------------------------------------------------------------------------------------------------
n=0
if [ "$nobefore" = 0 ]; then
	for b in "$ev"/before*; do
		f=$(basename "$b"); sfx=${f#before}; a="$ev/after$sfx"; n=$((n+1))
		[ -f "$a" ] || { say "$f has no after twin"; continue; }
		[ "$(sum "$b")" = "$(sum "$a")" ] && say "identical before/after: $f vs after$sfx"
		mt=$(stat -c %Y "$b"); [ "$mt" -gt "$ct" ] && say "$f is newer than the lane's first commit (before must be captured before the first edit)"
	done
	[ "$n" -eq 0 ] && say "no before* files in $ev"
fi
for a in "$ev"/after*-scrolled*; do
	f=$(basename "$a"); twin="$ev/${f/-scrolled/}"
	[ -f "$twin" ] && [ "$(sum "$a")" = "$(sum "$twin")" ] && say "scrolled shot identical to its unscrolled twin: $f"
done
for a in "$ev"/before*-scrolled*; do
	f=$(basename "$a"); twin="$ev/${f/-scrolled/}"
	[ -f "$twin" ] && [ "$(sum "$a")" = "$(sum "$twin")" ] && say "scrolled shot identical to its unscrolled twin: $f"
done
[ -n "$(git -C "$repo" status --porcelain)" ] && say "dirty tree in $repo (commit first, capture from the committed state)"
if [ "$nobefore" = 0 ] || [ "$profile" = desk ]; then [ -f "$ev/fingerprint-diff.txt" ] || say "fingerprint-diff.txt missing"; fi

# ---- strict rules (C1) -------------------------------------------------------------------------------------------------
have_jq=1; command -v jq >/dev/null || have_jq=0
if [ $have_jq = 0 ]; then sx "jq not installed: strict rules cannot run"; fi
if [ $have_jq = 1 ]; then
	# 1. missing cells. stem = name without width and theme tokens; light assumed; no width token = 1440 (the judging width).
	declare -A cell; declare -A stems
	for f in "$ev"/*.png; do
		b=$(basename "$f" .png); stem=""; w=1440; t=light
		IFS=- read -ra parts <<<"$b"
		for x in "${parts[@]}"; do case $x in 1440|1024|390) w=$x;; light|dark) t=$x;; *) stem+="${stem:+-}$x";; esac; done
		cell["$stem|$w|$t"]=1; stems["$stem"]=1
	done
	if [ "$profile" = touch ]; then req=("1440 light" "1024 light" "390 light" "1024 dark" "390 dark"); else req=("1440 light" "1024 light" "390 light" "1440 dark"); fi
	for stem in "${!stems[@]}"; do
		case $stem in *scrolled*|*focus*|*loading*|*empty*|*before*|*full*|*-manager|*-staff|*-admin) continue;; esac
		[ "$profile" = desk ] && [ "${stem#after}" = "$stem" ] && continue
		miss=()
		for rq in "${req[@]}"; do
			w=${rq% *}; t=${rq#* }
			[ -n "${cell["$stem|$w|$t"]:-}" ] || miss+=("$stem-$w$([ "$t" = dark ] && echo -dark).png")
		done
		[ ${#miss[@]} -gt 0 ] && sx "missing cells ($profile profile) for '$stem': ${miss[*]}"
	done
	# 2. byte-identical PNGs (any two, not only before/after twins)
	dups=$(for f in "$ev"/*.png; do echo "$(sum "$f") $(basename "$f")"; done | sort | awk '{h[$1]=h[$1] (h[$1]?", ":"") $2; c[$1]++} END{for(k in c) if(c[k]>1) print h[k]}')
	[ -n "$dups" ] && while IFS= read -r d; do sx "byte-identical files: $d"; done <<<"$dups"
	# 3. dark shots must prove dark in their probe JSON
	probe_for() { # <png basename without ext> -> prints the probe JSON object (compact) or nothing
		local b=$1 c
		for c in "$ev/$b.json" "$ev/probe-$b.json"; do [ -f "$c" ] && { jq -c . "$c" 2>/dev/null && return; }; done
		[ -f "$ev/probe.json" ] && jq -c --arg n "$b" 'if type == "array" then map(select(.id == $n))[0] else (.[$n] // empty) end // empty' "$ev/probe.json" 2>/dev/null
	}
	for f in "$ev"/*dark*.png; do
		b=$(basename "$f" .png); [ "${b#*focus}" != "$b" ] && continue
		pj=$(probe_for "$b")
		if [ -z "$pj" ] || [ "$pj" = null ]; then sx "dark shot $b.png has no probe JSON ($b.json, probe-$b.json or an id in probe.json)"; continue; fi
		[ "$(jq -r '.theme.dark_applied // false' <<<"$pj" 2>/dev/null)" = true ] || sx "dark shot $b.png: probe says the page is not dark (theme.dark_applied is not true)"
		if [ "$profile" = touch ] && [ "$(jq -r '.theme.prefers_dark // false' <<<"$pj" 2>/dev/null)" != true ]; then sx "dark shot $b.png: touch surface captured without OS dark (theme.prefers_dark is not true)"; fi
	done
	# 4. probe verdicts: HF-E0, route mismatch and a missing expect are evidence failures; other HF codes are counted only
	allhf=""
	for j in "$ev"/*.json; do
		bn=$(basename "$j"); [ "$bn" = meta.json ] && continue
		out=$(jq -r 'def ents: if type == "array" then .[] elif has("hard_fails") then . else .[] end;
			[ents | select(type == "object" and has("hard_fails"))] | .[] |
			((.id // "") as $id | [ (if ((.hard_fails[0] // "") | startswith("HF-E0")) then "E0:" + (.hard_fails[0] | .[0:100]) else empty end),
				(if (.route.match == false) then "ROUTE:wanted " + (.route.requested // "?") + " got " + (.route.resolved // "?") else empty end),
				(if (.expect_missing == true) then "EXPECT:no expect selector was set for this capture" else empty end) ] | .[] | "\($id)|" + .),
			(.hard_fails[]? | select(startswith("HF-E0") | not) | "HF|" + (. | split(" ")[0]))' "$j" 2>/dev/null) || continue
		while IFS= read -r l; do
			[ -z "$l" ] && continue
			case $l in
				*"|E0:"*) sx "probe $bn: ${l#*|E0:}";;
				*"|ROUTE:"*) sx "probe $bn: route mismatch (${l#*|ROUTE:})";;
				*"|EXPECT:"*) sx "probe $bn: ${l#*|EXPECT:} (expect_missing)";;
				HF\|*) allhf+="${l#HF|} ";;
			esac
		done <<<"$out"
	done
	[ -n "$allhf" ] && echo "info: other hard-fail codes in the probe set (verdict material, not refusals): $(tr ' ' '\n' <<<"$allhf" | grep -v '^$' | sort | uniq -c | awk '{printf "%s x%s  ", $2, $1}')"
	# 5. focus capture at the profile's judging width (desk 1440, counter 1024, guest/customer app 390)
	jw=1440
	if [ "$profile" = touch ]; then case $(readlink -f "$ev") in *counter*) jw=1024;; *) jw=390;; esac; fi
	okf=0; okd=0
	for f in "$ev"/*focus*"$jw"*.png; do
		b=$(basename "$f" .png); [ -f "$ev/$b.json" ] || continue
		case $b in *dark*) okd=1;; *) okf=1;; esac
	done
	[ $okf = 1 ] || sx "no focus capture at the judging width $jw (need after-focus-$jw.png plus after-focus-$jw.json from focus_capture.cjs)"
	if [ "$profile" = touch ] && [ $okd = 0 ] && [ $okf = 1 ]; then echo "info: touch surface should also have a dark focus capture (after-focus-$jw-dark.png + json)"; fi
	# 6. capture integrity from meta.json (bench_state.sh)
	if [ ! -f "$meta" ]; then sx "meta.json missing (run scripts/bench_state.sh right before the first after* screenshot)"
	else
		miss=$(jq -r '[("app_head","app_dirty","pending_patches","stale_doctypes","assets_stale") as $k | select(has($k) | not) | $k] | join(", ")' "$meta" 2>/dev/null)
		if [ -n "$miss" ]; then sx "meta.json lacks bench_state fields: $miss"
		else
			[ "$(jq '.app_dirty | length' "$meta")" -gt 0 ] && sx "meta.json: app tree was dirty at capture ($(jq -r '.app_dirty | length' "$meta") entries; capture from committed code)"
			[ "$(jq '.pending_patches | length' "$meta")" -gt 0 ] && sx "meta.json: bench had unmigrated patches at capture: $(jq -r '.pending_patches | join(", ") | .[0:120]' "$meta")"
			[ "$(jq '.stale_doctypes | length' "$meta")" -gt 0 ] && sx "meta.json: bench had stale doctypes at capture: $(jq -r '.stale_doctypes | join(", ") | .[0:120]' "$meta")"
			[ "$(jq -r '.assets_stale' "$meta")" = true ] && sx "meta.json: frontend assets were older than the last frontend commit at capture (run bench build)"
			ah=$(jq -r '.app_head' "$meta")
			git -C "$repo" merge-base --is-ancestor "$ah" HEAD 2>/dev/null || sx "meta.json app_head $ah is not in the history of $repo HEAD (capture came from code that is not in the branch)"
		fi
	fi
fi

if [ $fail -eq 0 ]; then
	echo "after_check OK ($n pairs$([ "$nobefore" = 1 ] && echo ", no-before"))"
	[ $warns -gt 0 ] && echo "after_check: $warns strict warning(s): this set would be REFUSED with --strict (strict becomes the default at the switch-over date)."
fi
exit $fail
