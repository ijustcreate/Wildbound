# Wildbound desktop tasks and feedback

The copied Toy Soldier Brigade interface now uses a local report store. Its source came from ijustcreate/toysoldierbrigade at b45fb20, primarily src/App.tsx, styles.css and LanternDialog. No production endpoint or sample reports are used. The existing public playtest form is separate.

## Opening the catalogue

In desktop Wildbound, pause, choose Developer cheats, then look under Diagnostics. Open tasks & feedback opens the list. Floating bug button is off initially. Enable it and return to the game, then drag the red button to move it or click it to report an issue. Screenshot captures the game window only when requested. Review attachments before saving or exporting.

Run `node feedback/server.cjs` from the project root for the standalone site at http://127.0.0.1:48376/. The game starts its own loopback listener on demand. Both use the same file at `%APPDATA%\Wildbound Feedback\catalogue.json`. The task list, screenshots and comments are local to the Windows user and shared across builds. Preferences are per browser origin. Export all downloads the catalogue, including attachments. The request size limit is 64 MiB. If concurrent edits to existing records conflict, preserve the draft, refresh and reapply it. New submissions are appended to the latest revision.

## Task commands

Read [the AI guide](AI-GUIDE.txt) or run `node feedback/tasks.cjs guide`. The site and exports include the guide from the last feedback build. Rebuild after editing it. Keep existing BUG- references for all types.

Use `node feedback/tasks.cjs list` or `node feedback/tasks.cjs show BUG-00001` to inspect work. Use `add "Title" "Details and checks" TYPE` and `update BUG-00001 in-progress "Note"` with the same command to add or update individual records. Choose bug, feature, feedback or task. Older commands without a type default to task. Supported statuses are open, assigned-to-codex, in-progress, ready-for-test, verified and closed. The agent records work in AI comments and the status history. Selecting a status does not start a background agent.

## Build and checks

Run `npm ci` then `node build.cjs` inside feedback to regenerate index.html after UI changes. Run `node --test tests/desktop-feedback.test.mjs tests/playtest-feedback.test.mjs` from the project root. Run the local Electron binary with `. --mute-audio --feedback-smoke-test --software-rendering` for isolated desktop checks.
