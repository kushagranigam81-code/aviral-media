/* Plot-to-Home Simulator: page logic (controls, 2D plans, Vastu, voice, contact). */
{
const P = window.P2H, $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const CALL = '63927 71476', WA = '70806 66665', WA_INTL = '917080666665';
const SEASONS = { summer: ['2026-06-21', 'Summer'], monsoon: ['2026-08-15', 'Monsoon'], winter: ['2026-12-21', 'Winter'] };

let st = { tier: 'pre', lpct: 80, lrate: 8.5, lten: 20, w: 30, d: 40, face: 90, floors: 2, style: 'wood', vastu: false, mir: false, season: 'winter', hours: 15.5, view: 'photo', shot: 'out', floor: 'F', furn: true, spin: false };
let tourT = null, panRAF = 0, walkStarted = false;
try { const op = JSON.parse(localStorage.getItem('p2hOwn') || 'null'); if (op && op.rects && op.rects.G && op.rects.F) P.T.own = op; } catch (e) {}
try { const sv = JSON.parse(localStorage.getItem('p2h3') || 'null'); if (sv && sv.w) st = { ...st, ...sv, view: 'photo' }; } catch (e) {}
// Deep links (?size=30x40&look=wood&bhk=3) and where the visitor came from (utm_source, utm_campaign, ref).
let REF = '';
try { const q = new URLSearchParams(location.search), sz = (q.get('size') || '').match(/^(\d{2,3})x(\d{2,3})$/i);
 if (sz) { st.w = Math.min(Math.max(+sz[1], 15), 80); st.d = Math.min(Math.max(+sz[2], 25), 125); st.view = 'photo'; st.shot = 'out'; }
 const lk = (q.get('look') || '').toLowerCase(); if (lk) st.style = { luxe: 'luxe', dark: 'luxe', tropical: 'tropical', green: 'tropical', wood: 'wood', white: 'wood' }[lk] || st.style;
 const bh = +q.get('bhk'); if (bh >= 1 && bh <= 8) st.bhk = bh; else if (sz) delete st.bhk;
 const r = ['utm_source', 'utm_campaign', 'ref'].map(k => (q.get(k) || '').replace(/[^\w.-]/g, '').slice(0, 40)).filter(Boolean).join(' / ');
 if (r) localStorage.setItem('p2hRef', r); REF = localStorage.getItem('p2hRef') || ''; } catch (e) {}
const ev = (n, p) => { try { if (window.gtag) gtag('event', n, Object.assign({ plot: st.w + 'x' + st.d, look: st.style }, p || {})); } catch (e) {} };
document.addEventListener('click', e => { const l = e.target.closest && e.target.closest('a[href]'); if (!l) return; if (/^tel:/.test(l.href)) ev('call_click'); else if (/wa\.me/.test(l.href)) ev('whatsapp_click', { place: l.id || '' }); }, true);
const LOOKS = P.S.filter(s => s.look); if (!LOOKS.some(s => s.id === st.style)) st.style = 'wood';
// ₹ per sq ft of covered area, Lucknow turnkey (material + labour), Dec 2026 web averages (gharkabudget, plotrai, infralens, easycivil, balajibuilds)
const TIER = { std: { n: 'Standard', r: [1800, 2300], d: 'Branded cement and steel, vitrified tiles, UPVC windows, standard bathroom fittings, emulsion paint.' },
 pre: { n: 'Premium', r: [2600, 3400], d: 'Large-format tiles or marble, false ceilings, designer bathroom fittings, teak main door, stone cladding. Closest to the photos.' },
 lux: { n: 'Luxury', r: [3600, 4600], d: 'Italian marble, imported fittings, smart-home wiring, large glass walls, designer lighting.' } };
const RATE = { get build() { return (TIER[st.tier] || TIER.pre).r; }, living: [1200, 1800], kitchen: [2200, 3200], bed: [1300, 1900] }; // interiors: ₹ per sq ft of that room
const STAGES = [['Site, foundation and plinth', 14, 'Digging, footings, plinth beam, anti-termite'], ['RCC frame and roof slabs', 24, 'Columns, beams, slabs, staircase'], ['Walls and plaster', 14, 'Brick or AAC walls, inside and outside plaster'], ['Plumbing and electrical', 14, 'Concealed pipes and wiring, tanks, switches, sanitaryware'], ['Floors, doors and windows', 20, 'Tiles or marble, main door, windows, grills'], ['Paint and finishing', 9, 'Putty, paint, false ceiling, railings'], ['Waterproofing and buffer', 5, 'Roof and bathroom waterproofing, small extras']];
const inr = n => '₹' + Math.round(n).toLocaleString('en-IN');
const emiOf = (P0, ratePct, yrs) => { const r = ratePct / 1200, n = yrs * 12; return r ? P0 * r * Math.pow(1 + r, n) / (Math.pow(1 + r, n) - 1) : P0 / n; };
const lakh = n => n >= 1e7 ? (n / 1e7).toFixed(2) + ' Cr' : (n / 1e5).toFixed(n < 1e6 ? 1 : 0) + ' L';
const rng = (sq, r) => `₹${lakh(sq * r[0])} – ${lakh(sq * r[1])}`;
const SHOTS = { out: 'Outside', living: 'Living room', kitchen: 'Kitchen', bed: 'Master bedroom', dining: 'Dining', bath: 'Bathroom', pooja: 'Pooja room', study: 'Study' };
const AV = new Set(window.P2H_IMG || []);
/* phones get a light 900px WebP of each photo first (img/m-*.webp); Save HD and the photo box still use the full JPG */
const LITE = screen.width <= 700;
// build clip: a video where we have one (loads only on tap), else a blueprint build drawn in the browser from the photo itself (no file).
let bKey = '', bSrc = '', bVid = false, bRaf = 0, hiOn = false; setTimeout(() => { hiOn = true; }, 2600);
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
function bpStop() { cancelAnimationFrame(bRaf); bRaf = 0; const c = $('bcan'); if (c && !c.hidden) { c.hidden = true; c.classList.remove('on'); $('stage').classList.remove('bld'); } }
function buildStop() { bpStop(); const v = $('bvid'); if (!v || v.hidden) return; v.pause(); v.classList.remove('on'); v.hidden = true; const s = $('bplay').querySelector('span'); if (s.textContent === 'Skip') s.textContent = 'Watch it get built'; }
function buildSync(src) { const b = $('bplay'); if (!b) return; const k = src.replace('img/', '').replace('.jpg', '').replace(/-g1?$/, '-build'); const ok = st.view === 'photo' && st.shot === 'out' && /-g1?\.jpg$/.test(src); if (src !== bSrc || !ok) { buildStop(); b.querySelector('span').textContent = 'Watch it get built'; } bKey = k; bSrc = src; bVid = /-g1\.jpg$/.test(src) && AV.has(k); b.hidden = !ok; }
function bpPlay(done) { const im = $('photo'), sg = $('stage'), c = $('bcan'); if (!im.naturalWidth) return done();
 const dpr = Math.min(1.5, window.devicePixelRatio || 1), W = c.width = Math.round(sg.clientWidth * dpr), H = c.height = Math.round(sg.clientHeight * dpr), g = c.getContext('2d');
 const sc = Math.max(W / im.naturalWidth, H / im.naturalHeight), dw = im.naturalWidth * sc, dh = im.naturalHeight * sc, dx = (W - dw) / 2, dy = (H - dh) / 2, mk = (w, h) => { const x = document.createElement('canvas'); x.width = w; x.height = h; return x; };
 const pc = mk(W, H); pc.getContext('2d').drawImage(im, dx, dy, dw, dh);
 const ew = 520, eh = Math.max(2, Math.round(ew * H / W)), e = mk(ew, eh), eg = e.getContext('2d'); eg.drawImage(pc, 0, 0, ew, eh);
 let d; try { d = eg.getImageData(0, 0, ew, eh); } catch (x) { return done(); }
 const px = d.data, L = new Float32Array(ew * eh); for (let i = 0; i < ew * eh; i++) L[i] = px[i * 4] * .3 + px[i * 4 + 1] * .59 + px[i * 4 + 2] * .11;
 for (let y = 0; y < eh; y++) for (let x = 0; x < ew; x++) { const i = y * ew + x, o = i * 4; let m = 0; if (x > 0 && y > 0 && x < ew - 1 && y < eh - 1) { const gx = L[i - ew + 1] + 2 * L[i + 1] + L[i + ew + 1] - L[i - ew - 1] - 2 * L[i - 1] - L[i + ew - 1], gy = L[i + ew - 1] + 2 * L[i + ew] + L[i + ew + 1] - L[i - ew - 1] - 2 * L[i - ew] - L[i - ew + 1]; m = Math.sqrt(gx * gx + gy * gy); } px[o] = 150; px[o + 1] = 226; px[o + 2] = 255; px[o + 3] = Math.max(0, Math.min(255, (m - 58) * 3)); }
 eg.putImageData(d, 0, 0);
 const bg = mk(W, H), bgc = bg.getContext('2d'), gr = bgc.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#071c2b'); gr.addColorStop(1, '#0b2a3d'); bgc.fillStyle = gr; bgc.fillRect(0, 0, W, H); bgc.strokeStyle = '#7fd4ff'; bgc.lineWidth = 1; const step = Math.round(W / (W > H ? 24 : 12));
 for (let x = step, n = 1; x < W; x += step, n++) { bgc.globalAlpha = n % 4 ? .07 : .16; bgc.beginPath(); bgc.moveTo(x + .5, 0); bgc.lineTo(x + .5, H); bgc.stroke(); } for (let y = H - step, n = 1; y > 0; y -= step, n++) { bgc.globalAlpha = n % 4 ? .07 : .16; bgc.beginPath(); bgc.moveTo(0, y + .5); bgc.lineTo(W, y + .5); bgc.stroke(); }
 const ez = t => t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t), T = 6400, t0 = performance.now(), steps = ['01 · Marking the plot', '02 · Drawing the structure', '03 · Building floor by floor', '04 · Finishing'], fs = Math.round(11.5 * dpr);
 const line = (y, col, a) => { const q = g.createLinearGradient(0, y - 26 * dpr, 0, y + 3 * dpr); q.addColorStop(0, col + '00'); q.addColorStop(.85, col + '44'); q.addColorStop(1, col); g.globalAlpha = a; g.fillStyle = q; g.fillRect(0, y - 26 * dpr, W, 29 * dpr); g.globalAlpha = 1; };
 c.hidden = false; sg.classList.add('bld'); requestAnimationFrame(() => c.classList.add('on'));
 const frame = now => { const p = (now - t0) / T; if (p >= 1) { c.classList.remove('on'); bRaf = 0; setTimeout(() => { if (!bRaf) { c.hidden = true; sg.classList.remove('bld'); } }, 560); return done(); }
  const l = ez((p - .06) / .4), r = ez((p - .5) / .42), yl = H * (1 - l), yr = H * (1 - r);
  g.clearRect(0, 0, W, H); g.drawImage(bg, 0, 0);
  if (l > 0) { g.save(); g.beginPath(); g.rect(0, yl, W, H - yl); g.clip(); g.drawImage(e, 0, 0, W, H); g.globalCompositeOperation = 'lighter'; g.globalAlpha = .55; g.drawImage(e, 0, 0, W, H); g.restore(); if (l < 1) line(yl, '#9fe6ff', .9); }
  if (r > 0) { g.drawImage(pc, 0, yr, W, H - yr, 0, yr, W, H - yr); if (r < 1) line(yr, '#f0cf7a', 1); }
  const si = p < .08 ? 0 : p < .5 ? 1 : p < .9 ? 2 : 3, pct = Math.round(Math.min(1, p / .92) * 100); g.font = `600 ${fs}px ui-monospace,SFMono-Regular,Menlo,Consolas,monospace`; g.textAlign = 'left'; g.fillStyle = '#031019b3'; const tx = `${steps[si]}   ${pct}%`, tw = g.measureText(tx).width; g.fillRect(12 * dpr, H - 40 * dpr, tw + 16 * dpr, 24 * dpr); g.fillStyle = '#bfefff'; g.fillText(tx, 20 * dpr, H - 24 * dpr);
  bRaf = requestAnimationFrame(frame); }; bRaf = requestAnimationFrame(frame); }
$('bplay').addEventListener('click', () => { const v = $('bvid'), s = $('bplay').querySelector('span'); if (!v.hidden || bRaf) { buildStop(); s.textContent = 'Watch again'; return; }
 if (window.gtag) gtag('event', 'build_video', { design: bKey, kind: bVid ? 'video' : 'blueprint' });
 if (!bVid) { s.textContent = 'Skip'; bpPlay(() => { s.textContent = 'Watch again'; }); return; }
 const u = `img/${bKey}${LITE ? '-m' : ''}.mp4`; if (v.dataset.u !== u) { v.dataset.u = u; v.src = u; } v.hidden = false; v.currentTime = 0; s.textContent = 'Loading…';
 v.onplaying = () => { v.classList.add('on'); s.textContent = 'Skip'; }; v.onended = () => { v.classList.remove('on'); s.textContent = 'Watch again'; setTimeout(() => { if (v.ended) v.hidden = true; }, 520); }; v.onerror = () => { buildStop(); $('bplay').hidden = true; };
 const p = v.play(); if (p) p.catch(() => {}); });
