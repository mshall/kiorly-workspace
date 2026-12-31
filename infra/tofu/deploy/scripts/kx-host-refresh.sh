#!/usr/bin/env bash
# kx-host-refresh.sh - governed TEST-only refresh of the host scripts and env allowlist templates installed in /usr/local/lib/kx.
# Why this exists (Q-533 / Q-794): cloud-init installs deploy/host/* and deploy/env/*.template into /usr/local/lib/kx only when the host is
# created (user_data has ignore_changes), so an existing kx-test host keeps stale bootstrap scripts (for example a kx-render-env.sh from
# 3 Dec that does not derive provider.env / marketplace.env). See infra/tofu/docs/HOST_SCRIPT_REFRESH_TEST_2026-12-31.md for the governed
# procedure (backup, staged pinned files, read-only plan, apply, rollback, dry-run names comparison, release-path sync proposal).
#
# SAFETY: TEST only (KX_ENV=test in /etc/kx/host.env, else exit 2); read-only unless --apply/--rollback is passed; the file set comes from a
# staged directory that must match a pinned sha256 manifest (any drift = exit 2, nothing touched); writes are atomic per file and verified by
# sha256; a failed install restores the backup automatically; env files are compared by variable NAMES only. Output carries file names, file
# sha256 digests and names/counts only - never a file content or a secret value.
#
# Modes (one per run):
#   --verify-source --source-dir D --manifest M   check the staged file set against the pinned manifest; no host change
#   --plan          --source-dir D --manifest M   read-only diff of live files, unit copies and env file names; exit 1 if changes are needed
#   --apply         --source-dir D --manifest M   backup, idempotent install, verify, daemon-reload only when units changed
#   --rollback STAMP                             restore lib dir, env dir and unit copies from a backup made by --apply
#   --verify-render --tmp-dir T                  run the (refreshed) renderer into a root-only temp dir and compare env NAMES only
# Exit: 0 ok / in sync; 1 --plan shows pending changes or --verify-render renderer failed; 2 usage, invalid manifest/source or wrong env;
#       3 install/verify/rollback failed (backup restored where possible).
#
# Test-only path overrides (never set on the host): KX_REFRESH_HOST_ENV, KX_REFRESH_LIB_DIR, KX_REFRESH_ENV_DIR, KX_REFRESH_UNITS_DIR,
# KX_REFRESH_BACKUP_ROOT, KX_REFRESH_RELEASE_LINK, KX_REFRESH_RENDERER, KX_REFRESH_SYSTEMCTL (set to "none" to skip daemon-reload),
# KX_REFRESH_LOCK (default /var/lock/kx-deploy.lock; set to "none" to skip the flock guard in tests).
set -u

MODE=""; SOURCE_DIR=""; MANIFEST=""; STAMP=""; TMP_DIR=""
while [ $# -gt 0 ]; do
  case "$1" in
    --verify-source|--plan|--apply|--verify-render) MODE="${1#--}"; shift ;;
    --rollback) MODE="rollback"; STAMP="${2:-}"; [ -n "$STAMP" ] || { echo "usage: --rollback needs a backup stamp" >&2; exit 2; }; shift 2 ;;
    --source-dir) SOURCE_DIR="${2:-}"; shift 2 ;;
    --manifest) MANIFEST="${2:-}"; shift 2 ;;
    --tmp-dir) TMP_DIR="${2:-}"; shift 2 ;;
    -h|--help) sed -n '2,32p' "$0"; exit 0 ;;
    *) echo "unknown argument: $1" >&2; exit 2 ;;
  esac
done

die2() { echo "kx-host-refresh: $*" >&2; exit 2; }
die3() { echo "kx-host-refresh: ERROR $*" >&2; exit 3; }

HOST_ENV="${KX_REFRESH_HOST_ENV:-/etc/kx/host.env}"
LIB_DIR="${KX_REFRESH_LIB_DIR:-/usr/local/lib/kx}"
ENV_DIR="${KX_REFRESH_ENV_DIR:-/opt/kx/env}"
UNITS_DIR="${KX_REFRESH_UNITS_DIR:-/etc/systemd/system}"
BACKUP_ROOT="${KX_REFRESH_BACKUP_ROOT:-/var/backups/kx-host-refresh}"
RELEASE_LINK="${KX_REFRESH_RELEASE_LINK:-/opt/kx/releases/current}"
RENDERER="${KX_REFRESH_RENDERER:-/usr/local/lib/kx/kx-render-env.sh}"
SYSTEMCTL="${KX_REFRESH_SYSTEMCTL:-systemctl}"
LOCK_FILE="${KX_REFRESH_LOCK:-/var/lock/kx-deploy.lock}"
CLEANUP_TMP_DIR=""

