import {
  addLeaderboardEntry,
  challengeHash,
  challengePayload,
  challengeText,
  cleanEventSeed,
  clamp,
  cleanInitials,
  deliveryScore,
  distance,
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
  resultTitle,
  routePlan,
  routeForecast,
  seededRandom,
  shouldReplaceGhost,
  sortLeaderboard,
  touchTarget,
} from "./logic.mjs";
import qrcode from "./qrcode.mjs";

const WIDTH = 960;
const HEIGHT = 540;
const LEGACY_STORAGE_KEY = "ping9.leaderboard.v1";
const GHOST_KEY = "ping9.ghost.v1";
const CHANNEL_NAME = "ping9-leaderboard";

const canvas = document.querySelector("#game");
const ctx = canvas.getContext("2d");
const scoreEl = document.querySelector("#score");
const timeEl = document.querySelector("#time");
const comboEl = document.querySelector("#combo");
const routeEl = document.querySelector("#route");
const integrityEl = document.querySelector("#integrity");
const ghostStatusEl = document.querySelector("#ghost-status");
const ghostTitleEl = document.querySelector("#ghost-title");
const microKeyEl = document.querySelector("#micro-key");
const statusEl = document.querySelector("#status");
const overlay = document.querySelector("#overlay");
const overlayKicker = document.querySelector("#overlay-kicker");
const overlayTitle = document.querySelector("#overlay-title");
const overlayCopy = document.querySelector("#overlay-copy");
const startButton = document.querySelector("#start-button");
const pauseButton = document.querySelector("#pause-button");
const soundButton = document.querySelector("#sound-button");
const scoreForm = document.querySelector("#score-form");
const initialsInput = document.querySelector("#initials");
const leaderboardEl = document.querySelector("#leaderboard");
const boardEmpty = document.querySelector("#board-empty");
const clearBoardButton = document.querySelector("#clear-board");
const resultActions = document.querySelector("#result-actions");
const shareButton = document.querySelector("#share-button");
const cardButton = document.querySelector("#card-button");
const nextButton = document.querySelector("#next-button");
const fullscreenButton = document.querySelector("#fullscreen-button");
const championEl = document.querySelector("#champion");
const ghostLabel = document.querySelector("#ghost-label");
const seedLabel = document.querySelector("#seed-label");
const lagReportEl = document.querySelector("#lag-report");
const reportTitle = document.querySelector("#report-title");
const reportStrength = document.querySelector("#report-strength");
const reportWeakness = document.querySelector("#report-weakness");
const reportTip = document.querySelector("#report-tip");
const forecastTitle = document.querySelector("#forecast-title");
const forecastDetail = document.querySelector("#forecast-detail");
const forecastAdvice = document.querySelector("#forecast-advice");
const boardLink = document.querySelector("#board-link");
const kioskLink = document.querySelector("#kiosk-link");
const duelPlayerEl = document.querySelector("#duel-player");
const duelGhostNameEl = document.querySelector("#duel-ghost-name");
const duelGhostEl = document.querySelector("#duel-ghost");
const duelGapEl = document.querySelector("#duel-gap");
const duelPlayerBar = document.querySelector("#duel-player-bar");
const duelGhostBar = document.querySelector("#duel-ghost-bar");
const duelVerdictEl = document.querySelector("#duel-verdict");
const duelSplitEl = document.querySelector("#duel-split");
const racePlayerEl = document.querySelector("#race-player");
const raceGhostEl = document.querySelector("#race-ghost");
const staffButton = document.querySelector("#staff-button");
const operatorPanel = document.querySelector("#operator-panel");
const operatorStatus = document.querySelector("#operator-status");
const eventSeedInput = document.querySelector("#event-seed");
const applySeedButton = document.querySelector("#apply-seed");
const exportCsvButton = document.querySelector("#export-csv");
const wakeLockButton = document.querySelector("#wake-lock");
const qrCard = document.querySelector("#qr-card");
const qrCanvas = document.querySelector("#qr-canvas");
const qrSummary = document.querySelector("#qr-summary");
let wakeLock = null;

const params = new URLSearchParams(location.search);
const today = new Date();
const dailySeed = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
const boothSeed = cleanEventSeed(params.get("seed") || dailySeed, dailySeed);
seedLabel.textContent = `Fair route seed: ${boothSeed}. Every player gets the same routes. Each Route is a harder Level.`;
const STORAGE_KEY = leaderboardKey(boothSeed);
boardLink.href = `?board=1&seed=${encodeURIComponent(boothSeed)}`;
kioskLink.href = `?kiosk=1&seed=${encodeURIComponent(boothSeed)}`;
const duelChannel = "BroadcastChannel" in window ? new BroadcastChannel(CHANNEL_NAME) : null;

if (params.get("board") === "1") document.body.classList.add("board-mode");
if (params.get("kiosk") === "1") document.body.classList.add("kiosk-mode");

const keys = new Set();
const pointer = { x: 180, y: HEIGHT / 2, active: false };
let audioContext = null;
let soundOn = true;
let lastFrame = performance.now();
let attractTime = 0;
let canvasScale = 1;
let lastDuelBroadcastAt = 0;

const state = {
  mode: "attract",
  score: 0,
  timeLeft: 60,
  combo: 1,
  route: 1,
  integrity: 3,
  delivered: 0,
  nodes: [],
  hazards: [],
  jitterZones: [],
  holes: [],
  particles: [],
  floaters: [],
  pulses: [],
  shockwaves: [],
  shakeUntil: 0,
  glitchUntil: 0,
  inCongestion: false,
  lastPulseSecond: -1,
  lastHumAt: 0,
  packet: freshPacket(),
  invulnerableUntil: 0,
  messageUntil: 0,
  savedScore: false,
  bestCombo: 1,
  finishedAt: 0,
  resultRank: null,
  resultTitle: "",
  stats: freshStats(),
  report: null,
  forecast: null,
  runTime: 0,
  lastGhostSampleAt: -1,
  recording: [],
  ghost: null,
  ghostPoint: null,
  lastGhostDelta: 0,
  routeStartedAt: 0,
  clearArmedUntil: 0,
  plan: routePlan(1),
  gateUnlockedAt: 0,
  lastInputAt: performance.now(),
  lastSplit: null,
};

function freshStats() {
  return { nodes: 0, nearMisses: 0, losses: 0, congestionSeconds: 0, jitterSeconds: 0 };
}

function freshPacket() {
  return { x: 74, y: HEIGHT / 2, vx: 0, vy: 0, radius: 15, trail: [] };
}

let routeRandom = seededRandom(`${boothSeed}:1`);

function randomBetween(min, max) {
  return min + routeRandom() * (max - min);
}

function makeRoute(route) {
  routeRandom = seededRandom(`${boothSeed}:${route}`);
  const plan = routePlan(route);
  state.plan = plan;
  const patterns = {
    1: [[190,270],[335,190],[480,150],[625,190],[770,270]],
    2: [[210,150],[360,390],[500,270],[650,150],[790,390]],
    3: [[210,150],[360,390],[520,150],[670,390],[800,270]],
    4: [[190,110],[360,270],[520,430],[680,270],[810,110]],
    5: [[200,390],[350,150],[500,270],[650,110],[800,390]],
  };
  const pattern = patterns[Math.min(route,5)];
  state.nodes = pattern.map(([x,y]) => ({ x: x + (route===1?0:randomBetween(-18,18)), y: y + (route===1?0:randomBetween(-18,18)), radius:17, taken:false }));
  const hazardSpots = [[480,355],[430,270],[570,270],[300,270],[650,270]];
  state.hazards = Array.from({length:plan.congestion},(_,i)=>{const [x,y]=hazardSpots[i%hazardSpots.length];return {x,y,baseX:x,baseY:y,radius:route===1?42:randomBetween(38,54),amp:route>=5&&i===0?55:0,speed:(plan.patrolSpeed??1)*0.7,phase:randomBetween(0,Math.PI*2),nearMissAwarded:false,nearMissArmed:false,nearMissHit:false};});
  const jitterSpots=[[500,270],[350,270],[650,270]];
  state.jitterZones=Array.from({length:plan.jitter},(_,i)=>{const [x,y]=jitterSpots[i%jitterSpots.length];return {x,y,radius:78,phase:i*1.7};});
  const holeSpots=[[500,270],[650,150],[350,390]];
  state.holes=Array.from({length:plan.loss},(_,i)=>{const [x,y]=holeSpots[i%holeSpots.length];return {x,y,baseX:x,baseY:y,radius:29,amp:(route===4&&i===1)||route>=5?42:0,speed:(plan.patrolSpeed??1)*0.9,phase:i*2.1};});
  state.packet=freshPacket();
  state.routeStartedAt=state.runTime;
  state.gateUnlockedAt=0;
  pointer.x=180; pointer.y=HEIGHT/2;
}