// your own floor plan in 3D (own.js loads only when asked)
let ownP = null; const ownLoad = () => ownP || (ownP = new Promise((res, rej) => { const s = document.createElement('script'); s.src = 'own.js'; s.onload = res; s.onerror = () => { ownP = null; rej(new Error('Could not load. Check your internet and try again.')); }; document.head.appendChild(s); }));
function ownSync(on) { const b = $('ownbtn'); if (!b || b.dataset.on === String(on)) return; b.dataset.on = on; b.querySelector('b').textContent = on ? 'Your map is loaded' : 'Upload your house map (naksha)'; b.querySelector('span').textContent = on ? 'Tap to remove it or upload another.' : 'Photo or hand sketch. Walk inside it in 3D.'; }
let ownT = []; function ownBusy(url) { const o = $('ownst'), h = $('ownstb'); ownT.forEach(clearTimeout); ownT = []; if (!url) { o.hidden = true; o.style.backgroundImage = ''; return; } h.textContent = 'Reading your map…'; ownT = [[5000, 'Finding the rooms…'], [10000, 'Building your home in 3D…']].map(([t, x]) => setTimeout(() => { h.textContent = x; }, t)); o.style.backgroundImage = `url(${url})`; o.hidden = false; }
window.P2A = { get st() { return st; }, render: r => render(r), save: () => save() };
$('ownbtn').addEventListener('click', () => { if ($('ownbtn').dataset.on === 'true' && !confirmOwn()) return; $('ownfile').click(); });
function confirmOwn() { const b = $('ownbtn'); if (b.dataset.ask) { delete b.dataset.ask; return true; } delete P.T.own; try { localStorage.removeItem('p2hOwn'); } catch (e) {} render(true); toast('Your plan is removed. Tap again to upload another.'); b.dataset.ask = 1; setTimeout(() => { delete b.dataset.ask; }, 8000); return false; }
$('ownfile').addEventListener('change', async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; const u = URL.createObjectURL(f); ownBusy(u); $('stage').scrollIntoView({ behavior: 'smooth', block: 'nearest' }); if (window.gtag) gtag('event', 'own_plan_upload');
 try { await ownLoad(); const t = await window.P2Own.read(f); if (window.gtag) gtag('event', 'own_plan_ok'); toast(t.added ? 'Your plan is ready. We added a parking space in front.' : 'Your plan is ready. Use Walk to go room to room.'); const b = document.querySelector('#views [data-v="ext"]'); if (b && st.view === 'photo') b.click(); $('stage').scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }
 catch (x) { toast(x.message || 'The plan could not be read.'); } ownBusy(''); URL.revokeObjectURL(u); });
// numbers roll to their new value when a choice changes them (not on first load)
const rollPrev = {}, numRe = /\d[\d,]*(?:\.\d+)?/g;
function roll(b, key) { const txt = b.textContent, prev = rollPrev[key]; rollPrev[key] = txt; if (!hiOn || !prev || prev === txt || calm()) return; const A = prev.match(numRe), B = txt.match(numRe); if (!A || !B || A.length !== B.length || prev.split(numRe).join('#') !== txt.split(numRe).join('#')) return;
 const parts = txt.split(numRe), n = s => +s.replace(/,/g, ''), from = A.map(n), to = B.map(n), fmt = (v, i) => { const dc = (B[i].split('.')[1] || '').length; return dc ? v.toFixed(dc) : B[i].includes(',') ? Math.round(v).toLocaleString('en-IN') : String(Math.round(v)); }, t0 = performance.now();
 const f = now => { if (!b.isConnected || rollPrev[key] !== txt) return; const p = Math.min(1, (now - t0) / 480), e = 1 - Math.pow(1 - p, 3); b.textContent = p < 1 ? parts.map((s, i) => i < to.length ? s + fmt(from[i] + (to[i] - from[i]) * e, i) : s).join('') : txt; if (p < 1) requestAnimationFrame(f); }; requestAnimationFrame(f); }
const rollIn = id => { const el = $(id); if (el) el.querySelectorAll('b').forEach((b, i) => roll(b, id + i)); };

const imgName = (id, key, shot, fl) => `${id}-${P.T[key].w}x${P.T[key].d}-${!shot || shot === 'out' ? ((fl || st.floors) > 1 ? 'g1' : 'g') : shot}`;
const has = (id, key, shot, fl) => !AV.size || AV.has(imgName(id, key, shot, fl));
const img = (id, key, t, shot, fl) => { let n = imgName(id, key, shot, fl); if (AV.size && !AV.has(n) && (!shot || shot === 'out')) n = imgName(id, key, 'out', 2); return `img/${t ? 't-' : ''}${n}.jpg`; };
let R, sty, view, stops = [], stopIx = 0, lines = [];

/* ---------- 2D plan (HD SVG with furniture) ---------- */
function furnSvg(o, x, y, w, h, s) {
 const r = (a, b, c, d, f, ex = '') => `<rect x="${x + a * s}" y="${y + b * s}" width="${c * s}" height="${d * s}" fill="${f}" stroke="#6b675f" stroke-width=".8" ${ex}/>`;
 const W = o.w, D = o.d; // plan: y grows to the front (road at bottom)
 switch (o.t) {
  case 'mbed': case 'bed': { const bw = Math.min(6, W - 3), bl = Math.min(6.6, D - 3); if (bw < 3) return ''; const bx = (W - bw) / 2; return r(bx, .3, bw, bl, '#fff') + r(bx + .3, .5, bw / 2 - .5, 1, '#e8eef4', 'rx="2"') + r(bx + bw / 2 + .2, .5, bw / 2 - .5, 1, '#e8eef4', 'rx="2"') + r(bx, bl * .45, bw, bl * .55 + .3, '#c9d6e3'); }
  case 'living': case 'lounge': { const sw = Math.min(7.5, W - 3); if (sw < 3) return ''; const sx = (W - sw) / 2; return r(sx, .3, sw, 2.6, '#e7c9a8', 'rx="3"') + r(sx + sw * .25, 4, sw * .5, 2, '#d9b48b', 'rx="2"') + (D > 8 ? r((W - Math.min(6, sw)) / 2, D - 1.3, Math.min(6, sw), 1, '#8a6a4a') : ''); }
  case 'dining': return r(W / 2 - 2.3, D / 2 - 1.4, 4.6, 2.8, '#c9a477', 'rx="2"') + [-1.4, 0, 1.4].map(dx => r(W / 2 + dx - .6, D / 2 - 2.7, 1.2, 1, '#e9dcc7') + r(W / 2 + dx - .6, D / 2 + 1.7, 1.2, 1, '#e9dcc7')).join('');
  case 'kitchen': return r(.2, .2, W - .4, 2, '#d1c7b6') + r(.2, 2.2, 2, D - 3, '#d1c7b6') + `<circle cx="${x + (W * .6) * s}" cy="${y + 1.2 * s}" r="${.5 * s}" fill="none" stroke="#6b675f"/>`;
  case 'toilet': return `<ellipse cx="${x + 1.2 * s}" cy="${y + 1.3 * s}" rx="${.6 * s}" ry="${.9 * s}" fill="#fff" stroke="#6b675f"/>` + r(W - 2.2, .2, 1.8, 1.3, '#fff', 'rx="2"');
  case 'park': return W >= 9 ? r(W / 2 - 2.9, 1, 5.8, Math.min(13.6, D - 2), '#d0d0cc', 'rx="8"') + r(W / 2 - 2.5, 4, 5, 4.5, '#b9c4ca', 'rx="3"') : '';
  case 'pooja': return r(W / 2 - 1, .3, 2, 1.2, '#e6b84d');
  case 'study': return r(.4, .3, Math.min(4.5, W - 1.4), 2, '#c9a477') + `<circle cx="${x + 2 * s}" cy="${y + 3.2 * s}" r="${.7 * s}" fill="#e9dcc7" stroke="#6b675f"/>`;
 }
 return '';
}
function plan(f) {
 const list = R[f], W = st.w, D = st.d, FM = P.FM, s = Math.min(16, 420 / W), pad = 30, vw = W * s + pad * 2 + 60, vh = D * s + pad * 2 + 30;
 const X = x => pad + x * s, Y = y => pad + (D - y) * s; // y measured from the road
 const cc = P.courtCell(R.G);
 let g = `<rect x="${X(0)}" y="${Y(D)}" width="${W * s}" height="${D * s}" fill="#eef1e6" stroke="#9aa69c" stroke-dasharray="5 4"/>`;
 g += `<rect x="${X(0)}" y="${Y(FM)}" width="${W * s}" height="${FM * s}" fill="#d9e6cc"/><text x="${X(W / 2)}" y="${Y(FM / 2) + 4}" font-size="11" text-anchor="middle" fill="#3d5a3a">Front open margin about 1 m</text>`;
 for (const o of list) {
  const x = X(o.x), y = Y(FM + o.y + o.d), w = o.w * s, h = o.d * s, open = P.OPEN[o.t];
  g += `<g class="rm" data-id="${o.id}" tabindex="0" role="button" aria-label="${esc(P.label(o, sty, st.floors))}"><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${P.FILL[o.t]}" stroke="#25302b" stroke-width="${open ? 1.2 : 3.2}" ${open ? 'stroke-dasharray="5 3"' : ''}/>`;
  if (o.t === 'stairs') for (let i = 1; i < 10; i++) g += `<line x1="${x + 3}" x2="${x + w - 3}" y1="${y + h * i / 10}" y2="${y + h * i / 10}" stroke="#8d877c"/>`;
  g += furnSvg(o, x, y, w, h, s);
  const isC = cc && f === 'G' && o.id === cc.id;
  if (isC) { const c = Math.min(o.w, o.d) * .4 * s; g += `<rect x="${x + w - c - 6}" y="${y + 6}" width="${c}" height="${c}" fill="#bfe1f2" stroke="#2f6f8f" stroke-dasharray="3 2"/>`; }
  const nm = isC ? sty.court : P.label(o, sty, st.floors), fs = Math.max(9, Math.min(14, w / 8.5, h / 3.4)), show = w > 48 && h > 34;
  const nm2 = nm.length * fs * .56 > w - 4 ? nm.replace('Master bedroom', 'Master bed').replace('Bedroom', 'Bed').replace('Family lounge', 'Lounge').replace('Open terrace', 'Terrace').replace(/ \(.*\)/, '') : nm;
  const cy = y + h / 2 + (o.t === 'park' ? h * .3 : 0);
  g += `<text x="${x + w / 2}" y="${cy - (show ? 2 : -4)}" font-size="${fs}" font-weight="700" text-anchor="middle" fill="#17201c" paint-order="stroke" stroke="#ffffffcc" stroke-width="3">${esc(nm2)}</text>`;
  if (show) g += `<text x="${x + w / 2}" y="${cy + fs + 1}" font-size="${fs - 2}" text-anchor="middle" fill="#3f4a45" paint-order="stroke" stroke="#ffffffcc" stroke-width="3">${P.ftin(o.w)} × ${P.ftin(o.d)}</text>`;
  g += '</g>';
 }
 g += `<rect x="${X(0) - 10}" y="${Y(0) + 2}" width="${W * s + 20}" height="20" fill="#4f5552"/><text x="${X(W / 2)}" y="${Y(0) + 16}" font-size="11" text-anchor="middle" fill="#fff">Road</text>`;
 g += `<text x="${X(W / 2)}" y="${pad - 10}" font-size="12" text-anchor="middle" fill="#4b5751">${W} ft</text><text x="${X(W) + 8}" y="${Y(D / 2)}" font-size="12" fill="#4b5751">${D} ft</text>`;
 const th = 180 - st.face, rx = vw - 28, ry = 32;
 g += `<g transform="translate(${rx} ${ry}) rotate(${th})"><circle r="17" fill="#fff" stroke="#25302b"/><path d="M0-13 L5 4 L0 1 L-5 4Z" fill="#c4392a"/><text y="-20" font-size="11" font-weight="700" text-anchor="middle" transform="rotate(${-th} 0 -24)" fill="#17201c">N</text></g>`;
 return `<svg viewBox="0 0 ${vw} ${vh}" role="img" aria-label="${f === 'G' ? 'Ground' : 'First'} floor plan">${g}</svg>`;
}


const VG = { NE: ['Pooja / mandir', 'Borewell or underground water tank', 'Keep open, light and clean'], E: ['Main entrance', 'Living room', 'Big windows for morning sun'], N: ['Main entrance', 'Living room or study', 'Locker opening to the north'], SE: ['Kitchen (Agni corner)', 'Electric meter, inverter'], S: ['Bedrooms', 'Staircase', 'Heavy storage'], SW: ['Master bedroom', 'Overhead water tank', 'Heavy wardrobes'], W: ['Dining', "Children's bedroom", 'Staircase or toilets'], NW: ['Guest bedroom', 'Toilet, store, parking', 'Kitchen (second choice)'], C: ['Brahmasthan: keep open', 'No toilet, stairs or heavy pillar'] };
function vastuGuide(W, D, F) {
 const cells = []; for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) { const z = P.zone((i + .5) * W / 3, D - (j + .5) * D / 3, W, D, F); cells.push(`<div class="vg-c vg-${z}"><b>${P.ZN[z].replace(/^./, c => c.toUpperCase())}</b>${VG[z].map(x => `<span>${esc(x)}</span>`).join('')}</div>`); }
 return `<h4 class="vg-h">Best Vastu: what goes where on your plot</h4><p class="vg-s">Laid out like your plan, with the road at the bottom.</p><div class="vg">${cells.join('')}</div><div class="vg-road">Road</div><p class="vg-s"><b>Avoid:</b> toilet, kitchen or septic tank in the north-east · staircase in the north-east or centre · master bedroom in the north-east or south-east · main door in the south-west.</p>`;
}
/* ---------- main render ---------- */
let prevFacts = {}, shareTxt = '', shareImg = '', cur = {}, leadNext = 'share';

function countUp() { if (matchMedia('(prefers-reduced-motion: reduce)').matches) return; document.querySelectorAll('#facts b').forEach((b, i) => { const m = b.textContent.match(/^(\D*)([\d,]+)(.*)$/); if (!m) return; const to = +m[2].replace(/,/g, ''), from = prevFacts[i]; prevFacts[i] = to; if (from === undefined || from === to) return;
 b.classList.add('up'); const t0 = performance.now(), dur = 600; const step = t => { const k = Math.min(1, (t - t0) / dur), e = 1 - (1 - k) ** 3, v = Math.round(from + (to - from) * e); b.textContent = m[1] + (to >= 1000 && m[2].includes(',') ? v.toLocaleString('en-IN') : v) + m[3]; if (k < 1) requestAnimationFrame(step); else { b.textContent = m[1] + m[2] + m[3]; setTimeout(() => b.classList.remove('up'), 300); } }; requestAnimationFrame(step); }); }