[ -n "$MODE" ] || die2 "no mode given (try --help)"
[ -r "$HOST_ENV" ] || die2 "host env file is missing or unreadable: $HOST_ENV"
# shellcheck disable=SC1090
. "$HOST_ENV"
[ "${KX_ENV:-}" = "test" ] || die2 "refusing: KX_ENV='${KX_ENV:-}' - this refresh is TEST only"

sha256_of() {
  if command -v sha256sum >/dev/null 2>&1; then sha256sum "$1" | awk '{print $1}'
  elif command -v shasum >/dev/null 2>&1; then shasum -a 256 "$1" | awk '{print $1}'
  else openssl dgst -sha256 "$1" | awk '{print $NF}'; fi
}
mode_of() {
  if stat -c %a "$1" >/dev/null 2>&1; then stat -c %a "$1"; else stat -f %Lp "$1"; fi
}
norm_mode() { printf '%s' "$1" | sed 's/^0*//'; }
short() { printf '%.12s' "$1"; }

# Variable NAMES only. Strict ^[A-Z][A-Z0-9_]*= so a continuation line of a multi-line value (for example "SyntheticFragment=...")
# is never treated as a name and never printed. Used for plan counts and the --verify-render names comparison.
env_names_of() { sed -n 's/^\([A-Z][A-Z0-9_]*\)=.*/\1/p' "$1" | sort -u; }
count_words() { printf '%s' "$1" | wc -w | tr -d ' '; }
sha256_stdin() {
  if command -v sha256sum >/dev/null 2>&1; then sha256sum | awk '{print $1}'
  elif command -v shasum >/dev/null 2>&1; then shasum -a 256 | awk '{print $1}'
  else openssl dgst -sha256 | awk '{print $NF}'; fi
}
env_tree_fingerprint() { # sha256 over sorted (relative path, file sha256) pairs; names/hashes only, no values
  [ -d "$ENV_DIR" ] || { echo "absent"; return 0; }
  ( cd "$ENV_DIR" 2>/dev/null && find . -type f -print | LC_ALL=C sort | while IFS= read -r _f; do printf '%s ' "$_f"; sha256_of "$_f"; done ) | sha256_stdin
}

# Serialize with kx-deploy: take /var/lock/kx-deploy.lock via flock(1) for the whole --apply / --rollback run.
acquire_lock() {
  if [ "$LOCK_FILE" = "none" ]; then echo "lock: skipped (KX_REFRESH_LOCK=none)"; return 0; fi
  command -v flock >/dev/null 2>&1 || die3 "flock(1) is required to take the deploy lock $LOCK_FILE"
  exec 9>"$LOCK_FILE" || die3 "cannot open lock file $LOCK_FILE"
  flock -n 9 || die3 "deploy lock $LOCK_FILE is held (another kx-deploy or refresh is running); nothing was changed"
  echo "lock: acquired $LOCK_FILE"
}
# Daemon-reload runs when systemd is real: either KX_REFRESH_SYSTEMCTL is an explicit absolute path (tests) or the default
# systemctl is on PATH and UNITS_DIR is the real /etc/systemd/system.
systemctl_available() {
  [ "$SYSTEMCTL" != "none" ] || return 1
  case "$SYSTEMCTL" in
    /*) return 0 ;;
    *) [ "$UNITS_DIR" = "/etc/systemd/system" ] && command -v "$SYSTEMCTL" >/dev/null 2>&1 ;;
  esac
}

# ---------------------------------------------------------------- manifest + staged source
MF_NAMES=""; MF_COUNT=0
load_manifest() {
  command -v jq >/dev/null 2>&1 || die2 "jq is required to read the manifest"
  [ -n "$MANIFEST" ] && [ -r "$MANIFEST" ] || die2 "manifest missing or unreadable: ${MANIFEST:-<none>}"
  jq -e '.schemaVersion == 1 and (.files | type == "array") and ((.files | length) > 0)
         and ([.files[].name] | unique | length) == (.files | length)
         and all(.files[]; (.name | type == "string") and (.sha256 | test("^[0-9a-f]{64}$")) and (.mode | test("^0[0-7]{3}$")))' "$MANIFEST" >/dev/null 2>&1 \
    || die2 "manifest is not valid (schemaVersion 1, unique names, 64-hex sha256, 0xxx mode): $MANIFEST"
  MF_NAMES="$(jq -r '.files[].name' "$MANIFEST")"
  MF_COUNT="$(printf '%s\n' "$MF_NAMES" | wc -l | tr -d ' ')"
}
manifest_field() { jq -r --arg n "$1" --arg f "$2" '.files[] | select(.name == $n) | .[$f]' "$MANIFEST"; }

verify_source() {
  [ -n "$SOURCE_DIR" ] && [ -d "$SOURCE_DIR" ] || die2 "source dir missing: ${SOURCE_DIR:-<none>}"
  load_manifest
  local n p want got missing=0 bad=0
  for n in $MF_NAMES; do
    p="$SOURCE_DIR/$n"
    if [ ! -f "$p" ]; then echo "SOURCE_MISSING $n"; missing=$((missing + 1)); continue; fi
    want="$(manifest_field "$n" sha256)"; got="$(sha256_of "$p")"
    if [ "$want" = "$got" ]; then echo "SOURCE_SAME $n $(short "$got")"; else echo "SOURCE_DIFF $n want=$(short "$want") got=$(short "$got")"; bad=$((bad + 1)); fi
  done
  # Unknown files in the staged directory are reported and ignored (never installed).
  local f b
  for f in "$SOURCE_DIR"/*; do
    [ -f "$f" ] || continue
    b="${f##*/}"
    printf '%s\n' "$MF_NAMES" | grep -Fxq "$b" || echo "SOURCE_IGNORED $b"
  done
  echo "source: expected=$MF_COUNT missing=$missing mismatch=$bad pinned=$(jq -r '.pinnedCommit // "unspecified"' "$MANIFEST")"
  [ "$missing" = 0 ] && [ "$bad" = 0 ] || return 1
  return 0
}

