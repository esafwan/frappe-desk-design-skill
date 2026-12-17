#!/usr/bin/env bash
# after_check_selftest.sh - fixtures for after_check.sh (legacy rules, --strict refusals, clean desk and touch sets, lenient warnings).
# Usage: bash scripts/after_check_selftest.sh
set -u
here=$(cd "$(dirname "$0")" && pwd); ac="$here/after_check.sh"
t=$(mktemp -d); trap 'rm -rf "$t"' EXIT
pass=0; bad=0
g() { git -C "$t/repo" -c user.name=t -c user.email=t@t "$@"; }
mkdir "$t/repo"; g init -q; echo 1 >"$t/repo/a"; g add a; g commit -qm base; echo 2 >"$t/repo/b"; g add b; g commit -qm lane
first=$(g rev-parse HEAD); head=$first

n=0
png() { # png <path>: a distinct, decodable 1x1 PNG (a trailing byte varies per call)
	n=$((n+1)); base64 -d <<<"iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==" >"$1"; printf "\\x$(printf %02x $n)" >>"$1"
}
probe() { # probe <file> <dark_applied> <prefers_dark> [E0|nomatch|noexpect]
	jq -n --argjson d "$2" --argjson p "$3" --arg bad "${4:-}" '{hard_fails: [], route: {requested: "x", resolved: "x", match: true}, expect: {selectors: [".a"], found: {".a": 1}, missing: []}, expect_missing: false,
		theme: {data_theme: null, prefers_dark: $p, page_bg: "rgb(23, 23, 23)", page_bg_luminance: 0.008, dark_applied: $d}}
		| if $bad == "E0" then .hard_fails = ["HF-E0 page not rendered: expect missing: .a"] elif $bad == "nomatch" then .route.match = false elif $bad == "noexpect" then (.expect = null | .expect_missing = true) else . end' >"$1"
}
meta() { jq -n --arg h "$head" '{app_head: $h, app_dirty: [], pending_patches: [], stale_doctypes: [], assets_stale: false, captured_at: "now"}' >"$1"; }
focus() { echo '{"targets": [], "hard_fails": []}' >"$1"; }
mkdesk() { # a complete clean desk evidence set
	d=$1; mkdir -p "$d"
	for f in before-1440; do png "$d/$f.png"; touch -d 2000-01-01 "$d/$f.png"; done
	for f in after-1440 after-1024 after-390 after-1440-dark after-focus-1440; do png "$d/$f.png"; done
	for f in probe-after-1440 probe-after-1024 probe-after-390; do probe "$d/$f.json" false false; done
	probe "$d/after-1440-dark.json" true false; focus "$d/after-focus-1440.json"; meta "$d/meta.json"; echo ok >"$d/fingerprint-diff.txt"
}
mktouch() { # a complete clean touch set (counter screens, no befores)
	d=$1; mkdir -p "$d"
	for s in counter-home counter-bill; do
		for w in 1440 1024 390; do png "$d/$s-$w.png"; probe "$d/$s-$w.json" false false; done
		for w in 1024 390; do png "$d/$s-$w-dark.png"; probe "$d/$s-$w-dark.json" true true; done
	done
	png "$d/after-focus-1024.png"; focus "$d/after-focus-1024.json"; meta "$d/meta.json"
}
# run <name> <expected exit> <expected output regex> <dir> [flags...]
run() {
	local name=$1 want=$2 re=$3 dir=$4; shift 4
	local out rc; out=$(bash "$ac" "$dir" "$t/repo" "$first" "$@" 2>&1); rc=$?
	if [ "$rc" = "$want" ] && { [ -z "$re" ] || grep -Eq -- "$re" <<<"$out"; }; then pass=$((pass+1)); echo "ok   $name"
	else bad=$((bad+1)); echo "FAIL $name (exit $rc, wanted $want; pattern: $re)"; echo "$out" | sed 's/^/     | /'; fi
}
# touch sets live under a path containing "counter" (auto profile + judging width 1024); $t/e points at the set either way
fresh() { rm -rf "$t/e" "$t/counter/e"; mkdir -p "$t/counter"; if [ "$1" = mktouch ]; then mktouch "$t/counter/e"; ln -s "$t/counter/e" "$t/e"; else mkdesk "$t/e"; fi; }