function loadGhost() {
  try {
    const ghost = JSON.parse(localStorage.getItem(GHOST_KEY) ?? "null");
    if (!ghost || ghost.seed !== boothSeed || !Array.isArray(ghost.samples) || !ghost.samples.length) return houseGhost(boothSeed);
    return {
      seed: ghost.seed,
      kind: ghost.kind === "house" ? "house" : "champion",
      initials: cleanInitials(ghost.initials),
      score: Math.max(0, Math.round(ghost.score ?? 0)),
      samples: ghost.samples.slice(0, 1800),
    };
  } catch {
    return houseGhost(boothSeed);
  }
}

function renderGhostLabel() {
  const isHouse = state.ghost?.kind === "house";
  ghostTitleEl.textContent = isHouse ? "House Ghost" : "Champion Ghost";
  ghostLabel.textContent = state.ghost
    ? `${isHouse ? "House Ghost" : "Champion Ghost"}: ${state.ghost.initials} · ${state.ghost.score.toLocaleString()} points. ${isHouse ? "Beat it and save initials to become the first Champion Ghost." : "Race it on this seed."}`
    : "No Champion Ghost yet. Finish a run and save initials to set one.";
}

function refreshGhost() {
  state.ghost = loadGhost();
  state.ghostPoint = state.ghost ? ghostAt(state.ghost.samples, state.runTime) : null;
  renderGhostLabel();
  renderLeaderboard();
  updateGhostStatus();
}

function updateGhostStatus() {
  if (!state.ghost) {
    ghostStatusEl.textContent = "SET IT";
    ghostStatusEl.style.color = "var(--amber)";
    return;
  }
  const point = ghostAt(state.ghost.samples, state.runTime);
  state.ghostPoint = point;
  const race = ghostDelta(state.score, point?.score ?? state.ghost.score);
  if (state.mode === "playing" && state.lastGhostDelta < 0 && race.delta >= 0) playTone(1046, 0.09, "sine", 0.045);
  state.lastGhostDelta = race.delta;
  ghostStatusEl.textContent = race.label;
  ghostStatusEl.style.color = race.delta > 0 ? "var(--cyan)" : race.delta < 0 ? "var(--amber)" : "var(--text)";
}

function markInput() {
  state.lastInputAt = performance.now();
}

function duelSnapshot() {
  const point = state.ghost ? ghostAt(state.ghost.samples, state.runTime) : null;
  const ghostScore = point?.score ?? state.ghost?.score ?? 0;
  const delta = state.score - ghostScore;
  return {
    seed: boothSeed,
    mode: state.mode,
    score: state.score,
    route: state.route,
    delivered: state.delivered,
    timeLeft: Math.max(0, Math.ceil(state.timeLeft)),
    ghostKind: state.ghost?.kind ?? "house",
    ghostInitials: state.ghost?.initials ?? "HOUSE",
    ghostScore,
    ghostRoute: point?.route ?? state.route,
    delta,
    verdict: ghostDelta(state.score, ghostScore).label,
    playerProgress: scoreRaceProgress(state.score, ghostScore, state.ghost?.score ?? 0),
    ghostProgress: scoreRaceProgress(ghostScore, state.score, state.ghost?.score ?? 0),
    split: state.lastSplit?.label ?? "",
  };
}

function renderDuel(duel = duelSnapshot()) {
  if (!duel || duel.seed !== boothSeed) return;
  const total = Math.max(1, duel.score + duel.ghostScore);
  duelPlayerEl.textContent = `${duel.score.toLocaleString()} · Route ${duel.route} · ${duel.timeLeft}s`;
  duelGhostNameEl.textContent = `${duel.ghostKind === "house" ? "House" : "Champion"} ${duel.ghostInitials}`;
  duelGhostEl.textContent = `${duel.ghostScore.toLocaleString()} · Route ${duel.ghostRoute}`;
  duelPlayerBar.style.width = `${Math.round((duel.score / total) * 100)}%`;
  duelGhostBar.style.width = `${Math.round((duel.ghostScore / total) * 100)}%`;
  duelVerdictEl.textContent = duel.mode === "attract" ? "BEAT THE GOLD GHOST" : duel.verdict;
  duelVerdictEl.style.color = duel.delta > 0 ? "var(--cyan)" : duel.delta < 0 ? "var(--amber)" : "var(--text)";
  racePlayerEl.style.left = `${Math.round((duel.playerProgress ?? 0) * 100)}%`;
  raceGhostEl.style.left = `${Math.round((duel.ghostProgress ?? 0) * 100)}%`;
  duelGapEl.textContent = duel.mode === "attract"
    ? "Start a run. The crowd watches the gap here."
    : duel.delta > 0 ? `Player ahead by ${duel.delta.toLocaleString()}` : duel.delta < 0 ? `Ghost ahead by ${Math.abs(duel.delta).toLocaleString()}` : "Level with the ghost";
  duelSplitEl.textContent = duel.split ? `LAST GATE · ${duel.split}` : "";
}

function broadcastDuel(force = false) {
  const now = performance.now();
  const duel = duelSnapshot();
  renderDuel(duel);
  if (!duelChannel || (!force && now - lastDuelBroadcastAt < 120)) return;
  lastDuelBroadcastAt = now;
  duelChannel.postMessage({ type: "duel", duel });
}

function resizeCanvas() {
  const rect = canvas.getBoundingClientRect();
  const dpr = clamp(window.devicePixelRatio || 1, 1, 2);
  canvasScale = Math.max(1, Math.min(2, (rect.width / WIDTH) * dpr));
  canvas.width = Math.round(WIDTH * canvasScale);
  canvas.height = Math.round(HEIGHT * canvasScale);
}

function recordGhostSample(force = false) {
  if (!force && state.runTime - state.lastGhostSampleAt < 0.1) return;
  if (state.recording.length >= 1800) return;
  state.lastGhostSampleAt = state.runTime;
  state.recording.push({
    t: Number(state.runTime.toFixed(3)),
    x: Math.round(state.packet.x),
    y: Math.round(state.packet.y),
    score: state.score,
    route: state.route,
  });
}

function updateForecast() {
  state.forecast = routeForecast(state.route, state.hazards, state.jitterZones, state.holes);
  forecastTitle.textContent = `Route ${state.forecast.route} ${state.forecast.name} · ${state.forecast.risk} risk`;
  forecastDetail.textContent = `Par ${state.forecast.parScore.toLocaleString()} · ${state.forecast.congestion} congestion · ${state.forecast.jitter} jitter · ${state.forecast.loss} loss · +${state.forecast.timeBonus}s · ${state.forecast.scoreMultiplier.toFixed(1)}x score`;
  forecastAdvice.textContent = state.forecast.advice;
  return state.forecast;
}

function resetGame() {
  markInput();
  initialsInput.value = "";
  state.lastSplit = null;
  state.mode = "playing";
  state.score = 0;
  state.timeLeft = 60;
  state.combo = 1;
  state.route = 1;
  state.integrity = 3;
  state.delivered = 0;
  state.particles = [];
  state.floaters = [];
  state.invulnerableUntil = 0;
  state.savedScore = false;
  state.bestCombo = 1;
  state.finishedAt = 0;
  state.resultRank = null;
  state.resultTitle = "";
  state.stats = freshStats();
  state.report = null;
  state.runTime = 0;
  state.lastGhostSampleAt = -1;
  state.recording = [];
  state.pulses = [];
  state.shockwaves = [];
  state.lastPulseSecond = -1;
  state.lastGhostDelta = 0;
  makeRoute(1);
  refreshGhost();
  recordGhostSample(true);
  const forecast = updateForecast();
  overlay.hidden = true;
  overlay.classList.remove("finished");
  scoreForm.hidden = true;
  resultActions.hidden = true;
  lagReportEl.hidden = true;
  qrCard.hidden = true;
  microKeyEl.hidden = true;
  document.querySelector("#teach-steps").hidden = true;
  startButton.textContent = "Start run";
  const champion = loadLeaderboard()[0];
  setStatus(state.ghost
    ? `Route 1 tutorial: follow the blue arc, hit 5 nodes, enter the green gate. Race the ${state.ghost.kind === "house" ? "House" : "Champion"} Ghost.`
    : champion
      ? `Route 1 forecast: ${forecast.risk} risk, par ${forecast.parScore.toLocaleString()}. Beat ${champion.initials} on ${champion.score.toLocaleString()}.`
      : `Route 1 forecast: ${forecast.risk} risk, par ${forecast.parScore.toLocaleString()}. Set the first Champion Ghost.`);
  ensureAudio();
  playTone(523, 0.08, "sine", 0.05);
  window.setTimeout(() => playTone(784, 0.1, "sine", 0.05), 80);
  updateHud();
  broadcastDuel(true);
}