# ---------------------------------------------------------------- planning
P_CHANGES=0; P_SAME=0
CHANGED_NAMES=""; INSTALL_NAMES=""; UNIT_CHANGED=0
state_of_live() { # name -> sets ST_STATE ST_LIVE_SHA ST_LIVE_MODE
  local n="$1" want="$2" want_mode p
  p="$LIB_DIR/$n"
  ST_STATE=""; ST_LIVE_SHA=""; ST_LIVE_MODE=""
  if [ ! -f "$p" ]; then ST_STATE="MISSING"; return; fi
  ST_LIVE_SHA="$(sha256_of "$p")"; ST_LIVE_MODE="$(mode_of "$p")"
  if [ "$ST_LIVE_SHA" != "$want" ]; then ST_STATE="DIFF"; return; fi
  want_mode="$(norm_mode "$3")"
  if [ "$(norm_mode "$ST_LIVE_MODE")" != "$want_mode" ]; then ST_STATE="MODE"; return; fi
  ST_STATE="SAME"
}

plan() { # prints a names-only diff; returns 1 when changes are pending
  verify_source >/dev/null || { die2 "staged source does not match the pinned manifest (run --verify-source)"; }
  local n want want_mode
  P_CHANGES=0; P_SAME=0; CHANGED_NAMES=""; INSTALL_NAMES=""; UNIT_CHANGED=0
  for n in $MF_NAMES; do
    want="$(manifest_field "$n" sha256)"; want_mode="$(manifest_field "$n" mode)"
    state_of_live "$n" "$want" "$want_mode"
    case "$ST_STATE" in
      SAME) P_SAME=$((P_SAME + 1)); echo "SAME $n $(short "$want")" ;;
      DIFF) P_CHANGES=$((P_CHANGES + 1)); CHANGED_NAMES="$CHANGED_NAMES $n"; echo "DIFF $n live=$(short "$ST_LIVE_SHA") pinned=$(short "$want")" ;;
      MODE) P_CHANGES=$((P_CHANGES + 1)); CHANGED_NAMES="$CHANGED_NAMES $n"; echo "MODE $n live_mode=$ST_LIVE_MODE pinned_mode=$want_mode" ;;
      MISSING) P_CHANGES=$((P_CHANGES + 1)); INSTALL_NAMES="$INSTALL_NAMES $n"; echo "MISSING $n pinned=$(short "$want")" ;;
    esac
    # systemd unit copies: only .service/.timer files are copied to /etc/systemd/system by cloud-init
    case "$n" in
      *.service|*.timer)
        if [ -f "$UNITS_DIR/$n" ]; then
          if [ "$(sha256_of "$UNITS_DIR/$n")" = "$want" ]; then echo "UNIT_SAME $n"; else echo "UNIT_DIFF $n"; UNIT_CHANGED=1; fi
        else echo "UNIT_MISSING $n"; UNIT_CHANGED=1; fi
        ;;
    esac
  done
  # Live files not in the pinned set are reported and NEVER removed (they may be deliberate manual operations).
  local f b
  if [ -d "$LIB_DIR" ]; then
    for f in "$LIB_DIR"/*; do
      [ -f "$f" ] || continue
      b="${f##*/}"
      printf '%s\n' "$MF_NAMES" | grep -Fxq "$b" || echo "LIVE_EXTRA $b (not managed by this manifest; left untouched)"
    done
  fi
  # Env files: NAMES ONLY, never values.
  local cnt
  if [ -d "$ENV_DIR" ]; then
    for f in "$ENV_DIR"/*.env; do
      [ -f "$f" ] || continue
      cnt="$(env_names_of "$f" | wc -l | tr -d ' ')"
      echo "ENVFILE ${f##*/} names=$cnt (names only; values never printed)"
    done
  else echo "ENV_DIR_ABSENT $ENV_DIR"; fi
  # /etc/kx/host.env is written only by cloud-init as well (user_data has ignore_changes); this refresh does NOT update it.
  # Report its facts (no secrets: env, db mode, counts of the product/database lists) so a stale bootstrap file is visible.
  echo "HOST_ENV_FILE $HOST_ENV (cloud-init only; NOT refreshed by this script)"
  echo "HOST_ENV_FACTS KX_ENV=${KX_ENV:-} KX_DB_MODE=${KX_DB_MODE:-unset} KX_PRODUCTS=$(count_words "${KX_PRODUCTS:-}") KX_DATABASES=$(count_words "${KX_DATABASES:-}")"
  if [ -e "$RELEASE_LINK" ]; then
    echo "RELEASE_LINK $(readlink -f "$RELEASE_LINK" 2>/dev/null || echo present)"
    [ -f "$RELEASE_LINK/RELEASE_ID" ] && echo "RELEASE_ID $(cat "$RELEASE_LINK/RELEASE_ID")"
  else echo "RELEASE_LINK absent"; fi
  echo "plan: changes=$P_CHANGES (file=$P_CHANGES unit=$UNIT_CHANGED) same=$P_SAME expected=$MF_COUNT"
  [ "$P_CHANGES" = 0 ] && [ "$UNIT_CHANGED" = 0 ] && return 0
  return 1
}

