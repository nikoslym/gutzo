# Gutzo

Trust your gut.

This slice is the game engine: nine mini-games, a shared round timer, and server-side scoring. A sample day runs five different mechanics and averages their scores. Accounts, streaks, leaderboards, and the admin panel come later.

```bash
npm install
npm test
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

`GUTZO_TOKEN_SECRET` signs the start token that the server checks on submit. Local play falls back to a development secret.

Google Tag Manager (`GTM-WJK8V6Q5`) loads only after a visitor accepts analytics cookies. The choice is stored on the device and can be changed from cookie settings.
