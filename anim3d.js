/* Stretching — viste in prospettiva e dall'alto per gli esercizi più complessi (0.7.0).
   Omino a cerniere in 3D: x = avanti, y = sinistra dell'omino, z = in alto; pavimento a z = 0.
   Una posa: p bacino, t direzione del busto, s asse delle spalle e h asse delle anche (verso la sinistra dell'omino), n testa;
   gambe L/R e braccia l/r: { k|e, a|w, t } = punti verso cui puntano i segmenti (le lunghezze restano fisse),
   oppure { a|h, pole } = bersaglio con ginocchio o gomito verso pole; f = mano nel riferimento del busto [avanti, sinistra, su].
   Il lato che lavora è il sinistro (scuro); l'altro lato è più chiaro. Disegni originali. */
(function () {
  'use strict';
  const NS = 'http://www.w3.org/2000/svg';
  const C = { ink: '#24393C', far: '#7F989A', paper: '#F7FAF9', red: '#F0735A', mat: '#DCE6E3', matE: '#C6D4D0', wood: '#CDB58E', wood2: '#B99F76', wood3: '#A68C64', wall: '#E6E1D6', band: '#8B7AC7' };
  const N = { torso: 150, neck: 18, head: 27, th: 140, sh: 128, ft: 34, ua: 82, fa: 70, ha: 17, hip: 22, shd: 38 };
  const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const nrm = a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return mul(a, 1 / l); };
  const mid = (a, b, t) => add(a, mul(sub(b, a), t == null ? .5 : t)), f1 = n => (Math.round(n * 10) / 10).toString();
  const el = (n, at, par) => { const e = document.createElementNS(NS, n); for (const k in at) e.setAttribute(k, at[k]); if (par) par.appendChild(e); return e; };
  const ease = u => (1 - Math.cos(Math.PI * Math.max(0, Math.min(1, u)))) / 2;

  function ik(a, target, l1, l2, pole) {
    let d = sub(target, a), D = Math.hypot(d[0], d[1], d[2]) || 1; const u = mul(d, 1 / D); D = Math.max(Math.abs(l1 - l2) + 2, Math.min(l1 + l2 - .5, D));
    const x = (l1 * l1 - l2 * l2 + D * D) / (2 * D), h = Math.sqrt(Math.max(0, l1 * l1 - x * x));
    let v = sub(pole, mul(u, dot(pole, u))); if (Math.hypot(v[0], v[1], v[2]) < 1e-3) v = [u[2], u[0], -u[1]];
    return [add(add(a, mul(u, x)), mul(nrm(v), h)), add(a, mul(u, D))];
  }
  function joints(P) {
    const J = {}, t = nrm(P.t); J.p = P.p; J.t = t;
    const orth = v => nrm(sub(v, mul(t, dot(v, t))));
    const s = orth(P.s || [0, 1, 0]), h = nrm(P.h || [0, 1, 0]); J.s = s; J.h = h;
    J.c = add(P.p, mul(t, N.torso)); J.front = cross(s, t);
    const sc = add(P.p, mul(t, N.torso - 14));
    J.shL = add(sc, mul(s, N.shd)); J.shR = add(sc, mul(s, -N.shd)); J.hL = add(P.p, mul(h, N.hip)); J.hR = add(P.p, mul(h, -N.hip));
    const n = nrm(P.n || t); J.nb = add(J.c, mul(n, N.neck)); J.hd = add(J.nb, mul(n, N.head));
    for (const [S, q] of [['L', P.L], ['R', P.R]]) {
      let k, a; if (q.k) { k = add(J['h' + S], mul(nrm(sub(q.k, J['h' + S])), N.th)); a = add(k, mul(nrm(sub(q.a, k)), N.sh)); } else [k, a] = ik(J['h' + S], q.a, N.th, N.sh, q.pole || [1, 0, .3]);
      J['k' + S] = k; J['a' + S] = a; J['t' + S] = add(a, mul(nrm(q.t), N.ft));
    }
    for (const [S, q] of [['L', P.l], ['R', P.r]]) {
      let e, w; const sh = J['sh' + S];
      if (q.e) { e = add(sh, mul(nrm(sub(q.e, sh)), N.ua)); w = add(e, mul(nrm(sub(q.w, e)), N.fa)); }
      else { const g = q.f ? add(add(add(J.c, mul(J.front, q.f[0])), mul(s, q.f[1])), mul(t, q.f[2])) : q.h; [e, w] = ik(sh, g, N.ua, N.fa, q.pole || [-1, 0, -.3]); }
      J['e' + S] = e; J['w' + S] = w; J['m' + S] = add(w, mul(nrm(q.d || sub(w, e)), N.ha));
    }
    return J;
  }
  const mix = (a, b, u) => typeof a === 'number' ? a + (b - a) * u : Array.isArray(a) ? a.map((x, i) => mix(x, b[i], u)) : (() => { const o = {}; for (const k in a) o[k] = b && b[k] !== undefined ? mix(a[k], b[k], u) : a[k]; return o; })();
  function poseAt(def, t) {
    const K = def.keys, T = K.reduce((a, k) => a + k[1] + k[2], 0); let x = ((t % T) + T) % T;
    for (let i = 0; i < K.length; i++) { const pv = K[(i + K.length - 1) % K.length][0]; if (x < K[i][1]) return mix(pv, K[i][0], ease(x / K[i][1])); x -= K[i][1]; if (x < K[i][2]) return K[i][0]; x -= K[i][2]; }
    return K[0][0];
  }

  // ---------------------------------------------------------------- camera
  function camera(def, view) {
    const top = view === 'top', az = (def.az == null ? 42 : def.az) * Math.PI / 180, e = (top ? 90 : def.el || 24) * Math.PI / 180;
    const d = top ? [0, 0, -1] : [-Math.cos(e) * Math.cos(az), -Math.cos(e) * Math.sin(az), -Math.sin(e)];
    const R = top ? [0, -1, 0] : nrm(cross(d, [0, 0, 1])), U = cross(R, d), c = def.center || [0, 0, 90], dist = top ? 1500 : 1000;
    return p => { const r = sub(p, c), z = dist + dot(r, d), k = dist / z; return [dot(r, R) * k, -dot(r, U) * k, z, k]; };
  }
  const boxPts = b => { const [x, y, z] = b.c, [a, w, h] = b.s.map(v => v / 2), o = []; for (const i of [-1, 1]) for (const j of [-1, 1]) for (const k of [-1, 1]) o.push([x + i * a, y + j * w, z + k * h]); return o; };
  function build(svg, def, view) {
    svg.setAttribute('viewBox', '0 0 600 600'); svg.replaceChildren();
    const cam = camera(def, view); let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    const grow = (p, m) => { const q = cam(p); x0 = Math.min(x0, q[0] - m); x1 = Math.max(x1, q[0] + m); y0 = Math.min(y0, q[1] - m); y1 = Math.max(y1, q[1] + m); };
    const T = def.keys.reduce((a, k) => a + k[1] + k[2], 0);
    for (let i = 0; i < 24; i++) { const J = joints(poseAt(def, T * i / 24)); for (const k in J) if (!/^(t|s|h|front)$/.test(k)) grow(J[k], k === 'hd' ? 34 : 22); }
    (def.box || []).forEach(b => boxPts(b).forEach(p => grow(p, 4)));
    const M = def.mat; if (M) [[M[0], M[2], 0], [M[1], M[2], 0], [M[0], M[3], 0], [M[1], M[3], 0]].forEach(p => grow(p, 2));
    const s = Math.min(1.7, 552 / (x1 - x0), 552 / (y1 - y0)), g = el('g', { transform: `translate(${f1(300 - s * (x0 + x1) / 2)} ${f1(300 - s * (y0 + y1) / 2)}) scale(${f1(s * 100) / 100})` }, svg);
    const pt = q => f1(q[0]) + ',' + f1(q[1]), poly = (pts, at, par) => el('path', Object.assign({ d: 'M' + pts.map(p => pt(cam(p))).join(' L') + 'Z', 'stroke-linejoin': 'round' }, at), par);
    const back = el('g', {}, g), live = el('g', {}, g);
    if (M) poly([[M[0], M[2], 0], [M[1], M[2], 0], [M[1], M[3], 0], [M[0], M[3], 0]], { fill: C.mat, stroke: C.matE, 'stroke-width': 2 }, back);
    if (def.wall) { const w = def.wall; poly([[w.x, w.y[0], 0], [w.x, w.y[1], 0], [w.x + (view === 'top' ? 14 : 0), w.y[1], view === 'top' ? 0 : w.h], [w.x + (view === 'top' ? 14 : 0), w.y[0], view === 'top' ? 0 : w.h]], { fill: C.wall, stroke: '#CFC8B8', 'stroke-width': 2, opacity: .75 }, back); }
    const W = { th: 31, shn: 25, ft: 16, ua: 21, fa: 18, ha: 14 };
    return function frame(t) {
      const J = joints(poseAt(def, t)), pr = []; live.replaceChildren();
      const seg = (a, b, w, col, key, hinge) => pr.push({ z: (cam(a)[2] + cam(b)[2]) / 2, a, b, w, col, key, hinge });
      for (const S of ['R', 'L']) {
        const c = S === 'L' || def.both ? C.ink : C.far;
        seg(J['h' + S], J['k' + S], W.th, c, 'th' + S, 6); seg(J['k' + S], J['a' + S], W.shn, c, 'sh' + S, 5); seg(J['a' + S], J['t' + S], W.ft, c, '');
        seg(J['sh' + S], J['e' + S], W.ua, c, 'ua' + S, 5); seg(J['e' + S], J['w' + S], W.fa, c, 'fa' + S, 4); seg(J['w' + S], J['m' + S], W.ha, c, '');
      }
      pr.push({ torso: 1, z: (cam(J.p)[2] + cam(J.c)[2]) / 2 }); seg(J.c, J.nb, 16, C.ink, ''); pr.push({ head: 1, z: cam(J.hd)[2] });
      (def.box || []).forEach(b => pr.push({ box: b, z: cam(b.c)[2] + (b.under ? 60 : 0) }));
      (def.line ? [def.line(J)] : def.lines ? def.lines(J) : []).forEach(l => pr.push({ line: l, z: Math.min(cam(l[0])[2], cam(l[1])[2]) - 10 }));
      if (def.load) def.load(J).forEach(q => pr.push({ a: q.a, b: q.b, w: q.w, col: C.band, key: '', z: (cam(q.a)[2] + cam(q.b)[2]) / 2 }));
      if (view !== 'top') { // ombra a terra: aiuta a leggere la profondità
        const sh = el('g', { opacity: .1 }, live), fl = p => [p[0], p[1], 0];
        pr.forEach(q => { if (q.a) { const A = cam(fl(q.a)), B = cam(fl(q.b)); el('path', { d: `M${pt(A)} L${pt(B)}`, stroke: C.ink, 'stroke-width': f1(q.w), 'stroke-linecap': 'round' }, sh); } });
        el('path', { d: `M${pt(cam(fl(J.p)))} L${pt(cam(fl(J.c)))}`, stroke: C.ink, 'stroke-width': 60, 'stroke-linecap': 'round' }, sh);
      }
      pr.sort((a, b) => b.z - a.z);
      const mus = (key) => (def.mus || []).filter(m => m.seg === key).forEach(m => {
        let A, B, w, off;
        if (key === 'torso') { A = J.p; B = J.c; w = 44; off = m.side === 'back' ? mul(J.front, -16) : m.side === 'left' ? mul(J.s, 30) : m.side === 'right' ? mul(J.s, -30) : mul(J.front, 16); }
        else { const S = key.slice(-1), leg = /^(th|sh)/.test(key); A = J[(leg ? (key[0] === 't' ? 'h' : 'k') : key[0] === 'u' ? 'sh' : 'e') + S]; B = J[(leg ? (key[0] === 't' ? 'k' : 'a') : key[0] === 'u' ? 'e' : 'w') + S]; w = leg ? 26 : 18;
          const d = nrm(sub(B, A)); let lat;
          if (key[0] === 't') { const n = cross(sub(J['k' + S], J['h' + S]), sub(J['a' + S], J['k' + S])); lat = Math.hypot(n[0], n[1], n[2]) > 900 ? nrm(n) : null; }
          const hx = lat || nrm(sub(J.h, mul(d, dot(J.h, d)))), sg = dot(hx, J.h) < 0 ? -1 : 1, hh = mul(hx, sg), fr = cross(hh, mul(d, -1));
          off = mul(m.side === 'in' ? mul(hh, S === 'L' ? -1 : 1) : m.side === 'out' ? mul(hh, S === 'L' ? 1 : -1) : m.side === 'back' ? mul(fr, -1) : fr, w * .3); }
        const a = cam(add(mid(A, B, m.t ? m.t[0] : .12), off)), b = cam(add(mid(A, B, m.t ? m.t[1] : .88), off));
        el('path', { d: `M${pt(a)} L${pt(b)}`, stroke: C.red, 'stroke-width': f1(w * .5 * a[3]), 'stroke-linecap': 'round', opacity: m.op || 1 }, live);
      });
      const cap = (a, b, w, col) => { const A = cam(a), B = cam(b), d = `M${pt(A)} L${pt(B)}`, k = (A[3] + B[3]) / 2; el('path', { d, stroke: C.paper, 'stroke-width': f1((w + 5) * k), 'stroke-linecap': 'round' }, live); el('path', { d, stroke: col, 'stroke-width': f1(w * k), 'stroke-linecap': 'round' }, live); };
      pr.forEach(q => {
        if (q.torso) { const P = [J.shL, J.shR, J.hR, J.hL].map(cam), k = P[0][3], d = 'M' + P.map(pt).join(' L') + 'Z'; for (const [c, w] of [[C.paper, 45], [C.ink, 40]]) el('path', { d, fill: c, stroke: c, 'stroke-width': f1(w * k), 'stroke-linejoin': 'round' }, live); mus('torso'); }
        else if (q.head) { const h = cam(J.hd); el('circle', { cx: f1(h[0]), cy: f1(h[1]), r: f1(29.5 * h[3]), fill: C.paper }, live); el('circle', { cx: f1(h[0]), cy: f1(h[1]), r: f1(27 * h[3]), fill: C.ink }, live); }
        else if (q.box) { const b = q.box, [x, y, z] = b.c, [a, w, h] = b.s.map(v => v / 2), az = (def.az == null ? 42 : def.az), sx = Math.cos(az * Math.PI / 180) >= 0 ? 1 : -1, sy = Math.sin(az * Math.PI / 180) >= 0 ? 1 : -1, st = { stroke: b.soft ? '#7466AE' : '#8F7650', 'stroke-width': 1.5 }, F = b.soft ? ['#B5A8E0', '#9C8DD1', '#8B7AC7'] : [C.wood, C.wood2, C.wood3];
          if (view !== 'top') { poly([[x + sx * a, y - w, z - h], [x + sx * a, y + w, z - h], [x + sx * a, y + w, z + h], [x + sx * a, y - w, z + h]], Object.assign({ fill: F[1] }, st), live); poly([[x - a, y + sy * w, z - h], [x + a, y + sy * w, z - h], [x + a, y + sy * w, z + h], [x - a, y + sy * w, z + h]], Object.assign({ fill: F[2] }, st), live); }
          poly([[x - a, y - w, z + h], [x + a, y - w, z + h], [x + a, y + w, z + h], [x - a, y + w, z + h]], Object.assign({ fill: F[0] }, st), live); }
        else if (q.line) el('path', { d: `M${pt(cam(q.line[0]))} L${pt(cam(q.line[1]))}`, stroke: def.lineCol || C.band, 'stroke-width': 6, 'stroke-linecap': 'round' }, live);
        else { cap(q.a, q.b, q.w, q.col); if (q.key) mus(q.key); if (q.hinge) { const h = cam(q.b); el('circle', { cx: f1(h[0]), cy: f1(h[1]), r: f1(q.hinge * h[3]), fill: C.paper }, live); } }
      });
    };
  }

  // ---------------------------------------------------------------- pose
  const D = {}, fwd = [1, 0, .15], toeUp = [.2, 0, 1];
  { const P = z => ({ p: [0, 0, 30], t: [.35, 0, 1], n: [.15, 0, 1], R: { k: [110, -70, 14], a: [178, 37, 12], t: [.4, .9, 0] }, L: { k: [24, 165, 14], a: [-100, 168, z], t: [-.7, .3, z > 20 ? .5 : 0] }, l: { h: [84, 40, 18] }, r: { h: [96, -44, 18] } });
    D.glutei_9090_lift = { mat: [-190, 230, -150, 230], keys: [[P(12), 1.2, .4], [P(74), 1.2, .9]], mus: [{ seg: 'thL', side: 'out' }, { seg: 'torso', side: 'back', t: [-.05, .12], op: .8 }], center: [20, 30, 80] }; }
  { const P = (y, z) => ({ p: [0, 0, 152], t: [0, 0, 1], R: { k: [140, -34, 150], a: [140, -34, 20], t: [1, 0, 0] }, L: { k: [140, 34, 150], a: [140, 34 + y, 24 + z], t: [1, y * .003, .1] }, l: { h: [14, 82, 150], pole: [-1, .4, 0] }, r: { h: [14, -82, 150], pole: [-1, -.4, 0] } });
    D.anca_rot_seduto = { box: [{ c: [0, 0, 62], s: [120, 150, 124], under: 1 }], keys: [[P(0, 0), .8, .3], [P(92, 40), 1.2, .6], [P(0, 0), 1, .1], [P(-66, 18), 1.2, .6]], mus: [{ seg: 'thL', side: 'out' }], line: J => [J.aL, J.aR], center: [60, 0, 140], az: 28 }; }
  { const P = (kx, ky, ax, ay) => ({ p: [0, 0, 28], t: [1, 0, .02], n: [1, 0, .1], R: { a: [-300, -28, 14], t: [-1, 0, 0], pole: [0, 0, 1] }, L: { k: [kx, ky, 18], a: [ax, ay, 14], t: [-.8, .5, 0] }, l: { e: [170, 130, 14], w: [215, 10, 14] }, r: { e: [170, -130, 14], w: [215, -10, 14] } });
    D.add_frog_prono = { mat: [-330, 260, -130, 210], keys: [[P(-90, 120, -200, 90), 1.6, .5], [P(20, 170, -110, 172), 2.4, 2.6]], mus: [{ seg: 'thL', side: 'in' }], center: [-30, 20, 20], el: 38 }; }
  { const P = (t, x) => ({ p: [0, 0, 66], t, n: x > 180 ? [1, 0, -.1] : null || t, R: { a: [-270, -30, 14], t: [-1, 0, 0], pole: [0, 0, -1] }, L: { k: [118, 62, 12], a: [100, -80, 12], t: [-.1, -1, 0] }, l: { h: [x, 58, 14], pole: [-.3, 1, .4] }, r: { h: [x, -58, 14], pole: [-.3, -1, .4] } });
    D.glutei_piccione_blocco = { mat: [-320, 270, -140, 140], box: [{ c: [-2, 26, 20], s: [74, 60, 40], under: 1 }], keys: [[P([.12, 0, 1], 110), 1.6, .5], [P([1, 0, .22], 232), 2.6, 2.8]], mus: [{ seg: 'thL', side: 'out' }, { seg: 'torso', side: 'back', t: [-.06, .14] }], center: [-10, 0, 70] }; D.glutei_piccione = Object.assign({}, D.glutei_piccione_blocco, { box: [], keys: D.glutei_piccione_blocco.keys.map(k => [Object.assign({}, k[0], { p: [0, 0, 42] }), k[1], k[2]]) }); }
  { const P = (z, k, a) => ({ p: [0, 0, z], t: [.06, 0, 1], L: { k: [k[0], 22, k[1]], a: [a[0], 22, a[1]], t: [1, 0, .1] }, R: { k: [k[0], -22, k[1]], a: [a[0], -22, a[1]], t: [1, 0, .1] }, l: { h: [20, 62, 58], pole: [-1, .5, 0], d: [1, 0, 0] }, r: { h: [20, -62, 58], pole: [-1, -.5, 0], d: [1, 0, 0] } });
    D.anca_lsit = { both: 1, box: [{ c: [22, 64, 21], s: [70, 36, 42], under: 1 }, { c: [22, -64, 21], s: [70, 36, 42], under: 1 }], keys: [[P(36, [90, 150], [150, 14]), 1.4, .5], [P(76, [100, 170], [170, 76]), 1.6, 2.8]], mus: [{ seg: 'thL', side: 'front', t: [.05, .5] }, { seg: 'thR', side: 'front', t: [.05, .5] }, { seg: 'torso', side: 'front', t: [.05, .55] }], center: [50, 0, 130] }; }
  { const lg = (a, z) => S => ({ a: [Math.cos(a) * 290, S * Math.sin(a) * 290 + S * 22, z], pole: [0, 0, 1], t: [.25, S * .15, 1] });
    const cm = z => { const g = lg(.72, z); return { p: [0, 0, 30], t: [.26, 0, 1], L: g(1), R: g(-1), l: { h: [112, 34, 18], pole: [-1, 1, 0] }, r: { h: [112, -34, 18], pole: [-1, -1, 0] } }; };
    D.anca_compressioni = { both: 1, mat: [-60, 270, -250, 250], keys: [[cm(16), .9, .4], [cm(92), 1, .9]], mus: [{ seg: 'thL', side: 'front' }, { seg: 'thR', side: 'front' }], center: [80, 0, 80], az: 34 };
    const pk = (t, arm) => { const g = lg(.92, 16); return { p: [0, 0, 32], t, L: g(1), R: g(-1), l: arm(1), r: arm(-1) }; };
    const chest = S => ({ f: [34, S * 8, -52], pole: [0, S, -.6] }), fl = (x, y) => S => ({ h: [x, S * y, 16], pole: [-.6, S, .3] });
    D.add_pancake_gm = { both: 1, mat: [-60, 260, -270, 270], keys: [[pk([.05, 0, 1], chest), 1.6, .4], [pk([1, 0, .42], chest), 2.2, .9]], mus: [{ seg: 'thL', side: 'in' }, { seg: 'thR', side: 'in' }, { seg: 'torso', side: 'back', t: [0, .5], op: .6 }], center: [60, 0, 80], az: 34 };
    D.fem_pancake = { both: 1, mat: [-60, 300, -270, 270], keys: [[pk([.2, 0, 1], fl(96, 40)), 1.6, .5], [pk([1, 0, .16], fl(268, 40)), 2.8, 2.8]], mus: [{ seg: 'thL', side: 'in' }, { seg: 'thR', side: 'in' }], center: [80, 0, 80], az: 34 }; }
  { const P = (s, r) => ({ p: [0, 0, 74], t: [.95, 0, .31], s, h: [.2, 0, -1], n: [1, 0, .3], L: { a: [-275, 0, 16], t: [0, -1, .1], pole: [0, -1, 0] }, R: { a: [-275, 0, 40], t: [0, -1, .1], pole: [0, -1, 0] }, l: { e: [140, 0, 8], w: [142, -80, 10] }, r });
    D.tronco_plank_rot = { az: -48, mat: [-320, 230, -130, 90], keys: [[P([.31, 0, -.95], { h: [110, 0, 330], pole: [-1, 0, 0] }), 1.6, .7], [P([.2, .75, -.6], { h: [110, 60, 52], pole: [0, -1, .2] }), 1.8, .6]], mus: [{ seg: 'torso', side: 'left' }, { seg: 'torso', side: 'front', op: .5 }], center: [-30, 0, 120] }; }
  { const P = (p, t, s, l, r) => ({ p, t, s, L: { a: [0, 104, 12], pole: [1, .1, 0], t: [1, .3, 0] }, R: { a: [0, -104, 12], pole: [1, -.1, 0], t: [1, -.3, 0] }, l: { h: l, pole: [-1, 0, 0] }, r: { h: r, pole: [-1, 0, 0] } });
    D.tronco_mulino = { az: 24, mat: [-90, 120, -190, 190], keys: [[P([0, 0, 252], [0, 0, 1], [0, 1, 0], [0, 70, 700], [0, -260, 300]), 1.8, .5], [P([-24, 40, 240], [.45, -.86, .12], [.1, .25, .96], [30, -90, 700], [50, -118, 34]), 2.6, 1.1]], mus: [{ seg: 'torso', side: 'left' }, { seg: 'thR', side: 'back', op: .8 }], center: [0, -10, 230] }; }
  { const P = (s, e, w, n) => ({ p: [-70, 0, 152], t: [1, 0, -.02], s, n, L: { k: [-70, 30, 14], a: [-210, 30, 12], t: [-1, 0, 0] }, R: { k: [-70, -30, 14], a: [-210, -30, 12], t: [-1, 0, 0] }, l: { e, w }, r: { h: [80, -46, 26], pole: [-1, -.4, 0], d: [1, 0, 0] } });
    D.tronco_quadrupedia = { mat: [-260, 200, -110, 110], keys: [[P([0, 1, -.35], [110, 10, 50], [120, 30, 150], [1, -.1, -.35]), 1.6, .4], [P([0, .6, .85], [80, 120, 300], [110, 40, 200], [1, .35, .3]), 2, .9]], mus: [{ seg: 'torso', side: 'back', t: [.4, .9] }, { seg: 'torso', side: 'right', t: [.3, .8], op: .5 }], center: [-10, 0, 130] }; }
  { const P = (s, l) => ({ p: [0, 0, 36], t: [1, 0, 0], s, h: [0, 0, 1], L: { k: [30, 150, 44], a: [-100, 160, 40], t: [-.4, 1, 0] }, R: { k: [30, 150, 16], a: [-100, 160, 14], t: [-.4, 1, 0] }, l: { h: l, pole: [1, 0, .2] }, r: { h: [140, 200, 14], pole: [1, 0, 0] } });
    D.tronco_libro = { mat: [-180, 250, -230, 240], el: 34, keys: [[P([0, .1, 1], [150, 210, 46]), 1.8, .5], [P([0, -.25, 1], [150, 0, 300]), 1.2, 0], [P([0, -.85, .5], [150, -240, 20]), 1.4, 1.4], [P([0, -.25, 1], [150, 0, 300]), 1.2, 0]], mus: [{ seg: 'torso', side: 'front', t: [.45, .95] }, { seg: 'torso', side: 'left', t: [.2, .8], op: .6 }], center: [20, 20, 60] }; }
  { const P = (z, a, L, t) => ({ p: [4, 0, z], t: [t, 0, .7], n: [.5, 0, .9], L, R: { k: [134, -28, 137], a: [134, -28, 12], t: [1, 0, 0] }, l: { h: [116, 72, 16], pole: [-1, .5, 0], d: [1, 0, 0] }, r: { h: [116, -82, 16], pole: [-1, -.5, 0], d: [1, 0, 0] } });
    D.anca_buttock = { mat: [-290, 200, -120, 120], box: [{ c: [0, 0, 18], s: [56, 80, 36], under: 1 }], keys: [[P(98, 0, { k: [-108, 24, 14], a: [-240, 24, 12], t: [-1, 0, 0] }, .6), 1.6, .5], [P(76, 0, { k: [-124, 24, 40], a: [-250, 24, 20], t: [.2, 0, -1] }, .72), 2.4, 2.8]], mus: [{ seg: 'thL', side: 'front', t: [0, .6] }, { seg: 'torso', side: 'front', t: [-.02, .25] }], center: [-30, 0, 90] }; }
  { const P = (t, x, z) => ({ p: [0, 0, 150], t, n: t[0] > .8 ? [1, .1, 0] : t, L: { a: [232, 26, 15], pole: [0, 0, 1], t: [.05, 0, 1] }, R: { k: [-4, -24, 14], a: [-140, -24, 12], t: [-1, 0, 0] }, l: { h: [x, 60, z], pole: [-.4, 1, .2] }, r: { h: [x, -12, z], pole: [-.4, -1, .2] } });
    D.fem_chiusura_muro = { wall: { x: 250, y: [-110, 130], h: 260 }, mat: [-190, 250, -90, 100], az: 118, keys: [[P([.35, 0, 1], 112, 108), 1.6, .5], [P([1, .14, .16], 176, 62), 2.8, 2.8]], mus: [{ seg: 'thL', side: 'back' }, { seg: 'shL', side: 'back', op: .6 }], center: [40, 0, 110], lines: J => { const q = add(J.aL, mul(sub(J.tL, J.aL), .8)); return [[J.wL, add(q, [0, 7, 0])], [J.wR, add(q, [0, -7, 0])]]; } }; }
  { const P = (p, t, L, R) => ({ p, t, L: { a: [0, 165, 12], pole: L, t: [1, .5, 0] }, R: { a: [0, -165, 12], pole: R, t: p[1] > 40 ? [.3, 0, 1] : [1, -.5, 0] }, l: { f: [80, 14, -40], pole: [0, 1, -.6] }, r: { f: [80, -14, -40], pole: [0, -1, -.6] } });
    D.add_cosacco = { az: 30, mat: [-100, 130, -230, 230], keys: [[P([0, 0, 238], [.05, 0, 1], [1, .4, 0], [1, -.4, 0]), 1.4, .4], [P([-34, 92, 92], [.42, .05, 1], [1, .7, .3], [0, 0, 1]), 2.2, 1.6]], mus: [{ seg: 'thR', side: 'in' }], center: [0, 0, 150] }; }
  { const P = (z, y) => ({ p: [0, 0, z], t: [.08, 0, 1], L: { a: [0, y, 14], pole: [0, 0, 1], t: [.3, .2, 1] }, R: { a: [0, -y, 14], pole: [0, 0, 1], t: [.3, -.2, 1] }, l: { f: [64, 10, -60], pole: [0, 1, -.6] }, r: { f: [64, -10, -60], pole: [0, -1, -.6] } });
    D.add_box_split = { both: 1, az: 30, mat: [-80, 110, -300, 300], box: [{ c: [0, 0, 24], s: [80, 90, 48], under: 1 }], keys: [[P(118, 256), 1.6, .5], [P(78, 276), 2.8, 2.8]], mus: [{ seg: 'thL', side: 'in' }, { seg: 'thR', side: 'in' }], center: [0, 0, 110] }; }
  { const P = (x, t, h) => ({ p: [x, 0, 248], t, L: { a: [0, 122, 12], pole: [1, .2, 0], t: [1, .3, 0] }, R: { a: [0, -122, 12], pole: [1, -.2, 0], t: [1, -.3, 0] }, l: { h: [h[0], h[1], h[2]], pole: [-.4, 1, 0] }, r: { h: [h[0], -h[1], h[2]], pole: [-.4, -1, 0] } });
    D.add_standing_pancake = { both: 1, az: 40, mat: [-110, 190, -180, 180], keys: [[P(-6, [.2, 0, 1], [60, 70, 230]), 1.6, .4], [P(-52, [1, 0, .02], [80, 40, 110]), 1.6, 0], [P(-46, [.8, 0, -.62], [66, 34, 20]), 1.4, 1.6]], mus: [{ seg: 'thL', side: 'in' }, { seg: 'thR', side: 'in' }, { seg: 'thL', side: 'back', op: .6 }, { seg: 'thR', side: 'back', op: .6 }], center: [0, 0, 180] }; }

  // ================================================================= SCALE PANCAKE E COMPRESSIONI (0.9.0)
  // Rialzi morbidi (soft), sedia con schienale, zaino e cinghie sono attrezzi disegnati qui.
  { const chair = (x, back) => [{ c: [x, 0, 118], s: [112, 120, 12], under: 1 }].concat([[-48, -52], [-48, 52], [48, -52], [48, 52]].map(q => ({ c: [x + q[0], q[1], 56], s: [9, 9, 112], under: 1 })), back ? [{ c: [x + back * 50, 0, 226], s: [8, 120, 60], under: back < 0 ? 1 : 0 }, { c: [x + back * 50, -54, 165], s: [8, 9, 90], under: 1 }, { c: [x + back * 50, 54, 165], s: [8, 9, 90], under: 1 }] : []);
    const both = (o, f) => { const L = f(1), R = f(-1); return Object.assign(o, { L: L[0], l: L[1], R: R[0], r: R[1] }); };
    const inn = (o) => [{ seg: 'thL', side: 'in' }, { seg: 'thR', side: 'in' }].concat(o || []), low = { seg: 'torso', side: 'back', t: [-.05, .3], op: .85 };
    const seatLeg = S => ({ k: [92, S * 128, 152], a: [112, S * 142, 14], t: [.7, S * .55, 0] });
    // sulla sedia: bacino che ruota, discesa del busto
    const SC = (px, t, n, h) => both({ p: [px, 0, 144], t, n }, S => [seatLeg(S), { h: [h[0], S * h[1], h[2]], pole: [-.3, S, -.2] }]);
    D.pan_bacino_sedia = { both: 1, box: chair(-14), keys: [[SC(12, [-.42, 0, 1], [.75, 0, .7], [70, 84, 172]), 1.8, .5], [SC(-6, [.24, 0, 1], [.05, 0, 1], [64, 78, 174]), 1.8, .8]], mus: [low, { seg: 'torso', side: 'front', t: [0, .3], op: .5 }], center: [30, 0, 170], az: 66, still: 3.4 };
    D.pan_sedia = { both: 1, box: chair(-14), keys: [[SC(-2, [.1, 0, 1], [.1, 0, 1], [70, 84, 172]), 1.8, .5], [SC(-10, [1, 0, .78], [1, 0, .7], [138, 66, 100]), 2.4, 1.6]], mus: inn([{ seg: 'torso', side: 'back', t: [0, .35], op: .5 }]), center: [40, 0, 170], az: 38, still: 4 };
    // in piedi a gambe larghe
    const ST = (px, z, kx, t, n, h) => both({ p: [px, 0, z], t, n }, S => [{ a: [0, S * 124, 12], pole: [1, S * kx, 0], t: [1, S * .4, 0] }, { h: [h[0], S * h[1], h[2]], pole: [-.2, S, .2] }]);
    const back = [{ seg: 'thL', side: 'back', op: .7 }, { seg: 'thR', side: 'back', op: .7 }];
    D.pan_piedi_sedia = { both: 1, az: 52, box: chair(196, 1), mat: [-120, 280, -180, 180], keys: [[ST(-66, 206, .5, [1, 0, .16], [1, 0, .1], [172, 40, 142]), 1.8, .4], [ST(-66, 246, .2, [1, 0, -.06], [1, 0, -.1], [172, 40, 142]), 2, 1.4]], mus: inn(back), center: [50, 0, 150], still: 3 };
    D.pan_piedi_blocchi = { both: 1, az: 44, box: [{ c: [112, 40, 35], s: [44, 30, 70] }, { c: [112, -40, 35], s: [44, 30, 70] }], mat: [-120, 200, -180, 180], keys: [[ST(-56, 200, .5, [1, 0, -.1], [1, 0, -.2], [112, 40, 84]), 1.8, .4], [ST(-56, 247, .2, [1, 0, -.42], [1, 0, -.6], [112, 40, 84]), 2, 1.4]], mus: inn(back), center: [20, 0, 150], still: 3 };
    const pack = J => [{ a: add(add(J.p, mul(J.t, 62)), mul(J.front, -42)), b: add(add(J.p, mul(J.t, 118)), mul(J.front, -42)), w: 58 }];
    const strap = S => ({ f: [26, S * 34, -48], pole: [0, S, -1] });
    const GM = (px, t, n) => both({ p: [px, 0, 247], t, n }, S => [{ a: [0, S * 124, 12], pole: [1, S * .2, 0], t: [1, S * .4, 0] }, strap(S)]);
    D.pan_piedi_zaino = { both: 1, az: 40, load: pack, mat: [-120, 190, -180, 180], keys: [[GM(-6, [.12, 0, 1], [.1, 0, 1]), 1.8, .5], [GM(-50, [1, 0, .22], [1, 0, .3]), 2.4, .9]], mus: inn(back), center: [10, 0, 190], still: 4 };
    // seduto su un rialzo: z = altezza del rialzo, r = distanza dei talloni (più vicini = ginocchia piegate)
    const seat = (z) => z > 60 ? [{ c: [-6, 0, 24], s: [92, 116, 48], under: 1 }, { c: [-6, 0, (z + 48) / 2], s: [100, 124, z - 48], under: 1, soft: 1 }] : z > 30 ? [{ c: [-6, 0, z / 4], s: [88, 112, z / 2], under: 1 }, { c: [-6, 0, z * .75], s: [88, 112, z / 2], under: 1 }] : [{ c: [-6, 0, z / 2], s: [88, 112, z], under: 1 }];
    const RZ = (z, r, t, n, h, px) => both({ p: [px || 0, 0, z + 26], t, n }, S => [{ a: [Math.cos(.82) * r, S * (Math.sin(.82) * r + 22), 16], pole: [.1, 0, 1], t: [.25, S * .2, 1] }, h.f ? { f: [h.f[0], S * h.f[1], h.f[2]], pole: [0, S, -.6] } : { h: [h[0], S * h[1], h[2]], pole: [-.5, S, .3] }]);
    const mt = [-80, 270, -250, 250];
    D.pan_bacino_rialzo = { both: 1, mat: mt, box: seat(80), keys: [[RZ(80, 214, [-.42, 0, 1], [.75, 0, .7], [66, 66, 128], 12), 1.8, .5], [RZ(80, 214, [.24, 0, 1], [.05, 0, 1], [72, 66, 130], -4), 1.8, .8]], mus: [low, { seg: 'torso', side: 'front', t: [0, .3], op: .5 }], center: [60, 0, 120], az: 66, still: 3.4 };
    D.pan_rialzo = { both: 1, mat: mt, box: seat(80), keys: [[RZ(80, 214, [.08, 0, 1], [.05, 0, 1], [80, 60, 130]), 1.8, .5], [RZ(80, 214, [1, 0, .72], [1, 0, .7], [176, 34, 36], -6), 2.4, 1.6]], mus: inn([{ seg: 'torso', side: 'back', t: [0, .35], op: .5 }]), center: [70, 0, 110], az: 34, still: 4 };
    D.pan_blocchi = { both: 1, mat: mt, box: seat(50), keys: [[RZ(50, 258, [.08, 0, 1], [.05, 0, 1], [96, 44, 40]), 1.8, .5], [RZ(50, 258, [1, 0, .66], [1, 0, .6], [198, 38, 18], -4), 2.4, 1.6]], mus: inn(), center: [75, 0, 100], az: 34, still: 4 };
    D.pan_cinghie = { both: 1, mat: mt, box: seat(26).concat([{ c: [216, 40, 13], s: [70, 40, 26], under: 1 }, { c: [216, -40, 13], s: [70, 40, 26], under: 1 }]), lines: J => [[J.wL, J.tL], [J.wR, J.tR]], keys: [[RZ(26, 268, [.12, 0, 1], [.1, 0, 1], [96, 86, 74]), 1.8, .5], [RZ(26, 268, [1, 0, .3], [1, 0, .4], [196, 74, 42], -2), 2.6, 1.8]], mus: inn(), center: [80, 0, 90], az: 34, still: 4.2 };
    // compressioni: una gamba alla volta sulla sedia e sul rialzo, poi insieme sul blocco
    const CH = (L) => ({ p: [0, 0, 150], t: [.04, 0, 1], L, R: { k: [140, -36, 150], a: [142, -38, 14], t: [1, 0, 0] }, l: { h: [8, 84, 146], pole: [-1, .4, 0], d: [.3, 0, -1] }, r: { h: [8, -84, 146], pole: [-1, -.4, 0], d: [.3, 0, -1] } });
    const flex = [{ seg: 'thL', side: 'front', t: [.02, .75] }, { seg: 'torso', side: 'front', t: [-.02, .3], op: .6 }];
    D.comp_sedia_ginocchio = { az: 62, box: chair(6), keys: [[CH({ k: [140, 36, 150], a: [142, 38, 14], t: [1, 0, 0] }), 1.2, .4], [CH({ k: [122, 34, 226], a: [146, 36, 96], t: [1, 0, .15] }), 1.2, 3]], mus: flex, center: [60, 0, 170], still: 3 };
    D.comp_sedia_tesa = { az: 62, box: chair(6), keys: [[CH({ k: [126, 40, 82], a: [236, 46, 16], t: [.3, 0, 1] }), 1.2, .4], [CH({ k: [140, 40, 134], a: [260, 46, 118], t: [0, 0, 1] }), 1.4, 1.2]], mus: flex, center: [80, 0, 160], still: 2.6 };
    const lg = (z0, a, S, z) => { const c = Math.cos(a), q = Math.sin(a), H = z0 + 26, d = Math.sqrt(Math.max(1, 266 * 266 - (H - z) * (H - z))); return { a: [c * d, S * (q * d + 22), z], pole: [0, 0, 1], t: [.2, S * .1, 1] }; };
    const CR = (z0, a, zl, zr, x) => ({ p: [0, 0, z0 + 26], t: [.12, 0, 1], L: lg(z0, a, 1, zl), R: lg(z0, a, -1, zr), l: { h: [x, 40, 20], pole: [-1, 1, 0] }, r: { h: [x, -40, 20], pole: [-1, -1, 0] } });
    D.comp_rialzo = { az: 74, mat: mt, box: seat(80), keys: [[CR(80, .5, 16, 16, 74), 1.2, .4], [CR(80, .5, 70, 16, 74), 1.4, 1.2]], mus: flex, center: [90, 0, 110], still: 2.6 };
    { const Q = (x, z, tz) => ({ p: [x, 0, z], t: [1, 0, tz], n: [1, 0, .05], L: { a: [-62, 240, 14], pole: [0, 0, 1], t: [1, .15, 0] }, R: { k: [-70, -30, 14], a: [-212, -30, 12], t: [-1, 0, 0] }, l: { h: [80, 46, 26], pole: [-1, .4, 0], d: [1, 0, 0] }, r: { h: [80, -46, 26], pole: [-1, -.4, 0], d: [1, 0, 0] } });
      D.add_rockback_lato = { az: 40, mat: [-270, 170, -120, 280], keys: [[Q(-70, 153, -.02), 1.8, .5], [Q(-164, 117, -.06), 2.2, 1.4]], mus: [{ seg: 'thL', side: 'in' }], center: [-40, 60, 90], still: 3.6 }; }
    D.comp_blocco = { both: 1, az: 34, mat: mt, box: seat(26), keys: [[CR(26, .62, 16, 16, 100), 1.2, .4], [CR(26, .62, 70, 70, 100), 1.4, 1.2]], mus: [{ seg: 'thL', side: 'front' }, { seg: 'thR', side: 'front' }], center: [90, 0, 90], still: 2.6 };
  }

  // ---------------------------------------------------------------- montaggio
  const live = new Set(); let raf = 0; const t0 = performance.now();
  function loop(now) { raf = 0; for (const a of live) { if (!a.svg.isConnected) { live.delete(a); continue; } a.frame((now - t0) / 1000); } if (live.size) raf = requestAnimationFrame(loop); }
  function mount(host, id, view, opts) {
    const def = D[id]; if (!def || !host) return false;
    const svg = el('svg', { class: 'sanim', role: 'img', fill: 'none', 'aria-label': view === 'top' ? 'Animazione vista dall’alto' : 'Animazione in prospettiva' });
    host.innerHTML = ''; host.appendChild(svg);
    const frame = build(svg, def, view);
    if (opts && opts.still) { frame(def.still == null ? 0 : def.still); return true; }
    if (opts && opts.t != null) { frame(opts.t); return true; }
    frame((performance.now() - t0) / 1000); live.add({ svg, frame }); if (!raf) raf = requestAnimationFrame(loop);
    return true;
  }
  window.Stretch3D = { mount, has: id => !!D[id], ids: () => Object.keys(D), D };
})();
