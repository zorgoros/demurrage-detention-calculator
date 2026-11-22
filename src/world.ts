// The island: a small port drawn with mostahub.com's scene kit (assets/js/scenes.js) and moved by its world engine
// (assets/js/insights-world.js). A ship and a crane at the quay, the yard, the gate, the road to the consignee's shed and the
// empty depot; behind the yard, a rail siding with a station. The selected option's container (or wagon) moves day by day along
// its clocks, its beacon turns from green (free days) through the bands' colours, and a flag stands where the free days end.
import type { Equipment } from './cases.ts';

type Pt = [number, number];
type Item = { y: number; s: string };
// The site's kit is plain JavaScript loaded before this bundle.
declare global {
  interface Window {
    Scenes?: any;
    InsightsWorld?: { mount: (cfg: any) => { wake: () => void } };
  }
}

export const BAND_COLORS = ['#fbbf24', '#f97316', '#ef4444', '#d946ef', '#8b5cf6'];
export const FREE_COLOR = '#4ade80';

/** What the app tells the world: the equipment, each clock's length and free days, and each day's band. */
export interface WorldInfo {
  equipment: Equipment;
  combined: boolean;
  clocks: { days: number; free: number; bands: number[] }[]; // bands[d - 1] = -1 for a free day, else the band index
}

// Paths on the ground. Demurrage: quay to the gate; detention: gate, consignee, depot. Combined: the whole way.
const QUAY: Pt = [-70, 236];
const YARD: Pt = [110, 236];
const GATE: Pt = [232, 150];
const SHED: Pt = [214, -46];
const DEPOT: Pt = [-150, -96];
const SIDING: [Pt, Pt] = [[-280, 36], [70, 36]];

const len = (a: Pt, b: Pt) => Math.hypot(b[0] - a[0], b[1] - a[1]);
/** A point at fraction t along a polyline, and its heading. */
function along(path: Pt[], t: number): { p: Pt; rot: number } {
  const total = path.slice(1).reduce((s, b, i) => s + len(path[i], b), 0);
  let left = Math.max(0, Math.min(1, t)) * total;
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1];
    const b = path[i];
    const l = len(a, b);
    if (left <= l || i === path.length - 1) {
      const k = l ? Math.min(1, left / l) : 0;
      return { p: [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k], rot: Math.atan2(b[1] - a[1], b[0] - a[0]) };
    }
    left -= l;
  }
  return { p: path[0], rot: 0 };
}