let renderId = 0;
function render(rebuild3d) {
 const rid = ++renderId;
 const W = st.w, D = st.d, key = P.nearest(W, D), area = W * D;
 sty = P.S.find(s => s.id === st.style);
 let mir = st.mir; R = P.rooms(key, W, D, mir); let vs = P.vastu(R, W, D, st.face, st.floors), auto = '';
 if (st.vastu) { const b = P.bestVastu(key, W, D, st.face, st.floors); if (b.v.sc > vs.sc) { const was = vs.sc; R = b.R; vs = b.v; mir = b.mir; auto = `Best-Vastu plan: ${[b.mir !== st.mir ? 'mirrored' : '', b.moved ? `${b.moved} room swap${b.moved > 1 ? 's' : ''}` : ''].filter(Boolean).join(' and ')}, so the score went from ${was} to ${vs.sc}.`; } }
 const rg = P.bhkRange(key, W, D, st.floors), want = st.bhk ? Math.min(Math.max(st.bhk, rg.min), rg.max) : rg.def;
 if (P.setBhk(R, want, st.floors)) vs = P.vastu(R, W, D, st.face, st.floors);
 { const lo = Math.max(rg.min, rg.max - 5); let h = ''; for (let n = lo; n <= rg.max; n++) h += `<button type="button" data-n="${n}" aria-pressed="${n === want}">${n} BHK${n === rg.def ? '<small>suggested</small>' : ''}</button>`; $('bhk').innerHTML = h;
  $('bhknote').textContent = `${want} BHK on this ${W} × ${D} ft plot (${st.floors > 1 ? 'G + 1' : 'ground only'}): ${P.bhkSummary(R, st.floors)}.` + (rg.max <= want && st.floors < 2 ? ' Choose G + 1 for more bedrooms.' : ''); }
 const fl = st.floors > 1 ? ['G', 'F'] : ['G'];
 const beds = R.G.filter(o => /bed/.test(o.t)).length + (st.floors > 1 ? R.F.filter(o => o.t === 'bed').length : 0);
 const cov = f => Math.round(R[f].filter(o => !P.OPEN[o.t] || o.t === 'park').reduce((s, o) => s + o.w * o.d, 0));
 const covered = fl.reduce((s, f) => s + cov(f), 0);
 $('ttl').textContent = key === 'own' ? `Your plan · ${W} × ${D} ft` : `${W} × ${D} ft · ${sty.name}`; ownSync(key === 'own');
 const pk = P.photoKey(W, D), pT = P.T[pk];
 if (st.shot !== 'out' && !has(st.style, pk, st.shot)) st.shot = 'out';
 const ph = $('photo'), src = img(st.style, pk, 0, st.shot);
 const rmOf = t => [...R.G, ...(st.floors > 1 ? R.F : [])].find(o => o.t === (t === 'bed' ? 'mbed' : t === 'bath' ? 'toilet' : t)) || (t === 'bed' ? R.G.find(o => o.t === 'bed') : null);
 const shR = st.shot !== 'out' && rmOf(st.shot);
 const shA = shR ? Math.round(shR.w * shR.d) : 0;
 $('phcap').textContent = st.shot === 'out' ? `Outside · ${W} × ${D} ft plot · ${st.floors > 1 ? 'G + 1' : 'ground floor'} · build approx ${rng(covered, RATE.build)}*` : (shR ? `${SHOTS[st.shot]} · ${Math.round(shR.w)} × ${Math.round(shR.d)} ft (${shA} sq ft)${RATE[st.shot] ? ` · interiors approx ${rng(shA, RATE[st.shot])}*` : ''}` : SHOTS[st.shot]);
 document.querySelectorAll('#phtabs button[data-sh]').forEach(b => { b.setAttribute('aria-pressed', b.dataset.sh === st.shot); b.hidden = b.dataset.sh !== 'out' && !has(st.style, pk, b.dataset.sh); });
 if (pT.w !== W || pT.d !== D) $('phcap').textContent += ` · photo shows the nearest ${pT.w} × ${pT.d} ft design`;
 if (st.shot === 'out' && !has(st.style, pk, 'out')) $('phcap').textContent += ' · photo shows the G + 1 version';
 buildSync(src);
 const lsrc = LITE ? src.replace('img/', 'img/m-').replace('.jpg', '.webp') : src;
 if (ph.dataset.s !== src) { ph.dataset.s = src; ph.classList.remove('in'); const n = new Image(); n.onerror = () => { if (n.src.endsWith('.webp')) n.src = src; }; n.onload = () => { if (ph.dataset.s !== src) return; ph.src = n.src; ph.alt = `AI-made illustrative photo: ${sty.name} ${st.shot === 'out' ? 'modern house' : SHOTS[st.shot].toLowerCase()} for a ${pT.w} by ${pT.d} ft plot`; requestAnimationFrame(() => ph.classList.add('in')); if (hiOn && !calm() && st.view === 'photo') { const sg = $('stage'); sg.classList.remove('scan'); void sg.offsetWidth; sg.classList.add('scan'); } }; n.src = lsrc; }
 document.querySelectorAll('#styles button').forEach(b => { b.querySelector('img').src = img(b.dataset.id, pk, 1, 'out'); });
 document.querySelectorAll('#gal button').forEach(b => b.setAttribute('aria-pressed', b.dataset.id === st.style && +b.dataset.s === key && W === P.T[key].w && D === P.T[key].d));
 $('facts').innerHTML = [[area, 'sq ft plot'], [Math.round(area / 9), 'gaj'], [`${beds} BHK`, st.floors > 1 ? 'G + 1' : 'ground only'], [`~${covered}`, 'sq ft covered'], [rng(covered, RATE.build).replace('₹', '₹ '), 'approx build*']].map(([a, b]) => `<div><b>${a}</b><span>${b}</span></div>`).join(''); rollIn('facts');
 $('qsum').innerHTML = [[`${beds} BHK`, st.floors > 1 ? 'G + 1' : 'Ground'], [`~${covered.toLocaleString('en-IN')}`, 'sq ft covered'], [rng(covered, RATE.build).replace(/ L – /, '–').replace(/ – /, '–'), 'approx build*'], [`${vs.sc}/${vs.max}`, 'Vastu checks']].map(([a, b]) => `<div><b>${a}</b><span>${b}</span></div>`).join('');
 // 3D
 if (view) { view.face = st.face; view.sty = sty; if (rebuild3d !== false) { view.build(st, R, sty); } stops = walkStops(); stopIx = 0; fillGoto(); drawLabels(); }
 /* below the first screen: plans, look card, Vastu, room table, budget, sun card. On the very first load this waits for an idle moment so the photo and the panel are ready sooner. */
 const below = () => { if (rid !== renderId) return;
 // plans
 $('plans').innerHTML = fl.map(f => `<figure class="plan"><figcaption>${f === 'G' ? 'Ground floor' : 'First floor'}<small>Tap a room to see it in 3D</small></figcaption>${plan(f)}</figure>`).join('') +
  (Math.abs(key - area) > 40 ? `<p class="warn">Your plot is ${area} sq ft, so this stretches the ${key} sq ft concept to fit. Very long or very wide plots may need a different arrangement.</p>` : '') + (area > 1615 ? `<p class="warn">Plots above 150 sq m need side and rear setbacks and a ground-coverage limit under the UP Building Bye-laws. This concept fills the plot, so a real design will have less covered area and a lower budget.</p>` : '');
 // style card
 $('stylecard').innerHTML = `<h3>${esc(sty.name)} <small>${esc(sty.region)}</small></h3><ul class="el">${sty.el.map(x => `<li>${esc(x)}</li>`).join('')}</ul><div class="sw">${[sty.wall, sty.trim, sty.acc, sty.roof].map(c => `<i style="background:${c}"></i>`).join('')}</div><p><b>Materials.</b> ${esc(sty.mat)}</p><p><b>Why it works.</b> ${esc(sty.why)}</p>`;
 // vastu
 if (st.vastu) { const lab = { ok: 'Matches', part: 'Partly', off: 'Off' };
  $('vcard').innerHTML = `<h3>Vastu view <span class="score">${vs.sc}<small> / ${vs.max}</small></span></h3>${auto ? `<p class="note">${auto}</p>` : ''}<ul class="vs">${vs.res.map(r => `<li><span class="pill ${r.s}">${lab[r.s]}</span><span><b>${r.label}.</b> ${esc(r.txt)}</span></li>`).join('')}</ul>${st.face === 180 || st.face === 270 ? '<p class="note">South and west facing plots can work well too; the exact entrance position matters most. Ask a Vastu consultant for your plot.</p>' : ''}` + vastuGuide(W, D, st.face); }
 else $('vcard').innerHTML = `<h3>Vastu view</h3><p>Turn on Vastu in the panel to check the entrance, kitchen, master bedroom, pooja and toilets against true directions. The plan can mirror itself to match better.</p>` + vastuGuide(W, D, st.face);
 // rooms table
 const rows = []; fl.forEach(f => R[f].forEach(o => rows.push([f === 'G' ? 'Ground' : 'First', (cc => cc && f === 'G' && o.id === cc.id ? `Dining + ${sty.court}` : P.label(o, sty, st.floors))(P.courtCell(R.G)), `${P.ftin(o.w)} × ${P.ftin(o.d)}`, Math.round(o.w * o.d)])));
 $('rooms').innerHTML = rows.map(r => `<tr><td>${r[0]}</td><td>${esc(r[1])}</td><td>${r[2]}</td><td class="n">${r[3]}</td></tr>`).join('') + fl.map(f => `<tr class="tot"><td>${f === 'G' ? 'Ground' : 'First'}</td><td>Covered area</td><td></td><td class="n">${cov(f)}</td></tr>`).join('');
 budget(covered); try { sunCard(W, D, fl); } catch (e) {}
 };
 if (renderId === 1 && window.requestIdleCallback) requestIdleCallback(below, { timeout: 1500 }); else if (renderId === 1) setTimeout(below, 60); else below();
 // narration
 lines = P.narration(st, R, sty, W, D, area, vs);
 $('cap').innerHTML = lines.map(t => `<span>${esc(t)}</span>`).join(' ');
 // WhatsApp brief
 const face = { 0: 'North', 90: 'East', 180: 'South', 270: 'West' }[st.face];
 const msg = `Hello Aviral Infratech, I tried the Plot-to-Home Simulator: ${W}x${D} ft plot (${area} sq ft), ${face} facing, ${st.floors > 1 ? 'G+1' : 'ground floor'}, ${sty.name} style, ${beds} BHK idea. I'd like to talk about plots.`;
 $('wa').href = `https://wa.me/${WA_INTL}?text=${encodeURIComponent(msg)}`;
 $('wa2').href = $('wa').href; $('wa3').href = $('wa').href; countUp();
 cur = { W, D, area, beds, covered, vs: vs.sc + ' / ' + vs.max, face: { 0: 'North', 90: 'East', 180: 'South', 270: 'West' }[st.face], tier: (TIER[st.tier] || TIER.pre).n, build: rng(covered, RATE.build), rooms: P.bhkSummary(R, st.floors), look: sty.name, fl: fl.slice(), photo: img(st.style, P.photoKey(W, D), 0, 'out') };
 shareTxt = `Our dream home idea 🏡 ${W} × ${D} ft plot (${area} sq ft), ${beds} BHK, ${st.floors > 1 ? 'G + 1' : 'ground floor'}, ${sty.name} look. Made on Aviral Infratech's Plot-to-Home Simulator (illustrative AI photo, not an approved map). Call 63927 71476 | WhatsApp 70806 66665`; shareImg = img(st.style, P.photoKey(W, D), 0, st.shot);
 syncControls();
 try { localStorage.setItem('p2h3', JSON.stringify(st)); } catch (e) {}
}
function syncControls() {
 document.querySelectorAll('#sizes button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.s === st.w * st.d && P.T[b.dataset.s].w === st.w));
 document.querySelectorAll('#floors button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.f === st.floors));
 document.querySelectorAll('#styles button').forEach(b => b.setAttribute('aria-pressed', b.dataset.id === st.style));
 document.querySelectorAll('#views button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === st.view));
 document.querySelectorAll('#floorsel button').forEach(b => b.setAttribute('aria-pressed', b.dataset.f === st.floor));
 document.querySelectorAll('#seasons button').forEach(b => b.setAttribute('aria-pressed', b.dataset.s === st.season)); document.querySelectorAll('#weather button').forEach(b => b.setAttribute('aria-pressed', b.dataset.w === (st.weather || 'clear')));
 $('stage').classList.toggle('ph', st.view === 'photo'); $('stage').classList.toggle('walk', st.view === 'walk'); immMode();
 $('floorsel').hidden = !(st.view === 'inside' || st.view === 'top') || st.floors < 2;
 $('stage').dataset.v = st.view; if (pano) { try { st.view === 'walk' ? pano.startAutoRotate(-2.5) : pano.stopAutoRotate(); } catch (e) {} } $('tourbar').hidden = st.view !== 'walk'; $('walkui').hidden = st.view !== 'walk';
 $('pw').value = st.w; $('pd').value = st.d; $('face').value = st.face; $('vastu').checked = st.vastu; $('mir').checked = st.mir;
 $('furn').setAttribute('aria-pressed', st.furn); $('spin').setAttribute('aria-pressed', st.spin);
 $('time').value = st.hours;
}

/* ---------- 3D overlays ---------- */
function setSun() {
 if (!view) return;
 const p = view.setSun({ date: SEASONS[st.season][0], hours: st.hours });
 const hh = Math.floor(st.hours), mm = Math.round((st.hours - hh) * 60), t = `${(hh + 11) % 12 + 1}:${String(mm).padStart(2, '0')} ${hh < 12 ? 'AM' : 'PM'}`;
 const dirs = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'], from = dirs[Math.round(p.az / 45) % 8];
 $('sunread').textContent = p.alt > 0 ? `${t} · sun ${Math.round(p.alt)}° high, from the ${from}` : `${t} · after sunset`;
}
function drawLabels() {
 const box = $('labels'); if (!view || !(st.view === 'inside' || st.view === 'top')) { box.innerHTML = ''; return; }
 const f = st.floors > 1 ? st.floor : 'G';
 box.innerHTML = R[f].filter(o => o.w * o.d > 35).map(o => { const p = view.project(o); return p.front ? `<span${o.t !== 'stairs' ? ` class="hot" data-rid="${o.id}" title="Walk into this room"` : ''} style="left:${(p.x * 100).toFixed(2)}%;top:${(p.y * 100).toFixed(2)}%">${esc(P.label(o, sty, st.floors))}${o.t !== 'stairs' ? ' <i>👣</i>' : ''}</span>` : ''; }).join('');
}

/* Matterport-style hotspots: tap a room label in Inside / Top view to walk straight into it */
$('labels').addEventListener('pointerdown', e => { const sp = e.target.closest('span[data-rid]'); if (!sp || !view) return; e.preventDefault(); e.stopPropagation();
 const o = [...R.G, ...(st.floors > 1 ? R.F : [])].find(r => r.id === sp.dataset.rid); if (!o) return;
 document.querySelector('#views [data-v=walk]').click(); setTimeout(() => { $('wstart').hidden = true; view.teleport(o); view.applyCam(); view.dirty = true; }, 90); });
/* ---------- voice ---------- */
let voices = [];
function loadVoices() { try { const all = speechSynthesis.getVoices(); voices = all.filter(v => /^(en-IN|hi-IN)/i.test(v.lang) || /India|Hindi/i.test(v.name)); if (!voices.length) voices = all.filter(v => /^en/i.test(v.lang));
 const sel = $('voice'), cur = sel.value; sel.innerHTML = voices.map((v, i) => `<option value="${i}">${esc(v.name)} (${esc(v.lang)})</option>`).join('') || '<option value="">Device voice</option>';
 const pref = voices.findIndex(v => /en-IN/i.test(v.lang)); if (cur && voices[cur]) sel.value = cur; else if (pref >= 0) sel.value = pref; } catch (e) {} }
/* ---------- Daro voice (same AI voice as our Reels; pre-recorded clips in voice/) ---------- */
const VO = { a: new Audio(), q: [], run: 0, have: null };
VO.a.preload = 'auto';
function voStop() { VO.run++; VO.q = []; try { VO.a.pause(); } catch (e) {} try { speechSynthesis.cancel(); } catch (e) {} }
function voClip(k) { return new Promise(res => { const a = VO.a; let done = false; const fin = ok => { if (done) return; done = true; a.onended = a.onerror = null; res(ok); };
 a.onended = () => fin(true); a.onerror = () => fin(false); a.src = 'voice/' + k + '.mp3'; const p = a.play(); if (p && p.catch) p.catch(() => fin(false)); }); }
function voTTS(t) { return new Promise(res => { if (!('speechSynthesis' in window)) return res(); try { const u = new SpeechSynthesisUtterance(t); const v = voices[+$('voice').value]; if (v) { u.voice = v; u.lang = v.lang; } else u.lang = 'hi-IN'; u.rate = .96; u.onend = u.onerror = () => res(); speechSynthesis.speak(u); setTimeout(res, 1500 + t.length * 75); } catch (e) { res(); } }); }
// play a list of [clipKey, fallbackText, onStart]
async function voPlay(list) { voStop(); const id = ++VO.run; for (const [k, t, f] of list) { if (id !== VO.run) return false; f && f(); const ok = k ? await voClip(k) : false; if (id !== VO.run) return false; if (!ok && t) await voTTS(t); await new Promise(r => setTimeout(r, 160)); } return id === VO.run; }
const VO_SIZES = ['20x30', '20x40', '25x40', '30x40', '35x40', '40x40', '30x50', '40x60'];
function speak() {
 const W = st.w, D = st.d, g = R.G, F = R.F, two = st.floors > 1, hl = i => () => document.querySelectorAll('#cap span').forEach((e, j) => e.classList.toggle('on', j === i));
 const beds = g.filter(o => /bed/.test(o.t)).length + (two ? F.filter(o => o.t === 'bed').length : 0), fb = two ? F.filter(o => o.t === 'bed').length : 0;
 const k = VO_SIZES.includes(W + 'x' + D) ? 'in' + W + 'x' + D : 'in0', face = { 0: 'N', 90: 'E', 180: 'S', 270: 'W' }[st.face];
 let i = 0; const L = [[k, lines[0], hl(0)], ['f' + face, '', null], [g.some(o => o.t === 'dining') ? 'gd' : 'gn', lines[1] + ' ' + lines[2], hl(1)]]; i = 3;
 if (two) { L.push([fb >= 1 && fb <= 3 ? 'ff' + fb : null, lines[i], hl(i)]); if (F.some(o => o.t === 'terr')) L.push(['terr', '', null]); i++; }
 L.push([beds >= 1 && beds <= 6 ? 'bhk' + beds : null, lines[i], hl(i)]); i++;
 L.push([['wood', 'tropical', 'luxe'].includes(st.style) ? 'look_' + st.style : null, lines[i], hl(i)]); i++;
 L.push(['d3', lines[i], hl(i)]); i++;
 if (st.vastu) { L.push(['vastu', lines[i], hl(i)]); i++; }
 L.push(['disc', lines[i], hl(i)]); i++; L.push(['contact', lines[i], hl(i)]);
 voPlay(L).then(() => document.querySelectorAll('#cap span').forEach(e => e.classList.remove('on')));
}
/* Guided voice tour: highlights each part of the screen while Daro explains it */
const TOUR = [['g1', '#stage', 'Namaste! Main aapko do minute mein sab dikhata hoon.'], ['g2', '#sizes', 'Apne plot ka size chuniye, ya chaudai aur lambai daaliye.'], ['g3', '#bhk', 'Ground floor ya G+1, aur kitne BHK.'], ['g4', '#styles', 'Apna look chuniye.'],
 ['g5', '#stage', 'HD photo, aur 3D mein har taraf se dekhiye.'], ['g6', '#views', 'Walk inside: game ki tarah ghar ke andar chaliye.'], ['g7', '#plansec', 'Naksha: kamre par tap karke wahin pahunchiye.'], ['g8', '#suncard', 'Kis kamre mein dhoop, kahan garmi.'],
 ['g9', '#budget', 'Standard, Premium ya Luxury: kharcha aur EMI.'], ['g10', '#vastu', 'Vastu view on kariye.'], ['g11', '#share', 'WhatsApp par share kariye, ya humein call kariye.']];
let gStep = 0;
const TOUR_EN = ['Namaste! Let me show you everything in two minutes.', 'Choose your plot size, or type your own width and length.', 'Ground floor or G+1, and how many BHK.', 'Pick the look you love.', 'HD photo, and 3D from every side.', 'Walk inside: explore your home like a game.', 'Plan: tap a room to go straight inside.', 'Which rooms get winter sun, where it feels hotter.', 'Standard, Premium or Luxury: rough cost and EMI.', 'Switch on Vastu view.', 'Share on WhatsApp, or give us a call.'];
let gLang = 'hi'; try { gLang = localStorage.getItem('p2hLang') || 'hi'; } catch (e) {}
function setLang(l) { gLang = l === 'en' ? 'en' : 'hi'; try { localStorage.setItem('p2hLang', gLang); } catch (e) {} document.querySelectorAll('[data-glang]').forEach(b => b.setAttribute('aria-pressed', b.dataset.glang === gLang)); }
function tourEnd() { voStop(); document.querySelectorAll('.tourhl').forEach(e => e.classList.remove('tourhl')); $('vtour').hidden = true; }
async function guideRun(from) { from = typeof from === 'number' ? from : 0; setLang(gLang); try { localStorage.setItem('p2hGuide', '1'); } catch (e) {} $('guidepill').hidden = true; const box = $('vtour'); box.hidden = false; const en = gLang === 'en';
 const L = TOUR.slice(from).map(([k, sel, cap0], m) => { const n = m + from, cap = en ? TOUR_EN[n] : cap0; return [en ? 'en/' + k : k, cap, () => { gStep = n; document.querySelectorAll('.tourhl').forEach(e => e.classList.remove('tourhl')); let el = document.querySelector(sel); if (el && sel === '#vastu') el = el.closest('label') || el; if (el) { el.classList.add('tourhl'); el.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
  $('vtourtxt').textContent = cap; $('vtourn').textContent = (n + 1) + ' / ' + TOUR.length; }]; });
 const ok = await voPlay(L); if (ok) tourEnd(); }
/* ---------- controls ---------- */
const bedsFor = s => P.bhkRange(s, P.T[s].w, P.T[s].d, 2).max;
$('sizes').innerHTML = P.SIZES.map(s => `<button type="button" data-s="${s}"><b>${s}</b><span>${P.T[s].w} × ${P.T[s].d} ft<i>up to ${bedsFor(s)} BHK</i></span></button>`).join('');
$('styles').innerHTML = LOOKS.map(s => `<button type="button" data-id="${s.id}"><img alt="" width="84" height="56"><span>${esc(s.name)}<small>${esc(s.region)}</small></span></button>`).join('');
let galF = 'out';
function galDraw() { const list = []; for (const k of P.SIZES) for (const s of LOOKS) for (const sh of ['out', 'living', 'kitchen', 'bed', 'dining', 'bath', 'pooja', 'study']) { if (galF !== 'all' && galF !== sh) continue; if (sh !== 'out' && !(AV.size && AV.has(imgName(s.id, k, sh)))) continue; list.push([k, s, sh]); }
 $('gal').innerHTML = list.map(([k, s, sh]) => `<button type="button" data-s="${k}" data-id="${s.id}" data-sh="${sh}"><img loading="lazy" src="${img(s.id, k, 1, sh, 2)}" alt="${esc(s.name)} ${sh === 'out' ? 'house' : SHOTS[sh].toLowerCase()}, ${k} sq ft plot" width="240" height="160"><span>${k} sq ft · ${P.T[k].w}×${P.T[k].d}<small>${esc(s.name)}${sh === 'out' ? '' : ' · ' + SHOTS[sh]}</small></span></button>`).join('');
 const n = { out: 0, living: 0, kitchen: 0, bed: 0 }; for (const k of P.SIZES) for (const s of LOOKS) for (const sh in n) if (sh === 'out' || (AV.size && AV.has(imgName(s.id, k, sh)))) n[sh]++;
 document.querySelectorAll('#galf button').forEach(b => { b.setAttribute('aria-pressed', b.dataset.f === galF); const c = b.dataset.f === 'all' ? n.out + n.living + n.kitchen + n.bed : n[b.dataset.f]; b.querySelector('i').textContent = c; }); }
galDraw();
const on = (id, ev, fn) => $(id).addEventListener(ev, fn);
on('sizes', 'click', e => { const b = e.target.closest('button'); if (!b) return; const s = +b.dataset.s; st.w = P.T[s].w; st.d = P.T[s].d; render(); });
on('styles', 'click', e => { const b = e.target.closest('button'); if (!b) return; st.style = b.dataset.id; render(); });
on('galf', 'click', e => { const b = e.target.closest('button'); if (!b) return; galF = b.dataset.f; galDraw(); });
on('gal', 'click', e => { const b = e.target.closest('button'); if (!b) return; const k = +b.dataset.s; st.w = P.T[k].w; st.d = P.T[k].d; st.style = b.dataset.id; st.view = 'photo'; st.shot = b.dataset.sh || 'out'; render(); $('stage').scrollIntoView({ behavior: 'smooth', block: 'center' }); });
/* share: first a short details form (lead goes to the CRM Call queue), then the phone's share sheet / WhatsApp */
const LEAD_HOOK = 'https://script.google.com/macros/s/AKfycby9ZB9JOZBlzGu4Ewd3PQiyEOOpBr4tRnG_mEuNSdL-2ySQcUA-b8MhZl_FV1SpVcFX/exec';
async function doShare() { let card = null; try { card = await storyCard(); } catch (e) {}
 try { if (navigator.canShare) { const b = card || await (await fetch(shareImg)).blob(), f = new File([b], `aviral-home-${cur.W}x${cur.D}.jpg`, { type: 'image/jpeg' });
 if (navigator.canShare({ files: [f] })) { await navigator.share({ files: [f], text: shareTxt }); return; } } } catch (e) { if (e && e.name === 'AbortError') return; }
 if (card) { const u = URL.createObjectURL(card); try { const a = document.createElement('a'); a.href = u; a.download = `aviral-home-${cur.W}x${cur.D}.jpg`; document.body.appendChild(a); a.click(); a.remove(); } catch (e) {} $('shot').src = u; $('shotbox').hidden = false; toast('Picture saved. Attach it in WhatsApp with the message.'); }
 open('https://wa.me/?text=' + encodeURIComponent(shareTxt), '_blank', 'noopener'); }

/* WhatsApp story card: 1080 x 1920 picture of this design (status / chat friendly) */
const BRM = new Image(); BRM.src = 'img/aviral-mark.png'; const brm = (g, x, y, h) => { try { if (BRM.complete && BRM.naturalWidth) g.drawImage(BRM, x, y, h * BRM.naturalWidth / BRM.naturalHeight, h); } catch (e) {} };
async function storyCard() { const C = document.createElement('canvas'), Wc = 1080, Hc = 1920; C.width = Wc; C.height = Hc; const g = C.getContext('2d'), serif = '"Cormorant Garamond", Georgia, serif', sans = 'Manrope, Arial, sans-serif';
 try { await document.fonts.ready; } catch (e) {}
 g.fillStyle = '#0b2219'; g.fillRect(0, 0, Wc, Hc);
 const PH = 1080; try { const ph = await loadImg(cur.photo), sc = Math.max(Wc / ph.width, PH / ph.height), sw = Wc / sc, sh = PH / sc; g.drawImage(ph, (ph.width - sw) / 2, (ph.height - sh) / 2, sw, sh, 0, 0, Wc, PH); } catch (e) {}
 let gr = g.createLinearGradient(0, 0, 0, 260); gr.addColorStop(0, '#000a'); gr.addColorStop(1, '#0000'); g.fillStyle = gr; g.fillRect(0, 0, Wc, 260);
 gr = g.createLinearGradient(0, PH - 420, 0, PH); gr.addColorStop(0, '#0b221900'); gr.addColorStop(1, '#0b2219'); g.fillStyle = gr; g.fillRect(0, PH - 420, Wc, 420);
 g.fillStyle = '#e3c57d'; g.font = `700 34px ${sans}`; brm(g, 64, 60, 46); g.fillText('AVIRAL INFRATECH', 190, 96); g.fillStyle = '#fff'; g.font = `500 26px ${sans}`; g.fillText('Plot-to-Home Simulator · Lucknow', 64, 146);
 g.font = `600 22px ${sans}`; const tag = 'AI-made illustrative photo', tw = g.measureText(tag).width; g.fillStyle = '#0008'; g.fillRect(Wc - 64 - tw - 28, 70, tw + 28, 44); g.fillStyle = '#fff'; g.fillText(tag, Wc - 64 - tw - 14, 100);
 g.fillStyle = '#e3c57d'; g.font = `600 30px ${sans}`; g.fillText('OUR DREAM HOME IDEA', 64, PH - 70); g.fillStyle = '#fff'; g.font = `700 96px ${serif}`; g.fillText(`${cur.W} × ${cur.D} ft plot`, 64, PH + 30);
 g.fillStyle = '#cfdcd4'; g.font = `500 34px ${sans}`; g.fillText(`${cur.area} sq ft · ${Math.round(cur.area / 9)} gaj · ${cur.face}-facing · ${cur.look}`, 64, PH + 92);
 const tiles = [[`${cur.beds} BHK`, cur.fl.length > 1 ? 'G + 1 floors' : 'Ground floor'], [`~${cur.covered.toLocaleString('en-IN')}`, 'sq ft covered'], [cur.vs, 'Vastu checks met'], [cur.build, `approx build* · ${cur.tier}`]];
 tiles.forEach(([a, b], i) => { const x = 64 + (i % 2) * 484, y = PH + 150 + Math.floor(i / 2) * 210; g.fillStyle = '#12352a'; g.beginPath(); g.roundRect ? g.roundRect(x, y, 468, 186, 24) : g.rect(x, y, 468, 186); g.fill(); g.strokeStyle = '#c9a24a66'; g.lineWidth = 2; g.stroke();
  g.fillStyle = '#e3c57d'; g.font = `700 ${a.length > 14 ? 48 : 60}px ${serif}`; g.fillText(a, x + 30, y + 96); g.fillStyle = '#cfdcd4'; g.font = `500 28px ${sans}`; g.fillText(b, x + 30, y + 146); });
 const yb = Hc - 300; g.fillStyle = '#c9a24a'; g.beginPath(); g.roundRect ? g.roundRect(64, yb, Wc - 128, 116, 58) : g.rect(64, yb, Wc - 128, 116); g.fill();
 g.fillStyle = '#1d1606'; g.font = `800 40px ${sans}`; g.textAlign = 'center'; g.fillText('Call 63927 71476  ·  WhatsApp 70806 66665', Wc / 2, yb + 72);
 g.fillStyle = '#9fb3a9'; g.font = `500 22px ${sans}`; g.fillText('Illustrative concept, not an approved map or an Aviral project layout.', Wc / 2, Hc - 122); g.fillText('*Rough Dec 2026 Lucknow building estimate, not a quote. Plot price not included.', Wc / 2, Hc - 88); g.textAlign = 'left';
 return new Promise(ok => C.toBlob(ok, 'image/jpeg', .9)); }

/* 15-second "Stand on my plot" video: records the reveal from the 3D canvas, with captions and our contacts, in 720 x 1280 */
let vrec = null;
function vidMime() { if (!window.MediaRecorder) return ''; for (const m of ['video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm']) try { if (MediaRecorder.isTypeSupported(m)) return m; } catch (e) {} return ''; }
async function doVideo() { const mime = vidMime(), probe = document.createElement('canvas');
 if (!mime || !probe.captureStream) { toast('This browser cannot make videos. Try Chrome on Android or a computer.'); return; }
 if (vrec) return; if (!view) await ensure3D(); if (!view || st.view === 'photo') { const b = document.querySelector('#views [data-v=ext]'); if (b) b.click(); await new Promise(r => setTimeout(r, 1500)); } if (!view) return;
 $('stage').scrollIntoView({ behavior: 'smooth', block: 'center' });
 const C = document.createElement('canvas'), Wc = 720, Hc = 1280, PH = 900; C.width = Wc; C.height = Hc; const g = C.getContext('2d'), serif = '"Cormorant Garamond", Georgia, serif', sans = 'Manrope, Arial, sans-serif', src = view.renderer.domElement, snap = document.createElement('canvas'); snap.width = Wc; snap.height = PH; const sg = snap.getContext('2d');
 const grab = () => { try { const sc = Math.max(Wc / src.width, PH / src.height), sw = Wc / sc, sh = PH / sc; sg.drawImage(src, (src.width - sw) / 2, (src.height - sh) / 2, sw, sh, 0, 0, Wc, PH); } catch (e) {} }; // copy right after each 3D render, so the frame never goes blank
 grab(); const fit = (t, px, max) => { let f = px; g.font = `700 ${f}px ${serif}`; while (f > 26 && g.measureText(t).width > max) { f -= 2; g.font = `700 ${f}px ${serif}`; } };
 const frame = () => { g.fillStyle = '#0b2219'; g.fillRect(0, 0, Wc, Hc); g.drawImage(snap, 0, 0);
  let gr = g.createLinearGradient(0, PH - 260, 0, PH); gr.addColorStop(0, '#0b221900'); gr.addColorStop(1, '#0b2219'); g.fillStyle = gr; g.fillRect(0, PH - 260, Wc, 260); gr = g.createLinearGradient(0, 0, 0, 150); gr.addColorStop(0, '#0009'); gr.addColorStop(1, '#0000'); g.fillStyle = gr; g.fillRect(0, 0, Wc, 150);
  g.fillStyle = '#e3c57d'; g.font = `700 24px ${sans}`; brm(g, 40, 32, 34); g.fillText('AVIRAL INFRATECH', 134, 58); g.fillStyle = '#fff'; g.font = `500 19px ${sans}`; g.fillText(`${st.w} × ${st.d} ft plot · ${cur.beds} BHK · ${cur.look}`, 40, 90);
  g.textAlign = 'center'; g.fillStyle = '#fff'; const t = $('rvltxt').textContent || '', sub = ($('rvlsub').textContent || '').replace(/^Tap Walk inside.*/, `Your ${cur.beds} BHK home on a ${st.w} × ${st.d} ft plot`); fit(t, 50, Wc - 60); g.fillText(t, Wc / 2, PH + 40); g.fillStyle = '#cfdcd4'; g.font = `500 24px ${sans}`; g.fillText(sub, Wc / 2, PH + 86);
  g.fillStyle = '#c9a24a'; g.beginPath(); g.roundRect ? g.roundRect(40, Hc - 230, Wc - 80, 86, 43) : g.rect(40, Hc - 230, Wc - 80, 86); g.fill(); g.fillStyle = '#1d1606'; g.font = `800 28px ${sans}`; g.fillText('Call 63927 71476 · WhatsApp 70806 66665', Wc / 2, Hc - 176);
  g.fillStyle = '#9fb3a9'; g.font = `500 17px ${sans}`; g.fillText('Illustrative 3D concept, not an approved map. Lucknow.', Wc / 2, Hc - 92); g.textAlign = 'left'; };
 frame(); const stream = C.captureStream(30), chunks = []; let rec; try { rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 5e6 }); } catch (e) { toast('Video could not start on this browser.'); return; }
 vrec = rec; rec.ondataavailable = e => e.data && e.data.size && chunks.push(e.data);
 const base = view.onRender; view.onRender = () => { base && base(); grab(); frame(); }; const tk = setInterval(frame, 100);
 rec.onstop = async () => { clearInterval(tk); view.onRender = base; vrec = null; $('vidbtn').disabled = false; const ext = mime.includes('mp4') ? 'mp4' : 'webm', blob = new Blob(chunks, { type: mime.split(';')[0] }), name = `aviral-home-${st.w}x${st.d}.${ext}`;
  try { const f = new File([blob], name, { type: blob.type }); if (navigator.canShare && navigator.canShare({ files: [f] })) { await navigator.share({ files: [f], text: shareTxt }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
  const u = URL.createObjectURL(blob), a = document.createElement('a'); a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove(); toast(ext === 'mp4' ? 'Video saved. Share it on WhatsApp from your downloads.' : 'Video saved (WebM). Chrome on Android makes WhatsApp-ready MP4.'); };
 $('vidbtn').disabled = true; toast('Recording your 15-second video…'); rec.start(250); revealRun(true);
 const t0 = Date.now(), w = setInterval(() => { if ((Date.now() - t0 > 4000 && $('rvl').hidden) || Date.now() - t0 > 21000) { clearInterval(w); setTimeout(() => { try { rec.stop(); } catch (e) {} }, 400); } }, 200); }
/* Floorplanner-style take-away: one A4 image with the photo, plans, facts and our contacts */
const loadImg = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
async function brochure() { const C = document.createElement('canvas'), Wc = 1240, Hc = 1754; C.width = Wc; C.height = Hc; const g = C.getContext('2d'), serif = '"Cormorant Garamond", Georgia, serif', sans = 'Manrope, Arial, sans-serif';
 g.fillStyle = '#fbf8f1'; g.fillRect(0, 0, Wc, Hc); g.fillStyle = '#0d2a20'; g.fillRect(0, 0, Wc, 150);
 g.fillStyle = '#e9c46a'; g.font = `700 30px ${sans}`; brm(g, 50, 34, 36); g.fillText('AVIRAL INFRATECH', 150, 62); g.fillStyle = '#fff'; g.font = `700 52px ${serif}`; g.fillText('Your Plot-to-Home design', 50, 122);
 g.fillStyle = '#cfdcd4'; g.font = `500 22px ${sans}`; g.textAlign = 'right'; g.fillText(new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }), Wc - 50, 62); g.textAlign = 'left';
 try { const ph = await loadImg(cur.photo), bw = Wc - 100, bh = Math.round(bw * 2 / 3), sc = Math.max(bw / ph.width, bh / ph.height), sw = bw / sc, sh = bh / sc; g.save(); g.beginPath(); g.roundRect ? g.roundRect(50, 180, bw, bh, 18) : g.rect(50, 180, bw, bh); g.clip(); g.drawImage(ph, (ph.width - sw) / 2, (ph.height - sh) / 2, sw, sh, 50, 180, bw, bh); g.restore();
  g.fillStyle = '#000a'; g.font = `600 18px ${sans}`; const tag = 'AI-made illustrative photo'; const tw = g.measureText(tag).width; g.fillRect(Wc - 70 - tw - 20, 200, tw + 20, 34); g.fillStyle = '#fff'; g.fillText(tag, Wc - 70 - tw - 10, 223); } catch (e) {}
 const y0 = 180 + Math.round((Wc - 100) * 2 / 3) + 40; const facts = [[`${cur.W} × ${cur.D} ft`, `${cur.area} sq ft · ${Math.round(cur.area / 9)} gaj`], [`${cur.beds} BHK`, cur.fl.length > 1 ? 'G + 1 floors' : 'Ground floor only'], [`~${cur.covered} sq ft`, 'covered area'], [cur.build.replace('₹', '₹ '), 'approx build*']];
 const fw = (Wc - 100 - 3 * 16) / 4; facts.forEach(([a, b], i) => { const x = 50 + i * (fw + 16); g.fillStyle = '#fff'; g.strokeStyle = '#e2dac8'; g.lineWidth = 2; g.beginPath(); g.roundRect ? g.roundRect(x, y0, fw, 110, 14) : g.rect(x, y0, fw, 110); g.fill(); g.stroke(); g.fillStyle = '#0d2a20'; g.font = `800 30px ${sans}`; g.fillText(a, x + 18, y0 + 50, fw - 30); g.fillStyle = '#5d6b64'; g.font = `500 19px ${sans}`; g.fillText(b, x + 18, y0 + 84, fw - 30); });
 g.fillStyle = '#17211d'; g.font = `700 24px ${sans}`; g.fillText(`${cur.look} look · what you get`, 50, y0 + 160); g.font = `500 21px ${sans}`; g.fillStyle = '#3d4a44';
 { const words = cur.rooms.split(' '); let line = '', y = y0 + 196; for (const w of words) { const t = line ? line + ' ' + w : w; if (g.measureText(t).width > Wc - 100) { g.fillText(line, 50, y); y += 30; line = w; } else line = t; } g.fillText(line, 50, y); }
 const py = y0 + 270, ph2 = Hc - 190 - py, pw = cur.fl.length > 1 ? (Wc - 100 - 30) / 2 : Wc - 100;
 for (let i = 0; i < cur.fl.length; i++) { try { let svg = plan(cur.fl[i]); if (!/xmlns=/.test(svg)) svg = svg.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"'); const vb = (svg.match(/viewBox="([^"]+)"/) || [])[1]; const [, , vw, vh] = (vb || '0 0 400 400').split(/\s+/).map(Number);
  svg = svg.replace('<svg', `<svg width="${vw}" height="${vh}"`); const im = await loadImg('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)); const sc = Math.min(pw / vw, (ph2 - 40) / vh), dw = vw * sc, dh = vh * sc, x = 50 + i * (pw + 30) + (pw - dw) / 2;
  g.fillStyle = '#17211d'; g.font = `700 22px ${sans}`; g.fillText(cur.fl[i] === 'G' ? 'Ground floor plan' : 'First floor plan', 50 + i * (pw + 30), py); g.drawImage(im, x, py + 16, dw, dh); } catch (e) {} }
 g.fillStyle = '#0d2a20'; g.fillRect(0, Hc - 150, Wc, 150); g.fillStyle = '#fff'; g.font = `800 30px ${sans}`; g.fillText('Call 63927 71476  |  WhatsApp 70806 66665', 50, Hc - 92); g.fillStyle = '#cfdcd4'; g.font = `500 17px ${sans}`;
 g.fillText('Illustrative concept only, not an Aviral Infratech project layout or an approved map. *Budget is a rough Dec 2026 Lucknow', 50, Hc - 52); g.fillText('construction estimate, not a quote. Plot price not included. Lucknow.', 50, Hc - 28);
 const url = C.toDataURL('image/jpeg', .9); try { const a = document.createElement('a'); a.href = url; a.download = `Aviral-home-design-${cur.W}x${cur.D}.jpg`; document.body.appendChild(a); a.click(); a.remove(); } catch (e) {}
 $('shot').src = url; $('shotbox').hidden = false; }

/* ---------- sun and heat, room by room (Lucknow sun; side walls are shared, so light comes from front and back faces) ---------- */
const SUNT = new Set(['mbed', 'bed', 'living', 'lounge', 'kitchen', 'dining', 'study', 'pooja']);
const DIRN = a => ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'][Math.round(((a % 360) + 360) % 360 / 45) % 8];
function sunHours(date, nb, h0, h1, k = .17) { let n = 0; for (let h = h0; h < h1; h += .25) { const s = window.P2Hsun(date, h); if (s.alt > 5 && Math.cos((s.az - nb) * Math.PI / 180) > k) n += .25; } return n; }
const SUNOPEN = { balc: 1, terr: 1, park: 1, porch: 1 };
function sunCard(W, D, fl) { if (!window.P2Hsun || !$('suncard')) return; const back = D - P.FM, rows = [], tips = new Set();
 const cc = P.courtCell(R.G);
 fl.forEach(f => R[f].forEach(o => { if (!SUNT.has(o.t)) return;
  const ov = q => q !== o && !SUNOPEN[q.t] && q.x < o.x + o.w - .5 && q.x + q.w > o.x + .5;
  const faces = []; if (!R[f].some(q => ov(q) && q.y + q.d <= o.y + .3)) faces.push(st.face); if (!R[f].some(q => ov(q) && q.y >= o.y + o.d - .3) && o.y + o.d > back - 12) faces.push(st.face + 180);
  const top = f === 'F' || st.floors < 2, name = (cc && f === 'G' && o.id === cc.id) ? `Dining + ${sty.court}` : P.label(o, sty, st.floors);
  let win = 0, jpm = 0; faces.forEach(nb => { win = Math.max(win, sunHours('2026-12-21', nb, 6, 18.5)); jpm = Math.max(jpm, sunHours('2026-06-21', nb, 13, 19, .5)); });
  const hot = jpm >= 2, warm = !hot && (jpm >= .75 || top);
  const v = !faces.length ? ['inner', 'Inner room', 'No outside wall to the sun; light comes from the courtyard or a skylight. Stays cooler.'] : hot ? ['hot', 'Hot afternoons', `About ${jpm} h of strong June afternoon sun on the ${DIRN(faces.find(nb => sunHours('2026-06-21', nb, 13, 19, .5) === jpm))} window.`] : warm ? ['warm', 'Warm', top && jpm < .75 ? 'Little afternoon sun, but it sits under the roof, which heats up in May and June.' : 'Some June afternoon sun.'] : ['cool', 'Comfortable', 'No harsh afternoon sun.'];
  if (hot) tips.add('Hot afternoon windows: add vertical fins, a jaali or wooden louvers, and a chhajja about 2 ft (600 mm) deep. Use light outside colours on that wall.');
  if (top) tips.add('Top-floor rooms: ask for roof insulation or a reflective white roof coat, and plant the terrace if you can.');
  if (!faces.length) tips.add('Inner rooms: a skylight or a light well over the courtyard brings daylight and pulls hot air up and out.');
  rows.push(`<tr><td>${f === 'G' ? 'Ground' : 'First'}</td><td>${esc(name)}</td><td data-l="Window faces ">${faces.length ? faces.map(DIRN).join(' + ') : '—'}</td><td class="n" data-l="Winter sun ">${faces.length ? win + ' h' : '—'}</td><td><span class="pill ${v[0]}">${v[1]}</span> <small>${v[2]}</small></td></tr>`); }));
 const tot = rows.length;
 $('suncard').innerHTML = `<h3>Sun and heat, room by room <small>Lucknow · ${{ 0: 'north', 90: 'east', 180: 'south', 270: 'west' }[st.face]}-facing plot</small></h3><p class="note">Side walls are usually shared with neighbours on plots like this, so sun reaches rooms through the front and back walls. Winter sun is direct sun on 21 December; afternoon heat is direct sun after 1 PM on 21 June.</p><div class="scroll"><table><thead><tr><th>Floor</th><th>Room</th><th>Window faces</th><th class="n">Winter sun</th><th>Summer heat</th></tr></thead><tbody>${rows.join('')}</tbody></table></div>${tips.size ? `<h4>How the design keeps it cool</h4><ul class="el">${[...tips].map(t => `<li>${t}</li>`).join('')}</ul>` : ''}`; }
let bCov = 0, bTxt = '';
function save() { try { localStorage.setItem('p2h3', JSON.stringify(st)); } catch (e) {} }
function budget(covered) { if (covered) bCov = covered; if (!bCov || !$('budget')) return; const t = TIER[st.tier] || TIER.pre, [a, b] = t.r, lo = bCov * a, hi = bCov * b;
 document.querySelectorAll('#tier button').forEach(x => x.setAttribute('aria-pressed', x.dataset.t === st.tier));
 $('tierd').textContent = t.d;
 $('btot').innerHTML = `<b>₹${lakh(lo)} – ${lakh(hi)}</b><span>${t.n} finish · ~${bCov.toLocaleString('en-IN')} sq ft covered × ${inr(a)} – ${inr(b).slice(1)} per sq ft</span>`; rollIn('btot');
 $('stages').innerHTML = STAGES.map(([n, pc, d]) => `<div class="stg"><div class="sh"><b>${n}</b><span>₹${lakh(lo * pc / 100)} – ${lakh(hi * pc / 100)}</span></div><div class="bar"><i style="width:${pc / .24}%"></i></div><small>${pc}% · ${d}</small></div>`).join('');
 $('lpct').value = st.lpct; $('lpctv').textContent = st.lpct + '%'; $('lrate').value = st.lrate;
 document.querySelectorAll('#lten button').forEach(x => x.setAttribute('aria-pressed', +x.dataset.y === st.lten));
 const Lo = lo * st.lpct / 100, Hi = hi * st.lpct / 100, e1 = emiOf(Lo, st.lrate, st.lten), e2 = emiOf(Hi, st.lrate, st.lten);
 $('emiout').innerHTML = st.lpct ? `<b>${inr(e1)} – ${inr(e2).slice(1)} a month</b><span>Loan ₹${lakh(Lo)} – ${lakh(Hi)} for ${st.lten} years at ${st.lrate}% · your own money ₹${lakh(lo - Lo)} – ${lakh(hi - Hi)}</span>` : `<b>No loan</b><span>You pay ₹${lakh(lo)} – ${lakh(hi)} yourself, stage by stage.</span>`; rollIn('emiout');
 $('btime').textContent = st.floors > 1 ? 'A G + 1 home usually takes about 9 to 12 months to build in Lucknow, plus a few weeks of pause in the monsoon. Pay your contractor stage by stage, not in advance.' : 'A ground-floor home usually takes about 6 to 8 months to build in Lucknow, plus a few weeks of pause in the monsoon. Pay your contractor stage by stage, not in advance.';
 bTxt = `${t.n} finish, ~${bCov} sq ft covered: approx ₹${lakh(lo)} – ${lakh(hi)} to build. EMI approx ${inr(e1)} – ${inr(e2).slice(1)} a month (${st.lpct}% loan, ${st.lten} yrs, ${st.lrate}%).`; }
function doBudget() { const face = { 0: 'North', 90: 'East', 180: 'South', 270: 'West' }[st.face];
 const msg = `Hello Aviral Infratech, I used the Plot-to-Home Simulator budget planner for a ${st.w}x${st.d} ft ${face} facing plot, ${st.floors > 1 ? 'G+1' : 'ground floor'}. ${bTxt} Please send me the stage-wise budget and talk to me about plots.`;
 window.open(`https://wa.me/${WA_INTL}?text=${encodeURIComponent(msg)}`, '_blank'); }
const leadDone = () => { try { return !!localStorage.getItem('p2hLead'); } catch (e) { return false; } };
const doAct = a => (ev({ share: 'share', budget: 'budget_whatsapp', video: 'video_made', brochure: 'brochure' }[a] || a), a === 'share' ? doShare() : a === 'budget' ? doBudget() : a === 'video' ? doVideo() : brochure());
const LEADTXT = { video: ['Get your 15-second home video', 'Make my video', 'Made reveal video'], budget: ['Get this budget on WhatsApp', 'Continue to WhatsApp', 'Asked for budget on WhatsApp'], share: ['Share your dream home', 'Continue to share on WhatsApp', 'Shared design on WhatsApp'], brochure: ['Get your design brochure', 'Download my brochure', 'Downloaded design brochure'] };
function gate(act) { leadNext = act; if (leadDone()) return doAct(act); const t = LEADTXT[act]; $('leadh').textContent = t[0]; $('lgo').textContent = t[1]; $('lerr').hidden = true; $('leadbox').hidden = false; setTimeout(() => $('lname').focus(), 50); }
on('share', 'click', () => gate('share'));
on('budgetwa', 'click', () => gate('budget'));
on('vidbtn', 'click', () => gate('video'));
on('tier', 'click', e => { const b = e.target.closest('button'); if (!b) return; st.tier = b.dataset.t; render(); });
on('lten', 'click', e => { const b = e.target.closest('button'); if (!b) return; st.lten = +b.dataset.y; budget(); save(); });
on('lpct', 'input', () => { st.lpct = +$('lpct').value; budget(); save(); });
on('lrate', 'change', () => { const v = +$('lrate').value; st.lrate = v >= 5 && v <= 15 ? Math.round(v * 100) / 100 : 8.5; budget(); save(); });
on('brochurebtn', 'click', () => gate('brochure'));
on('lcancel', 'click', () => { $('leadbox').hidden = true; });
$('leadbox').addEventListener('click', e => { if (e.target.id === 'leadbox') $('leadbox').hidden = true; });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('leadbox').hidden) $('leadbox').hidden = true; });
on('leadform', 'submit', e => { e.preventDefault(); const name = $('lname').value.trim(); let ph = $('lphone').value.replace(/\D/g, ''); if (ph.length === 12 && ph.startsWith('91')) ph = ph.slice(2); if (ph.length === 11 && ph.startsWith('0')) ph = ph.slice(1);
 const err = name.length < 2 ? 'Please enter your name.' : !/^[6-9]\d{9}$/.test(ph) ? 'Please enter a valid 10-digit mobile number.' : '';
 if (err) { $('lerr').textContent = err; $('lerr').hidden = false; return; }
 const W = st.w, D = st.d, beds = (shareTxt.match(/(\d+) BHK/) || [])[1] || '';
 const body = JSON.stringify({ src: 'aviral-connect', source: 'Plot-to-Home Simulator' + (REF ? ' | ' + REF : ''), name, phone: '91' + ph, keyword: `Simulator ${W}x${D}`, text: `${W}x${D} ft (${W * D} sq ft), ${beds} BHK, ${st.floors > 1 ? 'G+1' : 'G'}, ${(sty && sty.name) || st.style} look. Lives: ${$('lcity').value}. Build: ${$('lwhen').value}. ${LEADTXT[leadNext][2]}.` });
 ev('lead_form_submit', { action: leadNext });
 try { fetch(LEAD_HOOK, { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body, keepalive: true }).catch(() => {}); } catch (er) {}
 try { localStorage.setItem('p2hLead', '1'); } catch (er) {}
 $('leadbox').hidden = true; doAct(leadNext); });
on('bhk', 'click', e => { const b = e.target.closest('button'); if (!b) return; st.bhk = +b.dataset.n; render(); });
on('floors', 'click', e => { const b = e.target.closest('button'); if (!b) return; st.floors = +b.dataset.f; render(); });
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
for (const id of ['pw', 'pd']) on(id, 'change', () => { const w = +$('pw').value, d = +$('pd').value; if (w > 0 && d > 0) { st.w = clamp(Math.round(w), 15, 80); st.d = clamp(Math.round(d), 25, 125); if (st.w * st.d > 5000) st.d = Math.floor(5000 / st.w); $('pw').value = st.w; $('pd').value = st.d; render(); } });
on('face', 'change', () => { st.face = +$('face').value; render(); setSun(); });
on('vastu', 'change', () => { st.vastu = $('vastu').checked; render(); });
on('mir', 'change', () => { st.mir = $('mir').checked; render(); });
on('views', 'click', e => { const b = e.target.closest('button'); if (!b) return; if (!view && gl3d && b.dataset.v !== 'photo') { if (!b.dataset.w) { b.dataset.w = 1; toast('Loading the 3D home…'); ensure3D().then(ok => { delete b.dataset.w; if (ok) b.click(); else { gl3d = false; $('stage').classList.add('nogl'); b.click(); } }); } return; } if (!view && b.dataset.v !== 'photo') { const l = $('loading'); l.textContent = '3D view is not supported on this device or browser. Photos, floor plans and the budget still work.'; l.hidden = false; clearTimeout(l._t); l._t = setTimeout(() => { l.hidden = true; }, 4000); return; } if (view && view._rv) { view.revealEnd(true); revealOff(); } if (b.dataset.v !== st.view) { const S = $('stage'); S.classList.add('vx'); setTimeout(() => S.classList.remove('vx'), 140); } st.view = b.dataset.v;
 if (st.view !== 'walk') stopTour(); if (st.view === 'photo') { view && view.view === 'walk' && view.setView('ext'); } else if (!view) { /* no WebGL: the stage shows a note */ } else if (st.view === 'walk') { view.gateForce = null; view.setView('walk'); setTimeout(() => realView(rvRoom), 60); if (!walkStarted) { $('wstart').hidden = false; walkStarted = true; } else { view.canvas.focus({ preventScroll: true }); showHint(); } } else view.setView(st.view);
 if (st.view === 'ext' && !(() => { try { return localStorage.getItem('p2hRev'); } catch (e) { return 1; } })() && !matchMedia('(prefers-reduced-motion: reduce)').matches) setTimeout(() => revealRun(true), 350);
 syncControls(); drawLabels(); });
on('floorsel', 'click', e => { const b = e.target.closest('button'); if (!b || !view) return; st.floor = b.dataset.f; view.setFloor(st.floor); syncControls(); });
const step = d => { if (!stops.length) return; stopIx = (stopIx + d + stops.length) % stops.length; const o = stops[stopIx]; fadeTo(() => { view.teleport(o); view.applyCam(); view.dirty = true; }); };
function walkStops() { const fl = st.floors > 1 ? ['G', 'F'] : ['G']; return fl.flatMap(f => R[f].filter(o => !P.OPEN[o.t] && o.t !== 'stairs' && o.t !== 'porch' && o.w * o.d > 20)); }
function fillGoto() { $('goto').innerHTML = '<option value="">Go to room…</option><option value="street">Outside on the street (see the house)</option><option value="gate">Front gate</option>' + stops.map((o, i) => `<option value="${i}">${st.floors > 1 ? (o.f === 'G' ? 'Ground · ' : 'First · ') : ''}${esc(P.label(o, sty, st.floors))}</option>`).join(''); }
on('goto', 'change', () => { const i = $('goto').value; if (i === '') return; if (i === 'street') { view.goStreet(); $('goto').value = ''; $('goto').blur(); return; } if (i === 'gate') { view.spawnGate(); view.applyCam(); view.dirty = true; $('goto').value = ''; $('goto').blur(); return; } stopIx = +i; view.teleport(stops[stopIx]); $('goto').value = ''; $('goto').blur(); });
let hintT; function showHint() { const h = $('hint'); if (view && view.touring) { h.hidden = true; return; } h.hidden = false; h.textContent = coarse ? 'Left thumb: walk · Drag anywhere: look around · Walk into the stairs to go up' : 'Arrow keys or W A S D to walk · Space to jump · Shift to run · Click the view to look with the mouse · Walk into the stairs to go up · Esc frees the mouse'; clearTimeout(hintT); hintT = setTimeout(() => h.hidden = true, 5000); }
const coarse = matchMedia('(pointer: coarse)').matches;
let toastT; function toast(t) { const el = $('toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('on'), 2600); }
function drawMini() { const c = $('mini'); if (!view || !view.pl || st.view !== 'walk') return; const g = c.getContext('2d'), n = c.width, W = st.w, D = st.d, s = (n - 16) / Math.max(W, D), ox = (n - W * s) / 2, oy = (n - D * s) / 2, FM = P.FM;
 const lvl = view.pl.lvl === 'R' ? 'R' : view.pl.lvl, list = lvl === 'R' ? [] : R[lvl];
 g.clearRect(0, 0, n, n); g.fillStyle = '#0b1f19cc'; g.fillRect(0, 0, n, n); g.strokeStyle = '#ffffff55'; g.strokeRect(ox, oy, W * s, D * s);
 const Y = y => oy + (D - FM - y) * s; // plot y from the building front, road at the bottom
 for (const o of list) { const on = view.room && view.room.id === o.id; g.fillStyle = on ? '#c9a24a' : P.OPEN[o.t] ? '#2c4a3f' : '#e9e1cf'; g.fillRect(ox + o.x * s + .5, Y(o.y + o.d) + .5, o.w * s - 1, o.d * s - 1); }
 if (lvl === 'R') { g.fillStyle = '#cfc6b4'; g.fillRect(ox, Y(D - FM), W * s, (D - FM) * s); }
 const [px, py] = view.plot(view.pl.x, view.pl.z), X0 = ox + px * s, Y0 = Y(py), a = view.pl.yaw;
 g.fillStyle = '#c9a24a55'; g.beginPath(); g.moveTo(X0, Y0); g.arc(X0, Y0, 26, -Math.PI / 2 - a - .5, -Math.PI / 2 - a + .5); g.closePath(); g.fill();
 g.fillStyle = '#ff5a36'; g.beginPath(); g.arc(X0, Y0, 4.5, 0, Math.PI * 2); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 1.5; g.stroke();
 g.fillStyle = '#fff'; g.font = '600 11px Manrope,sans-serif'; g.fillText(lvl === 'G' ? 'Ground floor' : lvl === 'F' ? 'First floor' : 'Roof', 8, 14); }
// joystick
(() => { const j = $('joy'), k = $('knob'); let id = null, c0;
 const set = (x, y) => { const m = Math.hypot(x, y), R2 = 46; if (m > R2) { x *= R2 / m; y *= R2 / m; } k.style.transform = `translate(${x}px,${y}px)`; if (view) { view.joy.x = x / R2; view.joy.y = y / R2; } };
 j.addEventListener('pointerdown', e => { id = e.pointerId; const r = j.getBoundingClientRect(); c0 = [r.left + r.width / 2, r.top + r.height / 2]; j.setPointerCapture(id); set(e.clientX - c0[0], e.clientY - c0[1]); e.preventDefault(); });
 j.addEventListener('pointermove', e => { if (e.pointerId === id) set(e.clientX - c0[0], e.clientY - c0[1]); });
 const end = e => { if (e.pointerId !== id) return; id = null; set(0, 0); }; j.addEventListener('pointerup', end); j.addEventListener('pointercancel', end); })();



/* Real view (walk): show the room's HD photo and pan inside it as you turn */
let rvOn = (() => { try { return localStorage.getItem('p2hRV') !== '0'; } catch (e) { return true; } })(), rvRoom = null, rvYaw0 = 0, rvPit0 = 0, rvX = 0, rvY = 0;
$('rvtog').setAttribute('aria-pressed', rvOn);
const RVN = { living: 'living room', kitchen: 'kitchen', bed: 'bedroom', dining: 'dining area', bath: 'bathroom', pooja: 'pooja room', study: 'study' };
const SHOT = { living: 'living', lounge: 'living', kitchen: 'kitchen', mbed: 'bed', bed: 'bed', dining: 'dining', toilet: 'bath', bath: 'bath', pooja: 'pooja', study: 'study' };
function shotOf(o) { return o ? SHOT[o.t] || null : null; }
function realView(o) { rvRoom = o || null; const rv = $('rv'); if (!rv || !view) return;
 const sh = shotOf(o), pk = P.photoKey(st.w, st.d);
 const src = rvOn && st.view === 'walk' && sh && has(st.style, pk, sh) ? img(st.style, pk, 0, sh) : null;
 if (src) { const im = $('rvimg'); if (!im.src.endsWith(src)) { rv.classList.remove('on'); const n = new Image(); n.onload = () => { im.src = src; $('rvbg').src = src.replace('img/', 'img/t-'); if (rvRoom === o) rv.classList.add('on'); }; n.src = src; } else rv.classList.add('on');
  rvYaw0 = view.pl ? view.pl.yaw : 0; rvPit0 = view.pl ? view.pl.pitch : 0; rvX = rvY = 0;
  $('rvcap').innerHTML = `<b>${esc(o.name || P.label(o, sty, st.floors))}</b><span>${o.w ? `${Math.round(o.w)} × ${Math.round(o.d)} ft · ` : ''}${esc(sty.name)} · ${AV.has(`${imgName(st.style, pk, sh)}-360`) && window.WebGLRenderingContext ? '360° AI photo · drag to look around' : 'AI-made photo'}</span>`; $('realph').hidden = true; }
 else rv.classList.remove('on');
 rvPano(src ? `${imgName(st.style, pk, sh)}-360` : null, o);
 $('walkui').classList.toggle('rvon', !!src); $('stage').classList.toggle('rvshow', !!src); }
/* 360 room photo: when img/<name>-360.jpg exists the room photo becomes a panorama you can drag (Pannellum, MIT, loaded only when needed) */
let pano = null, panoName = null, panoLib = null;
function panoOff() { if (pano) { try { pano.destroy(); } catch (e) {} pano = null; } panoName = null; $('rv').classList.remove('pano'); $('stage').classList.remove('pano360'); }
function rvPano(name, o) { const rv = $('rv'); if (!name || !AV.has(name) || !window.WebGLRenderingContext) return panoOff(); if (panoName === name) return; panoOff(); panoName = name; rv.classList.add('pano');
 panoLib = panoLib || new Promise((ok, no) => { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'pannellum.css'; document.head.appendChild(l); const s = document.createElement('script'); s.src = 'pannellum.js'; s.onload = ok; s.onerror = no; document.head.appendChild(s); });
 panoLib.then(() => { if (panoName !== name || !window.pannellum) return; const S = $('stage'), tall = S.clientHeight > S.clientWidth;
  pano = pannellum.viewer('rvpano', { type: 'equirectangular', panorama: `img/${name}.jpg`, autoLoad: true, showControls: false, compass: false, mouseZoom: false, keyboardZoom: false, disableKeyboardCtrl: true, hfov: tall ? 72 : 100, minHfov: 50, maxHfov: tall ? 80 : 105, minPitch: -62, maxPitch: 62, autoRotate: -2.5, autoRotateInactivityDelay: 6000, friction: .12, strings: { loadingLabel: '' } });
  pano.on('load', () => { if (panoName !== name) return; rv.classList.add('on'); $('stage').classList.add('pano360'); pano.resize(); });
  pano.on('error', panoOff); }).catch(() => { panoLib = null; panoOff(); }); }
function rvPan() { const rv = $('rv'); if (!rv || !rv.classList.contains('on') || rv.classList.contains('pano') || !view || !view.pl) return; const S = $('stage'), w = S.clientWidth, h = S.clientHeight;
 let dy = view.pl.yaw - rvYaw0; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); const dp = view.pl.pitch - rvPit0, cl = (v, m) => Math.max(-m, Math.min(m, v));
 const pm = w < h ? 0 : .045, tx = cl(dy * w * .3, w * pm), ty = cl(dp * h * .3, h * pm); rvX += (tx - rvX) * .35; rvY += (ty - rvY) * .35;
 $('rvimg').style.transform = `translate(calc(-50% + ${rvX.toFixed(1)}px), calc(-50% + ${rvY.toFixed(1)}px))`; if (Math.abs(tx - rvX) > .5 || Math.abs(ty - rvY) > .5) view.dirty = true; }
/* in the walk: open the AI HD photo of the room you are standing in */
let realShot = null;
function realBtn(o) { const b = $('realph'); const sh = shotOf(o);
 const pk = P.photoKey(st.w, st.d); realShot = sh && has(st.style, pk, sh) ? img(st.style, pk, 0, sh) : null; if (o && o.t === 'street') realShot = img(st.style, pk, 0, 'out'); b.hidden = !realShot; if (realShot) b.textContent = o && o.t === 'street' ? '📷 See the house as an HD photo' : `📷 See this ${RVN[sh]} as an HD photo`; }
const gateClick = () => { if (!view) return; view.gateForce = !((view.gateT || 0) > .5); view.dirty = true; };

on('rvtog', 'click', () => { rvOn = !rvOn; try { localStorage.setItem('p2hRV', rvOn ? '1' : '0'); } catch (e) {} $('rvtog').setAttribute('aria-pressed', rvOn); if (!rvOn) realBtn(rvRoom); realView(rvRoom); });
on('realph', 'click', () => { if (!realShot) return; if (document.pointerLockElement) document.exitPointerLock(); $('shot').src = realShot; $('shotbox').hidden = false; });
/* ---------- start cover + auto tour ---------- */
/* phone: the walk opens full-screen like a game, with joystick + jump */
const immQ = () => window._immq || (window._immq = matchMedia('(pointer:coarse), (max-width:760px)'));
function immMode() { const on = st.view === 'walk' && immQ().matches, S = $('stage'), was = S.classList.contains('imm'); S.classList.toggle('imm', on); document.body.classList.toggle('noscroll', on);
 $('prev').textContent = on ? '◀' : '◀ Room'; $('next').textContent = on ? '▶' : 'Room ▶';
 if (on) $('wstart').querySelector('span').innerHTML = 'Left thumb: joystick to walk · Right thumb: drag to look<br>Tap JUMP to jump · walk into the stairs to go up';
 if (on !== was && view) requestAnimationFrame(() => view.resize()); }
immQ().addEventListener && immQ().addEventListener('change', () => immMode());
function startWalk() { $('wstart').hidden = true; view.canvas.focus({ preventScroll: true }); showHint(); }
on('wstart', 'click', startWalk);
on('immx', 'click', () => { const b = document.querySelector('#views [data-v=ext]'); b && b.click(); });
$('jumpbtn').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); view && view.jump(); if ($('wstart') && !$('wstart').hidden) startWalk(); });
function fadeTo(fn) { const f = $('fade'); f.classList.add('on'); setTimeout(() => { fn(); f.classList.remove('on'); }, 300); }
function stopTour() { if (!view || !view.touring) return; view.touring = false; clearTimeout(tourT); cancelAnimationFrame(panRAF); $('autotour').setAttribute('aria-pressed', 'false'); $('autotour').textContent = '▶ Auto tour'; }
function tourStep() { if (!view.touring || !stops.length) return; stopIx = (stopIx + 1) % stops.length; const o = stops[stopIx];
 fadeTo(() => { view.teleport(o); const y0 = view.pl.yaw, t0 = performance.now(); const pan = () => { if (!view.touring) return; const t = (performance.now() - t0) / 4200; view.pl.yaw = y0 - .55 + 1.1 * Math.min(1, t); view.dirty = true; view.applyCam(); if (t < 1) panRAF = requestAnimationFrame(pan); }; cancelAnimationFrame(panRAF); panRAF = requestAnimationFrame(pan); });
 tourT = setTimeout(tourStep, 4600); }