# ---- clean sets pass under --strict ----
fresh mkdesk;  run "clean desk set (strict)" 0 "after_check OK" "$t/e" --strict
fresh mktouch; run "clean touch set (strict, --no-before)" 0 "after_check OK.*no-before" "$t/e" --strict --profile touch --no-before
# profile auto-detect: a path containing 'counter' is touch
mkdir -p "$t/counter" && mktouch "$t/counter/after"; run "auto profile from path" 0 "profile: touch \(auto" "$t/counter/after" --strict --no-before
# --no-before on a desk set is refused
fresh mkdesk; run "--no-before refused for desk profile" 1 "no-before is allowed only" "$t/e" --strict --no-before
echo '{"new_surface": true}' >"$t/e/meta.json.ns"; jq -s '.[0] * .[1]' "$t/e/meta.json" "$t/e/meta.json.ns" >"$t/e/m2" && mv "$t/e/m2" "$t/e/meta.json"; rm "$t/e/meta.json.ns"
run "--no-before allowed with new_surface:true" 0 "after_check OK" "$t/e" --strict --no-before

# ---- each strict refusal ----
fresh mktouch; rm "$t/e/counter-home-390-dark.png" "$t/e/counter-home-390-dark.json"; run "touch: missing 390 dark" 1 "missing cells \(touch profile\) for 'counter-home': counter-home-390-dark.png" "$t/e" --strict --no-before
fresh mkdesk;  rm "$t/e/after-1440-dark.png" "$t/e/after-1440-dark.json"; run "desk: missing 1440 dark" 1 "missing cells \(desk profile\) for 'after': after-1440-dark.png" "$t/e" --strict
fresh mkdesk;  rm "$t/e/after-390.png"; run "desk: missing 390 light" 1 "after-390.png" "$t/e" --strict
fresh mktouch; cp "$t/e/counter-home-1440.png" "$t/e/counter-offline-pending-1440.png"; run "two identical PNGs" 1 "byte-identical files: .*counter-home-1440.png" "$t/e" --strict --no-before
fresh mktouch; probe "$t/e/counter-bill-390-dark.json" false true; run "dark JSON dark_applied false" 1 "counter-bill-390-dark.png: probe says the page is not dark" "$t/e" --strict --no-before
fresh mktouch; probe "$t/e/counter-bill-390-dark.json" true false; run "touch dark without prefers_dark" 1 "prefers_dark" "$t/e" --strict --no-before
fresh mktouch; rm "$t/e/counter-bill-1024-dark.json"; run "dark shot without any probe JSON" 1 "counter-bill-1024-dark.png has no probe JSON" "$t/e" --strict --no-before
fresh mktouch; jq -n '[{id:"counter-bill-1024-dark", hard_fails: [], theme: {dark_applied: true, prefers_dark: true}}]' >"$t/e/probe.json"; rm "$t/e/counter-bill-1024-dark.json"; run "dark entry found by id in combined probe.json" 0 "after_check OK" "$t/e" --strict --no-before
fresh mktouch; probe "$t/e/counter-home-1440.json" false false E0; run "probe HF-E0" 1 "counter-home-1440.json: HF-E0" "$t/e" --strict --no-before
fresh mktouch; probe "$t/e/counter-home-1440.json" false false nomatch; run "probe route.match false" 1 "route mismatch" "$t/e" --strict --no-before
fresh mktouch; probe "$t/e/counter-home-1440.json" false false noexpect; run "probe expect_missing" 1 "expect_missing" "$t/e" --strict --no-before
fresh mktouch; jq '.hard_fails = ["HF-S1 horizontal page scroll", "HF-A1 text contrast below AA (3 pairs, worst 2.85:1)"]' "$t/e/counter-home-1440.json" >"$t/e/x" && mv "$t/e/x" "$t/e/counter-home-1440.json"; run "other HF codes are counted, not refused" 0 "info: other hard-fail codes.*HF-A1 x1.*HF-S1 x1" "$t/e" --strict --no-before
fresh mktouch; rm "$t/e/after-focus-1024.json"; run "focus JSON missing" 1 "no focus capture at the judging width 1024" "$t/e" --strict --no-before
fresh mkdesk;  rm "$t/e/after-focus-1440.png"; run "desk focus PNG missing" 1 "judging width 1440" "$t/e" --strict
fresh mktouch; rm "$t/e/meta.json"; run "meta.json missing" 1 "meta.json missing" "$t/e" --strict --no-before
fresh mktouch; jq '.pending_patches = ["x"]' "$t/e/meta.json" >"$t/e/x" && mv "$t/e/x" "$t/e/meta.json"; run "meta pending_patches" 1 "unmigrated patches at capture: x" "$t/e" --strict --no-before
fresh mktouch; jq '.stale_doctypes = ["Loyalty Rule"]' "$t/e/meta.json" >"$t/e/x" && mv "$t/e/x" "$t/e/meta.json"; run "meta stale_doctypes" 1 "stale doctypes at capture: Loyalty Rule" "$t/e" --strict --no-before
fresh mktouch; jq '.assets_stale = true' "$t/e/meta.json" >"$t/e/x" && mv "$t/e/x" "$t/e/meta.json"; run "meta assets_stale" 1 "assets were older" "$t/e" --strict --no-before
fresh mktouch; jq '.app_dirty = [" M a.py"]' "$t/e/meta.json" >"$t/e/x" && mv "$t/e/x" "$t/e/meta.json"; run "meta app_dirty" 1 "app tree was dirty" "$t/e" --strict --no-before
fresh mktouch; jq '.app_head = "0000000000000000000000000000000000000000"' "$t/e/meta.json" >"$t/e/x" && mv "$t/e/x" "$t/e/meta.json"; run "meta app_head not in history" 1 "not in the history" "$t/e" --strict --no-before
fresh mktouch; echo '{"head": "abc", "dirty": []}' >"$t/e/meta.json"; run "old-schema meta.json" 1 "lacks bench_state fields" "$t/e" --strict --no-before

