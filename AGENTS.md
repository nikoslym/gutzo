<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Cursor Cloud specific instructions

- Do not use `computerUse` or other verification subagents to test UI or prove changes unless the user explicitly asks for that.
- Prefer lightweight checks (diff review, unit/script runs, curl/local server health) unless manual GUI verification is requested.
- Commits for feature work may use Cursor Agent. When the user asks to **push and commit** (or to push so Vercel picks up), do the owner deploy tip on `main`:
  1. Land the work on `main` (merge the feature branch locally if needed).
  2. Create an **empty** tip commit on `main` authored as Nikos (`user.name=Nikos Lymperopoulos`, `user.email=nikoslym@proton.me`), message like `Retrigger Vercel deploy for …`, with `Co-authored-by: nikoslym <nikoslym@users.noreply.github.com>`.
  3. Push `main` to GitHub `origin` (`https://github.com/nikoslym/gutzo.git`) so Hobby production builds.
- Do not use `cursoragent@cursor.com` or `*@users.noreply.cursor.com` as the author of the Vercel tip commit.
