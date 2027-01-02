/* ── Bloom 3D Tree Studio: Dark-mode warm-gold botanical diorama ── */

const TREE_MODELS = [
  ['pine', 'Alpine Pine'],
  ['sakura', 'Sakura'],
  ['willow', 'Willow'],
  ['oak', 'Golden Oak'],
  ['svg', '2D Plate']
];

let t3d = null;

function currentTreeModel() {
  return S.treeModel || 'pine';
}

function disposeTree3D() {
  if (!t3d) return;
  if (t3d.raf) cancelAnimationFrame(t3d.raf);
  if (t3d.onUp) window.removeEventListener('pointerup', t3d.onUp);
  if (t3d.onMove) window.removeEventListener('pointermove', t3d.onMove);
  if (t3d.ro) { try { t3d.ro.disconnect(); } catch (e) {} }
  try {
    t3d.scene?.traverse(o => {
      if (o.geometry) o.geometry.dispose();
      const mats = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
      mats.forEach(m => {
        if (m.map) m.map.dispose();
        if (m.bumpMap) m.bumpMap.dispose();
        m.dispose();
      });
    });
    t3d.renderer?.dispose();
  } catch (e) {}
  t3d = null;
}

function buildSeededRng(seed) {
  let s = seed >>> 0;
  return () => ((s = (Math.imul(1664525, s) + 1013904223) >>> 0) / 4294967296);
}

