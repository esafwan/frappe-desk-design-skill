#!/usr/bin/env bash
# bench_state.sh <bench-dir> <site> <app> [<app-worktree>]  -> JSON on stdout (the capture meta), exit 0; exit 2 when it cannot measure.
# Capture scripts write it to <evidence-dir>/meta.json right before the first after* screenshot; after_check.sh --strict reads it.
#   { bench, site, app, app_path, app_head, app_dirty[], pending_patches[], stale_doctypes[], assets_built_at,
#     last_frontend_commit_at, assets_stale, captured_at }
# Read-only: it only runs `bench --site <site> execute frappe.db.sql` selects and git reads. On supertester run it through
# `rts` where the bench lives and copy the JSON back.
set -euo pipefail
bench_dir=${1:?bench dir}; site=${2:?site}; app=${3:?app}; wt=${4:-}
for t in jq git bench; do command -v "$t" >/dev/null || { echo "bench_state: $t not found" >&2; exit 2; }; done
bench_dir=$(readlink -f "$bench_dir")
app_path=$(readlink -f "$bench_dir/apps/$app") || { echo "bench_state: no apps/$app in $bench_dir" >&2; exit 2; }
repo=$app_path; [ -n "$wt" ] && repo=$(readlink -f "$wt")
head=$(git -C "$repo" rev-parse HEAD)
dirty=$(git -C "$repo" status --porcelain | jq -R -s -c 'split("\n") | map(select(length > 0))')

sql() { # sql <query> -> JSON rows on stdout
	local args out
	args=$(jq -cn --arg q "$1" '[$q]')
	out=$(cd "$bench_dir" && bench --site "$site" execute frappe.db.sql --args "$args" 2>/dev/null) || { echo "bench_state: query failed on $site" >&2; return 1; }
	printf '%s\n' "$out" | tail -n 1
}

# pending patches: patches.txt lines (comments, blanks and [section] headers removed) not present in `tabPatch Log`
pt="$repo/$app/patches.txt"; [ -f "$pt" ] || pt="$app_path/$app/patches.txt"
file_patches=$([ -f "$pt" ] && sed -e 's/^[[:space:]]*//' -e 's/[[:space:]]*$//' "$pt" | jq -R -s -c 'split("\n") | map(select(length > 0 and (startswith("#") | not) and (startswith("[") | not)))' || echo '[]')
done_patches=$(sql 'select patch from `tabPatch Log`') || exit 2
pending=$(jq -c -n --argjson f "$file_patches" --argjson d "$done_patches" '($d | map(.[0])) as $x | $f | map(select(. as $p | ($x | index($p)) | not))')

# stale doctypes: JSON `modified` newer than the DB row, or the DocType is missing from the DB
pkg="$repo/$app"; [ -d "$pkg" ] || pkg=$repo # the app package dir only: sibling apps in the same repo (customer_app) are not installed on this bench
dts=$(find "$pkg" \( -name node_modules -o -name .git \) -prune -o -path '*/doctype/*/*.json' -type f -print0 \
	| xargs -0 -r jq -c 'select(type == "object" and .doctype == "DocType") | {name, modified}' 2>/dev/null | jq -s -c '.')
if [ "$(jq 'length' <<<"$dts")" -gt 0 ]; then
	inlist=$(jq -r --arg q "'" 'map($q + (.name | gsub($q; $q + $q)) + $q) | join(",")' <<<"$dts")
	db_rows=$(sql "select name, modified from \`tabDocType\` where name in ($inlist)") || exit 2
	stale=$(jq -c -n --argjson j "$dts" --argjson d "$db_rows" '($d | map({key: .[0], value: .[1]}) | from_entries) as $m
		| [$j[] | select(($m[.name] // null) as $db | $db == null or ((.modified // "")[0:19] > $db[0:19]))] | map(.name) | sort')
else stale='[]'; fi

built=$(stat -c %Y "$bench_dir/sites/assets/assets.json" 2>/dev/null || echo 0)
fe=$(git -C "$repo" log -1 --format=%ct -- "$app/public" frontend customer_app/frontend 2>/dev/null || true); fe=${fe:-0}
jq -n --arg bench "$(basename "$bench_dir")" --arg site "$site" --arg app "$app" --arg app_path "$app_path" --arg head "$head" \
	--argjson dirty "$dirty" --argjson pending "$pending" --argjson stale "$stale" --argjson built "$built" --argjson fe "$fe" \
	--arg at "$(date -u +%Y-%m-%dT%H:%M:%SZ)" \
	'{bench: $bench, site: $site, app: $app, app_path: $app_path, app_head: $head, app_dirty: $dirty, pending_patches: $pending,
	  stale_doctypes: $stale, assets_built_at: $built, last_frontend_commit_at: $fe, assets_stale: ($built < $fe), captured_at: $at}'