# ---------------------------------------------------------------- backup / restore
restore_lib_from() { # backup dir; exact restore of every file recorded in its lib/ (cp -p keeps modes)
  local bdir="$1" f b
  [ -d "$bdir/lib" ] || return 0
  for f in "$bdir/lib"/*; do
    [ -f "$f" ] || continue
    b="${f##*/}"
    cp -p "$f" "$LIB_DIR/.$b.restore.$$" && mv "$LIB_DIR/.$b.restore.$$" "$LIB_DIR/$b" || return 1
  done
  return 0
}
restore_units_from() {
  local bdir="$1" f b
  [ -d "$bdir/units" ] || return 0
  for f in "$bdir/units"/*; do
    [ -f "$f" ] || continue
    b="${f##*/}"
    cp -p "$f" "$UNITS_DIR/.$b.restore.$$" && mv "$UNITS_DIR/.$b.restore.$$" "$UNITS_DIR/$b" || return 1
  done
  return 0
}
remove_added_since_backup() { # remove manifest-managed lib files / unit copies that were absent before the apply (MISSING)
  local bdir="$1" n
  if [ -z "$MANIFEST" ] || [ ! -r "$MANIFEST" ]; then echo "restore_note: no manifest given; files added by the refresh (if any) were not removed" >&2; return 0; fi
  load_manifest >/dev/null 2>&1 || return 0
  for n in $MF_NAMES; do
    if [ ! -f "$bdir/lib/$n" ] && [ -f "$LIB_DIR/$n" ]; then rm -f "$LIB_DIR/$n" && echo "RESTORE_REMOVED $n (absent before the refresh)"; fi
    case "$n" in *.service|*.timer) if [ ! -f "$bdir/units/$n" ] && [ -f "$UNITS_DIR/$n" ]; then rm -f "$UNITS_DIR/$n" && echo "RESTORE_REMOVED_UNIT $n"; fi ;; esac
  done
  return 0
}
restore_all_after_failure() { # best-effort EXACT restore after a failed apply: lib, units and newly added files; env is never written by --apply
  local bdir="$1"
  restore_lib_from "$bdir"; restore_units_from "$bdir"; remove_added_since_backup "$bdir"
}
restore_env_exact() { # backup dir, keep-aside path; replace the live env dir with a full copy of the backup (subdirs + dotfiles), names only in output
  local bdir="$1" saved="${2:-}" tmp="$ENV_DIR.restore.$$"
  [ -d "$bdir/env" ] || return 0
  rm -rf "$tmp"
  cp -a "$bdir/env" "$tmp" && chmod -R go-rwx "$tmp" || { rm -rf "$tmp"; return 1; }
  if [ -e "$ENV_DIR" ] || [ -L "$ENV_DIR" ]; then
    if [ -z "$saved" ] || [ -e "$saved" ]; then rm -rf "$tmp"; return 1; fi
    mv "$ENV_DIR" "$saved" || { rm -rf "$tmp"; return 1; }
  fi
  if ! mv "$tmp" "$ENV_DIR"; then
    [ -n "$saved" ] && [ -e "$saved" ] && [ ! -e "$ENV_DIR" ] && mv "$saved" "$ENV_DIR"
    rm -rf "$tmp"; return 1
  fi
  return 0
}

