// 1층 마을 「폐허 위의 피난처」. 바닥, 집, 성벽, 모닥불과 빛을 새로 그린다. 길과 막힌 칸, 사람과 귀환석의 자리는 그대로다. story3d.js 다음에 불러온다
(() => {
 "use strict";
 const H3 = window.H3, K = window.K4;
 if (!H3 || !H3.ok || !K) return;
 const {TH: TH, PI: PI, add: add, G: G, S: S, mat: mat, ball: ball, dome: dome, cyl: cyl, cone: cone, torus: torus, lathe: lathe, horn: horn} = H3.kit, {tint: tint, lock: lock, mix: mix} = K, sin = Math.sin, cos = Math.cos, abs = Math.abs, T = 32, TD = 1.6 / sin(.66);
 const box = (x, y, z, a, b, c) => new TH.BoxGeometry(x, y, z, a || 1, b || 1, c || 1);
 const rng = s => () => {
  s = s + 1831565813 | 0;
  let t = Math.imul(s ^ s >>> 15, 1 | s);
  t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
  return ((t ^ t >>> 14) >>> 0) / 4294967296;
 };
 let R = rng(5);
 const rr = (a, b) => a + R() * (b - a), pick = l => l[R() * l.length | 0];
 const col = new TH.Color, jit = (c, k) => {
  col.set(c).multiplyScalar(1 + (R() - .5) * k);
  return col.getHex();
 };
 // 도형을 제자리에 놓고, 휘게 하고, 위아래로 색을 번지게 한 뒤 넣는다. o: r 회전, s 크기, w 휘기, j 색 흔들림, glow, nl
  const put = (g, geo, c, p, o) => {
  o = o || {};
  const M = (new TH.Matrix4).compose(new TH.Vector3(...p || [ 0, 0, 0 ]), (new TH.Quaternion).setFromEuler(new TH.Euler(...o.r || [ 0, 0, 0 ])), new TH.Vector3(...o.s || [ 1, 1, 1 ]));
  geo.applyMatrix4(M);
  if (o.w) {
   const a = geo.attributes.position;
   for (let i = 0; i < a.count; i++) {
    const q = o.w(a.getX(i), a.getY(i), a.getZ(i));
    a.setXYZ(i, q[0], q[1], q[2]);
   }
   geo.computeVertexNormals();
  }
  if (o.glow) return add(g, geo, mat(c, 1), null, {
   noLine: true
  });
  const [a, b] = Array.isArray(c) ? c : [ c, 0 ], t = jit(a, o.j === void 0 ? .16 : o.j), d = b || shadeC(t, .62);
  geo.computeBoundingBox();
  const B = geo.boundingBox, h = Math.max(.001, B.max.y - B.min.y);
  add(g, tint(geo, (x, y) => mix(d, t, (y - B.min.y) / h)), 0, null, o.nl ? {
   noLine: true
  } : void 0);
 };
 const shadeC = (c, k) => {
  col.set(c).multiplyScalar(k);
  return col.getHex();
 };
 const lump = r => {
  const g = new TH.IcosahedronGeometry(r, 1), a = g.attributes.position, q = R() * 9;
  for (let i = 0; i < a.count; i++) {
   const x = a.getX(i), y = a.getY(i), z = a.getZ(i), n = 1 + sin(x * 7 / r + q) * cos(z * 6 / r + q * 2 + y * 5 / r) * .2;
   a.setXYZ(i, x * n, y * n, z * n);
  }
  g.computeVertexNormals();
  return g;
 };
 // 색과 빛. amb 전체 빛, top 북쪽 어둠
 const TH4 = {
  D: {
   wall: [ 10130080, 5524576 ],
   wood: 4863020,
   roof: [ [ 9062974, 7617076, 10247242 ], [ 5134962, 4081760, 6319236 ] ],
   stone: [ 9209492, 7630462, 10525350 ],
   amb: "#8d80a6",
   top: "#5e527e",
   glow: "255,160,72",
   tree: [ 4871752, 4082242, 5792848 ],
   trunk: 3813428,
   grass: "rgba(58,50,72,.5)",
   st: [ "#a09aa8", "#8a8494", "#b2acb8", "#767080" ],
   gap: "#3e384a",
   fly: "255,170,90"
  }
 }["D"];
 const L = [];
 // 빛: 화면 자리, 반지름, 세기
  const light = (x, y, h, r, k, c) => L.push({
  x: x * T,
  y: y * T - h * 15.8,
  h: h,
  r: r,
  k: k || 1,
  c: c || TH4.glow,
  s: R() * 9
 });
 // ── 부품 ──
  const window4 = (g, x, y, z, k, W, sh) => {
  put(g, box(.92 * k, 1.06 * k, .14, 2, 3, 1), TH4.wood, [ x, y, z ], {
   w: W
  });
  put(g, (() => {
   const s = new TH.Shape;
   s.moveTo(-.34, -.42);
   s.lineTo(.34, -.42);
   s.lineTo(.34, .16);
   s.quadraticCurveTo(.32, .44, 0, .46);
   s.quadraticCurveTo(-.32, .44, -.34, .16);
   const e = new TH.ExtrudeGeometry(s, {
    depth: .06,
    bevelEnabled: false,
    curveSegments: 6
   });
   e.scale(k * 1, k * 1, 1);
   return e;
  })(), 16764788, [ x, y, z + .06 ], {
   glow: 1,
   w: W
  });
  for (const [a, b, c, d] of [ [ .05, .9, 0, 0 ], [ .7, .05, 0, -.02 ], [ .7, .05, 0, -.26 ] ]) put(g, box(a * k, b * k, .05), shadeC(TH4.wood, .8), [ x + c, y + d * k, z + .14 ], {
   w: W,
   nl: 1
  });
  put(g, box(1.12 * k, .12, .26), shadeC(TH4.wood, 1.25), [ x, y - .56 * k, z + .1 ], {
   w: W
  });
  if (sh) for (const q of [ -1, 1 ]) put(g, box(.36 * k, .96 * k, .07, 1, 3, 1), sh, [ x + q * .66 * k, y, z + .1 ], {
   r: [ 0, q * -.35, q * .04 ],
   w: W
  });
 };
 const door4 = (g, x, z, c, W, k) => {
  k = k || 1;
  put(g, lathe([ [ .001, 0 ], [ .74 * k, 0 ], [ .74 * k, .12 ], [ .001, .12 ] ]), TH4.wood, [ x, 1.28 * k, z ], {
   r: [ PI / 2, 0, 0 ],
   s: [ 1, 1, 1 ],
   w: W
  });
  put(g, box(1.48 * k, 1.36 * k, .14, 2, 3, 1), TH4.wood, [ x, .72 * k, z + .04 ], {
   w: W
  });
  put(g, cyl(.58 * k, .58 * k, .12, 20), c, [ x, 1.3 * k, z + .1 ], {
   r: [ PI / 2, 0, 0 ],
   w: W
  });
  for (let i = 0; i < 4; i++) put(g, box(.275 * k, 1.3 * k, .1, 1, 3, 1), c, [ x + .285 * (i - 1.5) * k, .68 * k, z + .12 ], {
   w: W,
   j: .3
  });
  for (const y of [ .42, 1.12 ]) put(g, box(.95 * k, .07, .05), 3025460, [ x - .08, y * k, z + .19 ], {
   w: W,
   nl: 1
  });
  put(g, ball(.075, 8, 6), 14198856, [ x + .38 * k, .78 * k, z + .22 ], {
   w: W
  });
  for (let i = 0; i < 2; i++) put(g, box(1.7 - i * .35, .14, .5), pick(TH4.stone), [ x, .07 + i * .12, z + .5 - i * .2 ]);
 };
 const stones = (g, x0, x1, z, rows, y0, W, sz) => {
  sz = sz || .42;
  for (let j = 0; j < rows; j++) for (let x = x0 + rr(0, .15); x < x1; ) {
   const w = sz * rr(.7, 1.5), h = sz * rr(.62, .8);
   if (x + w > x1 + .15) break;
   const c = pick(TH4.stone);
   put(g, box(w * .94, h, .3, 1, 1, 1), c, [ x + w / 2, y0 + (j + .5) * sz * .72, z + rr(-.03, .05) ], {
    r: [ 0, 0, rr(-.05, .05) ],
    w: W,
    j: .3
   });
   x += w;
  }
 };
 const ivy = (g, x, y0, y1, z, n, W, c) => {
  for (let i = 0; i < n; i++) {
   const y = rr(y0, y1), q = new TH.OctahedronGeometry(rr(.1, .19), 0);
   put(g, q, c || pick([ 5143114, 3957316, 6589006 ]), [ x + rr(-.28, .28) * (1 - (y - y0) / (y1 - y0) * .5), y, z + rr(0, .1) ], {
    s: [ 1, 1, .5 ],
    r: [ 0, 0, rr(0, 3) ],
    w: W
   });
  }
 };
 // 앞쪽 지붕: 크기가 제각각인 기와를 겹쳐 얹는다. ty 'th'는 이엉
  const roof4 = (g, w, y0, z0, y1, z1, cs, W, ty) => {
  const len = Math.hypot(z0 - z1, y1 - y0), an = Math.atan2(y1 - y0, z0 - z1);
  put(g, box(w * .97, .14, len, 10, 1, 4), shadeC(cs[1], .5), [ 0, (y0 + y1) / 2 - .06, (z0 + z1) / 2 ], {
   r: [ an, 0, 0 ],
   w: W
  });
  if (ty === "th") {
   const n = 7;
   for (let j = 0; j < n; j++) {
    const t = j / (n - 1), m = Math.round(w / .42);
    for (let i = 0; i < m; i++) {
     const x = -w / 2 + (i + .5 + j % 2 * .5) * w / m, yy = y0 + (y1 - y0) * t, zz = z0 + (z1 - z0) * t, q = .72 * len / n + .35;
     put(g, cone(.24, q * 1.7, 5), pick(cs), [ x + rr(-.05, .05), yy + .12 - sin(an) * q * .3, zz + .1 + cos(an) * q * .3 ], {
      r: [ an + PI / 2 + .12, 0, rr(-.1, .1) ],
      s: [ 1, 1, .5 ],
      w: W,
      j: .26
     });
    }
   }
  } else {
   const n = Math.round(len / .36);
   for (let j = 0; j < n; j++) {
    const t = (j + .5) / n, yy = y0 + (y1 - y0) * t, zz = z0 + (z1 - z0) * t;
    for (let x = -w / 2 - j % 2 * .16; x < w / 2; ) {
     const q = rr(.3, .52);
     R() > .02 && put(g, box(q * .95, .085, .56), pick(cs), [ Math.min(w / 2, x + q / 2), yy + .07 + rr(0, .05), zz + rr(-.03, .06) ], {
      r: [ an - .13, rr(-.06, .06), rr(-.03, .03) ],
      w: W,
      j: .3
     });
     x += q;
    }
   }
  }
  for (let x = -w / 2; x < w / 2 + .1; x += .5) put(g, box(.54, .2, .4), shadeC(pick(cs), .8), [ x, y1 + .12, z1 ], {
   r: [ 0, rr(-.1, .1), rr(-.06, .06) ],
   w: W,
   j: .3
  });
 };
 const chimney = (g, x, z, y0, h, W) => {
  for (let i = 0; i < h / .34; i++) for (const k of [ -1, 1 ]) put(g, box(.42 + rr(0, .08), .33, .7), pick(TH4.stone), [ x + k * .21 + i % 2 * .05, y0 + i * .34, z ], {
   w: W,
   j: .3
  });
  put(g, box(1.08, .16, .92), shadeC(TH4.stone[1], .8), [ x, y0 + h + .05, z ], {
   w: W
  });
 };
 const potion = (g, x, y, z, c) => {
  put(g, ball(.14, 10, 8), c, [ x, y + .12, z ]);
  put(g, cyl(.05, .05, .14, 6), 15260868, [ x, y + .29, z ]);
 };
 const barrel = (g, x, z, c) => {
  put(g, lathe([ [ .001, 0 ], [ .25, .01 ], [ .32, .4 ], [ .25, .78 ], [ .001, .79 ] ]), c || 8016438, [ x, 0, z ]);
  for (const y of [ .16, .62 ]) put(g, torus(.285, .035), 3816006, [ x, y, z ], {
   r: [ PI / 2, 0, 0 ]
  });
 };
 const crate = (g, x, z, k, r) => {
  const s = S(g, x, 0, z, r || 0);
  put(s, box(.7 * k, .62 * k, .62 * k), 8017462, [ 0, .31 * k, 0 ]);
  for (const y of [ .06, .56 ]) put(s, box(.78 * k, .1, .7 * k), 5519402, [ 0, y * k, 0 ]);
 };
 const awning = (g, x, w, y, z, d, c1, c2, W) => {
  const n = Math.round(w / .36);
  for (let i = 0; i < n; i++) {
   const X = x + (i + .5) * w / n - w / 2, c = i % 2 ? c1 : c2;
   put(g, box(w / n + .01, .07, d, 1, 1, 5), c, [ X, y, z ], {
    r: [ .46, 0, 0 ],
    w: (a, b, e) => {
     const q = [ a, b - sin((e - z + d / 2) / d * PI) * .12, e ];
     return W ? W(...q) : q;
    },
    j: .08
   });
   put(g, dome(w / n / 2), c, [ X, y - d * .23, z + d * .45 ], {
    r: [ PI, 0, 0 ],
    s: [ 1, 1.1, .4 ],
    w: W,
    j: .08
   });
  }
  for (const k of [ -1, 1 ]) put(g, cyl(.05, .06, 1.75, 7), TH4.wood, [ x + k * (w / 2 - .06), .87, z + d * .42 ]);
 };
 const stall = (g, x, z, c1, c2, W) => {
  awning(g, x, 2.7, 2, z + .15, 1.2, c1, c2, W);
  put(g, box(2.5, .74, .62, 5, 1, 1), 8016438, [ x, .37, z + .25 ]);
  for (let i = 0; i < 6; i++) put(g, box(.06, .7, .04), 4861988, [ x - 1.1 + i * .44, .38, z + .57 ], {
   nl: 1
  });
  put(g, box(2.66, .1, .78), 10120260, [ x, .78, z + .25 ]);
  [ 13125722, 5814432, 14723144, 9071304, 5935824 ].forEach((c, i) => potion(g, x - 1 + i * .42, .83, z + .3 + i % 2 * .12, c));
  put(g, ball(.17, 10, 8), 15260864, [ x + 1.05, .98, z + .3 ]);
 };
 const forge = (g, x, z) => {
  const f = S(g, x, 0, z);
  for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) j < 3 && j > 0 && (i === 1 || i === 2) || put(f, lump(.3), pick(TH4.stone), [ .46 * (i - 1.5), .2 + j * .34, 0 ], {
   s: [ 1, .8, 1.1 ],
   j: .3
  });
  put(f, box(1.6, 1.3, .7), 2759708, [ 0, .7, -.22 ]);
  put(f, ball(.42, 12, 9), 16747052, [ 0, .52, .1 ], {
   glow: 1,
   s: [ 1, .8, .4 ]
  });
  put(f, ball(.24, 10, 8), 16769162, [ 0, .46, .2 ], {
   glow: 1,
   s: [ 1, .8, .5 ]
  });
  put(f, box(2, .18, 1), shadeC(TH4.stone[1], .75), [ 0, 1.52, -.05 ]);
 };
 const anvil = (g, x, z) => {
  const a = S(g, x, 0, z, .2);
  put(a, cyl(.28, .34, .46, 10), 6964784, [ 0, .23, 0 ]);
  put(a, box(.3, .22, .26), 5001826, [ 0, .56, 0 ]);
  put(a, box(.78, .2, .36), 8028818, [ 0, .76, 0 ]);
  put(a, cone(.17, .44, 8), 8028818, [ -.56, .76, 0 ], {
   r: [ 0, 0, PI / 2 ]
  });
  put(a, cyl(.03, .03, .6, 6), 8014890, [ .12, .92, .05 ], {
   r: [ 0, .4, PI / 2 ]
  });
  put(a, box(.17, .17, .3), 5923442, [ .42, .94, -.06 ], {
   r: [ 0, .4, 0 ]
  });
 };
 const sign = (g, x, y, z, k, W) => {
  put(g, horn([ [ 0, .45, -.4 ], [ 0, .5, .1 ], [ 0, .42, .4 ] ], .04, 8, 1), 3024948, [ x, y, z ], {
   w: W
  });
  put(g, box(.95, .62, .09, 2, 2, 1), 8016438, [ x, y, z + .3 ], {
   r: [ 0, 0, .05 ],
   w: W
  });
  if (k) {
   put(g, ball(.15, 10, 8), 5814432, [ x, y - .05, z + .36 ], {
    w: W,
    s: [ 1, 1, .5 ]
   });
   put(g, box(.09, .16, .06), 15260868, [ x, y + .14, z + .37 ], {
    w: W,
    nl: 1
   });
  } else {
   put(g, box(.44, .17, .06), 12107980, [ x, y + .09, z + .37 ], {
    w: W,
    nl: 1
   });
   put(g, box(.08, .34, .06), 11041352, [ x, y - .07, z + .37 ], {
    w: W,
    nl: 1
   });
  }
 };
 const oldTree = leaf => (g, k) => {
  const a = R() * 6, tr = TH4.trunk, h = rr(1.3, 1.7);
  put(g, horn([ [ rr(-.1, .1), 0, 0 ], [ .1, .5, 0 ], [ -.08, 1, .02 ], [ .08, h, 0 ] ], .24, 10, .5), tr);
  for (let i = 0; i < 4; i++) {
   const b = a + i * 1.57;
   put(g, horn([ [ 0, .16, 0 ], [ cos(b) * .32, .1, sin(b) * .32 ], [ cos(b) * .56, -.05, sin(b) * .56 ] ], .1, 6, .3), tr);
  }
  if (leaf) {
   const c = pick(TH4.tree);
   for (let i = 0; i < 6; i++) {
    const b = i * 1.05 + a, q = i ? .52 : 0;
    put(g, lump(i ? rr(.4, .55) : .62), [ shadeC(c, 1.15), shadeC(c, .5) ], [ cos(b) * q + .05, h + .3 + (i ? rr(-.12, .3) : .42), sin(b) * q * .8 ], {
     s: [ 1.1, .82, 1 ],
     j: .3
    });
   }
  } else for (let i = 0; i < 5; i++) {
   const b = a + i * 1.26, y = h * (.6 + i * .09);
   put(g, horn([ [ 0, y, 0 ], [ cos(b) * .4, y + .35, sin(b) * .3 ], [ cos(b + .4) * .62, y + .9, sin(b) * .4 ] ], .07, 7, .15), tr);
  }
 };
 const rubble = (g, k) => {
  for (let i = 0; i < 4; i++) put(g, box(rr(.4, .8), rr(.3, .6), rr(.4, .6)), pick(TH4.stone), [ rr(-.5, .5), rr(.12, .3), rr(-.35, .35) ], {
   r: [ rr(-.3, .3), R() * 3, rr(-.3, .3) ],
   j: .3
  });
  R() < .6 && put(g, cyl(.27, .3, rr(.7, 1.5), 9), pick(TH4.stone), [ rr(-.2, .2), .5, -.2 ], {
   r: [ 0, 0, rr(-.12, .12) ]
  });
 };
 const wall4 = (g, x, y) => {
  const side = x === 0 || x === 25;
  stones(g, -.8, .8, .3, 4 + (R() * 3 | 0), 0, null, .52);
  put(g, box(1.6, rr(1.1, 1.6), side ? TD : 1), shadeC(TH4.stone[1], .7), [ 0, .6, -.2 ]);
  R() < .4 && ivy(g, 0, .1, 1.5, .48, 7);
  if (R() < .16) {
   put(g, cone(.1, .3, 6), 16751164, [ 0, 1.75, .45 ], {
    glow: 1
   });
   put(g, cyl(.06, .1, .4, 6), 3024948, [ 0, 1.45, .45 ]);
   light(x + .5, y + .7, 1.8, 90, .8);
  }
 };
 // ── 살림 흔적 ── 벨라 가게 뒤 감자밭, 쪽지 게시판, 덧댄 지붕과 창. 모두 막힌 칸을 만들지 않는다
  const potato = g => {
  const s = P(g, 4.75, 3.35);
  for (let j = 0; j < 3; j++) {
   const z = (j - 1) * 1.02;
   put(s, ball(.5, 18, 8), [ 7228994, 3812640 ], [ 0, .02, z ], {
    s: [ 3.5, .42, .62 ],
    j: .1
   });
   for (let i = 0; i < 5; i++) {
    const x = (i - 2) * .64 + rr(-.08, .08), k = rr(.85, 1.15);
    for (let n = 0; n < 6; n++) {
     const a = n * 1.05 + i;
     put(s, ball(.17, 7, 5), pick([ 7313994, 5736000, 8892506 ]), [ x + cos(a) * .19 * k, .33 + n % 3 * .07, z + sin(a) * .15 * k ], {
      s: [ 1.25, .5, .8 ],
      r: [ sin(a) * .5, -a, cos(a) * .5 ]
     });
    }
    if ((i + j) % 2) for (let n = 0; n < 3; n++) put(s, ball(.055, 6, 5), n ? 16776176 : 13152480, [ x + (n - 1) * .1, .56 + n % 2 * .05, z + .06 ], {
     nl: 1
    });
   }
  }
  for (let i = 0; i < 7; i++) put(s, box(.1, .72 + rr(0, .16), .09), 7030330, [ -1.98 + i * .66, .36, -1.75 ], {
   r: [ 0, 0, rr(-.09, .09) ]
  });
  for (const y of [ .3, .56 ]) put(s, box(4.1, .09, .06), 8016438, [ 0, y, -1.68 ], {
   r: [ 0, 0, .012 ]
  });
  // 바구니와 캔 감자, 꽂아 둔 삽
    put(s, lathe([ [ .001, 0 ], [ .26, .01 ], [ .34, .3 ], [ .3, .3 ], [ .001, .2 ] ]), 11041862, [ 2.05, 0, 1.25 ]);
  for (let i = 0; i < 6; i++) put(s, ball(.12, 8, 6), pick([ 13935988, 12095582 ]), [ 2.05 + cos(i) * .14, .3 + i % 2 * .07, 1.25 + sin(i) * .13 ], {
   s: [ 1.2, .85, 1 ]
  });
  put(s, ball(.11, 8, 6), 13935988, [ 1.55, .08, 1.5 ], {
   s: [ 1.2, .8, 1 ]
  });
  put(s, cyl(.035, .035, 1.15, 6), 9070654, [ -2.15, .72, .9 ], {
   r: [ 0, 0, .14 ]
  });
  put(s, box(.3, .1, .07), 9070654, [ -2.23, 1.3, .9 ], {
   r: [ 0, 0, .14 ]
  });
  put(s, box(.27, .34, .05), 9212070, [ -2.07, .16, .9 ], {
   r: [ 0, 0, .14 ]
  });
  light(4.8, 3.2, .5, 96, .55);
 };
 const board = g => {
  const s = P(g, 9.05, 13.35), W = [ 8016438, 4861988 ];
  for (const k of [ -1, 1 ]) put(s, cyl(.08, .1, 2.15, 7), TH4.wood, [ k * 1, 1.07, 0 ], {
   r: [ 0, 0, k * -.03 ]
  });
  for (let i = 0; i < 4; i++) put(s, box(1.98, .3, .08), W, [ 0, .82 + i * .31, .02 ], {
   r: [ 0, 0, rr(-.015, .015) ],
   j: .24
  });
  for (const k of [ -1, 1 ]) for (let i = 0; i < 4; i++) put(s, box(.68, .08, .36), pick(TH4.roof[0]), [ k * (.98 - i * .29), 2.12 + i * .1, .08 ], {
   r: [ .3, 0, k * -.33 ]
  });
  [ [ -.66, 1.6, .06, 16115400 ], [ -.2, 1.68, -.08, 15259840 ], [ .3, 1.58, .05, 16246996 ], [ .7, 1.7, -.05, 14208712 ], [ -.55, 1.08, -.07, 14998244 ], [ 0, 1.13, .1, 16115400 ], [ .56, 1.06, -.1, 16246996 ] ].forEach(([x, y, a, c], i) => {
   const h = i % 3 ? .36 : .44;
   put(s, box(.34, h, .02), [ c, shadeC(c, .82) ], [ x, y, .085 ], {
    r: [ -.06, 0, a ],
    j: .04
   });
   for (let n = 0; n < 3; n++) put(s, box(.22 - n * .04, .02, .012), 7034458, [ x - n * .02, y + .06 - n * .08, .105 ], {
    nl: 1,
    r: [ -.06, 0, a ]
   });
   put(s, ball(.032, 6, 5), [ 14198856, 10120900, 13125722 ][i % 3], [ x, y + h / 2 - .05, .115 ], {
    nl: 1
   });
  });
  put(s, torus(.05, .012), 3024948, [ 1.16, 1.86, .1 ]);
  put(s, box(.17, .24, .17), 16764788, [ 1.16, 1.66, .1 ], {
   glow: 1
  });
  for (const y of [ 1.52, 1.8 ]) put(s, box(.22, .05, .22), 3024948, [ 1.16, y, .1 ], {
   nl: 1
  });
  light(9.45, 13.4, 1.5, 100, .95);
 };
 const patches = g => {
  // 벨라의 지붕: 색이 다른 판자와 천을 덧대고 못질했다
    let s = P(g, 8.5, 6.95), an = Math.atan2(1.15, 2.45), on = (x, t) => [ x, 1.85 + 1.15 * t - .28 * (1 - (x / 3.4) ** 2) + sin(x * 2.1) * .06 + .24, .55 - 2.45 * t ];
  for (let i = 0; i < 4; i++) {
   put(s, box(.34, .07, 1.12 + rr(-.12, .12)), pick([ 11042398, 9267026, 12556146 ]), on(-1.75 + i * .35, .42), {
    r: [ an, rr(-.05, .05), 0 ],
    j: .2
   });
  }
  for (const t of [ .3, .56 ]) put(s, box(1.5, .06, .13), 7030330, on(-1.22, t).map((v, i) => i === 1 ? v + .07 : v), {
   r: [ an, 0, -.04 ]
  });
  put(s, box(.98, .05, .86, 3, 1, 3), [ 7304368, 5264010 ], on(.75, .74), {
   r: [ an, .18, 0 ]
  });
  for (let i = 0; i < 8; i++) {
   const p = on(.75 + (i % 4 - 1.5) * .27, .74 + (i < 4 ? .13 : -.15));
   put(s, box(.09, .05, .025), 15260868, [ p[0], p[1] + .06, p[2] ], {
    r: [ an, .3, 0 ],
    nl: 1
   });
  }
  // 깨진 창에 덧댄 판자
    for (const [y, a] of [ [ 1.36, .2 ], [ .98, -.14 ] ]) put(s, box(1.02, .15, .05), 10120260, [ -2.1, y, .24 ], {
   r: [ 0, 0, a ]
  });
  // 고든의 처마: 양철 조각
    s = P(g, 17.5, 6.95);
  put(s, box(.95, .05, .8), [ 10135216, 6186890 ], [ -2.55, 2.62, .1 ], {
   r: [ .34, .1, .04 ]
  });
  for (const x of [ -2.9, -2.2 ]) for (const z of [ -.16, .36 ]) put(s, ball(.035, 6, 5), 3024948, [ x, 2.76 - z * .34 - .04, z + .04 ], {
   nl: 1
  });
  put(s, box(.86, .13, .05), 9267026, [ 1.9, 3.12, .16 ], {
   r: [ 0, 0, -.24 ]
  });
 };
 // 바람개비: 바람이 약해졌다 세졌다 하며 돈다
  const MILL = [ [ 3.2, 2.55, 0 ], [ 6.35, 2.6, 1 ], [ 8.05, 13.55, 2 ], [ 11, 5.6, 3 ], [ 20.1, 8.6, 4 ] ];
 H3.def("windmill", () => {
  const root = new TH.Group, m = {
   root: root
  }, s = G(root, 0, 0, 0);
  R = rng(9);
  put(s, cyl(.035, .05, 1.5, 6), 9070654, [ 0, .75, 0 ]);
  m.w = G(root, 0, 1.52, .1);
  for (let i = 0; i < 4; i++) {
   const q = G(m.w, 0, 0, 0), c = [ 15247448, 14208712, 13144276, 16115400 ][i], sh = new TH.Shape;
   q.rotation.z = i * PI / 2;
   sh.moveTo(0, 0);
   sh.quadraticCurveTo(.34, .02, .5, .3);
   sh.quadraticCurveTo(.3, .42, .02, .36);
   sh.lineTo(0, 0);
   put(q, new TH.ExtrudeGeometry(sh, {
    depth: .03,
    bevelEnabled: false,
    curveSegments: 4
   }), [ c, shadeC(c, .7) ], [ 0, 0, 0 ], {
    r: [ 0, -.22, 0 ],
    j: .05
   });
  }
  add(m.w, ball(.075, 8, 6), 14198856, [ 0, 0, .06 ]);
  return m;
 }, (m, s) => {
  const t = s.time;
  m.root.rotation.set(-.28, .12, sin(t * 1.3) * .05);
  m.w.rotation.z = -(t * 2.6 + sin(t * .55) * 2.6);
 });
 // ── 집 ──
 // B: 둥글고 불룩한 벨라의 집과 낮고 무거운 고든의 집. A는 높고 뾰족하게 쓴다
  const smoke = [], P = (g, x, y) => {
  const p = H3.at(x * T, y * T);
  return S(g, p[0], 0, p[1]);
 };
 const hakun = g => {
  let s = P(g, 23.2, 7);
  put(s, lathe([ [ .001, .12 ], [ .36, .16 ], [ .5, .42 ], [ .42, .72 ], [ .48, .78 ], [ .38, .8 ], [ .001, .7 ] ]), 3420220);
  add(s, cyl(.4, .4, .03, 14), mat(11563263, 1), [ 0, .75, 0 ]);
  for (const [x, z, r] of [ [ .1, .1, .12 ], [ -.15, 0, .09 ], [ .05, -.16, .08 ] ]) add(s, ball(r, 8, 6), mat(14725375, 1), [ x, .78, z ]);
  for (let i = 0; i < 3; i++) add(s, cone(.13, .3, 6), mat(i ? 16742960 : 16760896, 1), [ .24 * (i - 1), .08, .28 ]);
  light(23.2, 7, .8, 92, 1, "190,120,255");
  s = P(g, 20.7, 6.7);
  put(s, cyl(.07, .09, 1.8, 7), TH4.wood, [ 0, .9, 0 ]);
  put(s, ball(.25, 10, 8), 15393484, [ 0, 1.85, 0 ]);
  for (const k of [ -1, 1 ]) {
   add(s, ball(.065, 7, 5), mat(11563263, 1), [ k * .1, 1.86, .22 ]);
   put(s, horn([ [ k * .18, 1.98, 0 ], [ k * .45, 2.1, 0 ], [ k * .48, 2.45, 0 ] ], .06, 7), 15393484);
   put(s, box(.2, .5, .04), k > 0 ? 8016560 : 11041332, [ k * .16, 1.3, .08 ], {
    r: [ 0, 0, k * .12 ]
   });
  }
 };
 // ── 동료들의 살림 ── 넓게 벌어진 자리마다 그 사람의 물건과 작은 불빛을 둔다. 그 사람이 마을에 있을 때만 보이고, 막힌 칸은 만들지 않는다
 const CAMP = {
  tobi(g, x, y) { // 주워 모은 잡동사니와 제 키에 맞춘 이불 천막
   let s = P(g, x - 1.7, y - .7);
   put(s, cone(.95, 1.35, 5), [ 9072218, 4861988 ], [ 0, .66, 0 ], { r: [ 0, .5, 0 ] });
   put(s, cone(.36, .85, 3), 2759708, [ .1, .4, .68 ], { r: [ -.3, 0, 0 ], s: [ 1, 1, .4 ], nl: 1 });
   put(s, box(.42, .36, .05), 5930104, [ -.38, .72, .5 ], { r: [ -.5, -.3, .2 ], nl: 1 });
   s = P(g, x + 1.35, y - .5);
   put(s, box(.8, .5, .6), TH4.wood, [ 0, .25, 0 ], { j: .3 });
   put(s, cyl(.17, .13, .36, 9), 12094530, [ -.2, .66, .05 ], { r: [ 0, 0, .35 ] });
   put(s, torus(.2, .06), 9079434, [ .22, .72, .1 ], { r: [ .3, .3, 0 ] });
   put(s, ball(.17, 9, 7), 13144128, [ .62, .17, .25 ]);
   add(s, ball(.12, 8, 6), mat(16765286, 1), [ 0, .98, -.05 ]);
   put(s, cyl(.03, .03, .5, 5), 3024948, [ 0, .75, -.1 ]);
   light(x + 1.35, y - .5, .9, 78, .85);
  },
  maren(g, x, y) { // 흰 천을 덮은 작은 제단과 촛불
   const s = P(g, x - 1.5, y - .55);
   put(s, box(1.25, .62, .7), pick(TH4.stone), [ 0, .31, 0 ], { j: .2 });
   put(s, box(.62, .05, .76), 15262930, [ 0, .65, 0 ]);
   put(s, box(.62, .42, .04), 15262930, [ 0, .44, .38 ]);
   put(s, box(.09, .26, .03), 14135360, [ 0, .44, .41 ], { nl: 1 });
   put(s, box(.24, .07, .03), 14135360, [ 0, .49, .41 ], { nl: 1 });
   for (const [a, h] of [ [ -.45, .3 ], [ .42, .42 ], [ .2, .22 ] ]) {
    put(s, cyl(.065, .075, h, 8), 15788250, [ a, .62 + h / 2, -.05 ]);
    add(s, cone(.05, .15, 6), mat(16765286, 1), [ a, .72 + h, -.05 ]);
   }
   light(x - 1.5, y - .55, 1, 88, .95);
  },
  kaira(g, x, y) { // 무기 걸이와 짚 허수아비
   let s = P(g, x - 1.75, y - .6);
   for (const k of [ -1, 1 ]) put(s, cyl(.06, .08, 1.2, 7), TH4.wood, [ k * .6, .6, 0 ]);
   for (const h of [ .45, 1.05 ]) put(s, box(1.4, .09, .1), TH4.wood, [ 0, h, 0 ]);
   for (const [a, c] of [ [ -.32, 11186376 ], [ .05, 9079434 ], [ .38, 11186376 ] ]) {
    put(s, box(.13, 1.25, .05), c, [ a, .98, .14 ], { r: [ -.12, 0, .04 ] });
    put(s, box(.26, .06, .08), 11041332, [ a, .4, .16 ]);
   }
   s = P(g, x + 1.45, y + .35);
   put(s, cyl(.06, .07, 1.5, 7), TH4.wood, [ 0, .75, 0 ]);
   put(s, box(1.2, .1, .1), TH4.wood, [ 0, 1.05, 0 ]);
   put(s, cyl(.27, .34, .72, 10), 13148234, [ 0, .95, 0 ], { j: .3 });
   put(s, ball(.23, 10, 8), 14200922, [ 0, 1.52, 0 ]);
   for (const h of [ .78, 1.12 ]) put(s, torus(.3, .035), 8016560, [ 0, h, 0 ], { r: [ PI / 2, 0, 0 ] });
   light(x - .9, y - .3, 1, 70, .55);
  },
  iren(g, x, y) { // 화살이 꽂힌 과녁
   const s = P(g, x + 2, y + .1);
   for (const k of [ -1, 1 ]) put(s, cyl(.05, .06, 1.5, 6), TH4.wood, [ k * .42, .7, -.12 ], { r: [ -.12, 0, k * .16 ] });
   [ [ .62, 14200922 ], [ .47, 12863036 ], [ .31, 15262930 ], [ .15, 12863036 ] ].forEach(([ r, c ], i) => put(s, cyl(r, r, .12, 18), c, [ 0, 1, .02 + i * .035 ], { r: [ PI / 2 - .12, 0, 0 ], nl: i ? 1 : 0 }));
   for (const [a, b] of [ [ .05, 1.05 ], [ -.16, .9 ], [ .3, 1.28 ] ]) {
    put(s, cyl(.022, .022, .6, 5), 14200922, [ a, b, .45 ], { r: [ PI / 2 - .2, 0, 0 ], nl: 1 });
    put(s, box(.13, .13, .16), 13027064, [ a, b + .06, .74 ], { r: [ -.2, 0, .78 ], nl: 1 });
   }
   light(x + 1.8, y + .3, 1.1, 74, .6);
  },
  noah(g, x, y) { // 켜 둔 등불 셋을 건 가지
   const s = P(g, x - 1.35, y - .55);
   put(s, cyl(.07, .1, 1.9, 7), 3813428, [ 0, .95, 0 ]);
   put(s, horn([ [ 0, 1.75, 0 ], [ -.4, 2.05, .05 ], [ -.75, 1.85, .1 ] ], .055, 8, .4), 3813428);
   put(s, horn([ [ 0, 1.5, 0 ], [ .4, 1.8, .05 ], [ .72, 1.62, .1 ] ], .055, 8, .4), 3813428);
   for (const [a, h, c] of [ [ -.72, 1.42, 11061503 ], [ .7, 1.2, 16765286 ], [ .32, .2, 11061503 ] ]) {
    add(s, cyl(.13, .13, .24, 6), mat(c, 1), [ a, h, .1 ]);
    for (const q of [ -.15, .15 ]) put(s, cyl(.16, .17, .07, 6), 3024948, [ a, h + q, .1 ]);
    h > 1 && put(s, cyl(.015, .015, .25, 4), 3024948, [ a, h + .28, .1 ]);
   }
   light(x - 1.35, y - .5, 1.2, 98, .95, "170,200,255");
  }
 };
 const folk = z => z.npcs.filter(n => CAMP[n.ally] && !n.ward);
 const camps = (g, z) => folk(z).forEach(n => { R = rng(n.x | 0); CAMP[n.ally](g, n.x / T, n.y / T); });
 // 광장에서 이어지는 디딤돌과 밟아 다진 땅. [시작, 굽이, 끝]
 const TRAIL = { shaman: [ [ 18.6, 8.9 ], [ 20.2, 9 ], [ 21.4, 7.9 ] ], tobi: [ [ 8.1, 12.6 ], [ 6.4, 13.1 ], [ 4.5, 12.4 ] ], maren: [ [ 9.2, 15 ], [ 6.6, 15.8 ], [ 4.6, 17.1 ] ], noah: [ [ 10.4, 14.4 ], [ 9.6, 16 ], [ 8, 17.2 ] ], iren: [ [ 14, 14.4 ], [ 15.2, 15.8 ], [ 16.5, 16.5 ] ], kaira: [ [ 21.4, 10.9 ], [ 22, 11.3 ], [ 22.4, 11.8 ] ] };
 const trails = (g, z, q) => {
  const ids = [ "shaman", ...folk(z).map(n => n.ally) ];
  for (const id of ids) {
   const [ a, b, c ] = TRAIL[id], n = id === "kaira" ? 3 : 7, e = z.npcs.find(n => n.id === id || n.ally === id);
   if (e) { g.save(); g.translate(e.x, e.y + 6); g.scale(1, .58); const o = g.createRadialGradient(0, 0, 6, 0, 0, 74); o.addColorStop(0, "rgba(122,98,92,.75)"); o.addColorStop(.6, "rgba(112,90,90,.45)"); o.addColorStop(1, "rgba(100,80,90,0)"); g.fillStyle = o; g.fillRect(-80, -80, 160, 160); g.restore(); }
   for (let i = 0; i < n; i++) {
    const t = (i + .3) / n, u = 1 - t, x = (u * u * a[0] + 2 * u * t * b[0] + t * t * c[0]) * T + q(-9, 9), y = (u * u * a[1] + 2 * u * t * b[1] + t * t * c[1]) * T + q(-8, 8), w = q(5.5, 11.5), h = w * q(.55, .68), r = q(-.2, .2);
    for (const [d, f, k] of [ [ 2.6, TH4.gap, 1.08 ], [ 0, [ "#8f8a90", "#7d7880", "#9a948f", "#6d6872" ][i % 4], 1 ], [ -1.6, "rgba(255,240,225,.16)", .72 ] ]) { g.fillStyle = f; g.beginPath(); g.ellipse(x, y + d, w * k, h * k, r, 0, 6.283); g.fill(); }
   }
  }
 };
 // ── 마을을 지키는 밤 ── 읽는 값은 z.nw(싸움)와 z.nwP(이긴 기록)뿐이다. 규칙은 만지지 않는다
 // z.nw = {ph:'bell'|'set'|'on'|'win'|'lose', fire:0~1, ring:0~1, G:{n,e,s:{hp,warn,who,hit:0~.3,fix}}} , z.nwP = {win:1, keep:['n','e','s']}
 let NZ = null, nvF = 1;
 const NGATE = { n: [ 13, 2.6 ], e: [ 23.4, 10 ], s: [ 13, 17.4 ] }, NBELL = [ 10.2, 14.6 ], NHIT = {};
 const nvPh = z => z.nw ? z.nw.ph : "", nvDark = z => /^(set|on|lose|win)$/.test(nvPh(z)), nvOpen = z => nvDark(z) || !!z.nwP;
 // 남쪽 담장에서 무너지는 두 칸
 const nvSkip = (z, x, y) => y === 19 && (x === 12 || x === 13) && nvOpen(z);
 const nvBuild = (g, z) => {
  NZ = z;
  if (!z.nw && !z.nwP) return;
  R = rng(1313);
  let s = P(g, 13, 19.45);
  if (!nvOpen(z)) { // 종을 치기 전: 금이 가서 기둥으로 받쳐 둔 담
   for (const k of [ -1, 1 ]) {
    put(s, cyl(.09, .11, 2.1, 7), TH4.wood, [ k * .85, .72, .95 ], { r: [ -.62, 0, k * .12 ] });
    put(s, box(.7, .1, .4), TH4.wood, [ k * .85, .06, 1.5 ]);
   }
   put(s, box(2.7, .2, .12), 9068102, [ 0, 1, .52 ], { r: [ 0, 0, .05 ] });
   for (const [x, y, r, h] of [ [ -.25, .95, .4, .6 ], [ -.02, .62, -.5, .5 ], [ .12, .3, .35, .45 ], [ .2, .75, -1, .4 ] ]) put(s, box(.07, h, .04), 1313816, [ x, y, .49 ], { r: [ 0, 0, r ], nl: 1, j: 0 });
   for (let i = 0; i < 6; i++) put(s, lump(rr(.1, .22)), pick(TH4.stone), [ rr(-1.5, 1.5), .08, rr(.7, 1.3) ]);
  } else {
   for (const k of [ -1, 1 ]) { // 뜯겨 나간 양쪽 끝: 가운데로 갈수록 낮아진다
    for (let j = 0; j < 4; j++) for (let i = 0; i < 3 - j * .8; i++) put(s, box(.5, .36, .8), pick(TH4.stone), [ k * (1.62 - i * .42 + rr(-.05, .05)), .17 + j * .34, rr(-.1, .1) ], { r: [ rr(-.06, .06), rr(-.15, .15), rr(-.09, .09) ], j: .3 });
    for (let i = 0; i < 7; i++) put(s, box(rr(.25, .5), rr(.2, .36), rr(.25, .45)), pick(TH4.stone), [ k * rr(.75, 2.1), .13, rr(.7, 2) - 2.9 * (i % 2) ], { r: [ rr(-.4, .4), R() * 3, rr(-.4, .4) ], j: .3 });
   }
   for (let i = 0; i < 9; i++) put(s, lump(rr(.06, .15)), pick(TH4.stone), [ rr(-1.3, 1.3), .05, rr(-1.6, 1.2) ]);
   if (z.nwP && !z.nw) { // 다음 날: 새 나무로 메운 담
    for (let i = 0; i < 6; i++) put(s, box(.42, rr(1.1, 1.35), .12, 1, 2, 1), i % 2 ? 11702348 : 10253380, [ -1.15 + i * .46, .62, .1 ], { r: [ 0, 0, rr(-.04, .04) ], j: .25 });
    for (const h of [ .4, .98 ]) put(s, box(2.9, .15, .1), 8014382, [ 0, h, .22 ], { r: [ 0, 0, rr(-.03, .03) ] });
   }
  }
  if (z.nwP && !z.nw) for (const k of [ "n", "e", "s" ]) nvScar(g, k, z.nwP.keep && z.nwP.keep.includes(k));
  if (nvDark(z)) { // 길목마다 횃불 둘
   for (const [x, y] of [ [ 10.9, 1.9 ], [ 15.1, 1.9 ], [ 23.5, 7.5 ], [ 23.5, 12.9 ], [ 10.6, 17.3 ], [ 15.4, 17.3 ] ]) {
    const p = P(g, x, y);
    put(p, cyl(.06, .1, 1.5, 7), 3024948, [ 0, .75, 0 ]);
    for (let i = 0; i < 3; i++) put(p, cyl(.04, .05, .7, 5), TH4.wood, [ cos(i * 2.1) * .16, .3, sin(i * 2.1) * .16 ], { r: [ sin(i * 2.1) * -.5, 0, cos(i * 2.1) * .5 ] });
    put(p, cyl(.17, .1, .22, 9), 3814464, [ 0, 1.52, 0 ]);
    for (let i = 0; i < 4; i++) put(p, cone(.13 - i * .01, .5 - i * .06, 6), i % 2 ? 16762968 : 16747060, [ cos(i * 1.6) * .07, 1.82 + i % 2 * .06, sin(i * 1.6) * .07 ], { glow: 1 });
    light(x, y, 1.8, 124, 1.5);
   }
  }
 };
 // 다음 날 문가에 남은 흠집: 지킨 길목은 손톱자국 난 문짝, 못 지킨 길목은 부러진 채 묶어 둔 기둥
 const nvScar = (g, k, ok) => {
  const [x, y] = NGATE[k];
  for (const q of [ -1, 1 ]) {
   const s = k === "e" ? P(g, x - .1, y + q * 1.55) : P(g, x + q * 1.75, y);
   if (ok) {
    for (let i = 0; i < 3; i++) put(s, cyl(.17, .18, 1.55, 7), [ TH4.wood, 6044210, TH4.wood ][i], [ (i - 1) * .33, .78, 0 ]);
    put(s, box(1.1, .13, .1), 5067094, [ 0, 1.15, .17 ]);
    for (let i = 0; i < 3; i++) put(s, box(.045, .62, .03), 14204040, [ -.16 + i * .16, .68, .2 ], { r: [ 0, 0, .38 ], nl: 1, j: 0 });
   } else {
    put(s, cyl(.17, .18, .8, 7), TH4.wood, [ -.25, .4, 0 ], { r: [ 0, 0, .1 ] });
    put(s, cone(.17, .3, 5), 13148776, [ -.29, .92, 0 ], { r: [ 0, 0, .3 ] });
    put(s, cyl(.15, .17, 1.3, 7), 6044210, [ .3, .18, .25 ], { r: [ 0, .5, PI / 2 ] });
    put(s, torus(.2, .05), 13150350, [ -.25, .5, 0 ], { r: [ PI / 2, 0, 0 ] });
   }
  }
 };
 // 땅: 남쪽 담장에서 광장까지 밟힌 길
 const nvGround = (g, z, q) => {
  if (!nvOpen(z)) return;
  for (let i = 0; i < 9; i++) {
   const y = (14.4 + i * .62) * T, x = 13 * T + q(-10, 10), a = q(34, 48);
   g.save(); g.translate(x, y); g.scale(1, .55);
   const o = g.createRadialGradient(0, 0, 4, 0, 0, a);
   o.addColorStop(0, "rgba(112,88,82,.6)"); o.addColorStop(.6, "rgba(104,82,82,.36)"); o.addColorStop(1, "rgba(90,72,84,0)");
   g.fillStyle = o; g.fillRect(-a, -a, a * 2, a * 2); g.restore();
  }
 };
 // ── 움직이는 물건 ── 문, 종, 깃발
 const logs = (n, seed) => () => { // 뾰족한 통나무 문. hp가 줄면 통나무가 하나씩 뽑혀 넘어진다
  const root = new TH.Group, m = { root: root, r: G(root, 0, 0, 0), L: [], O: [], n: n };
  R = rng(seed);
  const w = n * .34, half = w / 2;
  for (const k of [ -1, 1 ]) { const p = G(m.r, k * (half + .16), 0, 0); put(p, box(.36, 2, .42), 6044210, [ 0, 1, 0 ]); put(p, box(.44, .14, .5), 5067094, [ 0, 1.55, 0 ]); put(p, box(.44, .14, .5), 5067094, [ 0, .5, 0 ]); put(p, cone(.26, .4, 4), 9068102, [ 0, 2.18, 0 ], { r: [ 0, PI / 4, 0 ] }); }
  for (let i = 0; i < n; i++) {
   const g = G(m.r, -half + (i + .5) * .34, 0, rr(-.04, .04)), h = rr(1.35, 1.7);
   put(g, cyl(.155, .175, h, 8), i % 2 ? 7950384 : 6833700, [ 0, h / 2, 0 ], { j: .25 });
   put(g, cone(.155, .34, 8), 12885096, [ 0, h + .16, 0 ]);
   put(g, box(.35, .13, .07), 5067094, [ 0, .95, .19 ], { j: 0 });
   put(g, box(.06, .06, .05), 11053224, [ 0, .95, .24 ], { nl: 1 });
   m.O.push((i * 7 + seed) % n); m.L.push(g);
  }
  m.br = G(m.r, 0, 0, .24);
  put(m.br, box(w * .98, .17, .1), 9068102, [ 0, .82, 0 ], { r: [ 0, 0, n > 11 ? .22 : .34 ] });
  put(m.br, box(w * .98, .17, .1), 9068102, [ 0, .82, .05 ], { r: [ 0, 0, n > 11 ? -.22 : -.34 ] });
  // 고든이 덧댄 판자
  m.fx = G(m.r, 0, 0, .34);
  for (const [x, y, r] of [ [ -.28, .5, .2 ], [ .22, 1.15, -.15 ], [ .06, .75, .5 ] ]) { put(m.fx, box(.95, .2, .08), 12886900, [ x * w * .8, y, 0 ], { r: [ 0, 0, r ] }); for (const k of [ -1, 1 ]) put(m.fx, ball(.04, 6, 5), 14211288, [ x * w * .8 + k * .38 * cos(r), y + k * .38 * sin(r), .06 ], { nl: 1 }); }
  return m;
 }, logPose = (m, s) => {
  const hp = s.hp === undefined ? 1 : s.hp, t = s.time, hit = s.hit || 0, n = m.n;
  m.root.rotation.y = s.side ? PI / 2 : 0;
  m.r.position.set(0, 0, sin(t * 60) * .07 * hit); m.r.rotation.x = -.1 * hit;
  m.L.forEach((g, i) => { // o가 클수록 먼저 넘어진다
   const k = Math.max(0, Math.min(1, (m.O[i] + 1) / n * 1.12 - .1 - hp)) * n, q = Math.min(1, k);
   g.rotation.set(-1.42 * q * q, 0, (i % 2 ? 1 : -1) * (.25 * q + .06 * (1 - hp)));
   g.position.y = .1 * q;
  });
  m.br.visible = hp > .52; m.br.rotation.z = hp < .75 ? -.12 : 0;
  m.fx.visible = !!s.fix && hp > .12;
 };
 H3.def("nw:gate", logs(9, 21), logPose);
 H3.def("nw:gateL", logs(15, 34), logPose);
 H3.def("nw:bell", () => {
  const root = new TH.Group, m = { root: root };
  R = rng(88);
  for (let i = 0; i < 9; i++) { const a = i * .7; put(root, box(.46, rr(.2, .3), .36), pick(TH4.stone), [ sin(a) * .82, .12, cos(a) * .5 ], { r: [ 0, a, 0 ], j: .3 }); }
  for (const k of [ -1, 1 ]) { put(root, box(.22, 2.6, .24, 1, 4, 1), TH4.wood, [ k * .82, 1.3, 0 ], { r: [ 0, 0, k * .05 ] }); put(root, box(.14, .8, .14), TH4.wood, [ k * .52, 2.15, 0 ], { r: [ 0, 0, k * .75 ] }); }
  put(root, box(2.3, .22, .28), 7950384, [ 0, 2.62, 0 ]);
  for (const k of [ -1, 1 ]) for (let i = 0; i < 6; i++) put(root, box(.42, .07, .72, 1, 1, 2), TH4.roof[0][i % 3], [ -1.02 + i * .41, 2.98, k * .3 ], { r: [ k * .55, 0, rr(-.04, .04) ], j: .2 });
  put(root, box(2.6, .1, .14), shadeC(TH4.roof[0][0], .7), [ 0, 3.2, 0 ]);
  const b = m.b = G(root, 0, 2.5, 0);
  put(b, cyl(.05, .05, .22, 6), 3024948, [ 0, -.08, 0 ]);
  add(b, lathe([ [ .001, -.16 ], [ .16, -.18 ], [ .27, -.3 ], [ .3, -.62 ], [ .36, -.86 ], [ .5, -1 ], [ .5, -1.06 ], [ .4, -1.04 ], [ .001, -.98 ] ].reverse()), 13144114);
  add(b, torus(.31, .03), 15911254, [ 0, -.6, 0 ], { r: [ PI / 2, 0, 0 ], noLine: true });
  add(b, torus(.49, .035), 15911254, [ 0, -1.03, 0 ], { r: [ PI / 2, 0, 0 ], noLine: true });
  m.c = G(b, 0, -.5, 0); put(m.c, cyl(.025, .025, .5, 5), 3024948, [ 0, -.28, 0 ]); add(m.c, ball(.12, 10, 8), 5067094, [ 0, -.6, 0 ]);
  m.rp = G(b, .3, -.1, .1); for (let i = 0; i < 5; i++) put(m.rp, cyl(.028, .028, .3, 5), 13150350, [ 0, -.95 - i * .28, 0 ]); put(m.rp, ball(.07, 7, 6), 10310204, [ 0, -2.2, 0 ]);
  // 이긴 뒤 종 위에 거는 깃발
  m.f = G(root, 0, 3.1, 0);
  add(m.f, cyl(.05, .06, 2.5, 8), 6044210, [ 0, 1.2, 0 ]); add(m.f, ball(.11, 10, 8), 15247932, [ 0, 2.5, 0 ]); add(m.f, cyl(.035, .035, 1.5, 6), 6044210, [ .68, 2.25, 0 ], { r: [ 0, 0, PI / 2 ] });
  m.w = cloth9(m.f, .05, 2.22, 1.32, 1.5);
  return m;
 }, (m, s) => {
  const t = s.time, k = s.ring || 0, a = sin(t * 7.5) * .62 * k + sin(t * 1.3) * .015;
  m.b.rotation.z = a; m.c.rotation.z = -a * 1.5; m.rp.rotation.z = -a * .8;
  m.f.visible = !!s.flag; s.flag && wave9(m.w, t);
 });
 // 밤빛 천에 금빛 모닥불 하나. 세로로 나눈 조각이 물결친다
 const FLAGTX = (() => {
  const c = document.createElement("canvas"); c.width = 192; c.height = 224;
  const g = c.getContext("2d"), q = g.createLinearGradient(0, 0, 0, 224); q.addColorStop(0, "#3a4a94"); q.addColorStop(1, "#1e2656"); g.fillStyle = q; g.fillRect(0, 0, 192, 224);
  g.strokeStyle = "#e8b84a"; g.lineWidth = 7; g.strokeRect(9, 9, 174, 206); g.lineWidth = 2; g.strokeRect(17, 17, 158, 190);
  for (const [x, y] of [ [ 40, 44 ], [ 150, 58 ], [ 132, 36 ], [ 58, 82 ], [ 154, 108 ] ]) { g.fillStyle = "#f4e4b0"; g.beginPath(); for (let i = 0; i < 8; i++) { const a = i * PI / 4, r = i % 2 ? 1.6 : 5; g.lineTo(x + cos(a) * r, y + sin(a) * r); } g.fill(); }
  g.lineCap = "round"; g.lineWidth = 13; g.strokeStyle = "#c08a34"; for (const k of [ -1, 1 ]) { g.beginPath(); g.moveTo(96 - k * 42, 186); g.lineTo(96 + k * 42, 164); g.stroke(); }
  const F = (k, f) => { g.fillStyle = f; g.beginPath(); g.moveTo(100, 172 - 108 * k); g.bezierCurveTo(104, 172 - 76 * k, 96 + 44 * k, 172 - 58 * k, 96 + 36 * k, 172 - 22 * k); g.bezierCurveTo(96 + 26 * k, 176, 96 - 26 * k, 176, 96 - 36 * k, 172 - 22 * k); g.bezierCurveTo(96 - 44 * k, 172 - 50 * k, 96 - 20 * k, 172 - 54 * k, 96 - 16 * k, 172 - 80 * k); g.bezierCurveTo(96 - 4 * k, 172 - 66 * k, 98, 172 - 86 * k, 100, 172 - 108 * k); g.fill(); };
  F(1, "#f0b43c"); F(.62, "#ffe08a"); F(.3, "#fff6d8");
  const t = new TH.CanvasTexture(c); return t;
 })();
 const cloth9 = (g, x, y, w, h) => {
  const geo = new TH.PlaneGeometry(w, h, 10, 6); geo.translate(w / 2, -h / 2, 0);
  const p = geo.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) < -h + .01) p.setY(i, p.getY(i) + (Math.round(p.getX(i) / w * 10) % 2 ? .16 : 0));
  const o = new TH.Mesh(geo, new TH.MeshBasicMaterial({ map: FLAGTX, side: TH.DoubleSide })); o.position.set(x, y, 0); g.add(o); return { o: o, b: Array.from(p.array), w: w };
 };
 const wave9 = (q, t) => { const p = q.o.geometry.attributes.position, b = q.b, w = q.w; for (let i = 0; i < p.count; i++) { const x = b[i * 3], y = b[i * 3 + 1], k = x / w; p.setZ(i, sin(k * 5 - t * 3.4 + y) * .16 * (.3 + k)); p.setY(i, y - k * .1 + sin(k * 4 - t * 2.6) * .05 * k); } p.needsUpdate = true; };
 H3.def("nw:flag", () => { const root = new TH.Group, m = { root: root }; add(root, cyl(.06, .08, 3.1, 8), 6044210, [ 0, 1.55, 0 ]); add(root, ball(.11, 10, 8), 15247932, [ 0, 3.14, 0 ]); m.w = cloth9(root, .06, 3, 1.02, 1.16); for (let i = 0; i < 4; i++) add(root, ball(.17, 7, 6), 7630462, [ cos(i * 1.6) * .16, .08, sin(i * 1.6) * .16 ]); return m; }, (m, s) => wave9(m.w, s.time));
 // 화면에 세우기
 const nvPush = E => {
  const z = NZ; if (!z || !z.nw && !z.nwP) return;
  const t = performance.now() / 1e3, w = z.nw;
  E.push({ kind: "nw:bell", x: NBELL[0] * T, y: NBELL[1] * T, time: t, ring: w && w.ring || 0, flag: !!z.nwP && !w || w && w.ph === "win", big: 120 });
  if (w && nvDark(z)) for (const k in NGATE) { const o = w.G && w.G[k] || {}; E.push({ kind: k === "e" ? "nw:gateL" : "nw:gate", side: k === "e", x: NGATE[k][0] * T, y: NGATE[k][1] * T, time: t, hp: o.hp === undefined ? 1 : o.hp, hit: Math.min(1, (o.hit || 0) / .3), fix: o.fix, big: 120 }); }
  if (z.nwP && !w) for (const k of z.nwP.keep || []) { const [x, y] = { n: [ 15.6, 2.3 ], e: [ 23.7, 7.6 ], s: [ 10.3, 18.2 ] }[k]; E.push({ kind: "nw:flag", x: x * T, y: y * T, time: t + x, big: 90 }); }
 };
 // 빛: 저녁, 밤. 모닥불이 작아질수록 광장이 어두워진다
 const nvTone = () => { const p = NZ ? nvPh(NZ) : ""; return p === "bell" ? [ "#40386e", "#8a6c8c" ] : nvDark(NZ || {}) ? [ "#2e3a80", "#5064ba" ] : [ TH4.top, TH4.amb ]; };
 let nvK = "";
 const nvLight = () => { const f = NZ && NZ.nw ? Math.max(0, NZ.nw.fire === undefined ? 1 : NZ.nw.fire) : 1, q = (NZ && NZ.nw ? NZ.nw.ph : "") + Math.ceil(f * 6); nvF = f; if (q !== nvK) { nvK = q; bakeLight(); } };
 const nvGlow = (g, t, see) => { // 몰려오는 길목 바깥의 붉은 기운. 곧 올 곳은 숨 쉬듯, 싸우는 곳은 고르게
  const w = NZ && NZ.nw; if (NZ && nvDark(NZ)) { g.globalAlpha = 1; g.fillStyle = "rgba(28,52,150,.17)"; g.fillRect(0, -120, 832, 760); } // 달빛
  if (NZ && nvDark(NZ)) { // 싸우는 사람 둘레의 옅은 빛
   g.globalCompositeOperation = "color-dodge"; g.globalAlpha = .34;
   for (const n of NZ.npcs) if (/^(smith|shaman|watch)$/.test(n.id) && see(n.x, n.y, 80)) g.drawImage(glowOf("190,184,196"), n.x - 66, n.y - 84, 132, 126);
   g.globalCompositeOperation = "screen";
  }
  if (!w || w.ph !== "on" || !w.G) return;
  for (const k in NGATE) {
   const o = w.G[k] || {}; if (o.hit > 0) NHIT[k] = t;
   const a = o.warn > 0 ? .45 + .4 * sin(t * 7) : t - (NHIT[k] || -9) < 1.5 ? .42 : 0; if (a <= 0) continue;
   const [x, y] = { n: [ 13, .1 ], e: [ 25.8, 10 ], s: [ 13, 19.9 ] }[k], X = x * T, Y = y * T, r = 118;
   if (!see(X, Y, r)) continue;
   g.globalAlpha = a; g.drawImage(glowOf("255,52,44"), X - r, Y - r * .8, r * 2, r * 1.6);
  }
 };

