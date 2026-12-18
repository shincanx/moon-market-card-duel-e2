// DOM rendering for Moon Market: cards, stalls, scoreboard, screens.
import { SUITS } from "./cards.js";
import { stallPower, TARGET, MAX_ROUNDS } from "./engine.js";

export const ART = {
  ember: "🔥", tide: "🌊", leaf: "🍃", star: "✨",
  mirror: "🪞", thief: "🏮", anchor: "⚓", firework: "🎆", lantern: "🏮",
};
const STALL_NAMES = ["Noodle Stall", "Pearl Stall", "Firework Stall"];

export function cardEl(card, opts = {}) {
  const suit = SUITS[card.suit];
  const el = document.createElement("div");
  el.className = "card" + (card.kind !== "plain" ? " special" : "") + (opts.cls ? " " + opts.cls : "");
  el.style.setProperty("--suit", suit.color);
  el.style.setProperty("--suit-soft", suit.soft);
  el.style.setProperty("--suit-dark", suit.dark);
  el.title = `${card.name} — ${suit.name} ${card.value}${card.text ? ". " + card.text : ""}`;
  el.innerHTML = `
    ${opts.favoured ? '<div class="fav-tag">★ FAVOURED +2</div>' : ""}
    <div class="top"><div class="value">${card.value}</div><div class="glyph">${suit.glyph}</div></div>
    <div class="art">${ART[card.kind] && card.kind !== "plain" ? ART[card.kind] : ART[card.suit]}</div>
    <div class="cname">${card.name}</div>
    <div class="ctext">${card.text || suit.name + " goods"}</div>`;
  return el;
}
export function backEl() {
  const el = document.createElement("div");
  el.className = "card back"; el.textContent = "☾";
  return el;
}
export function tableHTML(s, banner) {
  return `
  <div class="moon"></div><div class="stars"></div>
  <div class="topbar">
    <div class="logo">☾ MOON MARKET</div>
    <div class="scoreboard">
      <div class="score you"><span class="who">YOU</span><span class="num" id="score-you">${s.you.lanterns}</span><span>🏮</span></div>
      <div class="target">first to <b>${TARGET} lanterns</b><br>round <b>${Math.min(s.round, MAX_ROUNDS)} / ${MAX_ROUNDS}</b></div>
      <div class="score foe"><span>🏮</span><span class="num" id="score-foe">${s.foe.lanterns}</span><span class="who">VESPER</span></div>
    </div>
    <button class="icon-btn" id="mute">🔊 Sound</button>
    <button class="icon-btn" id="restart">↻ New match</button>
  </div>
  <div class="foe-row">
    <div class="foe-face"><div class="avatar">🦉</div><div class="name">Madame Vesper</div>
      <div class="mood" id="mood">${mood(s)}</div></div>
    <div class="foe-hand" id="foe-hand"></div>
  </div>
  <div class="stalls" id="stalls"></div>
  <div class="banner" id="banner">${banner}</div>
  <div class="hand-wrap">
    <div class="hand-label" id="hand-label">YOUR HAND — pick a card, then a stall &nbsp;·&nbsp; keys 1–6 + Q/W/E</div>
    <div class="hand" id="hand"></div>
  </div>
  <div class="log" id="log"></div>`;
}
function mood(s) {
  if (s.phase === "over") return s.winner === "you" ? "“Impossible… my lanterns!”" : "“The market always collects.”";
  const d = s.foe.lanterns - s.you.lanterns;
  if (d >= 5) return "“Darling, you haggle like a tourist.”";
  if (d <= -5) return "“Hmph. Beginner's luck, surely.”";
  return "“Show me your best goods, dear.”";
}
export function renderStalls(s, root, { selected, onStall, resolved }) {
  root.innerHTML = "";
  s.stalls.forEach((st, i) => {
    const fav = SUITS[st.favoured];
    const el = document.createElement("div");
    el.className = "stall" + (selected !== null && s.phase === "play" ? " targetable" : "");
    el.style.setProperty("--awning", fav.color);
    if (resolved && s.lastResolve) {
      const w = s.lastResolve[i].winner;
      if (w) el.classList.add(w === "you" ? "won-you" : "won-foe");
    }
    el.innerHTML = `
      ${s.phase === "play" && s.intent === i ? '<div class="intent">👁 VESPER EYES THIS STALL</div>' : ""}
      <div class="stall-head"><div class="stall-name">${STALL_NAMES[i]}</div>
        <div class="fav" style="background:${fav.soft}">${fav.glyph} ${fav.name} +2</div></div>
      <div class="lane-label">VESPER</div><div class="lane foe-lane"></div>
      <div class="power"><div class="p foe">${stallPower(s, i, "foe")}</div>
        <div class="vs">— POWER —</div><div class="p you">${stallPower(s, i, "you")}</div></div>
      <div class="lane you-lane"></div><div class="lane-label">YOU</div>`;
    const foeLane = el.querySelector(".foe-lane"), youLane = el.querySelector(".you-lane");
    st.foe.forEach((c) => foeLane.append(cardEl(c, { favoured: c.suit === st.favoured || c.kind === "lantern" })));
    st.you.forEach((c) => youLane.append(cardEl(c, { favoured: c.suit === st.favoured || c.kind === "lantern" })));
    if (!st.foe.length) foeLane.innerHTML = '<div style="color:var(--dim);font-size:30px">· · ·</div>';
    if (!st.you.length) youLane.innerHTML = '<div style="color:var(--dim);font-size:30px">· · ·</div>';
    el.addEventListener("click", () => onStall(i));
    root.append(el);
  });
}
export function titleHTML() {
  return `
  <div class="moon"></div><div class="stars"></div>
  <div class="screen">
    <div class="lantern-row"><span>🏮</span><span>🏮</span><span>🏮</span><span>🏮</span><span>🏮</span></div>
    <div class="kicker">A LANTERN AUCTION CARD DUEL</div>
    <h1 class="title">MOON<br>MARKET</h1>
    <p class="subtitle">Out-haggle <b>Madame Vesper</b> across three night-market stalls.
      She telegraphs where she'll strike — <b>counter-pick her, or call her bluff.</b>
      First to <b>18 lanterns</b> owns the market.</p>
    <div class="rules">
      <div class="rule"><span class="rh">▲ ● ◆ ■ Four suits</span>Each stall favours one suit: favoured cards get <b>+2 power</b>. Win a stall's power duel to take its lanterns.</div>
      <div class="rule"><span class="rh">👁 Read her eyes</span>Vesper marks the stall she wants before you play — but one time in five, she bluffs. Dump a dud, or defend in force?</div>
      <div class="rule"><span class="rh">★ Special goods</span>Mirrors copy her best card, thieves steal lanterns, anchors rescue losing stalls, fireworks love a crowd.</div>
    </div>
    <button class="btn" id="start">🏮 Open the Market</button>
    <div style="color:var(--dim);font-size:14px">Mouse or keys 1–6 + Q/W/E · 6 rounds · ~3 minutes</div>
  </div>`;
}
export function endHTML(s) {
  const won = s.winner === "you";
  return `
  <div class="moon"></div><div class="stars"></div>
  <div class="screen">
    <div class="lantern-row"><span>${won ? "🏮" : "🌑"}</span><span>${won ? "🎆" : "🦉"}</span><span>${won ? "🏮" : "🌑"}</span></div>
    <div class="kicker">${won ? "THE MARKET IS YOURS" : "VESPER KEEPS THE MARKET"}</div>
    <h1 class="title">${won ? "YOU WIN!" : "YOU LOSE"}</h1>
    <p class="subtitle">${won
      ? "Every lantern in the night market burns with your name on it. Madame Vesper bows — and starts plotting the rematch."
      : "Madame Vesper sweeps your lanterns into her cart, smiling. “Come back tomorrow night, dear. Bring better goods.”"}</p>
    <div class="final-score"><span class="you">YOU ${s.you.lanterns} 🏮</span> &nbsp;—&nbsp; <span class="foe">${s.foe.lanterns} 🏮 VESPER</span></div>
    <button class="btn" id="again">↻ Play Again</button>
  </div>`;
}
