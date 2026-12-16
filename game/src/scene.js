// Twin Harbor scene painter.
//
// One harbor, three times of day. drawScene() paints the whole picture from
// code (no image assets); the right-hand panel is the same painting with a
// set of "alt" difference ids switched on, so the two panels can never drift
// apart anywhere except at the seven deliberate changes per scene.

export const W = 640;
export const H = 480;

export const SCENES = [
  {
    name: "Scene 1 · Harbor Dusk",
    sub: "— find all 7 differences before the light fades",
    diffs: [
      { id: "flag", x: 578, y: 96, r: 27, label: "the lighthouse flag changed colour" },
      { id: "window", x: 150, y: 238, r: 25, label: "a lit window went dark" },
      { id: "bird", x: 150, y: 116, r: 27, label: "an extra bird joined the flock" },
      { id: "sail", x: 268, y: 345, r: 34, label: "the sail stripe changed colour" },
      { id: "buoy", x: 360, y: 434, r: 25, label: "the buoy changed colour" },
      { id: "cat", x: 96, y: 436, r: 27, label: "the pier cat wandered off" },
      { id: "lantern", x: 332, y: 390, r: 27, label: "the lantern glows green now" },
    ],
  },
  {
    name: "Scene 2 · Market Morning",
    sub: "— the stalls are opening; seven things moved",
    diffs: [
      { id: "awning", x: 267, y: 288, r: 31, label: "the shop awning changed colour" },
      { id: "clock", x: 172, y: 205, r: 25, label: "the tower clock tells a new time" },
      { id: "apples", x: 192, y: 430, r: 29, label: "the apples turned green" },
      { id: "umbrella", x: 405, y: 378, r: 35, label: "the market umbrella changed colour" },
      { id: "pigeon", x: 532, y: 444, r: 25, label: "a second pigeon landed" },
      { id: "flowers", x: 250, y: 262, r: 25, label: "the flower box vanished" },
      { id: "hull", x: 492, y: 412, r: 30, label: "the fishing boat stripe changed colour" },
    ],
  },
  {
    name: "Scene 3 · Lantern Night",
    sub: "— string lights, moonlight, and seven quiet changes",
    diffs: [
      { id: "moon", x: 528, y: 78, r: 31, label: "the crescent moon became full" },
      { id: "star", x: 120, y: 70, r: 27, label: "a new bright star appeared" },
      { id: "beam", x: 559, y: 139, r: 36, label: "the lighthouse beam went out" },
      { id: "bulb", x: 264, y: 220, r: 27, label: "one string-light bulb went dark" },
      { id: "roundwin", x: 79, y: 222, r: 25, label: "the round window went dark" },
      { id: "reflection", x: 528, y: 392, r: 33, label: "the moonlight path on the water vanished" },
      { id: "snowman", x: 580, y: 430, r: 29, label: "the little snowman melted away" },
    ],
  },
];

const PALETTES = [
  { // dusk
    sky: ["#2c4470", "#7a5a8c", "#e88ca0", "#f7c873"],
    sea: ["#2e6f7e", "#1d4a5e"], mountain: "#4a4a72", mountain2: "#5d5583",
    cloud: "rgba(255,214,196,.85)", shore: "#6e5a4e", rock: "#4c4453",
    starAlpha: 0.55, windowLit: "#ffd97a", windowDark: "#33415e",
    sun: { x: 470, y: 176, r: 34, color: "#ffb84d", glow: "rgba(255,170,80,.45)" },
  },
  { // morning
    sky: ["#5fb2dd", "#9fd4ec", "#dff3f7", "#fff3d6"],
    sea: ["#3f9db8", "#24708c"], mountain: "#6f96ad", mountain2: "#87aec2",
    cloud: "rgba(255,255,255,.95)", shore: "#a98a68", rock: "#7d7468",
    starAlpha: 0, windowLit: "#bfe3f2", windowDark: "#5d7d94",
    sun: { x: 548, y: 66, r: 29, color: "#fff2b0", glow: "rgba(255,240,170,.55)" },
  },
  { // night
    sky: ["#0a1230", "#16224d", "#24365f", "#33507e"],
    sea: ["#173a56", "#0d2740"], mountain: "#232c4e", mountain2: "#2c3760",
    cloud: "rgba(120,140,190,.35)", shore: "#3d3a4a", rock: "#2c2c3e",
    starAlpha: 1, windowLit: "#ffca66", windowDark: "#1d2a47",
    sun: null,
  },
];

