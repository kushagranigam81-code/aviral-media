/* Plot-to-Home Simulator: "your own floor plan in 3D".
   A visitor uploads a photo or hand sketch of a floor plan. Our AI reader (aviral-connect /api/plan, Claude) returns the
   rooms it sees as rectangles; this file cleans them into a tidy plan the 3D view, walk, Vastu and budget can use.
   Loaded only when the visitor asks for it. The picture is read once and not stored. */
(function () {
const P = window.P2H, A = window.P2A, API = 'https://aviral-connect.vercel.app/api/plan';
const TYPES = ['park', 'porch', 'living', 'dining', 'kitchen', 'mbed', 'bed', 'toilet', 'stairs', 'pooja', 'lounge', 'study', 'balc', 'terr', 'util'];
const ov = (a, b) => Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0) > 1e-6 && Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0) > 1e-6;

/* one floor from the AI (percent of its own bounding box in the picture) -> rectangles 0..1, x from the left as seen from the road, y from the front */
function turn(fl) {
 const s = fl.front_side, out = [];
 for (const r of fl.rooms || []) { if (!TYPES.includes(r.type)) continue;
  let a = [r.x0, r.y0, r.x1, r.y1].map(v => Math.max(0, Math.min(100, +v || 0)) / 100), x0 = Math.min(a[0], a[2]), x1 = Math.max(a[0], a[2]), y0 = Math.min(a[1], a[3]), y1 = Math.max(a[1], a[3]), q;
  if (s === 'top') q = [1 - x1, y0, 1 - x0, y1]; else if (s === 'left') q = [y0, x0, y1, x1]; else if (s === 'right') q = [1 - y1, 1 - x1, 1 - y0, 1 - x0]; else q = [x0, 1 - y1, x1, 1 - y0];
  out.push({ t: r.type, x0: q[0], y0: q[1], x1: q[2], y1: q[3] }); }
 const side = s === 'left' || s === 'right';
 return { rects: out, w: +(side ? fl.depth_ft : fl.width_ft) || 0, d: +(side ? fl.width_ft : fl.depth_ft) || 0 };
}
/* snap edges that nearly meet, trim overlaps, fill holes: the result tiles the floor exactly */
function tidy(rects, fillFront) {
 const snap = k0 => { const k1 = k0.replace('0', '1'), vals = rects.flatMap(r => [r[k0], r[k1]]).concat([0, 1]).sort((a, b) => a - b), groups = [];
  for (const v of vals) { const g = groups[groups.length - 1]; if (g && v - g[g.length - 1] < .035) g.push(v); else groups.push([v]); }
  const centre = g => g.includes(0) ? 0 : g.includes(1) ? 1 : g.reduce((s, v) => s + v, 0) / g.length, map = v => centre(groups.find(g => g.includes(v)));
  for (const r of rects) { r[k0] = map(r[k0]); r[k1] = map(r[k1]); } };
 snap('x0'); snap('y0');
 rects = rects.filter(r => r.x1 - r.x0 > .04 && r.y1 - r.y0 > .04);
 const area = r => (r.x1 - r.x0) * (r.y1 - r.y0), done = [];
 for (const r of rects.sort((a, b) => area(a) - area(b))) { let ok = true;
  for (let guard = 0; guard < 8; guard++) { const h = done.find(o => ov(o, r)); if (!h) break;
   const cuts = [{ ...r, x1: h.x0 }, { ...r, x0: h.x1 }, { ...r, y1: h.y0 }, { ...r, y0: h.y1 }].filter(c => c.x1 - c.x0 > .04 && c.y1 - c.y0 > .04 && c.x0 >= r.x0 - 1e-9 && c.x1 <= r.x1 + 1e-9 && c.y0 >= r.y0 - 1e-9 && c.y1 <= r.y1 + 1e-9);
   if (!cuts.length) { ok = false; break; } Object.assign(r, cuts.sort((a, b) => area(b) - area(a))[0]); }
  if (ok && !done.some(o => ov(o, r))) done.push(r); }
 const xs = [...new Set(done.flatMap(r => [r.x0, r.x1]).concat([0, 1]))].sort((a, b) => a - b), ys = [...new Set(done.flatMap(r => [r.y0, r.y1]).concat([0, 1]))].sort((a, b) => a - b);
 const free = ys.slice(1).map((_, j) => xs.slice(1).map((_, i) => !done.some(r => r.x0 <= xs[i] + 1e-9 && r.x1 >= xs[i + 1] - 1e-9 && r.y0 <= ys[j] + 1e-9 && r.y1 >= ys[j + 1] - 1e-9)));
 for (let j = 0; j < free.length; j++) for (let i = 0; i < free[j].length; i++) { if (!free[j][i]) continue;
  let i2 = i; while (i2 + 1 < free[j].length && free[j][i2 + 1]) i2++;
  let j2 = j; while (j2 + 1 < free.length && free[j2 + 1].slice(i, i2 + 1).every(Boolean)) j2++;
  for (let b = j; b <= j2; b++) for (let a = i; a <= i2; a++) free[b][a] = false;
  const g = { x0: xs[i], x1: xs[i2 + 1], y0: ys[j], y1: ys[j2 + 1] }; g.t = g.y0 === 0 ? fillFront : 'lounge'; done.push(g); }
 return done;
}
const touchFront = r => r.y0 < .001;
/* make the plan safe for the 3D builder: it needs a parking area and a living room on the ground floor */
function build(ai) {
 const fls = (ai.floors || []).filter(f => f && Array.isArray(f.rooms) && f.rooms.length >= 2); if (!fls.length) return null;
 const g0 = fls.find(f => f.level === 'G') || fls[0], f0 = fls.find(f => f !== g0 && f.level === 'F') || fls.find(f => f !== g0);
 const tg = turn(g0); let G = tidy(tg.rects, 'terr'), F = f0 ? tidy(turn(f0).rects, 'balc') : null;
 if (G.filter(r => !P.OPEN[r.t]).length < 2) return null;
 let w = Math.round(tg.w), bd = tg.d;
 if (!(w >= 8 && bd >= 8)) { w = 30; bd = 36.7; }
 w = Math.max(15, Math.min(80, w));
 // ground floor types
 let m = 0; for (const r of G) { if (r.t === 'mbed' && m++) r.t = 'bed'; if (r.t === 'balc' || r.t === 'terr') r.t = touchFront(r) && !G.some(o => o.t === 'park') ? 'park' : 'util'; }
 if (!G.some(r => r.t === 'mbed')) { const c = G.filter(r => r.t === 'bed').sort((a, b) => (b.x1 - b.x0) * (b.y1 - b.y0) - (a.x1 - a.x0) * (a.y1 - a.y0))[0]; if (c) c.t = 'mbed'; }
 if (!G.some(r => r.t === 'living')) { const c = G.filter(r => ['lounge', 'dining', 'study', 'util'].includes(r.t)).concat(G.filter(r => !P.OPEN[r.t] && !['toilet', 'stairs', 'kitchen'].includes(r.t))).sort((a, b) => (b.x1 - b.x0) * (b.y1 - b.y0) - (a.x1 - a.x0) * (a.y1 - a.y0))[0]; if (!c) return null; c.t = 'living'; }
 const liv = G.find(r => r.t === 'living'); G.forEach(r => { if (r.t === 'living' && r !== liv) r.t = 'lounge'; });
 const frontOf = r => Math.abs(r.y1 - liv.y0) < .001 && Math.min(r.x1, liv.x1) - Math.max(r.x0, liv.x0) > .05;
 let porchSeen = false; for (const r of G) if (r.t === 'porch') { if (porchSeen || !frontOf(r)) r.t = touchFront(r) && !G.some(o => o.t === 'park') ? 'park' : 'util'; else porchSeen = true; }
 let pk = G.filter(r => r.t === 'park'); pk.slice(1).forEach(r => { r.t = 'util'; });
 if (!pk.length) { const c = G.find(r => touchFront(r) && r.t === 'util'); if (c) c.t = 'park'; }
 let add = 0;
 if (!G.some(r => r.t === 'park')) { // no open front area in the drawing: add a parking strip in front
  add = 12; const fy = add / (bd + add), push = L => L.forEach(r => { r.y0 = fy + r.y0 * (1 - fy); r.y1 = fy + r.y1 * (1 - fy); });
  push(G); if (F) push(F);
  const lf = liv.y0 - fy < .001, room = (1 - (liv.x1 - liv.x0)) * w >= 8;
  if (lf && room) { G.push({ t: 'porch', x0: liv.x0, x1: liv.x1, y0: 0, y1: fy }); if (liv.x0 > .001) G.push({ t: 'park', x0: 0, x1: liv.x0, y0: 0, y1: fy }); if (liv.x1 < .999) G.push({ t: liv.x0 > .001 ? 'util' : 'park', x0: liv.x1, x1: 1, y0: 0, y1: fy }); }
  else G.push({ t: 'park', x0: 0, x1: 1, y0: 0, y1: fy });
  if (F) F.push({ t: 'balc', x0: 0, x1: 1, y0: 0, y1: fy });
  bd += add; }
 // first floor: from the drawing, or a matching upper floor made from the ground floor
 const up = { living: 'lounge', dining: 'lounge', kitchen: 'bed', mbed: 'bed', pooja: 'study', park: 'terr', porch: 'balc' };
 let own2 = !!F;
 if (F) { const st = G.find(r => r.t === 'stairs'); for (const r of F) { if (r.t === 'kitchen') r.t = 'util'; else if (r.t !== 'bed' && up[r.t]) r.t = up[r.t] === 'bed' ? 'bed' : up[r.t]; }
  if (st && !F.some(r => r.t === 'stairs')) own2 = false; }
 if (!own2) F = G.map(r => ({ ...r, t: up[r.t] || r.t }));
 const d = Math.max(25, Math.min(125, Math.round(add ? bd + P.FM : bd))); // a plan that already draws its front open area is the whole plot
 const pack = L => L.map(r => ({ t: r.t, x: +r.x0.toFixed(4), y: +r.y0.toFixed(4), w: +(r.x1 - r.x0).toFixed(4), d: +(r.y1 - r.y0).toFixed(4) }));
 return { w, d: w * d > 5000 ? Math.max(25, Math.floor(5000 / w)) : d, rects: { G: pack(G), F: pack(F) }, floors: f0 && own2 ? 2 : 1, added: add > 0 };
}
/* shrink the picture in the browser before it is sent (long side 1400 px, JPEG) */
function shrink(file) { return new Promise((res, rej) => { const u = URL.createObjectURL(file), im = new Image();
 im.onload = () => { const k = Math.min(1, 1400 / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas'); c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k);
  const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(u); res(c.toDataURL('image/jpeg', .82).split(',')[1]); };
 im.onerror = () => { URL.revokeObjectURL(u); rej(new Error('img')); }; im.src = u; }); }
function use(ai) { const t = build(ai); if (!t) return false; P.T.own = t; try { localStorage.setItem('p2hOwn', JSON.stringify(t)); } catch (e) {}
 const st = A.st; st.w = t.w; st.d = t.d; st.floors = t.floors; st.bhk = 0; st.vastu = false; st.mir = false; A.render(true); A.save(); return t; }
async function read(file) {
 if (!/^image\//.test(file.type)) throw new Error('Please choose a photo or screenshot of the plan (JPG or PNG).');
 const data = await shrink(file).catch(() => { throw new Error('This picture could not be opened. Try a JPG or PNG.'); });
 const ask = async () => { const r = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ image: data }) }).catch(() => null); return r && await r.json().catch(() => null); };
 let j = await ask(); if (!j) { await new Promise(r => setTimeout(r, 1500)); j = await ask(); } // one quiet retry: the first call after a quiet spell can fail
 if (!j) throw new Error('Could not reach the plan reader. Please try again in a minute.');
 if (j.error) throw new Error(j.msg || 'The plan could not be read. Please try a clearer picture.');
 const t = use(j.plan); if (!t) throw new Error('We could not find rooms in this picture. Try a clearer, straight photo of the plan.');
 return t;
}
window.P2Own = { build, use, read, tidy, turn };
})();