export function mountWorld(): { update: (info: WorldInfo | null, day: number) => void } | null {
  const S = window.Scenes;
  const W = window.InsightsWorld;
  if (!S || !W || !document.getElementById('stage')) return null; // the site's frame is missing: the tool still works without its island
  const { island, sorted, backdrop, solids: k, pal } = S.kit;

  const rest = { day: 0 };
  let info: WorldInfo | null = null;

  const sky = backdrop(1600, 900, pal.PORT_PAL, 9);
  const back =
    k.water(600, '#3fa0a8', '#14595f', 44) +
    k.foam(300, 44) +
    island({ r: 300, t: 44, floating: false, top: '#d8c590', top2: '#a89870', soil: '#b58a5a', patches: '#f1e3b5', seed: 12 }) +
    k.strip([-120, 236], [150, 236], 60, '#9aa0a6') + // the yard's paved lane
    k.road(YARD, GATE) + k.road(GATE, SHED) + k.road(SHED, DEPOT) +
    k.rails(SIDING[0], SIDING[1]);

  // The parts that never move, kept as items so the moving container sorts in front of or behind them.
  const fixed: Item[] = [];
  fixed.push(k.ship({ x: -70, y: 392, len: 170, stacks: 3, c: '#3a4f66' }));
  fixed.push(k.crane({ x: -70, y: 262, span: 70, h: 84, rot: Math.PI / 2 }));
  const yardC = ['#c4552e', '#3b79a8', '#d9a93a', '#6d8f4e'];
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 2; j++)
      fixed.push(k.container({ x: 20 + i * 46, y: 182 + j * 20, c: yardC[(i + j) % 4] }), k.container({ x: 20 + i * 46, y: 182 + j * 20, z: 16, c: yardC[(i + j + 1) % 4] }));
  fixed.push(k.gate({ x: GATE[0], y: GATE[1], rot: Math.atan2(SHED[1] - GATE[1], SHED[0] - GATE[0]), arm: 0.15 }));
  fixed.push(k.house({ x: 262, y: -70, w: 70, d: 46, h: 28, c: '#e2d6bc', roof: '#5f6e7a', rh: 12 }));
  for (let i = 0; i < 3; i++) fixed.push(k.container({ x: -210 + i * 44, y: -120, c: '#8a96a6' }), k.container({ x: -210 + i * 44, y: -120, z: 16, c: '#a7b1bf' }));
  fixed.push(k.house({ x: -120, y: -10, w: 60, d: 34, h: 24, c: '#dccba6', roof: '#8f3d30', rh: 12 })); // the station
  fixed.push(k.pine({ x: -250, y: 120, h: 34, c: '#46725a' }), k.pine({ x: 250, y: 60, h: 38, c: '#46725a' }), k.bush({ x: 40, y: -130 }), k.bush({ x: -40, y: 110 }));

  const color = (b: number) => (b < 0 ? FREE_COLOR : BAND_COLORS[b % BAND_COLORS.length]);

  const draw = (st: { day: number }) => {
    const items: Item[] = [...fixed];
    if (!info || !info.clocks.length) {
      items.push(k.container({ x: QUAY[0], y: QUAY[1], c: '#e0a63a' })); // resting: a box at the quay
      return sorted(items);
    }
    const paths: Pt[][] =
      info.equipment === 'wagon' ? [SIDING] : info.combined ? [[QUAY, YARD, GATE, SHED, DEPOT]] : [[QUAY, YARD, GATE], [GATE, SHED, DEPOT]];
    // The day being shown (eased by the engine), as a clock and a fraction of that clock.
    let d = Math.max(0, st.day);
    let ci = 0;
    while (ci < info.clocks.length - 1 && d > info.clocks[ci].days) d -= info.clocks[ci++].days;
    const clock = info.clocks[ci];
    const t = clock.days ? Math.min(1, d / clock.days) : 0;
    const band = clock.bands[Math.max(0, Math.min(clock.days, Math.ceil(d)) - 1)] ?? -1;
    const path = paths[Math.min(ci, paths.length - 1)];

    // Day posts along the path: green for free days, then the bands' colours; a flag where the free days end.
    info.clocks.forEach((c, i) => {
      const pp = paths[Math.min(i, paths.length - 1)];
      const n = Math.min(c.days, 24);
      for (let j = 1; j <= n; j++) {
        const day = Math.round((j * c.days) / n);
        const { p } = along(pp, j / n);
        const lit = i < ci || (i === ci && day <= Math.ceil(d));
        items.push(k.item(p[1] - 14, k.bar([p[0], p[1] - 14, 0], [p[0], p[1] - 14, 10], 2.4, lit ? color(c.bands[day - 1] ?? -1) : '#d6dae0')));
      }
      if (c.free > 0 && c.free < c.days) {
        const { p } = along(pp, c.free / c.days);
        items.push(k.flag({ x: p[0], y: p[1] - 16, c: FREE_COLOR, h: 44 }));
      }
    });

    const { p, rot } = along(path, t);
    const c = color(band);
    if (info.equipment === 'wagon') {
      items.push(k.locoAt({ x: p[0] + 52 * Math.cos(rot), y: p[1] + 52 * Math.sin(rot), rot, c: '#2c5f8f' }), k.wagonAt({ x: p[0], y: p[1], rot, c: '#b4512d', load: 1 }));
      items.push(k.item(p[1] + 1, k.glow(p[0], p[1], 34, c, 7)));
    } else {
      const outside = !info.combined ? ci === 1 : t > 0.5; // past the gate, the container rides a truck
      if (outside) items.push(k.truck({ x: p[0], y: p[1], rot }));
      items.push(k.container({ x: p[0], y: p[1], rot, z: outside ? 16 : 0, c: '#e0a63a' }));
      items.push(k.item(p[1] + 1, k.glow(p[0], p[1], outside ? 46 : 30, c, 7)));
    }
    return sorted(items);
  };

  const view = W.mount({
    sky,
    back,
    fit: { wide: [640, 430], phone: [660, 470] },
    state: rest,
    beats: { hero: { zoom: 1, at: [10, 70] }, calc: { zoom: 1.12, at: [40, 80] }, summary: { zoom: 1.02, at: [0, 60] } },
    draw,
    rate: 4,
  });

  return {
    update(next, day) {
      info = next;
      rest.day = day;
      view.wake();
    },
  };
}
