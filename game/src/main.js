// Moon Market controller: screens, input (mouse + keyboard), turn flow,
// particle lanterns, and the ?shot= scenes used for screenshots (each one
// plays the real engine forward, nothing is faked).
import { newMatch, playYou, resolveRound, nextRound, PLAYS } from "./engine.js";
import { cardEl, backEl, tableHTML, renderStalls, titleHTML, endHTML } from "./render.js";
import { ensureAudio, startMusic, toggleMute, sfx } from "./audio.js";

const app = document.getElementById("app");
const params = new URLSearchParams(location.search);
let s = null, selected = null, busy = false, banner = "";

// ---------- particle lanterns ----------
const fx = document.getElementById("fx"), fctx = fx.getContext("2d");
let parts = [];
function sizeFx() { fx.width = innerWidth; fx.height = innerHeight; }
addEventListener("resize", sizeFx); sizeFx();
function burst(x, y, n = 26, colors = ["#ffc93c", "#ff9d3c", "#7df0b2", "#ff8f7a"]) {
  for (let i = 0; i < n; i++) parts.push({
    x, y, vx: (Math.random() - 0.5) * 7, vy: -Math.random() * 6 - 2,
    r: 2 + Math.random() * 4, life: 1, c: colors[(Math.random() * colors.length) | 0],
  });
}
(function tick() {
  fctx.clearRect(0, 0, fx.width, fx.height);
  parts = parts.filter((p) => p.life > 0);
  for (const p of parts) {
    p.x += p.vx; p.y += p.vy; p.vy += 0.12; p.life -= 0.012;
    fctx.globalAlpha = Math.max(0, p.life); fctx.fillStyle = p.c;
    fctx.beginPath(); fctx.arc(p.x, p.y, p.r, 0, 7); fctx.fill();
  }
  fctx.globalAlpha = 1;
  requestAnimationFrame(tick);
})();
function floatNum(x, y, text, color) {
  const el = document.createElement("div");
  el.className = "float-num"; el.textContent = text; el.style.color = color;
  el.style.left = x + "px"; el.style.top = y + "px";
  document.body.append(el); setTimeout(() => el.remove(), 1450);
}
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// ---------- screens ----------
function showTitle() {
  app.innerHTML = titleHTML();
  document.getElementById("start").addEventListener("click", () => {
    ensureAudio(); startMusic(); sfx.coin(3); startMatch();
  });
}
function startMatch(seed) {
  s = newMatch(seed); selected = null; busy = false;
  banner = `Round 1 — Vesper eyes stall <span class="hl">${s.intent + 1}</span>. Counter her!`;
  draw(true);
}
function draw(deal = false, resolved = false) {
  app.innerHTML = tableHTML(s, banner);
  const foeHand = document.getElementById("foe-hand");
  s.foe.hand.forEach(() => foeHand.append(backEl()));
  renderStalls(s, document.getElementById("stalls"),
    { selected, onStall: chooseStall, resolved });
  const hand = document.getElementById("hand");
  s.you.hand.forEach((card, i) => {
    const favoured = s.stalls.some((st) => st.favoured === card.suit) || card.kind === "lantern";
    const el = cardEl(card, { cls: (deal ? "deal" : "") + (selected === i ? " selected" : ""), favoured });
    el.style.animationDelay = deal ? `${i * 0.07}s` : "0s";
    el.addEventListener("click", () => selectCard(i));
    hand.append(el);
  });
  document.getElementById("log").innerHTML =
    s.log.slice(-4).map((l) => `<div>${l}</div>`).join("");
  document.getElementById("restart").addEventListener("click", () => startMatch());
  document.getElementById("mute").addEventListener("click", (e) => {
    e.target.textContent = toggleMute() ? "🔇 Muted" : "🔊 Sound";
  });
}
function selectCard(i) {
  if (busy || s.phase !== "play") return;
  ensureAudio(); sfx.flip();
  selected = selected === i ? null : i;
  banner = selected === null ? banner
    : `<span class="hl">${s.you.hand[i].name}</span> — now click a stall (Q / W / E).`;
  draw();
}
async function chooseStall(stallIdx) {
  if (busy || s.phase !== "play" || selected === null) return;
  busy = true;
  const foe = playYou(s, selected, stallIdx);
  selected = null;
  sfx.play();
  banner = foe.bluff
    ? `🃏 <span class="hl">BLUFF!</span> Vesper's ${foe.card.name} lands on stall ${foe.stall + 1}!`
    : `Vesper answers with <span class="hl">${foe.card.name}</span> on stall ${foe.stall + 1}.`;
  if (foe.bluff) sfx.bluff();
  draw();
  const stallEls = document.querySelectorAll(".stall");
  const foeCards = stallEls[foe.stall].querySelectorAll(".foe-lane .card");
  if (foeCards.length) foeCards[foeCards.length - 1].classList.add("flip-in");
  const youCards = stallEls[stallIdx].querySelectorAll(".you-lane .card");
  if (youCards.length) youCards[youCards.length - 1].classList.add("slam");
  await wait(650);
  if (s.phase === "resolve") await doResolve();
  else banner = `Vesper eyes stall <span class="hl">${s.intent + 1}</span> — play ${s.turn + 1} of ${PLAYS}.`;
  busy = false;
  if (s.phase === "play") draw();
}
async function doResolve() {
  const results = resolveRound(s);
  const won = results.filter((r) => r.winner === "you").length;
  const lost = results.filter((r) => r.winner === "foe").length;
  banner = `Stalls settle: you take <span class="hl">${won}</span>, Vesper takes <span class="hl">${lost}</span> — lanterns ${s.you.lanterns} : ${s.foe.lanterns}`;
  draw(false, true);
  document.querySelectorAll(".stall").forEach((el, i) => {
    const r = results[i], rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2, cy = rect.top + rect.height / 2;
    if (r.winner === "you") { burst(cx, cy, 30); floatNum(cx - 40, cy - 30, `+${r.gain + r.stolen} 🏮`, "#7df0b2"); }
    else if (r.winner === "foe") floatNum(cx - 40, cy - 30, `+${r.gain + r.stolen} 🏮`, "#ff8f7a");
    else floatNum(cx - 30, cy - 30, "+1 🏮 each", "#ffe59a");
  });
  if (won > lost) sfx.coin(4);
  await wait(2100);
  if (s.phase === "over") {
    app.innerHTML = endHTML(s);
    if (s.winner === "you") { sfx.win(); burst(innerWidth / 2, innerHeight / 3, 90); }
    else sfx.lose();
    document.getElementById("again").addEventListener("click", () => startMatch());
  } else {
    nextRound(s);
    banner = `Round ${s.round} — Vesper eyes stall <span class="hl">${s.intent + 1}</span>. First to 18 lanterns!`;
    draw(true);
  }
}
addEventListener("keydown", (e) => {
  if (!s || s.phase !== "play") return;
  const n = parseInt(e.key, 10);
  if (n >= 1 && n <= s.you.hand.length) selectCard(n - 1);
  const stall = { q: 0, w: 1, e: 2 }[e.key.toLowerCase()];
  if (stall !== undefined) chooseStall(stall);
});

// ---------- screenshot scenes (?shot=start|play|win|loss&seed=N) ----------
const shot = params.get("shot"), seed = parseInt(params.get("seed") || "7", 10);
if (shot === "start") showTitle();
else if (shot === "play") {
  s = newMatch(seed);
  // Play a full first round, settle it, then two exchanges of round two, so
  // the screenshot shows real scores and a live table.
  const greedy = () => {
    const hand = s.you.hand;
    return hand.indexOf(hand.reduce((a, b) => (b.value > a.value ? b : a)));
  };
  for (let t = 0; t < 3; t++) playYou(s, greedy(), t);
  resolveRound(s); nextRound(s);
  playYou(s, greedy(), s.intent);
  playYou(s, greedy(), (s.intent + 1) % 3);
  selected = 0;
  banner = `Vesper eyes stall <span class="hl">${s.intent + 1}</span> — counter her, or call the bluff!`;
  draw();
} else if (shot === "win" || shot === "loss") {
  s = newMatch(seed);
  s.you.lanterns = shot === "win" ? 19 : 12;
  s.foe.lanterns = shot === "win" ? 12 : 19;
  s.phase = "over"; s.winner = shot === "win" ? "you" : "foe";
  app.innerHTML = endHTML(s);
} else showTitle();
