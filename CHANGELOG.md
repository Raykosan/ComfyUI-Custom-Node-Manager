# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.4.6] - 2026-12-18

### Fixed
- Fixing the issue with opening the CNM modal window from the ComfyUI settings sidebar window.

## [0.4.5] - 2026-12-04

### Fixed
- The ComfyUI server loading process bar has been added to the status bar.

## [0.4.4] - 2026-10-03

### Fixed
- **Detached HEAD → default branch** path now has the same phantom-conflict fallback as `checkout <tag>` and `git pull`. Previously, switching from a checked-out tag (detached HEAD) back to `main` / `master` could fail with "Your local changes would be overwritten" on repos with `.gitattributes` using `eol=crlf`.
- After every successful update operation, `skip-worktree` bits are automatically re-applied to phantom-modified files, so `git status` stays clean without manual intervention.

## [0.4.3] - 2026-10-03

### Fixed
- **CRLF / EOL phantom changes** on Windows no longer block updates. When `git status` reports modified files but `git diff --ignore-cr-at-eol` shows no real differences, the extension now:
  - refreshes the index stat cache (`git update-index --really-refresh`)
  - forces a clean checkout of tracked files
  - applies `skip-worktree` to stubborn phantom-modified files
- When `git checkout` or `git pull` still fails with "Your local changes would be overwritten", the extension clears `skip-worktree` bits and forces the operation (`checkout -f` / `reset --hard origin/<branch>`). Real changes are already in auto-stash at this point, so nothing is lost.

### Changed
- `git diff` checks now use `--ignore-cr-at-eol` to correctly detect whether changes are real or just line-ending artifacts

### Notes
- This fixes a recurring issue reported with repos that use `.gitattributes` with `eol=crlf` on Windows, combined with the user's `core.autocrlf` setting.

## [0.4.2] - 2026-09-27

### Added
- **Diff preview** before update: clicking "Latest version" shows the commits that will be pulled, files changed, and `+insertions −deletions` stats before confirming
- **Refresh one node** endpoint: updates a single node's metadata in `cache.json` without a full rescan. Used after stash Restore/Drop and Attach Remote
- **Fuzzy search**: if exact substring match fails, tokens of 3+ characters are matched as a character sequence against folder and name (e.g. `wscu` → `was-node-suite-comfyui`). Descriptions and URLs still require exact match
- **Toast notifications** now appear centered on screen (and centered inside the modal when open), with colored border and glow per severity level

### Changed
- Update check TTL reduced from 6 hours to 1 hour — nodes update frequently, and `git ls-remote` is cheap
- Startup bootstrap delay reduced from 5s to 1s
- `GET /cache` now waits up to 5 seconds if bootstrap is still running — the first Manager open after a fresh start gets a ready node list without triggering its own scan

### Fixed
- Attach Remote no longer invalidates the entire node cache — only the affected node is rescanned
- Toast border no longer relies on a single-side colored stripe

## [0.4.0] - 2026-09-24

### Added
- **Language picker**: manual override for UI language (Auto / English / 中文 / Русский). Available both in Settings and as a compact `🌐 XX` button in the modal toolbar. Override takes priority over `Comfy.Locale`
- **VRAM cleaner**: `🧹` button in the top bar block — calls `POST /free` to unload models and free GPU memory
- **Updates indicator**: `🆕 N` badge in the top bar block, updates live. Click opens the manager with the "has update" filter applied and triggers a background check
- **Top bar block**: `[🦊 🧹 🆕N]` — single visual unit, with watchdog to survive ComfyUI reactivity redraws
- **Toast notification system**: top-right corner, auto-dismiss after 3 seconds, three severity levels
- **Startup bootstrap**: after 5 seconds, background scan and update check. By the time the user opens the browser, cache is already fresh

