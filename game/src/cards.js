// Moon Market — the deck. Four suits told apart by colour AND shape, so a card
// reads at thumbnail size: Ember (red triangle), Tide (blue circle),
// Leaf (green diamond), Star (gold square). Special cards bend one rule each.
export const SUITS = {
  ember: { name: "Ember", glyph: "▲", color: "#ff5a3c", soft: "#ffb199", dark: "#7a1e0e" },
  tide:  { name: "Tide",  glyph: "●", color: "#38b6ff", soft: "#a8e2ff", dark: "#0d4a73" },
  leaf:  { name: "Leaf",  glyph: "◆", color: "#3ddc84", soft: "#a9f2c6", dark: "#0f5c33" },
  star:  { name: "Star",  glyph: "■", color: "#ffc93c", soft: "#ffe59a", dark: "#7a5600" },
};
export const SUIT_KEYS = Object.keys(SUITS);

// kind: plain | mirror | thief | anchor | firework | lantern
//  mirror   value = the strongest rival card in its stall (min 3)
//  thief    if its stall is won, steal 2 lanterns from the rival
//  anchor   +3 while its stall is losing (a comeback card)
//  firework +2 for every other card in its stall, both sides
//  lantern  wild suit: always counts as the stall's favoured suit
const SPECIALS = [
  { kind: "mirror",   name: "Mirror Merchant", suit: "tide",  value: 3, text: "Copies the strongest rival card here (min 3)." },
  { kind: "thief",    name: "Lantern Thief",   suit: "ember", value: 4, text: "Win this stall: steal 2 lanterns." },
  { kind: "anchor",   name: "Harbour Anchor",  suit: "leaf",  value: 3, text: "+3 while this stall is losing." },
  { kind: "firework", name: "Firework Cart",   suit: "star",  value: 2, text: "+2 for every other card in this stall." },
  { kind: "lantern",  name: "Paper Lantern",   suit: "star",  value: 5, text: "Wild suit — always favoured here." },
  { kind: "thief",    name: "Pickpocket Pup",  suit: "leaf",  value: 3, text: "Win this stall: steal 2 lanterns." },
];
const NAMES = {
  ember: ["Cinder Cake", "Forge Bellows", "Pepper String", "Kiln Cat", "Ember Kettle", "Dragon Noodles", "Coal Sprite", "Sun Pepper"],
  tide:  ["Pearl Oyster", "Rain Barrel", "Tide Clock", "Shell Trumpet", "Moon Jelly", "Ferry Ticket", "Coral Comb", "Wave Jar"],
  leaf:  ["Mint Bundle", "Moss Umbrella", "Herb Ladder", "Fig Basket", "Fern Fan", "Seed Vault", "Tea Garden", "Vine Swing"],
  star:  ["Comet Candy", "Star Map", "Gilded Abacus", "Night Postman", "Moon Cake", "Wish Coin", "Aurora Silk", "Pocket Eclipse"],
};
let uid = 0;
export function buildDeck(rng) {
  const deck = [];
  for (const suit of SUIT_KEYS)
    for (let v = 1; v <= 8; v++)
      deck.push({ id: uid++, suit, value: v, kind: "plain", name: NAMES[suit][v - 1], text: "" });
  for (const s of SPECIALS) deck.push({ id: uid++, ...s });
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}
export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