H3.def('nw:chip', () => { const root = new TH.Group, a = G(root, 0, 0, 0); add(a, new TH.BoxGeometry(.09, .42, .07), 0x9a6a40); return { root, a }; }, (m, s) => m.a.rotation.set(s.r, s.r * .7, s.r * 1.3), 1);
 const garland = (g, x0, y0, h0, x1, y1, h1) => {
  const a = H3.at(x0 * T, y0 * T), b = H3.at(x1 * T, y1 * T), at = u => [ a[0] + (b[0] - a[0]) * u, h0 + (h1 - h0) * u - sin(u * PI) * .85, a[1] + (b[1] - a[1]) * u ];
  const pts = [];
  for (let i = 0; i <= 18; i++) pts.push(new TH.Vector3(...at(i / 9 / 2)));
  add(g, new TH.TubeGeometry(new TH.CatmullRomCurve3(pts), 24, .02, 4), 3024948, null, {
   noLine: true
  });
  for (let i = 1; i < 9; i++) {
   const p = at(i / 9), c = [ 16766086, 16756832, 16770216 ][i % 3];
   add(g, ball(.115, 8, 6), mat(c, 1), [ p[0], p[1] - .15, p[2] ], {
    s: [ 1, 1.2, 1 ]
   });
   add(g, cyl(.05, .07, .06, 6), 3024948, [ p[0], p[1] - .02, p[2] ]);
   i % 3 === 1 && light(x0 + (x1 - x0) * i / 9, y0 + (y1 - y0) * i / 9, p[1] - .15, 74, .55);
  }
 };
 const BUILD = {
  D(g) {
   const pil = (s, x, z, h, br) => {
    for (let i = 0; i < h / .62; i++) put(s, box(1 - (i ? .12 : 0) + rr(0, .06), .6, .95), pick(TH4.stone), [ x + rr(-.03, .03), .3 + i * .62, z ], {
     r: [ 0, rr(-.05, .05), 0 ],
     j: .3
    });
    br && put(s, box(1.2, .28, 1.1), TH4.stone[2], [ x, h + .1, z ]);
   };
   let s = P(g, 13, 4);
   for (const k of [ -1, 1 ]) pil(s, k * 2.55, 0, 3, 1);
   (s => {
    for (let i = 0; i <= 13; i++) {
     const a = PI * i / 13;
     if (a < 0 || a > 2.1) continue;
     put(s, box(.56, .6, .8), pick(TH4.stone), [ 0 - cos(a) * 2.5, 3.15 + sin(a) * 2.5 * .95, 0 ], {
      r: [ 0, 0, PI / 2 - a ],
      j: .3
     });
    }
   })(s);
   for (const x of [ -1.7, -.2 ]) {
    put(s, box(.7, 1.7, .05, 2, 5, 1), 9058884, [ x, 4.2 - abs(x) * .4, .5 ], {
     w: (a, b, c) => [ a, b, c + sin(b * 3 + a) * .08 ]
    });
    put(s, new TH.OctahedronGeometry(.16, 0), 14198856, [ x, 4.3 - abs(x) * .4, .56 ], {
     s: [ 1, 1.3, .3 ],
     nl: 1
    });
   }
   for (const k of [ -1, 1 ]) {
    put(s, cyl(.2, .1, .3, 8), 3024948, [ k * 2.55, 1.9, .62 ]);
    put(s, cone(.16, .5, 7), 16751164, [ k * 2.55, 2.2, .62 ], {
     glow: 1
    });
    light(13 + k * 1.6, 4.4, 2, 110, 1);
   }
   s = P(g, 8.5, 6.95);
   for (let i = 0; i < 9; i++) {
    const h = [ 3.4, 3.9, 3, 2.4, 3.3, 4.2, 4.5, 3.6, 2.2 ][i];
    for (let j = 0; j < h / .56; j++) put(s, box(.76, .54, .8), pick(TH4.stone), [ i * .76 - 3.05 + j % 2 * .1, .28 + j * .55, -2.2 ], {
     j: .3,
     r: [ 0, 0, rr(-.02, .02) ]
    });
   }
   put(s, box(6.2, 1.9, 2, 8, 4, 2), TH4.wall, [ 0, .95, -1.05 ], {
    j: 0
   });
   stones(s, -3.1, 3.1, .02, 2, 0, null, .46);
   roof4(s, 6.8, 1.85, .55, 3, -1.9, TH4.roof[0], (x, y, z) => [ x, y - .28 * (1 - (x / 3.4) ** 2) + sin(x * 2.1) * .06, z ]);
   door4(s, -.1, .02, 4876914);
   window4(s, -2.1, 1.12, 0, .85, null, 4876914);
   light(7.2, 7.2, .7, 94, .9);
   stall(s, 2.1, .5, 9058884, 14207144);
   barrel(s, -3.5, .5);
   crate(s, -3.2, 1.05, .7, .3);
   sign(s, .95, 1.75, .3, 1);
   ivy(s, -2.6, 1.6, 3.6, -1.75, 16);
   smoke.push([ 9.9, 6.95, 4.8, -2 ]);
   chimney(s, 1.9, -1.3, 2.4, 1.9);
   s = P(g, 17.5, 6.95);
   for (let j = 0; j < 9; j++) for (let i = 0; i < 9; i++) {
    const a = i * .425 - 1.7 + j % 2 * .2;
    if (j > 6 && (i < 3 || j > 7 && i > 6)) continue;
    put(s, box(.92, .54, .5), pick(TH4.stone), [ 1 + sin(a) * 2.1, .28 + j * .55, cos(a) * 1.75 - 1.75 ], {
     r: [ 0, a, 0 ],
     j: .3
    });
   }
   put(s, cyl(1.95, 2, 4, 16), 3024948, [ 1, 2, -1.85 ]);
   door4(s, .9, .05, 6177332);
   window4(s, 1.9, 3, -.05, .8);
   light(18.7, 7.1, 2.8, 84, .8);
   for (let i = 0; i < 7; i++) put(s, box(.6, .1, 2.1, 1, 1, 4), i % 2 ? 5529722 : 4608106, [ i * .56 - 3.15, 2.35 + i * .05, -.35 ], {
    r: [ .3, 0, 0 ],
    w: (x, y, z) => [ x, y - sin((z + 1.4) * 1.6) * .1, z ]
   });
   for (const x of [ -3.2, -.3 ]) put(s, cyl(.07, .08, 2.1, 7), TH4.wood, [ x, 1.05, .6 ]);
   forge(s, -2, .2);
   chimney(s, -2, -.7, 1.6, 3);
   smoke.push([ 16.2, 6.95, 5.2, -.7 ]);
   light(16.2, 7.25, .6, 130, 1.2, "255,136,52");
   anvil(s, -.7, 1.15);
   barrel(s, 3.5, .5, 5917252);
   sign(s, 2.35, 1.9, .3, 0);
   const br = (x, y) => {
    const p = P(g, x, y);
    put(p, cyl(.1, .22, .9, 7), 3024948, [ 0, .45, 0 ]);
    put(p, lathe([ [ .001, .8 ], [ .3, .86 ], [ .42, 1.1 ], [ .36, 1.1 ], [ .001, 1 ] ]), 3814464);
    for (let i = 0; i < 5; i++) put(p, cone(.15 - i * .01, .55 - i * .05, 6), i % 2 ? 16762968 : 16747060, [ cos(i * 1.3) * .14, 1.25 + i % 2 * .08, sin(i * 1.3) * .14 ], {
     glow: 1
    });
    light(x, y, 1.3, 122, 1.05);
   };
   br(11.1, 8.6);
   br(14.9, 8.6);
   br(10.8, 12.6);
   br(15.3, 12.6);
   s = P(g, 4.6, 14.6);
   pil(s, 0, 0, 1.5);
   put(s, cyl(.38, .42, 2.4, 11), TH4.stone[0], [ 1.7, .4, .3 ], {
    r: [ 0, .3, PI / 2 + .04 ]
   });
   for (let i = 0; i < 5; i++) put(s, lump(rr(.15, .3)), pick(TH4.stone), [ rr(.4, 3.2), .1, rr(.3, 1) ]);
   s = P(g, 20.3, 13.3);
   pil(s, 0, 0, 2.2, 1);
   put(s, box(.7, .5, .6), pick(TH4.stone), [ -.9, .25, .4 ], {
    r: [ 0, .5, .1 ]
   });
   garland(g, 11.1, 8.4, 2.6, 14.9, 8.4, 2.6);
   {
    const p = P(g, 22.7, 5.3);
    put(p, cone(1.15, 1.9, 7), [ 10123864, 5521468 ], [ 0, .95, 0 ]);
    put(p, cone(.42, 1.1, 3), 2759708, [ 0, .5, .78 ], {
     r: [ -.32, 0, 0 ],
     s: [ 1, 1, .4 ],
     nl: 1
    });
    for (let i = 0; i < 3; i++) put(p, cyl(.03, .03, .7, 5), TH4.wood, [ .1 * (i - 1), 2, 0 ], {
     r: [ 0, 0, .35 * (i - 1) ]
    });
   }
  }
 };
 // ── 분수 자리 ──
  true;
 H3.def("fountain", () => {
  const root = new TH.Group, m = {
   root: root
  };
  R = rng(77);
  const s = G(root, 0, 0, 0);
  for (let i = 0; i < 15; i++) {
   const a = i / 15 * PI * 2;
   put(s, box(.44, rr(.34, .46), .3), pick(TH4.stone), [ sin(a) * .95, .2, cos(a) * .95 ], {
    r: [ 0, a, rr(-.05, .05) ],
    j: .3
   });
  }
  true;
  put(s, cyl(.8, .8, .1, 16), 2759708, [ 0, .1, 0 ]);
  for (let i = 0; i < 6; i++) {
   const a = i * 1.05;
   put(s, cyl(.09, .11, 1.1, 7), 4861988, [ cos(a) * .3, .42, sin(a) * .3 ], {
    r: [ sin(a) * -.75, 0, cos(a) * .75 ]
   });
  }
  m.jet = G(root, 0, .45, 0);
  for (let i = 0; i < 9; i++) {
   const a = i * .7;
   add(m.jet, cone(.24 - i * .012, 1.15 - i % 3 * .25, 6), mat([ 16742954, 16754748, 16769162 ][i % 3], 1), [ cos(a) * (.3 - i * .025), .45 + i % 3 * .1, sin(a) * (.3 - i * .025) ]);
  }
  return m;
 }, (m, s) => {
  const t = s.time;
  true;
  const nf = .22 + .78 * nvF;
  m.jet.scale.set((1 + sin(t * 7) * .06) * nf, (1 + sin(t * 9) * .1 + sin(t * 15) * .06) * nf, nf);
  m.jet.visible = nvF > .01;
 });
 // ── 구역에 세우기 ──
  const s0 = H3.scenery, g0 = H3.ground;
 let VIL = -1, inV = false;
 const f0 = H3.frame;
 H3.frame = (g, v, k, E) => {
  if (inV && !v.bare) for (const [x, y, i] of MILL) E.push({
   kind: "windmill",
   x: x * T,
   y: y * T,
   time: performance.now() / 1e3 + i * 1.7
  });
  if (inV && !v.bare) nvPush(E);
  f0(g, v, k, E);
 };
 H3.scenery = (z, vil) => {
  inV = !!vil;
  if (!vil) return s0(z, vil);
  VIL = z.i;
  NZ = z;
  nvK = "";
  nvF = 1;
  L.length = 0;
  smoke.length = 0;
  H3.setStill(all => {
   const part = {};
   for (let y = 0; y < 20; y++) for (let x = 0; x < 26; x++) {
    const v = z.t[y * 26 + x];
    if (v !== 1 && v !== 2 || nvSkip(z, x, y)) continue;
    R = rng(977 + y * 131 + x * 17);
    const p = H3.at((x + .5) * T, (y + (v === 1 ? .62 : .68)) * T), k = (x / 6.5 | 0) + "," + (y / 5 | 0), g = part[k] || (part[k] = G(all)), s = S(g, p[0] + rr(-.15, .15), 0, p[1] + rr(-.1, .1), 0, rr(.9, 1.15));
    y === 19 && (s.scale.y = .7);
    false;
    false;
    false;
    if (v === 1) {
     s.position.set(p[0], 0, p[1]);
     s.scale.set(H3.iso && x > 0 && x < 25 ? 1.28 : 1, y === 19 ? .6 : 1, 1);
     wall4(s, x, y);
    } else (R() < .6 ? rubble : oldTree(0))(s);
   }
   R = rng(41);
   const h = G(all);
   BUILD["D"](h);
   hakun(h);
   R = rng(61);
   potato(h);
   board(h);
   patches(h);
   camps(h, z);
   nvBuild(h, z);
   light(7.5, 11, 1.4, 104, .85, "120,225,255");
   light(13, 10, .9, 200, 1.25, TH4.glow);
  });
  H3.warm(z.def.mobs.map(m => m[0]).concat(z.warm || []));
  bakeLight();
 };
 // ── 바닥 ── 다른 구역의 붓질 바닥 위에 광장과 그림자를 얹는다
  H3.ground = (z, vil) => {
  if (z.i !== vil) return g0(z, vil);
  const c = g0(z, -1), g = c.getContext("2d"), K2 = c.width / 832, r = rng(331), q = (a, b) => a + r() * (b - a);
  g.setTransform(K2, 0, 0, K2, 0, 0);
  g.globalAlpha = 1;
  g.globalCompositeOperation = "source-over";
  g.fillStyle = TH4.grass;
  g.fillRect(0, 0, 832, 640);
  const blob = (x, y, a, b, f, al) => {
   g.globalAlpha = al;
   g.fillStyle = f;
   g.beginPath();
   for (let i = 0; i <= 12; i++) {
    const t = i / 12 * 6.283, k = .82 + .3 * Math.abs(sin(t * 2.5 + x));
    g.lineTo(x + cos(t) * a * k, y + sin(t) * b * k);
   }
   g.fill();
   g.globalAlpha = 1;
  };
  for (let i = 0; i < 120; i++) blob(q(0, 832), q(0, 640), q(16, 46), q(8, 22), i % 2 ? "#0a0a1a" : TH4.st[0], i % 2 ? .1 : .05);
  // 광장: 크기가 세 가지인 돌. 가장자리는 풀에 묻혀 흩어진다
    const inP = (x, y) => {
   const a = ((x - 416) / 134) ** 2 + ((y - 320) / 92) ** 2, b = Math.max(abs(x - 416) / 236.8, abs(y - 246.4) / 34), n = sin(x * .05) * .08 + sin(y * .09 + x * .02) * .07;
   return Math.min(a, b * b) + n;
  };
  g.fillStyle = TH4.gap;
  for (let i = 0; i < 700; i++) {
   const x = q(160, 672), y = q(204.8, 428.8), d = inP(x, y);
   d < 1.06 && blob(x, y, q(12, 22), q(8, 14), TH4.gap, .5);
  }
  const used = [], stone = (x, y, a, b) => {
   const c0 = TH4.st[r() * 4 | 0], t0 = q(-.2, .2), P = [];
   for (let i = 0; i < 7; i++) {
    const t = i / 7 * 6.283 + q(-.18, .18), k = q(.88, 1.08);
    P.push([ cos(t) * a * k, sin(t) * b * k ]);
   }
   const path = (dx, dy, k) => {
    g.beginPath();
    for (let i = 0; i < 7; i++) {
     const A = P[i], B = P[(i + 1) % 7], X = (A[0] + B[0]) / 2 * k + x + dx, Y = (A[1] + B[1]) / 2 * k + y + dy;
     i ? 0 : g.moveTo((P[6][0] + A[0]) / 2 * k + x + dx, (P[6][1] + A[1]) / 2 * k + y + dy);
     g.quadraticCurveTo(A[0] * k + x + dx, A[1] * k + y + dy, X, Y);
    }
    g.closePath();
   };
   g.fillStyle = "rgba(10,6,18,.6)";
   path(.6, 2.2, 1.03);
   g.fill();
   const G1 = g.createLinearGradient(x - a, y - b, x + a * .6, y + b);
   G1.addColorStop(0, c0);
   G1.addColorStop(1, shade(c0, .72));
   g.fillStyle = G1;
   path(0, 0, 1);
   g.fill();
   g.strokeStyle = "rgba(255,246,226,.3)";
   g.lineWidth = 1;
   g.beginPath();
   g.ellipse(x - a * .1, y + b * .02, a * .74, b * .72, t0, 3.5, 5.3);
   g.stroke();
   if (r() < .22) {
    g.strokeStyle = "rgba(16,10,24,.45)";
    g.lineWidth = .8;
    g.beginPath();
    g.moveTo(x - a * .5, y + q(-2, 2));
    g.lineTo(x, y + q(-2, 2));
    g.lineTo(x + a * .4, y + q(-3, 3));
    g.stroke();
   }
  };
  const shade = (h, k) => {
   const n = parseInt(h.slice(1), 16);
   return "rgb(" + [ (n >> 16) * k | 0, (n >> 8 & 255) * k | 0, (n & 255) * k | 0 ] + ")";
  };
  for (const [a, tries] of [ [ 15, 500 ], [ 10.5, 1800 ], [ 6.5, 5e3 ] ]) for (let i = 0; i < tries; i++) {
   const x = q(160, 672), y = q(211.2, 425.6), d = inP(x, y);
   if (d > 1 || d > .82 && r() < 4 * (d - .82)) continue;
   const A = a * q(.88, 1.12), B = A * .66;
   if (used.some(u => abs(u[0] - x) < u[2] + A && abs(u[1] - y) < u[3] + B && ((u[0] - x) / (u[2] + A)) ** 2 + ((u[1] - y) / (u[3] + B)) ** 2 < .86)) continue;
   used.push([ x, y, A, B ]);
  }
  used.sort((a, b) => a[1] - b[1]).forEach(u => stone(...u));
  // 둘레와 돌 틈의 풀, 이끼, 낙엽
    const tuft = (x, y, h, f) => {
   g.strokeStyle = f;
   g.lineCap = "round";
   for (let k = -2; k < 3; k++) {
    g.lineWidth = 1.7 - abs(k) * .25;
    g.beginPath();
    g.moveTo(x + k, y);
    g.quadraticCurveTo(x + k * 1.6, y - h * .6, x + k * 2.8, y - h + abs(k) * 1.6);
    g.stroke();
   }
  }, TF = {
   A: [ "#4a7a86", "#2e5264", "#6a9aa0" ],
   B: [ "#a8803e", "#7a5a30", "#c8a050" ],
   C: [ "#4e9a7a", "#2c6656", "#78c09a" ],
   D: [ "#7a7a6a", "#54505a", "#989478" ]
  }["D"];
  for (let i = 0; i < 900; i++) {
   const x = q(20, 812), y = q(20, 620), d = inP(x, y);
   if (z.t[26 * (y / T | 0) + (x / T | 0)] === 3) continue;
   if (d < .96 && r() < .97) continue;
   if ((abs(x - 416) < 34 || abs(y - 320) < 32 && x > 416) && r() < .85) continue;
   const e = Math.max(0, 1.5 - abs(d - 1.1) * 2);
   r() < .3 + e * .5 + (sin(x * .021) * sin(y * .03 + 1) > .2 ? .3 : 0) && tuft(x, y, q(5, 11), TF[r() * 3 | 0]);
  }
  false;
  false;
  true;
  for (let i = 0; i < 90; i++) {
   const x = q(20, 812), y = q(20, 620);
   inP(x, y) > .95 && stone(x, y, q(4, 9), q(3, 5));
  }
  false;
  g.globalAlpha = 1;
  // 왼쪽 위에서 비친 긴 그림자
    const sh = (x, y, a, b, len, al) => {
   g.save();
   g.translate(x, y);
   g.rotate(.42);
   const w = g.createLinearGradient(0, 0, len, 0);
   w.addColorStop(0, "rgba(10,6,24," + al + ")");
   w.addColorStop(1, "rgba(10,6,24,0)");
   g.fillStyle = w;
   g.beginPath();
   g.ellipse(len * .42, 0, len * .55, b, 0, 0, 6.3);
   g.fill();
   g.restore();
   g.save();
   g.translate(x, y);
   g.scale(1, b / a);
   const c = g.createRadialGradient(0, 0, a * .3, 0, 0, a);
   c.addColorStop(0, "rgba(10,6,24,.62)");
   c.addColorStop(1, "rgba(10,6,24,0)");
   g.fillStyle = c;
   g.fillRect(-a, -a, a * 2, a * 2);
   g.restore();
  };
  for (let y = 0; y < 20; y++) for (let x = 0; x < 26; x++) {
   const v = z.t[y * 26 + x];
   v !== 1 && v !== 2 || sh((x + .5) * T, (y + .75) * T, 26, 14, 74, .4);
  }
  for (const x of [ 8.5, 17.5 ]) {
   g.fillStyle = "rgba(10,6,24,.5)";
   g.beginPath();
   g.moveTo((x - 2.2) * T, 220.8);
   g.lineTo((x + 2.3) * T, 220.8);
   g.quadraticCurveTo((x + 3.1) * T, 236.8, (x + 2.7) * T, 248);
   g.lineTo((x - 1.7) * T, 241.6);
   g.fill();
  }
  sh(416, 326, 34, 18, 62, .4);
  for (const [x, y] of [ [ 11.1, 8.5 ], [ 14.9, 8.6 ], [ 10.8, 12.6 ], [ 15.3, 12.6 ] ]) sh(x * T, y * T, 9, 5, 52, .45);
  trails(g, z, q);
  nvGround(g, z, q);
  return c;
 };
 // ── 빛 ── 미리 구운 빛 그림을 한 번 곱하고, 불빛만 살짝 일렁이게 더한다
  let LM = null, GLW = {};
 const glowOf = c => GLW[c] || (GLW[c] = (() => {
  const q = document.createElement("canvas");
  q.width = q.height = 128;
  const g = q.getContext("2d"), r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, "rgba(" + c + ",.9)");
  r.addColorStop(.25, "rgba(" + c + ",.42)");
  r.addColorStop(.6, "rgba(" + c + ",.12)");
  r.addColorStop(1, "rgba(" + c + ",0)");
  g.fillStyle = r;
  g.fillRect(0, 0, 128, 128);
  return q;
 })());
 const bakeLight = () => {
  LM = document.createElement("canvas");
  LM.width = 416;
  LM.height = 380;
  const g = LM.getContext("2d");
  g.scale(.5, .5);
  g.translate(0, 120);
  const a = g.createLinearGradient(0, -120, 0, 640);
  const tn = nvTone();
  a.addColorStop(0, tn[0]);
  a.addColorStop(.42, tn[1]);
  a.addColorStop(1, tn[0]);
  g.fillStyle = a;
  g.fillRect(0, -120, 832, 760);
  g.globalCompositeOperation = "lighter";
  for (const l of L) {
   if (l.x === 416 && l.r === 200) l.k = 1.25 * (.12 + .88 * nvF);
   const nd = NZ && nvDark(NZ) ? .72 : 1;
   const R2 = l.r * 1.5, q = g.createRadialGradient(l.x, l.y, 0, l.x, l.y, R2), c = l.c;
   q.addColorStop(0, "rgba(" + c + "," + Math.min(1, .8 * l.k * nd) + ")");
   q.addColorStop(.35, "rgba(" + c + "," + .36 * l.k * nd * nd + ")");
   q.addColorStop(1, "rgba(" + c + ",0)");
   g.fillStyle = q;
   g.save();
   g.translate(0, l.y * .22);
   g.scale(1, .78);
   g.fillRect(l.x - R2, l.y - R2, R2 * 2, R2 * 2);
   g.restore();
  }
 };
 H3.vil = (g, cam, t, pl) => {
  if (!LM) return;
  nvLight();
  g.save();
  g.globalCompositeOperation = "multiply";
  g.imageSmoothingEnabled = true;
  const qv = H3.yaw && H3.qvm, ox = cam.x + cam.w / 2, oy = cam.y + cam.h / 2, QP = (x, y) => qv ? [ox + qv[0] * (x - ox) + qv[2] * (y - oy), oy + qv[1] * (x - ox) + qv[3] * (y - oy)] : [x, y], up = h => (h || 0) * 15.8;
  if (qv) { g.save(); g.beginPath(); g.rect(cam.x - 20, cam.y - 20, cam.w + 40, cam.h + 40); g.translate(ox, oy); g.transform(qv[0], qv[1], qv[2], qv[3], 0, 0); g.translate(-ox, -oy); g.drawImage(LM, 0, -120, 832, 760); g.rect(0, -120, 832, 760); g.fillStyle = H3.qvEdge || (H3.qvEdge = (() => { const p = LM.getContext("2d").getImageData(2, 200, 1, 1).data; return "rgb(" + p[0] + "," + p[1] + "," + p[2] + ")"; })()); g.fill("evenodd"); g.restore(); } else
  g.drawImage(LM, 0, -120, 832, 760);
  g.globalCompositeOperation = "screen";
  const see = (x, y, r) => qv || x > cam.x - r && x < cam.x + cam.w + r && y > cam.y - r && y < cam.y + cam.h + r;
  // 사람 둘레의 옅은 빛: 어두운 곳에서도 읽히게
    if (pl) {
   g.globalCompositeOperation = "color-dodge";
   g.globalAlpha = .3;
   g.drawImage(glowOf("175,172,185"), pl.x - 70, pl.y - 86, 140, 132);
   g.globalCompositeOperation = "screen";
  }
  for (const l of L) if (see(l.x, l.y, l.r)) {
   const f = 1 + sin(t * 2.1 + l.s) * .06 + sin(t * 3.7 + l.s * 2) * .04, r = l.r * .72 * f;
   g.globalAlpha = Math.min(.85, .5 * l.k * f);
   const lp = QP(l.x, l.y + up(l.h)); g.drawImage(glowOf(l.c), lp[0] - r, lp[1] - up(l.h) - r, r * 2, r * 2);
  }
  nvGlow(g, t, see);
  // 안개
    g.globalAlpha = .1;
  for (let i = 0; i < 6; i++) {
   const w = 420, x = (i * 233 + t * (7 + i)) % (832 + w) - w, y = 80 + i * 105 + sin(t * .3 + i) * 12;
   see(x + w / 2, y, w) && g.drawImage(glowOf("220,180,190"), x, y - 50, w, 110);
  }
  // 날리는 것
    for (let i = 0; i < 34; i++) {
   const u = (t * (.05 + i % 5 * .012) + i * .37) % 1, x = (i * 97.3 + sin(t * .7 + i) * 26 + u * 60) % 832, y = i * 61.7 % 640 + 80 * -u;
   if (!see(x, y, 10)) continue;
   g.globalAlpha = sin(u * PI) * .9;
   const r = 5;
   const fp = QP(x, y); g.drawImage(glowOf(TH4.fly), fp[0] - r, fp[1] - r, r * 2, r * 2);
  }
  g.globalCompositeOperation = "source-over";
  false;
  for (const s of smoke) {
   const sp = QP(s[0] * T, s[1] * T + s[3] * T / TD), X = sp[0], Y = sp[1] - s[2] * 15.8;
   for (let i = 0; i < 9; i++) {
    const u = (t * .11 + i / 9) % 1, q = 9 + u * 24;
    g.globalAlpha = sin(Math.min(1, u * 5) * PI / 2) * (1 - u) * .62;
    g.drawImage(glowOf("176,160,176"), X + u * 28 + sin(t * .8 + i * 2) * 5 * u - q, Y - u * 66 - q, q * 2, q * 2);
   }
  }
  g.restore();
 };
 // ── 큰 땅 속의 마을 ── 지금 마을을 크기 그대로 옮긴다. set(왼쪽 위 땅 좌표, 막힌 칸, env), ground(붓, 네모), build(), off() 새로 세우게 하기
 const BV = { x: 0, y: 0, z: null, up: null, c: null, m: null, npc: [] }, WW = 832, HH = 640; let ZC = null, GC = null, GK = ""; // GC: 다 칠한 마을 바닥. 사람과 집이 그대로면 다시 칠하지 않는다
 const vmask = (x, y, s) => { const d = Math.hypot((x - 416) / 385, (y - 322) / 292) + sin(x * .021 + 1) * .035 + sin(y * .03 + x * .012) * .035; return Math.max(0, Math.min(1, (1 - d) / (s || .4))); };
 const vfade = (w, h, y0, f) => { const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d"), d = g.createImageData(w, h), k = WW / w, a = d.data; for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) { const m = vmask(x * k, y * k + y0); a[i] = a[i + 1] = a[i + 2] = 255; a[i + 3] = 255 * f(m * m * (3 - 2 * m)); } g.putImageData(d, 0, 0); return c; };
 const vfolk = () => ZC && ZC.npcs ? ZC.npcs.map(n => Object.assign({}, n, { x: n.x - BV.x, y: n.y - BV.y })).filter(n => n.x > 0 && n.y > 0 && n.x < WW && n.y < HH) : [];
 H3.vilBig = {
  set(x, y, rows, env) { H3.unchunk && H3.unchunk("vil"); const t = new Uint8Array(520); rows.forEach((l, j) => [ ...l ].forEach((c, i) => c !== "." && (t[j * 26 + i] = +c))); Object.assign(BV, { x: x, y: y, up: null, c: null, z: { i: 12, t: t, ex: { n: 1, e: 1 }, look: 12, f: 1, npcs: [], mobs: [], def: env && env.ZONES ? env.ZONES[12] : { mobs: [] } } }); },
  ground(g, x, y, w, h) {
   if (!BV.z || x > BV.x + WW || y > BV.y + HH || x + w < BV.x || y + h < BV.y) return;
   if (!BV.c) { BV.z.npcs = vfolk(); if (!BV.z.npcs.some(n => n.id === "shaman")) BV.z.npcs.push({ id: "shaman", x: 21.9 * T, y: 7.3 * T }); const k = BV.x + "," + BV.y + "|" + BV.z.t.join("") + "|" + BV.z.npcs.map(n => n.id + (n.x | 0) + "," + (n.y | 0)).join(); if (k === GK) BV.c = GC; else { const V0 = H3.vilG, c = V0 ? document.createElement('canvas') : H3.ground(BV.z, 12); if (V0) { c.width = V0.width; c.height = V0.height; c.getContext('2d').drawImage(V0, 0, 0); } const c_ = 0, q = c.getContext("2d"); q.setTransform(1, 0, 0, 1, 0, 0); q.globalAlpha = 1; q.globalCompositeOperation = "soft-light"; q.fillStyle = "rgba(255,240,190,.55)"; q.fillRect(0, 0, c.width, c.height); q.globalCompositeOperation = "destination-in"; q.drawImage(vfade(208, 160, 0, m => m), 0, 0, c.width, c.height); q.globalCompositeOperation = "source-over"; BV.c = c; GC = c; GK = k; } }
   g.drawImage(BV.c, BV.x, BV.y, WW, HH);
  },
  build() {
   if (!BV.z || BV.up === BV.z) return; BV.up = BV.z; const z = BV.z; z.npcs = vfolk(); L.length = 0; smoke.length = 0;
   H3.chunk("vil", to => { const o = H3.at(BV.x, BV.y), all = G(to, o[0], 0, o[1]);
    for (let y = 1; y < 19; y++) for (let x = 1; x < 25; x++) if (z.t[y * 26 + x] === 2) { R = rng(977 + y * 131 + x * 17); const p = H3.at((x + .5) * T, (y + .68) * T), s = S(all, p[0], 0, p[1], 0, rr(.9, 1.15)); (R() < .6 ? rubble : oldTree(0))(s); }
    const h = G(all); R = rng(41); BUILD.D(h); hakun(h); R = rng(61); potato(h); board(h); patches(h); camps(h, z); light(7.5, 11, 1.4, 104, .85, "120,225,255"); light(13, 10, .9, 200, 1.25, TH4.glow); });
   const n0 = NZ; NZ = z; nvK = "6"; nvF = 1; bakeLight(); NZ = n0; // nvK: 켜진 불의 빛은 여기서 구웠으니, 다음 장면에서 다시 구워 가장자리가 지워진 빛을 덮지 않게 한다
   const q = document.createElement("canvas"); q.width = LM.width; q.height = LM.height; const g = q.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, q.width, q.height); const m = vfade(208, 190, -120, m => m * .56), w = document.createElement("canvas"); w.width = q.width; w.height = q.height; const e = w.getContext("2d"); e.drawImage(LM, 0, 0); e.globalCompositeOperation = "destination-in"; e.drawImage(m, 0, 0, w.width, w.height); g.drawImage(w, 0, 0); BV.m = q;
  },
  off() { BV.up = null; BV.c = null; H3.unchunk && H3.unchunk("vil"); }
 };
 { const f1 = H3.frame, s1 = H3.scenery, v1 = H3.vil; let on = false;
  H3.scenery = (z, vil) => { ZC = z; on = z.t && z.t.length > 26000 && !vil; if (!on) { H3.vilBig.off(); BV.z = null; } s1(z, vil); };
  H3.frame = (g, v, k, E) => {
   const see = on && BV.up && !v.bare && v.x < BV.x + WW && v.x + v.w > BV.x && v.y < BV.y + HH + 60 && v.y + v.h > BV.y - 120, t = performance.now() / 1e3;
   if (see) { for (const [x, y, i] of MILL) E.push({ kind: "windmill", x: x * T + BV.x, y: y * T + BV.y, time: t + i * 1.7 }); E.push({ kind: "fountain", x: 416 + BV.x, y: 326 + BV.y, time: t }); }
   f1(g, v, k, E);
   if (see && !H3.iso) { const keep = LM, n0 = NZ; LM = BV.m; NZ = null; g.save(); g.translate(BV.x, BV.y); g.beginPath(); g.rect(0, -120, WW, HH + 120); g.clip(); try { v1(g, { x: v.x - BV.x, y: v.y - BV.y, w: v.w, h: v.h }, t, null); } catch (e) { console.error("큰 땅의 마을", e); } g.restore(); LM = keep; NZ = n0; }
  };
 }
})();