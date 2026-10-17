# Oval Office

Political strategy simulator for browsers and a Windows desktop beta.

## Make a Windows download — no coding required

1. Connect this project to GitHub through Project Settings → GitHub. Keep the repository private.
2. On GitHub, open **Actions → Windows download → Run workflow**. Leave the itch.io upload checkbox off for the first test.
3. When the run finishes, download **Oval-Office-Windows** from its Artifacts section. Extract the outer artifact ZIP and then `Oval-Office-Windows.zip`.
4. Keep the entire extracted `Oval Office-win32-x64` folder together. Open `Oval Office.exe`. Do not distribute only the EXE.
5. Test sign-in, an existing career, saving/reopening, and local model startup on Windows before uploading to itch.io.

## Send updates to itch.io

Create a downloadable Windows game page on itch.io. On GitHub, open repository **Settings → Secrets and variables → Actions**:

- Add a repository secret named `BUTLER_API_KEY` using your itch.io API key. Never paste it into source files.
- Add a repository variable named `ITCH_GAME`, formatted `your-username/your-game-slug`.

After making changes, run **Windows download** again with **Upload to itch.io** checked. It uploads to the same `windows-beta` channel. The itch desktop app manages updates; manual ZIP users must download and extract the new version. This does not publish on every edit and does not add a standalone auto-updater.

## Current limits — not yet a fully offline game

- Windows x64 only. Unsigned builds can trigger Windows SmartScreen; signing is a separate release task.
- Accounts and career saves still require the existing online service. Local inference does not mean offline saving.
- Local AI is experimental: setup/seeding and some actions still require cloud mode. Generic local responses do not yet have full feature parity. Player-owned cloud keys are not yet implemented as an end-user setting.
- Do not promise a zero-cost public release until local action parity and player-owned keys are finished. Existing cloud fallback can still use owner-funded AI.
- Models download separately (~2 GB or ~8.5 GB). Quality/performance depends on hardware. Model and engine licenses, checksums, and Windows runtime behavior need review before a public local-AI launch.
- Packaging excludes source trees, environment files, development dependencies, and source maps. ASAR bundling is not encryption: distributed JavaScript and desktop scripts remain inspectable.

## Developer commands

Use Node 22 and Bun 1.3.3. `bun install`, `bun run test:desktop`, `bun run test`, then `bun run build:electron`. The portable output is under `electron-release/`. Desktop builds use Vite's `electron` mode and relative asset paths; browser builds keep the normal web paths.
