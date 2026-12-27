export const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

export const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

export function nodeScore(combo) {
  return 100 * clamp(Math.round(combo), 1, 9);
}

export function deliveryScore(route, secondsLeft, integrity) {
  return 500 + route * 100 + Math.max(0, Math.floor(secondsLeft)) * 5 + integrity * 50;
}

export function cleanInitials(value) {
  const cleaned = String(value ?? "")
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .slice(0, 3);
  return cleaned || "ACE";
}

export function sortLeaderboard(entries, limit = 10) {
  return [...entries]
    .filter((entry) => Number.isFinite(entry?.score))
    .map((entry) => ({
      initials: cleanInitials(entry.initials),
      score: Math.max(0, Math.round(entry.score)),
      routes: Math.max(0, Math.round(entry.routes ?? 0)),
      date: entry.date ?? null,
    }))
    .sort((a, b) => b.score - a.score || b.routes - a.routes)
    .slice(0, limit);
}

export function addLeaderboardEntry(entries, entry, limit = 10) {
  return sortLeaderboard([...entries, entry], limit);
}

export function leaderboardKey(seed) {
  return `ping9.leaderboard.v2:${String(seed || "daily").slice(0, 40)}`;
}

export function nearMissStep(hazard, dist, hitRadius) {
  const ringOuter = hitRadius + 22;
  if (dist < hitRadius) {
    hazard.nearMissArmed = false;
    hazard.nearMissHit = true;
    return false;
  }
  if (dist <= ringOuter) {
    if (!hazard.nearMissHit && !hazard.nearMissAwarded) hazard.nearMissArmed = true;
    return false;
  }
  const award = Boolean(hazard.nearMissArmed && !hazard.nearMissHit && !hazard.nearMissAwarded);
  hazard.nearMissArmed = false;
  if (award) hazard.nearMissAwarded = true;
  return award;
}

