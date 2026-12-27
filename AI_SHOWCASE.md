# PING 9 AI workflow story

Status: build in progress. This file records only work that has actually happened.

## 23 December 2026: direction and first playable core

Alex chose Category 3 after a live check of the rules and public rival projects. The design decision was to avoid another aim trainer, decision quiz or draft dashboard, and build around one shared gaming pain: lag.

The first playable core includes:

- 60-second packet routing;
- mouse, touch and keyboard steering;
- signal nodes, congestion, jitter storms and packet-loss holes;
- combo, near-miss and delivery scoring;
- integrity and instant restart;
- local leaderboard and second-monitor booth board;
- attract mode for an event queue;
- automated tests for scoring and leaderboard logic.

## 23 December 2026: past-winner footprint pass

Alex asked to build from the footprint of the previous Cloud9 x JetBrains winners. The check found that the winning event game was a complete booth tournament with leaderboard, shareable achievement cards and replay value, while the other winners turned data into one clear usable output.

PING 9 was therefore deepened as one game, not copied as three games:

- deterministic daily or event route seed, so leaderboard scores are fair;
- champion target shown before and during booth play;
- booth rank and result title after each run;
- shareable challenge carrying the same seed;
- downloadable result card;
- next-player reset, automatic attract recovery, fullscreen and kiosk mode;
- tests for seeded fairness, rank, title and challenge text.

Game feel still requires Alex's real playtest. This pass does not claim polish before that check.

Alex then chose the second and third past-winner footprints as well: Spector's structured report and Cloud9 Draft Assistant's modelled outcome. They were translated into PING 9's own packet world, not copied as scouting or draft tools:

- a route forecast before play and after each delivery, with risk, par score, congestion, jitter and packet-loss counts, plus one route call;
- a structured lag report after each run, with grade, strength, weakness and one next-run tip from tracked nodes, near misses, losses, congestion time, jitter time and best combo;
- the report grade and tip carried into the downloadable result card;
- tests for forecast par/risk and report strength, weakness and tip.

Alex then chose one signature uniqueness mechanic: Champion Ghost. The best saved run on the same fair seed is recorded as timed packet samples and replayed live beside the next player, with ahead/behind score in the HUD. A higher score on the same seed, saved with initials, replaces the ghost. Tests cover ghost interpolation, ahead/behind labels and same-seed replacement.

## JetBrains step recorded so far

On 23 December 2026 Alex installed WebStorm 2026.3.2 through JetBrains Toolbox on his PC, opened PING 9 from `~/ping9`, signed in with his JetBrains account and activated the WebStorm licence. WebStorm created the genuine `.idea` project folder on his PC.

At that point Junie coding use was not claimed yet. The later genuine Junie session is recorded below. Committed `.idea`, `.junie` or `.air` evidence must come from real sessions, not be copied in as decoration.


On 24 December 2026 Alex approved the onboarding fix after his own confusion about the LOSS hole, blue-to-green nodes and ghost racing, and after a test run with zero deliveries. Route 1 became a tutorial arc, hazards stagger in, node-to-gate circuit traces and a 0/5 gate badge teach the goal inside the playfield, LOSS is marked AVOID, and a clearly labelled House Ghost gives the first player a beatable race before a real Champion Ghost exists. Tests cover route staggering and the House Ghost.

On 24 December 2026 Alex approved the Route 1 to Route 5 progression: Clean Hop, Cross-Traffic, Packet Loss, Drift Corridor and Peak Traffic, one new hazard lesson per route, tapered hitboxes and time bonuses, route score multipliers, deterministic hazard motion by route elapsed time for Champion Ghost fairness, and LOSS as combo reset plus 3-second penalty, knockback and integrity loss.

On 24 December 2026 Alex approved v15 bugfix and juice after checking a past-winner comparison against the code: micro-key visibility fixed properly, House Ghost keeps moving past 45 seconds, ghost body hides on the wrong route with an edge pill, keyboard input clears parked pointer steering, attract overlay tap starts the run, README time bonuses corrected, visible lag tether, circuit pulses, gate shockwave, packet-loss glitch and shake, jitter lightning, congestion trail and hum, pentatonic combo tones, final-seconds pulse, and Cloud9 × JetBrains co-branding on the shell, booth board and result card. QR Ghost Challenge and Pro Benchmark were deliberately left for a later stage after playtest and phone checks.

