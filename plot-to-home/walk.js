/* Plot-to-Home Simulator: game-style first-person walk (desktop: click + WASD + mouse; phone: joystick + drag). Units are feet. */
(function () {
const P = window.P2H, HV = window.HouseView.prototype;
const PL = 1.5, FH = 10.5, EYE = 5.3, RAD = .72, FRAD = 1.05, SPEED = 5.2;
HV.walkInit = function () {
 if (this._walkInit) return; this._walkInit = true;
 const c = this.canvas; this.keys = {}; this.joy = { x: 0, y: 0 }; this.lookV = { x: 0, y: 0 };
 this.fill = new THREE.PointLight('#ffe2b8', 0, 34, 2); this.scene.add(this.fill);
 const typing = () => /INPUT|SELECT|TEXTAREA/.test((document.activeElement || {}).tagName || '');
 // e.code = physical key (works with Caps Lock / other layouts). Taps are held for at least 160 ms so a quick press still moves you.
 const MAP = { KeyW: 'w', KeyA: 'a', KeyS: 's', KeyD: 'd', ArrowUp: 'arrowup', ArrowDown: 'arrowdown', ArrowLeft: 'arrowleft', ArrowRight: 'arrowright', ShiftLeft: 'shift', ShiftRight: 'shift', KeyQ: 'q', KeyE: 'e', Space: 'space' };
 this.tapT = {};
 addEventListener('keydown', e => { if (this.view !== 'walk' || typing() || e.ctrlKey || e.metaKey || e.altKey) return; const k = MAP[e.code]; if (!k) return;
  e.preventDefault(); if (document.activeElement && document.activeElement.tagName === 'BUTTON') document.activeElement.blur();
  if (this.touring) this.stopTour && this.stopTour();
  if (k === 'space') { if (!e.repeat) this.jump(); return; }
  this.keys[k] = true; this.tapT[k] = performance.now() + 160; this.onKey && this.onKey(); });
 addEventListener('keyup', e => { const k = MAP[e.code]; if (k) this.keys[k] = false; });
 c.setAttribute('tabindex', '0'); c.addEventListener('pointerdown', () => { if (this.view === 'walk') c.focus({ preventScroll: true }); });
 const reset = () => { this.keys = {}; this.tapT = {}; this.joy.x = this.joy.y = 0; this.vf = this.vr = 0; this.lq = null; }; addEventListener('blur', reset); document.addEventListener('visibilitychange', reset);
 c.addEventListener('click', e => { if (this.view === 'walk' && e.pointerType !== 'touch' && !this.mobile && c.requestPointerLock && document.pointerLockElement !== c) { try { const p = c.requestPointerLock(); p && p.catch && p.catch(() => {}); } catch (er) {} } });
 document.addEventListener('pointerlockchange', () => { this.locked = document.pointerLockElement === c; this.onLock && this.onLock(this.locked); });
 addEventListener('mousemove', e => { if (this.view === 'walk' && this.locked) this.look(e.movementX, e.movementY, .0024); });
 const drags = {};
 c.addEventListener('pointerdown', e => { if (this.view !== 'walk' || this.locked) return; drags[e.pointerId] = [e.clientX, e.clientY]; try { c.setPointerCapture(e.pointerId); } catch (er) {} });
 c.addEventListener('pointermove', e => { const d = drags[e.pointerId]; if (!d || this.view !== 'walk') return; this.look(e.clientX - d[0], e.clientY - d[1], e.pointerType === 'touch' ? .006 : .004, e.pointerType === 'touch'); d[0] = e.clientX; d[1] = e.clientY; });
 const up = e => { delete drags[e.pointerId]; }; c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
};
HV.look = function (dx, dy, k, soft) { const p = this.pl; if (!p || this.anim) return; if (soft) { const q = this.lq || (this.lq = { x: 0, y: 0 }); q.x += dx * k; q.y += dy * k; this.dirty = true; return; } p.yaw -= dx * k; p.pitch = Math.max(-1.25, Math.min(1.25, p.pitch - dy * k)); this.dirty = true; };
HV.lvlY = function (lvl) { return lvl === 'G' ? PL : PL + FH; };
HV.xz = function (px, py) { const { W, D } = this.dims; return [px - W / 2, D / 2 - P.FM - py]; };
HV.plot = function (x, z) { const { W, D } = this.dims; return [x + W / 2, D / 2 - P.FM - z]; };
HV.walkEnter = function () {
 this.walkInit(); this.ctl.enabled = false; this.ctl.autoRotate = false;
 if (!this.pl || this.pl.dimsKey !== this.dimsKey()) this.spawnIn();
 this.fill.intensity = .55; this.last = performance.now(); this.applyCam(); this.dirty = true;
};
HV.walkExit = function () { if (document.pointerLockElement === this.canvas) document.exitPointerLock(); if (this.fill) this.fill.intensity = 0; this.anim = null; };
HV.dimsKey = function () { const d = this.dims; return [d.W, d.D, d.floors, this.st && this.st.mir, this.st && this.st.style].join('|'); };
HV.spawnIn = function () { const L = this.floorsList('G'), o = L.find(r => r.t === 'living') || L.find(r => !P.OPEN[r.t] && r.t !== 'porch' && r.t !== 'stairs'); this.pl = this.pl || { lvl: 'G' }; this.pl.dimsKey = this.dimsKey(); if (o) { const r = this.freeIn(o, 'G'); if (r) { Object.assign(this.pl, { x: r[0], z: r[1], y: PL, yaw: 0, pitch: -.03, lvl: 'G' }); this.anim = null; this.room = null; this.roomCheck(true); return; } } this.spawnGate(); };
HV.spawnGate = function () { const d = this.doorWorld || new THREE.Vector3(); this.pl = { x: this.gateX0 != null ? this.gateX0 : Math.max(-this.dims.W / 2 + 1.5, Math.min(this.dims.W / 2 - 1.5, d.x)), z: this.dims.D / 2 + 9, y: this.groundY(0, this.dims.D / 2 + 9, 'G'), yaw: 0, pitch: .03, lvl: 'G', dimsKey: this.dimsKey() }; this.room = null; this.roomCheck(true); };
HV.floorsList = function (lvl) { return lvl === 'R' ? [] : (this.R[lvl] || []); };
HV.blocked = function (x, z, lvl) {
 const { W, D } = this.dims, bd = D - P.FM;
 const fz = D / 2 - .3, outZ = lvl === 'G' && z > fz - RAD - .35;
 if (outZ) { // front wall line and the street outside: pass only through an open gate or the pedestrian gap
  if (z > D / 2 + 34 || Math.abs(x) > W / 2 + 60) return 'wall';
  if (Math.abs(z - fz) < RAD + .35 && !this.inGap(x)) return 'wall';
  if (z < fz && (x < -W / 2 + RAD || x > W / 2 - RAD)) return 'wall';
  if (z >= fz) return null;
 } else if (x < -W / 2 + RAD || x > W / 2 - RAD || z > D / 2 - RAD - .3 || z < D / 2 - P.FM - bd + RAD) return 'wall';
 if (lvl === 'R') { const s = this.stairR; if (s) { const [x0, z1] = this.xz(s.x, s.y), [x1, z0] = this.xz(s.x + s.w, s.y + s.d); if (x > x0 + .5 && x < x1 - .5 && z > z0 + .5 && z < z1 - .5) return 'stairs'; } return null; }
 const sets = [this.cols[lvl] || []]; if (this.furn) sets.push(this.cols['furn' + lvl] || []);
 for (let li = 0; li < sets.length; li++) for (const r of sets[li]) { const rr = li ? FRAD : RAD;
  const nx = Math.max(r[0], Math.min(x, r[1])), nz = Math.max(r[2], Math.min(z, r[3]));
  if ((x - nx) ** 2 + (z - nz) ** 2 < (r[4] === 'stairs' ? .01 : rr * rr)) return r[4] === 'stairs' ? 'stairs' : 'wall';
 }
 return null;
};
HV.inGap = function (x) { for (const g of this.gapsX || []) { if (g[2] && (this.gateT || 0) < .85) continue; if (x > g[0] + .6 + RAD && x < g[1] - .6 - RAD) return true; } return false; };
HV.goStreet = function () { this.walkInit(); this.vf = this.vr = 0; this.lq = null; this.anim = null; this.jz = 0; this.pl = Object.assign(this.pl || {}, { x: this.gateX0 != null ? this.gateX0 * .5 : 0, z: this.dims.D / 2 + 26, y: .05, yaw: 0, pitch: .1, lvl: 'G', dimsKey: this.dimsKey() }); this.roomCheck(true); this.dirty = true; this.applyCam(); };
HV.inStairsG = function (x, z) { const s = this.stairR; if (!s) return false; const [x0, z1] = this.xz(s.x, s.y), [x1, z0] = this.xz(s.x + s.w, s.y + s.d); return x > x0 + .7 && x < x1 - .7 && z > z0 + .7 && z < z1 - .7; };
HV.groundY = function (x, z, lvl) { if (lvl !== 'G') return this.lvlY(lvl); const D2 = this.dims.D / 2; return z > D2 + 6 ? .05 : z > D2 ? .5 : z > D2 - P.FM + .05 ? 0 : PL; };
HV.arrival = function (lvl) { // a free spot just outside the stair room on that level
 const s = this.stairR, doors = (this._doors[lvl === 'R' ? 'G' : lvl] || []);
 if (lvl === 'R') { const { W, D } = this.dims, bd = D - P.FM; const cands = [[W * .25, bd * .25], [W * .75, bd * .25], [W * .5, bd * .5], [W * .25, bd * .75], [W * .75, bd * .75]]; for (const [px, py] of cands) { const [x, z] = this.xz(px, py); if (!this.blocked(x, z, 'R')) return [x, z]; } return this.xz(W / 2, 3); }
 const edges = [['x', s.x, -1], ['x', s.x + s.w, 1], ['z', s.y, -1], ['z', s.y + s.d, 1]], out = [];
 for (const d of doors) for (const [o, c, sg] of edges) if (d.o === o && Math.abs(d.c - c) < .05) { const m = (d.a + d.b) / 2; for (const off of [2, 3, 4.2]) { const [x, z] = o === 'x' ? this.xz(c + sg * off, m) : this.xz(m, c + sg * off); out.push([x, z, o === 'x' ? (sg > 0 ? -Math.PI / 2 : Math.PI / 2) : (sg > 0 ? 0 : Math.PI)]); } }
 for (const a of out) if (!this.blocked(a[0], a[1], lvl) && !(lvl === 'G' && this.inStairsG(a[0], a[1]))) return a;
 const list = this.floorsList(lvl).filter(o => !P.OPEN[o.t] && o.t !== 'stairs');
 for (const o of list) { const r = this.freeIn(o, lvl); if (r) return r; }
 return [0, 0, 0];
};
HV.freeIn = function (o, lvl) { // stand where the room looks best: the free spot farthest from the centre (a corner or the end of the long side), facing the centre
 const [cx, cz] = this.xz(o.x + o.w * .5, o.y + o.d * .5), ok = (x, z) => !this.blocked(x, z, lvl) && !(lvl === 'G' && this.inStairsG(x, z)); let best = null;
 for (const [fx, fy] of [[.16, .16], [.84, .16], [.16, .84], [.84, .84], [.5, .12], [.5, .88], [.12, .5], [.88, .5], [.25, .25], [.75, .75], [.25, .75], [.75, .25], [.3, .5], [.7, .5], [.5, .3], [.5, .7]]) { const [x, z] = this.xz(o.x + o.w * fx, o.y + o.d * fy); if (!ok(x, z)) continue; const d = (x - cx) ** 2 + (z - cz) ** 2; if (!best || d > best[3] + .5) best = [x, z, Math.atan2(cx - x, z - cz) + Math.PI, d]; }
 if (best) { best[2] = Math.atan2(-(cx - best[0]), -(cz - best[1])); return best; }
 return ok(cx, cz) ? [cx, cz, o.d >= o.w ? 0 : Math.PI / 2] : null; };
HV.teleport = function (o) { this.vf = this.vr = 0; this.lq = null; const lvl = this.dims.floors > 1 ? o.f : 'G', r = this.freeIn(o, lvl) || this.arrival(lvl); this.anim = null; this.wasInS = false; Object.assign(this.pl, { x: r[0], z: r[1], y: this.lvlY(lvl), lvl, yaw: r[2] || 0, pitch: this.cam && this.cam.aspect < 1 ? -.24 : -.07 }); this.roomCheck(true); this.dirty = true; this.applyCam(); };
HV.climb = function (dir) { // dir 1 = up, -1 = down
 const s = this.stairR, p = this.pl, top = this.dims.floors > 1 ? 'F' : 'R', dest = dir > 0 ? top : 'G';
 const [cx] = this.xz(s.x + s.w / 2, 0), zf = this.xz(0, s.y + .9)[1], zb = this.xz(0, s.y + s.d - .9)[1];
 const a = this.arrival(dest), pts = dir > 0 ? [[p.x, p.z, p.y], [cx, zf, PL], [cx, zb, PL + FH], [a[0], a[1], PL + FH]] : [[p.x, p.z, p.y], [cx, zb, PL + FH], [cx, zf, PL], [a[0], a[1], PL]];
 this.anim = { pts, t0: performance.now(), ms: 3600, dest, yaw1: a[2] }; this.onToast && this.onToast(dir > 0 ? (top === 'R' ? 'Going up to the roof' : 'Going upstairs') : 'Going downstairs');
};
HV.walkTick = function () {
 const now = performance.now(), dt = Math.min(.05, (now - (this.last || now)) / 1000); this.last = now; const p = this.pl; if (!p) return;
 if (this.anim) { const A = this.anim, t = Math.min(1, (now - A.t0) / A.ms), n = A.pts.length - 1, seg = Math.min(n - 1, Math.floor(t * n)), u = t * n - seg, a = A.pts[seg], b = A.pts[seg + 1], e = u * u * (3 - 2 * u);
  p.x = a[0] + (b[0] - a[0]) * e; p.z = a[1] + (b[1] - a[1]) * e; p.y = a[2] + (b[2] - a[2]) * e;
  const dx = b[0] - a[0], dz = b[1] - a[1]; if (dx * dx + dz * dz > .5) { const ty = Math.atan2(-dx, -dz); let d = ty - p.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); p.yaw += d * Math.min(1, dt * 5); }
  p.pitch += ((b[2] > a[2] ? .18 : b[2] < a[2] ? -.22 : 0) - p.pitch) * Math.min(1, dt * 4);
  if (t >= 1) { this.anim = null; this.coolT = now + 1200; p.lvl = A.dest; p.y = this.lvlY(A.dest); this.roomCheck(true); }
  this.applyCam(); this.dirty = true; return; }
 const T0 = now, KK = this.keys, TT = this.tapT || {}, K = new Proxy({}, { get: (o, k) => !!KK[k] || (TT[k] || 0) > T0 }); let f = (K.w || K.arrowup ? 1 : 0) - (K.s || K.arrowdown ? 1 : 0) - this.joy.y, r = (K.d ? 1 : 0) - (K.a ? 1 : 0) + this.joy.x;
 const turn = (K.arrowleft || K.q ? 1 : 0) - (K.arrowright || K.e ? 1 : 0); if (turn) { p.yaw += turn * dt * 1.9; this.dirty = true; }
 { const L = this.lq; if (L && (Math.abs(L.x) > 1e-4 || Math.abs(L.y) > 1e-4)) { const a = 1 - Math.exp(-dt * 20), ax = L.x * a, ay = L.y * a; L.x -= ax; L.y -= ay; p.yaw -= ax; p.pitch = Math.max(-1.25, Math.min(1.25, p.pitch - ay)); this.dirty = true; } }
 { const m0 = Math.hypot(f, r); if (m0 > 1) { f /= m0; r /= m0; } const a = 1 - Math.exp(-dt * (m0 > .02 ? 9 : 12)); this.vf = (this.vf || 0) + (f - (this.vf || 0)) * a; this.vr = (this.vr || 0) + (r - (this.vr || 0)) * a; f = this.vf; r = this.vr; if (Math.hypot(f, r) < .015) { f = r = this.vf = this.vr = 0; } }
 const m = Math.hypot(f, r);
 if (m > .02 && this.touring && this.stopTour) this.stopTour();
 if (m > .02) {
  const sp = SPEED * (K.shift ? 1.7 : 1) * dt, sy = Math.sin(p.yaw), cy = Math.cos(p.yaw);
  const DX = (-sy * f + cy * r) * sp, DZ = (-cy * f - sy * r) * sp, n = Math.max(1, Math.ceil(Math.hypot(DX, DZ) / .2)), cool = now < (this.coolT || 0);
  for (let i = 0; i < n && !this.anim; i++) for (const [ax, az] of [[DX / n, 0], [0, DZ / n]]) { const nx = p.x + ax, nz = p.z + az, hit = this.blocked(nx, nz, p.lvl);
   if (hit === 'stairs') { if (!cool) { this.climb(-1); break; } continue; }
   if (!hit) { p.x = nx; p.z = nz; } }
  const inS = p.lvl === 'G' && this.inStairsG(p.x, p.z); if (!this.anim && !cool && inS && !this.wasInS) this.climb(1); this.wasInS = inS;
  this.bob = (this.bob || 0) + sp * 1.1; this.dirty = true; this.roomCheck(); }
 if (this.jz > 0) { this.jv -= 30 * dt; this.jz = Math.max(0, this.jz + this.jv * dt); if (this.jz > 3.2) { this.jz = 3.2; this.jv = Math.min(this.jv, 0); } this.dirty = true; }
 const gy = this.groundY(p.x, p.z, p.lvl); if (Math.abs(gy - p.y) > .01) { p.y += (gy - p.y) * Math.min(1, dt * 10); this.dirty = true; }
 if (this.dirty) this.applyCam();
};
HV.jump = function () { if (this.anim || !this.pl || (this.jz || 0) > 0) return; this.jv = 9; this.jz = .001; this.dirty = true; };
HV.applyCam = function () { const p = this.pl; if (!p) return; const bob = this.anim ? 0 : Math.sin(this.bob || 0) * .06; this.cam.position.set(p.x, p.y + EYE + bob + (this.jz || 0), p.z); this.cam.rotation.set(p.pitch, p.yaw, 0, 'YXZ'); if (this.fill) this.fill.position.set(p.x, p.y + 8.6, p.z); };
HV.roomCheck = function (force) {
 const p = this.pl, [px, py] = this.plot(p.x, p.z); let o = null;
 if (p.lvl === 'R') o = { t: 'roof', name: 'Roof terrace' };
 else if (py < -P.FM - .1) o = { t: 'street', name: 'Outside the gate · turn around to see your home' };
 else if (py < 0) o = { t: 'out', name: 'Front garden' };
 else o = this.floorsList(p.lvl).find(r => px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.d) || null;
 const id = o ? (o.id || o.t) : '';
 if (force || id !== this._rid) { this._rid = id; this.room = o; this.onRoom && this.onRoom(o, p.lvl); }
};
})();