on('autotour', 'click', () => { if (!view) return; if (view.touring) return stopTour(); $('wstart').hidden = true; $('hint').hidden = true; view.touring = true; view.stopTour = stopTour; $('autotour').setAttribute('aria-pressed', 'true'); $('autotour').textContent = '■ Stop tour'; stopIx = -1; tourStep(); });
on('next', 'click', () => step(1)); on('prev', 'click', () => step(-1));
on('furn', 'click', () => { st.furn = !st.furn; view && view.setFurn(st.furn); syncControls(); });
on('spin', 'click', () => { st.spin = !st.spin; view && view.setSpin(st.spin); syncControls(); });
const WX = { heat: ['summer', 13.5, 'June afternoon in Lucknow, often 45°C outside: see which walls take the sun'], rain: ['monsoon', 16, 'Monsoon rain: the house in a heavy Lucknow shower'], fog: ['winter', 8, 'December morning fog'], clear: [null, null, 'Clear sky'] };
on('weather', 'click', e => { const b = e.target.closest('button'); if (!b || !view) return; st.weather = b.dataset.w; const x = WX[st.weather]; if (x[0]) { st.season = x[0]; st.hours = x[1]; $('time').value = st.hours; }
 view.setWeather(st.weather); setSun(); syncControls(); toast(x[2]); });
