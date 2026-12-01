1. Architecture & Copilot Setup Summary
Stack: React + Vite + Tailwind CSS + HashRouter (#/host and #/play) hosted on GitHub Pages, synced in real time via Firebase Realtime Database (Spark free plan).

Game Mechanic: Players choose an answer from each question. Question data lists answers in normal popularity order, with more points assigned to more popular answers; points are not derived from percentages. For an experimental reversed round, the host can select a reverse-scoring tag before the round. The game reverses the configured point assignment across the answer order at runtime: the least popular answer gets the most points, and the most popular gets the fewest. No separate reversed scores need to be stored in the question data. After each round, players see the answers ordered from most popular to least popular, along with the points each answer earned under that round's scoring mode. The host can end the session or choose another category/question.

Hosting & Identity: The host and players use the same GitHub Pages app from their own devices; the host opens `/#/host` and projects that screen, while players scan its QR code to open `/#/play`. Firebase Realtime Database provides the shared live room. A room PIN is for joining, not host authentication: host actions must be authorized separately (for example, with Firebase Authentication and room ownership enforced by database rules).

Language: The game interface is in Russian for Russian-speaking students and parents. Player names accept both Cyrillic and Latin characters.

Player Return: Keep every player's room record, answers, and score until the game session ends; do not remove a player just because they disconnect. Store a persistent player ID on the device and associate the room's player record with it, so a player who crashes, closes the tab, or reopens the game in the same browser can reclaim their existing name, avatar, score, and room spot instead of creating a duplicate. If browser storage is cleared or unavailable, the saved ID may be lost; the player can rejoin by room PIN as a new player, and the host can retain both records for manual score reconciliation. Cross-device account recovery is out of scope.

Getting Started (local): Install Node.js 20.19+ and Git, run `npm install`, copy `.env.example` to `.env.local` (in PowerShell: `Copy-Item .env.example .env.local`), fill in the Firebase web app settings, then run `npm run dev`. `.env.local` is ignored by Git. The Firebase web config is included in the browser build, so database security rules—not hidden client config—must protect room data and host actions.

Firebase Setup: Create a Firebase project and register a Web app. Enable Anonymous sign-in in Authentication, create a Realtime Database, copy its web app config into `.env.local`, and publish `database.rules.json` in the Realtime Database Rules editor. Add the same `VITE_FIREBASE_*` values as GitHub Actions repository secrets for deployed builds. The included Pages workflow builds on pushes to `main`; enable GitHub Pages with the GitHub Actions deployment source in repository settings.

VS Code Copilot Plans: GitHub Copilot offers a Free tier (limited agent/chat usage + monthly completions), Pro at $10/month (includes $10/month in AI credits, worth 1,500 total credits with flex allotment, plus unlimited inline completions), and Pro+ at $39/month (7,000 total credits, worth $70). You can start on Free or Pro for a 10-day sprint and only upgrade if heavy agent loops burn through your monthly credits.

2. MVP Build Plan (estimate: about 5 focused build days, with additional time reserved for testing and fixes)
Days 1–2: Scaffold & Live Lobby
Initialize the Vite + React + Tailwind project, create a public GitHub repo, and deploy with the included GitHub Actions workflow. Vite uses a relative asset base so the app works from the repository's GitHub Pages subpath.

Create a Firebase project, enable Realtime Database, and add your config keys to .env.local.

Set up Firebase Authentication for host/player identities. Build /#/host (creates a room, displays a join PIN and QR code to /#/play?pin=XXXX, and lists joining players) and /#/play (nickname/avatar entry + persistent player identity linked to Firebase Auth).

Days 2–3: Core Round Loop & Scoring
Start with 6–10 sample questions in src/data/questions.ts. Each question defines its category and answer options in normal popularity order, with an explicit point value per answer and the most popular answer receiving the most points. Keep the data shape ready for the question database/content you will provide later; do not duplicate reversed point values in the data.

Build the four game states on /games/{pin}: LOBBY → QUESTION → REVEAL → LEADERBOARD. Let the host choose a category/question, optionally tag a round for experimental reversed scoring, and end the session or start another question. For reversed scoring, invert the configured point assignment across the question's popularity-ordered answers at runtime.

Make the host the authority for round transitions and scoring. Apply score awards atomically and idempotently so retries, reconnects, or double-clicks cannot award a round twice.

Days 4–5: Projector Dashboard & Phone UX
Build the /#/host QUESTION view (prompt, optional countdown timer, live answered count) and REVEAL view (answers ordered by popularity, room pick distribution, and points awarded).

Build the /#/play states so phones show big tap targets during QUESTION, lock a submitted answer for that round, and show the round's points + current rank during REVEAL and LEADERBOARD.

Testing & Deployment: First Live Deploy and Rules Hardening
Push to GitHub and deploy to GitHub Pages so you can test on a real phone over mobile data/Wi-Fi.

Add Firebase Realtime Database security rules so players can only update their own profile and current-round answer, while host controls (status, currentQuestionIndex, scoring mode, and scores) are gated to the authenticated room owner. Never treat the room PIN or a client-side secret as host authorization.

Test refreshes, crashes, and closing/reopening the browser mid-game: returning players in the same browser should be recognized by their persistent player ID and restored to their existing room record and current game state. Keep disconnected players and their scores in the room until the session ends. If saved browser data is unavailable, the player can rejoin by room PIN as a new identity and enter their name and avatar again; retain the old record for manual reconciliation. Late joiners should see the current question and be able to answer while it is open; they do not receive points for rounds completed before they joined.

Stress Test & Event Polish
Open 15–20 browser tabs/windows or test with multiple phones at once to verify zero lag or state desync.

Tune projector contrast, font sizes, and transition speeds so back-row viewers can read everything clearly.

Lock in your final question set and keep a backup PIN/QR screen ready before the event starts.


3. Sharp Vibe-Coding Prompts for VS Code Copilot
State & Sync Hook: "Create a React hook useGameRoom(pin, role) using Firebase Realtime Database onValue and the existing auth/authorization helpers. Sync the room state, current question, players, answers, scoring mode, and leaderboard."

Idempotent Scoring: "Write a host-authorized revealRound() function that applies each selected answer's configured points, reversing the point assignment across popularity-ordered answers when the round has the experimental reverse-scoring tag. Record the scoring mode and that the round was awarded, compute the room's answer distribution, and commit score changes atomically and idempotently."

Mobile Controller: "Build the /play mobile view in Tailwind CSS with large touch-friendly answer buttons, a locked-in state after submitting, persistent player identity across refreshes in the same browser, and a round summary card showing points gained and current leaderboard position."
