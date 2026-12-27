import assert from "node:assert/strict";
import test from "node:test";
import {
  addLeaderboardEntry,
  challengeHash,
  challengePayload,
  challengeText,
  cleanEventSeed,
  cleanInitials,
  deliveryScore,
  gateSplit,
  ghostAt,
  ghostDelta,
  ghostRenderState,
  houseGhost,
  lagReport,
  leaderboardCsv,
  leaderboardKey,
  nearMissStep,
  parseChallengeHash,
  nodeScore,
  raceProgress,
  scoreRaceProgress,
  rankForScore,
  routeForecast,
  resultTitle,
  routePlan,
  seededRandom,
  teachSteps,
  touchTarget,
  shouldReplaceGhost,
  sortLeaderboard,
} from "../src/logic.mjs";

test("node score follows the combo and caps at x9", () => {
  assert.equal(nodeScore(1), 100);
  assert.equal(nodeScore(4), 400);
  assert.equal(nodeScore(20), 900);
});

test("delivery score rewards route, time and integrity", () => {
  assert.equal(deliveryScore(1, 42.9, 3), 960);
  assert.equal(deliveryScore(3, 0, 1), 850);
});

test("initials are cleaned for a booth leaderboard", () => {
  assert.equal(cleanInitials("a-l!ex"), "ALE");
  assert.equal(cleanInitials(""), "ACE");
});

test("leaderboard sorts, cleans and limits entries", () => {
  const entries = sortLeaderboard([
    { initials: "bob", score: 900, routes: 1 },
    { initials: "ace", score: 1200, routes: 2 },
    { initials: "bad", score: Number.NaN, routes: 9 },
  ]);
  assert.deepEqual(entries.map((entry) => entry.initials), ["ACE", "BOB"]);
});

test("adding an entry keeps only the booth top ten", () => {
  const entries = Array.from({ length: 10 }, (_, index) => ({
    initials: `P${index}`,
    score: 1000 - index,
    routes: 1,
  }));
  const updated = addLeaderboardEntry(entries, { initials: "NEW", score: 2000, routes: 3 });
  assert.equal(updated.length, 10);
  assert.equal(updated[0].initials, "NEW");
  assert.equal(updated.at(-1).score, 992);
});

test("same booth seed produces the same fair route sequence", () => {
  const first = seededRandom("2026-12-23:1");
  const second = seededRandom("2026-12-23:1");
  assert.deepEqual([first(), first(), first()], [second(), second(), second()]);
  assert.notEqual(seededRandom("2026-12-24:1")(), seededRandom("2026-12-23:1")());
});

test("result rank and title reward a complete booth run", () => {
  const entries = [{ initials: "ACE", score: 3000, routes: 3 }, { initials: "BOB", score: 1000, routes: 1 }];
  assert.equal(rankForScore(entries, 2000), 2);
  assert.equal(resultTitle(5000, 4, 9), "Lag Legend");
  assert.equal(resultTitle(900, 1, 4), "Signal Survivor");
});

test("challenge text carries the score and fair route seed", () => {
  assert.equal(
    challengeText({ initials: "alex", score: 4321, delivered: 3, seed: "booth-day-1" }),
    "ALE scored 4,321 in PING 9 (3 delivered routes). Same route seed: booth-day-1. Beat the lag.",
  );
});

test("route forecast turns seeded danger into a par target", () => {
  const forecast = routeForecast(2, Array(7), Array(3), Array(2));
  assert.equal(forecast.risk, "High");
  assert.equal(forecast.parScore, 2995);
  assert.match(forecast.advice, /jitter/i);
});

test("lag report names strength, weakness and one next-run tip", () => {
  const report = lagReport({ score: 4200, delivered: 3, nodes: 16, nearMisses: 5, losses: 1, bestCombo: 8 });
  assert.equal(report.grade, "A");
  assert.match(report.strength, /x8/);
  assert.match(report.weakness, /Packet loss/);
  assert.match(report.tip, /wide line/);
});

test("champion ghost interpolates position and score at race time", () => {
  const ghost = ghostAt([
    { t: 0, x: 100, y: 200, score: 0, route: 1 },
    { t: 2, x: 300, y: 100, score: 1000, route: 1 },
  ], 1);
  assert.deepEqual(ghost, { t: 1, x: 200, y: 150, score: 500, route: 1 });
  assert.equal(ghostDelta(750, ghost.score).label, "YOU LEAD +250");
  assert.equal(ghostDelta(250, ghost.score).label, "GHOST LEADS +250");
});

