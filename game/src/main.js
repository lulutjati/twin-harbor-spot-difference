// Twin Harbor — spot the difference.
// Click (or keyboard-crosshair) the seven changes between the two panels
// before the clock runs out. Three scenes: dusk, market morning, lantern
// night. Wrong guesses cost ten seconds; hints pulse around a hiding spot.

import { SCENES, W, H, drawScene } from "./scene.js";
import { sfxFound, sfxWrong, sfxHint, sfxWin, sfxLose, sfxClick, setMuted, isMuted } from "./audio.js";

const $ = (id) => document.getElementById(id);
const boards = [$("boardA"), $("boardB")];
const ctxs = boards.map((b) => b.getContext("2d"));
const overlay = $("overlay");
const card = $("card");

const TIME_LIMIT = 180;
const WRONG_PENALTY = 10;

const params = new URLSearchParams(location.search);
const shot = params.get("shot");

const game = {
  mode: "start", // start | playing | paused | won | lost
  scene: 0,
  found: new Set(),
  foundAt: new Map(),
  score: 0,
  sceneScore: 0,
  mistakes: 0,
  combo: 0,
  hints: 3,
  timeLeft: TIME_LIMIT,
  cross: { panel: 0, x: W / 2, y: H / 2, visible: false },
  flashes: [],
  hint: null, // {diff, until}
  shakeUntil: 0,
  frozen: false,
  animT: 0,
};

const diffs = () => SCENES[game.scene].diffs;
const remaining = () => diffs().length - game.found.size;

function setMessage(text, kind = "info") {
  const el = $("message");
  el.textContent = text;
  el.className = "message " + kind;
  $("srStatus").textContent = text;
}

function fmtTime(s) {
  s = Math.max(0, Math.ceil(s));
  return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
}

function syncHud() {
  $("remaining").textContent = remaining();
  $("time").textContent = fmtTime(game.timeLeft);
  $("timeStat").classList.toggle("low", game.timeLeft <= 30 && game.mode === "playing");
  $("score").textContent = game.score;
  $("mistakes").textContent = game.mistakes;
  $("hintsLeft").textContent = game.hints;
  $("hintBtn").disabled = game.hints <= 0 || game.mode !== "playing";
  $("sceneName").textContent = SCENES[game.scene].name;
  $("sceneSub").textContent = SCENES[game.scene].sub;
  const dots = $("dots");
  dots.innerHTML = "";
  diffs().forEach((d) => {
    const dot = document.createElement("span");
    dot.className = "dot" + (game.found.has(d.id) ? " found" : "");
    dots.appendChild(dot);
  });
}

function showCard(html) {
  card.innerHTML = html;
  overlay.classList.add("show");
}
function hideCard() {
  overlay.classList.remove("show");
}

function startCard() {
  showCard(`
    <h2>Twin <span class="accent">Harbor</span> 🔍</h2>
    <p class="big">Two harbor pictures. Seven sneaky changes.<br>Can you circle them all?</p>
    <ul>
      <li>🖱 <b>Click</b> either picture where it differs from the other.</li>
      <li>⌨️ Or steer the crosshair with <b>arrow keys</b> and press <b>Enter</b>.</li>
      <li>⏱ You have <b>3:00</b> per scene — a wrong guess costs <b>10 seconds</b>.</li>
      <li>💡 Stuck? <b>3 hints</b> per scene pulse around a hiding spot.</li>
      <li>🌅 Three scenes: Harbor Dusk, Market Morning, Lantern Night.</li>
    </ul>
    <div class="row"><button class="primary" id="startBtn" type="button">▶ Start spotting</button></div>
  `);
  $("startBtn").addEventListener("click", () => {
    sfxClick();
    beginScene(0, true);
  });
}

function beginScene(index, resetScore) {
  game.scene = index;
  game.found = new Set();
  game.foundAt = new Map();
  game.mistakes = 0;
  game.combo = 0;
  game.hints = 3;
  game.timeLeft = TIME_LIMIT;
  game.sceneScore = 0;
  game.flashes = [];
  game.hint = null;
  if (resetScore) game.score = 0;
  game.mode = "playing";
  hideCard();
  setMessage("Click a spot that differs between the two pictures.", "info");
  syncHud();
}