const HOUSES = [
  { x: 40, w: 78, top: 238, wall: "#e8b04b", roof: "#a63d40", trim: "#fff3d6" },
  { x: 128, w: 88, top: 222, wall: "#d97b5a", roof: "#6e3b5e", trim: "#ffe8d6" },
  { x: 226, w: 82, top: 234, wall: "#7fb069", roof: "#386641", trim: "#f2e8cf" },
  { x: 318, w: 76, top: 244, wall: "#5b8e7d", roof: "#bc4b51", trim: "#f4f1de" },
];
const BASE_Y = 318;

// Deterministic pseudo-random stream so both panels (and every frame)
// sprinkle stars and sparkles in exactly the same places.
function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}
function circ(ctx, x, y, r, fill) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
}
function poly(ctx, pts, fill) {
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}
function line(ctx, x1, y1, x2, y2, stroke, width) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.strokeStyle = stroke;
  ctx.lineWidth = width;
  ctx.lineCap = "round";
  ctx.stroke();
}

export function drawScene(ctx, sceneIndex, alt, t) {
  const P = PALETTES[sceneIndex];
  const has = (id) => alt.has(id);
  const bob = Math.sin(t / 900) * 2;

  // --- sky ---------------------------------------------------------------
  const sky = ctx.createLinearGradient(0, 0, 0, BASE_Y);
  P.sky.forEach((c, i) => sky.addColorStop(i / (P.sky.length - 1), c));
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, BASE_Y);

  if (P.starAlpha > 0) {
    const rand = rng(1234);
    for (let i = 0; i < 90; i++) {
      const x = rand() * W, y = rand() * 230, r = 0.7 + rand() * 1.5;
      ctx.globalAlpha = P.starAlpha * (0.45 + 0.55 * rand());
      circ(ctx, x, y, r, "#ffffff");
    }
    ctx.globalAlpha = 1;
  }
  if (sceneIndex === 2 && has("star")) {
    circ(ctx, 120, 70, 4.5, "#ffffff");
    line(ctx, 104, 70, 136, 70, "rgba(255,255,255,.85)", 2);
    line(ctx, 120, 54, 120, 86, "rgba(255,255,255,.85)", 2);
    circ(ctx, 120, 70, 10, "rgba(190,220,255,.35)");
  }

  // sun / moon
  if (P.sun) {
    circ(ctx, P.sun.x, P.sun.y, P.sun.r + 22, P.sun.glow);
    circ(ctx, P.sun.x, P.sun.y, P.sun.r, P.sun.color);
    circ(ctx, P.sun.x - 8, P.sun.y - 6, P.sun.r * 0.55, "rgba(255,255,255,.35)");
  }
  if (sceneIndex === 2) {
    circ(ctx, 528, 78, 40, "rgba(220,232,255,.20)");
    circ(ctx, 528, 78, 26, "#f4ecd8");
    if (!has("moon")) circ(ctx, 541, 70, 22, "#141f42"); // crescent shadow
    circ(ctx, 518, 88, 4, "rgba(180,170,150,.5)");
    circ(ctx, 536, 66, 3, "rgba(180,170,150,.45)");
  }

  // clouds
  const cloud = (x, y, s) => {
    ctx.fillStyle = P.cloud;
    for (const [dx, dy, r] of [[0, 0, 22], [24, -7, 27], [52, 0, 21], [26, 7, 24]]) {
      ctx.beginPath();
      ctx.arc(x + dx * s, y + dy * s, r * s, 0, Math.PI * 2);
      ctx.fill();
    }
  };
  cloud(58, 58, 0.9);
  cloud(272, 42, 0.75);
  cloud(398, 96, 0.62);
  if (sceneIndex === 1) cloud(120, 128, 0.55);

  // birds
  const bird = (x, y, s) => {
    ctx.strokeStyle = sceneIndex === 1 ? "#33566e" : "#1d2440";
    ctx.lineWidth = 2.4;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.arc(x - 8 * s, y, 8 * s, Math.PI * 1.15, Math.PI * 1.95);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x + 8 * s, y, 8 * s, Math.PI * 1.05, Math.PI * 1.85);
    ctx.stroke();
  };
  bird(104, 92, 1); bird(142, 72, 0.8); bird(184, 96, 0.9); bird(352, 128, 0.7);
  if (sceneIndex === 0 && has("bird")) bird(150, 116, 1);

  // --- mountains -----------------------------------------------------------
  poly(ctx, [[-10, BASE_Y], [70, 176], [140, 252], [205, 196], [285, BASE_Y]], P.mountain2);
  poly(ctx, [[300, BASE_Y], [392, 210], [462, 268], [528, 222], [600, BASE_Y]], P.mountain);
  if (sceneIndex === 2) { // snow caps
    poly(ctx, [[70, 176], [88, 202], [70, 194], [54, 204]], "#dfe9f5");
    poly(ctx, [[205, 196], [220, 218], [204, 211], [191, 220]], "#dfe9f5");
    poly(ctx, [[392, 210], [408, 232], [391, 225], [378, 234]], "#dfe9f5");
  }

  // --- sea -----------------------------------------------------------------
  const sea = ctx.createLinearGradient(0, BASE_Y, 0, H);
  sea.addColorStop(0, P.sea[0]);
  sea.addColorStop(1, P.sea[1]);
  ctx.fillStyle = sea;
  ctx.fillRect(0, BASE_Y, W, H - BASE_Y);

  // light path on the water under sun/moon
  const pathX = sceneIndex === 0 ? 470 : sceneIndex === 1 ? 548 : 528;
  if (!(sceneIndex === 2 && has("reflection"))) {
    const rand = rng(777);
    ctx.fillStyle = sceneIndex === 1 ? "rgba(255,246,190,.5)" : sceneIndex === 2 ? "rgba(207,228,255,.85)" : "rgba(255,205,130,.55)";
    for (let i = 0; i < 46; i++) {
      const y = BASE_Y + 8 + rand() * 118;
      const spread = 12 + (y - BASE_Y) * 0.42;
      const x = pathX + (rand() - 0.5) * 2 * spread;
      const w = (sceneIndex === 2 ? 14 : 8) + rand() * 22;
      ctx.globalAlpha = 0.25 + rand() * 0.6;
      rr(ctx, x - w / 2, y, w, 2.6, 1.3);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  // wave sparkles everywhere else
  {
    const rand = rng(4242);
    ctx.fillStyle = "rgba(255,255,255,.5)";
    for (let i = 0; i < 70; i++) {
      const x = rand() * W, y = BASE_Y + 6 + rand() * 128;
      ctx.globalAlpha = 0.12 + rand() * 0.35;
      rr(ctx, x, y, 6 + rand() * 16, 2, 1);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  // shore strip
  ctx.fillStyle = P.shore;
  ctx.fillRect(0, BASE_Y - 6, 430, 12);
  ctx.fillStyle = "rgba(255,255,255,.25)";
  ctx.fillRect(0, BASE_Y + 4, 430, 2.5);

  // --- houses --------------------------------------------------------------
  for (let hi = 0; hi < HOUSES.length; hi++) {
    const hs = HOUSES[hi];
    const cx = hs.x + hs.w / 2;
    // chimney + smoke
    ctx.fillStyle = "#8a5a4a";
    ctx.fillRect(cx + hs.w * 0.22, hs.top - 34, 11, 30);
    if (sceneIndex !== 1) {
      ctx.fillStyle = "rgba(240,240,245,.55)";
      circ(ctx, cx + hs.w * 0.22 + 8, hs.top - 44, 6, "rgba(240,240,245,.5)");
      circ(ctx, cx + hs.w * 0.22 + 15, hs.top - 56, 8, "rgba(240,240,245,.38)");
      circ(ctx, cx + hs.w * 0.22 + 24, hs.top - 70, 10, "rgba(240,240,245,.26)");
    }
    // walls + roof
    ctx.fillStyle = hs.wall;
    ctx.fillRect(hs.x, hs.top, hs.w, BASE_Y - hs.top);
    ctx.fillStyle = "rgba(0,0,0,.14)";
    ctx.fillRect(hs.x + hs.w - 12, hs.top, 12, BASE_Y - hs.top);
    poly(ctx, [[hs.x - 7, hs.top + 2], [cx, hs.top - 42], [hs.x + hs.w + 7, hs.top + 2]], hs.roof);
    line(ctx, hs.x - 7, hs.top + 2, cx, hs.top - 42, "rgba(255,255,255,.28)", 3);
    // door
    rr(ctx, cx - 10, BASE_Y - 40, 20, 40, 8);
    ctx.fillStyle = "#5d4037";
    ctx.fill();
    circ(ctx, cx + 5, BASE_Y - 20, 2.2, "#ffd97a");
    // windows: two columns, rows by height
    const rows = hs.top < 230 ? [hs.top + 16, hs.top + 52] : [hs.top + 18];
    rows.forEach((wy, ri) => {
      for (const wx of [hs.x + 13, hs.x + hs.w - 29]) {
        let lit = (hi + ri + (wx > cx ? 1 : 0)) % 2 === 0;
        if (sceneIndex === 1) lit = false;
        if (sceneIndex === 0 && hi === 1 && ri === 0 && wx < cx) lit = !has("window");
        rr(ctx, wx - 2, wy - 2, 20, 24, 3);
        ctx.fillStyle = hs.trim;
        ctx.fill();
        rr(ctx, wx, wy, 16, 20, 2);
        ctx.fillStyle = lit ? P.windowLit : P.windowDark;
        ctx.fill();
        line(ctx, wx + 8, wy, wx + 8, wy + 20, hs.trim, 2);
        line(ctx, wx, wy + 10, wx + 16, wy + 10, hs.trim, 2);
        if (lit && sceneIndex !== 1) {
          ctx.fillStyle = "rgba(255,205,110,.20)";
          rr(ctx, wx - 7, wy - 7, 30, 34, 8);
          ctx.fill();
        }
      }
    });
  }

  // round gable window on house 1
  {
    const lit = sceneIndex !== 1 && !(sceneIndex === 2 && has("roundwin"));
    circ(ctx, 79, 222, 13, HOUSES[0].trim);
    circ(ctx, 79, 222, 10.5, lit ? P.windowLit : P.windowDark);
    line(ctx, 68.5, 222, 89.5, 222, HOUSES[0].trim, 2);
    line(ctx, 79, 211.5, 79, 232.5, HOUSES[0].trim, 2);
  }

  // tower clock on house 2 gable
  {
    circ(ctx, 172, 205, 17, "#f7f0dc");
    ctx.beginPath();
    ctx.arc(172, 205, 17, 0, Math.PI * 2);
    ctx.strokeStyle = "#5d4037";
    ctx.lineWidth = 3;
    ctx.stroke();
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      circ(ctx, 172 + Math.sin(a) * 13.5, 205 - Math.cos(a) * 13.5, 1.3, "#5d4037");
    }
    const altTime = sceneIndex === 1 && has("clock");
    const hourA = ((altTime ? 9.5 : 7) / 12) * Math.PI * 2;
    const minA = ((altTime ? 30 : 0) / 60) * Math.PI * 2;
    line(ctx, 172, 205, 172 + Math.sin(hourA) * 9, 205 - Math.cos(hourA) * 9, "#333", 3.4);
    line(ctx, 172, 205, 172 + Math.sin(minA) * 13, 205 - Math.cos(minA) * 13, "#333", 2.4);
    circ(ctx, 172, 205, 2.4, "#a63d40");
  }

  // flower box under a house-3 window
  if (!(sceneIndex === 1 && has("flowers"))) {
    rr(ctx, 232, 258, 36, 10, 3);
    ctx.fillStyle = "#7a4a2b";
    ctx.fill();
    const cols = ["#ef476f", "#ffd166", "#f78c6b", "#ef476f", "#ffd166"];
    cols.forEach((c, i) => {
      circ(ctx, 238 + i * 7, 256, 4.6, "#3e7d44");
      circ(ctx, 238 + i * 7, 253, 3.4, c);
    });
  }

  // striped shop awning on house 3
  {
    const stripe = sceneIndex === 1 && has("awning") ? "#3a7bd5" : "#d64545";
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = i % 2 ? "#fdf6e3" : stripe;
      const x = 232 + i * 12;
      poly(ctx, [[x, 278], [x + 12, 278], [x + 15, 296], [x - 3, 296]], ctx.fillStyle);
      circ(ctx, x + 6, 297, 6, ctx.fillStyle);
    }
    ctx.fillStyle = "rgba(0,0,0,.18)";
    ctx.fillRect(230, 296, 76, 4);
  }

  // string lights across the houses (night)
  if (sceneIndex === 2) {
    const p0 = [172, 192], c = [264, 238], p1 = [356, 214];
    ctx.beginPath();
    ctx.moveTo(p0[0], p0[1]);
    ctx.quadraticCurveTo(c[0], c[1], p1[0], p1[1]);
    ctx.strokeStyle = "rgba(20,24,40,.8)";
    ctx.lineWidth = 1.6;
    ctx.stroke();
    const cols = ["#ffd166", "#ef476f", "#2ee6c8", "#f78c6b"];
    for (let i = 0; i <= 8; i++) {
      const u = i / 8, v = 1 - u;
      const x = v * v * p0[0] + 2 * v * u * c[0] + u * u * p1[0];
      const y = v * v * p0[1] + 2 * v * u * c[1] + u * u * p1[1];
      const dark = i === 4 && has("bulb");
      line(ctx, x, y, x, y + 6, "rgba(20,24,40,.8)", 1.4);
      if (!dark) circ(ctx, x, y + 10, 10.5, "rgba(255,214,140,.32)");
      circ(ctx, x, y + 10, 5.4, dark ? "#3a4358" : cols[i % 4]);
    }
  }

  // --- lighthouse ------------------------------------------------------------
  poly(ctx, [[492, 330], [530, 300], [592, 300], [632, 330], [632, 344], [492, 344]], P.rock);
  poly(ctx, [[520, 330], [552, 306], [596, 318], [612, 330]], "rgba(255,255,255,.10)");
  // beam (behind the tower head, over the sky and sea)
  const beamOn = sceneIndex !== 1 && !(sceneIndex === 2 && has("beam"));
  if (beamOn) {
    const grad = ctx.createLinearGradient(559, 139, 180, 210);
    grad.addColorStop(0, sceneIndex === 2 ? "rgba(255,236,170,.55)" : "rgba(255,236,170,.30)");
    grad.addColorStop(1, "rgba(255,236,170,0)");
    poly(ctx, [[559, 132], [170, 168], [186, 238], [559, 147]], grad);
  }
  // tapered striped tower
  const tower = [[540, 318], [546, 152], [572, 152], [578, 318]];
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(tower[0][0], tower[0][1]);
  tower.slice(1).forEach(([x, y]) => ctx.lineTo(x, y));
  ctx.closePath();
  ctx.clip();
  ctx.fillStyle = "#f4f1de";
  ctx.fillRect(536, 148, 46, 174);
  ctx.fillStyle = "#c0392b";
  ctx.fillRect(536, 182, 46, 30);
  ctx.fillRect(536, 242, 46, 30);
  ctx.fillRect(536, 300, 46, 22);
  ctx.fillStyle = "rgba(0,0,0,.16)";
  ctx.fillRect(564, 148, 18, 174);
  ctx.restore();
  // tower windows + door
  for (const wy of [222, 282]) {
    rr(ctx, 553, wy, 12, 16, 5);
    ctx.fillStyle = sceneIndex === 1 ? P.windowDark : P.windowLit;
    ctx.fill();
  }
  rr(ctx, 551, 288, 16, 30, 7);
  ctx.fillStyle = "#4a3226";
  ctx.fill();
  // gallery + lamp room + roof + flag
  ctx.fillStyle = "#33394d";
  ctx.fillRect(540, 146, 38, 7);
  for (let i = 0; i < 6; i++) ctx.fillRect(542 + i * 6.4, 138, 2.4, 9);
  rr(ctx, 547, 124, 24, 22, 3);
  ctx.fillStyle = beamOn || sceneIndex === 1 ? "#ffe9a8" : "#5a6478";
  ctx.fill();
  ctx.strokeStyle = "#33394d";
  ctx.lineWidth = 2.4;
  ctx.stroke();
  line(ctx, 559, 124, 559, 146, "#33394d", 2.2);
  if (beamOn) circ(ctx, 559, 135, 20, "rgba(255,233,168,.35)");
  poly(ctx, [[543, 124], [559, 104], [575, 124]], "#a63d40");
  line(ctx, 559, 104, 559, 84, "#33394d", 2.6);
  const wave = Math.sin(t / 350) * 2.5;
  poly(ctx, [[559, 85], [584, 90 + wave], [559, 97]],
    sceneIndex === 0 && has("flag") ? "#12b5a5" : "#e63946");

  // --- boats -----------------------------------------------------------------
  // sailboat
  {
    const y = bob;
    line(ctx, 250, 300 + y, 250, 384 + y, "#5d4037", 3.4);
    poly(ctx, [[254, 306 + y], [254, 378 + y], [294, 378 + y]], "#fdf6e3");
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(254, 306 + y); ctx.lineTo(254, 378 + y); ctx.lineTo(294, 378 + y);
    ctx.closePath(); ctx.clip();
    ctx.fillStyle = sceneIndex === 0 && has("sail") ? "#7b5ea7" : "#e63946";
    ctx.fillRect(250, 334 + y, 48, 15);
    ctx.restore();
    poly(ctx, [[246, 314 + y], [246, 378 + y], [214, 378 + y]], "#f2e3c6");
    poly(ctx, [[250, 300 + y], [266, 305 + y], [250, 311 + y]], "#ffc857");
    poly(ctx, [[208, 382 + y], [300, 382 + y], [284, 402 + y], [224, 402 + y]], "#8a5a3b");
    ctx.fillStyle = "#6e452a";
    ctx.fillRect(208, 382 + y, 92, 6);
    ctx.fillStyle = "rgba(255,255,255,.35)";
    rr(ctx, 216, 406 + y * 0.4, 76, 3, 1.5); ctx.fill();
  }
  // fishing boat
  {
    const y = -bob * 0.8;
    poly(ctx, [[418, 402 + y], [506, 402 + y], [492, 426 + y], [432, 426 + y]], "#38618c");
    ctx.fillStyle = sceneIndex === 1 && has("hull") ? "#d64545" : "#2ec4b6";
    ctx.fillRect(420, 406 + y, 84, 7);
    rr(ctx, 444, 376 + y, 38, 27, 4);
    ctx.fillStyle = "#f4f1de"; ctx.fill();
    rr(ctx, 450, 382 + y, 11, 11, 2);
    ctx.fillStyle = sceneIndex === 1 ? "#9fd4ec" : "#ffd97a"; ctx.fill();
    rr(ctx, 465, 382 + y, 11, 11, 2); ctx.fill();
    poly(ctx, [[440, 376 + y], [463, 364 + y], [486, 376 + y]], "#a63d40");
    line(ctx, 428, 402 + y, 428, 362 + y, "#5d4037", 3);
    line(ctx, 428, 364 + y, 448, 378 + y, "rgba(40,40,60,.6)", 1.6);
    circ(ctx, 428, 360 + y, 4, "#ffc857");
    // crates + net on deck
    ctx.fillStyle = "#b08954";
    ctx.fillRect(488, 388 + y, 15, 14);
    ctx.strokeStyle = "rgba(90,60,30,.7)"; ctx.lineWidth = 1.4;
    ctx.strokeRect(488, 388 + y, 15, 14);
    ctx.fillStyle = "rgba(255,255,255,.32)";
    rr(ctx, 430, 430 + y * 0.4, 62, 3, 1.5); ctx.fill();
  }
  // rowboat
  {
    const y = bob * 0.6;
    poly(ctx, [[66, 424 + y], [152, 424 + y], [138, 442 + y], [80, 442 + y]], "#7a4a2b");
    ctx.fillStyle = "#96603a";
    ctx.fillRect(66, 424 + y, 86, 5);
    line(ctx, 104, 424 + y, 84, 406 + y, "#5d4037", 3.4);
    circ(ctx, 118, 418 + y, 7, "#e63946");
    circ(ctx, 118, 418 + y, 3.4, "#fdf6e3");
  }
  // buoys
  const buoy = (x, y, color) => {
    poly(ctx, [[x - 11, y + 10], [x, y - 14], [x + 11, y + 10]], color);
    ctx.fillStyle = "#fdf6e3";
    ctx.fillRect(x - 8, y - 2, 16, 5);
    circ(ctx, x, y - 16, 3.6, color);
    ctx.fillStyle = "rgba(255,255,255,.35)";
    rr(ctx, x - 14, y + 13, 28, 2.6, 1.3); ctx.fill();
  };
  buoy(360, 434 + bob * 0.5, sceneIndex === 0 && has("buoy") ? "#ffd166" : "#e63946");
  buoy(158, 372 - bob * 0.5, "#f78c6b");

  // --- pier foreground ---------------------------------------------------------
  ctx.fillStyle = "#5d4037";
  ctx.fillRect(0, 452, W, 28);
  ctx.fillStyle = "#6e4c3d";
  for (let x = 0; x < W; x += 46) ctx.fillRect(x, 452, 42, 7);
  ctx.fillStyle = "rgba(0,0,0,.25)";
  ctx.fillRect(0, 452, W, 3);
  for (const px of [30, 210, 390, 560]) {
    ctx.fillStyle = "#4a3226";
    ctx.fillRect(px, 438, 13, 42);
    circ(ctx, px + 6.5, 438, 7.5, "#5d4037");
  }

  // crates with goods (apples at market time)
  {
    ctx.fillStyle = "#a67c52";
    ctx.fillRect(164, 424, 56, 29);
    ctx.strokeStyle = "rgba(90,60,30,.75)";
    ctx.lineWidth = 2;
    ctx.strokeRect(164, 424, 56, 29);
    line(ctx, 164, 438, 220, 438, "rgba(90,60,30,.6)", 2);
    const fruit = sceneIndex === 1
      ? (has("apples") ? "#8ac926" : "#e63946")
      : "#c98f4e";
    const rand = rng(99);
    for (let i = 0; i < 9; i++) {
      circ(ctx, 172 + (i % 5) * 11 + rand() * 3, 420 - Math.floor(i / 5) * 9, 6.4, fruit);
    }
    ctx.fillStyle = "#8a6642";
    ctx.fillRect(226, 432, 40, 21);
    ctx.strokeRect(226, 432, 40, 21);
  }
  // barrels + rope coil
  for (const bx of [288, 312]) {
    rr(ctx, bx, 424, 21, 29, 6);
    ctx.fillStyle = "#8a5a3b"; ctx.fill();
    ctx.fillStyle = "rgba(40,26,16,.65)";
    ctx.fillRect(bx, 432, 21, 3.4);
    ctx.fillRect(bx, 444, 21, 3.4);
  }
  ctx.strokeStyle = "#d9c39a";
  ctx.lineWidth = 3.4;
  for (const r of [13, 9, 5]) {
    ctx.beginPath();
    ctx.arc(456, 446, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  // market umbrella (morning)
  if (sceneIndex === 1) {
    line(ctx, 405, 452, 405, 384, "#5d4037", 3.6);
    const c1 = has("umbrella") ? "#ef476f" : "#f4842c";
    for (let i = 0; i < 6; i++) {
      const a0 = Math.PI + (i / 6) * Math.PI;
      const a1 = Math.PI + ((i + 1) / 6) * Math.PI;
      ctx.beginPath();
      ctx.moveTo(405, 384);
      ctx.arc(405, 384, 52, a0, a1);
      ctx.closePath();
      ctx.fillStyle = i % 2 ? "#fdf6e3" : c1;
      ctx.fill();
    }
    circ(ctx, 405, 330, 4, c1);
    ctx.fillStyle = "#a67c52";
    ctx.fillRect(376, 428, 58, 24);
    ctx.strokeStyle = "rgba(90,60,30,.75)";
    ctx.lineWidth = 2;
    ctx.strokeRect(376, 428, 58, 24);
    const cols = ["#ffd166", "#ef476f", "#8ac926", "#f78c6b", "#ffd166", "#ef476f"];
    cols.forEach((c, i) => circ(ctx, 384 + i * 9.4, 424, 5.6, c));
  }

  // lantern posts
  const lantern = (x, glowColor, coreColor) => {
    line(ctx, x, 452, x, 402, "#2e3448", 4.4);
    circ(ctx, x, 390, 26, glowColor);
    rr(ctx, x - 9, 378, 18, 24, 4);
    ctx.fillStyle = "#2e3448"; ctx.fill();
    rr(ctx, x - 6, 381, 12, 18, 3);
    ctx.fillStyle = coreColor; ctx.fill();
    poly(ctx, [[x - 12, 378], [x, 368], [x + 12, 378]], "#2e3448");
  };
  if (sceneIndex === 0 && has("lantern")) {
    lantern(332, "rgba(90,255,170,.34)", "#7dffb0");
  } else {
    lantern(332, sceneIndex === 1 ? "rgba(255,220,150,.14)" : "rgba(255,205,110,.34)",
      sceneIndex === 1 ? "#e8e2cc" : "#ffd97a");
  }
  lantern(600, sceneIndex === 1 ? "rgba(255,220,150,.14)" : "rgba(255,205,110,.30)",
    sceneIndex === 1 ? "#e8e2cc" : "#ffd97a");

  // cat sitting on the pier
  if (!(sceneIndex === 0 && has("cat"))) {
    const ink = sceneIndex === 1 ? "#3d405b" : "#232338";
    ctx.fillStyle = ink;
    ctx.beginPath(); // body
    ctx.ellipse(96, 436, 13, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    circ(ctx, 96, 416, 10.5, ink); // head
    poly(ctx, [[87, 410], [89, 399], [95, 407]], ink); // ears
    poly(ctx, [[105, 410], [103, 399], [97, 407]], ink);
    ctx.strokeStyle = ink; // tail curling round
    ctx.lineWidth = 5;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(107, 448);
    ctx.quadraticCurveTo(126, 450, 122, 434);
    ctx.stroke();
    circ(ctx, 92.5, 415, 1.8, "#ffd97a"); // eyes
    circ(ctx, 99.5, 415, 1.8, "#ffd97a");
  }

  // pigeons
  const pigeon = (x, y) => {
    ctx.fillStyle = "#8d99ae";
    ctx.beginPath();
    ctx.ellipse(x, y, 11, 8, -0.25, 0, Math.PI * 2);
    ctx.fill();
    circ(ctx, x + 10, y - 7, 5, "#5d6b82");
    poly(ctx, [[x + 14, y - 7], [x + 20, y - 5], [x + 14, y - 4]], "#f4842c");
    poly(ctx, [[x - 10, y - 2], [x - 20, y - 8], [x - 12, y + 4]], "#6c7a90");
    circ(ctx, x + 11.5, y - 8, 1.4, "#14181f");
    line(ctx, x - 2, y + 7, x - 2, y + 12, "#f4842c", 1.8);
    line(ctx, x + 4, y + 7, x + 4, y + 12, "#f4842c", 1.8);
  };
  pigeon(498, 442);
  if (sceneIndex === 1 && has("pigeon")) pigeon(532, 446);

  // seagull on the left pier post
  {
    ctx.fillStyle = "#f4f6f8";
    ctx.beginPath();
    ctx.ellipse(36, 428, 13, 8.5, -0.15, 0, Math.PI * 2);
    ctx.fill();
    circ(ctx, 48, 420, 6, "#f4f6f8");
    poly(ctx, [[53, 420], [62, 422], [53, 424]], "#f4842c");
    circ(ctx, 49.5, 419, 1.5, "#14181f");
    ctx.fillStyle = "#c9d4de";
    ctx.beginPath();
    ctx.ellipse(32, 427, 9, 5, -0.3, 0, Math.PI * 2);
    ctx.fill();
    line(ctx, 34, 436, 34, 442, "#f4842c", 2);
    line(ctx, 40, 436, 40, 442, "#f4842c", 2);
  }

  // little snowman (night)
  if (sceneIndex === 2 && !has("snowman")) {
    circ(ctx, 580, 440, 14, "#eef4fb");
    circ(ctx, 580, 418, 10, "#f7fbff");
    circ(ctx, 576.5, 416, 1.6, "#232338");
    circ(ctx, 583.5, 416, 1.6, "#232338");
    poly(ctx, [[580, 419], [592, 421], [580, 423]], "#f4842c");
    ctx.fillStyle = "#e63946";
    ctx.fillRect(570, 425, 20, 5);
    ctx.fillRect(584, 425, 5, 13);
    circ(ctx, 580, 438, 1.8, "#232338");
    circ(ctx, 580, 445, 1.8, "#232338");
    line(ctx, 568, 436, 554, 426, "#5d4037", 3);
    line(ctx, 592, 436, 604, 424, "#5d4037", 3);
  }
}
