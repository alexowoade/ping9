import { addLeaderboardEntry, cleanEventSeed, ghostAt, houseGhost, leaderboardCsv, routeForecast, routePlan, seededRandom, teachSteps, touchTarget } from "../src/logic.mjs";

const rounds = Number(process.argv[2] || 1000);
const started = performance.now();
let entries = [];
let checks = 0;
for (let i = 0; i < rounds; i += 1) {
  const seed = cleanEventSeed(`booth-${i % 25}`);
  const random = seededRandom(`${seed}:${(i % 6) + 1}`);
  const route = (i % 6) + 1;
  const plan = routePlan(route);
  const forecast = routeForecast(route, Array(plan.congestion), Array(plan.jitter), Array(plan.loss));
  const ghost = houseGhost(seed);
  const point = ghostAt(ghost.samples, (i % 70) + random());
  const touch = touchTarget(480, 400, "touch");
  entries = addLeaderboardEntry(entries, { initials: `P${i % 100}`, score: Math.floor(random() * 6000), routes: route - 1, date: "2026-12-27" });
  if (!forecast.parScore || !point || touch.y !== 328 || teachSteps().length !== 4) throw new Error(`soak check failed at ${i}`);
  checks += 5;
}
const csv = leaderboardCsv(entries, "booth-soak");
if (!csv.includes('"rank"') || entries.length > 10) throw new Error("leaderboard bound failed");
console.log(JSON.stringify({ ok: true, rounds, checks, leaderboardEntries: entries.length, csvBytes: csv.length, elapsedMs: Math.round(performance.now() - started) }, null, 2));