test("ghost render state shows same-route ghosts and hides the edge pill", () => {
  assert.deepEqual(
    ghostRenderState({ kind: "house", initials: "hse" }, { route: 1, score: 500 }, 1, 750),
    { visibleOnField: true, delta: { delta: 250, label: "YOU LEAD +250" }, edgePill: null },
  );
});

test("ghost render state gives an exact pill for a ghost on another route", () => {
  assert.deepEqual(
    ghostRenderState({ kind: "champion", initials: "a-c!e" }, { route: 2, score: 1060 }, 1, 750),
    {
      visibleOnField: false,
      delta: { delta: -310, label: "GHOST LEADS +310" },
      edgePill: "CHAMPION ACE · ROUTE 2 · GHOST LEADS +310",
    },
  );
});

test("ghost render state handles a missing point", () => {
  assert.deepEqual(ghostRenderState({ kind: "house", initials: "HSE" }, null, 1, 750), {
    visibleOnField: false,
    delta: null,
    edgePill: null,
  });
});

test("only a higher score on the same seed replaces the ghost", () => {
  assert.equal(shouldReplaceGhost(null, 100, "day-1"), true);
  assert.equal(shouldReplaceGhost({ seed: "day-1", score: 1000 }, 1000, "day-1"), false);
  assert.equal(shouldReplaceGhost({ seed: "day-1", score: 1000 }, 1001, "day-1"), true);
  assert.equal(shouldReplaceGhost({ seed: "day-1", score: 1000 }, 10, "day-2"), true);
});

test("routes teach one hazard at a time and taper bonuses", () => {
  assert.equal(routePlan(1).name, "Clean Hop");
  assert.deepEqual([routePlan(1).congestion, routePlan(1).jitter, routePlan(1).loss], [1,0,0]);
  assert.deepEqual([routePlan(2).congestion, routePlan(2).jitter, routePlan(2).loss], [2,1,0]);
  assert.deepEqual([routePlan(3).congestion, routePlan(3).jitter, routePlan(3).loss], [2,2,1]);
  assert.deepEqual([1,2,3,4,5,6].map((r)=>routePlan(r).timeBonus), [10,8,6,5,4,3]);
  assert.equal(routePlan(5).nodeHitbox, 1.15);
  assert.equal(routePlan(6).patrolSpeed, 1.1);
});

test("house ghost is labelled honestly and beatable", () => {
  const ghost = houseGhost("booth-day-1");
  assert.equal(ghost.kind, "house");
  assert.equal(ghost.initials, "HSE");
  assert.equal(ghost.score, 2500);
  assert.equal(ghostAt(ghost.samples, 18).score, 2050);
  assert.notDeepEqual(
    [ghostAt(ghost.samples, 50).x, ghostAt(ghost.samples, 50).y],
    [ghostAt(ghost.samples, 60).x, ghostAt(ghost.samples, 60).y],
  );
  assert.equal(ghostAt(ghost.samples, 50).route, 3);
});

test("leaderboard storage is scoped to the fair seed", () => {
  assert.equal(leaderboardKey("booth-day-1"), "ping9.leaderboard.v2:booth-day-1");
  assert.notEqual(leaderboardKey("booth-day-1"), leaderboardKey("booth-day-2"));
});

test("ghost snaps at route boundary instead of flying across routes", () => {
  const samples = [
    { t: 10, x: 906, y: 270, score: 2000, route: 1 },
    { t: 10.1, x: 74, y: 270, score: 2000, route: 2 },
  ];
  assert.equal(ghostAt(samples, 10.05).x, 906);
  assert.equal(ghostAt(samples, 10.05).route, 1);
  assert.equal(ghostAt(samples, 10.1).x, 74);
  assert.equal(ghostAt(samples, 10.1).route, 2);
});

test("gate split compares player delivery with ghost delivery", () => {
  const ghost = houseGhost("booth-day-1");
  assert.equal(gateSplit(ghost.samples, 1, 16.8).label, "Gate 1: 1.2s ahead of ghost");
  assert.equal(gateSplit(ghost.samples, 1, 20).label, "Gate 1: 2.0s behind ghost");
  assert.equal(gateSplit(ghost.samples, 9, 80), null);
});

