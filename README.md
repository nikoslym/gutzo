# Gutzo

Trust your gut.

This slice is the game engine: nine mini-games, a shared round timer, and server-side scoring. A sample day runs three different mechanics and averages their scores. Accounts, streaks, leaderboards, and the admin panel come later.

```bash
npm install
npm test
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

`GUTZO_TOKEN_SECRET` signs the start token that the server checks on submit. Local play falls back to a development secret.