function winScene() {
  game.mode = "won";
  const bonus = Math.ceil(game.timeLeft) * 5;
  game.score += bonus;
  sfxWin();
  syncHud();
  const last = game.scene >= SCENES.length - 1;
  const list = diffs().map((d) => `<li>✓ ${d.label}</li>`).join("");
  showCard(`
    <h2>${last ? "🏆 Harbor Master!" : "🎉 Scene complete!"}</h2>
    <p class="big">All 7 differences found with ${fmtTime(game.timeLeft)} to spare.</p>
    <p>Time bonus <b>+${bonus}</b> · Mistakes <b>${game.mistakes}</b> · Score <b>${game.score}</b></p>
    <ul>${list}</ul>
    <div class="row">
      ${last
        ? `<button class="primary" id="againBtn" type="button">↻ Play again from Scene 1</button>`
        : `<button class="primary" id="nextBtn" type="button">▶ Next: ${SCENES[game.scene + 1].name}</button>
           <button id="replayBtn" type="button">↻ Replay this scene</button>`}
    </div>
  `);
  if (last) {
    $("againBtn").addEventListener("click", () => { sfxClick(); beginScene(0, true); });
  } else {
    $("nextBtn").addEventListener("click", () => { sfxClick(); beginScene(game.scene + 1, false); });
    $("replayBtn").addEventListener("click", () => { sfxClick(); beginScene(game.scene, false); });
  }
  setMessage("You found them all! 🎉", "good");
}

function loseScene() {
  game.mode = "lost";
  sfxLose();
  syncHud();
  showCard(`
    <h2>🌫 The light faded…</h2>
    <p class="big">Time's up — ${remaining()} difference${remaining() === 1 ? "" : "s"} still hiding.</p>
    <p>The red rings show where they were. Score <b>${game.score}</b></p>
    <div class="row">
      <button class="primary" id="retryBtn" type="button">↻ Try this scene again</button>
      <button id="menuBtn" type="button">Scene 1</button>
    </div>
  `);
  $("retryBtn").addEventListener("click", () => { sfxClick(); beginScene(game.scene, false); });
  $("menuBtn").addEventListener("click", () => { sfxClick(); beginScene(0, true); });
  setMessage("Time's up! The red rings reveal the rest.", "bad");
}

function guess(panel, x, y) {
  if (game.mode !== "playing") return;
  game.cross = { panel, x, y, visible: game.cross.visible };
  // nearest unfound difference within reach wins
  let best = null;
  let bestDist = Infinity;
  for (const d of diffs()) {
    const dist = Math.hypot(d.x - x, d.y - y);
    if (dist < bestDist) { bestDist = dist; best = d; }
  }
  if (best && bestDist <= best.r + 8) {
    if (game.found.has(best.id)) {
      setMessage("That one is already circled — keep looking!", "info");
      return;
    }
    game.found.add(best.id);
    game.foundAt.set(best.id, performance.now());
    const points = 150 + game.combo * 25;
    game.combo += 1;
    game.score += points;
    game.sceneScore += points;
    sfxFound(game.combo);
    if (game.hint && game.hint.diff.id === best.id) game.hint = null;
    if (remaining() === 0) {
      syncHud();
      winScene();
      return;
    }
    setMessage(`Nice eye! +${points} — ${remaining()} still hiding.`, "good");
    syncHud();
    return;
  }
  // wrong guess
  game.mistakes += 1;
  game.combo = 0;
  game.timeLeft -= WRONG_PENALTY;
  game.flashes.push({ panel, x, y, until: performance.now() + 650 });
  game.shakeUntil = performance.now() + 260;
  sfxWrong();
  setMessage(`No difference there — minus ${WRONG_PENALTY} seconds!`, "bad");
  syncHud();
  if (game.timeLeft <= 0) {
    game.timeLeft = 0;
    loseScene();
  }
}

function useHint() {
  if (game.mode !== "playing" || game.hints <= 0) return;
  const hiding = diffs().filter((d) => !game.found.has(d.id));
  if (!hiding.length) return;
  const diff = hiding[Math.floor(Math.random() * hiding.length)];
  game.hints -= 1;
  game.score = Math.max(0, game.score - 50);
  game.hint = { diff, until: performance.now() + 2600 };
  sfxHint();
  setMessage("Hint: watch the pulsing ring… (−50 points)", "info");
  syncHud();
}