test("near miss pays only after a clean skim, never after entering core", () => {
  const skim = {};
  assert.equal(nearMissStep(skim, 70, 50), false);
  assert.equal(nearMissStep(skim, 90, 50), true);
  assert.equal(nearMissStep(skim, 70, 50), false);
  const hit = {};
  assert.equal(nearMissStep(hit, 70, 50), false);
  assert.equal(nearMissStep(hit, 40, 50), false);
  assert.equal(nearMissStep(hit, 90, 50), false);
});

test("race progress moves by route, nodes and packet position", () => {
  assert.equal(raceProgress(1, 0, 74), 0);
  assert.ok(raceProgress(1, 5, 906) > 0.19);
  assert.ok(raceProgress(3, 0, 74) > raceProgress(1, 5, 906));
  assert.equal(raceProgress(9, 5, 906), 1);
});

test("score race strip always puts the score leader ahead", () => {
  assert.ok(scoreRaceProgress(5570, 2487, 2500) > scoreRaceProgress(2487, 5570, 2500));
  assert.equal(scoreRaceProgress(1000, 1000, 2500), scoreRaceProgress(1000, 1000, 2500));
});

test("teach steps answer goal gate and ghost in order", () => {
  assert.deepEqual(teachSteps(), ["Steer cyan packet", "Hit 5 blue nodes", "Gate opens at 5/5", "Race gold ghost score"]);
});

test("event seed is cleaned for booth links", () => {
  assert.equal(cleanEventSeed(" Cloud9 Booth Day 1! "), "Cloud9-Booth-Day-1");
  assert.equal(cleanEventSeed("!!!", "daily"), "daily");
});

test("leaderboard CSV exports ranked seed scores safely", () => {
  const csv = leaderboardCsv([{ initials: "ACE", score: 2500, routes: 2, date: "2026-12-27" }], "booth-day-1");
  assert.match(csv, /"rank","initials","score","routes_delivered","seed","date"/);
  assert.match(csv, /"1","ACE","2500","2","booth-day-1","2026-12-27"/);
});

test("touch target lifts above thumb and clamps to field", () => {
  assert.deepEqual(touchTarget(480, 400, "touch"), { x: 480, y: 328, lift: 72 });
  assert.deepEqual(touchTarget(10, 20, "mouse"), { x: 24, y: 24, lift: 0 });
});

test("QR challenge payload keeps score gap weakness grade and seed", () => {
  const payload = challengePayload({ initials: "ace", score: 2800, ghostScore: 2500, delivered: 2, grade: "B", weakness: "Congestion: 7.0 seconds crawling.", seed: "booth day 1" });
  assert.equal(payload.ghostGap, 300);
  assert.deepEqual(parseChallengeHash(challengeHash(payload)), payload);
  assert.equal(parseChallengeHash("#challenge=not-json"), null);
});

test("challenge payload keeps every race fact and malformed hashes are rejected", () => {
  const run = { initials: "ALE", score: 2100, ghostScore: 2500, delivered: 1, grade: "C", weakness: "Packet loss: 1 integrity hit.", seed: "booth-day-1" };
  const expected = { v: 1, ...run, ghostGap: -400 };
  assert.deepEqual(challengePayload(run), expected);
  assert.deepEqual(parseChallengeHash(challengeHash(run)), expected);
  const encode = (value) => `#challenge=${encodeURIComponent(JSON.stringify(value))}`;
  const malformed = {
    "empty hash": "",
    "missing challenge key": "#seed=booth-day-1",
    "empty challenge": "#challenge=",
    "truncated JSON": challengeHash(run).slice(0, -10),
    "JSON null": encode(null),
    "missing version": encode({ ...expected, v: undefined }),
    "unknown version": encode({ ...expected, v: 2 }),
    "missing score": encode({ ...expected, score: undefined }),
    "non-numeric score": encode({ ...expected, score: "2100" }),
    "non-numeric ghost score": encode({ ...expected, ghostScore: "abc" }),
    "non-numeric delivered": encode({ ...expected, delivered: "1" }),
  };
  for (const [name, hash] of Object.entries(malformed)) assert.equal(parseChallengeHash(hash), null, name);
});
