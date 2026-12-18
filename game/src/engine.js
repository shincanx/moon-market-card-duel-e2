// Moon Market rules engine — pure state, no DOM. Three market stalls, each
// favouring one suit (+2 per favoured card). You and Madame Vesper alternate
// playing one card; she telegraphs her stall first (and bluffs sometimes), so
// every card you play is a counter-pick. Win a stall by total power, take
// lanterns; first to 18 lanterns (or ahead after 6 rounds) wins the market.
import { buildDeck, mulberry32, SUIT_KEYS } from "./cards.js";

export const TARGET = 18, MAX_ROUNDS = 6, HAND = 6, PLAYS = 3;

export function newMatch(seed = (Math.random() * 1e9) | 0) {
  const rng = mulberry32(seed);
  const s = {
    rng, seed, round: 1, turn: 0, phase: "play", // play | resolve | over
    you: side(rng), foe: side(rng),
    stalls: [], intent: 0, log: [], lastResolve: null, winner: null,
  };
  startRound(s);
  return s;
}
function side(rng) {
  const deck = buildDeck(rng);
  return { deck, hand: deck.splice(0, HAND), lanterns: 0, discard: [] };
}
export function startRound(s) {
  const fav = [...SUIT_KEYS].sort(() => s.rng() - 0.5).slice(0, 3);
  s.stalls = fav.map((f) => ({ favoured: f, you: [], foe: [] }));
  s.turn = 0; s.phase = "play"; s.lastResolve = null;
  for (const p of [s.you, s.foe])
    while (p.hand.length < HAND && p.deck.length) p.hand.push(p.deck.pop());
  foeCommit(s);
  s.log.push(`Round ${s.round}: Vesper eyes stall ${s.intent + 1}…`);
}
// Vesper telegraphs the stall she most wants: where she is behind but close,
// or where her favoured suit is strongest. Bluffs 1 time in 5.
function foeIntent(s) {
  let best = 0, bestScore = -1e9;
  s.stalls.forEach((st, i) => {
    const diff = stallPower(s, i, "foe") - stallPower(s, i, "you");
    const suitCards = s.foe.hand.filter((c) => c.suit === st.favoured).length;
    const score = -Math.abs(diff - 2) + suitCards * 1.5 + s.rng() * 2;
    if (score > bestScore) { bestScore = score; best = i; }
  });
  return best;
}
export function cardPower(s, stallIdx, who, card) {
  const st = s.stalls[stallIdx];
  let v = card.value;
  if (card.kind === "mirror") {
    const rival = who === "you" ? st.foe : st.you;
    v = Math.max(3, ...rival.map((c) => c.value));
  }
  if (card.kind === "firework") v += 2 * (st.you.length + st.foe.length - 1);
  if (card.kind === "anchor") {
    const mine = rawTotal(s, stallIdx, who), theirs = rawTotal(s, stallIdx, who === "you" ? "foe" : "you");
    if (mine < theirs) v += 3;
  }
  if (card.kind === "lantern" || card.suit === st.favoured) v += 2;
  return v;
}
function rawTotal(s, i, who) {
  return s.stalls[i][who].reduce((sum, c) => sum + c.value, 0);
}
export function stallPower(s, i, who) {
  return s.stalls[i][who].reduce((sum, c) => sum + cardPower(s, i, who, c), 0);
}
export function playYou(s, handIdx, stallIdx) {
  if (s.phase !== "play" || s.turn >= PLAYS) return null;
  const [card] = s.you.hand.splice(handIdx, 1);
  s.stalls[stallIdx].you.push(card);
  s.log.push(`You play ${card.name} (${card.value}) on stall ${stallIdx + 1}.`);
  const foeCard = foeReveal(s);
  s.turn++;
  if (s.turn >= PLAYS) s.phase = "resolve";
  else foeCommit(s);
  return foeCard;
}
// Vesper commits her card face-down BEFORE you play: her eyes (intent) show
// the stall she chose — unless she is bluffing, when they point elsewhere.
// That makes the telegraph real information you can counter-pick against.
function foeCommit(s) {
  const stall = foeIntent(s);
  const bluff = s.rng() < 0.2;
  s.intent = bluff ? (stall + 1 + ((s.rng() * 2) | 0)) % 3 : stall;
  const hand = s.foe.hand;
  // Value each card by the swing it makes on that stall; keep the biggest
  // card back when already winning the stall by a lot (readable thrift).
  let best = 0, bestScore = -1e9;
  hand.forEach((c, i) => {
    const before = stallPower(s, stall, "foe") - stallPower(s, stall, "you");
    s.stalls[stall].foe.push(c);
    const after = stallPower(s, stall, "foe") - stallPower(s, stall, "you");
    s.stalls[stall].foe.pop();
    let score = (after - before) * 2 - c.value * 0.35 + s.rng() * 1.2;
    if (before >= 5) score -= c.value;              // don't waste on a won stall
    if (after < 0 && before < -4) score -= c.value; // don't throw into a lost stall
    if (c.kind === "thief" && after > 0) score += 3;
    if (score > bestScore) { bestScore = score; best = i; }
  });
  const [card] = hand.splice(best, 1);
  s.pending = { card, stall, bluff };
}
function foeReveal(s) {
  const { card, stall, bluff } = s.pending;
  s.stalls[stall].foe.push(card);
  s.log.push(bluff
    ? `Vesper bluffs! ${card.name} (${card.value}) lands on stall ${stall + 1}.`
    : `Vesper plays ${card.name} (${card.value}) on stall ${stall + 1}.`);
  return { card, stall, bluff };
}
export function resolveRound(s) {
  const results = s.stalls.map((st, i) => {
    const y = stallPower(s, i, "you"), f = stallPower(s, i, "foe");
    const winner = y === f ? null : y > f ? "you" : "foe";
    let gain = winner ? 2 + (Math.abs(y - f) >= 6 ? 2 : Math.abs(y - f) >= 3 ? 1 : 0) : 1;
    let stolen = 0;
    if (winner && st[winner].some((c) => c.kind === "thief")) stolen = 2;
    return { you: y, foe: f, winner, gain, stolen };
  });
  for (const r of results) {
    if (!r.winner) { s.you.lanterns += 1; s.foe.lanterns += 1; continue; }
    const w = r.winner === "you" ? s.you : s.foe;
    const l = r.winner === "you" ? s.foe : s.you;
    w.lanterns += r.gain;
    const take = Math.min(r.stolen, l.lanterns);
    l.lanterns -= take; w.lanterns += take; r.stolen = take;
  }
  s.lastResolve = results;
  for (const st of s.stalls) {
    s.you.discard.push(...st.you); s.foe.discard.push(...st.foe);
  }
  const done = s.you.lanterns >= TARGET || s.foe.lanterns >= TARGET || s.round >= MAX_ROUNDS;
  if (done && s.you.lanterns !== s.foe.lanterns) {
    s.phase = "over";
    s.winner = s.you.lanterns > s.foe.lanterns ? "you" : "foe";
  } else if (done) { s.round++; startRound(s); s.log.push("Tied! Sudden-death round."); }
  else { s.round++; }
  return results;
}
export function nextRound(s) { if (s.phase !== "over") startRound(s); }
