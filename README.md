# PING 9

**Your shot was perfect. But lag ate it.**

PING 9 is a fan-made 60-second event mini game entry for the Cloud9 × JetBrains hackathon. Guide a glowing packet from a fan's PC to the server, hit every signal node, survive congestion, jitter storms and packet loss, then deliver the route before the queue moves on.

Built for Cloud9 x JetBrains: Sky's The Limit Hackathon 2026, Category 3: Event Mini Game.

## Play

- Steer with mouse, touch, WASD or arrow keys.
- Hit all five signal nodes to unlock the server gate.
- Congestion slows the packet.
- Jitter storms push it off line.
- Packet-loss holes break integrity and reset the combo.
- Near misses and clean deliveries build the score.
- Delivery time bonuses taper by route: +10s, +8s, +6s, +5s, +4s, then +3s. Score multipliers rise as routes get harder.
- Save three initials to the local booth leaderboard.
- Every player on the same day gets the same fair route seed. Use `?seed=event-day-1` to lock an event seed.
- Route 1 is a tutorial arc with one light congestion patch, no jitter and no packet-loss hole. Hazards stagger in on later routes.
- Race the House Ghost HSE first, then the Champion Ghost: the best saved packet path on that seed is replayed live beside you, with YOU LEAD / GHOST LEADS verdict shown in the HUD and race strip. If the ghost is on another route, an edge pill shows its route instead of drawing it through the wrong playfield. Beat it and save initials to become the new ghost.
- Every delivery shows a gate split against the ghost, such as "Gate 1: 1.2s ahead of ghost".
- The booth board shows the live duel while a run is playing: player score and route, ghost score and route, and who is ahead. Scores and ghost are scoped to the fair route seed.
- A visible lag tether connects your cursor target to the delayed packet, so spectators can see the lag in one glance.
- Before each route, a forecast shows risk, par score, danger counts and one route call.
- Finish with a structured lag report: grade, strength, weakness and one next-run tip.
- Finish with a booth rank, result title, shareable challenge and downloadable result card.
- Press Space for an instant restart and P to pause.

First screen teaches in five seconds: steer cyan packet, hit 5 blue nodes, gate opens at 5/5, race gold ghost score. Each Route is a harder Level. Staff booth controls hide CSV export, event seed, wake lock and protected two-click clear; board and kiosk modes hide staff controls.

Open `?board=1` on a second monitor for the live duel and booth leaderboard view. Open `?kiosk=1` for booth operation; the game returns to attract mode after a finished or paused run is left alone for 45 seconds. Scores stay on the local machine. Load once online and the service worker caches the game shell for offline booth reload. Touch steering lifts the target above the thumb; phones should use landscape. Results include an offline QR lag-report card encoding score, ghost gap, weakness, grade, initials and same-seed challenge in the URL hash. JetBrains evidence scope is in `docs/jetbrains-evidence.md`; `.junie/` contains guidelines and the next bounded Junie Lite check, with no fake Air claim. Proof commands: `npm test`, `npm run soak`, optional `npm run smoke` after Playwright install.

## Run locally

```bash
npm start
```

Then open `http://localhost:4173`.

No build step, account, API key or external asset is required.

## Test

```bash
npm test
```

## Booth design

- One clear goal that needs no tutorial.
- A complete run fits inside a queue wait.
- The same seeded routes make leaderboard scores fair across players.
- Champion Ghost turns the leaderboard into a visible live race the crowd can follow.
- Champion target, booth rank, result title, share challenge and result card give players a reason to replay.
- Attract mode, automatic recovery, instant reset, kiosk mode and local scores support repeated booth play.
- Original names, artwork and presentation. No Riot Games assets are used.
- Keyboard, mouse and touch controls are supported.

## JetBrains workflow

Built and tested with WebStorm. Claude Agent in WebStorm was used for read-only game and design audits. Junie in WebStorm added the pure ghost render-state helper, keyboard intent chevron, and three unit tests. See [AI_SHOWCASE.md](AI_SHOWCASE.md) for exact workflow and honest boundaries.

## License

MIT. See [LICENSE](LICENSE).