function finishGame(reason) {
  if (state.mode === "finished") return;
  recordGhostSample(true);
  state.mode = "finished";
  state.finishedAt = performance.now();
  state.lastInputAt = state.finishedAt;
  initialsInput.value = "";
  state.resultRank = rankForScore(loadLeaderboard(), state.score);
  state.resultTitle = resultTitle(state.score, state.delivered, state.bestCombo);
  state.report = lagReport({
    score: state.score,
    delivered: state.delivered,
    bestCombo: state.bestCombo,
    ...state.stats,
  });
  reportTitle.textContent = `Lag report · Grade ${state.report.grade}`;
  reportStrength.textContent = `Strength: ${state.report.strength}`;
  reportWeakness.textContent = `Weakness: ${state.report.weakness}`;
  reportTip.textContent = state.report.tip;
  lagReportEl.hidden = false;
  drawQrChallenge();
  microKeyEl.hidden = true;
  document.querySelector("#teach-steps").hidden = true;
  overlay.hidden = false;
  overlay.classList.add("finished");
  const beatGhost = state.score > (state.ghost?.score ?? 0);
  overlayKicker.textContent = beatGhost ? "YOU BEAT THE GHOST" : `${state.resultTitle} · Rank #${state.resultRank} on this booth`;
  overlayTitle.textContent = `${state.score.toLocaleString()} points`;
  overlayCopy.textContent = `You delivered ${state.delivered} ${state.delivered === 1 ? "route" : "routes"}, reached route ${state.route}, and hit x${state.bestCombo} combo. Save your initials, share the challenge, or hand over to the next fan.`;
  scoreForm.hidden = state.savedScore;
  resultActions.hidden = false;
  startButton.textContent = "Play again";
  updateGhostStatus();
  setStatus(shouldReplaceGhost(state.ghost, state.score, boothSeed)
    ? "Champion Ghost ready. Save your initials to set it for the next player."
    : "Run finished. Save your score, share your card, or press Space for an instant restart.");
  playTone(reason === "integrity" ? 160 : 440, 0.22, "triangle", 0.06);
  window.setTimeout(() => initialsInput.focus(), 50);
  updateHud();
  broadcastDuel(true);
}

function setStatus(message, holdSeconds = 0) {
  statusEl.textContent = message;
  state.messageUntil = holdSeconds ? performance.now() + holdSeconds * 1000 : 0;
}

function updateHud() {
  scoreEl.textContent = state.score.toLocaleString();
  timeEl.textContent = Math.max(0, Math.ceil(state.timeLeft));
  comboEl.textContent = `x${state.combo}`;
  routeEl.textContent = state.route;
  integrityEl.textContent = "●".repeat(state.integrity) + "○".repeat(3 - state.integrity);
  integrityEl.setAttribute("aria-label", `${state.integrity} integrity points`);
  pauseButton.textContent = state.mode === "paused" ? "Resume" : "Pause";
}

function ensureAudio() {
  if (!soundOn || audioContext) return;
  const AudioCtor = window.AudioContext || window.webkitAudioContext;
  if (AudioCtor) audioContext = new AudioCtor();
}

function playTone(frequency, duration = 0.08, type = "sine", volume = 0.04) {
  if (!soundOn) return;
  ensureAudio();
  if (!audioContext) return;
  if (audioContext.state === "suspended") audioContext.resume();
  const oscillator = audioContext.createOscillator();
  const gain = audioContext.createGain();
  oscillator.type = type;
  oscillator.frequency.value = frequency;
  gain.gain.setValueAtTime(volume, audioContext.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.0001, audioContext.currentTime + duration);
  oscillator.connect(gain).connect(audioContext.destination);
  oscillator.start();
  oscillator.stop(audioContext.currentTime + duration);
}

function burst(x, y, color, count = 18) {
  for (let i = 0; i < count; i += 1) {
    const angle = Math.random() * Math.PI * 2;
    const speed = randomBetween(35, 170);
    state.particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: randomBetween(0.35, 0.8),
      maxLife: 0.8,
      color,
      radius: randomBetween(2, 5),
    });
  }
}

function floater(x, y, text, color = "#fbbf24", life = 1) {
  state.floaters.push({ x, y, text, color, life });
}

function updatePlaying(dt, now) {
  state.runTime += dt;
  state.timeLeft -= dt;
  if (state.timeLeft <= 0) {
    state.timeLeft = 0;
    finishGame("time");
    return;
  }

  const packet = state.packet;
  let ax = 0;
  let ay = 0;

  if (pointer.active) {
    const dx = pointer.x - packet.x;
    const dy = pointer.y - packet.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 8) {
      const strength = clamp(dist / 150, 0.25, 1) * 980;
      ax += (dx / dist) * strength;
      ay += (dy / dist) * strength;
    }
  }

  const keyForce = 900;
  if (keys.has("arrowleft") || keys.has("a")) ax -= keyForce;
  if (keys.has("arrowright") || keys.has("d")) ax += keyForce;
  if (keys.has("arrowup") || keys.has("w")) ay -= keyForce;
  if (keys.has("arrowdown") || keys.has("s")) ay += keyForce;

  let inCongestion = false;
  const routeElapsed = state.runTime - state.routeStartedAt;
  for (const hazard of state.hazards) {
    hazard.x = hazard.baseX + Math.sin(routeElapsed * hazard.speed + hazard.phase) * hazard.amp;
    hazard.y = hazard.baseY + Math.cos(routeElapsed * hazard.speed * 0.8 + hazard.phase) * hazard.amp * 0.45;
    const dist = distance(packet, hazard);
    const hitRadius = hazard.radius * state.plan.pinkHitbox + packet.radius;
    if (dist < hitRadius) inCongestion = true;
    if (nearMissStep(hazard, dist, hitRadius)) {
      state.stats.nearMisses += 1;
      const points = 25 * state.combo;
      state.score += points;
      floater(packet.x, packet.y - 28, `NEAR MISS +${points}`, "#f472b6");
      playTone(880, 0.06, "square", 0.025);
    }
  }

  let inJitter = false;
  for (const zone of state.jitterZones) {
    if (distance(packet, zone) < zone.radius * state.plan.jitterHitbox) {
      inJitter = true;
      ax += Math.sin(routeElapsed * 10 + zone.phase) * 620;
      ay += Math.cos(routeElapsed * 8.5 + zone.phase) * 620;
      if (performance.now() > state.messageUntil) setStatus("Jitter storm. It is pushing your packet off line.", 0.8);
    }
  }

  state.inCongestion = inCongestion;
  if (inCongestion) {
    state.stats.congestionSeconds += dt;
    if (now - state.lastHumAt > 420) { state.lastHumAt = now; playTone(82, 0.28, "triangle", 0.025); }
  }
  if (state.timeLeft <= 10.5 && state.timeLeft > 0) {
    const pulseSecond = Math.ceil(state.timeLeft);
    if (pulseSecond !== state.lastPulseSecond) { state.lastPulseSecond = pulseSecond; playTone(196, 0.09, "sine", 0.035); }
  }
  if (inJitter) state.stats.jitterSeconds += dt;

  packet.vx += ax * dt;
  packet.vy += ay * dt;
  const damping = Math.pow(inCongestion ? 0.035 : 0.18, dt);
  packet.vx *= damping;
  packet.vy *= damping;

  const maxSpeed = inCongestion ? 145 : 430;
  const speed = Math.hypot(packet.vx, packet.vy);
  if (speed > maxSpeed) {
    packet.vx = (packet.vx / speed) * maxSpeed;
    packet.vy = (packet.vy / speed) * maxSpeed;
  }

  packet.x = clamp(packet.x + packet.vx * dt, 28, WIDTH - 28);
  packet.y = clamp(packet.y + packet.vy * dt, 28, HEIGHT - 28);
  packet.trail.unshift({ x: packet.x, y: packet.y });
  packet.trail = packet.trail.slice(0, 24);

  if (inCongestion && performance.now() > state.messageUntil) {
    setStatus("Congestion. Your packet is crawling.", 0.8);
  }

  for (const node of state.nodes) {
    if (!node.taken && distance(packet, node) < node.radius * state.plan.nodeHitbox + packet.radius) {
      node.taken = true;
      state.stats.nodes += 1;
      const points = Math.round(nodeScore(state.combo) * state.plan.scoreMultiplier);
      state.score += points;
      floater(node.x, node.y - 30, `+${points}`, "#22d3ee");
      burst(node.x, node.y, "#22d3ee", 16);
      state.pulses.push({ x: node.x, y: node.y, startedAt: now });
      state.combo = Math.min(9, state.combo + 1);
      state.bestCombo = Math.max(state.bestCombo, state.combo);
      playTone([523, 587, 659, 784, 880, 1047, 1175, 1319, 1568][state.combo - 1] ?? 880, 0.08, "sine", 0.045);
      const remaining = state.nodes.filter((item) => !item.taken).length;
      if (!remaining) {
        state.gateUnlockedAt = now;
        floater(WIDTH - 150, HEIGHT / 2 - 125, "GATE OPEN!", "#34d399");
        burst(WIDTH - 54, HEIGHT / 2, "#34d399", 34);
        state.shockwaves.push({ x: WIDTH - 54, y: HEIGHT / 2, startedAt: now, color: "#34d399" });
      }
      setStatus(remaining ? `${5 - remaining}/5 nodes. Follow the circuit to the gate.` : "GATE OPEN. Deliver to the server.", 1.2);
    }
  }

  for (const hole of state.holes) {
    hole.x = hole.baseX + Math.sin(routeElapsed * hole.speed + hole.phase) * hole.amp;
    hole.y = hole.baseY + Math.cos(routeElapsed * hole.speed + hole.phase) * hole.amp * 0.6;
  }
  if (now > state.invulnerableUntil) {
    for (const hole of state.holes) {
      if (distance(packet, hole) < hole.radius * state.plan.lossCore + packet.radius * 0.45) {
        state.integrity -= 1;
        state.stats.losses += 1;
        state.combo = 1;
        state.timeLeft = Math.max(0, state.timeLeft - 3);
        burst(packet.x, packet.y, "#f472b6", 30);
        state.shakeUntil = now + 180;
        state.glitchUntil = now + 180;
        floater(packet.x, packet.y - 34, "PACKET LOSS", "#f472b6");
        playTone(130, 0.2, "sawtooth", 0.055);
        if (state.integrity <= 0) {
          finishGame("integrity");
          return;
        }
        const dx = packet.x - hole.x;
        const dy = packet.y - hole.y;
        const len = Math.max(1, Math.hypot(dx, dy));
        packet.vx = (dx / len) * 360;
        packet.vy = (dy / len) * 360;
        state.invulnerableUntil = now + 800;
        setStatus(`Packet loss. -3 seconds. Integrity ${state.integrity} of 3.`, 1.6);
        break;
      }
    }
  }

  const allNodesTaken = state.nodes.every((node) => node.taken);
  if (packet.x > WIDTH - 58 - (state.plan.gateHitbox - 1) * 60 && Math.abs(packet.y - HEIGHT / 2) < 92 * state.plan.gateHitbox) {
    if (allNodesTaken) {
      const points = Math.round(deliveryScore(state.route, state.timeLeft, state.integrity) * state.plan.scoreMultiplier);
      state.score += points;
      state.delivered += 1;
      const bonus = state.plan.timeBonus;
      state.timeLeft = Math.min(90, state.timeLeft + bonus);
      burst(WIDTH - 54, HEIGHT / 2, "#34d399", 42);
      state.shockwaves.push({ x: WIDTH - 54, y: HEIGHT / 2, startedAt: now, color: "#34d399" });
      const deliverySeconds = Math.max(0, state.runTime - state.routeStartedAt);
      state.lastSplit = gateSplit(state.ghost?.samples ?? [], state.route, state.runTime);
      floater(WIDTH - 150, HEIGHT / 2 - 90, `DELIVERED +${points} · ${deliverySeconds.toFixed(1)}s`, "#34d399", 2.2);
      if (state.lastSplit) floater(WIDTH - 150, HEIGHT / 2 - 58, state.lastSplit.label, "#fde68a", 2.4);
      [523, 659, 784, 1047].forEach((freq, i) => window.setTimeout(() => playTone(freq, 0.14, "sine", 0.045), i * 70));
      state.route += 1;
      makeRoute(state.route);
      recordGhostSample(true);
      const forecast = updateForecast();
      setStatus(`Delivered in ${deliverySeconds.toFixed(1)} seconds. ${state.lastSplit ? `${state.lastSplit.label}. ` : ""}+${bonus} seconds. Route ${state.route} ${forecast.name}: ${forecast.risk} risk, par ${forecast.parScore.toLocaleString()}.`, 2.6);
    } else if (performance.now() > state.messageUntil) {
      const remaining = state.nodes.filter((node) => !node.taken).length;
      setStatus(`Server locked. Hit ${remaining} more signal ${remaining === 1 ? "node" : "nodes"}.`, 1.2);
      playTone(220, 0.08, "square", 0.03);
    }
  }

  recordGhostSample();
  updateGhostStatus();
  updateEffects(dt);
  updateHud();
  broadcastDuel();
}

