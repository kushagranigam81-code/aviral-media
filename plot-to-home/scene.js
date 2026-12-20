/* Plot-to-Home Simulator: procedural 3D house (three.js r128). Units are feet. */
(function () {
const P = window.P2H;
const LAT = 26.85, LNG = 80.95; // Lucknow
const PL = 1.5, FH = 10.5, WH = 10, SL = 0.5; // plinth, floor-to-floor, wall height, slab

/* ---------- procedural textures ---------- */
function canvasTex(size, draw, rep) {
 const c = document.createElement('canvas'); c.width = c.height = size;
 const g = c.getContext('2d'); draw(g, size);
 const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.encoding = THREE.sRGBEncoding; t.anisotropy = 4;
 if (rep) t.repeat.set(rep, rep); return t;
}
function rnd(seed) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }
const TX = {};
function makeTextures() {
 const r = rnd(7);
 TX.plaster = canvasTex(256, (g, n) => { g.fillStyle = '#f4f4f4'; g.fillRect(0, 0, n, n); for (let i = 0; i < 2600; i++) { const v = 215 + r() * 40 | 0; g.fillStyle = `rgba(${v},${v},${v},.5)`; g.fillRect(r() * n, r() * n, 1 + r() * 2, 1 + r() * 2); } });
 TX.stone = canvasTex(256, (g, n) => { g.fillStyle = '#e8e8e8'; g.fillRect(0, 0, n, n); for (let y = 0; y < n; y += 32) { const off = (y / 32) % 2 ? 0 : 40; for (let x = -off; x < n; x += 80) { const v = 205 + r() * 45 | 0; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x + 2, y + 2, 76, 28); } } });
 TX.brick = canvasTex(256, (g, n) => { g.fillStyle = '#d9d9d9'; g.fillRect(0, 0, n, n); for (let y = 0; y < n; y += 16) { const off = (y / 16) % 2 ? 0 : 24; for (let x = -off; x < n; x += 48) { const v = 150 + r() * 70 | 0; g.fillStyle = `rgb(${v},${v * .62 | 0},${v * .5 | 0})`; g.fillRect(x + 1, y + 1, 46, 14); } } });
 TX.tile = canvasTex(256, (g, n) => { for (let y = 0; y < n; y += 32) { const grd = g.createLinearGradient(0, y, 0, y + 32); grd.addColorStop(0, '#ffffff'); grd.addColorStop(1, '#9a9a9a'); g.fillStyle = grd; g.fillRect(0, y, n, 32); g.fillStyle = 'rgba(0,0,0,.25)'; for (let x = (y / 32) % 2 ? 0 : 16; x < n; x += 32) g.fillRect(x, y, 2, 32); } });
 TX.slate = canvasTex(256, (g, n) => { for (let y = 0; y < n; y += 24) for (let x = (y / 24) % 2 ? 0 : 20; x < n + 40; x += 40) { const v = 170 + r() * 70 | 0; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x - 40, y, 39, 23); } });
 TX.grass = canvasTex(512, (g, n) => { g.fillStyle = '#6f9a4f'; g.fillRect(0, 0, n, n); for (let i = 0; i < 9000; i++) { const h = 80 + r() * 40, l = 28 + r() * 22; g.fillStyle = `hsla(${h},45%,${l}%,.55)`; g.fillRect(r() * n, r() * n, 1.5, 3 + r() * 4); } });
 TX.road = canvasTex(256, (g, n) => { g.fillStyle = '#5d5f60'; g.fillRect(0, 0, n, n); for (let i = 0; i < 5000; i++) { const v = 70 + r() * 60 | 0; g.fillStyle = `rgba(${v},${v},${v},.6)`; g.fillRect(r() * n, r() * n, 1.5, 1.5); } });
 TX.pave = canvasTex(256, (g, n) => { g.fillStyle = '#bdb6aa'; g.fillRect(0, 0, n, n); for (let y = 0; y < n; y += 32) for (let x = 0; x < n; x += 64) { const v = 185 + r() * 40 | 0; g.fillStyle = `rgb(${v},${v - 6},${v - 14})`; g.fillRect(x + ((y / 32) % 2 ? 32 : 0) % n + 1, y + 1, 62, 30); } });
 TX.floor = canvasTex(256, (g, n) => { g.fillStyle = '#f2f2f2'; g.fillRect(0, 0, n, n); g.strokeStyle = 'rgba(0,0,0,.18)'; g.lineWidth = 2; for (let i = 0; i <= n; i += 64) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, n); g.moveTo(0, i); g.lineTo(n, i); g.stroke(); } for (let i = 0; i < 900; i++) { g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(r() * n, r() * n, 2, 2); } });
 TX.wood = canvasTex(256, (g, n) => { g.fillStyle = '#c9c9c9'; g.fillRect(0, 0, n, n); for (let x = 0; x < n; x += 3) { const v = 160 + r() * 80 | 0; g.fillStyle = `rgba(${v},${v},${v},.6)`; g.fillRect(x, 0, 2, n); } });
 TX.jaali = canvasTex(128, (g, n) => { g.fillStyle = '#fff'; g.fillRect(0, 0, n, n); g.fillStyle = '#000'; for (let y = 8; y < n; y += 16) for (let x = 8; x < n; x += 16) { g.beginPath(); g.moveTo(x, y - 6); g.lineTo(x + 6, y); g.lineTo(x, y + 6); g.lineTo(x - 6, y); g.fill(); } });
 TX.jaali.encoding = THREE.LinearEncoding;
 TX.marble = canvasTex(512, (g, n) => { g.fillStyle = '#f4f4f2'; g.fillRect(0, 0, n, n); for (let i = 0; i < 26; i++) { g.strokeStyle = `rgba(120,120,120,${.06 + r() * .14})`; g.lineWidth = .5 + r() * 2.2; g.beginPath(); let x = r() * n, y = 0; g.moveTo(x, y); while (y < n) { x += (r() - .5) * 60; y += 20 + r() * 40; g.lineTo(x, y); } g.stroke(); } g.strokeStyle = 'rgba(0,0,0,.12)'; g.lineWidth = 2; g.strokeRect(0, 0, n, n); });
 TX.marbleLux = canvasTex(512, (g, n) => { g.fillStyle = '#f6f3ee'; g.fillRect(0, 0, n, n); for (let i = 0; i < 14; i++) { const gold = r() < .3; g.strokeStyle = gold ? `rgba(176,140,80,${.25 + r() * .3})` : `rgba(70,70,78,${.22 + r() * .3})`; g.lineWidth = .6 + r() * 2.6; g.beginPath(); let x = r() * n, y = 0; g.moveTo(x, y); while (y < n) { x += (r() - .5) * 90; y += 14 + r() * 36; g.lineTo(x, y); } g.stroke(); } g.strokeStyle = 'rgba(0,0,0,.08)'; g.lineWidth = 1.5; g.strokeRect(0, 0, n, n); });
TX.plank = canvasTex(512, (g, n) => { for (let y = 0; y < n; y += 32) { const off = r() * n; for (let x = -off; x < n; x += 256) { const v = 190 + r() * 50 | 0; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x, y, 256, 32); for (let k = 0; k < 14; k++) { g.strokeStyle = `rgba(0,0,0,${.04 + r() * .06})`; g.beginPath(); const yy = y + r() * 32; g.moveTo(x, yy); g.bezierCurveTo(x + 80, yy + r() * 6 - 3, x + 170, yy + r() * 6 - 3, x + 256, yy); g.stroke(); } g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(x, y, 2, 32); } g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(0, y, n, 1.5); } });
 TX.fabric = canvasTex(128, (g, n) => { g.fillStyle = '#e6e6e6'; g.fillRect(0, 0, n, n); for (let i = 0; i < n; i += 2) { g.fillStyle = `rgba(0,0,0,${.03 + r() * .05})`; g.fillRect(i, 0, 1, n); g.fillRect(0, i, n, 1); } }, 1);
 TX.fluted = canvasTex(128, (g, n) => { for (let x = 0; x < n; x += 16) { const gr = g.createLinearGradient(x, 0, x + 16, 0); gr.addColorStop(0, '#9a9a9a'); gr.addColorStop(.5, '#ffffff'); gr.addColorStop(1, '#8a8a8a'); g.fillStyle = gr; g.fillRect(x, 0, 16, n); } });
 TX.blob = canvasTex(128, (g, n) => { const gr = g.createRadialGradient(n / 2, n / 2, 4, n / 2, n / 2, n / 2); gr.addColorStop(0, 'rgba(0,0,0,.55)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, n, n); });
 TX.blob.wrapS = TX.blob.wrapT = THREE.ClampToEdgeWrapping;
 TX.art = [0, 1, 2].map(k => canvasTex(256, (g, n) => { const pal = [['#e9dcc7', '#b5562e', '#2f4a3f', '#d7a640'], ['#ece7df', '#5b7c99', '#c9a24a', '#1f2a33'], ['#f1ebe2', '#7a8f5b', '#c98b5b', '#3a3a3a']][k]; g.fillStyle = pal[0]; g.fillRect(0, 0, n, n); for (let i = 0; i < 7; i++) { g.fillStyle = pal[1 + (i % 3)]; g.globalAlpha = .55 + r() * .4; g.beginPath(); g.arc(r() * n, r() * n, 20 + r() * 70, 0, Math.PI * 2); g.fill(); } g.globalAlpha = 1; for (let i = 0; i < 4; i++) { g.strokeStyle = pal[3]; g.lineWidth = 2 + r() * 4; g.beginPath(); g.moveTo(0, r() * n); g.bezierCurveTo(n * .3, r() * n, n * .7, r() * n, n, r() * n); g.stroke(); } }));
}

/* ---------- real CC0 photo textures (Poly Haven, CC0) ---------- */
const PTX = { list: [], onload: null };
function ptex(name, srgb) {
 const t = new THREE.Texture(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (srgb) t.encoding = THREE.sRGBEncoding;
 const img = new Image(); img.onload = () => { t.image = img; t.needsUpdate = true; t.ok = true; PTX.list.forEach(c => { if (c.src === t) { c.image = img; c.needsUpdate = true; } }); if (PTX.onload) PTX.onload(); };
 img.src = 'tex/' + name + '.jpg'; t.ok = false; return t;
}
function pclone(t, rx, ry) { const c = t.ok ? t.clone() : new THREE.Texture(); c.wrapS = c.wrapT = THREE.RepeatWrapping; c.anisotropy = t.anisotropy; c.encoding = t.encoding; c.repeat.set(rx, ry); if (t.ok) c.needsUpdate = true; else { c.image = undefined; PTX.list.push({ src: t, get image() { return c.image; }, set image(v) { c.image = v; }, set needsUpdate(v) { c.needsUpdate = v; } }); } return c; }
function makePhotoTex() {
 if (TX.oakD) return;
 TX.oakD = ptex('oakfloor_d', 1); TX.oakN = ptex('oakfloor_n'); TX.oakR = ptex('oakfloor_r');
 TX.parD = ptex('parquet_d', 1); TX.parN = ptex('parquet_n'); TX.parR = ptex('parquet_r');
 TX.stD = ptex('stone_d', 1); TX.stN = ptex('stone_n'); TX.stR = ptex('stone_r');
 TX.plN = ptex('plaster_n');
}

/* ---------- materials ---------- */
const MC = {};
function mat(key, opts) {
 if (MC[key]) return MC[key];
 const m = new THREE.MeshStandardMaterial(Object.assign({ roughness: .85, metalness: 0, envMapIntensity: .22 }, opts));
 m.userData.key = key; MC[key] = m; return m;
}
function aoMats() { // soft fake ambient-occlusion decals (contact shadows under furniture, darkening where walls meet the floor)
 if (MC['ao:c']) return { c: MC['ao:c'], w: MC['ao:w'] };
 const mk = (key, draw) => { const c = document.createElement('canvas'); c.width = c.height = 128; draw(c.getContext('2d'), 128); const t = new THREE.CanvasTexture(c);
  const m = new THREE.MeshBasicMaterial({ color: '#000000', alphaMap: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, opacity: key === 'ao:c' ? .55 : .32 }); m.userData.key = key; MC[key] = m; return m; };
 mk('ao:c', (g, n) => { g.fillStyle = '#000'; g.fillRect(0, 0, n, n); g.filter = 'blur(14px)'; g.fillStyle = '#fff'; g.fillRect(n * .22, n * .22, n * .56, n * .56); });
 mk('ao:w', (g, n) => { const gr = g.createLinearGradient(0, 0, 0, n); gr.addColorStop(0, '#fff'); gr.addColorStop(.35, '#555'); gr.addColorStop(1, '#000'); g.fillStyle = gr; g.fillRect(0, 0, n, n); });
 return { c: MC['ao:c'], w: MC['ao:w'] };
}
function styleMats(s) {
 for (const k in MC) if (k.startsWith('s:')) { MC[k].dispose(); delete MC[k]; }
 const wallMap = s.id === 'raj' || s.id === 'himal' ? TX.stone : TX.plaster;
 const roofMap = s.top === 'steep' ? TX.slate : TX.tile;
 return {
  wall: mat('s:wall', { color: s.wall, map: wallMap, roughness: .92 }),
  trim: mat('s:trim', { color: s.trim, map: TX.plaster, roughness: .8 }),
  acc: mat('s:acc', { color: s.acc, map: TX.wood, roughness: .6 }),
  roof: mat('s:roof', { color: s.roof, map: roofMap, roughness: .75, side: THREE.DoubleSide }),
  jaali: mat('s:jaali', { color: s.trim, alphaMap: TX.jaali, alphaTest: .5, side: THREE.DoubleSide, roughness: .8 }),
  brick: mat('s:brick', { color: '#ffffff', map: TX.brick, roughness: .9 }),
  stoneclad: mat('s:clad', { color: '#c9bca3', map: TX.stone, roughness: .7 }),
  inner: mat('s:inner', { color: (s.int && s.int.wall) || '#f7f3ea', roughness: .9, normalMap: TX.plN, normalScale: new THREE.Vector2(.35, .35) }),
  feature: mat('s:feat', { color: (s.int && s.int.feat) || '#8a5a36', map: TX.fluted, roughness: .6 }),
  skirt: mat('s:skirt', { color: (s.int && s.int.skirt) || '#3b3530', roughness: .5 }),
  cove: mat('s:cove', { color: '#fff2d6', emissive: '#ffcf8a', emissiveIntensity: 1.2, roughness: 1 }),
  ceil: mat('s:ceil', { color: '#fbfaf6', roughness: .95 })
 };
}
function baseMats() {
 return {
  inner: mat('inner', { color: '#f7f3ea', roughness: .9, normalMap: TX.plN, normalScale: new THREE.Vector2(.35, .35) }),
  slab: mat('slab', { color: '#e9e4d8', map: TX.plaster, roughness: .9 }),
  plinth: mat('plinth', { color: '#b8ab95', map: TX.stone, roughness: .9 }),
  glass: mat('glass', { color: '#2c4a5a', roughness: .08, metalness: .6, emissive: '#000000' }),
  frame: mat('frame', { color: '#2b2b2b', roughness: .5, metalness: .3 }),
  metal: mat('metal', { color: '#2a2a2a', roughness: .4, metalness: .7 }),
  glassRail: mat('glassRail', { color: '#bcd8e2', roughness: .05, metalness: .2, transparent: true, opacity: .35 }),
  grass: mat('grass', { color: '#ffffff', map: TX.grass, roughness: 1 }),
  road: mat('road', { color: '#ffffff', map: TX.road, roughness: .95 }),
  pave: mat('pave', { color: '#ffffff', map: TX.pave, roughness: .9 }),
  mark: mat('mark', { color: '#f3f0e6', roughness: .8 }),
  ghost: mat('ghost', { color: '#d8d6d0', map: TX.plaster, roughness: .95 }),
  ghostWin: mat('ghostWin', { color: '#8f9da3', roughness: .4, emissive: '#000000' }),
  trunk: mat('trunk', { color: '#6b4a2f', roughness: 1 }),
  leaf: mat('leaf', { color: '#4c7f3f', roughness: .9, flatShading: true }),
  leaf2: mat('leaf2', { color: '#5f9446', roughness: .9, flatShading: true }),
  lamp: mat('lamp', { color: '#fff3d6', emissive: '#000000', roughness: .3 }),
  fabric: mat('fabric', { color: '#a7b6c4', roughness: 1 }),
  fabric2: mat('fabric2', { color: '#c98b5b', roughness: 1 }),
  white: mat('white', { color: '#fafafa', roughness: .4 }),
  woodF: mat('woodF', { color: '#8a5a36', map: TX.wood, roughness: .6 }),
  counter: mat('counter', { color: '#2f2f30', roughness: .3, metalness: .1 }),
  car: mat('car', { color: '#b8202b', roughness: .25, metalness: .6 }),
  tyre: mat('tyre', { color: '#1a1a1a', roughness: .9 }),
  pot: mat('pot', { color: '#a5532e', roughness: .9 }),
  gold: mat('gold', { color: '#d7a640', roughness: .35, metalness: .8 }),
  water: mat('water', { color: '#7fb7cf', roughness: .1, metalness: .1 }),
  blob: mat('blob', { color: '#000000', map: TX.blob, transparent: true, depthWrite: false, roughness: 1 }),
  frameD: mat('frameD', { color: '#1d1a17', roughness: .4, metalness: .3 }),
  art0: mat('art0', { map: TX.art[0], roughness: .8 }), art1: mat('art1', { map: TX.art[1], roughness: .8 }), art2: mat('art2', { map: TX.art[2], roughness: .8 }),
  head: mat('head', { color: '#cbbba5', map: TX.fabric, roughness: 1 }), duvet: mat('duvet', { color: '#d9cdbd', map: TX.fabric, roughness: 1 }),
  sofa: mat('sofa', { color: '#d8cfc2', map: TX.fabric, roughness: 1 }), cushion: mat('cushion', { color: '#b5562e', map: TX.fabric, roughness: 1 }),
  chair: mat('chair', { color: '#cdbfae', map: TX.fabric, roughness: 1 }), rug: mat('rugM', { color: '#bfae98', map: TX.fabric, roughness: 1 }),
  lampShade: mat('lampShade', { color: '#fff1d6', emissive: '#ffcf8a', emissiveIntensity: .8, roughness: 1 }), pendant: mat('pendant', { color: '#c9a24a', emissive: '#ffcf8a', emissiveIntensity: .5, roughness: .3, metalness: .6 }),
  marbleTop: mat('marbleTop', { color: '#f3f1ec', map: TX.marble, roughness: .2 }), metalD: mat('metalD', { color: '#2b2622', roughness: .35, metalness: .7 }),
  tv: mat('tv', { color: '#0b0d10', roughness: .15, metalness: .4 }), wardrobe: mat('wardrobe', { color: '#e9e3d8', roughness: .5 }),
  cab: mat('cab', { color: '#e9e3d8', roughness: .45 }), cab2: mat('cab2', { color: '#8a5a36', map: TX.wood, roughness: .5 }), counterTop: mat('counterTop', { color: '#efece6', map: TX.marble, roughness: .2 }),
  fridge: mat('fridge', { color: '#c9ccd0', roughness: .25, metalness: .7 }), sinkB: mat('sinkB', { color: '#2a2c2e', roughness: .2, metalness: .6 }), hob: mat('hob', { color: '#0d0d0f', roughness: .1 }),
  mirror: mat('mirror', { color: '#dfe9ee', metalness: .95, roughness: .04 }), planter: mat('planter', { color: '#e8e2d8', roughness: .6 }),
  cove: mat('coveB', { color: '#fff2d6', emissive: '#ffcf8a', emissiveIntensity: 1.3 }), downlight: mat('downlight', { color: '#ffffff', emissive: '#fff1d6', emissiveIntensity: 1.5 })
 };
}

/* ---------- geometry helpers: collect, then merge per group + material ---------- */
let BUCKET;
function startBuckets() { BUCKET = {}; }
function add(group, m, geo, x, y, z, ry, opts) {
 const g = geo.clone ? geo : geo;
 const mtx = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry || 0, 0)), new THREE.Vector3(1, 1, 1));
 g.applyMatrix4(mtx);
 const k = group + '|' + m.userData.key;
 (BUCKET[k] = BUCKET[k] || { group, m, geos: [], shadow: !(opts && opts.noShadow) }).geos.push(g);
}
function boxGeo(w, h, d, tile) {
 const g = new THREE.BoxGeometry(w, h, d);
 if (tile) { // world-scaled UVs so textures repeat evenly
  const uv = g.attributes.uv, dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let i = 0; i < 4; i++) { const j = f * 4 + i; uv.setXY(j, uv.getX(j) * dims[f][0] / tile, uv.getY(j) * dims[f][1] / tile); }
 }
 return g;
}
const B = (group, m, w, h, d, x, y, z, tile, ry) => add(group, m, boxGeo(w, h, d, tile), x, y, z, ry);
function flush(root) {
 const out = {};
 for (const k in BUCKET) {
  const b = BUCKET[k];
  const geos = b.geos.map(g => g.index ? g.toNonIndexed() : g);
  geos.forEach(g => { if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); });
  const merged = THREE.BufferGeometryUtils.mergeBufferGeometries(geos, false);
  geos.forEach(g => g.dispose());
  const mesh = new THREE.Mesh(merged, b.m); mesh.castShadow = b.shadow; mesh.receiveShadow = true;
  (out[b.group] = out[b.group] || new THREE.Group()).add(mesh);
 }
 for (const g in out) { out[g].name = g; root.add(out[g]); }
 return out;
}