### Changed
- Status line in the manager toolbar is now two-line (`cached · <time>` / `N nodes`) for better readability
- `injectStyles()` runs on extension setup instead of waiting for the modal to open — top bar block has correct styling from page load
- Top bar block has fixed 32px height, independent of parent flex context

### Fixed
- `Show icon in top menu` checkbox now correctly targets the new block element

## [0.3.1] - 2026-09-24

### Security
- Fixed DNS rebinding vulnerability in `GET /custom_node_manager/token`
  (reported by CodeRabbit). `is_local_request` now also validates the
  `Host` header — a request must have both a loopback TCP peer and a
  loopback `Host` value. This blocks attacker pages that rebind DNS to
  `127.0.0.1` while still carrying `Host: evil.com`.

## [0.3.0] - 2026-09-22

### Security
- **All HTTP routes are now local-only** — requests from non-loopback addresses are rejected with 403
- **All state-changing POST routes require a session token** (`X-CNM-Token` header), generated at startup and retrievable only from `127.0.0.1`
- **`install` and `attach_remote`** now validate `git_url` against an allow-list of hosts (github.com, gitlab.com, bitbucket.org, codeberg.org, gitea.com; overridable via `CNM_ALLOWED_GIT_HOSTS` env var)
- **`remove`** now uses `os.path.commonpath` to verify the target is inside `custom_nodes`, rejects absolute paths, path separators, and `..` segments
- Added `security.py` module with `local_only` and `local_and_token` decorators

### Added
- `GET /custom_node_manager/token` — returns the session token (local-only)

## [0.2.3] - 2026-09-21

### Fixed
- Stash picker no longer crashes with `ReferenceError: source is not defined`
- Stash list is now rendered correctly (was showing only the header before)
- Hidden "Close" button in stash picker (close via ✕ or Escape) 

## [0.2.2] - 2026-09-19

### Fixed
- `_post_update_refresh` no longer overwrites `cache.json` with a single node when the cache is empty
- `All Nodes` button now reads from cache instead of forcing a full rescan (instant for 50+ nodes)
- `loadNodes` ignores suspiciously small caches (< 3 nodes) and forces a full scan instead

## [0.2.1] - 2026-09-19

### Fixed
- Background update check no longer spawns Git Credential Manager dialogs (private repos without cached credentials are silently skipped)

### Changed
- Background `git ls-remote` now runs with `GIT_TERMINAL_PROMPT=0` and `GCM_INTERACTIVE=Never`

## [0.2.0] - 2026-09-18

### Added
- Update checking via `git ls-remote` (no API rate limits, ~10–30s for 200 nodes)
- Batch updates with checkboxes and progress log (`2/5 — git fetch`)
- GitHub API integration for accurate tag listing (optional `GITHUB_TOKEN`)
- Auto-stash before destructive operations + stash management UI (restore/drop)
- Attach Git Remote for nodes installed from zip archives
- Extended version detection (`metadata.json`, `pyproject.toml`, `__version__`, `version.py`, `setup.py`, `package.json`, git tags)
- Version badge shows source (e.g. `v7.5 · tag`) with conflict tooltips
- Filter chip for "has update" nodes with selection panel
- i18n: English, 中文, Русский (auto-detected from ComfyUI settings)
- Clear button in search field
- Close button (✕) in popup header
- Detached HEAD recovery: `Update` automatically switches to default branch before pulling

### Fixed
- Cache desync after successful updates — badges no longer reappear after restart
- Popup stuck when two dialogs overlapped
- Cross-backend communication between JS and Python for post-task cache refresh

### Changed
- `Update` + `Checkout version` merged into single `Switch Version` button
- `Latest on main` renamed to `Latest version` for clarity

## [0.1.1] - 2026-09-17

### Added
- Initial release
- Scanner for `custom_nodes` with git metadata
- Install from Git URL
- Switch Version dialog (tags only)
- Remove with path traversal protection
- Custom modal dialogs (no native browser popups)
- Cache between sessions (`cache.json`)
- Task queue with progress panel