on('seasons', 'click', e => { const b = e.target.closest('button'); if (!b) return; st.season = b.dataset.s; setSun(); syncControls(); });
on('time', 'input', () => { st.hours = +$('time').value; setSun(); });
let playT = null;
on('playday', 'click', () => { if (playT) { clearInterval(playT); playT = null; $('playday').textContent = 'Play the day'; return; }
 $('playday').textContent = 'Pause'; st.hours = st.hours >= 19 ? 6 : st.hours;
 playT = setInterval(() => { st.hours = Math.round((st.hours + .1) * 100) / 100; if (st.hours > 19.5) { st.hours = 19.5; clearInterval(playT); playT = null; $('playday').textContent = 'Play the day'; } $('time').value = st.hours; setSun(); }, 60); });
on('phtabs', 'click', e => { const b = e.target.closest('button'); if (!b) return; st.shot = b.dataset.sh; render(false); });
on('phsave', 'click', () => { $('shot').src = $('photo').src; $('shotbox').hidden = false; });
on('snap', 'click', () => { if (!view) return; if (document.pointerLockElement) document.exitPointerLock(); const url = view.snapshot(Math.min(3, (devicePixelRatio || 1) * 2)); $('shot').src = url; $('shotbox').hidden = false; });
const shotOff = () => { $('shotbox').hidden = true; }; on('shotclose', 'click', shotOff); on('shotx', 'click', shotOff); $('shotbox').addEventListener('click', e => { if (e.target.id === 'shotbox') shotOff(); }); addEventListener('keydown', e => { if (e.key === 'Escape' && !$('shotbox').hidden) shotOff(); });
on('full', 'click', () => { const el = $('stage'); try { if (document.fullscreenElement) document.exitFullscreen(); else (el.requestFullscreen || el.webkitRequestFullscreen).call(el).catch(() => {}); } catch (e) {} });
on('plans', 'click', e => { const g = e.target.closest('.rm'); if (g && !view && gl3d) { toast('Loading the 3D home…'); const id = g.dataset.id; ensure3D().then(ok => { const n = ok && [...document.querySelectorAll('#plans .rm')].find(x => x.dataset.id === id); if (n) n.dispatchEvent(new MouseEvent('click', { bubbles: true })); }); return; } if (!g || !view) return; const o = [...R.G, ...R.F].find(r => r.id === g.dataset.id); if (!o) return; st.view = 'inside'; st.floor = o.f; view.focusRoom(o); syncControls(); drawLabels(); $('stage').scrollIntoView({ behavior: 'smooth', block: 'center' }); });
on('plans', 'keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.target.closest('.rm')?.dispatchEvent(new MouseEvent('click', { bubbles: true })); } });
on('play', 'click', speak); on('stop', 'click', voStop); on('guidebtn', 'click', () => { $('guidebtn').classList.remove('new'); if ($('vtour').hidden) $('guidepill').hidden = !$('guidepill').hidden; }); on('guidego', 'click', () => guideRun(0));
document.querySelectorAll('[data-glang]').forEach(b => b.addEventListener('click', () => { const was = !$('vtour').hidden; setLang(b.dataset.glang); if (was) guideRun(gStep); }));
setLang(gLang); on('guidex', 'click', () => { $('guidepill').hidden = true; try { localStorage.setItem('p2hGuide', '1'); } catch (e) {} }); on('vtourx', 'click', tourEnd);
try { if (!localStorage.getItem('p2hGuide')) $('guidebtn').classList.add('new'); } catch (e) {}
// hover / tap info on the 3D model
const tip = $('tip');
function showTip(ev) { if (!view) return; const o = view.roomAt(ev.clientX, ev.clientY); if (!o || st.view === 'ext' || st.view === 'walk') { tip.hidden = true; view.highlight(null); return; }
 const r = $('stage').getBoundingClientRect(); tip.hidden = false; tip.style.left = (ev.clientX - r.left) + 'px'; tip.style.top = (ev.clientY - r.top) + 'px';
 tip.innerHTML = `<b>${esc(P.label(o, sty, st.floors))}</b>${P.ftin(o.w)} × ${P.ftin(o.d)} · ${Math.round(o.w * o.d)} sq ft`; view.highlight(o); }
on('gl', 'pointermove', e => { if (e.pointerType === 'mouse') showTip(e); });
on('gl', 'click', showTip);

/* ---------- boot ---------- */
try { loadVoices(); speechSynthesis.onvoiceschanged = loadVoices; } catch (e) {}
/* The 3D engine (three.js, scene, walk: about 220 KB zipped and seconds of phone CPU) loads only when a 3D view is first opened, so the photo page is fast. */
let gl3d = false, p3d = null; try { const t = document.createElement('canvas'); gl3d = !!(t.getContext('webgl2') || t.getContext('webgl')); } catch (e) {}
if (!gl3d) $('stage').classList.add('nogl');
function ensure3D() { if (view) return Promise.resolve(true); if (!gl3d) return Promise.resolve(false); if (p3d) return p3d;
 const ld = u => new Promise((ok, no) => { const e = document.createElement('script'); e.src = u; e.onload = ok; e.onerror = no; document.head.appendChild(e); });
 return p3d = ['three.min.js', 'OrbitControls.js', 'BufferGeometryUtils.js', 'post.js', 'scene.js', 'walk.js'].reduce((p, u) => p.then(() => ld(u)), Promise.resolve()).then(() => { const c = $('gl');
 view = new HouseView(c); view.onRender = () => { drawLabels(); drawMini(); rvPan(); }; view.walkInit(); view.onGate = open => { if (st.view === 'walk' && open) toast('Gate open · welcome home'); }; view.onRoom = (o, lvl) => { realBtn(o); realView(o); if (!o) return; const nm = o.name || P.label(o, sty, st.floors); toast(o.w ? `${nm} · ${P.ftin(o.w)} × ${P.ftin(o.d)}` : nm); }; view.onToast = toast; view.onRevealCancel = () => revealOff(); view.onLock = l => { $('hint').hidden = l; }; view.spin = st.spin; view.furn = st.furn; view.floorSel = st.floor;
  render(); setSun(); let q = null; try { q = localStorage.getItem('p2hQ'); } catch (e) {} qSet(q || (matchMedia('(pointer:coarse)').matches ? 'fast' : 'hd')); return true;
 }).catch(e => { console.warn(e); view = null; p3d = null; return false; }); }
/* warm up as soon as a finger or the mouse goes near the view tabs */
['pointerenter', 'touchstart', 'focusin'].forEach(n => $('views').addEventListener(n, () => { ensure3D(); }, { passive: true, once: true }));
render(); setSun();
$('loading').hidden = true;

/* "Stand on my plot": the home rises on the empty plot, then evening lights come on */
let rvH0 = null, rvEve = 18.5;
function revealRun(auto) { if (!view) return; try { localStorage.setItem('p2hRev', '1'); } catch (e) {} ['rv1', 'rv2', 'rv3f', 'rv3g', 'rv4', 'rv5'].forEach(k => { try { fetch('voice/' + k + '.mp3'); } catch (e) {} });
 if (st.view !== 'ext') { const b = document.querySelector('#views [data-v=ext]'); if (b) b.click(); }
 view.view = 'ext'; view.applyView(true); rvH0 = st.hours; rvEve = 18.5; try { const dt = SEASONS[st.season][0]; for (let h = 16; h < 20; h += .05) if (window.P2Hsun(dt, h).alt < 1.5) { rvEve = Math.round((h + .2) * 100) / 100; break; } } catch (e) {} const S = $('stage'); S.classList.add('revealing'); $('rvl').hidden = false;
 const W = st.w, D = st.d, fl = st.floors > 1, L = [
  [`Yeh aapka plot hai · ${W} × ${D} ft`, `${W * D} sq ft of open land, Lucknow`],
  ['Neev aur deewarein uth rahi hain', 'Walls rise to the exact room sizes of your plan'],
  [fl ? 'Pehli manzil aur chhat' : 'Ab chhat', fl ? 'First floor and roof' : 'The roof goes on'],
  ['Shaam ho gayi. Aapka ghar roshan hai.', 'Evening lights on your future home'],
  ['Welcome home', 'Tap Walk inside to step through the gate']];
 let lastV = -1; const show = i => { const p = $('rvltxt'); p.classList.remove('on'); setTimeout(() => { p.textContent = L[i][0]; $('rvlsub').textContent = L[i][1]; p.classList.add('on'); }, 180);
  if (i < 5 && i !== lastV) { lastV = i; const rk = ['rv1', 'rv2', fl ? 'rv3f' : 'rv3g', 'rv4', 'rv5'][i]; voPlay([[rk, L[i][0].replace(/ · .*/, ''), null]]); } };
 view.reveal({ onStep: i => show(Math.min(i, 4)), onSun: k => { st.hours = Math.round((rvH0 + (rvEve - rvH0) * k) * 100) / 100; $('time').value = st.hours; setSun(); },
  onDone: () => { show(4); setTimeout(revealOff, 2600); } }); }
function revealOff() { $('stage').classList.remove('revealing'); $('rvl').hidden = true; $('rvltxt').classList.remove('on'); }
on('revealbtn', 'click', () => revealRun(false));
const QN = { fast: 'Fast', hd: 'HD', ultra: 'Ultra' }, QT = { fast: 'Fast mode · smoothest on older phones', hd: 'HD · soft shadows and glowing lights', ultra: 'Ultra · sharpest picture, big soft shadows' };
const qSet = (q, say) => { if (!view) return; q = QN[q] ? q : 'hd'; view.setQuality(q); $('cine').innerHTML = `✦ Quality: <b>${QN[q]}</b>`; $('cine').setAttribute('aria-pressed', q !== 'fast'); $('cine').dataset.q = q; try { localStorage.setItem('p2hQ', q); } catch (e) {} if (say) toast(QT[q]); };
on('cine', 'click', () => { const o = ['fast', 'hd', 'ultra'], q = o[(o.indexOf($('cine').dataset.q || 'hd') + 1) % 3]; qSet(q, true); });


/* "Find my home in 20 seconds": family needs -> plot size, BHK, floors, Vastu */
on('quizbtn', 'click', () => { $('quizbox').hidden = false; });
on('quizx', 'click', () => { $('quizbox').hidden = true; });
on('quizbox', 'click', e => { if (e.target.id === 'quizbox') $('quizbox').hidden = true; });
document.querySelectorAll('#quizform .qopt').forEach(g => g.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; g.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); }));
on('quizform', 'submit', e => { e.preventDefault(); const q = k => { const b = document.querySelector(`#quizform [data-q=${k}] [aria-pressed=true]`); return b ? b.dataset.v : ''; };
 const ppl = +q('ppl'), eld = q('eld') === '1', wfh = q('wfh') === '1', car = +q('car'), vas = q('vas') === '1', mine = q('plot') === 'mine';
 let beds = ppl <= 2 ? 2 : ppl <= 4 ? 3 : ppl <= 6 ? 4 : 5; if (eld && ppl <= 4) beds++; const why = [];
 why.push(`${ppl <= 2 ? '1–2' : ppl <= 4 ? '3–4' : ppl <= 6 ? '5–6' : '7+'} people: ${beds} bedrooms${eld ? ', including one for elders' : ''}`);
 let key = P.nearest(st.w, st.d);
 if (!mine) { const hasStudy = k => P.rooms(k, P.T[k].w, P.T[k].d, false).F.some(o => o.t === 'study'), fits = k => { const r = P.bhkRange(k, P.T[k].w, P.T[k].d, 2); return r.max >= beds && (car < 2 || P.T[k].w >= 30) && (!wfh || (hasStudy(k) && r.def >= beds)); }; key = P.SIZES.find(fits) || P.ALL.find(fits) || 1600; st.w = P.T[key].w; st.d = P.T[key].d; why.push(`Smallest plot that fits it well: ${st.w} × ${st.d} ft (${st.w * st.d} sq ft)`); }
 const rg = P.bhkRange(key, st.w, st.d, 2); if (beds > rg.max) why.push(`Your plot fits up to ${rg.max} BHK, so we show ${rg.max} BHK`);
 st.floors = 2; st.bhk = Math.min(beds, rg.max); st.vastu = vas; if (vas) why.push('Best-Vastu plan switched on');
 if (eld) why.push('Elders: the master bedroom and a toilet are on the ground floor, no stairs needed');

 if (car) why.push(car > 1 ? 'Two cars: plot at least 30 ft wide for a wider parking bay' : 'Covered parking for one car inside the gate');
 $('quizbox').hidden = true; render(); syncControls(); if (view) setSun(); if (wfh) why.push((R.F || []).some(o => o.t === 'study') && st.floors > 1 ? 'Work from home: the study upstairs is your quiet office' : 'Work from home: this plot has no spare room for a study; try a bigger size'); 
 $('quizres').innerHTML = `<b>Suggested for your family: ${st.bhk} BHK, G + 1</b><br>${why.filter(Boolean).map(esc).join('<br>')}`; $('quizres').hidden = false;
 toast(`Your home: ${st.bhk} BHK on ${st.w} × ${st.d} ft`); $('stage').scrollIntoView({ behavior: 'smooth', block: 'center' }); });