/* ---------- wall lines ---------- */
function wallsFor(list, W, bd) {
 // gather edges of enclosed rooms; union by line; doors on interior lines
 const enclosed = list.filter(o => !P.OPEN[o.t] && o.t !== 'porch');
 const lines = {}, doors = {};
 const key = (o, c) => o + ':' + c.toFixed(2);
 const push = (o, c, a, b) => { (lines[key(o, c)] = lines[key(o, c)] || { o, c, iv: [] }).iv.push([a, b]); };
 for (const r of enclosed) {
  const e = [['z', r.y, r.x, r.x + r.w], ['z', r.y + r.d, r.x, r.x + r.w], ['x', r.x, r.y, r.y + r.d], ['x', r.x + r.w, r.y, r.y + r.d]];
  for (const [o, c, a, b] of e) {
   push(o, c, a, b);
  }
 }
 // doors, placed the way an architect would: halls (living, dining, lounge) are the circulation; every other room gets one door from a hall;
 // a toilet opens to a bedroom or a lobby; the staircase opens only to a hall (to another room only if no hall touches it); every room stays reachable.
 {
  const HALL = { living: 1, dining: 1, lounge: 1 }, DEAD = { toilet: 1, stairs: 1 };
  const RANK = { living: 0, lounge: 1, dining: 2, study: 3, kitchen: 4, util: 5, pooja: 6, bed: 7, mbed: 8, toilet: 9, stairs: 10 };
  const HALLS = ['living', 'lounge', 'dining'];
  const PREF = { toilet: ['mbed', 'bed', 'lounge', 'dining', 'util', 'living', 'study', 'kitchen', 'pooja'], kitchen: ['dining', 'living', 'lounge'], util: ['kitchen', 'lounge', 'dining', 'living'], stairs: ['living', 'lounge', 'dining', 'study', 'kitchen', 'util', 'pooja', 'bed', 'mbed'] };
  const share = (r, q) => { // the wall two rooms share, if it is long enough for a door; c is r's own edge
   const T = [['x', r.x + r.w, q.x, r.y, r.y + r.d, q.y, q.y + q.d], ['x', r.x, q.x + q.w, r.y, r.y + r.d, q.y, q.y + q.d], ['z', r.y + r.d, q.y, r.x, r.x + r.w, q.x, q.x + q.w], ['z', r.y, q.y + q.d, r.x, r.x + r.w, q.x, q.x + q.w]];
   for (const [o, c1, c2, a0, a1, b0, b1] of T) { if (Math.abs(c1 - c2) > .03) continue; const s0 = Math.max(a0, b0), s1 = Math.min(a1, b1); if (s1 - s0 >= 3) return { o, c: c1, s0, s1 }; }
   return null; };
  const adj = []; // walls between two enclosed rooms
  for (let i = 0; i < enclosed.length; i++) for (let j = i + 1; j < enclosed.length; j++) { const e = share(enclosed[i], enclosed[j]); if (e) adj.push(Object.assign(e, { a: enclosed[i], b: enclosed[j], on: false })); }
  const of = r => adj.filter(e => e.a === r || e.b === r), other = (e, r) => e.a === r ? e.b : e.a;
  const nBed = enclosed.filter(r => r.t === 'bed' || r.t === 'mbed').length, nWc = enclosed.filter(r => r.t === 'toilet').length;
  if (nWc < nBed) PREF.toilet = ['lounge', 'dining', 'mbed', 'bed', 'util', 'living', 'study', 'kitchen', 'pooja']; // fewer toilets than bedrooms: the ones a hall can reach are common toilets
  const pick = (r, order, ok) => { let best = null, bi = 99, bl = 0; for (const e of of(r)) { const q = other(e, r), k = order.indexOf(q.t); if (k < 0 || (ok && !ok(e, q))) continue; const len = e.s1 - e.s0; if (k < bi || (k === bi && len > bl)) { best = e; bi = k; bl = len; } } return best; };
  for (const e of adj) if (HALL[e.a.t] && HALL[e.b.t]) e.on = true;
  for (const r of enclosed) {
   if (HALL[r.t]) continue;
   const e = r.t === 'stairs' ? (pick(r, HALLS, x => x.o === 'z' && Math.abs(x.c - r.y) < .03) || pick(r, PREF.stairs)) // the foot of the flight first
    : pick(r, PREF[r.t] || HALLS);
   if (e) e.on = true;
  }
  const start = enclosed.find(r => r.t === 'living') || enclosed.find(r => HALL[r.t]) || enclosed.slice().sort((p, q) => q.w * q.d - p.w * p.d)[0];
  for (let guard = 0; start && guard < 40; guard++) { // connect whatever is still cut off, through the most public neighbour
   const seen = new Set([start]), todo = [start];
   while (todo.length) { const r = todo.pop(); if (DEAD[r.t] && r !== start) continue; for (const e of of(r)) if (e.on) { const q = other(e, r); if (!seen.has(q)) { seen.add(q); todo.push(q); } } }
   let best = null, bk = 1e9;
   for (const e of adj) { if (e.on) continue; const ia = seen.has(e.a), ib = seen.has(e.b); if (ia === ib) continue; const inn = ia ? e.a : e.b, out = ia ? e.b : e.a; if (DEAD[inn.t]) continue;
    const k = RANK[inn.t] * 20 + (RANK[out.t] || 0) - Math.min(9, e.s1 - e.s0) * .1; if (k < bk) { bk = k; best = e; } }
   if (!best) break; best.on = true;
  }
  const put = (o, c, s0, s1) => { const m = (s0 + s1) / 2, h = Math.min(1.6, (s1 - s0 - .5) / 2); (doors[key(o, c)] = doors[key(o, c)] || []).push([m - h, m + h]); };
  for (const e of adj) if (e.on) put(e.o, e.c, e.s0, e.s1);
  // doors to the outside: one main door from the entry porch (or the parking side) into a hall; one balcony or terrace door per room that has one
  const opens = list.filter(o => P.OPEN[o.t] || o.t === 'porch'), ext = [];
  for (const r of enclosed) for (const q of opens) { const e = share(r, q); if (e) ext.push(Object.assign(e, { a: r, b: q })); }
  const byHall = (p, q) => (RANK[p.a.t] - RANK[q.a.t]) || ((q.s1 - q.s0) - (p.s1 - p.s0));
  const main = ext.filter(e => e.b.t === 'porch' && HALL[e.a.t]).sort(byHall)[0] || ext.filter(e => (e.b.t === 'park' || e.b.t === 'porch') && !DEAD[e.a.t]).sort(byHall)[0];
  if (main) put(main.o, main.c, main.s0, main.s1);
  const OUT = { living: 1, dining: 1, lounge: 1, bed: 1, mbed: 1, study: 1, kitchen: 1, util: 1 }, got = new Set();
  for (const e of ext) if ((e.b.t === 'balc' || e.b.t === 'terr') && OUT[e.a.t] && !got.has(e.a) && e !== main) { put(e.o, e.c, e.s0, e.s1); got.add(e.a); }
 }
 // party walls along both sides for every room except balcony/terrace
 for (const r of list) {
  if (r.t === 'balc' || r.t === 'terr') continue;
  if (r.x < .01) push('x', 0, r.y, r.y + r.d);
  if (r.x + r.w > W - .01) push('x', W, r.y, r.y + r.d);
 }
 const extK = {};
 for (const r of list) if (P.OPEN[r.t] || r.t === 'porch') for (const [o, c] of [['z', r.y], ['z', r.y + r.d], ['x', r.x], ['x', r.x + r.w]]) extK[key(o, c)] = 1;
 const out = [];
 for (const k in lines) {
  const L = lines[k]; L.iv.sort((p, q) => p[0] - q[0]);
  const u = []; for (const iv of L.iv) { const l = u[u.length - 1]; if (l && iv[0] <= l[1] + .01) l[1] = Math.max(l[1], iv[1]); else u.push([...iv]); }
  let segs = u;
  const ds = (doors[k] || []).sort((p, q) => p[0] - q[0]);
  for (const [da, db] of ds) segs = segs.flatMap(([a, b]) => db <= a || da >= b ? [[a, b]] : [[a, da], [db, b]].filter(s => s[1] - s[0] > .05));
  const perim = (L.o === 'x' && (L.c < .01 || L.c > W - .01)) || (L.o === 'z' && (L.c < .01 || L.c > bd - .01));
  out.push({ o: L.o, c: L.c, segs, doors: ds, perim, ext: perim || !!extK[k] });
 }
 return out;
}