On 26 December 2026 Alex ran a read-only Claude Agent / Opus audit inside WebStorm. It wrote no code. Muse checked the report against the v15 source, rejected stale claims, and Alex approved the trust fixes plus live duel pack: abandoned finished/paused runs return to attract after 45 seconds without input, initials clear between players, ghost snaps at route boundaries, leaderboard storage is scoped to the fair seed, board/kiosk links preserve the seed, Space resumes from pause and restarts cleanly from results, champion label refreshes after a new ghost saves, near misses pay only after a clean skim, gate splits compare delivery time with the ghost, and the booth board broadcasts the live duel. Tests rose from 14 to 18. 

On 26 December 2026 Alex took four screenshots and ran a read-only Claude Agent / Opus design audit in WebStorm. Muse checked it against v16 and Alex approved design pack v17: always-visible cyan/gold race strip on canvas and booth board, one YOU LEAD/GHOST LEADS verdict, LAST GATE split label, board rebuilt around the duel, results victory poster, attract demo ghost, gold only for ghost with violet jitter and red loss, larger short labels, HUD hierarchy, quieter completed traces, safer fan-made sponsor wording, and House Ghost initials HSE instead of C9B. 

V17 browser check found route-progress race markers could read opposite to the score verdict, so v17.1 changed the strip to score progress, kept the instruction visible on short screens, and moved the duel above duplicate board text.

On 26 December 2026 Alex ran a genuine Junie session inside WebStorm 2026.3.2 on PING 9 at `~/ping9`. Junie added the pure `ghostRenderState()` helper in `src/logic.mjs`, used it in `drawGhost()`, added `drawKeyboardIntent()` cyan chevron feedback in `src/game.mjs`, and added three unit tests in `tests/logic.test.mjs`. Alex verified `npm test` on his PC: 23/23 pass. Muse browser-checked attract demo ghost, mouse lag tether, keyboard control with parked mouse, ghost body/pill route behaviour, and race-strip verdict agreement. Honest boundary: Junie did not build PING 9 from the start; WebStorm, Claude Agent read-only audits, and Junie each did the exact work recorded here.


## 27 December 2026: teach and booth ops pack

Alex approved a rival-audit upgrade pack. PING 9 now teaches on the first screen in four steps, labels Route as Level, shows gate state as taken/5 LOCKED or 5/5 OPEN, and hides staff booth controls with event seed, CSV export, wake lock and protected clear. Board and kiosk modes hide staff controls. Tests cover teach steps, event-seed cleaning and CSV export.


## 27 December 2026: soak, touch and offline pack

Alex approved adding upgrades 4 to 6. PING 9 now has a 1,000-round logic soak script, optional Playwright browser smoke script, touch target lift above the thumb with coarse-pointer sizing and portrait rotate hint, and a service-worker offline cache with web manifest. Honest boundary: phone play and offline reload still need Alex device checks before public claims are treated as proven.


## 27 December 2026: JetBrains evidence and QR lag card

Alex approved upgrades 7 and 8. PING 9 now carries `.junie/guidelines.md`, a bounded Junie Lite QR-check task, and `docs/jetbrains-evidence.md` with exact WebStorm/Claude Agent/Junie scope and screenshot checklist. No Air or Rider claim is made. Results show an offline QR lag-report card and downloadable card QR encoding score, ghost gap, weakness, grade, initials and same-seed challenge in the URL hash, using MIT QR generator code credited in `THIRD_PARTY_NOTICES.md`. Honest boundary: Junie did not write the QR feature; the `.junie` task is for Alex to run and screenshot before any further Junie claim.


## 27 December 2026: JetBrains AI QR test check

Alex ran the QR-check prompt in WebStorm. Screenshot showed Opus 5.6 High Auto under JetBrains AI, not Junie Lite, so this is not recorded as a Junie session. The agent added one QR payload/malformed-hash test, reported 29/29 tests and soak pass, and found a malformed `ghostScore` NaN gap. Muse verified the PC diff and fixed finite-number validation for score, ghost score and delivered routes. Credit balance after the Opus session was not checked in this step.


## 27 December 2026: Junie Lite final-ghost wording

Alex ran a bounded Junie Lite session in WebStorm. Screenshot showed Lite label, one file changed (`src/game.mjs` +1/-1), QR summary wording changed to final ghost gap, `npm test` 29 passed and soak 1,000 rounds / 5,000 checks. Exact scope: wording only, no mechanics, payload, UI layout or tests changed by Junie Lite.