# ---- legacy rules still hold (with and without --strict) ----
fresh mkdesk; cp "$t/e/after-1440.png" "$t/e/before-1440.png"; touch -d 2000-01-01 "$t/e/before-1440.png"; run "identical before/after" 1 "identical before/after" "$t/e"
fresh mkdesk; touch -d "+1 hour" "$t/e/before-1440.png"; run "stale before" 1 "newer than the lane's first commit" "$t/e"
fresh mkdesk; rm "$t/e/fingerprint-diff.txt"; run "fingerprint-diff.txt missing (desk)" 1 "fingerprint-diff.txt missing" "$t/e"
fresh mkdesk; png "$t/e/after-1440-scrolled.png"; cp "$t/e/after-1440.png" "$t/e/after-1440-scrolled.png"; run "scrolled twin identical" 1 "scrolled shot identical" "$t/e"
fresh mkdesk; echo x >"$t/repo/dirty"; run "dirty app tree" 1 "dirty tree" "$t/e"; rm "$t/repo/dirty"

# ---- lenient (--lenient): same bad sets pass with warnings, exit 0 ----
fresh mktouch; rm "$t/e/meta.json" "$t/e/counter-home-390-dark.png"; cp "$t/e/counter-home-1440.png" "$t/e/counter-dup-1440.png"
run "lenient: strict-only problems warn, exit 0" 0 "WARN\(lenient\): meta.json missing" "$t/e" --lenient --profile touch --no-before
run "lenient: summary names the switch-over" 0 "would be REFUSED with --strict" "$t/e" --lenient --profile touch --no-before
fresh mkdesk; run "lenient: a complete set has no warnings" 0 "^after_check OK \(1 pairs\)$" "$t/e" --lenient
fresh mkdesk; bash "$ac" "$t/e" "$t/repo" "$first" >/dev/null 2>&1 && { pass=$((pass+1)); echo "ok   default (non-strict) passes a clean set"; } || { bad=$((bad+1)); echo "FAIL default strict clean"; }
fresh mktouch; rm "$t/e/meta.json"; bash "$ac" "$t/e" "$t/repo" "$first" --no-before >/dev/null 2>&1 && { pass=$((pass+1)); echo "ok   default (non-strict) only warns on a bad set"; } || { bad=$((bad+1)); echo "FAIL default should only warn"; }
AFTER_CHECK_STRICT=1 bash "$ac" "$t/e" "$t/repo" "$first" --no-before >/dev/null 2>&1 && { bad=$((bad+1)); echo "FAIL env strict should refuse"; } || { pass=$((pass+1)); echo "ok   AFTER_CHECK_STRICT=1 refuses a bad set"; }
run "bad flag" 2 "unknown flag" "$t/e" --nope

echo "after_check selftest: $pass passed, $bad failed"
[ $bad -eq 0 ]