/* ---------- solar position (NOAA-style approximation) ---------- */
function sun(dateStr, hours) {
 const d = new Date(dateStr + 'T00:00:00'), start = new Date(d.getFullYear(), 0, 0);
 const n = Math.round((d - start) / 864e5);
 const g = 2 * Math.PI / 365 * (n - 1 + (hours - 12) / 24);
 const eot = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
 const dec = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g) - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g);
 const tst = hours * 60 + eot + 4 * LNG - 60 * 5.5;
 const ha = (tst / 4 - 180) * Math.PI / 180, phi = LAT * Math.PI / 180;
 const cz = Math.sin(phi) * Math.sin(dec) + Math.cos(phi) * Math.cos(dec) * Math.cos(ha);
 const zen = Math.acos(Math.max(-1, Math.min(1, cz)));
 let az = Math.atan2(Math.sin(ha), Math.cos(ha) * Math.sin(phi) - Math.tan(dec) * Math.cos(phi)) * 180 / Math.PI + 180;
 return { alt: 90 - zen * 180 / Math.PI, az: (az + 360) % 360 };
}

/* ---------- the viewer ---------- */
class HouseView {
 constructor(canvas) {
  this.canvas = canvas;
  const mobile = /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent) || Math.min(screen.width, screen.height) < 700;
  this.mobile = mobile;
  const r = this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  this.prMax = Math.min(devicePixelRatio || 1, mobile ? 1.5 : 2); this.prMin = Math.min(this.prMax, mobile ? .75 : 1); this.pr = this.prMax; r.setPixelRatio(this.pr);
  r.outputEncoding = THREE.sRGBEncoding; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05;
  r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.shadowMap.autoUpdate = false;
  r.physicallyCorrectLights = false;
  makeTextures(); makePhotoTex(); PTX.onload = () => { this.dirty = true; }; this.M = baseMats();
  const sc = this.scene = new THREE.Scene();
  this.cam = new THREE.PerspectiveCamera(38, 1, 1, 2000);
  this.ctl = new THREE.OrbitControls(this.cam, canvas);
  Object.assign(this.ctl, { enableDamping: true, dampingFactor: .08, maxPolarAngle: Math.PI * .495, minDistance: 15, maxDistance: 260, autoRotateSpeed: .6 });
  this.ctl.addEventListener('change', () => this.dirty = true);
  // sky dome
  this.skyU = { top: { value: new THREE.Color('#5b8fd1') }, hor: { value: new THREE.Color('#f3d9b1') }, lin: { value: 0 } };
  const sky = new THREE.Mesh(new THREE.SphereGeometry(900, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: this.skyU,
   vertexShader: 'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader: 'uniform vec3 top;uniform vec3 hor;uniform float lin;varying vec3 p;void main(){float h=clamp(p.y*1.6,0.,1.);vec3 c=mix(hor,top,pow(h,.7));gl_FragColor=vec4(lin>.5?pow(c,vec3(2.2)):c,1.);}' }));
  sc.add(sky);
  sc.fog = new THREE.Fog('#f3d9b1', 220, 820);
  this.hemi = new THREE.HemisphereLight('#dbe9ff', '#8a7a5a', .55); sc.add(this.hemi);
  const s = this.sunL = new THREE.DirectionalLight('#fff1dc', 1.6);
  s.castShadow = true; s.shadow.mapSize.set(mobile ? 1024 : 2048, mobile ? 1024 : 2048); s.shadow.bias = -0.0004; s.shadow.normalBias = .04; s.shadow.radius = 3;
  sc.add(s); sc.add(s.target);
  { // image-based lighting: a small generated 'room' with bright windows, filtered by PMREM, gives real reflections on marble, glass and metal
   const es = new THREE.Scene(), bm = c => new THREE.MeshBasicMaterial({ color: c, side: THREE.BackSide });
   es.add(new THREE.Mesh(new THREE.BoxGeometry(20, 10, 20), [bm('#cfc8bc'), bm('#cfc8bc'), bm('#f4f1ea'), bm('#8c7f6c'), bm('#d8d2c6'), bm('#d8d2c6')]));
   const win = (x, z, ry) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(7, 5), new THREE.MeshBasicMaterial({ color: '#fff7e8' })); m.position.set(x, .5, z); m.rotation.y = ry; m.material.color.multiplyScalar(3); es.add(m); };
   win(0, -9.9, 0); win(9.9, 0, -Math.PI / 2);
   const strip = new THREE.Mesh(new THREE.PlaneGeometry(16, .6), new THREE.MeshBasicMaterial({ color: '#ffd9a0' })); strip.material.color.multiplyScalar(2.5); strip.position.set(0, 4.9, 0); strip.rotation.x = Math.PI / 2; es.add(strip);
   const pm = new THREE.PMREMGenerator(r); this.envTex = pm.fromScene(es, .04).texture; pm.dispose(); sc.environment = this.envTex;
  }
  this.night = new THREE.Group(); sc.add(this.night);
  this.root = new THREE.Group(); sc.add(this.root);
  this.pick = []; this.view = 'ext'; this.floorSel = 'F'; this.furn = true;
  this.resize(); new ResizeObserver(() => this.resize()).observe(canvas.parentElement);
  const loop = () => { requestAnimationFrame(loop); this.tick(); };
  loop();
 }
 /* cinematic rendering: SSAO (soft contact shadows), bloom on lamps at night, gamma, FXAA */
 /* quality: fast (phones, no post), hd (default), ultra (sharper, bigger soft shadows, cinematic post) */
 setQuality(q) { this.q = q; const mob = this.mobile; const dpr = devicePixelRatio || 1;
  this.prMax = q === 'fast' ? Math.min(dpr, 1) : q === 'ultra' ? Math.min(dpr, mob ? 1.75 : 2) : Math.min(dpr, mob ? 1.5 : 2); this.prMin = Math.min(this.prMax, q === 'ultra' ? 1 : .75);
  const s = this.sunL, sz = q === 'ultra' ? (mob ? 2048 : 4096) : q === 'fast' ? 1024 : (mob ? 1024 : 2048);
  if (s.shadow.mapSize.x !== sz) { s.shadow.mapSize.set(sz, sz); if (s.shadow.map) { s.shadow.map.dispose(); s.shadow.map = null; } }
  s.shadow.radius = q === 'ultra' ? 5 : 3; this.renderer.shadowMap.enabled = q !== 'fast' || !mob; this.renderer.shadowMap.needsUpdate = true;
  this.pr = this.prMax; this.nf = 0; this.ema = 0; this.renderer.setPixelRatio(this.pr); const p = this.canvas.parentElement; this.renderer.setSize(p.clientWidth, p.clientHeight, false);
  const ok = this.post(q !== 'fast' && (q === 'ultra' || !mob)); this.scene.traverse(o => { if (o.material) [].concat(o.material).forEach(m => { m.needsUpdate = true; }); }); this.dirty = true; return ok; }
 post(on) { this.postOn = !!on && !!THREE.SSAOPass && !!THREE.EffectComposer; if (this.postOn && !this.composer) { try { this.initPost(); } catch (e) { this.postOn = false; } } this.postSize(); this.dirty = true; return this.postOn; }
 initPost() { const r = this.renderer, s = new THREE.Vector2(); r.getSize(s); const C = this.composer = new THREE.EffectComposer(r);
  const ao = this.ao = new THREE.SSAOPass(this.scene, this.cam, s.x, s.y); ao.kernelRadius = 6; ao.minDistance = .00001; ao.maxDistance = .02; C.addPass(ao);
  this.bloom = new THREE.UnrealBloomPass(new THREE.Vector2(s.x, s.y), .3, .45, .9); C.addPass(this.bloom);
  C.addPass(new THREE.ShaderPass(THREE.GammaCorrectionShader)); this.fxaa = new THREE.ShaderPass(THREE.FXAAShader); C.addPass(this.fxaa); }
 postSize() { if (!this.composer) return; const r = this.renderer, s = new THREE.Vector2(); r.getSize(s); const pr = r.getPixelRatio(); this.composer.setPixelRatio(pr); this.composer.setSize(s.x, s.y); this.fxaa.material.uniforms.resolution.value.set(1 / (s.x * pr), 1 / (s.y * pr)); }
 draw() { this.skyU.lin.value = this.postOn && this.composer ? 1 : 0; if (this.postOn && this.composer) { const n = this.nightK || 0; this.bloom.strength = n > .3 ? .2 + .5 * n : .08; const wk = this.view === 'walk'; this.ao.kernelRadius = wk ? 6 : 2.5; this.ao.maxDistance = wk ? .02 : .005; this.bloom.enabled = n > .3; this.composer.render(); } else this.renderer.render(this.scene, this.cam); }
 resize() {
  const p = this.canvas.parentElement, w = p.clientWidth, h = p.clientHeight;
  if (!w || !h) return;
  this.renderer.setSize(w, h, false); this.cam.aspect = w / h; if (this.view === 'walk') this.cam.fov = this.cam.aspect < 1 ? 84 : 72; this.cam.updateProjectionMatrix(); this.postSize(); this.dirty = true;
 }
 tick() {
  if (this.tween) { const t = Math.min(1, (performance.now() - this.tween.t0) / this.tween.ms), e = t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
   this.cam.position.lerpVectors(this.tween.p0, this.tween.p1, e); this.ctl.target.lerpVectors(this.tween.q0, this.tween.q1, e); this.dirty = true;
   if (t >= 1) { const cb = this.tween.cb; this.tween = null; cb && cb(); } }
  { const t = performance.now(), dt = Math.min(.1, (t - (this._gt || t)) / 1000); this._gt = t; this.gateTick(dt); this.rainTick(dt); }
  if (this._rv) this.revealTick(); else if (this.view === 'walk') this.walkTick(); else if (this.ctl.autoRotate || this.ctl.enableDamping) this.ctl.update();
  if (this.dirty) { this.dirty = false; this.adapt(); this.draw(); this.onRender && this.onRender(); }
 }
 /* keep motion smooth on slower phones: lower the render resolution a little when frames get slow, raise it again when there is headroom */
 adapt() {
  const t = performance.now(), ft = t - (this.lastR || 0); this.lastR = t;
  if (ft > 120 || document.hidden) { this.nf = Math.min(this.nf || 0, 0); return; }
  this.ema = this.ema ? this.ema * .93 + ft * .07 : ft; this.nf = (this.nf || 0) + 1;
  let n = this.pr;
  if (this.nf > 45 && this.ema > 24 && this.pr > this.prMin) n = Math.max(this.prMin, this.pr - .25);
  else if (this.nf > 300 && this.ema < 17.5 && this.pr < this.prMax) n = Math.min(this.prMax, this.pr + .25);
  if (n !== this.pr) { this.pr = n; this.nf = 0; this.ema = 0; this.renderer.setPixelRatio(n); const p = this.canvas.parentElement; this.renderer.setSize(p.clientWidth, p.clientHeight, false); this.postSize(); }
 }
 /* sliding gate that opens by itself as you walk up to it, or with the Gate button */
 makeGate() { const g = this._gate; if (!g) return; const { pk, X, D } = g, M = this.M, G = this.gateG = new THREE.Group(), w = pk.w - .6;
  const bar = new THREE.BoxGeometry(.12, 4.6, .12), rail = new THREE.BoxGeometry(w, .25, .2);
  for (let x = .3; x < w - .1; x += .55) { const m = new THREE.Mesh(bar, M.metal); m.position.set(x - w / 2, 2.3, 0); m.castShadow = true; G.add(m); }
  for (const y of [.5, 4.5]) { const m = new THREE.Mesh(rail, M.metal); m.position.set(0, y, 0); m.castShadow = true; G.add(m); }
  this.gateX0 = X(pk.x + pk.w / 2); this.gateDir = pk.x + pk.w / 2 < this.dims.W / 2 ? 1 : -1; this.gateLen = w * .92; this.gateZ = D / 2 - .3;
  G.position.set(this.gateX0 + (this.gateT || 0) * this.gateDir * this.gateLen, 0, this.gateZ); this.root.add(G); }
 gateTick(dt) { if (!this.gateG) return; let want = this.gateForce;
  if (want == null) { want = false; if (this.view === 'walk' && this.pl && this.pl.lvl === 'G') { const dx = this.pl.x - this.gateX0, dz = this.pl.z - this.gateZ; want = dx * dx + dz * dz < 110; } }
  const t = this.gateT || 0, to = want ? 1 : 0; if (Math.abs(t - to) < .001) return;
  const n = t + Math.sign(to - t) * Math.min(Math.abs(to - t), dt / 2.2); this.gateT = n; const e = n < .5 ? 2 * n * n : 1 - (-2 * n + 2) ** 2 / 2;
  this.gateG.position.x = this.gateX0 + e * this.gateDir * this.gateLen; this.dirty = true; if (n === to) this.renderer.shadowMap.needsUpdate = true; if (this.onGate && (n === 0 || n === 1)) this.onGate(n === 1); }
 /* "Stand on my plot": empty plot at eye level -> outline -> walls rise -> first floor -> roof -> evening lights */
 reveal(o) { if (this.groups && this._fg) { if (this._fg.G) this.groups.pickG = this._fg.G; if (this._fg.F) this.groups.pickF = this._fg.F; } const g = this.groups || {}, { W, D } = this.dims, M = this.M; if (this._rv) this.revealEnd(true);
  const ol = new THREE.Group(), gm = new THREE.MeshStandardMaterial({ color: '#f2c75c', emissive: '#c9952a', emissiveIntensity: .9 }), wm = new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#ffffff', emissiveIntensity: .5, transparent: true, opacity: .85 });
  const strip = (grp, m, x0, z0, x1, z1, t) => { const L = Math.hypot(x1 - x0, z1 - z0), b = new THREE.Mesh(new THREE.BoxGeometry(L + t, .12, t), m); b.position.set((x0 + x1) / 2, .62, (z0 + z1) / 2); b.rotation.y = -Math.atan2(z1 - z0, x1 - x0); grp.add(b); };
  const ring = (grp, m, c, t) => { for (let i = 0; i < 4; i++) strip(grp, m, c[i][0], c[i][1], c[(i + 1) % 4][0], c[(i + 1) % 4][1], t); };
  ring(ol, gm, [[-W / 2, -D / 2], [W / 2, -D / 2], [W / 2, D / 2], [-W / 2, D / 2]], .45);
  const pegG = new THREE.CylinderGeometry(.22, .22, 3, 8); for (const [x, z] of [[-W / 2, -D / 2], [W / 2, -D / 2], [W / 2, D / 2], [-W / 2, D / 2]]) { const m = new THREE.Mesh(pegG, gm); m.position.set(x, 1.5, z); ol.add(m); }
  const bd = D - P.FM, z0 = D / 2 - P.FM, fl = new THREE.Group(); ring(fl, wm, [[-W / 2 + .3, z0], [W / 2 - .3, z0], [W / 2 - .3, z0 - bd + .3], [-W / 2 + .3, z0 - bd + .3]], .25); fl.visible = false; ol.add(fl); ol.userData.fp = fl;
  this.scene.add(ol); const parts = ['G', 'F', 'furnG', 'furnF', 'ceilG', 'ceilF', 'roof', 'pickG', 'pickF'].filter(k => g[k]);
  const was = {}; parts.forEach(k => { was[k] = g[k].visible; g[k].visible = false; }); if (this.gateG) this.gateG.visible = false;
  const p1 = this.cam.position.clone(), q1 = this.ctl.target.clone();
  this._rv = { t0: performance.now(), ol, parts, was, p1, q1, p0: new THREE.Vector3(W * .1, 14, D / 2 + 20), q0: new THREE.Vector3(0, 1, -D * .08), o: o || {}, step: -1 };
  this.ctl.enabled = false; this.ctl.autoRotate = false; this.tween = null; this.dirty = true; }
 revealTick() { const R = this._rv; if (!R) return; const g = this.groups, t = (performance.now() - R.t0) / 1000, E = x => { x = Math.max(0, Math.min(1, x)); return x < .5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2; }, FHt = 10.5, y0 = 1.5 + FHt;
  const st = t < 3 ? 0 : t < 6.5 ? 1 : t < 10.5 ? 2 : t < 14.5 ? 3 : 4; if (st !== R.step) { R.step = st; R.o.onStep && R.o.onStep(st); if (st === 1) R.ol.userData.fp.visible = true; }
  const sG = E((t - 3) / 3.2), sF = E((t - 6.2) / 2.6), sR = E((t - 8.6) / 1.9), sf = E((t - 5.6) / 1.2);
  const set = (k, s, base, drop) => { const m = g[k]; if (!m) return; m.visible = s > .001 && R.was[k]; if (drop) { m.position.y = drop * (1 - s); } else { m.scale.y = Math.max(.001, s); m.position.y = base * (1 - s); } };
  set('G', sG, 0); set('ceilG', sG, 0); set('pickG', E((t - 3) / .8), 0); set('pickF', sF, y0); set('furnG', sf, 0); set('F', sF, y0); set('ceilF', sF, y0); set('furnF', E((t - 8.4) / 1.2), y0); set('roof', sR, 0, 26);
  if (this.gateG) this.gateG.visible = t > 9.5; if (t > 9.5) R.ol.userData.fp.visible = false;
  if (R.o.onSun && t > 10.5) R.o.onSun(E((t - 10.5) / 3.6));
  const c = E(t / 14.5); this.cam.position.lerpVectors(R.p0, R.p1, c); this.ctl.target.lerpVectors(R.q0, R.q1, c); this.cam.lookAt(this.ctl.target);
  this.dirty = true; this.renderer.shadowMap.needsUpdate = true; if (t >= 15.2) this.revealEnd(); }
 revealEnd(silent) { const R = this._rv; if (!R) return; this._rv = null; const g = this.groups || {};
  R.parts.forEach(k => { const m = g[k]; if (!m) return; m.scale.y = 1; m.position.y = 0; m.visible = R.was[k]; }); this.scene.remove(R.ol);
  if (this.gateG) this.gateG.visible = true; this.applyView(true); this.cam.position.copy(R.p1); this.ctl.target.copy(R.q1); this.ctl.update(); this.dirty = true; this.renderer.shadowMap.needsUpdate = true;
  if (!silent && R.o.onDone) R.o.onDone(); }
 fly(pos, tgt, ms, cb) { this.tween = { t0: performance.now(), ms: ms || 1100, p0: this.cam.position.clone(), p1: pos, q0: this.ctl.target.clone(), q1: tgt, cb }; }

 /* ---------- build the whole house ---------- */
 build(st, R, sty) {
  const M = this.M, SM = styleMats(sty); this._SM = SM; this._doors = {};
  const I = sty.int || {}; const setC = (m, c) => c && m.color.set(c);
  setC(M.woodF, I.wood); setC(M.cab2, I.wood); setC(M.sofa, I.sofa); setC(M.cushion, I.cushion); setC(M.chair, I.chair); setC(M.head, I.head); setC(M.duvet, I.duvet); setC(M.rug, I.rug); setC(M.cab, I.cab); setC(M.counterTop, I.top); setC(M.wardrobe, I.cab);
  if (this._rv) { this.scene.remove(this._rv.ol); this._rv = null; this.onRevealCancel && this.onRevealCancel(); }
  this.root.clear(); this.night.clear(); this.pick = []; this._fg = {}; this.cols = { G: [], F: [], furnG: [], furnF: [] };
  this.R = R; this.st = st;
  startBuckets();
  const W = st.w, D = st.d, FM = P.FM, bd = D - FM, floors = st.floors;
  this.dims = { W, D, bd, floors };
  // scene coords: x = plotX - W/2 ; z = D/2 - plotY ; building plotY = FM + y
  const X = x => x - W / 2, Z = y => D / 2 - FM - y; // y = building-relative depth
  const lvl = f => PL + (f === 'F' ? FH : 0);

  /* site: lawn, road, footpath, compound wall, neighbours, trees */
  const big = 360;
  const lawn = new THREE.Mesh(new THREE.PlaneGeometry(big, big), M.grass); lawn.rotation.x = -Math.PI / 2; lawn.receiveShadow = true;
  M.grass.map.repeat.set(big / 18, big / 18); this.root.add(lawn);
  const roadW = 30, roadZ = D / 2 + 6 + roadW / 2;
  const road = new THREE.Mesh(new THREE.PlaneGeometry(big, roadW), M.road); road.rotation.x = -Math.PI / 2; road.position.set(0, .05, roadZ); road.receiveShadow = true;
  M.road.map.repeat.set(big / 12, roadW / 12); this.root.add(road);
  for (let x = -big / 2; x < big / 2; x += 14) B('site', M.mark, 7, .06, .5, x, .08, roadZ);
  B('site', M.pave, big, .5, 6, 0, .25, D / 2 + 3, 6);
  B('site', M.pave, W, .3, FM, 0, .15, D / 2 - FM / 2, 6); // front margin paving
  // compound wall on the plot's front edge with a gate gap at parking and a pedestrian gap
  const pk = R.G.find(o => o.t === 'park'), ent = R.G.find(o => o.t === 'porch') || pk;
  const gaps = [[pk.x, pk.x + pk.w]]; if (ent !== pk) gaps.push([ent.x + ent.w / 2 - 2, ent.x + ent.w / 2 + 2]);
  let segs = [[0, W]]; for (const [a, b] of gaps) segs = segs.flatMap(([p, q]) => b <= p || a >= q ? [[p, q]] : [[p, a], [b, q]].filter(s => s[1] - s[0] > .3));
  for (const [a, b] of segs) { B('site', SM.trim, b - a, 3, .6, X((a + b) / 2), 1.5, D / 2 - .3, 3); }
  for (const x of [0, W, ...gaps.flat()]) { B('site', SM.trim, 1.2, 3.8, 1.2, X(Math.min(W - .6, Math.max(.6, x))), 1.9, D / 2 - .3, 3); B('site', M.lamp, .7, .5, .7, X(Math.min(W - .6, Math.max(.6, x))), 4, D / 2 - .3); }
  // sliding gate at parking
  this.gapsX = gaps.map(([a, b], i) => [X(a), X(b), i === 0]);
  this._gate = { pk, X, D }; // built as its own moving group after merging (see makeGate)
  // neighbours (simple row-houses), both sides, a few deep
  const nr = rnd(Math.round(W * 13 + D)); const tones = ['#d8cdb9', '#cfd3d2', '#dccfb8', '#d6c4b0', '#cbc8bf'];
  for (const side of [-1, 1]) {
   let x0 = side < 0 ? -W / 2 : W / 2;
   for (let i = 0; i < 4; i++) {
    const w = 20 + (nr() * 4 | 0) * 5, h = nr() < .5 ? 22.5 : 12, d = D - 4;
    const cx = x0 + side * (w / 2 + .4); x0 += side * (w + .8);
    const gm = mat('ghost' + i % 5, { color: tones[(i + (side > 0 ? 2 : 0)) % 5], map: TX.plaster, roughness: .95 });
    B('site', gm, w, h, d, cx, h / 2, D / 2 - FM - d / 2 - .5, 6);
    B('site', gm, w + .6, 3, .6, cx, 1.5, D / 2 - .3, 3);
    for (let f = 0; f < (h > 15 ? 2 : 1); f++) for (let k = 0; k < Math.max(1, Math.floor(w / 9)); k++) B('site', M.ghostWin, 3.5, 4, .2, cx - w / 2 + (k + .5) * w / Math.max(1, Math.floor(w / 9)), 4.8 + f * FH, D / 2 - FM - .4);
   }
  }
  // trees on the footpath and far backdrop
  const tr = rnd(42);
  const tree = (x, z, s) => { add('site', M.trunk, new THREE.CylinderGeometry(.35 * s, .5 * s, 7 * s, 6), x, 3.5 * s, z); add('site', tr() < .5 ? M.leaf : M.leaf2, new THREE.IcosahedronGeometry(4.2 * s, 1), x, 9.5 * s, z); add('site', M.leaf2, new THREE.IcosahedronGeometry(2.8 * s, 1), x + 1.6 * s, 11.5 * s, z + .5); };
  for (let x = -150; x <= 150; x += 34) if (Math.abs(x) > W / 2 + 4) tree(x + tr() * 6, D / 2 + 3.5, .9 + tr() * .3);
  for (let i = 0; i < 26; i++) { const a = tr() * Math.PI * 2, rr = 120 + tr() * 140; tree(Math.cos(a) * rr, Math.sin(a) * rr - 40, 1 + tr() * .8); }
  // street lights
  for (const x of [-W / 2 - 34, W / 2 + 34, -W / 2 - 100, W / 2 + 100]) { B('site', M.metal, .4, 16, .4, x, 8, D / 2 + 5.4); B('site', M.metal, 4, .3, .4, x, 16, D / 2 + 7); B('site', M.lamp, 1.6, .4, .9, x, 15.7, D / 2 + 8.4); }

  /* plinth */
  B('G', M.plinth, W, PL, bd, 0, PL / 2, Z(bd / 2), 4);
  const cc = P.courtCell(R.G);

  /* per floor */
  const fl = floors > 1 ? ['G', 'F'] : ['G'];
  for (const f of fl) {
   const list = R[f], L = lvl(f), grp = f;
   // room floors (separate meshes for picking)
   for (const o of list) {
    if (f === 'F' && o.t === 'stairs') { this.cols.F.push([X(o.x), X(o.x + o.w), Z(o.y + o.d), Z(o.y)].map((v, i) => v + (i % 2 ? -.1 : .1)).concat(['stairs'])); continue; }
    const isOpen = o.t === 'park' || o.t === 'balc' || o.t === 'terr';
    const tier = st.tier || 'pre';
    let fk = isOpen ? null : (/bed|study|lounge/.test(o.t) ? 'wood' : o.t === 'toilet' ? 'tile' : 'stone');
    const fl = (sty.floors || {})[fk];
    let col = isOpen ? (o.t === 'park' ? '#b9b3a8' : '#cfc6b4') : (fl ? fl[0] : '#ece6da'), rough = fl ? fl[1] : .55, map = fk === 'wood' ? TX.plank : fk === 'tile' ? TX.floor : TX.marble, rep = fk === 'wood' ? 6 : 4;
    if (!isOpen && tier === 'std') { map = TX.floor; rep = 4; rough = .42; col = fk === 'wood' ? '#e4dccd' : fk === 'tile' ? '#dcdcd8' : '#efebe3'; } // Standard: 2x2 ft vitrified tiles everywhere
    if (!isOpen && tier === 'lux') { if (fk === 'wood') { rough = .16; col = '#a8754b'; } else { map = TX.marbleLux; rep = 6; rough = .06; col = fk === 'tile' ? '#ece8e2' : '#ffffff'; } } // Luxury: big Italian-marble slabs, polished wood
    let photo = null; // real CC0 photo floors: [diffuse, normal, rough, feet per tile, tint]
    if (!isOpen && tier === 'pre') photo = fk === 'wood' ? [TX.oakD, TX.oakN, TX.oakR, 5, '#f4ece2'] : fk === 'stone' ? [TX.stD, TX.stN, TX.stR, 9, '#fbf7f0'] : null;
    if (!isOpen && tier === 'lux' && fk === 'wood') photo = [TX.parD, TX.parN, TX.parR, 4, '#d9c2a8'];
    const fm = new THREE.MeshStandardMaterial({ color: photo ? photo[4] : col, map, roughness: photo ? (tier === 'lux' ? .55 : .8) : rough, metalness: 0 });
    if (!isOpen && tier === 'lux') fm.envMapIntensity = fk === 'wood' ? .5 : 1.2;
    if (photo) { const rx = o.w / photo[3], ry = o.d / photo[3]; fm.map = pclone(photo[0], rx, ry); fm.normalMap = pclone(photo[1], rx, ry); fm.normalScale.set(.6, .6); fm.roughnessMap = pclone(photo[2], rx, ry); fm.envMapIntensity = tier === 'lux' ? .55 : .35; }
    else { fm.map = fm.map.clone(); fm.map.needsUpdate = true; fm.map.repeat.set(o.w / rep, o.d / rep); }
    fm.userData.base = fm.color.getHex();
    const m = new THREE.Mesh(new THREE.BoxGeometry(o.w - .05, .12, o.d - .05), fm);
    m.position.set(X(o.x + o.w / 2), L + .06, Z(o.y + o.d / 2)); m.receiveShadow = true; m.userData.room = o;
    this.floorGroup(f).add(m); this.pick.push(m);
   }
   // walls
   const W2 = wallsFor(list, W, bd); this._doors[f] = W2.flatMap(w => w.doors.map(([a, b]) => ({ o: w.o, c: w.c, a, b })));
   for (const w of W2) {
    const ext = w.perim, m = w.ext ? SM.wall : SM.inner, th = ext ? .75 : .4;
    for (const [a, b] of w.segs) {
     const len = b - a, mid = (a + b) / 2;
     if (w.o === 'z') { B(grp, m, len + (ext ? th : 0), WH, th, X(mid), L + WH / 2, Z(w.c), 4); this.cols[f].push([X(a) - th / 2, X(b) + th / 2, Z(w.c) - th / 2, Z(w.c) + th / 2]); if (!w.perim) B(grp, SM.skirt, len, .35, th + .1, X(mid), L + .3, Z(w.c)); }
     else { B(grp, m, th, WH, len, X(w.c), L + WH / 2, Z(mid), 4); this.cols[f].push([X(w.c) - th / 2, X(w.c) + th / 2, Z(b) - th / 2, Z(a) + th / 2]); if (!w.perim) B(grp, SM.skirt, th + .1, .35, len, X(w.c), L + .3, Z(mid)); }
    }
    for (const [da, db] of w.doors) { // lintel above door gaps
     const mid = (da + db) / 2, len = db - da;
     if (w.o === 'z') B(grp, M.inner, len, WH - 7.2, .4, X(mid), L + 7.2 + (WH - 7.2) / 2, Z(w.c));
     else B(grp, M.inner, .4, WH - 7.2, len, X(w.c), L + 7.2 + (WH - 7.2) / 2, Z(mid));
    }
   }
   // floor slab (ceiling) above this floor
   const topF = f === 'G' ? floors === 1 : true;
   const slabGrp = topF ? 'roof' : grp;
   for (const o of (f === 'G' && floors > 1 ? R.F : list)) {
    if (topF && (o.t === 'terr' || o.t === 'balc')) continue;
    if (!topF && cc && o.t === 'lounge' && Math.abs(o.x - cc.x) < 1 && Math.abs(o.y - cc.y) < 1) continue;
   }
   const ceil = f === 'G' ? (floors > 1 ? R.F : R.G) : R.F;
   for (const o of ceil) {
    const open = topF && (o.t === 'terr' || o.t === 'balc');
    if (open && f === 'F') continue;
    if (o.t === 'stairs' && f === 'G') continue;
    const y = L + WH + SL / 2;
    // slab under first-floor rooms is the ground-floor ceiling (belongs to G group so cut-away hides it with F)
    B(f === 'G' && floors > 1 ? 'F' : 'roof', M.slab, o.w, SL, o.d, X(o.x + o.w / 2), y, Z(o.y + o.d / 2), 6);
   }
   // stairs
   const sr = list.find(o => o.t === 'stairs');
   if (sr && f === 'G') { this.stairR = sr; const n = 16, run = (sr.d - 1) / n, rise = FH / n; for (let i = 0; i < n; i++) B(grp, M.slab, sr.w - .9, rise * (i + 1), run, X(sr.x + sr.w / 2), L + rise * (i + 1) / 2, Z(sr.y + .5 + run * (i + .5)), 2); }
   // windows on front/back perimeter edges of enclosed rooms
   for (const o of list) {
    if (P.OPEN[o.t] || o.t === 'porch' || o.t === 'stairs') continue;
    for (const side of [0, 1]) {
     const yEdge = side ? o.y + o.d : o.y, outz = side ? -1 : 1;
     const ww = Math.min(o.w - 2.2, sty.win === 'big' ? 7 : sty.win === 'small' ? 3 : 4.8);
     if (side ? yEdge > bd - .05 : yEdge < .05) { this.window(grp, SM, sty, X(o.x + o.w / 2), L, Z(yEdge) + outz * .38, ww, outz, o.t === 'toilet'); continue; }
     // neighbour across this edge
     const nb = list.find(n => n !== o && Math.abs((side ? n.y : n.y + n.d) - yEdge) < .05 && n.x < o.x + o.w - .5 && n.x + n.w > o.x + .5);
     if (!nb) continue;
     if (nb.t === 'balc' || nb.t === 'terr') { // glass door in the door gap + a window beside it
      const cx = X(o.x + o.w / 2); add(grp, M.glass, boxGeo(3.1, 7, .25), cx, L + 3.6, Z(yEdge)); B(grp, M.frame, .15, 7, .35, cx, L + 3.6, Z(yEdge));
      if (o.w > 11) this.window(grp, SM, sty, X(o.x + o.w * .2), L, Z(yEdge) + outz * .25, Math.min(3.6, o.w * .25), outz, false);
     } else if (nb.t === 'porch' && o.w > 9) this.window(grp, SM, sty, X(o.x + o.w * .22), L, Z(yEdge) + outz * .25, Math.min(4, o.w * .25), outz, false);
    }
   }
   // balcony / terrace railings
   for (const o of list) {
    if (o.t !== 'balc' && o.t !== 'terr') continue;
    const edges = [];
    if (o.y < .05) edges.push(['z', o.y, o.x, o.x + o.w]);
    if (o.y + o.d > bd - .05) edges.push(['z', o.y + o.d, o.x, o.x + o.w]);
    if (o.x < .05) edges.push(['x', o.x, o.y, o.y + o.d]);
    if (o.x + o.w > W - .05) edges.push(['x', o.x + o.w, o.y, o.y + o.d]);
    for (const e of edges) this.rail(grp, SM, sty, e, L, X, Z);
   }
   // front door
   if (f === 'G') {
    const liv = list.find(o => o.t === 'living');
    let dx, dz;
    if (ent.t === 'porch') { dx = liv.x + liv.w / 2; dz = ent.y + ent.d; } else { dx = liv.x + (liv.x > pk.x ? 0 : liv.w); dz = liv.y + liv.d / 2; }
    if (ent.t === 'porch') { B(grp, SM.acc, .25, 7.4, 3.1, X(dx) - 1.6, L + 3.7, Z(dz) - 1.55); B(grp, SM.trim, 4.6, .6, .5, X(dx), L + 7.6, Z(dz) + .3); for (const s of [-1, 1]) B(grp, SM.trim, .5, 7.6, .5, X(dx) + s * 2.05, L + 3.8, Z(dz) + .3); }
    else B(grp, SM.acc, 3.1, 7.4, .25, X(dx) + (liv.x > pk.x ? 1.55 : -1.55), L + 3.7, Z(dz) - 1.6);
    this.doorWorld = new THREE.Vector3(X(dx), L, Z(dz));
   }
   // furniture
   for (const o of list) this.furniture(o, f, L, X, Z, sty, cc);
   for (const o of list) if (!P.OPEN[o.t] && o.t !== 'stairs' && o.t !== 'porch') this.cove('ceil' + f, o, L, X, Z, SM);
   // courtyard: skylight in slab above + planter
   if (f === 'G' && cc) { const cx = X(cc.x + cc.w / 2), cz = Z(cc.y + cc.d / 2); add('furnG', M.water, new THREE.CylinderGeometry(1.4, 1.4, .3, 24), cx, L + .25, cz); add('furnG', M.pot, new THREE.CylinderGeometry(.7, .5, 1.4, 12), cx + 2, L + .8, cz - 1.5); add('furnG', M.leaf2, new THREE.IcosahedronGeometry(1.1, 1), cx + 2, L + 2.2, cz - 1.5); }
  }

  /* roof crown + regional features */
  this.crown(sty, R, floors, X, Z, SM, lvl);

  { // contact shadows + wall-base AO
   const A = aoMats(), bx0 = -W / 2, bx1 = W / 2, bz1 = D / 2 - P.FM, bz0 = bz1 - (D - P.FM), inB = (x, z) => x > bx0 + .05 && x < bx1 - .05 && z > bz0 + .05 && z < bz1 - .05;
   for (const f of fl) { const L = lvl(f);
    for (const r of this.cols['furn' + f]) { const g = new THREE.PlaneGeometry(r[1] - r[0] + 1.3, r[3] - r[2] + 1.3); g.rotateX(-Math.PI / 2); add('furn' + f, A.c, g, (r[0] + r[1]) / 2, L + .03, (r[2] + r[3]) / 2, 0, { noShadow: true }); }
    for (const r of this.cols[f]) { if (r[4]) continue; const lx = r[1] - r[0], lz = r[3] - r[2], hz = lx >= lz, len = (hz ? lx : lz) + .3, cx = (r[0] + r[1]) / 2, cz = (r[2] + r[3]) / 2, S = 1.6;
     for (const sg of [-1, 1]) { const ox = hz ? 0 : sg * (lx / 2 + S / 2), oz = hz ? sg * (lz / 2 + S / 2) : 0; if (!inB(cx + ox, cz + oz)) continue;
      const g = new THREE.PlaneGeometry(len, S); g.rotateX(-Math.PI / 2); const ry = hz ? (sg > 0 ? Math.PI : 0) : (sg > 0 ? Math.PI / 2 : -Math.PI / 2);
      add(f, A.w, g, cx + ox, L + .025, cz + oz, ry, { noShadow: true }); } } }
  }
  this.groups = flush(this.root);
  this.makeGate();
  ['furnG', 'furnF'].forEach(g => this.groups[g] && (this.groups[g].visible = this.furn));
  this.root.add(this.floorGroup('G')); this.root.add(this.floorGroup('F'));
  // night lights: porch + street
  const pl = new THREE.PointLight('#ffc77a', 0, 40, 2); pl.position.copy(this.doorWorld).add(new THREE.Vector3(0, 8, 2)); this.night.add(pl); this.porchLight = pl;
  // fit sun shadow camera to plot
  const sc = this.sunL.shadow.camera, ext = Math.max(W, D) * .75 + 20;
  Object.assign(sc, { left: -ext, right: ext, top: ext, bottom: -ext, near: 1, far: 600 }); sc.updateProjectionMatrix();
  this.H = PL + FH * floors + 6;
  this.applyView(true);
  this.setSun(this.sunState || { date: '2026-12-21', hours: 16.5 });
 }
 floorGroup(f) { this._fg = this._fg || {}; if (!this._fg[f]) { this._fg[f] = new THREE.Group(); this._fg[f].name = 'pick' + f; } return this._fg[f]; }

 window(grp, SM, sty, x, L, z, w, outz, small) {
  const M = this.M; if (w < 1.5) return;
  const h = small ? 2 : sty.win === 'big' ? 6.2 : sty.win === 'small' ? 3.2 : 5, sill = small ? 6.5 : sty.win === 'big' ? 1.8 : 3;
  const cy = L + sill + h / 2;
  B(grp, SM.trim, w + .8, h + .8, .35, x, cy, z - outz * .05);
  add(grp, M.glass, boxGeo(w, h, .3), x, cy, z + outz * .05);
  if (sty.win === 'big') for (let i = 1; i < 3; i++) B(grp, M.frame, .15, h, .4, x - w / 2 + w * i / 3, cy, z + outz * .1);
  else { B(grp, M.frame, .12, h, .4, x, cy, z + outz * .1); B(grp, M.frame, w, .12, .4, x, cy + h * .15, z + outz * .1); }
  if (sty.win === 'arch' && !small) { const a = new THREE.CylinderGeometry(w / 2 + .4, w / 2 + .4, .35, 20, 1, false, -Math.PI / 2, Math.PI); a.rotateX(Math.PI / 2); add(grp, SM.trim, a, x, cy + h / 2, z - outz * .05); const g2 = new THREE.CylinderGeometry(w / 2, w / 2, .3, 20, 1, false, -Math.PI / 2, Math.PI); g2.rotateX(Math.PI / 2); add(grp, M.glass, g2, x, cy + h / 2, z + outz * .05); }
  if (sty.win === 'louver' && !small) for (const s of [-1, 1]) { B(grp, SM.acc, w / 2, h, .25, x + s * (w * .75 + .3), cy, z + outz * .05); for (let j = .4; j < h; j += .5) B(grp, M.frame, w / 2, .06, .3, x + s * (w * .75 + .3), cy - h / 2 + j, z + outz * .1); }
  // chajja sunshade
  if (!small) B(grp, SM.trim, w + 1.6, .3, 1.6, x, L + sill + h + (sty.win === 'arch' ? w / 2 + .9 : .7), z + outz * .7);
  B(grp, SM.trim, w + 1, .3, .7, x, L + sill - .2, z + outz * .3);
  (this.glassList = this.glassList || []).push(1);
 }
 rail(grp, SM, sty, e, L, X, Z) {
  const M = this.M, [o, c, a, b] = e, len = b - a, mid = (a + b) / 2, h = 3.4;
  const pos = (along, y) => o === 'z' ? [X(along), y, Z(c)] : [X(c), y, Z(along)];
  const box = (m, w, hh, d, along, y) => { const [px, py, pz] = pos(along, y); if (o === 'z') B(grp, m, w, hh, d, px, py, pz); else B(grp, m, d, hh, w, px, py, pz); };
  if (sty.rail === 'jaali') { box(SM.jaali, len, h - .4, .15, mid, L + (h - .4) / 2 + .1); box(SM.trim, len, .35, .5, mid, L + h); }
  else if (sty.rail === 'glass') { box(this.M.glassRail, len, h - .2, .1, mid, L + h / 2); box(M.metal, len, .15, .2, mid, L + h); }
  else if (sty.rail === 'wood') { box(SM.acc, len, .35, .45, mid, L + h); box(SM.acc, len, .3, .4, mid, L + .5); for (let t = a + .3; t < b; t += .55) box(SM.acc, .18, h - .5, .18, t, L + h / 2); }
  else { box(M.metal, len, .15, .15, mid, L + h); for (let t = a + .3; t < b; t += .45) box(M.metal, .08, h, .08, t, L + h / 2); }
 }
 doorOn(f, o, k) { // is there a door gap on the room edge that orientation k uses as its back wall (front if back=false)
  const D = this._doors[f] || [], ed = [['z', o.y + o.d, o.x, o.x + o.w], ['z', o.y, o.x, o.x + o.w], ['x', o.x, o.y, o.y + o.d], ['x', o.x + o.w, o.y, o.y + o.d]][k];
  return D.some(d => d.o === ed[0] && Math.abs(d.c - ed[1]) < .05 && d.b > ed[2] + .3 && d.a < ed[3] - .3);
 }
 furniture(o, f, L, X, Z, sty, cc) {
  const M = this.M, SM = this._SM, g = 'furn' + f, cx = X(o.x + o.w / 2), cz = Z(o.y + o.d / 2);
  const opp = [1, 0, 3, 2], pref = [0, 2, 3, 1];
  const pick = needFront => pref.find(k => !this.doorOn(f, o, k) && (!needFront || !this.doorOn(f, o, opp[k])));
  const setup = k => { this._k = k; return k < 2 ? [o.w, o.d] : [o.d, o.w]; };
  const tf = (lx, lz) => { const k = this._k; return k === 0 ? [lx, lz] : k === 1 ? [-lx, -lz] : k === 2 ? [lz, -lx] : [-lz, lx]; };
  const col = (x0, x1, z0, z1) => this.cols[g].push([x0, x1, z0, z1]);
  const b = (m, w, h, d, lx, y, lz, noCol) => { const [dx, dz] = tf(lx, lz), sw = this._k > 1; const W2 = sw ? d : w, D2 = sw ? w : d; B(g, m, W2, h, D2, cx + dx, L + y, cz + dz); if (!noCol && y + h / 2 > 1 && y - h / 2 < 5 && (h > .5 || y > 1.8) && W2 * D2 > .8) col(cx + dx - W2 / 2, cx + dx + W2 / 2, cz + dz - D2 / 2, cz + dz + D2 / 2); };
  const cyl = (m, r1, r2, h, lx, y, lz, seg) => { const [dx, dz] = tf(lx, lz); add(g, m, new THREE.CylinderGeometry(r1, r2, h, seg || 16), cx + dx, L + y, cz + dz); };
  const ball = (m, r, lx, y, lz) => { const [dx, dz] = tf(lx, lz); add(g, m, new THREE.IcosahedronGeometry(r, 1), cx + dx, L + y, cz + dz); };
  const shadow = (w, d, lx, lz) => { const [dx, dz] = tf(lx, lz), sw = this._k > 1, gg = new THREE.PlaneGeometry(sw ? d : w, sw ? w : d); gg.rotateX(-Math.PI / 2); add(g, M.blob, gg, cx + dx, L + .14, cz + dz, 0, { noShadow: true }); };
  const plant = (lx, lz, s) => { s = s || 1; cyl(M.planter, .55 * s, .42 * s, 1.5 * s, lx, .75 * s, lz); ball(M.leaf2, .9 * s, lx, 2.3 * s, lz); ball(M.leaf, .7 * s, lx + .3 * s, 3.1 * s, lz - .2 * s); col(cx + tf(lx, lz)[0] - .6, cx + tf(lx, lz)[0] + .6, cz + tf(lx, lz)[1] - .6, cz + tf(lx, lz)[1] + .6); };
  const art = (lw, lx, y, lz, n) => { b(M.frameD, lw + .3, lw * .7 + .3, .12, lx, y, lz, 1); b(M['art' + (n || 0)], lw, lw * .7, .14, lx, y, lz + .02, 1); };
  const I = sty.int || {};
  switch (o.t) {
   case 'mbed': case 'bed': {
    const k = pick(false); if (k === undefined) break; const [fw, fd] = setup(k), back = -fd / 2 + .2;
    const bw = Math.min(o.t === 'mbed' ? 6.5 : 5.5, fw - 4), bl = Math.min(6.8, fd - 4); if (bw < 3) break;
    b(SM.feature, Math.min(fw - .8, bw + 5), 4.2, .25, 0, 2.6, back + .05, 1);
    b(M.head, bw + .6, 3.6, .5, 0, 1.9, back + .4);
    b(M.woodF, bw, .9, bl, 0, .55, back + .65 + bl / 2); b(M.white, bw - .15, .7, bl - .2, 0, 1.35, back + .65 + bl / 2, 1);
    b(M.duvet, bw + .05, .25, bl * .62, 0, 1.75, back + .65 + bl * .69, 1); b(M.white, bw * .42, .45, 1, -bw * .24, 2, back + 1.3, 1); b(M.white, bw * .42, .45, 1, bw * .24, 2, back + 1.3, 1);
    for (const s of [-1, 1]) { b(M.woodF, 1.6, 1.8, 1.4, s * (bw / 2 + 1.1), .9, back + 1, 1); cyl(M.lampShade, .35, .45, .8, s * (bw / 2 + 1.1), 2.4, back + 1); }
    b(M.rug, bw + 3, .04, bl + 1.5, 0, .14, back + .65 + bl / 2 + .6, 1); shadow(bw + 1.5, bl + 1.2, 0, back + .65 + bl / 2);
    art(Math.min(3.2, bw * .5), 0, 6.4, back + .25);
    if (fd > bl + 6.5 && !this.doorOn(f, o, opp[k])) { const ww = Math.min(fw - 2, 8); b(M.wardrobe, ww, 7.6, 2, fw / 2 - ww / 2 - .4, 3.8, fd / 2 - 1.2); for (let i = 1; i < Math.round(ww / 2); i++) b(M.frameD, .05, 7.2, .05, fw / 2 - ww - .4 + i * ww / Math.round(ww / 2), 3.8, fd / 2 - 2.22, 1); }
    else if (fw > bw + 7) { b(M.woodF, 3.6, .15, 1.8, fw / 2 - 2.4, 2.5, fd / 2 - 1.6); b(M.fabric, 1.4, 1.6, 1.4, fw / 2 - 2.4, 1.4, fd / 2 - 3); }
    if (fw > bw + 5) plant(-fw / 2 + 1, fd / 2 - 1.2, .8);
    break; }
   case 'living': case 'lounge': {
    let k = pick(true), tv = true; if (k === undefined) { k = pick(false); tv = false; } if (k === undefined) break;
    const [fw, fd] = setup(k), back = -fd / 2 + .2, sw = Math.min(9, fw - 3); if (sw < 4) break;
    b(M.sofa, sw, 1.4, 2.8, 0, .75, back + 1.6); b(M.sofa, sw, 2.2, .8, 0, 1.6, back + .55); b(M.sofa, .7, 2, 2.8, -sw / 2 + .35, 1, back + 1.6, 1); b(M.sofa, .7, 2, 2.8, sw / 2 - .35, 1, back + 1.6, 1);
    for (let i = 0; i < 3; i++) b(M.cushion, 1.1, 1, .35, -sw / 2 + 1.6 + i * (sw - 3.2) / 2, 2.2, back + 1.1, 1);
    if (fd > 11 && sw > 6) { b(M.sofa, 2.8, 1.4, Math.min(5, fd * .35), -sw / 2 + 1.4, .75, back + 3 + Math.min(5, fd * .35) / 2 - .2); }
    b(M.rug, Math.min(10, fw - 2), .04, Math.min(7.5, fd - 3), 0, .14, back + 4.4, 1);
    b(M.marbleTop, 3.8, .25, 2.2, 0, 1.3, back + 5); b(M.metalD, 3.4, 1.1, 1.8, 0, .6, back + 5, 1); shadow(sw + 1, 4, 0, back + 2.5);
    art(Math.min(4.5, sw * .5), 0, 6.2, back + .1);
    if (tv && fd > 9) { const tw = Math.min(fw - 2, 10); b(SM.feature, tw, 8.6, .25, 0, 4.5, fd / 2 - .3, 1); b(M.woodF, Math.min(7, tw - 1), 1.3, 1.5, 0, .9, fd / 2 - 1.2); b(M.tv, Math.min(5.2, tw - 2), 3, .15, 0, 4.6, fd / 2 - .5, 1); }
    if (fw > 10) plant(fw / 2 - 1.1, back + 1.1, 1.1);
    if (fw > 12) { cyl(M.metalD, .06, .06, 5.6, -fw / 2 + 1.1, 2.8, back + 1.1, 8); cyl(M.lampShade, .5, .7, 1, -fw / 2 + 1.1, 5.6, back + 1.1); }
    break; }
   case 'dining': {
    if (cc && o === cc) { setup(0); b(M.woodF, 4, .25, 2.6, -o.w * .18, 2.5, o.d * .18); break; }
    const k = pick(false); const [fw, fd] = setup(k === undefined ? 0 : k), back = -fd / 2 + .2;
    b(M.rug, Math.min(9, fw - 1.5), .04, Math.min(7, fd - 1.5), 0, .14, 0, 1);
    b(M.marbleTop, 5.4, .2, 3, 0, 2.55, 0); b(M.metalD, .4, 2.4, 2, -1.9, 1.2, 0, 1); b(M.metalD, .4, 2.4, 2, 1.9, 1.2, 0, 1);
    for (const sx of [-1.7, 0, 1.7]) for (const sz of [-1, 1]) { b(M.chair, 1.3, .3, 1.3, sx, 1.6, sz * 2.2, 1); b(M.chair, 1.3, 1.7, .2, sx, 2.5, sz * 2.8, 1); }
    shadow(6.5, 5.5, 0, 0);
    cyl(M.metalD, .03, .03, 2.6, 0, WH - 1.3, 0, 6); cyl(M.pendant, .9, .3, .6, 0, WH - 2.8, 0, 20);
    if (k !== undefined && fw > 8) { b(M.woodF, Math.min(6, fw - 3), 2.8, 1.4, 0, 1.4, back + .7); art(3, 0, 5.8, back + .05, 1); }
    break; }
   case 'kitchen': {
    const k = pick(false); const [fw, fd] = setup(k === undefined ? 0 : k), back = -fd / 2 + .2;
    b(M.cab, fw - .8, 2.8, 2, 0, 1.4, back + 1); b(M.counterTop, fw - .6, .15, 2.15, 0, 2.88, back + 1, 1);
    b(SM.feature, fw - .8, 2.2, .1, 0, 4.1, back + .05, 1); b(M.cab2, fw - .8, 2.2, 1.2, 0, 6.6, back + .6, 1);
    b(M.cove, fw - 1, .06, .1, 0, 5.45, back + 1.15, 1);
    if (fd > 7) { b(M.cab, 2, 2.8, fd - 3.2, -fw / 2 + 1.2, 1.4, .9); b(M.counterTop, 2.15, .15, fd - 3.2, -fw / 2 + 1.2, 2.88, .9, 1); }
    b(M.fridge, 2.4, 6.2, 2.2, fw / 2 - 1.6, 3.1, back + 1.1); b(M.metalD, 2.4, .1, .1, 0, 2.97, back + 1, 1);
    b(M.sinkB, 1.8, .05, 1.2, -fw / 4, 2.97, back + 1, 1); b(M.hob, 2, .05, 1.4, fw / 6, 2.97, back + 1, 1);
    break; }
   case 'toilet': {
    const k = pick(false); const [fw, fd] = setup(k === undefined ? 0 : k), back = -fd / 2 + .2;
    b(SM.feature, fw - .6, 7, .1, 0, 3.7, back + .05, 1);
    b(M.white, 1.3, 1.3, 2, -fw / 2 + 1.2, .75, back + 1.2); b(M.white, 1.5, 2, .45, -fw / 2 + 1.2, 1.8, back + .3, 1);
    b(M.woodF, Math.min(3, fw - 3), 1.4, 1.6, fw / 2 - Math.min(3, fw - 3) / 2 - .5, 2.4, back + .9); b(M.white, 1.3, .3, 1, fw / 2 - Math.min(3, fw - 3) / 2 - .5, 3.25, back + .9, 1);
    b(M.mirror, Math.min(2.6, fw - 3.2), 2.6, .08, fw / 2 - Math.min(3, fw - 3) / 2 - .5, 5.2, back + .1, 1);
    if (fd > 6) b(M.glassRail, fw - 1, 6.5, .06, 0, 3.4, fd / 2 - 2.4, 1);
    break; }
   case 'pooja': { setup(pick(false) || 0); const [fw, fd] = this._k > 1 ? [o.d, o.w] : [o.w, o.d], back = -fd / 2 + .2;
    b(M.cove, Math.min(2.6, fw - .8), 3.4, .08, 0, 4.4, back + .05, 1); b(M.woodF, Math.min(2.8, fw - .6), 2.6, 1.4, 0, 1.3, back + .7); b(M.gold, Math.min(2.2, fw - 1), 1.4, .25, 0, 3.4, back + .3, 1);
    cyl(M.gold, .25, .3, .4, 0, 2.8, back + 1); break; }
   case 'study': { const k = pick(false); const [fw, fd] = setup(k === undefined ? 0 : k), back = -fd / 2 + .2;
    b(M.woodF, Math.min(5, fw - 1.4), .2, 2.2, 0, 2.5, back + 1.1); b(M.metalD, .15, 2.4, 2, -Math.min(5, fw - 1.4) / 2 + .2, 1.2, back + 1.1, 1);
    b(M.chair, 1.6, .3, 1.6, 0, 1.6, back + 2.9, 1); b(M.chair, 1.6, 2, .2, 0, 2.7, back + 3.7, 1);
    b(M.wardrobe, Math.min(5, fw - 1), 7, 1.1, 0, 3.5, fd / 2 - .8); art(2.6, 0, 6, back + .05, 2); break; }
   case 'util': { setup(0); b(M.white, 2.2, 2.8, 2.2, 0, 1.4, -o.d / 2 + 1.4); break; }
   case 'park': {
    const cg = g, fw = o.w, fd = o.d;
    if (fw >= 9 && fd >= 13) {
     B(cg, M.car, 5.8, 1.9, 13.6, cx, L + 1.55, cz + .4); B(cg, M.car, 5.2, 1.5, 7, cx, L + 3.2, cz); B(cg, M.glass, 5.25, 1.1, 6.6, cx, L + 3.25, cz);
     for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const t = new THREE.CylinderGeometry(1.15, 1.15, .7, 16); t.rotateZ(Math.PI / 2); add(cg, M.tyre, t, cx + sx * 2.65, L + 1.15, cz + .4 + sz * 4.3); }
     B(cg, M.lamp, 1.2, .5, .2, cx - 2, L + 2.2, cz + 7.2); B(cg, M.lamp, 1.2, .5, .2, cx + 2, L + 2.2, cz + 7.2); col(cx - 3, cx + 3, cz - 6.5, cz + 7.3);
    } else { B(cg, M.car, .6, 2.4, 5, cx, L + 1.6, cz); for (const sz of [-1, 1]) { const t = new THREE.CylinderGeometry(1, 1, .4, 14); t.rotateZ(Math.PI / 2); add(cg, M.tyre, t, cx, L + 1, cz + sz * 2); } col(cx - .5, cx + .5, cz - 3, cz + 3); }
    break; }
   case 'balc': case 'terr': { setup(0);
    for (let i = 0; i < Math.max(1, Math.floor(o.w / 7)); i++) plant(-o.w / 2 + 1.2 + i * 7, -o.d / 2 + 1, .9);
    if (o.t === 'terr' && o.w > 8 && o.d > 6) { b(M.woodF, 3, .3, 3, 0, 1.4, 0); for (const s of [-1, 1]) { b(M.sofa, 2, .6, 2, s * 2.8, 1, 0, 1); b(M.sofa, 2, 1.6, .4, s * 2.8, 1.8, -.8, 1); } col(cx - 4, cx + 4, cz - 1.5, cz + 1.5); }
    break; }
   case 'porch': { setup(0); if (o.w > 6) plant(o.w / 2 - 1, o.d / 2 - 1, 1); if (o.w > 10) plant(-o.w / 2 + 1, o.d / 2 - 1, 1); break; }
  }
 }
 cove(g, o, L, X, Z, SM) { // false-ceiling border with warm LED cove + downlights
  if (o.w < 5 || o.d < 5) return; const cx = X(o.x + o.w / 2), cz = Z(o.y + o.d / 2), y = L + WH - .45, bw = Math.min(1.6, o.w * .15);
  B(g, SM.ceil, o.w - .4, .5, bw, cx, y, cz - o.d / 2 + .2 + bw / 2); B(g, SM.ceil, o.w - .4, .5, bw, cx, y, cz + o.d / 2 - .2 - bw / 2);
  B(g, SM.ceil, bw, .5, o.d - .4 - 2 * bw, cx - o.w / 2 + .2 + bw / 2, y, cz); B(g, SM.ceil, bw, .5, o.d - .4 - 2 * bw, cx + o.w / 2 - .2 - bw / 2, y, cz);
  const iw = o.w - .4 - 2 * bw, id = o.d - .4 - 2 * bw;
  B(g, SM.cove, iw, .08, .12, cx, y + .2, cz - id / 2 + .06); B(g, SM.cove, iw, .08, .12, cx, y + .2, cz + id / 2 - .06); B(g, SM.cove, .12, .08, id, cx - iw / 2 + .06, y + .2, cz); B(g, SM.cove, .12, .08, id, cx + iw / 2 - .06, y + .2, cz);
  for (const s of [-1, 1]) for (const t of [-1, 1]) if (o.w > 9 || t < 0) add(g, this.M.downlight, new THREE.CylinderGeometry(.22, .22, .05, 12), cx + s * (o.w / 2 - .2 - bw / 2), y - .27, cz + t * (o.d / 2 - .2 - bw / 2) * (o.w > 9 ? 1 : 0), 0, { noShadow: true });
 }
 crown(sty, R, floors, X, Z, SM, lvl) {
  const M = this.M, { W, bd } = this.dims, top = PL + FH * floors, g = 'roof';
  const zF = Z(0), zB = Z(bd), zc = (zF + zB) / 2;
  const topRooms = floors > 1 ? R.F : R.G;
  const box = (m, w, h, d, x, y, z, t) => B(g, m, w, h, d, x, y, z, t);
  const parapet = (h, m) => { box(m || SM.wall, W, h, .6, 0, top + h / 2, zF - .3, 4); box(m || SM.wall, W, h, .6, 0, top + h / 2, zB + .3, 4); box(m || SM.wall, .6, h, bd, -W / 2 + .3, top + h / 2, zc, 4); box(m || SM.wall, .6, h, bd, W / 2 - .3, top + h / 2, zc, 4); box(SM.trim, W + .6, .3, .9, 0, top + h + .15, zF - .3); };
  // water tank + stair mumty for flat roofs
  const flatExtras = () => { const st = topRooms.find(o => o.t === 'stairs'); if (st) { box(SM.wall, st.w + .4, 7.5, st.d + .4, X(st.x + st.w / 2), top + 3.75, Z(st.y + st.d / 2), 4); box(M.slab, st.w + 1.4, .4, st.d + 1.4, X(st.x + st.w / 2), top + 7.6, Z(st.y + st.d / 2)); add(g, mat('tank', { color: '#2d2d2d', roughness: .6 }), new THREE.CylinderGeometry(1.8, 1.8, 3.6, 18), X(st.x + st.w / 2), top + 9.6, Z(st.y + st.d / 2)); }
   // solar panels on the open roof area
   const pv = mat('pv', { color: '#1d2b4a', roughness: .2, metalness: .5 }); const rr = topRooms.filter(o => !P.OPEN[o.t] && o.t !== 'stairs').sort((a, b) => b.w * b.d - a.w * a.d)[0];
   if (rr) for (let i = 0; i < Math.min(3, Math.floor((rr.w - 2) / 3.6)); i++) { const p = boxGeo(3.3, .15, 5.4); p.rotateX(-.35); add(g, pv, p, X(rr.x + 1.8 + i * 3.6 + 1.6), top + 1.6, Z(rr.y + rr.d / 2)); B(g, M.metal, .2, 1.4, .2, X(rr.x + 1.8 + i * 3.6 + 1.6), top + .7, Z(rr.y + rr.d / 2) - 2); }
  };
  const hipGeo = (w, d, h, inset) => { // ridge along z; inset = how far the ridge stops short of the ends
   const x0 = -w / 2, x1 = w / 2, z0 = -d / 2, z1 = d / 2, r0 = z0 + inset, r1 = z1 - inset;
   const v = [x0, 0, z1, x1, 0, z1, 0, h, r1, x1, 0, z0, x0, 0, z0, 0, h, r0, x0, 0, z0, x0, 0, z1, 0, h, r1, x0, 0, z0, 0, h, r1, 0, h, r0, x1, 0, z1, x1, 0, z0, 0, h, r0, x1, 0, z1, 0, h, r0, 0, h, r1];
   const uv = []; for (let i = 0; i < v.length; i += 3) uv.push((v[i] + v[i + 2]) / 6, v[i + 1] / 3 + (v[i] < 0 ? 0 : .5));
   const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); gg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); gg.computeVertexNormals(); return gg; };
  switch (sty.top) {
   case 'kangura': parapet(2.6); for (let x = -W / 2 + .8; x < W / 2 - .4; x += 1.6) add(g, SM.trim, new THREE.ConeGeometry(.55, 1.1, 4), x, top + 3.4, zF - .3); flatExtras(); break;
   case 'chhatri': { parapet(2.8, SM.wall); flatExtras(); const cx = W / 2 - 4.5, cz = zF - 4.5;
    box(SM.trim, 6, .5, 6, cx, top + .25, cz); for (const sx of [-1, 1]) for (const sz of [-1, 1]) add(g, SM.trim, new THREE.CylinderGeometry(.3, .3, 5, 10), cx + sx * 2.3, top + 3, cz + sz * 2.3);
    box(SM.trim, 6.4, .5, 6.4, cx, top + 5.6, cz); add(g, SM.roof, new THREE.SphereGeometry(3, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), cx, top + 5.85, cz); add(g, this.M.gold, new THREE.ConeGeometry(.3, 1.4, 8), cx, top + 9.4, cz); break; }
   case 'stepped': { parapet(2.4); flatExtras(); for (let i = 0; i < 3; i++) box(SM.wall, 12 - i * 4, 1, .6, 0, top + 2.9 + i, zF - .3, 4); box(SM.trim, 3.2, 1.2, .3, 0, top + 3.4, zF - .15); break; }
   case 'hood': { parapet(2.4); flatExtras(); const hg = hipGeo(W * .5, 3, 1.8, 1.5); add(g, SM.roof, hg, 0, top + 2.7, zF - 1.2); break; }
   case 'chet': { parapet(2.6); flatExtras(); box(SM.trim, 8, 2.2, .6, 0, top + 3.6, zF - .3); add(g, this.M.gold, new THREE.SphereGeometry(.7, 14, 8), 0, top + 5.2, zF - .3); break; }
   case 'slab': { parapet(1.2, SM.trim); flatExtras(); // cantilever frame around first floor + stone panel + fins
    box(this.M.frame, W + 3, 1, 4, 0, top + .5, zF + 1.2); if (floors > 1) { box(SM.stoneclad, W * .38, FH - .5, .6, W / 2 - W * .19, PL + FH + (FH - .5) / 2, zF + .35, 6); for (let x = -W / 2 + 1; x < W * .1; x += 1.6) box(this.M.frame, .25, FH, .9, x, PL + FH + FH / 2, zF + 1.5); } break; }
   case 'thin': { box(M.slab, W + 4, .6, bd + 2, 0, top + .3, zc + 1); flatExtras(); if (floors > 1) { const jw = W * .34;
     if (sty.look) { // design pass 19 Dec: fluted stair-tower band, deep chhajjas, parapet planters, dusk uplights (Brave + own research)
      const fx = W / 2 - jw / 2 - .2, fh = FH * 2 - 1, fz = zF + .5;
      if (sty.id === 'tropical') { box(SM.wall, jw, fh, .6, fx, PL + FH, fz, 4); for (let yy = PL + 1.5; yy < PL + fh; yy += 1.25) for (let xx = fx - jw / 2 + .7; xx < fx + jw / 2 - .4; xx += 1.2) add(g, (Math.round(xx * 3 + yy) % 2) ? M.leaf : M.leaf2, new THREE.IcosahedronGeometry(.62 + ((xx * 7 + yy * 3) % 3) * .08, 0), xx, yy, fz + .45); }
      else { box(sty.id === 'luxe' ? M.frame : SM.stoneclad, jw, fh, .5, fx, PL + FH, fz - .05, 4); const fm = sty.id === 'luxe' ? SM.acc : SM.acc; for (let xx = fx - jw / 2 + .35; xx < fx + jw / 2 - .2; xx += .7) box(fm, .32, fh - .4, .55, xx, PL + FH, fz + .3); }
      for (let xx = fx - jw / 2 + .8; xx < fx + jw / 2; xx += 2.4) B(g, M.lamp, .5, .25, .5, xx, PL + .2, fz + .9); // uplights at the base
      const cw = W - jw - .6, cx2 = -W / 2 + cw / 2 + .2; // chhajjas over front openings (G and F) and the back wall
      box(M.slab, cw, .35, 2.6, cx2, PL + FH - .7, zF + 1.3); box(M.slab, cw, .35, 2.6, cx2, PL + FH * 2 - .7, zF + 1.3);
      box(M.slab, W - 1, .35, 2.4, 0, PL + FH - .7, zB - 1.2); box(M.slab, W - 1, .35, 2.4, 0, PL + FH * 2 - .7, zB - 1.2);
      box(M.planter, cw - 1, 1.1, 1.3, cx2, PL + FH + .55, zF + 1.95); for (let xx = cx2 - cw / 2 + 1.4; xx < cx2 + cw / 2 - 1; xx += 1.5) add(g, (Math.round(xx) % 2) ? M.leaf : M.leaf2, new THREE.IcosahedronGeometry(.7, 0), xx, PL + FH + 1.55, zF + 1.95);
      for (let i = 0; i < 6; i++) add(g, M.leaf2, new THREE.IcosahedronGeometry(.9, 1), -W / 2 + 2 + i * 1.6, top + 1.4, zF - 1);
     } else { box(SM.brick, jw, FH * 2 - 1, .7, W / 2 - jw / 2 - .2, PL + FH, zF + .5, 4); for (let i = 0; i < 6; i++) add(g, this.M.leaf2, new THREE.IcosahedronGeometry(.9, 1), -W / 2 + 2 + i * 1.6, top + 1.4, zF - 1); } } break; }
   case 'hip': { const h = Math.min(W * .33, 9); add(g, SM.roof, hipGeo(W + 4, bd + 4, h, Math.min(W * .45, bd * .3)), 0, top + .1, zc); box(SM.trim, W + 4.2, .5, .5, 0, top + .1, zF + 2); break; }
   case 'gable': { const h = Math.min(W * .3, 9.5); add(g, SM.roof, hipGeo(W + 3, bd + 3, h, 0), 0, top + .1, zc);
    const tri = new THREE.Shape([new THREE.Vector2(-W / 2, 0), new THREE.Vector2(W / 2, 0), new THREE.Vector2(0, h - .6)]); const tg = new THREE.ShapeGeometry(tri); add(g, SM.wall, tg, 0, top + .1, zF + .05); add(g, SM.wall, new THREE.ShapeGeometry(tri).rotateY(Math.PI), 0, top + .1, zB - .05);
    add(g, this.M.glass, new THREE.CircleGeometry(1, 20), 0, top + h * .4, zF + .1); break; }
   case 'steep': { const h = Math.min(W * .42, 12.5); add(g, SM.roof, hipGeo(W + 5, bd + 4, h, 0), 0, top + .1, zc);
    const tri = new THREE.Shape([new THREE.Vector2(-W / 2, 0), new THREE.Vector2(W / 2, 0), new THREE.Vector2(0, h - .8)]); add(g, SM.acc, new THREE.ShapeGeometry(tri), 0, top + .1, zF + .05); add(g, SM.acc, new THREE.ShapeGeometry(tri).rotateY(Math.PI), 0, top + .1, zB - .05);
    for (let z = PL + 1.5; z < top; z += 2.4) box(SM.acc, W + .3, .45, .3, 0, z, zF + .45); break; }
  }
  // regional ground-floor features
  const ent = R.G.find(o => o.t === 'porch');
  if (['kerala', 'chet', 'goa'].includes(sty.id) && ent) { // sloped tiled portico with pillars
   const x0 = X(ent.x), x1 = X(ent.x + ent.w), w = x1 - x0, cx = (x0 + x1) / 2, pz = zF + 2.6;
   const p = boxGeo(w + 1.5, .35, 6); p.rotateX(.32); add(g, SM.roof, p, cx, PL + 10.2, zF + .6);
   for (const x of [x0 + .6, x1 - .6, cx]) add('G', sty.id === 'goa' ? this.M.white : SM.trim, new THREE.CylinderGeometry(.35, .42, 8.6, 12), x, PL + 4.3, pz);
   box(sty.id === 'chet' ? mat('granite', { color: '#a89d8f', map: TX.stone }) : this.M.plinth, w, 1.2, 3.4, cx, PL + .1, zF + 1.4, 3);
  }
  if (sty.id === 'raj' && floors > 1) { // jharokha
   const cx = 0, L = PL + FH, z = zF + 1.4; box(SM.trim, 7, .7, 3.2, cx, L + 1.2, z); box(SM.acc, 6, 5.6, 2.6, cx, L + 4.3, z); box(this.M.glass, 5.2, 4.2, 2.7, cx, L + 4.3, z);
   for (let x = -2.4; x <= 2.4; x += .8) box(SM.trim, .2, 4.2, 2.8, cx + x, L + 4.3, z);
   add(g, SM.trim, new THREE.SphereGeometry(3.4, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, .5, .5), cx, L + 7.1, z);
   for (const s of [-1, 1]) add(g, SM.trim, new THREE.ConeGeometry(.6, 1.4, 4), cx + s * 2.6, L + .5, z, Math.PI / 4);
  }
  if (sty.id === 'guj' && floors > 1) for (let x = -W / 2 + 1.5; x < W / 2; x += 3) { const br = new THREE.CylinderGeometry(.05, .5, 1.4, 4); add(g, SM.acc, br, x, PL + FH - .6, zF + 1.2); }
  if (sty.id === 'bengal') box(this.M.plinth, W * .45, 1.2, 1.6, 0, PL + .1, zF + .8, 3);
  if (sty.id === 'awadhi' && ent) { const cx = X(ent.x + ent.w / 2), w = Math.min(ent.w - 1, 9); const a = new THREE.TorusGeometry(w / 2, .5, 8, 24, Math.PI); add('G', SM.trim, a, cx, PL + 6.6, zF + .3); for (const s of [-1, 1]) box(SM.trim, 1, 6.6, 1, cx + s * w / 2, PL + 3.3, zF + .3); }
 }

 /* ---------- view modes ---------- */
 applyView(instant) {
  const v = this.view, { W, D, floors } = this.dims, H = this.H, g = this.groups || {};
  const showF = !(v !== 'ext' && v !== 'walk' && this.floorSel === 'G') && floors > 1;
  const roofOn = v === 'ext' || v === 'walk';
  if (g.ceilG) g.ceilG.visible = v === 'walk'; if (g.ceilF) g.ceilF.visible = v === 'walk';
  if (v !== 'walk' && this.walkExit) this.walkExit();
  if (g.roof) g.roof.visible = roofOn;
  if (g.F) g.F.visible = showF; if (g.furnF) g.furnF.visible = showF && this.furn;
  if (g.furnG) g.furnG.visible = this.furn;
  const pf = this._fg || {}; if (pf.F) pf.F.visible = showF;
  this.ctl.autoRotate = this.spin && v === 'ext';
  this.ctl.enabled = v !== 'walk';
  this.cam.fov = v === 'walk' ? (this.cam.aspect < 1 ? 84 : 72) : 38; this.cam.near = v === 'walk' ? .2 : 1; this.cam.updateProjectionMatrix();
  this.renderer.shadowMap.needsUpdate = true; this.dirty = true;
  if (v === 'walk') { this.tween = null; this.walkEnter(); return; }
  this.cam.rotation.order = 'XYZ';
  const r = Math.max(W, D) * Math.max(1, 1.0 / this.cam.aspect);
  let pos, tgt;
  if (v === 'ext') { pos = new THREE.Vector3(-r * .7, H * 1.15 + r * .12, D / 2 + r * 1.9); tgt = new THREE.Vector3(0, H * (this.cam.aspect < 1 ? .7 : .38), -2); }
  else if (v === 'inside') { const lv = PL + (this.floorSel === 'F' && floors > 1 ? FH : 0); pos = new THREE.Vector3(-r * .4, lv + r * 1.6, D / 2 + r * 1.15); tgt = new THREE.Vector3(0, lv, -2); }
  else if (v === 'top') { const lv = PL + (this.floorSel === 'F' && floors > 1 ? FH : 0); pos = new THREE.Vector3(0, lv + r * 2.05, .01 + 2); tgt = new THREE.Vector3(0, lv, 0); }
  if (pos) { if (instant) { this.cam.position.copy(pos); this.ctl.target.copy(tgt); this.ctl.update(); } else this.fly(pos, tgt, 1000); }
 }
 setView(v) { this.view = v; this.applyView(false); if (this.sunState) this.setSun(this.sunState); }
 setFloor(f) { this.floorSel = f; this.applyView(false); }
 setFurn(on) { this.furn = on; this.applyView(false); }
 setSpin(on) { this.spin = on; this.ctl.autoRotate = on && this.view === 'ext'; this.dirty = true; }
 tour(R) { // eye-level stops through the ground floor
  const { W, D } = this.dims, X = x => x - W / 2, Z = y => D / 2 - P.FM - y, L = PL + 5.3;
  const order = ['park', 'porch', 'living', 'dining', 'kitchen', 'mbed', 'pooja'];
  const stops = [{ name: 'At the gate', pos: new THREE.Vector3(X(W * .5) + 3, L, D / 2 + 16), tgt: new THREE.Vector3(0, L + 3, 0) }];
  for (const t of order) { const o = R.G.find(r => r.t === t); if (!o || o.t === 'park') continue;
   const i = Math.min(1.6, o.w * .2), j = Math.min(1.6, o.d * .2);
   stops.push({ name: P.label(o, this.sty || {}, 2), pos: new THREE.Vector3(X(o.x + i), L, Z(o.y + j)), tgt: new THREE.Vector3(X(o.x + o.w - i), L - .9, Z(o.y + o.d - j)) }); }
  return stops;
 }
 goStop(s) { this.view = 'walk'; this.applyView(false); this.fly(s.pos, s.tgt, 1400); }
 focusRoom(o) { // fly to a room from above (inside view)
  const { W, D, floors } = this.dims, X = x => x - W / 2, Z = y => D / 2 - P.FM - y;
  this.view = 'inside'; this.floorSel = o.f; this.applyView(true);
  const lv = PL + (o.f === 'F' && floors > 1 ? FH : 0), c = new THREE.Vector3(X(o.x + o.w / 2), lv, Z(o.y + o.d / 2)), r = Math.max(o.w, o.d);
  this.fly(new THREE.Vector3(c.x - r * .3, lv + r * 1.6 + 8, c.z + r * 1.4 + 6), c, 1000);
  this.highlight(o);
 }
 highlight(o) { for (const m of this.pick) { const on = o && m.userData.room.id === o.id; m.material.emissive.set(on ? '#c98a12' : '#000000'); m.material.emissiveIntensity = on ? .35 : 0; } this.dirty = true; }

 /* ---------- light ---------- */
 setSun(s) {
  this.sunState = s; const p = sun(s.date, s.hours), F = this.face || 0;
  const alt = p.alt * Math.PI / 180, d = (p.az - F) * Math.PI / 180, R = 300;
  const dir = new THREE.Vector3(-Math.sin(d) * Math.cos(alt), Math.sin(alt), Math.cos(d) * Math.cos(alt));
  const day = Math.max(0, Math.min(1, (p.alt + 4) / 14)), low = Math.max(0, Math.min(1, 1 - p.alt / 30));
  this.sunL.position.copy(dir.clone().multiplyScalar(R)); this.sunL.target.position.set(0, 0, 0);
  this.sunL.intensity = 1.9 * day * (1 - low * .25);
  this.sunL.color.setHSL(.09 - .04 * low * day, .55 + .35 * low, .62 + .25 * (1 - low));
  this.hemi.intensity = (.22 + .36 * day) * (this.view === 'walk' ? .55 : 1); this.hemi.color.set(day > .1 ? '#dbe9ff' : '#6f86b8');
  const top = new THREE.Color('#0b1530').lerp(new THREE.Color('#4f86cf'), day), hor = new THREE.Color('#1d2742').lerp(new THREE.Color(low > .6 ? '#f2b27a' : '#e9dcc4'), day);
  this.skyU.top.value.copy(top); this.skyU.hor.value.copy(hor); this.scene.fog.color.copy(hor);
  const nightK = this.nightK = 1 - day;
  this.M.glass.emissive.set('#ffb85c'); this.M.glass.emissiveIntensity = nightK * 1.1;
  this.M.lamp.emissive.set('#ffd28a'); this.M.lamp.emissiveIntensity = nightK * 2;
  this.M.ghostWin.emissive.set('#ffc477'); this.M.ghostWin.emissiveIntensity = nightK * .8;
  if (this.porchLight) this.porchLight.intensity = nightK * 1.6;
  this.renderer.toneMappingExposure = (this.view === 'walk' ? .92 : 1.05) + nightK * .25;
  this.weatherMods(); this.dirty = true;
  return p;
 }
 /* Lucknow weather: clear, summer heat, monsoon rain, winter fog (visual guide only, not a climate simulation) */
 setWeather(w) { this.weather = w || 'clear';
  if (this.weather === 'rain' && !this.rainP) { const N = this.mobile ? 1400 : 2600, pos = new Float32Array(N * 6), sp = new Float32Array(N); this._rainN = N;
   for (let i = 0; i < N; i++) { this.rainSpawn(pos, i, true); sp[i] = 55 + Math.random() * 25; }
   const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); this._rainSp = sp;
   this.rainP = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: '#c9d6e2', transparent: true, opacity: .55 })); this.rainP.frustumCulled = false; this.scene.add(this.rainP); }
  if (this.rainP) this.rainP.visible = this.weather === 'rain';
  if (this.sunState) this.setSun(this.sunState); this.dirty = true; }
 rainSpawn(a, i, any) { const { W, D } = this.dims || { W: 30, D: 40 }, bd = D - P.FM, z0 = D / 2 - P.FM; let x, z;
  do { x = (Math.random() - .5) * 150; z = (Math.random() - .5) * 150 + 10; } while (x > -W / 2 - .5 && x < W / 2 + .5 && z < z0 + .5 && z > z0 - bd - .5);
  const y = any ? Math.random() * 60 : 55 + Math.random() * 8, k = i * 6; a[k] = x; a[k + 1] = y; a[k + 2] = z; a[k + 3] = x + .15; a[k + 4] = y - 1.6; a[k + 5] = z + .1; }
 rainTick(dt) { if (!this.rainP || !this.rainP.visible) return; const a = this.rainP.geometry.attributes.position, A = a.array, sp = this._rainSp;
  for (let i = 0; i < this._rainN; i++) { const k = i * 6, dy = sp[i] * dt; A[k + 1] -= dy; A[k + 4] -= dy; A[k] += dy * .04; A[k + 3] += dy * .04; if (A[k + 4] < 0) this.rainSpawn(A, i, false); }
  a.needsUpdate = true; this.dirty = true; }
 weatherMods() { const w = this.weather || 'clear', f = this.scene.fog, M = this.M, sk = this.skyU;
  f.near = 220; f.far = 820; M.road.roughness = .95; M.road.metalness = 0;
  if (w === 'rain') { this.sunL.intensity *= .12; this.hemi.intensity *= .85; this.hemi.color.set('#b4bcc6'); sk.top.value.lerp(new THREE.Color('#59626c'), .95); sk.hor.value.lerp(new THREE.Color('#9aa2aa'), .95); f.color.copy(sk.hor.value); f.near = 50; f.far = 330; M.road.roughness = .28; M.road.metalness = .25; this.renderer.toneMappingExposure *= .92; }
  else if (w === 'fog') { this.sunL.intensity *= .22; this.hemi.intensity *= 1.1; this.hemi.color.set('#e4e7ea'); sk.top.value.lerp(new THREE.Color('#c9ced2'), .9); sk.hor.value.lerp(new THREE.Color('#dfe2e4'), .9); f.color.copy(sk.hor.value); f.near = 12; f.far = 150; }
  else if (w === 'heat') { this.sunL.intensity *= 1.22; this.sunL.color.set('#fff3d6'); sk.top.value.lerp(new THREE.Color('#a9c6e6'), .6); sk.hor.value.lerp(new THREE.Color('#f7e6bd'), .7); f.color.copy(sk.hor.value); f.near = 90; f.far = 480; this.renderer.toneMappingExposure *= 1.06; }
  this.renderer.shadowMap.needsUpdate = true; }
 snapshot(scale) {
  const c = this.canvas, w = c.clientWidth, h = c.clientHeight, pr = this.renderer.getPixelRatio();
  this.renderer.setPixelRatio(scale); this.renderer.setSize(w, h, false); this.renderer.shadowMap.needsUpdate = true;
  this.postSize(); this.draw(); const url = c.toDataURL('image/jpeg', .92);
  this.renderer.setPixelRatio(pr); this.renderer.setSize(w, h, false); this.postSize(); this.dirty = true; return url;
 }
 roomAt(clientX, clientY) {
  const r = this.canvas.getBoundingClientRect(), v = new THREE.Vector2((clientX - r.left) / r.width * 2 - 1, -(clientY - r.top) / r.height * 2 + 1);
  const rc = new THREE.Raycaster(); rc.setFromCamera(v, this.cam);
  const vis = this.pick.filter(m => m.parent && m.parent.visible);
  const hit = rc.intersectObjects(vis, false)[0]; return hit ? hit.object.userData.room : null;
 }
 project(o) { // screen position of a room's centre
  const { W, D, floors } = this.dims, lv = PL + (o.f === 'F' && floors > 1 ? FH : 0) + .5;
  const v = new THREE.Vector3(o.x + o.w / 2 - W / 2, lv, D / 2 - P.FM - o.y - o.d / 2).project(this.cam);
  return { x: (v.x + 1) / 2, y: (1 - v.y) / 2, front: v.z < 1 };
 }
}
window.HouseView = HouseView; window.P2Hsun = sun;
})();