/* intro: the camera glides in to the house on first load */
if (view && st.view === 'ext' && !matchMedia('(prefers-reduced-motion: reduce)').matches) { const p1 = view.cam.position.clone(), q1 = view.ctl.target.clone(), d = p1.clone().sub(q1); view.cam.position.copy(q1.clone().add(d.multiplyScalar(2.1)).add(new THREE.Vector3(0, 40, 0))); view.dirty = true; setTimeout(() => view.fly(p1, q1, 2200), 250); }
/* little touches: soft tap feedback on phones */
document.addEventListener('click', e => { if (e.target.closest('.panel button, #views button, #phtabs button') && navigator.vibrate && matchMedia('(pointer:coarse)').matches) try { navigator.vibrate(8); } catch (er) {} });
// Clean layout (20 Dec): one tab at a time below the picture, extra tools and share actions behind one button each.
function showTab(t) { document.querySelectorAll('#explore .pane').forEach(p => { p.hidden = p.dataset.p !== t; }); document.querySelectorAll('#tabs button').forEach(b => b.setAttribute('aria-selected', b.dataset.t === t)); }
function tabOf(el) { const p = el && el.closest && el.closest('.pane'); if (p && p.hidden) showTab(p.dataset.p); const d = el && el.closest && el.closest('details'); if (d) d.open = true; }
on('tabs', 'click', e => { const b = e.target.closest('button'); if (b) { showTab(b.dataset.t); ev('tab', { tab: b.dataset.t }); } });
// The voice guide and "tap a room" jump to parts of the page: open the right tab first.
{ const siv = Element.prototype.scrollIntoView; Element.prototype.scrollIntoView = function () { tabOf(this); return siv.apply(this, arguments); }; }
document.addEventListener('click', e => { const l = e.target.closest && e.target.closest('a[href^="#"]'); if (l && l.hash.length > 1) tabOf(document.querySelector(l.hash)); });
on('morebtn', 'click', () => { const o = $('tools').classList.toggle('open'); $('stage').classList.toggle('toolsopen', o); $('morebtn').setAttribute('aria-expanded', o); $('morebtn').textContent = o ? 'Less' : 'More'; });
on('morecta', 'click', () => { const c = $('cta3'); c.hidden = !c.hidden; $('morecta').setAttribute('aria-expanded', !c.hidden); });
function moreSum() { const f = $('face'); $('moresum').textContent = `${st.w} × ${st.d} ft · ${f.options[f.selectedIndex].text} road${$('vastu').checked ? ' · Vastu' : ''}`; }
['pw', 'pd', 'face', 'vastu', 'mir'].forEach(id => on(id, 'change', () => setTimeout(moreSum, 0))); on('sizes', 'click', () => setTimeout(moreSum, 0)); setTimeout(moreSum, 0);
on('copylink', 'click', async () => { const base = /(^|\.)aviralinfratech\.com$/.test(location.hostname) ? location.origin + location.pathname : 'https://aviralinfratech.com/plot-to-home/';
 const u = `${base}?size=${st.w}x${st.d}&look=${st.style}${st.bhk ? '&bhk=' + st.bhk : ''}&utm_source=share_link`; ev('copy_link');
 try { await navigator.clipboard.writeText(u); toast('Link copied. Paste it in WhatsApp for your family.'); } catch (e) { const t = document.createElement('textarea'); t.value = u; document.body.appendChild(t); t.select(); let ok = false; try { ok = document.execCommand('copy'); } catch (e2) {} t.remove(); toast(ok ? 'Link copied. Paste it in WhatsApp for your family.' : u); } });
}