function updateEffects(dt) {
  for (const particle of state.particles) {
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.vx *= Math.pow(0.08, dt);
    particle.vy *= Math.pow(0.08, dt);
    particle.life -= dt;
  }
  state.particles = state.particles.filter((particle) => particle.life > 0);

  for (const item of state.floaters) {
    item.y -= 42 * dt;
    item.life -= dt;
  }
  state.floaters = state.floaters.filter((item) => item.life > 0);
}

function updateAttract(dt) {
  attractTime += dt;
  const cycle = attractTime % 5;
  const points = [{ x: 74, y: HEIGHT / 2 }, ...state.nodes, { x: WIDTH - 54, y: HEIGHT / 2 }];
  const segmentFloat = (cycle / 5) * (points.length - 1);
  const segment = Math.min(points.length - 2, Math.floor(segmentFloat));
  const ratio = segmentFloat - segment;
  const from = points[segment];
  const to = points[segment + 1];
  const packet = state.packet;
  packet.x = from.x + (to.x - from.x) * ratio;
  packet.y = from.y + (to.y - from.y) * ratio;
  state.nodes.forEach((node, index) => { node.taken = segment > index; });
  packet.trail.unshift({ x: packet.x, y: packet.y });
  packet.trail = packet.trail.slice(0, 24);
  updateEffects(dt);
}

function drawBackground(now) {
  const gradient = ctx.createLinearGradient(0, 0, WIDTH, HEIGHT);
  gradient.addColorStop(0, "#07102c");
  gradient.addColorStop(0.55, "#050816");
  gradient.addColorStop(1, "#130a2d");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  ctx.strokeStyle = "rgba(56, 189, 248, 0.10)";
  ctx.lineWidth = 1;
  for (let x = 0; x <= WIDTH; x += 48) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, HEIGHT);
    ctx.stroke();
  }
  for (let y = 0; y <= HEIGHT; y += 48) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(WIDTH, y);
    ctx.stroke();
  }

  const pulse = 0.5 + Math.sin(now / 500) * 0.5;
  ctx.fillStyle = `rgba(34, 211, 238, ${0.035 + pulse * 0.025})`;
  ctx.beginPath();
  ctx.arc(WIDTH - 70, HEIGHT / 2, 150 + pulse * 18, 0, Math.PI * 2);
  ctx.fill();
}