do_apply() {
  acquire_lock
  verify_source >/dev/null || die2 "staged source does not match the pinned manifest (run --verify-source)"
  if plan; then echo "already in sync: nothing to do"; return 0; fi
  local n_updated n_installed
  n_updated="$(printf '%s' "$CHANGED_NAMES" | wc -w | tr -d ' ')"; n_installed="$(printf '%s' "$INSTALL_NAMES" | wc -w | tr -d ' ')"
  mkdir -p "$BACKUP_ROOT" && chmod 700 "$BACKUP_ROOT" || die3 "cannot create backup root $BACKUP_ROOT"
  local stamp bdir
  stamp="$(date -u +%Y%m%dT%H%M%SZ)"
  bdir="$BACKUP_ROOT/$stamp"
  [ -e "$bdir" ] && die3 "backup dir already exists: $bdir"
  mkdir -p "$bdir/lib" "$bdir/units" && chmod 700 "$bdir" "$bdir/lib" "$bdir/units" || die3 "cannot create backup dir $bdir"
  # Backup every live file (managed or extra) so rollback returns the host to its exact previous state.
  local f b
  if [ -d "$LIB_DIR" ]; then for f in "$LIB_DIR"/*; do [ -f "$f" ] || continue; b="${f##*/}"; cp -p "$f" "$bdir/lib/$b" || die3 "backup of $b failed"; done; fi
  if [ -d "$UNITS_DIR" ]; then for f in "$UNITS_DIR"/kx*.service "$UNITS_DIR"/kx*.timer; do [ -f "$f" ] || continue; b="${f##*/}"; cp -p "$f" "$bdir/units/$b" || die3 "backup of unit $b failed"; done; fi
  if [ -d "$ENV_DIR" ]; then cp -a "$ENV_DIR" "$bdir/env" && chmod -R go-rwx "$bdir/env" || die3 "backup of env files failed"; fi
  { echo "stamp=$stamp"; echo "host_env=$HOST_ENV"; echo "env=${KX_ENV:-}"; echo "provider=${KX_PROVIDER:-}"; echo "region=${KX_REGION:-}";
    [ -e "$RELEASE_LINK" ] && echo "release_link=$(readlink -f "$RELEASE_LINK" 2>/dev/null || echo present)";
    [ -f "$RELEASE_LINK/RELEASE_ID" ] && echo "release_id=$(cat "$RELEASE_LINK/RELEASE_ID")";
    echo "manifest_sha256=$(sha256_of "$MANIFEST")"; echo "pinned_commit=$(jq -r '.pinnedCommit // "unspecified"' "$MANIFEST")"; } > "$bdir/release.txt" || die3 "cannot write backup release record"
  echo "backup: $bdir (lib, units, env, release.txt) - root-only"

  # Install changed/missing files first (host scripts, units, templates), atomically and verified.
  local n want want_mode src tmp unit_changed_now=0
  for n in $CHANGED_NAMES $INSTALL_NAMES; do
    want="$(manifest_field "$n" sha256)"; want_mode="$(manifest_field "$n" mode)"; src="$SOURCE_DIR/$n"; tmp="$LIB_DIR/.$n.refresh.$$"
    if ! cp "$src" "$tmp" || ! chmod "$want_mode" "$tmp" || ! mv "$tmp" "$LIB_DIR/$n"; then rm -f "$tmp"; echo "ERROR install of $n failed; restoring backup" >&2; restore_all_after_failure "$bdir"; die3 "install of $n failed (backup restored)"; fi
    if [ "$(sha256_of "$LIB_DIR/$n")" != "$want" ]; then echo "ERROR $n sha256 mismatch after install; restoring backup" >&2; restore_all_after_failure "$bdir"; die3 "verify of $n failed (backup restored)"; fi
    case "$n" in
      *.service|*.timer)
        if cp "$LIB_DIR/$n" "$UNITS_DIR/.$n.refresh.$$" && chmod 0644 "$UNITS_DIR/.$n.refresh.$$" && mv "$UNITS_DIR/.$n.refresh.$$" "$UNITS_DIR/$n"; then unit_changed_now=1; else rm -f "$UNITS_DIR/.$n.refresh.$$"; restore_all_after_failure "$bdir"; die3 "unit install of $n failed (backup restored)"; fi ;;
    esac
    echo "INSTALLED $n mode=$want_mode sha256=$(short "$want")"
  done
  # Also refresh unit copies whose lib file was already identical but whose /etc copy was stale or missing.
  for n in $MF_NAMES; do
    case "$n" in
      *.service|*.timer)
        want="$(manifest_field "$n" sha256)"
        if [ ! -f "$UNITS_DIR/$n" ] || [ "$(sha256_of "$UNITS_DIR/$n")" != "$want" ]; then
          if cp "$LIB_DIR/$n" "$UNITS_DIR/.$n.refresh.$$" && chmod 0644 "$UNITS_DIR/.$n.refresh.$$" && mv "$UNITS_DIR/.$n.refresh.$$" "$UNITS_DIR/$n"; then unit_changed_now=1; else rm -f "$UNITS_DIR/.$n.refresh.$$"; restore_all_after_failure "$bdir"; die3 "unit copy of $n failed (backup restored)"; fi
          echo "UNIT_INSTALLED $n"
        fi ;;
    esac
  done
  if [ "$unit_changed_now" = 1 ] && systemctl_available; then
    if "$SYSTEMCTL" daemon-reload; then echo "unit_daemon_reload=ok"; else restore_all_after_failure "$bdir"; die3 "systemctl daemon-reload failed (backup restored)"; fi
  elif [ "$unit_changed_now" = 1 ]; then echo "unit_daemon_reload=skipped (override dir or KX_REFRESH_SYSTEMCTL=none)"; fi
  # Final verification: the host must now match the manifest exactly, unit copies included.
  if plan >/dev/null; then :; else echo "ERROR post-install verification failed; restoring backup" >&2; restore_all_after_failure "$bdir"; die3 "post-install verification failed (backup restored)"; fi
  echo "applied: updated=$n_updated installed=$n_installed units_changed=$unit_changed_now backup=$bdir"
  echo "note: running containers and env files were NOT changed; the next kx-deploy run uses the refreshed scripts. No service was restarted."
  return 0
}