/* ── Matte Botanical Alpha-Cutout Card Textures (No Neon/Glare) ── */
function makeBotanicalCardTex(species) {
  const R = buildSeededRng(species === 'pine' ? 11 : species === 'sakura' ? 22 : species === 'willow' ? 33 : 44);
  const c = document.createElement('canvas'); c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 256, 256);

  if (species === 'pine') {
    // Deep forest-pine bough spray with soft warm sunlit tips
    ctx.strokeStyle = '#3d2a1c'; ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(128, 238); ctx.lineTo(128, 40); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(128, 178); ctx.lineTo(54, 108); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(128, 178); ctx.lineTo(202, 108); ctx.stroke();

    const spray = (cx, cy, dir, count, len) => {
      for (let i = 0; i < count; i++) {
        const t = i / (count - 1);
        const a = dir + (t - 0.5) * 2.15 + (R() - 0.5) * 0.14;
        const l = len * (0.68 + R() * 0.38);
        const g = ctx.createLinearGradient(cx, cy, cx + Math.cos(a) * l, cy + Math.sin(a) * l);
        g.addColorStop(0, '#162d20');
        g.addColorStop(0.6, '#264730');
        g.addColorStop(1, R() > 0.45 ? '#587143' : '#3a5936'); // warm olive-gold tips
        ctx.strokeStyle = g;
        ctx.lineWidth = 4.6 + R() * 2.4;
        ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a) * l, cy + Math.sin(a) * l); ctx.stroke();
      }
    };
    for (let y = 216; y >= 54; y -= 22) spray(128, y, -Math.PI / 2, 11, 56 + (216 - y) * 0.06);
    spray(82, 134, -Math.PI * 0.72, 11, 48);
    spray(174, 134, -Math.PI * 0.28, 11, 48);
  } else if (species === 'sakura') {
    // Soft muted blush-pink blossom clusters
    const blossom = (bx, by, r) => {
      for (let p = 0; p < 5; p++) {
        const a = (p / 5) * Math.PI * 2 + R() * 0.2;
        ctx.save(); ctx.translate(bx, by); ctx.rotate(a);
        const g = ctx.createLinearGradient(0, 0, r, 0);
        g.addColorStop(0, '#a66876');
        g.addColorStop(0.58, '#c994a0');
        g.addColorStop(1, '#e3c3c9');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.ellipse(r * 0.54, 0, r * 0.54, r * 0.38, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
      ctx.fillStyle = '#d4b36a';
      ctx.beginPath(); ctx.arc(bx, by, r * 0.17, 0, Math.PI * 2); ctx.fill();
    };
    for (let i = 0; i < 18; i++) {
      const a = R() * Math.PI * 2, d = Math.pow(R(), 0.72) * 82;
      blossom(128 + Math.cos(a) * d, 128 + Math.sin(a) * d, 20 + R() * 12);
    }
  } else if (species === 'willow') {
    // Soft slender desaturated sage willow leaves along fine stem
    ctx.strokeStyle = '#3b4229'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(128, 16); ctx.quadraticCurveTo(123, 128, 128, 240); ctx.stroke();
    for (let y = 30; y <= 226; y += 17) {
      for (const side of [-1, 1]) {
        ctx.save(); ctx.translate(128, y); ctx.rotate(side * (0.48 + R() * 0.28));
        const g = ctx.createLinearGradient(0, 0, 0, 48);
        g.addColorStop(0, '#2a3f28');
        g.addColorStop(0.6, '#445e3b');
        g.addColorStop(1, '#6f8757');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.ellipse(0, 24, 8 + R() * 2.5, 25 + R() * 10, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
    }
  } else {
    // Golden Oak: warm amber-gold & muted bronze lobed leaves
    const leaf = (lx, ly, ang, sc) => {
      ctx.save(); ctx.translate(lx, ly); ctx.rotate(ang); ctx.scale(sc, sc);
      const g = ctx.createLinearGradient(0, 42, 0, -48);
      g.addColorStop(0, '#6e4720');
      g.addColorStop(0.55, '#a67432');
      g.addColorStop(1, R() > 0.35 ? '#cfa04c' : '#8a622a');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(0, 44);
      ctx.bezierCurveTo(-26, 30, -34, 8, -22, -4);
      ctx.bezierCurveTo(-36, -18, -24, -40, -8, -36);
      ctx.bezierCurveTo(-4, -50, 4, -50, 8, -36);
      ctx.bezierCurveTo(24, -40, 36, -18, 22, -4);
      ctx.bezierCurveTo(34, 8, 26, 30, 0, 44);
      ctx.fill();
      ctx.restore();
    };
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2 + R() * 0.25;
      const d = 18 + R() * 58;
      leaf(128 + Math.cos(a) * d, 128 + Math.sin(a) * d, a + Math.PI / 2, 0.72 + R() * 0.3);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.anisotropy = 4;
  return tex;
}

function makeBarkTextures(seed = 17) {
  const R = buildSeededRng(seed);
  const c = document.createElement('canvas'); c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  const b = document.createElement('canvas'); b.width = 256; b.height = 256;
  const bctx = b.getContext('2d');
  ctx.fillStyle = '#332419'; ctx.fillRect(0, 0, 256, 256);
  bctx.fillStyle = '#606060'; bctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 160; i++) {
    const x = R() * 256, w = 2 + R() * 6, h = 45 + R() * 140, y = R() * 256;
    const tone = Math.floor(42 + R() * 32);
    ctx.fillStyle = `rgb(${tone + 18},${tone + 4},${tone - 9})`;
    ctx.fillRect(x, y, w, h); ctx.fillRect(x, y - 256, w, h);
    const bv = Math.floor(40 + R() * 175);
    bctx.fillStyle = `rgb(${bv},${bv},${bv})`;
    bctx.fillRect(x, y, w * 0.7, h); bctx.fillRect(x, y - 256, w * 0.7, h);
  }
  const map = new THREE.CanvasTexture(c), bumpMap = new THREE.CanvasTexture(b);
  map.wrapS = map.wrapT = bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  map.repeat.set(2, 3); bumpMap.repeat.set(2, 3);
  return { map, bumpMap };
}

function makeEarthyMossTex(seed = 31) {
  const R = buildSeededRng(seed);
  const c = document.createElement('canvas'); c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  // Rich dark earthy moss/soil (deep olive-charcoal, zero pale mint!)
  ctx.fillStyle = '#1b2017'; ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 520; i++) {
    const x = R() * 256, y = R() * 256, r = 3 + R() * 14;
    const isSoil = R() > 0.62;
    const v = Math.floor(28 + R() * 30);
    ctx.fillStyle = isSoil
      ? `rgba(${v + 8},${v + 2},${v - 8},${0.28 + R() * 0.25})`
      : `rgba(${v - 4},${v + 12},${v - 8},${0.25 + R() * 0.28})`;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
  const map = new THREE.CanvasTexture(c);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(2, 2);
  return map;
}

function makeStoneTex(seed = 53) {
  const R = buildSeededRng(seed);
  const c = document.createElement('canvas'); c.width = 128; c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#3f3b36'; ctx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 200; i++) {
    const x = R() * 128, y = R() * 128, r = 2 + R() * 7;
    const v = Math.floor(46 + R() * 42);
    ctx.fillStyle = R() > 0.76 ? 'rgba(46,64,38,0.48)' : `rgba(${v},${v - 2},${v - 6},0.42)`;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
  return new THREE.CanvasTexture(c);
}

function makeGlowSpriteTex(inner = 'rgba(255,226,158,1)', mid = 'rgba(201,158,86,0.38)') {
  const c = document.createElement('canvas'); c.width = 64; c.height = 64;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, inner); g.addColorStop(0.32, mid); g.addColorStop(1, 'rgba(201,158,86,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

/* ── Crossed Soft-Shaded Leaf Card Geometry (Outward Spherical Normals) */
function makeCrossedCardGeometry(size = 0.68) {
  const p1 = new THREE.PlaneGeometry(size, size, 2, 2);
  const p2 = new THREE.PlaneGeometry(size, size, 2, 2);
  p2.rotateY(Math.PI / 2);
  const posArr = [], normArr = [], uvArr = [], idxArr = [];
  let vOff = 0;
  for (const plane of [p1, p2]) {
    const pos = plane.attributes.position, uv = plane.attributes.uv, idx = plane.index;
    const v = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i);
      v.z += (v.x * v.x + v.y * v.y) * 0.18;
      posArr.push(v.x, v.y, v.z);
      // Blended upward-outward normal for lush soft volume shading
      const n = v.clone().add(new THREE.Vector3(0, 0.72, 0)).normalize();
      normArr.push(n.x, n.y, n.z);
      uvArr.push(uv.getX(i), uv.getY(i));
    }
    for (let i = 0; i < idx.count; i++) idxArr.push(idx.getX(i) + vOff);
    vOff += pos.count;
    plane.dispose();
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(posArr, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normArr, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvArr, 2));
  geo.setIndex(idxArr);
  return geo;
}

/* ── Curved Tapered Desaturated Sage Grass Clump Geometry ──────── */
function makeGrassClumpGeometry() {
  const pos = [], norm = [], col = [], idx = [];
  let vOff = 0;
  const blades = [
    { ang: 0, h: 0.24, w: 0.026, lean: 0.11 },
    { ang: 2.15, h: 0.2, w: 0.023, lean: 0.12 },
    { ang: 4.3, h: 0.22, w: 0.024, lean: 0.1 }
  ];
  const baseC = new THREE.Color(0x1e2c1d); // deep olive-charcoal root
  const tipC = new THREE.Color(0x526b46);  // soft desaturated sage tip
  const tmpC = new THREE.Color();
  const segs = 4;
  for (const b of blades) {
    const ca = Math.cos(b.ang), sa = Math.sin(b.ang);
    for (let s = 0; s <= segs; s++) {
      const t = s / segs, hw = b.w * (1 - t * 0.96), arch = b.lean * t * t, y = b.h * t;
      const cx = ca * arch, cz = sa * arch, px = -sa * hw, pz = ca * hw;
      tmpC.lerpColors(baseC, tipC, t);
      if (s === segs) {
        pos.push(cx, y, cz); norm.push(ca * 0.2, 1, sa * 0.2); col.push(tmpC.r, tmpC.g, tmpC.b);
      } else {
        pos.push(cx - px, y, cz - pz, cx + px, y, cz + pz);
        norm.push(ca * 0.2, 0.95, sa * 0.2, ca * 0.2, 0.95, sa * 0.2);
        col.push(tmpC.r, tmpC.g, tmpC.b, tmpC.r, tmpC.g, tmpC.b);
      }
    }
    for (let s = 0; s < segs - 1; s++) { const a = vOff + s * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    const last = vOff + (segs - 1) * 2; idx.push(last, last + 1, last + 2);
    vOff += segs * 2 + 1;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(norm, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

function applyWindShader(mat, uniformObj, amp = 0.04, freq = 1.35) {
  mat.onBeforeCompile = shader => {
    shader.uniforms.uTime = uniformObj;
    shader.vertexShader = 'uniform float uTime;\n' + shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
       float swayAmt = sin(uTime * ${freq.toFixed(2)} + position.x * 2.2 + position.z * 2.0 + float(gl_InstanceID) * 0.41) * ${amp.toFixed(4)};
       transformed.x += swayAmt * max(0.0, uv.y);`
    );
  };
}

function makeOrganicBranch(curve, r0, r1, mat, R, disp = 0.05, segs = 14, radSegs = 8) {
  const geo = new THREE.TubeGeometry(curve, segs, r0, radSegs, false);
  const pos = geo.attributes.position;
  const v = new THREE.Vector3();
  const stride = radSegs + 1;
  for (let i = 0; i < pos.count; i++) {
    const t = Math.min(1, Math.floor(i / stride) / segs);
    const center = curve.getPointAt(t);
    const flare = t < 0.16 ? Math.pow(1 - t / 0.16, 2) * 0.42 : 0;
    const ridge = (Math.sin((i % stride) * 2 + t * 12) * 0.5 + (R() - 0.5)) * disp * (1 - t * 0.5);
    const scale = Math.max(0.08, (1 - t * (1 - r1 / r0)) + flare + ridge);
    v.fromBufferAttribute(pos, i).sub(center).multiplyScalar(scale).add(center);
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = true; m.receiveShadow = true;
  return m;
}

function terrainHeight(x, z) {
  const r = Math.hypot(x, z);
  return Math.max(0, 1 - r / 2.45) * 0.22 + Math.sin(x * 1.9 + 0.4) * Math.cos(z * 1.7 - 0.3) * 0.05 * Math.max(0, 1 - r / 2.6);
}

/* ── Dark Earthy Diorama Base, Warm Gold Rim & Clustered Sage Grass */
function buildDioramaBase(group, R, windUniform) {
  const topGeo = new THREE.CylinderGeometry(2.38, 2.52, 0.36, 64, 5);
  const pos = topGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    if (pos.getY(i) > 0.05) pos.setY(i, pos.getY(i) + terrainHeight(pos.getX(i), pos.getZ(i)));
  }
  topGeo.computeVertexNormals();
  const base = new THREE.Mesh(topGeo, new THREE.MeshStandardMaterial({ map: makeEarthyMossTex(31), roughness: 0.96, metalness: 0.0 }));
  base.position.y = -0.18; base.receiveShadow = true;
  group.add(base);

  const skirt = new THREE.Mesh(new THREE.CylinderGeometry(2.54, 2.74, 0.3, 64), new THREE.MeshStandardMaterial({ color: 0x16120f, roughness: 0.88, metalness: 0.04 }));
  skirt.position.y = -0.42; group.add(skirt);

  // Refined warm antique-gold rim
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xc9a96e, roughness: 0.38, metalness: 0.72 });
  const rimOuter = new THREE.Mesh(new THREE.TorusGeometry(2.44, 0.068, 14, 72), goldMat);
  rimOuter.rotation.x = Math.PI / 2; rimOuter.position.y = -0.02; group.add(rimOuter);
  const rimLip = new THREE.Mesh(new THREE.TorusGeometry(2.34, 0.02, 8, 72), new THREE.MeshStandardMaterial({ color: 0xe2c997, roughness: 0.32, metalness: 0.8 }));
  rimLip.rotation.x = Math.PI / 2; rimLip.position.y = 0.02; group.add(rimLip);

  // Mossy boulders
  const stoneMat = new THREE.MeshStandardMaterial({ map: makeStoneTex(53), roughness: 0.92, metalness: 0.0 });
  const rockSpots = [[1.12, 0.8, 0.25], [-1.28, 0.68, 0.22], [0.74, -1.2, 0.27], [-0.92, -1.04, 0.18]];
  for (const [rx, rz, rr] of rockSpots) {
    const rGeo = new THREE.DodecahedronGeometry(rr, 2);
    const rp = rGeo.attributes.position, rv = new THREE.Vector3();
    for (let i = 0; i < rp.count; i++) {
      rv.fromBufferAttribute(rp, i);
      rv.multiplyScalar(0.84 + 0.26 * Math.abs(Math.sin(rv.x * 7 + rx) * Math.cos(rv.z * 6 + rz)));
      rv.y *= 0.58; rp.setXYZ(i, rv.x, rv.y, rv.z);
    }
    rGeo.computeVertexNormals();
    const rock = new THREE.Mesh(rGeo, stoneMat);
    rock.position.set(rx, terrainHeight(rx, rz) + rr * 0.16, rz);
    rock.castShadow = true; rock.receiveShadow = true;
    group.add(rock);
  }

  // Natural sage grass tufts concentrated around the roots & rocks (NOT neon carpet!)
  const clumpGeo = makeGrassClumpGeometry();
  const clumpMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.88, metalness: 0.0, side: THREE.DoubleSide });
  applyWindShader(clumpMat, windUniform, 0.032, 1.5);
  const anchors = [[0, 0, 0.72, 34], ...rockSpots.map(([x, z]) => [x, z, 0.42, 14])];
  const spots = [];
  for (const [ax, az, rad, n] of anchors) {
    for (let i = 0; i < n; i++) {
      const a = R() * Math.PI * 2, d = 0.2 + R() * rad;
      const gx = ax + Math.cos(a) * d, gz = az + Math.sin(a) * d;
      if (Math.hypot(gx, gz) < 2.18) spots.push([gx, gz]);
    }
  }
  const grassInst = new THREE.InstancedMesh(clumpGeo, clumpMat, spots.length);
  const dummy = new THREE.Object3D(), tint = new THREE.Color();
  spots.forEach(([gx, gz], i) => {
    dummy.position.set(gx, terrainHeight(gx, gz) - 0.015, gz);
    dummy.rotation.set((R() - 0.5) * 0.24, R() * Math.PI * 2, (R() - 0.5) * 0.24);
    const sc = 0.65 + R() * 0.72;
    dummy.scale.set(sc, sc * (0.75 + R() * 0.55), sc);
    dummy.updateMatrix();
    grassInst.setMatrixAt(i, dummy.matrix);
    tint.setHSL(0.28 + (R() - 0.5) * 0.05, 0.24 + R() * 0.14, 0.34 + R() * 0.14);
    grassInst.setColorAt(i, tint);
  });
  grassInst.instanceMatrix.needsUpdate = true;
  if (grassInst.instanceColor) grassInst.instanceColor.needsUpdate = true;
  group.add(grassInst);
}

/* ── Build Species with Intentional Silhouettes & Anchored Foliage */
function buildTreeSpecies(model) {
  const R = buildSeededRng(model === 'pine' ? 303 : model === 'sakura' ? 101 : model === 'willow' ? 202 : 404);
  const r2 = (a, b) => a + R() * (b - a);
  const windUniform = { value: 0 };
  const group = new THREE.Group();
  buildDioramaBase(group, R, windUniform);

  const barkTex = makeBarkTextures(model === 'pine' ? 17 : 29);
  const barkMat = new THREE.MeshStandardMaterial({
    map: barkTex.map, bumpMap: barkTex.bumpMap, bumpScale: 0.08,
    color: model === 'sakura' ? 0x5c403a : 0x5e432e,
    roughness: 0.94, metalness: 0.0
  });

  // Flared organic roots
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + r2(-0.2, 0.2), len = r2(0.55, 0.9);
    const rc = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.cos(a) * 0.08, 0.42, Math.sin(a) * 0.08),
      new THREE.Vector3(Math.cos(a) * len * 0.55, 0.24, Math.sin(a) * len * 0.55),
      new THREE.Vector3(Math.cos(a) * len, 0.02, Math.sin(a) * len)
    ]);
    group.add(makeOrganicBranch(rc, 0.13, 0.032, barkMat, R, 0.07, 10, 7));
  }

  const branchTips = []; // { pos, inner, rotHint }
  const vineTips = [];   // willow drooping vine segments

  if (model === 'pine') {
    const trunk = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.02, 0), new THREE.Vector3(-0.07, 1.15, 0.04),
      new THREE.Vector3(0.05, 2.35, -0.04), new THREE.Vector3(-0.02, 3.55, 0.02),
      new THREE.Vector3(0.02, 4.45, 0)
    ]);
    group.add(makeOrganicBranch(trunk, 0.26, 0.05, barkMat, R, 0.08, 20, 10));
    for (let w = 0; w < 9; w++) {
      const f = w / 8, p0 = trunk.getPointAt(Math.min(0.96, 0.22 + f * 0.74));
      const bCount = Math.max(4, Math.round(8 - f * 3.8));
      const spread = 1.62 * (1 - f * 0.72) + 0.24;
      for (let b = 0; b < bCount; b++) {
        const ang = (b / bCount) * Math.PI * 2 + w * 0.72 + r2(-0.18, 0.18);
        const len = spread * r2(0.82, 1.12);
        const droop = (1 - f) * 0.28 + r2(0.02, 0.14);
        const mid = new THREE.Vector3(p0.x + Math.cos(ang) * len * 0.52, p0.y - droop * 0.45, p0.z + Math.sin(ang) * len * 0.52);
        const end = new THREE.Vector3(p0.x + Math.cos(ang) * len, p0.y - droop, p0.z + Math.sin(ang) * len);
        group.add(makeOrganicBranch(new THREE.CatmullRomCurve3([p0, mid, end]), 0.062 * (1 - f * 0.5), 0.016, barkMat, R, 0.04, 8, 6));
        // Horizontal slightly drooping orientation along bough azimuth
        const rotHint = new THREE.Euler(Math.PI / 2 + 0.18 + (1 - f) * 0.18, -ang, 0);
        branchTips.push({ pos: mid.clone(), inner: 0.35, rotHint }, { pos: end.clone(), inner: 0.96, rotHint });
      }
    }
    branchTips.push({ pos: new THREE.Vector3(0.02, 4.42, 0), inner: 1, rotHint: new THREE.Euler(Math.PI / 2 + 0.1, 0, 0) });
  } else if (model === 'sakura') {
    const trunk = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.02, 0), new THREE.Vector3(-0.22, 0.95, 0.1),
      new THREE.Vector3(0.18, 1.85, -0.08), new THREE.Vector3(0.32, 2.65, 0.05)
    ]);
    group.add(makeOrganicBranch(trunk, 0.27, 0.085, barkMat, R, 0.07));
    for (const [t0, x, y, z] of [[0.45,-1.28,2.38,0.32],[0.52,1.34,2.5,-0.2],[0.62,-0.58,3.05,-0.78],[0.72,0.96,3.3,0.62],[0.84,-0.34,3.55,0.24],[0.95,0.4,3.72,-0.1]]) {
      const p0 = trunk.getPointAt(t0);
      const mid = new THREE.Vector3((p0.x + x) * 0.52, p0.y + r2(0.24, 0.46), (p0.z + z) * 0.52);
      const end = new THREE.Vector3(x, y, z);
      group.add(makeOrganicBranch(new THREE.CatmullRomCurve3([p0, mid, end]), 0.11, 0.03, barkMat, R, 0.05));
      branchTips.push({ pos: p0.clone().lerp(mid, 0.65), inner: 0.25 }, { pos: mid.clone(), inner: 0.58 }, { pos: end.clone(), inner: 0.98 });
    }
  } else if (model === 'willow') {
    const trunk = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.02, 0), new THREE.Vector3(0.08, 1.2, 0.04),
      new THREE.Vector3(-0.05, 2.4, -0.03), new THREE.Vector3(0, 3.15, 0)
    ]);
    group.add(makeOrganicBranch(trunk, 0.27, 0.1, barkMat, R, 0.07));
    const vineMat = new THREE.MeshStandardMaterial({ color: 0x3b482c, roughness: 0.92, metalness: 0.0 });
    for (let i = 0; i < 10; i++) {
      const ang = (i / 10) * Math.PI * 2 + r2(-0.14, 0.14);
      const rad = r2(1.2, 1.78);
      const p0 = trunk.getPointAt(r2(0.62, 0.96));
      const mid = new THREE.Vector3(Math.cos(ang) * rad * 0.55, r2(3.25, 3.7), Math.sin(ang) * rad * 0.55);
      const end = new THREE.Vector3(Math.cos(ang) * rad, r2(2.75, 3.12), Math.sin(ang) * rad);
      const bc = new THREE.CatmullRomCurve3([p0, mid, end]);
      group.add(makeOrganicBranch(bc, 0.085, 0.022, barkMat, R, 0.04));

      // Graceful curved drooping vine strands hanging directly from branch tips
      for (const frac of [0.6, 0.82, 1.0]) {
        const anchor = bc.getPointAt(frac);
        const drop = r2(1.55, 2.25) * (0.76 + frac * 0.24);
        const out = 0.14 + frac * 0.12;
        const vc = new THREE.CatmullRomCurve3([
          anchor.clone(),
          new THREE.Vector3(anchor.x + Math.cos(ang) * out, anchor.y - drop * 0.42, anchor.z + Math.sin(ang) * out),
          new THREE.Vector3(anchor.x + Math.cos(ang) * out * 0.75, anchor.y - drop, anchor.z + Math.sin(ang) * out * 0.75)
        ]);
        const vine = makeOrganicBranch(vc, 0.014, 0.004, vineMat, R, 0.01, 10, 5);
        group.add(vine);
        for (const vf of [0.18, 0.42, 0.66, 0.88]) {
          vineTips.push({ pos: vc.getPointAt(vf), inner: 0.45 + vf * 0.5 });
        }
      }
      branchTips.push({ pos: mid.clone(), inner: 0.35 }, { pos: end.clone(), inner: 0.85 });
    }
  } else {
    const trunk = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.02, 0), new THREE.Vector3(0.08, 1.0, -0.05),
      new THREE.Vector3(-0.04, 2.05, 0.04)
    ]);
    group.add(makeOrganicBranch(trunk, 0.3, 0.14, barkMat, R, 0.08));
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + r2(-0.18, 0.18), r = r2(1.08, 1.56);
      const p0 = trunk.getPointAt(r2(0.7, 1));
      const mid = new THREE.Vector3(Math.cos(a) * r * 0.52, p0.y + r2(0.4, 0.66), Math.sin(a) * r * 0.52);
      const end = new THREE.Vector3(Math.cos(a) * r, r2(2.68, 3.4), Math.sin(a) * r);
      group.add(makeOrganicBranch(new THREE.CatmullRomCurve3([p0, mid, end]), 0.13, 0.04, barkMat, R, 0.05));
      branchTips.push({ pos: p0.clone().lerp(mid, 0.6), inner: 0.22 }, { pos: mid.clone(), inner: 0.55 }, { pos: end.clone(), inner: 0.98 });
    }
    branchTips.push({ pos: new THREE.Vector3(0, 3.5, 0), inner: 1 });
  }

  // Soft matte alpha-cutout crossed leaf cards (roughness 0.90, metalness 0.0)
  const cardSize = model === 'pine' ? 0.64 : model === 'willow' ? 0.42 : model === 'sakura' ? 0.62 : 0.66;
  const cardGeo = makeCrossedCardGeometry(cardSize);
  const cardMat = new THREE.MeshStandardMaterial({
    map: makeBotanicalCardTex(model),
    alphaTest: 0.5,
    side: THREE.DoubleSide,
    roughness: 0.9,
    metalness: 0.0,
    emissive: model === 'sakura' ? 0x3b1f28 : model === 'oak' ? 0x453111 : 0x263318,
    emissiveIntensity: 0.06
  });
  applyWindShader(cardMat, windUniform, 0.038, 1.3);

  const allTips = [...branchTips, ...vineTips];
  const cardsPerTip = model === 'willow' ? 2 : model === 'pine' ? 5 : 6;
  const totalCards = allTips.length * cardsPerTip;
  const leafInst = new THREE.InstancedMesh(cardGeo, cardMat, totalCards);
  leafInst.castShadow = true; leafInst.receiveShadow = true;

  const leafMeta = [];
  const dummy = new THREE.Object3D(), cTmp = new THREE.Color();
  let idx = 0;
  for (const tip of allTips) {
    for (let k = 0; k < cardsPerTip; k++) {
      // Tucked closely to branch forks/tips so nothing floats detached!
      const spreadR = model === 'willow' ? 0.08 : model === 'pine' ? 0.18 : 0.24;
      const px = tip.pos.x + r2(-spreadR, spreadR);
      const py = tip.pos.y + r2(-spreadR * 0.5, spreadR * 0.55);
      const pz = tip.pos.z + r2(-spreadR, spreadR);
      const rot = tip.rotHint
        ? new THREE.Euler(tip.rotHint.x + r2(-0.22, 0.22), tip.rotHint.y + r2(-0.6, 0.6), r2(-0.2, 0.2))
        : new THREE.Euler(r2(-0.42, 0.42), r2(0, Math.PI * 2), r2(-0.42, 0.42));
      const baseScale = r2(0.76, 1.18);
      const thresh = R() * 0.85;
      const ao = 0.58 + 0.44 * tip.inner;
      const lush = model === 'sakura'
        ? cTmp.setRGB(0.95 * ao, 0.88 * ao, 0.9 * ao).clone()
        : model === 'oak'
          ? cTmp.setRGB(1.0 * ao, 0.88 * ao, 0.62 * ao).clone()
          : cTmp.setRGB(0.84 * ao, 0.92 * ao, 0.78 * ao).clone();
      const autumn = new THREE.Color(0x9a6432).multiplyScalar(ao);

      dummy.position.set(px, py, pz); dummy.rotation.copy(rot); dummy.scale.setScalar(baseScale); dummy.updateMatrix();
      leafInst.setMatrixAt(idx, dummy.matrix);
      leafInst.setColorAt(idx, lush);
      leafMeta.push({ pos: new THREE.Vector3(px, py, pz), rot, baseScale, thresh, lush, autumn });
      idx++;
    }
  }
  leafInst.instanceMatrix.needsUpdate = true;
  if (leafInst.instanceColor) leafInst.instanceColor.needsUpdate = true;
  group.add(leafInst);

  // Layer: Ambient fireflies / falling autumn leaves driven by habit state
  const glowTex = makeGlowSpriteTex(
    model === 'sakura' ? 'rgba(245,204,214,0.95)' : 'rgba(242,208,130,0.95)',
    model === 'sakura' ? 'rgba(204,132,152,0.35)' : 'rgba(201,158,86,0.35)'
  );
  const pCount = 42, pPos = new Float32Array(pCount * 3), pVel = [];
  for (let i = 0; i < pCount; i++) {
    pPos[i * 3] = r2(-2.4, 2.4); pPos[i * 3 + 1] = r2(0.18, 4.4); pPos[i * 3 + 2] = r2(-2.4, 2.4);
    pVel.push(r2(0.0025, 0.0075));
  }
  const pGeo = new THREE.BufferGeometry(); pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
  const petals = new THREE.Points(pGeo, new THREE.PointsMaterial({ map: glowTex, size: 0.2, transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending }));
  group.add(petals);

  return { group, leafInst, leafMeta, cardMat, petals, pVel, windUniform };
}

function updateTree3D(ratio) {
  if (!t3d) return;
  const r = Math.max(0, Math.min(1, ratio));
  t3d.ratio = r;
  const isShed = r < 0.22;
  const isBloom = r >= 0.92;
  const dummy = new THREE.Object3D(), cTmp = new THREE.Color();

  for (let i = 0; i < t3d.leafMeta.length; i++) {
    const m = t3d.leafMeta[i];
    // Shed state hides thinned cards completely (scale 0 — zero floating fragments!)
    const show = isShed ? m.thresh < 0.22 : (r >= m.thresh * 0.82);
    const sc = show ? m.baseScale * (isShed ? 0.85 : isBloom ? 1.08 : 0.72 + 0.3 * r) : 0;
    dummy.position.copy(m.pos);
    dummy.rotation.copy(m.rot);
    dummy.scale.setScalar(sc);
    dummy.updateMatrix();
    t3d.leafInst.setMatrixAt(i, dummy.matrix);
    cTmp.lerpColors(m.autumn, m.lush, isShed ? 0.0 : Math.min(1, r * 1.15));
    t3d.leafInst.setColorAt(i, cTmp);
  }
  t3d.leafInst.instanceMatrix.needsUpdate = true;
  if (t3d.leafInst.instanceColor) t3d.leafInst.instanceColor.needsUpdate = true;

  // Reward full bloom with warm golden rim-emissive glow
  if (t3d.cardMat) {
    t3d.cardMat.emissiveIntensity = isBloom ? 0.28 : isShed ? 0.02 : 0.05 + r * 0.1;
  }
  if (t3d.petals?.material) {
    t3d.petals.material.opacity = isBloom ? 0.92 : isShed ? 0.55 : 0.42;
    t3d.petals.material.size = isBloom ? 0.24 : 0.16;
  }
}

function mountTree3D(ratio) {
  const host = document.getElementById('tree3d-host');
  const model = currentTreeModel();
  if (!host || model === 'svg' || !window.THREE) { disposeTree3D(); return false; }

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch (e) { disposeTree3D(); return false; }
  disposeTree3D();

  const w = Math.max(260, host.clientWidth || 520);
  const h = Math.max(320, host.clientHeight || 440);
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.setSize(w, h);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  host.innerHTML = '';
  host.appendChild(renderer.domElement);

  const cameraZForAspect = a => (a < 0.85 ? 11.4 : a < 1.2 ? 10.4 : 9.8);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(36, w / h, 0.1, 60);
  camera.position.set(0, 2.85, cameraZForAspect(w / h));
  camera.lookAt(0, 1.85, 0);

  // Moody golden-hour-at-dusk lighting with readable 0% resting silhouette
  scene.add(new THREE.HemisphereLight(0x8899b0, 0x2a3324, 0.95));
  const key = new THREE.DirectionalLight(0xf7d6aa, 1.08);
  key.position.set(4.5, 6.5, 4.5);
  key.castShadow = true;
  key.shadow.mapSize.width = 512;
  key.shadow.mapSize.height = 512;
  key.shadow.bias = -0.0008;
  scene.add(key);
  const rim = new THREE.DirectionalLight(0x7c97ba, 0.68);
  rim.position.set(-4.5, 4.2, -4.5);
  scene.add(rim);
  const warmBack = new THREE.PointLight(0xd9a85b, 0.45, 9);
  warmBack.position.set(0, 2.2, -2.0);
  scene.add(warmBack);
  const frontFill = new THREE.PointLight(0xe5be7d, 0.42, 10);
  frontFill.position.set(0, 1.4, 3.2);
  scene.add(frontFill);

  const built = buildTreeSpecies(model);
  scene.add(built.group);

  let dragging = false, lastX = 0;
  const dom = renderer.domElement;
  dom.style.cursor = 'grab';
  dom.addEventListener('pointerdown', e => { dragging = true; lastX = e.clientX; dom.style.cursor = 'grabbing'; });
  const onUp = () => { dragging = false; if (dom) dom.style.cursor = 'grab'; };
  const onMove = e => {
    if (!dragging || !t3d) return;
    t3d.rotY += (e.clientX - lastX) * 0.008;
    lastX = e.clientX;
  };
  window.addEventListener('pointerup', onUp);
  window.addEventListener('pointermove', onMove);

  const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => {
    if (!t3d || !host.clientWidth) return;
    const nw = host.clientWidth, nh = Math.max(320, host.clientHeight || 440);
    camera.aspect = nw / nh;
    camera.position.z = cameraZForAspect(nw / nh);
    camera.lookAt(0, 1.85, 0);
    camera.updateProjectionMatrix();
    renderer.setSize(nw, nh);
  }) : null;
  ro?.observe(host);

  t3d = { renderer, scene, camera, ...built, raf: 0, rotY: 0.25, ratio, model, ro, onUp, onMove };
  updateTree3D(ratio);

  const clock = new THREE.Clock();
  const loop = () => {
    if (!t3d) return;
    t3d.raf = requestAnimationFrame(loop);
    const t = clock.getElapsedTime();
    const isCalm = typeof calm === 'function' && calm();
    if (!dragging && !isCalm) t3d.rotY += 0.0016;
    t3d.group.rotation.y = t3d.rotY;

    if (!isCalm) {
      t3d.windUniform.value = t;
      const pos = t3d.petals.geometry.attributes.position;
      const rising = t3d.ratio >= 0.92;
      const isShed = t3d.ratio < 0.22;
      for (let i = 0; i < pos.count; i++) {
        let y = pos.getY(i);
        if (rising) {
          y += t3d.pVel[i];
          if (y > 4.5) y = 0.22;
        } else if (isShed) {
          y -= t3d.pVel[i] * 0.85;
          if (y < 0.14) y = 0.14; // gently rest on grassy base
        } else {
          y += Math.sin(t * 0.6 + i) * 0.0018;
        }
        pos.setY(i, y);
        if (!isShed || y > 0.16) pos.setX(i, pos.getX(i) + Math.sin(t * 0.65 + i) * 0.0018);
      }
      pos.needsUpdate = true;
    }
    renderer.render(scene, camera);
  };
  loop();
  return true;
}

window.BloomTree3D = { mountTree3D, updateTree3D, disposeTree3D, TREE_MODELS };