function drawRouteGuides() {
  ctx.save();
  ctx.setLineDash([8, 12]);
  ctx.strokeStyle = "rgba(165, 180, 252, 0.28)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(74, HEIGHT / 2);
  for (const node of state.nodes) ctx.lineTo(node.x, node.y);
  ctx.lineTo(WIDTH - 54, HEIGHT / 2);
  ctx.stroke();
  ctx.setLineDash([]);
  for (const node of state.nodes) {
    ctx.strokeStyle = node.taken ? "rgba(52, 211, 153, 0.25)" : "rgba(34, 211, 238, 0.20)";
    ctx.lineWidth = node.taken ? 3 : 1.5;
    ctx.beginPath();
    ctx.moveTo(node.x, node.y);
    ctx.lineTo(WIDTH - 82, HEIGHT / 2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawZones(now) {
  for (const zone of state.jitterZones) {
    const gradient = ctx.createRadialGradient(zone.x, zone.y, 4, zone.x, zone.y, zone.radius);
    gradient.addColorStop(0, "rgba(167, 139, 250, 0.30)");
    gradient.addColorStop(1, "rgba(251, 191, 36, 0)");
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(zone.x, zone.y, zone.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(167, 139, 250, 0.55)";
    ctx.setLineDash([5, 8]);
    ctx.beginPath();
    ctx.arc(zone.x, zone.y, zone.radius * (0.72 + Math.sin(now / 180 + zone.phase) * 0.05), 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    label(zone.x, zone.y + zone.radius + 18, "PUSH", "#c4b5fd", 16);
    ctx.save();
    ctx.strokeStyle = "rgba(167, 139, 250, 0.85)";
    ctx.lineWidth = 2;
    for (let bolt = 0; bolt < 3; bolt += 1) {
      const a = now / 90 + zone.phase + bolt * 2.1;
      ctx.beginPath();
      ctx.moveTo(zone.x + Math.cos(a) * zone.radius * 0.25, zone.y + Math.sin(a) * zone.radius * 0.25);
      ctx.lineTo(zone.x + Math.cos(a + 0.7) * zone.radius * 0.55, zone.y + Math.sin(a + 0.7) * zone.radius * 0.55);
      ctx.lineTo(zone.x + Math.cos(a + 0.25) * zone.radius * 0.82, zone.y + Math.sin(a + 0.25) * zone.radius * 0.82);
      ctx.stroke();
    }
    ctx.restore();
  }

  for (const hazard of state.hazards) {
    const gradient = ctx.createRadialGradient(hazard.x, hazard.y, 4, hazard.x, hazard.y, hazard.radius);
    gradient.addColorStop(0, "rgba(244, 114, 182, 0.42)");
    gradient.addColorStop(0.72, "rgba(168, 85, 247, 0.22)");
    gradient.addColorStop(1, "rgba(168, 85, 247, 0)");
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(hazard.x, hazard.y, hazard.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(244, 114, 182, 0.55)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(hazard.x, hazard.y, hazard.radius * 0.72, now / 700 + hazard.phase, now / 700 + hazard.phase + Math.PI * 1.35);
    ctx.stroke();
    label(hazard.x, hazard.y + hazard.radius + 16, "SLOW", "#f9a8d4", 16);
  }

  for (const hole of state.holes) {
    const pulse = 1 + Math.sin(now / 160 + hole.phase) * 0.08;
    ctx.fillStyle = "#01020a";
    ctx.strokeStyle = "#ff4d5e";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(hole.x, hole.y, hole.radius * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = "rgba(244, 114, 182, 0.45)";
    ctx.beginPath();
    ctx.arc(hole.x, hole.y, hole.radius * 1.45 * pulse, now / 260 + hole.phase, now / 260 + hole.phase + Math.PI * 1.2);
    ctx.stroke();
    const close = distance(state.packet, hole) < hole.radius * 2.4;
    if (close) {
      ctx.strokeStyle = "rgba(251, 113, 133, 0.85)";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(hole.x, hole.y, hole.radius * 1.75 * pulse, 0, Math.PI * 2);
      ctx.stroke();
    }
    label(hole.x, hole.y - 2, "✕", "#fb7185", 26);
    label(hole.x, hole.y + hole.radius + 20, "LOSS", "#ff8a94", 16);
  }
}

function drawNodes(now) {
  state.nodes.forEach((node, index) => {
    const pulse = 1 + Math.sin(now / 190 + index) * 0.08;
    ctx.save();
    ctx.translate(node.x, node.y);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = node.taken ? "rgba(52, 211, 153, 0.24)" : "rgba(34, 211, 238, 0.92)";
    ctx.strokeStyle = node.taken ? "#34d399" : "#a5f3fc";
    ctx.lineWidth = 3;
    const size = node.radius * pulse;
    ctx.beginPath();
    ctx.rect(-size, -size, size * 2, size * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    label(node.x, node.y + 4, node.taken ? "✓" : String(index + 1), node.taken ? "#a7f3d0" : "#03111f", 15);
  });
}

function drawEndpoints(now) {
  ctx.fillStyle = "rgba(15, 23, 42, 0.92)";
  ctx.strokeStyle = "#38bdf8";
  ctx.lineWidth = 3;
  roundRect(24, HEIGHT / 2 - 58, 58, 116, 16);
  ctx.fill();
  ctx.stroke();
  label(53, HEIGHT / 2 - 12, "PC", "#e0f2fe", 18);
  label(53, HEIGHT / 2 + 18, "YOU", "#7dd3fc", 11);

  const unlocked = state.nodes.every((node) => node.taken);
  ctx.fillStyle = unlocked ? "rgba(6, 78, 59, 0.94)" : "rgba(15, 23, 42, 0.94)";
  ctx.strokeStyle = unlocked ? "#34d399" : "#64748b";
  roundRect(WIDTH - 82, HEIGHT / 2 - 92, 58, 184, 18);
  ctx.fill();
  ctx.stroke();
  for (let i = 0; i < 4; i += 1) {
    const y = HEIGHT / 2 - 58 + i * 34;
    ctx.fillStyle = unlocked ? "#34d399" : "#334155";
    ctx.beginPath();
    ctx.arc(WIDTH - 53, y, 6 + Math.sin(now / 180 + i) * 1.2, 0, Math.PI * 2);
    ctx.fill();
  }
  const taken = state.nodes.filter((node) => node.taken).length;
  label(WIDTH - 53, HEIGHT / 2 + 86, unlocked ? "5/5 OPEN" : `${taken}/5 LOCKED`, unlocked ? "#a7f3d0" : "#cbd5e1", 16);
  if (unlocked) {
    const shift = Math.sin(now / 150) * 5;
    label(WIDTH - 118 + shift, HEIGHT / 2, "››", "#34d399", 42);
  }
}

function drawRaceStrip() {
  if (!state.ghost) return;
  const point = state.mode === "attract" ? null : ghostAt(state.ghost.samples, state.runTime);
  const ghostScore = point?.score ?? 0;
  const playerProgress = scoreRaceProgress(state.score, ghostScore, state.ghost.score);
  const ghostProgress = scoreRaceProgress(ghostScore, state.score, state.ghost.score);
  const x0 = 150, x1 = WIDTH - 150, y = 34;
  ctx.save();
  ctx.fillStyle = "rgba(3,7,18,0.78)"; ctx.strokeStyle = "rgba(251,191,36,0.45)"; ctx.lineWidth = 2;
  roundRect(x0 - 18, 12, x1 - x0 + 36, 46, 18); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = "rgba(148,163,184,0.55)"; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke();
  for (let gate = 1; gate <= 5; gate += 1) { const gx = x0 + (x1 - x0) * gate / 5; ctx.strokeStyle = "rgba(52,211,153,0.75)"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(gx, y - 10); ctx.lineTo(gx, y + 10); ctx.stroke(); label(gx, y + 18, `${gate * 20}%`, "#a7f3d0", 10); }
  const px = x0 + (x1 - x0) * playerProgress, gx = x0 + (x1 - x0) * ghostProgress;
  ctx.fillStyle = "#22d3ee"; ctx.beginPath(); ctx.arc(px, y, 13, 0, Math.PI * 2); ctx.fill(); label(px, y + 1, "9", "#03111f", 13);
  ctx.fillStyle = "#fbbf24"; ctx.beginPath(); ctx.arc(gx, y, 13, 0, Math.PI * 2); ctx.fill(); label(gx, y + 1, "G", "#451a03", 13);
  label(x0 - 4, y - 16, "YOU", "#67e8f9", 11); label(x1 + 4, y - 16, "GHOST", "#fde68a", 11);
  ctx.restore();
}

function drawGhost(now) {
  if (!state.ghost) return;
  if (state.mode === "attract") {
    const cycle = attractTime % 5;
    const demoX = 74 + (906 - 74) * Math.max(0, cycle / 5 - 0.08);
    ctx.save(); ctx.globalAlpha = 0.75; ctx.strokeStyle = "#fbbf24"; ctx.fillStyle = "rgba(251,191,36,0.28)"; ctx.lineWidth = 3; ctx.setLineDash([6,5]);
    ctx.beginPath(); ctx.arc(demoX, HEIGHT / 2 + 64, 17, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.setLineDash([]); ctx.restore();
    label(demoX, HEIGHT / 2 + 65, "G", "#fde68a", 14);
    label(demoX, HEIGHT / 2 + 96, "DEMO GHOST", "#fbbf24", 13);
    return;
  }
  const point = ghostAt(state.ghost.samples, state.runTime);
  state.ghostPoint = point;
  const renderState = ghostRenderState(state.ghost, point, state.route, state.score);
  if (!renderState.visibleOnField) {
    if (!renderState.edgePill) return;
    ctx.save();
    ctx.fillStyle = "rgba(69, 26, 3, 0.88)";
    ctx.strokeStyle = "#fbbf24";
    ctx.lineWidth = 2;
    roundRect(WIDTH / 2 - 190, 66, 380, 34, 17);
    ctx.fill(); ctx.stroke();
    ctx.restore();
    label(WIDTH / 2, 83, renderState.edgePill, "#fde68a", 14);
    return;
  }
  ctx.save();
  ctx.globalAlpha = 0.62 + Math.sin(now / 180) * 0.12;
  ctx.shadowColor = "#fbbf24";
  ctx.shadowBlur = 22;
  ctx.fillStyle = "rgba(167, 139, 250, 0.30)";
  ctx.strokeStyle = "#fbbf24";
  ctx.lineWidth = 3;
  ctx.setLineDash([6, 5]);
  ctx.beginPath();
  ctx.arc(point.x, point.y, 17, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
  label(point.x, point.y + 4, state.ghost.initials.slice(0, 1), "#fde68a", 14);
  label(point.x, point.y - 32, `${state.ghost.kind === "house" ? "HOUSE" : "CHAMPION"} ${state.ghost.initials}`, "#fbbf24", 13);
}

function drawLagTether(now) {
  if (!pointer.active || !["playing", "paused"].includes(state.mode)) return;
  const packet = state.packet;
  const dist = Math.hypot(pointer.x - packet.x, pointer.y - packet.y);
  if (dist < 18) return;
  ctx.save();
  ctx.strokeStyle = "rgba(34, 211, 238, 0.78)";
  ctx.lineWidth = 2;
  ctx.setLineDash([4, 7]);
  ctx.lineDashOffset = -now / 28;
  ctx.beginPath(); ctx.moveTo(packet.x, packet.y); ctx.lineTo(pointer.x, pointer.y); ctx.stroke();
  ctx.setLineDash([]);
  ctx.strokeStyle = "#a5f3fc";
  ctx.beginPath(); ctx.arc(pointer.x, pointer.y, 11 + Math.sin(now / 120) * 2, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(pointer.x - 17, pointer.y); ctx.lineTo(pointer.x - 6, pointer.y);
  ctx.moveTo(pointer.x + 6, pointer.y); ctx.lineTo(pointer.x + 17, pointer.y);
  ctx.moveTo(pointer.x, pointer.y - 17); ctx.lineTo(pointer.x, pointer.y - 6);
  ctx.moveTo(pointer.x, pointer.y + 6); ctx.lineTo(pointer.x, pointer.y + 17);
  ctx.stroke();
  label((packet.x + pointer.x) / 2, (packet.y + pointer.y) / 2 - 14, "LAG", "#a5f3fc", 10);
  ctx.restore();
}

function drawKeyboardIntent() {
  if (!(["playing", "paused"].includes(state.mode)) || pointer.active) return;
  const right = keys.has("arrowright") || keys.has("d");
  const left = keys.has("arrowleft") || keys.has("a");
  const down = keys.has("arrowdown") || keys.has("s");
  const up = keys.has("arrowup") || keys.has("w");
  const moveX = Number(right) - Number(left);
  const moveY = Number(down) - Number(up);
  const magnitude = Math.hypot(moveX, moveY);
  if (!magnitude) return;

  const dx = moveX / magnitude;
  const dy = moveY / magnitude;
  const tipX = state.packet.x + dx * 34;
  const tipY = state.packet.y + dy * 34;
  const backX = tipX - dx * 12;
  const backY = tipY - dy * 12;
  ctx.save();
  ctx.strokeStyle = "#22d3ee";
  ctx.lineWidth = 3;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.shadowColor = "#22d3ee";
  ctx.shadowBlur = 10;
  ctx.beginPath();
  ctx.moveTo(backX - dy * 9, backY + dx * 9);
  ctx.lineTo(tipX, tipY);
  ctx.lineTo(backX + dy * 9, backY - dx * 9);
  ctx.stroke();
  ctx.restore();
}

function drawPacket(now) {
  const packet = state.packet;
  packet.trail.forEach((point, index) => {
    const alpha = 0.34 * (1 - index / packet.trail.length);
    ctx.fillStyle = state.inCongestion ? `rgba(244, 114, 182, ${alpha + 0.12})` : `rgba(34, 211, 238, ${alpha})`;
    ctx.beginPath();
    ctx.arc(point.x, point.y, Math.max(2, packet.radius * (1 - index / 30)), 0, Math.PI * 2);
    ctx.fill();
  });

  const invulnerable = now < state.invulnerableUntil && Math.floor(now / 110) % 2 === 0;
  if (now < state.glitchUntil) {
    for (const [dx, color] of [[-7, "rgba(244,114,182,0.55)"], [7, "rgba(34,211,238,0.55)"]]) {
      ctx.fillStyle = color;
      ctx.beginPath(); ctx.arc(packet.x + dx, packet.y, packet.radius, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.save();
  ctx.shadowColor = "#22d3ee";
  ctx.shadowBlur = 28;
  ctx.fillStyle = invulnerable ? "rgba(165, 243, 252, 0.45)" : "#ecfeff";
  ctx.strokeStyle = "#22d3ee";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(packet.x, packet.y, packet.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  label(packet.x, packet.y + 5, "9", "#0369a1", 17);
}

function drawEffects(now = performance.now()) {
  for (const particle of state.particles) {
    ctx.globalAlpha = clamp(particle.life / particle.maxLife, 0, 1);
    ctx.fillStyle = particle.color;
    ctx.beginPath();
    ctx.arc(particle.x, particle.y, particle.radius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  for (const item of state.floaters) {
    ctx.globalAlpha = clamp(item.life, 0, 1);
    label(item.x, item.y, item.text, item.color, 18);
  }
  ctx.globalAlpha = 1;
  state.pulses = state.pulses.filter((pulse) => now - pulse.startedAt < 520);
  for (const pulse of state.pulses) {
    const r = clamp((now - pulse.startedAt) / 520, 0, 1);
    const x = pulse.x + (WIDTH - 82 - pulse.x) * r;
    const y = pulse.y + (HEIGHT / 2 - pulse.y) * r;
    ctx.save(); ctx.shadowColor = "#34d399"; ctx.shadowBlur = 18; ctx.fillStyle = "#a7f3d0";
    ctx.beginPath(); ctx.arc(x, y, 6, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  }
  state.shockwaves = state.shockwaves.filter((wave) => now - wave.startedAt < 650);
  for (const wave of state.shockwaves) {
    const r = clamp((now - wave.startedAt) / 650, 0, 1);
    ctx.save(); ctx.globalAlpha = 1 - r; ctx.strokeStyle = wave.color; ctx.lineWidth = 5 - r * 3;
    ctx.beginPath(); ctx.arc(wave.x, wave.y, 24 + r * 150, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
  }
  if (state.mode === "attract" && attractTime % 5 > 4.15) label(WIDTH - 150, HEIGHT / 2 - 125, "+TIME", "#34d399", 28);
}

function label(x, y, text, color, size = 11) {
  ctx.fillStyle = color;
  ctx.font = `900 ${size}px Inter, system-ui, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, x, y);
}

function roundRect(x, y, width, height, radius) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + width, y, x + width, y + height, radius);
  ctx.arcTo(x + width, y + height, x, y + height, radius);
  ctx.arcTo(x, y + height, x, y, radius);
  ctx.arcTo(x, y, x + width, y, radius);
  ctx.closePath();
}

function draw(now) {
  ctx.setTransform(canvasScale, 0, 0, canvasScale, 0, 0);
  ctx.save();
  if (now < state.shakeUntil) ctx.translate(Math.sin(now / 18) * 6, Math.cos(now / 15) * 4);
  drawBackground(now);
  drawRouteGuides();
  drawZones(now);
  drawEndpoints(now);
  drawNodes(now);
  drawGhost(now);
  drawRaceStrip();
  drawLagTether(now);
  drawPacket(now);
  drawKeyboardIntent();
  drawEffects(now);
  ctx.restore();

  if (state.mode === "paused") {
    ctx.setTransform(canvasScale, 0, 0, canvasScale, 0, 0);
    ctx.fillStyle = "rgba(3, 7, 18, 0.58)";
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    label(WIDTH / 2, HEIGHT / 2, "PAUSED", "#f8fafc", 54);
  }
}

function showAttract() {
  initialsInput.value = "";
  state.lastSplit = null;
  attractTime = 0;
  state.mode = "attract";
  state.score = 0;
  state.timeLeft = 60;
  state.combo = 1;
  state.route = 1;
  state.integrity = 3;
  state.delivered = 0;
  state.bestCombo = 1;
  state.savedScore = false;
  state.stats = freshStats();
  state.report = null;
  state.runTime = 0;
  state.lastGhostSampleAt = -1;
  state.recording = [];
  state.pulses = [];
  state.shockwaves = [];
  state.lastPulseSecond = -1;
  state.lastGhostDelta = 0;
  makeRoute(1);
  refreshGhost();
  updateForecast();
  overlay.hidden = false;
  overlay.classList.remove("finished");
  overlayKicker.textContent = "60 seconds. One packet. No excuses.";
  overlayTitle.textContent = "Beat the lag.";
  overlayCopy.textContent = "Steer packet. Hit 5 blue. Enter green gate. Beat gold ghost.";
  scoreForm.hidden = true;
  resultActions.hidden = true;
  lagReportEl.hidden = true;
  qrCard.hidden = true;
  microKeyEl.hidden = false;
  document.querySelector("#teach-steps").hidden = false;
  startButton.textContent = "Start run";
  const champion = loadLeaderboard()[0];
  setStatus(state.ghost
    ? `Race the ${state.ghost.kind === "house" ? "House" : "Champion"} Ghost ${state.ghost.initials} on ${state.ghost.score.toLocaleString()}. Same fair seed for every player.`
    : champion
      ? `Champion to beat: ${champion.initials} on ${champion.score.toLocaleString()}. Same fair seed for every player.`
      : "Steer cyan packet. Hit 5 blue, gate opens 5/5, race gold ghost. Pink slows, violet pushes, red-black LOSS breaks packet.");
  updateHud();
  broadcastDuel(true);
}

function frame(now) {
  const dt = clamp((now - lastFrame) / 1000, 0, 0.033);
  lastFrame = now;
  if ((state.mode === "finished" || state.mode === "paused") && now - state.lastInputAt > 45000) {
    showAttract();
  }
  if (state.mode === "playing") updatePlaying(dt, now);
  if (state.mode === "attract") updateAttract(dt);
  draw(now);
  requestAnimationFrame(frame);
}

function loadLeaderboard() {
  try {
    return sortLeaderboard(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]"));
  } catch {
    return [];
  }
}

function saveLeaderboard(entries) {
  const sorted = sortLeaderboard(entries);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(sorted));
  renderLeaderboard(sorted);
  duelChannel?.postMessage({ type: "leaderboard", seed: boothSeed, entries: sorted });
}

function renderLeaderboard(entries = loadLeaderboard()) {
  const sorted = sortLeaderboard(entries);
  leaderboardEl.replaceChildren();
  boardEmpty.hidden = sorted.length > 0;
  championEl.textContent = state.ghost?.kind === "house"
    ? `House target to beat: ${state.ghost.initials} · ${state.ghost.score.toLocaleString()} points. Beat it to become Champion Ghost.`
    : state.ghost
      ? `Champion to beat: ${state.ghost.initials} · ${state.ghost.score.toLocaleString()} points`
      : sorted[0]
        ? `Top score: ${sorted[0].initials} · ${sorted[0].score.toLocaleString()} points`
        : "No champion yet. Set the score to beat.";
  entries = sorted;
  for (const entry of entries) {
    const item = document.createElement("li");
    const name = document.createElement("span");
    name.textContent = entry.initials;
    const detail = document.createElement("small");
    detail.textContent = `${entry.routes} delivered ${entry.routes === 1 ? "route" : "routes"}`;
    name.append(detail);
    const score = document.createElement("strong");
    score.textContent = entry.score.toLocaleString();
    item.append(name, score);
    leaderboardEl.append(item);
  }
}

function pointerPosition(event) {
  markInput();
  const rect = canvas.getBoundingClientRect();
  pointer.x = ((event.clientX - rect.left) / rect.width) * WIDTH;
  pointer.y = ((event.clientY - rect.top) / rect.height) * HEIGHT;
  pointer.active = true;
}

canvas.addEventListener("pointermove", pointerPosition);
canvas.addEventListener("pointerdown", (event) => {
  pointerPosition(event);
  canvas.setPointerCapture(event.pointerId);
  if (state.mode === "attract") resetGame();
});
canvas.addEventListener("pointerleave", () => {
  pointer.active = false;
});
overlay.addEventListener("pointerdown", (event) => {
  if (state.mode !== "attract") return;
  if (event.target.closest("button, input, a, form")) return;
  pointerPosition(event);
  resetGame();
});

initialsInput.addEventListener("input", markInput);
document.addEventListener("pointerdown", markInput, true);
window.addEventListener("keydown", (event) => {
  markInput();
  const key = event.key.toLowerCase();
  if (["arrowleft", "arrowright", "arrowup", "arrowdown", "w", "a", "s", "d"].includes(key)) pointer.active = false;
  if (["arrowleft", "arrowright", "arrowup", "arrowdown", " "].includes(key)) event.preventDefault();
  if (key === " ") {
    if (state.mode === "paused") togglePause();
    else if (state.mode === "attract") resetGame();
    else if (state.mode === "finished" && (state.savedScore || !initialsInput.value.trim())) resetGame();
    return;
  }
  if (key === "f" && !event.metaKey && !event.ctrlKey && !event.altKey && document.activeElement !== initialsInput) {
    fullscreenButton.click();
    return;
  }
  if (key === "escape" && document.querySelector(".shell")?.classList.contains("pseudo-fullscreen")) {
    document.querySelector(".shell").classList.remove("pseudo-fullscreen");
    fullscreenButton.textContent = "Fullscreen";
    setStatus("Fullscreen off.", 2);
    return;
  }
  if (key === "p" || key === "escape") togglePause();
  keys.add(key);
});

window.addEventListener("keyup", (event) => keys.delete(event.key.toLowerCase()));
window.addEventListener("blur", () => keys.clear());
document.addEventListener("visibilitychange", () => {
  if (document.hidden && state.mode === "playing") togglePause(true);
});

function togglePause(forcePause = false) {
  markInput();
  if (state.mode === "playing" || forcePause) {
    if (state.mode === "playing") state.mode = "paused";
  } else if (state.mode === "paused") {
    state.mode = "playing";
  }
  updateHud();
  broadcastDuel(true);
}

startButton.addEventListener("click", resetGame);
pauseButton.addEventListener("click", () => togglePause());
soundButton.addEventListener("click", () => {
  soundOn = !soundOn;
  soundButton.textContent = soundOn ? "Sound on" : "Sound off";
  soundButton.setAttribute("aria-pressed", String(soundOn));
  if (soundOn) playTone(660, 0.07, "sine", 0.04);
});

function currentPayload() {
  return challengePayload({
    initials: initialsInput.value || "ACE",
    score: state.score,
    ghostScore: state.ghost?.score ?? 0,
    delivered: state.delivered,
    grade: state.report?.grade ?? "-",
    weakness: state.report?.weakness ?? "",
    seed: boothSeed,
  });
}
function challengeUrl() {
  const payload = currentPayload();
  return `${location.origin}${location.pathname}?seed=${encodeURIComponent(boothSeed)}${challengeHash(payload)}`;
}
function drawQr(canvas, text) {
  const qr = qrcode(0, "M");
  qr.addData(text);
  qr.make();
  const count = qr.getModuleCount();
  const quiet = 4;
  const scale = Math.floor(canvas.width / (count + quiet * 2));
  const size = scale * (count + quiet * 2);
  const offset = Math.floor((canvas.width - size) / 2);
  const context = canvas.getContext("2d");
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = "#050816";
  for (let row = 0; row < count; row += 1) {
    for (let col = 0; col < count; col += 1) {
      if (qr.isDark(row, col)) context.fillRect(offset + (col + quiet) * scale, offset + (row + quiet) * scale, scale, scale);
    }
  }
}
function drawQrChallenge() {
  const payload = currentPayload();
  drawQr(qrCanvas, challengeUrl());
  const gap = payload.ghostGap >= 0 ? `beat final ghost by ${payload.ghostGap.toLocaleString()}` : `final ghost ahead by ${Math.abs(payload.ghostGap).toLocaleString()}`;
  qrSummary.textContent = `${payload.initials} · ${payload.score.toLocaleString()} points · Grade ${payload.grade} · ${gap}. Weakness: ${payload.weakness || "none recorded"}`;
  qrCard.hidden = false;
}
function currentChallenge() {
  return challengeText({
    initials: initialsInput.value || "ACE",
    score: state.score,
    delivered: state.delivered,
    seed: boothSeed,
  });
}

shareButton.addEventListener("click", async () => {
  const text = currentChallenge();
  const url = challengeUrl();
  try {
    if (navigator.share) {
      await navigator.share({ title: "PING 9 challenge", text, url });
      setStatus("Challenge shared. Same fair route seed for the next player.");
    } else {
      await navigator.clipboard.writeText(`${text} ${url}`);
      setStatus("Challenge copied. Send it to the next player.");
    }
  } catch {
    setStatus("Share cancelled. Your score is still on this booth.");
  }
});

cardButton.addEventListener("click", () => {
  const card = document.createElement("canvas");
  card.width = 1200;
  card.height = 630;
  const cardCtx = card.getContext("2d");
  const gradient = cardCtx.createLinearGradient(0, 0, card.width, card.height);
  gradient.addColorStop(0, "#07102c");
  gradient.addColorStop(0.55, "#050816");
  gradient.addColorStop(1, "#130a2d");
  cardCtx.fillStyle = gradient;
  cardCtx.fillRect(0, 0, card.width, card.height);
  cardCtx.strokeStyle = "rgba(56, 189, 248, 0.35)";
  cardCtx.lineWidth = 4;
  cardCtx.strokeRect(36, 36, card.width - 72, card.height - 72);
  cardCtx.textAlign = "center";
  cardCtx.fillStyle = "#22d3ee";
  cardCtx.font = "900 92px Inter, system-ui, sans-serif";
  cardCtx.fillText("PING 9", card.width / 2, 150);
  cardCtx.fillStyle = "#f8fafc";
  cardCtx.font = "900 64px Inter, system-ui, sans-serif";
  cardCtx.fillText(`${cleanInitials(initialsInput.value || "ACE")} · ${state.score.toLocaleString()} points`, card.width / 2, 270);
  cardCtx.fillStyle = "#fbbf24";
  cardCtx.font = "800 42px Inter, system-ui, sans-serif";
  cardCtx.fillText(`${state.resultTitle} · Booth rank #${state.resultRank}`, card.width / 2, 350);
  cardCtx.fillStyle = "#dbeafe";
  cardCtx.font = "700 34px Inter, system-ui, sans-serif";
  cardCtx.fillText(`${state.delivered} delivered routes · x${state.bestCombo} best combo · Grade ${state.report?.grade ?? "-"}`, card.width / 2, 435);
  cardCtx.fillStyle = "#a5b4fc";
  cardCtx.font = "700 24px Inter, system-ui, sans-serif";
  cardCtx.fillText(state.report?.tip ?? "Your shot was perfect. But lag ate it.", card.width / 2, 510);
  cardCtx.fillText(`Fair route seed: ${boothSeed}`, card.width / 2, 555);
  cardCtx.fillStyle = "#22d3ee";
  cardCtx.font = "900 22px Inter, system-ui, sans-serif";
  cardCtx.fillText("Fan-made hackathon entry · Packet routed via the relay", card.width / 2, 592);

  const qrImage = document.createElement("canvas");
  qrImage.width = 260; qrImage.height = 260;
  drawQr(qrImage, challengeUrl());
  cardCtx.drawImage(qrImage, card.width - 330, 250, 260, 260);
  cardCtx.fillStyle = "#fbbf24";
  cardCtx.font = "900 24px Inter, system-ui, sans-serif";
  cardCtx.fillText("Scan same-seed challenge", card.width - 200, 545);
  const link = document.createElement("a");
  link.download = `ping9-${cleanInitials(initialsInput.value || "ACE").toLowerCase()}-${state.score}.png`;
  link.href = card.toDataURL("image/png");
  link.click();
  setStatus("Result card downloaded. Share it and challenge the next fan.");
});

nextButton.addEventListener("click", showAttract);

fullscreenButton.addEventListener("click", async () => {
  try {
    const stageEl = document.querySelector(".shell");
    if (stageEl?.classList.contains("pseudo-fullscreen")) {
      stageEl.classList.remove("pseudo-fullscreen");
      fullscreenButton.textContent = "Fullscreen";
      setStatus("Fullscreen off.", 2);
      return;
    }
    if (document.fullscreenElement) {
      await document.exitFullscreen();
      setStatus("Fullscreen off.", 2);
      return;
    }
    const stage = document.querySelector(".shell") ?? document.documentElement;
    try {
      await stage.requestFullscreen({ navigationUI: "hide" });
    } catch {
      await document.documentElement.requestFullscreen({ navigationUI: "hide" });
    }
    setStatus("Fullscreen on. Press Esc to exit.", 2.5);
  } catch {
    const stageEl = document.querySelector(".shell");
    stageEl?.classList.add("pseudo-fullscreen");
    fullscreenButton.textContent = "Exit fullscreen";
    setStatus("Booth fullscreen on. Press Esc or F to exit.", 3);
  }
});
document.addEventListener("fullscreenchange", () => {
  fullscreenButton.textContent = document.fullscreenElement ? "Exit fullscreen" : "Fullscreen";
});

scoreForm.addEventListener("submit", (event) => {
  event.preventDefault();
  if (state.savedScore) return;
  const entry = {
    initials: cleanInitials(initialsInput.value),
    score: state.score,
    routes: state.delivered,
    date: new Date().toISOString(),
  };
  saveLeaderboard(addLeaderboardEntry(loadLeaderboard(), entry));
  const becomesGhost = shouldReplaceGhost(state.ghost, state.score, boothSeed);
  if (becomesGhost) {
    const ghost = {
      seed: boothSeed,
      kind: "champion",
      initials: entry.initials,
      score: state.score,
      samples: state.recording,
      date: entry.date,
    };
    localStorage.setItem(GHOST_KEY, JSON.stringify(ghost));
    state.ghost = ghost;
    renderGhostLabel();
    renderLeaderboard();
    updateGhostStatus();
    duelChannel?.postMessage({ type: "ghost", seed: boothSeed, ghost });
  }
  state.savedScore = true;
  scoreForm.hidden = true;
  broadcastDuel(true);
  setStatus(becomesGhost
    ? `${entry.initials} is the new Champion Ghost with ${entry.score.toLocaleString()} points. Next fan, race the ghost.`
    : `${entry.initials} saved with ${entry.score.toLocaleString()} points. Next fan, press Space.`);
});

eventSeedInput.value = boothSeed;
staffButton.addEventListener("click", () => {
  operatorPanel.hidden = !operatorPanel.hidden;
  staffButton.setAttribute("aria-expanded", String(!operatorPanel.hidden));
  operatorStatus.textContent = `Seed ${boothSeed}. Scores stored locally, top 10 only. Clear needs two clicks.`;
});
applySeedButton.addEventListener("click", () => {
  const nextSeed = cleanEventSeed(eventSeedInput.value, dailySeed);
  const next = new URL(location.href);
  next.searchParams.set("seed", nextSeed);
  location.href = next.toString();
});
exportCsvButton.addEventListener("click", () => {
  const blob = new Blob([leaderboardCsv(loadLeaderboard(), boothSeed)], { type: "text/csv" });
  const qrImage = document.createElement("canvas");
  qrImage.width = 260; qrImage.height = 260;
  drawQr(qrImage, challengeUrl());
  cardCtx.drawImage(qrImage, card.width - 330, 250, 260, 260);
  cardCtx.fillStyle = "#fbbf24";
  cardCtx.font = "900 24px Inter, system-ui, sans-serif";
  cardCtx.fillText("Scan same-seed challenge", card.width - 200, 545);
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = `ping9-scores-${boothSeed}.csv`;
  link.click();
  URL.revokeObjectURL(link.href);
  operatorStatus.textContent = "Scores CSV exported for this seed.";
});
async function requestWakeLock() {
  if (!("wakeLock" in navigator)) { operatorStatus.textContent = "Wake lock not supported in this browser."; return false; }
  try {
    wakeLock = await navigator.wakeLock.request("screen");
    wakeLockButton.textContent = "Screen awake on";
    operatorStatus.textContent = "Screen wake lock on for booth play.";
    wakeLock.addEventListener("release", () => { wakeLockButton.textContent = "Keep screen awake"; });
    return true;
  } catch { operatorStatus.textContent = "Wake lock was blocked. Keep booth plugged in and disable sleep manually."; return false; }
}
wakeLockButton.addEventListener("click", requestWakeLock);
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible" && (params.get("kiosk") === "1" || document.fullscreenElement)) requestWakeLock(); });
if (params.get("kiosk") === "1") requestWakeLock();

clearBoardButton.addEventListener("click", () => {
  const now = performance.now();
  if (now > state.clearArmedUntil) {
    state.clearArmedUntil = now + 4000;
    clearBoardButton.textContent = "Click again to clear scores and ghost";
    clearBoardButton.classList.add("confirming");
    window.setTimeout(() => {
      if (performance.now() > state.clearArmedUntil) {
        clearBoardButton.textContent = "Clear local scores";
        clearBoardButton.classList.remove("confirming");
      }
    }, 4100);
    return;
  }
  state.clearArmedUntil = 0;
  clearBoardButton.textContent = "Clear local scores";
  clearBoardButton.classList.remove("confirming");
  saveLeaderboard([]);
  localStorage.removeItem(GHOST_KEY);
  // Legacy unseeded scores stay untouched; this board is seed-scoped.
  refreshGhost();
  showAttract();
  setStatus("Local scores cleared. House Ghost HSE is back.");
});

window.addEventListener("storage", (event) => {
  if (event.key === STORAGE_KEY) renderLeaderboard();
  if (event.key === GHOST_KEY) refreshGhost();
});

duelChannel?.addEventListener("message", (event) => {
  if (event.data?.seed && event.data.seed !== boothSeed) return;
  if (event.data?.type === "leaderboard") renderLeaderboard(event.data.entries);
  if (event.data?.type === "ghost") refreshGhost();
  if (event.data?.type === "duel") renderDuel(event.data.duel);
});

window.addEventListener("resize", resizeCanvas);
resizeCanvas();
renderLeaderboard();
showAttract();
requestAnimationFrame(frame);

function exitBoothFullscreen() {
  const shell = document.querySelector(".shell");
  if (!shell?.classList.contains("pseudo-fullscreen")) return false;
  shell.classList.remove("pseudo-fullscreen");
  fullscreenButton.textContent = "Fullscreen";
  setStatus("Fullscreen off.", 2);
  return true;
}
window.addEventListener("keydown", (event) => {
  if (event.key === "Escape") exitBoothFullscreen();
}, true);
window.addEventListener("keyup", (event) => {
  if (event.key === "Escape") exitBoothFullscreen();
}, true);

if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
  navigator.serviceWorker.register("./service-worker.js").then(() => {
    operatorStatus.textContent = `Offline cache ready for seed ${boothSeed}. Load once online, then booth reload works offline.`;
  }).catch(() => {
    operatorStatus.textContent = "Offline cache could not register in this browser.";
  });
}

const incomingChallenge = parseChallengeHash(location.hash);
if (incomingChallenge && incomingChallenge.seed === boothSeed) {
  setStatus(`Challenge from ${incomingChallenge.initials}: ${incomingChallenge.score.toLocaleString()} points, Grade ${incomingChallenge.grade}, ghost gap ${incomingChallenge.ghostGap >= 0 ? "+" : ""}${incomingChallenge.ghostGap.toLocaleString()}. Weakness: ${incomingChallenge.weakness || "none recorded"}. Same seed, beat it.`, 8);
}