export function hashSeed(value) {
  let hash = 2166136261;
  for (const char of String(value)) {
    hash ^= char.charCodeAt(0);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export function seededRandom(seed) {
  let value = hashSeed(seed) || 1;
  return () => {
    value += 0x6d2b79f5;
    let result = value;
    result = Math.imul(result ^ (result >>> 15), result | 1);
    result ^= result + Math.imul(result ^ (result >>> 7), result | 61);
    return ((result ^ (result >>> 14)) >>> 0) / 4294967296;
  };
}

export function rankForScore(entries, score) {
  return sortLeaderboard(entries, Number.MAX_SAFE_INTEGER).filter((entry) => entry.score > score).length + 1;
}

export function resultTitle(score, delivered, bestCombo) {
  if (delivered >= 4 && bestCombo >= 9) return "Lag Legend";
  if (delivered >= 3) return "Packet Pro";
  if (delivered >= 2) return "Route Runner";
  if (delivered >= 1) return "Signal Survivor";
  if (score > 0) return "Lag Fighter";
  return "Packet Lost";
}

export function challengeText({ initials, score, delivered, seed }) {
  const routes = `${delivered} delivered ${delivered === 1 ? "route" : "routes"}`;
  return `${cleanInitials(initials)} scored ${Math.max(0, Math.round(score)).toLocaleString()} in PING 9 (${routes}). Same route seed: ${seed}. Beat the lag.`;
}

export function routeForecast(route, hazards = [], jitterZones = [], holes = []) {
  const safeRoute = Math.max(1, Math.round(route || 1));
  const congestion = hazards.length;
  const jitter = jitterZones.length;
  const loss = holes.length;
  const danger = congestion + jitter * 2 + loss * 3 + safeRoute;
  const risk = danger >= 24 ? "Severe" : danger >= 18 ? "High" : danger >= 13 ? "Medium" : "Low";
  const parScore = 900 + safeRoute * 650 + congestion * 35 + jitter * 90 + loss * 140;
  const advice = safeRoute === 1
    ? "Tutorial route: follow the blue arc, hit 5 nodes, then enter the green gate."
    : loss >= 3
    ? "Protect integrity. Give black holes a wide line."
    : jitter >= 3
      ? "Cross jitter zones at speed. Do not fight the push."
      : congestion >= 8
        ? "Skirt congestion for near misses, but do not enter the core."
        : "Attack the nodes early and build combo before delivery.";
  const plan = routePlan(safeRoute);
  return { route: safeRoute, name: plan.name, congestion, jitter, loss, danger, risk, parScore, advice, timeBonus: plan.timeBonus, scoreMultiplier: plan.scoreMultiplier };
}

export function lagReport(stats = {}) {
  const delivered = Math.max(0, Math.round(stats.delivered ?? 0));
  const nodes = Math.max(0, Math.round(stats.nodes ?? 0));
  const nearMisses = Math.max(0, Math.round(stats.nearMisses ?? 0));
  const losses = Math.max(0, Math.round(stats.losses ?? 0));
  const congestionSeconds = Math.max(0, Number(stats.congestionSeconds ?? 0));
  const jitterSeconds = Math.max(0, Number(stats.jitterSeconds ?? 0));
  const bestCombo = Math.max(1, Math.round(stats.bestCombo ?? 1));
  const score = Math.max(0, Math.round(stats.score ?? 0));

  const grade = delivered >= 4 && losses === 0 ? "S"
    : delivered >= 3 ? "A"
      : delivered >= 2 ? "B"
        : delivered >= 1 ? "C"
          : nodes >= 5 ? "D" : "E";

  const strength = bestCombo >= 7
    ? `Combo control: x${bestCombo} best combo.`
    : nearMisses >= 4
      ? `Risk control: ${nearMisses} near misses without stopping.`
      : delivered >= 2
        ? `Delivery: ${delivered} routes completed.`
        : `Node hunting: ${nodes} signal nodes hit.`;

  let weakness;
  let tip;
  if (losses > 0) {
    weakness = `Packet loss: ${losses} integrity ${losses === 1 ? "hit" : "hits"}.`;
    tip = "Next run, take the wide line around black holes. Combo is worthless after a break.";
  } else if (congestionSeconds >= 6) {
    weakness = `Congestion: ${congestionSeconds.toFixed(1)} seconds crawling.`;
    tip = "Next run, skim the edge for near misses instead of crossing the pink core.";
  } else if (jitterSeconds >= 5) {
    weakness = `Jitter: ${jitterSeconds.toFixed(1)} seconds pushed off line.`;
    tip = "Next run, enter jitter with speed and steer for the exit, not the centre.";
  } else if (delivered === 0) {
    weakness = "Delivery: no route reached the server.";
    tip = "Next run, finish the five nodes first. Score follows delivery.";
  } else {
    weakness = "No major fault. The route stayed clean.";
    tip = "Next run, chase near misses earlier to raise combo before delivery.";
  }

  return { grade, score, delivered, nodes, nearMisses, losses, bestCombo, strength, weakness, tip };
}

export function ghostAt(samples = [], time = 0) {
  const clean = samples.filter((sample) => Number.isFinite(sample?.t) && Number.isFinite(sample?.x) && Number.isFinite(sample?.y));
  if (!clean.length) return null;
  if (time <= clean[0].t) return { ...clean[0] };
  const last = clean.at(-1);
  if (time >= last.t) return { ...last };
  const nextIndex = clean.findIndex((sample) => sample.t >= time);
  const next = clean[nextIndex];
  const previous = clean[nextIndex - 1];
  if ((previous.route ?? 1) !== (next.route ?? 1)) return { ...previous, t: time };
  const span = Math.max(0.001, next.t - previous.t);
  const ratio = clamp((time - previous.t) / span, 0, 1);
  return {
    t: time,
    x: previous.x + (next.x - previous.x) * ratio,
    y: previous.y + (next.y - previous.y) * ratio,
    score: Math.round((previous.score ?? 0) + ((next.score ?? 0) - (previous.score ?? 0)) * ratio),
    route: ratio < 0.5 ? (previous.route ?? 1) : (next.route ?? 1),
  };
}

export function ghostGateTime(samples = [], route = 1) {
  const clean = samples.filter((sample) => Number.isFinite(sample?.t));
  const next = clean.find((sample) => (sample.route ?? 1) > route);
  return next ? next.t : null;
}

export function gateSplit(samples = [], route = 1, playerTime = 0) {
  const ghostTime = ghostGateTime(samples, route);
  if (ghostTime === null || !Number.isFinite(playerTime)) return null;
  const delta = ghostTime - playerTime;
  const label = Math.abs(delta) < 0.05
    ? `Gate ${route}: level with ghost`
    : delta > 0
      ? `Gate ${route}: ${delta.toFixed(1)}s ahead of ghost`
      : `Gate ${route}: ${Math.abs(delta).toFixed(1)}s behind ghost`;
  return { route, ghostTime, playerTime, delta, label };
}

export function ghostDelta(currentScore, ghostScore) {
  const delta = Math.round(currentScore - ghostScore);
  if (delta > 0) return { delta, label: `YOU LEAD +${delta.toLocaleString()}` };
  if (delta < 0) return { delta, label: `GHOST LEADS +${Math.abs(delta).toLocaleString()}` };
  return { delta: 0, label: "LEVEL" };
}

export function ghostRenderState(ghost, point, currentRoute, currentScore) {
  const visibleOnField = Boolean(point && (point.route ?? 1) === currentRoute);
  const delta = point ? ghostDelta(currentScore, point.score) : null;
  const edgePill = point && !visibleOnField
    ? `${ghost.kind === "house" ? "HOUSE" : "CHAMPION"} ${cleanInitials(ghost.initials)} · ROUTE ${point.route ?? 1} · ${delta.label}`
    : null;
  return { visibleOnField, delta, edgePill };
}

export function raceProgress(route = 1, nodesTaken = 0, x = 74) {
  const safeRoute = Math.max(1, Math.round(route || 1));
  const nodePart = clamp(Math.round(nodesTaken || 0), 0, 5) / 5;
  const xPart = clamp((Number(x) - 74) / (906 - 74), 0, 1);
  const withinRoute = clamp(nodePart * 0.72 + xPart * 0.28, 0, 1);
  return clamp(((safeRoute - 1) + withinRoute) / 5, 0, 1);
}

export function shouldReplaceGhost(existing, score, seed) {
  if (!existing || existing.seed !== seed) return true;
  return Math.round(score) > Math.round(existing.score ?? 0);
}

export function routePlan(route) {
  const safeRoute = Math.max(1, Math.round(route || 1));
  const plans = {
    1: { name: "Clean Hop", congestion: 1, jitter: 0, loss: 0, nodeHitbox: 1.45, gateHitbox: 1.30, pinkHitbox: 0.85, jitterHitbox: 0.85, lossCore: 0.65, timeBonus: 10, scoreMultiplier: 1.0, tutorial: true },
    2: { name: "Cross-Traffic", congestion: 2, jitter: 1, loss: 0, nodeHitbox: 1.35, gateHitbox: 1.25, pinkHitbox: 0.90, jitterHitbox: 0.85, lossCore: 0.65, timeBonus: 8, scoreMultiplier: 1.5, tutorial: false },
    3: { name: "Packet Loss", congestion: 2, jitter: 2, loss: 1, nodeHitbox: 1.25, gateHitbox: 1.15, pinkHitbox: 0.95, jitterHitbox: 0.90, lossCore: 0.65, timeBonus: 6, scoreMultiplier: 2.0, tutorial: false },
    4: { name: "Drift Corridor", congestion: 3, jitter: 2, loss: 2, nodeHitbox: 1.20, gateHitbox: 1.10, pinkHitbox: 0.95, jitterHitbox: 0.95, lossCore: 0.70, timeBonus: 5, scoreMultiplier: 2.5, tutorial: false },
    5: { name: "Peak Traffic", congestion: 3, jitter: 3, loss: 3, nodeHitbox: 1.15, gateHitbox: 1.05, pinkHitbox: 1.00, jitterHitbox: 0.95, lossCore: 0.75, timeBonus: 4, scoreMultiplier: 3.0, tutorial: false },
  };
  if (plans[safeRoute]) return { route: safeRoute, ...plans[safeRoute] };
  return { route: safeRoute, name: "Peak Traffic+", congestion: 3, jitter: 3, loss: 3, nodeHitbox: 1.15, gateHitbox: 1.05, pinkHitbox: 1.00, jitterHitbox: 0.95, lossCore: 0.75, timeBonus: 3, scoreMultiplier: 3.0 + (safeRoute - 5) * 0.25, tutorial: false, patrolSpeed: 1 + (safeRoute - 5) * 0.10 };
}

export function houseGhost(seed) {
  const points = [
    [0, 74, 270, 0, 1], [3, 190, 270, 100, 1], [6, 335, 190, 300, 1],
    [9, 480, 150, 600, 1], [12, 625, 190, 1000, 1], [15, 770, 270, 1500, 1],
    [18, 906, 270, 2050, 1], [18.01, 74, 270, 2050, 2], [21, 210, 150, 2100, 2], [27, 500, 270, 2200, 2],
    [34, 790, 390, 2325, 2], [40, 906, 270, 2425, 2], [40.01, 74, 270, 2425, 3], [44, 210, 150, 2450, 3],
    [52, 520, 150, 2470, 3], [60, 800, 270, 2490, 3], [68, 906, 270, 2500, 3],
    [68.01, 74, 270, 2500, 4], [76, 210, 150, 2500, 4], [84, 680, 270, 2500, 4], [92, 906, 270, 2500, 4],
  ];
  return {
    seed,
    initials: "HSE",
    kind: "house",
    score: 2500,
    samples: points.map(([t, x, y, score, route]) => ({ t, x, y, score, route })),
  };
}

export function scoreRaceProgress(score = 0, ghostScore = 0, ghostFinalScore = 0) {
  const scale = Math.max(1000, Number(score) || 0, Number(ghostScore) || 0, Number(ghostFinalScore) || 0) * 1.12;
  return clamp((Number(score) || 0) / scale, 0, 1);
}

export function cleanEventSeed(value, fallback = "daily") {
  const cleaned = String(value ?? "").trim().replace(/[^A-Za-z0-9._-]/g, "-").replace(/-+/g, "-").replace(/^-|-$/g, "").slice(0, 40);
  return cleaned || fallback;
}

export function leaderboardCsv(entries = [], seed = "") {
  const rows = [["rank", "initials", "score", "routes_delivered", "seed", "date"]];
  sortLeaderboard(entries).forEach((entry, index) => rows.push([index + 1, entry.initials, entry.score, entry.routes, seed, entry.date ?? ""]));
  return rows.map((row) => row.map((cell) => `"${String(cell).replaceAll('"', '""')}"`).join(",")).join("\n") + "\n";
}

export function teachSteps() {
  return ["Steer cyan packet", "Hit 5 blue nodes", "Gate opens at 5/5", "Race gold ghost score"];
}

export function touchTarget(x, y, pointerType = "mouse") {
  const lift = pointerType === "touch" ? 72 : 0;
  return { x: clamp(Number(x) || 0, 24, 936), y: clamp((Number(y) || 0) - lift, 24, 516), lift };
}

export function challengePayload({ initials = "ACE", score = 0, ghostScore = 0, delivered = 0, grade = "-", weakness = "", seed = "daily" } = {}) {
  const cleanScore = Number.isFinite(score) ? Math.max(0, Math.round(score)) : 0;
  const cleanGhost = Number.isFinite(ghostScore) ? Math.max(0, Math.round(ghostScore)) : 0;
  return {
    v: 1,
    initials: cleanInitials(initials),
    score: cleanScore,
    ghostScore: cleanGhost,
    ghostGap: cleanScore - cleanGhost,
    delivered: Number.isFinite(delivered) ? Math.max(0, Math.round(delivered)) : 0,
    grade: String(grade || "-").slice(0, 2),
    weakness: String(weakness || "").slice(0, 120),
    seed: cleanEventSeed(seed),
  };
}

export function challengeHash(payload) {
  return `#challenge=${encodeURIComponent(JSON.stringify(challengePayload(payload)))}`;
}

export function parseChallengeHash(hash = "") {
  try {
    const raw = new URLSearchParams(String(hash).replace(/^#/, "")).get("challenge");
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed?.v !== 1 || !Number.isFinite(parsed.score) || !Number.isFinite(parsed.ghostScore) || !Number.isFinite(parsed.delivered)) return null;
    return challengePayload(parsed);
  } catch { return null; }
}