do_rollback() {
  local bdir="$BACKUP_ROOT/$STAMP"
  [ -d "$bdir/lib" ] || die2 "backup not found: $bdir"
  [ "${KX_ENV:-}" = "test" ] || die2 "refusing: not the test environment"
  acquire_lock
  # env files hold secret values: the current env dir is kept root-only aside only at swap time and the backup copy replaces it
  # exactly (subdirectories and dotfiles included); output prints names/counts only.
  local saved_env=""
  if [ -d "$bdir/env" ] && { [ -e "$ENV_DIR" ] || [ -L "$ENV_DIR" ]; }; then
    saved_env="$BACKUP_ROOT/pre-rollback-$STAMP-env"
    [ -e "$saved_env" ] && die2 "saved env dir already exists: $saved_env"
  fi
  restore_lib_from "$bdir" || die3 "rollback of lib dir failed (env not touched)"
  restore_units_from "$bdir" || die3 "rollback of unit copies failed (env not touched)"
  # Remove files this refresh installed that did not exist in the pre-refresh backup (manifest-managed names only; extras untouched).
  local _n
  if [ -n "$MANIFEST" ] && [ -r "$MANIFEST" ]; then load_manifest >/dev/null 2>&1 || true; for _n in $MF_NAMES; do
    if [ ! -f "$bdir/lib/$_n" ] && [ -f "$LIB_DIR/$_n" ]; then rm -f "$LIB_DIR/$_n" && echo "ROLLBACK_REMOVED $_n (absent before the refresh)"; fi
    case "$_n" in *.service|*.timer) if [ ! -f "$bdir/units/$_n" ] && [ -f "$UNITS_DIR/$_n" ]; then rm -f "$UNITS_DIR/$_n" && echo "ROLLBACK_REMOVED_UNIT $_n"; fi ;; esac
  done; else echo "rollback_note: no --manifest given; files added by the refresh (if any) are not removed"; fi
  restore_env_exact "$bdir" "$saved_env" || die3 "rollback of env dir failed (lib/units restored; env left as it was)"
  if systemctl_available; then "$SYSTEMCTL" daemon-reload || die3 "daemon-reload failed after rollback"; echo "unit_daemon_reload=ok"; fi
  # Verify lib files restored to the backup's sha256 values, and the env tree matches the backup exactly (names only).
  local f b bad=0
  for f in "$bdir/lib"/*; do
    [ -f "$f" ] || continue
    b="${f##*/}"
    if [ "$(sha256_of "$LIB_DIR/$b")" != "$(sha256_of "$f")" ]; then echo "ROLLBACK_MISMATCH $b"; bad=1; fi
  done
  if [ -d "$bdir/env" ]; then
    if diff -rq "$bdir/env" "$ENV_DIR" >/dev/null 2>&1; then :; else echo "ROLLBACK_MISMATCH env (env tree differs from the backup; names only)"; bad=1; fi
  fi
  local env_n
  env_n=$([ -d "$bdir/env" ] && ls -A "$bdir/env" | wc -l | tr -d ' ' || echo 0)
  echo "rollback: stamp=$STAMP lib_restored=$(ls "$bdir/lib" | wc -l | tr -d ' ') env_restored=$env_n units_restored=$( [ -d "$bdir/units" ] && ls -A "$bdir/units" | wc -l | tr -d ' ' || echo 0 ) mismatches=$bad"
  [ -n "$saved_env" ] && [ -e "$saved_env" ] && echo "note: the env dir from before this rollback was kept root-only at $saved_env (names only here)"
  [ "$bad" = 0 ] || return 3
  return 0
}