function togglePause() {
  if (game.mode === "playing") {
    game.mode = "paused";
    showCard(`
      <h2>⏸ Paused</h2>
      <p class="big">${SCENES[game.scene].name} · ${remaining()} still hiding · ${fmtTime(game.timeLeft)} left</p>
      <div class="row">
        <button class="primary" id="resumeBtn" type="button">▶ Keep spotting</button>
        <button id="restartBtn2" type="button">↻ Restart scene</button>
      </div>
    `);
    $("resumeBtn").addEventListener("click", togglePause);
    $("restartBtn2").addEventListener("click", () => beginScene(game.scene, false));
  } else if (game.mode === "paused") {
    game.mode = "playing";
    hideCard();
  }
  syncHud();
}

// --- drawing overlays ---------------------------------------------------------

function drawMarker(ctx, d, now, reveal) {
  const age = now - (game.foundAt.get(d.id) ?? now);
  const pop = game.frozen ? 1 : Math.min(1, age / 260);
  const ease = 1 - Math.pow(1 - pop, 3);
  const r = (d.r + 7) * (0.55 + 0.45 * ease);
  ctx.save();
  ctx.lineWidth = 5;
  ctx.strokeStyle = reveal ? "#ff5252" : "#ffc857";
  ctx.setLineDash(reveal ? [9, 7] : []);
  ctx.beginPath();
  ctx.arc(d.x, d.y, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 2.4;
  ctx.strokeStyle = reveal ? "#ffb3b3" : "#2ee6c8";
  ctx.beginPath();
  ctx.arc(d.x, d.y, r - 4.5, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  if (!reveal) {
    // check badge
    const bx = d.x + r * 0.72, by = d.y - r * 0.72;
    ctx.beginPath();
    ctx.arc(bx, by, 11, 0, Math.PI * 2);
    ctx.fillStyle = "#12b5a5";
    ctx.fill();
    ctx.lineWidth = 2.6;
    ctx.strokeStyle = "#ffffff";
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(bx - 5, by + 0.5);
    ctx.lineTo(bx - 1.4, by + 4.4);
    ctx.lineTo(bx + 5.4, by - 4.2);
    ctx.lineWidth = 3;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.stroke();
  }
  ctx.restore();
}

function render(now) {
  const altAll = new Set(diffs().map((d) => d.id));
  const shake = !game.frozen && now < game.shakeUntil
    ? Math.sin(now / 18) * 4 * ((game.shakeUntil - now) / 260)
    : 0;
  for (let panel = 0; panel < 2; panel++) {
    const ctx = ctxs[panel];
    ctx.save();
    if (shake) ctx.translate(shake, 0);
    drawScene(ctx, game.scene, panel === 1 ? altAll : new Set(), game.animT);
    ctx.restore();

    for (const d of diffs()) {
      if (game.found.has(d.id)) drawMarker(ctx, d, now, false);
      else if (game.mode === "lost") drawMarker(ctx, d, now, true);
    }

    if (game.hint && (game.frozen || now < game.hint.until)) {
      const d = game.hint.diff;
      const phase = game.frozen ? 0.45 : ((now / 620) % 1);
      ctx.save();
      ctx.lineWidth = 4;
      ctx.strokeStyle = `rgba(255,200,87,${0.95 - phase * 0.55})`;
      ctx.setLineDash([10, 8]);
      ctx.beginPath();
      ctx.arc(d.x, d.y, d.r + 12 + phase * 26, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    game.flashes = game.flashes.filter((f) => game.frozen || now < f.until);
    for (const f of game.flashes) {
      if (f.panel !== panel) continue;
      const a = game.frozen ? 1 : Math.max(0, (f.until - now) / 650);
      ctx.save();
      ctx.strokeStyle = `rgba(255,82,82,${a})`;
      ctx.lineWidth = 6;
      ctx.lineCap = "round";
      const s = 15;
      ctx.beginPath();
      ctx.moveTo(f.x - s, f.y - s); ctx.lineTo(f.x + s, f.y + s);
      ctx.moveTo(f.x + s, f.y - s); ctx.lineTo(f.x - s, f.y + s);
      ctx.stroke();
      ctx.restore();
    }

    if (game.cross.visible && game.cross.panel === panel && game.mode === "playing") {
      const { x, y } = game.cross;
      ctx.save();
      ctx.strokeStyle = "#2ee6c8";
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(x, y, 17, 0, Math.PI * 2);
      ctx.stroke();
      for (const [dx, dy] of [[0, -26], [0, 26], [-26, 0], [26, 0]]) {
        ctx.beginPath();
        ctx.moveTo(x + dx * 0.62, y + dy * 0.62);
        ctx.lineTo(x + dx, y + dy);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(x, y, 2.6, 0, Math.PI * 2);
      ctx.fillStyle = "#2ee6c8";
      ctx.fill();
      ctx.restore();
    }
  }
}

// --- input --------------------------------------------------------------------

boards.forEach((board, panel) => {
  board.addEventListener("pointerdown", (ev) => {
    const rect = board.getBoundingClientRect();
    const x = ((ev.clientX - rect.left) / rect.width) * W;
    const y = ((ev.clientY - rect.top) / rect.height) * H;
    game.cross.visible = false;
    guess(panel, x, y);
  });
  board.addEventListener("focus", () => {
    game.cross.panel = panel;
  });
});

window.addEventListener("keydown", (ev) => {
  const key = ev.key.toLowerCase();
  const step = ev.shiftKey ? 26 : 11;
  const moves = {
    arrowleft: [-step, 0], a: [-step, 0],
    arrowright: [step, 0], d: [step, 0],
    arrowup: [0, -step], w: [0, -step],
    arrowdown: [0, step], s: [0, step],
  };
  if (moves[key] && game.mode === "playing") {
    ev.preventDefault();
    game.cross.visible = true;
    game.cross.x = Math.min(W - 4, Math.max(4, game.cross.x + moves[key][0]));
    game.cross.y = Math.min(H - 4, Math.max(4, game.cross.y + moves[key][1]));
  } else if ((key === "enter" || key === " ") && game.mode === "playing" && game.cross.visible) {
    ev.preventDefault();
    guess(game.cross.panel, game.cross.x, game.cross.y);
  } else if (key === "h") {
    useHint();
  } else if (key === "p" || key === "escape") {
    togglePause();
  } else if (key === "r" && game.mode !== "start") {
    beginScene(game.scene, false);
  } else if (key === "m") {
    toggleSound();
  } else if (key === "n" && game.mode === "won" && game.scene < SCENES.length - 1) {
    beginScene(game.scene + 1, false);
  }
});

function toggleSound() {
  setMuted(!isMuted());
  $("soundBtn").textContent = isMuted() ? "🔇 Muted" : "🔊 Sound";
  if (!isMuted()) sfxClick();
}

$("hintBtn").addEventListener("click", useHint);
$("pauseBtn").addEventListener("click", togglePause);
$("restartBtn").addEventListener("click", () => {
  if (game.mode !== "start") beginScene(game.scene, false);
});
$("soundBtn").addEventListener("click", toggleSound);

// --- screenshot staging (?shot=…) ---------------------------------------------
// Deterministic poses for the entry screenshots: frozen clock and animation,
// markers already placed, several differences still hiding.
function stageShot(name) {
  game.frozen = true;
  game.animT = 1400;
  if (name === "play") {
    beginScene(0, true);
    game.found = new Set(["flag", "sail", "cat"]);
    game.score = 475;
    game.mistakes = 1;
    game.timeLeft = 134;
    setMessage("Nice eye! +175 — 4 still hiding.", "good");
  } else if (name === "morning") {
    beginScene(1, true);
    game.found = new Set(["awning", "apples"]);
    game.score = 325;
    game.hints = 2;
    game.timeLeft = 161;
    game.hint = { diff: diffs().find((d) => d.id === "umbrella"), until: Infinity };
    setMessage("Hint: watch the pulsing ring… (−50 points)", "info");
  } else if (name === "night") {
    beginScene(2, true);
    game.found = new Set(["moon", "snowman"]);
    game.score = 325;
    game.timeLeft = 148;
    game.cross = { panel: 1, x: 430, y: 300, visible: true };
    setMessage("Two circled — 5 still hiding in the lantern light.", "good");
  } else if (name === "win") {
    beginScene(0, true);
    game.found = new Set(diffs().map((d) => d.id));
    game.score = 1425;
    game.timeLeft = 84;
    winScene();
  } else if (name === "start") {
    game.mode = "start";
    startCard();
  }
  syncHud();
  render(performance.now());
}

// --- main loop ------------------------------------------------------------------

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (!game.frozen) {
    game.animT = now;
    if (game.mode === "playing") {
      game.timeLeft -= dt;
      if (game.timeLeft <= 0) {
        game.timeLeft = 0;
        syncHud();
        loseScene();
      } else {
        $("time").textContent = fmtTime(game.timeLeft);
        $("timeStat").classList.toggle("low", game.timeLeft <= 30);
      }
    }
    render(now);
  }
  requestAnimationFrame(frame);
}

if (shot) {
  stageShot(shot);
} else {
  syncHud();
  startCard();
}
requestAnimationFrame(frame);
