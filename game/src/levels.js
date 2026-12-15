// The six evenings of the harbor market. Each level is one district at one
// hour of dusk: its own palette, a rising count of differences, and a
// subtlety dial that makes later changes smaller, closer in colour, and
// shorter in distance — fair, but harder to catch at a glance.

export const PANEL = { w: 612, h: 548 }; // one picture, in scene coordinates

export const LEVELS = [
  {
    name: 'Lantern Row',
    blurb: 'First lamps on the boardwalk',
    seed: 'lantern-row',
    differences: 5,
    seconds: 150,
    hints: 3,
    subtlety: 0.0,
    palette: {
      skyTop: '#274b73', skyMid: '#3f7d8c', skyLow: '#e8a56b',
      hill: '#2c4a63', roof: '#33415e', wallA: '#7a5a44', wallB: '#8a6a4e',
      awningA: '#c7503f', awningB: '#e9d8b4', board: '#6b4a33', boardDark: '#553a28',
      water: '#1d3a52', accent: '#ffb454', moon: '#f7e7bd',
    },
  },
  {
    name: "Fishmonger's Wharf",
    blurb: 'Blue hour over the moored boats',
    seed: 'fishmongers-wharf',
    differences: 6,
    seconds: 150,
    hints: 3,
    subtlety: 0.2,
    palette: {
      skyTop: '#1d3560', skyMid: '#35608a', skyLow: '#d98a63',
      hill: '#223d5c', roof: '#2a3757', wallA: '#6d5a4a', wallB: '#7d6852',
      awningA: '#2e7d86', awningB: '#e6ddc0', board: '#5f4634', boardDark: '#4a3628',
      water: '#17344e', accent: '#ffc46b', moon: '#f4ecd2',
    },
  },
  {
    name: 'Spice Alley',
    blurb: 'Plum dusk, sacks of saffron and chili',
    seed: 'spice-alley',
    differences: 7,
    seconds: 165,
    hints: 3,
    subtlety: 0.4,
    palette: {
      skyTop: '#3a2a5e', skyMid: '#7a4470', skyLow: '#eda06a',
      hill: '#3c2f57', roof: '#402f52', wallA: '#855c42', wallB: '#96684a',
      awningA: '#b83a5e', awningB: '#f0dcb2', board: '#6e4630', boardDark: '#573726',
      water: '#2c2a52', accent: '#ffcf6e', moon: '#f9eecb',
    },
  },
  {
    name: 'Tea Garden Terrace',
    blurb: 'Emerald shade, steam over the cups',
    seed: 'tea-garden-terrace',
    differences: 8,
    seconds: 180,
    hints: 3,
    subtlety: 0.55,
    palette: {
      skyTop: '#173f3a', skyMid: '#2e6b5e', skyLow: '#d9b878',
      hill: '#1f4a42', roof: '#27473e', wallA: '#77644a', wallB: '#867154',
      awningA: '#3f8a5a', awningB: '#eee3c2', board: '#644631', boardDark: '#4f3726',
      water: '#14383e', accent: '#ffd27a', moon: '#f6ecc8',
    },
  },
  {
    name: 'Moonlit Marina',
    blurb: 'Deep navy, masts against the moon',
    seed: 'moonlit-marina',
    differences: 9,
    seconds: 180,
    hints: 3,
    subtlety: 0.75,
    palette: {
      skyTop: '#101c42', skyMid: '#27406e', skyLow: '#7d86b8',
      hill: '#1a2c50', roof: '#1f2c4e', wallA: '#5f5648', wallB: '#6e6352',
      awningA: '#46629e', awningB: '#dfe0cc', board: '#52402f', boardDark: '#403124',
      water: '#101f3e', accent: '#ffbe5c', moon: '#faf3da',
    },
  },
  {
    name: 'Festival Night',
    blurb: 'Crimson and gold, the whole harbor lit',
    seed: 'festival-night',
    differences: 10,
    seconds: 195,
    hints: 4,
    subtlety: 0.9,
    palette: {
      skyTop: '#2a1440', skyMid: '#5e2450', skyLow: '#e07a4e',
      hill: '#341c44', roof: '#3a2145', wallA: '#7d5138', wallB: '#8f5f40',
      awningA: '#c22f3d', awningB: '#f4d98a', board: '#6b4028', boardDark: '#54311f',
      water: '#241838', accent: '#ffd166', moon: '#fdf0c4',
    },
  },
];

/** Item paint colours; index 0..7, neighbours are closer hues for late levels. */
export const ITEM_COLORS = [
  '#d94f3d', // vermilion
  '#e8873a', // marigold
  '#e9c44a', // saffron
  '#7fae4c', // leaf
  '#2e9e8f', // jade
  '#3a7bd5', // harbor blue
  '#7a5fc0', // violet
  '#c94f8a', // peony
];