do_verify_render() {
  [ -n "$TMP_DIR" ] || die2 "--verify-render needs --tmp-dir"
  case "$TMP_DIR" in *..*) die2 "--tmp-dir must not contain '..': refusing to clear $TMP_DIR" ;; esac
  case "$TMP_DIR" in
    /root/kx-env-dryrun-*|"${TMPDIR:-/tmp}"/kx-env-dryrun-*) : ;;
    *) die2 "--tmp-dir must be under /root or \$TMPDIR and start with kx-env-dryrun-: refusing to clear $TMP_DIR" ;;
  esac
  [ -L "$TMP_DIR" ] && die2 "--tmp-dir must not be a symlink: refusing to clear $TMP_DIR"
  [ -f "$RENDERER" ] || die2 "renderer not found: $RENDERER"
  # SAFETY: a dry run must never touch the live env dir. The pre-refresh host renderers hard-code OUT=/opt/kx/env and ignore
  # KX_ENV_OUT (they would overwrite the live env files from the secret bags with no backup and no deploy lock). Refuse any
  # renderer that does not reference KX_ENV_OUT before it is executed; the pinned renderer (installed by --apply) honours it.
  if ! grep -q 'KX_ENV_OUT' "$RENDERER"; then
    die2 "renderer $RENDERER does not honour KX_ENV_OUT (it would write to a fixed env dir); refusing --verify-render - run it only after --apply installed the pinned renderer"
  fi
  # Always clean the root-only temp dir on exit, including SIGINT/SIGTERM and renderer failure.
  CLEANUP_TMP_DIR="$TMP_DIR"
  trap 'if [ -n "${CLEANUP_TMP_DIR:-}" ]; then rm -rf "$CLEANUP_TMP_DIR"; fi' EXIT
  trap 'exit 130' INT TERM
  rm -rf "$TMP_DIR" && mkdir -m 700 "$TMP_DIR" || die3 "cannot create root-only temp dir $TMP_DIR"
  local before_fp after_fp n_env=0
  before_fp="$(env_tree_fingerprint)"
  local rc=0
  KX_ENV_OUT="$TMP_DIR" bash "$RENDERER" >/dev/null 2>"$TMP_DIR/.render.err" || rc=$?
  if [ "$rc" != 0 ]; then echo "render_dry_run=failed rc=$rc (temp files removed; no values printed)"; rm -rf "$TMP_DIR"; CLEANUP_TMP_DIR=""; return 1; fi
  rm -f "$TMP_DIR/.render.err"
  local f
  for f in "$TMP_DIR"/*.env; do [ -f "$f" ] && n_env=$((n_env + 1)); done
  after_fp="$(env_tree_fingerprint)"
  if [ "$after_fp" != "$before_fp" ]; then
    echo "STOP: the renderer modified the live env dir ($ENV_DIR) during the dry run - it does not honour KX_ENV_OUT. The live env was changed by the renderer (not a dry run); report this and restore/rotate as needed. Temp dir removed; names only."
    rm -rf "$TMP_DIR"; CLEANUP_TMP_DIR=""; return 1
  fi
  if [ "$n_env" = 0 ]; then
    echo "render_dry_run=failed: no env files were written to the temp dir (renderer did not honour KX_ENV_OUT); live env unchanged. Temp dir removed; names only."
    rm -rf "$TMP_DIR"; CLEANUP_TMP_DIR=""; return 1
  fi
  local b tmp_names live_names added removed
  for f in "$TMP_DIR"/*.env; do
    [ -f "$f" ] || continue
    b="${f##*/}"
    tmp_names="$(env_names_of "$f")"
    if [ -f "$ENV_DIR/$b" ]; then live_names="$(env_names_of "$ENV_DIR/$b")"; else live_names=""; fi
    added="$(comm -13 <(printf '%s\n' "$live_names" | sed '/^$/d') <(printf '%s\n' "$tmp_names" | sed '/^$/d') | tr '\n' ' ' | sed 's/ $//')"
    removed="$(comm -23 <(printf '%s\n' "$live_names" | sed '/^$/d') <(printf '%s\n' "$tmp_names" | sed '/^$/d') | tr '\n' ' ' | sed 's/ $//')"
    echo "render_names $b live=$(printf '%s\n' "$live_names" | sed '/^$/d' | wc -l | tr -d ' ') dry=$(printf '%s\n' "$tmp_names" | sed '/^$/d' | wc -l | tr -d ' ') added=[${added:-}] removed=[${removed:-}]"
  done
  # Env files that exist live but were not produced by the dry run. A real render DELETES a stale provider-sites.env (no sites bag or no string
  # PROVIDER_SITE_INGRESS_SECRETS) and a stale provider.env / marketplace.env (no allowlisted value); sites.env is only written when the sites bag exists
  # and the bag-deleted case keeps the live copy (predates the Q-1062 split); hand-made files (provider-database.env, marketplace-split.env) are never
  # touched. Report the real outcome, not "kept live" for a file the next render removes.
  if [ -d "$ENV_DIR" ]; then
    for f in "$ENV_DIR"/*.env; do
      [ -f "$f" ] || continue
      b="${f##*/}"
      [ -f "$TMP_DIR/$b" ] || case "$b" in
        provider-sites.env) echo "render_names $b live=$(env_names_of "$f" | wc -l | tr -d ' ') dry=absent (a real render removes it: no sites bag or no string PROVIDER_SITE_INGRESS_SECRETS)";;
        provider.env|marketplace.env) echo "render_names $b live=$(env_names_of "$f" | wc -l | tr -d ' ') dry=absent (a real render removes it: no allowlisted value)";;
        *) echo "render_names $b live=$(env_names_of "$f" | wc -l | tr -d ' ') dry=absent (not rendered: kept live)";;
      esac
    done
  fi
  rm -rf "$TMP_DIR" || echo "warning: temp dir $TMP_DIR could not be removed - remove it before leaving the session"
  CLEANUP_TMP_DIR=""
  echo "verify_render: done (names only; temp dir removed)"
  return 0
}

case "$MODE" in
  verify-source) verify_source || exit 2 ;;
  plan) plan; rc=$?; [ "$rc" = 0 ] && exit 0; exit 1 ;;
  apply) do_apply || exit $? ;;
  rollback) do_rollback || exit $? ;;
  verify-render) do_verify_render || exit $? ;;
  *) die2 "unknown mode: $MODE" ;;
esac
exit 0
