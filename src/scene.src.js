// 첫 화면의 바닷가 리조트. 땅, 바다, 건물, 사람까지 모두 코드로 만들고 바깥 모델 파일은 쓰지 않는다.
// 고친 뒤에는 src 폴더에서 npm install, npm run build 를 실행한다. 결과는 www/scene.js 이다.
import * as T from 'three';
import { stage, blend, state, copy, smooth } from './kit.src.js';

// 하루 네 때의 색과 빛. dir 은 해가 보이는 쪽, key 는 빛이 오는 쪽이다.
const TIMES = {
  아침: { top: '#5fa3cf', mid: '#cfe2e6', low: '#ffe0bd', sun: '#ffc98f', dir: [-0.75, 0.2, -0.75], key: [-20, 15, 12], light: '#ffdcb4', power: 2.6, hemi: '#cfe4ee', ground: '#8d8570', fill: 1.35, sea: '#0f6f8c', shallow: '#7fd0c8', foam: '#fff6ea', stars: 0, cloud: 0.75, cloudCol: '#fff4e6', lamp: 0.12, haze: '#dfe3df', near: 45, expo: 0.98 },
  낮: { top: '#1470bd', mid: '#7cc0e6', low: '#d3eef4', sun: '#fff2d0', dir: [-0.5, 0.95, -0.4], key: [-14, 26, 16], light: '#fff3dc', power: 3.3, hemi: '#cfeaff', ground: '#a39877', fill: 1.35, sea: '#0668a0', shallow: '#4fd2cd', foam: '#ffffff', stars: 0, cloud: 1, cloudCol: '#ffffff', lamp: 0, haze: '#cfe9f2', near: 70, expo: 0.95 },
  '해 질 녘': { top: '#39498f', mid: '#b9688c', low: '#ff9a5c', sun: '#ff9a4d', dir: [0.25, 0.026, -0.96], key: [-24, 9, 12], light: '#ffb07a', power: 2.9, hemi: '#c9b4d6', ground: '#8a6a5a', fill: 1.25, sea: '#1c5377', shallow: '#d79f8c', foam: '#ffe6d2', stars: 0.12, cloud: 0.8, cloudCol: '#ff9f86', lamp: 0.85, haze: '#dd8f7c', near: 55, expo: 1 },
  밤: { top: '#050d24', mid: '#12305c', low: '#2b5a7a', sun: '#6d8fb0', dir: [-0.62, 0.42, -0.75], key: [-16, 18, 12], light: '#9fc1ff', power: 0.85, hemi: '#5f86c4', ground: '#3a3f4c', fill: 0.9, sea: '#052746', shallow: '#1f6f86', foam: '#a9c9dc', stars: 1, cloud: 0.12, cloudCol: '#2b456e', lamp: 1, haze: '#16365a', near: 40, expo: 1.15 },
};
const VIEWS = {
  전체: { t: [1.6, 3, 0], a: -0.44, p: 0.17, r: 54, m: 1.3 },
  바다방: { t: [4.2, 9.2, -6.6], a: -0.24, p: 0.09, r: 17, m: 1.1 },
  마당방: { t: [14.2, 4.3, -1.6], a: -0.18, p: 0.24, r: 16.5, m: 1.15 },
  '물가 독채': { t: [-9.6, 2.1, 11.2], a: 0.42, p: 0.15, r: 16.5, m: 1.1 },
};

export function start(canvas, { sign = '', still = false, onLost } = {}) {
  const S = stage(canvas, { still, onLost, fov: 27, views: VIEWS, view: '전체', offset: (wide) => (wide ? [-0.13, 0.045] : [0, -0.12]), limit: [0.5, 0.45], intro: { a: 0.28, r: 1.2 } });
  const { scene, mat, add, box, soft, cyl, ball, tube, rod, group, rnd, paint, halo, shine } = S;
  scene.fog = new T.Fog(0xffffff, 60, 230);

  /* 땅 */
  const wave = (x, z) => Math.sin(x * 0.7 + z * 0.3) * 0.5 + Math.sin(x * 0.31 - z * 0.52 + 2) * 0.5, fine = (x, z) => Math.sin(x * 2.3 + z * 1.1) * 0.5 + Math.sin(x * 1.3 - z * 2.7 + 1) * 0.5;
  const height = (x, z) => {
    const inland = Math.min(6 + 0.7 * wave(x, 0) - z, (x + 15 + 0.8 * wave(0, z) - smooth(-3, -15, z) * 11) * 0.8, z > -30 ? 99 : (z + 44)), cliff = smooth(-7.5, -4.5, x);
    let h = inland < 0 ? Math.max(-5, inland * 0.38) : Math.min(0.75, inland * 0.24);
    const a = 5.4 - cliff * 4.2, t1 = smooth(a, a + 1.1 + (1 - cliff) * 2, inland + fine(x, z) * 0.16 * cliff);
    h += t1 * (3.2 - Math.max(0, h));
    const t2 = smooth(-5, -6.2, z + fine(x, 1) * 0.15) * smooth(-5, -2, x); h += t2 * 3.2 * t1;
    h += smooth(-13.5, -21, z) * (4.6 + wave(x * 0.6, z * 0.6) * 2.6 + x * 0.08) * smooth(1, 11, x + wave(z, 0)) * t1;
    h += smooth(18.5, 27, x) * (3.6 + wave(x, z)) * t1; return h + (inland > 0 && inland < 5 ? fine(x * 1.7, z * 1.7) * 0.05 : 0);
  };
  {
    const g = new T.PlaneGeometry(74, 66, 210, 190); g.rotateX(-Math.PI / 2); g.translate(17, 0, -20); const p = g.attributes.position, c = new Float32Array(p.count * 3), col = new T.Color(), sand = new T.Color(0xeed9ae), wet = new T.Color(0xc9ac7c), grass = new T.Color(0x6f9a4c), dry = new T.Color(0x9cab5c), rock = new T.Color(0xb6a48c), dark = new T.Color(0x8b7a68);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), h = height(x, z), slope = Math.abs(height(x + 0.3, z) - h) + Math.abs(height(x, z + 0.3) - h); p.setY(i, h);
      if (slope > 0.3 && h > 0.5) col.copy(rock).lerp(dark, 0.5 + 0.5 * Math.sin(h * 5 + fine(x, z))); else if (h < 1.5) col.copy(sand).lerp(wet, smooth(0.35, 0.02, h)); else col.copy(grass).lerp(dry, 0.5 + 0.5 * wave(x * 1.5, z * 1.5));
      col.offsetHSL(0, 0, (rnd() - 0.5) * 0.035); col.toArray(c, i * 3);
    }
    g.setAttribute('color', new T.BufferAttribute(c, 3)); const flat = g.toNonIndexed(); flat.computeVertexNormals(); const land = add(flat, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.96 })); land.userData.keep = true;
  }
  const sea = S.water({ deep: (x, z) => -height(x, z), z: 6, x: -4 });
  // 먼 섬
  for (const [x, z, w, h] of [[-96, -150, 34, 9], [-52, -176, 24, 13], [-128, -90, 26, 8]]) { const m = add(new T.SphereGeometry(1, 18, 10), 0x7d9a98, x, -1, z, scene, false); m.scale.set(w, h, w * 0.5); }

  const white = mat(0xf4efe4, 0.9), wood = mat(0xa87749, 0.8), dark = mat(0x5b4030, 0.8), stone = mat(0xd9cfbd, 0.95), linen = mat(0xfffaf0, 0.95), iron = mat(0x33393a, 0.5), green = mat(0x4d7f47, 0.95), leaf = mat(0x6a9a4f, 0.95), pink = mat(0xe0527c, 0.9), coral = mat(0xf08a6b, 0.9);
  /* 밤에 켜지는 것 */
  const lit = [], glowOf = (color, base, power) => { const m = shine(base, { emissive: color }); lit.push((v) => { m.emissiveIntensity = power * v; }); return m; };
  const warm = glowOf(0xffa850, 0xead2ab, 0.62), bulb = glowOf(0xffc878, 0xfff0d2, 3), halos = []; const lampHalo = (x, y, z, s, parent, o = 0.5) => { const h = halo(x, y, z, s, 0xffa850, parent); halos.push([h.material, o]); };
  const lightAt = (x, y, z, power, far, color = 0xffb060) => { const l = new T.PointLight(color, 0, far, 1.5); l.position.set(x, y, z); scene.add(l); lit.push((v) => { l.intensity = power * v; }); };

  /* 방 하나: 침대, 등, 그림, 걸린 천이 보이는 앞이 트인 상자 */
  const interior = (w, h, d, parent, quilt) => {
    box(w, 0.06, d, wood, 0, 0.03, -d / 2, parent); box(w, h, 0.06, warm, 0, h / 2, -d + 0.05, parent, false); for (const s of [-1, 1]) box(0.05, h, d, warm, s * (w / 2 - 0.04), h / 2, -d / 2, parent, false);
    const g = group(-w * 0.08, 0.06, -d * 0.55, 0, parent); soft(1.75, 0.24, 2, dark, 0, 0.2, 0, g); soft(1.7, 0.26, 1.95, linen, 0, 0.42, 0, g, 0.1); soft(1.76, 0.1, 0.95, quilt, 0, 0.55, 0.45, g, 0.05); for (const s of [-1, 1]) soft(0.66, 0.17, 0.36, linen, s * 0.42, 0.62, -0.72, g, 0.08); soft(2.1, 0.95, 0.1, dark, 0, 0.62, -1.02, g);
    soft(0.4, 0.42, 0.4, dark, w * 0.36, 0.27, -d * 0.78, parent); add(new T.CylinderGeometry(0.11, 0.17, 0.24, 14), bulb, w * 0.36, 0.74, -d * 0.78, parent, false); lampHalo(w * 0.36, 0.76, -d * 0.7, 1.5, parent, 0.35);
    box(0.9, 0.55, 0.03, dark, -w * 0.08, 1.75, -d + 0.1, parent, false); box(0.82, 0.47, 0.03, coral, -w * 0.08, 1.75, -d + 0.115, parent, false);
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) cyl(0.055, 0.075, h - 0.12, linen, s * (w / 2 - 0.13 - i * 0.1), h / 2, -0.12, parent, 8);
  };
  const chair = (x, y, z, turn, parent, cloth = linen) => { const g = group(x, y, z, turn, parent); soft(0.62, 0.1, 0.6, cloth, 0, 0.36, 0, g); const b = soft(0.62, 0.6, 0.09, cloth, 0, 0.66, -0.3, g); b.rotation.x = -0.22; for (const s of [-1, 1]) { rod([s * 0.3, 0, 0.26], [s * 0.3, 0.56, 0.26], 0.025, wood, g); rod([s * 0.3, 0, -0.2], [s * 0.3, 0.56, -0.26], 0.025, wood, g); box(0.06, 0.035, 0.62, wood, s * 0.3, 0.57, 0, g); } };
  const table = (x, y, z, parent, r = 0.34) => { cyl(r, r, 0.04, wood, x, y + 0.5, z, parent, 22); cyl(0.03, 0.03, 0.5, iron, x, y + 0.25, z, parent, 8); cyl(0.18, 0.2, 0.03, iron, x, y + 0.02, z, parent); cyl(0.035, 0.028, 0.12, coral, x + 0.12, y + 0.58, z, parent, 10); cyl(0.1, 0.08, 0.03, linen, x - 0.1, y + 0.535, z + 0.08, parent); };
  const shrub = (x, y, z, k = 1, flower = 0.35, parent = scene) => { for (let i = 0; i < 14; i++) { const a = rnd() * 6.28, r = rnd() * 0.5 * k, o = add(new T.IcosahedronGeometry((0.13 + rnd() * 0.13) * k, 1), i % 4 === 1 ? green : rnd() < 0.5 ? green : leaf, x + Math.cos(a) * r, y + (0.18 + rnd() * 0.36) * k, z + Math.sin(a) * r, parent); o.rotation.set(rnd() * 3, rnd() * 3, 0); } for (let i = 0; i < flower * 30; i++) { const a = rnd() * 6.28, u = rnd(), r = (0.12 + 0.36 * Math.sqrt(1 - u * u * 0.7)) * k; add(new T.IcosahedronGeometry(0.05 * Math.min(k, 1.2), 0), pink, x + Math.cos(a) * r, y + (0.2 + u * 0.52) * k, z + Math.sin(a) * r, parent, false); } };

  /* 언덕 위 객실 동: 두 층, 다섯 칸 */
  const lodge = group(8, 6.35, -8, 0); const BW = 3.1, FH = 2.75;
  soft(BW * 5 + 1.4, 0.3, 7.6, stone, 0, 0, -1.6, lodge, 0.1); box(BW * 5 + 0.4, FH * 2 + 0.2, 0.2, white, 0, FH + 0.1, -4.4, lodge);
  for (let f = 0; f < 2; f++) for (let i = 0; i < 5; i++) {
    const g = group((i - 2) * BW, 0.15 + f * FH, 0, 0, lodge); interior(BW - 0.18, FH - 0.2, 4.2, g, [coral, mat(0x3f8f94), mat(0xe2b45c)][(i + f) % 3]);
    if (f) { box(BW, 0.14, 1.5, white, 0, -0.02, 0.75, g); for (let k = 0; k < 9; k++) box(0.03, 0.8, 0.03, iron, -BW / 2 + 0.18 + k * 0.343, 0.45, 1.44, g); soft(BW, 0.06, 0.09, wood, 0, 0.87, 1.44, g, 0.02); }
    chair(-0.62, 0.05, 0.62, 0.25, g); table(0.1, 0.05, 0.7, g, 0.26); if (i % 2 === f) chair(0.8, 0.05, 0.62, -0.25, g);
  }
  for (let i = 0; i < 6; i++) box(0.18, FH * 2 + 0.3, 5.9, white, (i - 2.5) * BW, FH + 0.15, -1.45, lodge);
  soft(BW * 5 + 1.3, 0.26, 7.3, white, 0, FH * 2 + 0.36, -1.5, lodge, 0.08); box(BW * 5 + 0.9, 0.05, 6.9, 0xd8cdb8, 0, FH * 2 + 0.5, -1.5, lodge);
  for (let i = 0; i < 22; i++) box(0.08, 0.1, 2, wood, -7.4 + i * 0.7, FH * 2 + 1.75, -2, lodge); for (const x of [-7.4, 0, 7.3]) for (const z of [-2.9, -1.1]) box(0.12, 1.25, 0.12, wood, x, FH * 2 + 1.1, z, lodge); for (const z of [-2.9, -1.1]) box(15, 0.12, 0.12, wood, 0, FH * 2 + 1.66, z, lodge);
  // 지붕 간판
  box(0.26, 6.6, 6.2, white, -BW * 2.5 - 0.12, 3.3, -1.5, lodge);
  const signTex = paint(1024, 220, (g, w, h) => { g.fillStyle = '#0b4a55'; g.font = '700 170px "Gowun Batang",serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(sign, w / 2, h / 2 + 8, w * 0.94); });
  const signMat = new T.MeshStandardMaterial({ map: signTex, transparent: true, roughness: 0.8 }); box(5.4, 1.05, 0.12, white, -4.6, FH * 2 + 1.04, 1.9, lodge); add(new T.PlaneGeometry(4.9, 1.05), signMat, -4.6, FH * 2 + 1.05, 1.97, lodge, false); lampHalo(-4.6, FH * 2 + 1.05, 2.1, 6, lodge, 0.22);
  for (let i = 0; i < 6; i++) shrub(-8 + i * 3.1, 0.1, 1.9, 1, 0.45, lodge);
  lightAt(8, 9.6, -5.5, 26, 15);

  /* 수영장 마당 */
  soft(13, 0.3, 8.4, stone, 4.6, 3.16, -0.4, scene, 0.06); for (let i = 0; i < 12; i++) box(0.02, 0.01, 8.2, 0xb9ad98, -1.4 + i * 1.1, 3.32, -0.4, scene, false);
  const PX = 4.8, PZ = 1.55, PW = 9, PD = 4.2; const tile = glowOf(0x35d3d6, 0x7fdcd8, 0.85);
  box(PW + 0.5, 0.36, PD + 0.4, white, PX, 3.28, PZ, scene); box(PW, 0.02, PD, tile, PX, 3.475, PZ, scene, false);
  const poolShape = new T.PlaneGeometry(PW, PD, 1, 1); poolShape.rotateX(-Math.PI / 2); poolShape.translate(PX, 0, PZ); const pool = S.water({ deep: () => 0.75, shape: poolShape, y: 3.53, scale: 1.5 }); pool.material.uniforms.rough.value = 0.55;
  for (const x of [PX - 3.2, PX - 2.8]) tube([[x, 3.5, PZ - PD / 2 - 0.35], [x, 4.15, PZ - PD / 2 - 0.2], [x, 4.1, PZ - PD / 2 + 0.12], [x, 3.3, PZ - PD / 2 + 0.2]], 0.03, iron);
  lightAt(PX, 4.6, PZ, 13, 8, 0x59e0e0);
  const parasol = (x, y, z, cloth, parent = scene, h = 2.2) => { cyl(0.035, 0.035, h, wood, x, y + h / 2, z, parent, 8); add(new T.ConeGeometry(1.25, 0.46, 8), cloth, x, y + h, z, parent); add(new T.CylinderGeometry(1.25, 1.27, 0.12, 8, 1, true), new T.MeshStandardMaterial({ color: 0xfffaf0, side: T.DoubleSide }), x, y + h - 0.28, z, parent); };
  const lounger = (x, y, z, turn, cloth) => { const g = group(x, y, z, turn); box(0.68, 0.07, 1.25, wood, 0, 0.27, 0.32, g); soft(0.62, 0.1, 1.25, cloth, 0, 0.35, 0.32, g); const b = group(0, 0.3, -0.3, 0, g); b.rotation.x = 0.7; box(0.68, 0.06, 0.8, wood, 0, 0, -0.4, b); soft(0.62, 0.1, 0.8, cloth, 0, 0.08, -0.4, b); for (const s of [-1, 1]) for (const e of [-0.2, 0.85]) box(0.05, 0.26, 0.05, wood, s * 0.3, 0.13, e, g); return g; };
  [[1.2, coral], [4.6, linen], [8, coral]].forEach(([x, c]) => { parasol(x, 3.3, -2.3, c); lounger(x - 0.75, 3.3, -1.85, 0, linen); lounger(x + 0.75, 3.3, -1.85, 0, linen); });
  // 물가 식당: 앞이 트인 정자
  const bar = group(-3.6, 3.3, -2.6, 0.28); soft(5, 0.16, 4, wood, 0, 0.02, 0, bar); for (const x of [-2.2, 2.2]) for (const z of [-1.7, 1.7]) box(0.16, 2.6, 0.16, white, x, 1.3, z, bar); soft(5.4, 0.18, 4.4, white, 0, 2.68, 0, bar); for (let i = 0; i < 9; i++) box(0.07, 0.12, 4.9, wood, -2.4 + i * 0.6, 2.84, 0, bar);
  box(4.4, 2.5, 0.12, warm, 0, 1.3, -1.7, bar); soft(3.4, 1, 0.6, white, 0, 0.6, -0.95, bar); soft(3.6, 0.08, 0.75, wood, 0, 1.13, -0.95, bar); for (let i = 0; i < 12; i++) cyl(0.05, 0.06, 0.3, [coral, green, mat(0xe2b45c), linen][i % 4], -1.6 + i * 0.29, 1.75, -1.55, bar, 8); box(3.8, 0.05, 0.26, wood, 0, 1.57, -1.55, bar);
  [[-1.4, 0.6], [0.2, 1.1], [1.5, 0.5]].forEach(([x, z]) => { cyl(0.46, 0.46, 0.05, wood, x, 0.82, z, bar, 24); cyl(0.04, 0.04, 0.75, iron, x, 0.45, z, bar, 8); cyl(0.13, 0.1, 0.03, linen, x + 0.15, 0.86, z, bar); cyl(0.04, 0.03, 0.12, coral, x - 0.15, 0.9, z + 0.1, bar, 10); for (const s of [-1, 1]) { soft(0.42, 0.06, 0.42, coral, x + s * 0.72, 0.55, z, bar); soft(0.05, 0.5, 0.42, coral, x + s * 0.93, 0.82, z, bar); cyl(0.03, 0.03, 0.45, iron, x + s * 0.72, 0.32, z, bar, 6); } });
  for (const x of [-1.4, 0.2, 1.5]) { rod([x, 2.6, 0.7], [x, 2.05, 0.7], 0.012, iron, bar); add(new T.SphereGeometry(0.17, 14, 10), bulb, x, 1.95, 0.7, bar, false); lampHalo(x, 1.95, 0.7, 2, bar); } lightAt(-3.4, 5.1, -1.4, 13, 8);

  /* 마당이 딸린 객실 두 채 */
  for (const [i, x] of [12.9, 17.3].entries()) {
    const g = group(x, 3.22, -2, -0.02); soft(4.1, 0.22, 7.2, stone, 0, 0.02, 0.2, g); const r = group(0, 0.12, -0.2, 0, g); interior(3.5, 2.5, 3.2, r, i ? mat(0x3f8f94) : coral);
    for (const s of [-1, 1]) box(0.16, 2.6, 3.5, white, s * 1.82, 1.4, -1.8, g); box(3.8, 2.6, 0.16, white, 0, 1.4, -3.5, g); soft(4.4, 0.2, 4.7, white, 0, 2.78, -1.4, g); box(4, 0.3, 4.2, green, 0, 2.96, -1.5, g); for (let k = 0; k < 7; k++) shrub(-1.6 + k * 0.53, 2.95, 0.4 - rnd() * 3, 0.7, 0.3, g);
    // 마당: 잔디, 데크, 욕조, 담
    box(3.7, 0.05, 2.9, leaf, 0, 0.15, 2.1, g); soft(3.6, 0.08, 1, wood, 0, 0.17, 0.4, g); cyl(0.72, 0.66, 0.55, white, 0.95, 0.44, 2.2, g, 26); cyl(0.6, 0.6, 0.04, tile, 0.95, 0.71, 2.2, g, 26); chair(-1.05, 0.16, 1.5, 0.5, g); chair(-0.2, 0.16, 1.35, -0.3, g); table(-0.65, 0.16, 2.05, g, 0.27);
    for (const s of [-1, 1]) box(0.14, 1.15, 3.6, white, s * 1.98, 0.7, 2, g); box(1.5, 0.75, 0.14, white, -1.25, 0.5, 3.72, g); box(1.5, 0.75, 0.14, white, 1.25, 0.5, 3.72, g); shrub(-1.4, 0.12, 3.2, 1, 0.6, g); shrub(1.45, 0.12, 3.25, 0.9, 0.6, g);
  } lightAt(14.6, 5.2, 0, 10, 8);

  /* 바닷가: 나무 다리와 물 위의 독채 */
  const DECK = 0.92, plank = [wood, mat(0xb98654, 0.8), mat(0x98693f, 0.8)];
  const boards = (x0, x1, z0, z1, along) => { const n = Math.round(((along ? z1 - z0 : x1 - x0)) / 0.3); for (let i = 0; i < n; i++) along ? box(x1 - x0, 0.07, 0.27, plank[i % 3], (x0 + x1) / 2, DECK, z0 + 0.15 + i * 0.3, scene) : box(0.27, 0.07, z1 - z0, plank[i % 3], x0 + 0.15 + i * 0.3, DECK, (z0 + z1) / 2, scene); };
  boards(-6.9, -5.3, 2.6, 18.5, true); boards(-9.2, -6.9, 9.2, 10.5, false); boards(-5.3, -3, 12.6, 13.9, false);
  for (let z = 4; z < 19; z += 1.8) for (const x of [-6.85, -5.35]) { cyl(0.09, 0.1, 3.1, dark, x, -0.1, z, scene, 8); if (z > 5) { cyl(0.06, 0.06, 0.12, bulb, x, 1.52, z, scene, 8, false); lampHalo(x, 1.52, z, 1.25, scene, 0.55); } } for (const x of [-6.85, -5.35]) tube([[x, 1.32, 4], [x, 1.2, 8], [x, 1.3, 11.2], [x, 1.2, 15], [x, 1.32, 18.4]], 0.022, linen);
  lightAt(-6.1, 2, 10, 12, 9); lightAt(-6.1, 2, 16.5, 10, 8);
  const straw = mat(0xb99a63, 1), straw2 = mat(0xa28452, 1);
  const hut = (x, z, turn, quilt) => {
    const g = group(x, DECK, z, turn); for (const a of [-1.8, 0, 1.8]) for (const b of [-1.9, 0.2, 2.4]) cyl(0.09, 0.11, 3.6, dark, a, -1.7, b, g, 8);
    for (let i = 0; i < 15; i++) box(4.4, 0.07, 0.31, plank[i % 3], 0, 0, -2.1 + i * 0.335, g); const r = group(0, 0.04, 0.6, 0, g); interior(3.3, 2.35, 2.7, r, quilt);
    for (const s of [-1, 1]) { for (let i = 0; i < 8; i++) box(0.09, 0.27, 2.8, plank[i % 3], s * 1.72, 0.18 + i * 0.29, -0.8, g); box(0.15, 2.4, 0.15, dark, s * 1.72, 1.2, 0.62, g); box(0.13, 2.3, 0.13, dark, s * 1.95, 1.15, 2.4, g); } box(3.5, 2.35, 0.1, wood, 0, 1.18, -2.18, g);
    // 짚 지붕
    for (let i = 0; i < 6; i++) { const w = 1 - i * 0.165, o = add(new T.CylinderGeometry(3.45 * (w - 0.16), 3.45 * w, 0.42, 4, 1), i % 2 ? straw2 : straw, 0, 2.52 + i * 0.36, 0, g); o.rotation.y = Math.PI / 4; o.scale.z = 1.08; } ball(0.2, dark, 0, 4.6, 0, g);
    for (let i = 0; i < 46; i++) { const s = i % 4, u = -2.3 + rnd() * 4.6, o = box(0.05, 0.34, 0.05, i % 3 ? straw : straw2, s < 2 ? u : (s === 2 ? -2.42 : 2.42), 2.28, s < 2 ? (s ? -2.6 : 2.6) : u, g); o.rotation.z = (rnd() - 0.5) * 0.3; }
    chair(-1.15, 0.04, 1.6, 0.3, g); chair(1.05, 0.04, 1.6, -0.3, g); table(0, 0.04, 1.5, g, 0.27); rod([0, 2.5, 1.6], [0, 1.98, 1.6], 0.012, iron, g); add(new T.SphereGeometry(0.16, 14, 10), bulb, 0, 1.9, 1.6, g, false); lampHalo(0, 1.9, 1.6, 2.4, g, 0.6);
    for (let i = 0; i < 4; i++) box(0.9, 0.05, 0.24, wood, 1.4, -0.25 - i * 0.27, 2.75 + i * 0.2, g); for (const s of [-1, 1]) rod([1.4 + s * 0.45, 0, 2.6], [1.4 + s * 0.45, -1.4, 3.6], 0.035, dark, g);
  };
  hut(-11.4, 9.9, 0.1, coral); hut(-0.9, 13.2, -0.05, mat(0x3f8f94));
  // 모래밭의 파라솔과 계단
  parasol(-10.8, 0.55, 2.2, coral); lounger(-11.6, 0.5, 2.7, 0.1, linen); lounger(-10, 0.5, 2.7, 0.1, linen); parasol(-9.8, 0.6, -2.2, linen); lounger(-10.6, 0.55, -1.7, 0.1, coral); lounger(-9, 0.6, -1.7, 0.1, coral);
  for (let i = 0; i < 11; i++) box(1.7, 0.26, 0.42, stone, -5.6, 0.62 + i * 0.26, 2.5 - i * 0.36, scene); for (let i = 0; i < 12; i++) box(1.7, 0.28, 0.42, stone, -1, 3.35 + i * 0.27, -3.6 - i * 0.36, scene);
  /* 바위 */
  { const g = new T.DodecahedronGeometry(1, 0), n = 86, r = new T.InstancedMesh(g, new T.MeshStandardMaterial({ roughness: 0.95, flatShading: true }), n), o = new T.Object3D(), c = new T.Color(); for (let i = 0; i < n; i++) { const x = -3.6 + rnd() * 30, z = 6.4 + 0.7 * wave(x, 0) - 1.2 + rnd() * 2.6, k = 0.25 + rnd() * rnd() * 1.15; o.position.set(x, Math.max(-0.4, height(x, z)) + k * 0.2, z); o.rotation.set(rnd() * 3, rnd() * 3, rnd() * 3); o.scale.set(k * 1.2, k * 0.8, k); o.updateMatrix(); r.setMatrixAt(i, o.matrix); r.setColorAt(i, c.setHSL(0.08, 0.14 + rnd() * 0.08, 0.45 + rnd() * 0.18)); } r.castShadow = r.receiveShadow = true; scene.add(r); }

  /* 야자수 */
  const frondTex = paint(128, 512, (g, w, h) => { g.lineCap = 'round'; g.strokeStyle = '#8fae5a'; g.lineWidth = 9; g.beginPath(); g.moveTo(w / 2, h); g.lineTo(w / 2, 6); g.stroke(); for (let i = 0; i < 38; i++) { const y = h - 26 - i * 12.4, l = Math.sin(Math.min(1, (i + 5) / 38) * Math.PI) * 58 + 7; g.strokeStyle = ['#4f8a45', '#639a4c', '#417a3d'][i % 3]; g.lineWidth = 8.5; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(w / 2, y); g.lineTo(w / 2 + s * l, y - 34); g.stroke(); } } });
  const frond = new T.MeshStandardMaterial({ map: frondTex, alphaTest: 0.4, side: T.DoubleSide, roughness: 0.85 }), bark = mat(0x9c7d5a, 0.95), crowns = [];
  const palm = (x, z, h, lean, turn, y = height(x, z)) => {
    const g = group(x, y - 0.1, z, turn), at = [lean, h, 0]; tube([[0, 0, 0], [lean * 0.12, h * 0.35, 0], [lean * 0.45, h * 0.7, 0], at], 0.13, bark, g, 14); for (let i = 1; i < 12; i++) { const t = i / 12; cyl(0.155, 0.13, 0.08, bark, lean * Math.pow(t, 2.1), h * t, 0, g, 8); }
    const c = group(...at, 0, g); crowns.push(c); for (let i = 0; i < 13; i++) { const f = new T.PlaneGeometry(0.95, 2.9, 2, 8), p = f.attributes.position, drop = 0.75 + (i % 3) * 0.5; for (let k = 0; k < p.count; k++) { const u = (p.getY(k) + 1.45) / 2.9, s = p.getX(k); p.setXYZ(k, s, 0.35 + u * (1.35 - (i % 3) * 0.45) - u * u * drop * 1.35 - Math.abs(s) * 0.45, u * 2.55); } f.computeVertexNormals(); const o = add(f, frond, 0, 0, 0, c); o.rotation.y = i * 2.4 + rnd() * 0.3; } for (let i = 0; i < 4; i++) ball(0.13, dark, Math.cos(i * 1.6) * 0.2, 0.08, Math.sin(i * 1.6) * 0.2, c);
  };
  [[-0.6, 3.1, 4.6, 0.9, 2.6], [10.2, 2.9, 5, -0.8, 0.6], [10.7, -3.6, 4.4, 0.6, 1], [-7.6, -3.4, 5, -1.1, 0.3], [-9.2, 0.4, 4.7, -1.5, -0.2], [-12.2, -4.6, 5.2, -1.2, 0.5], [-2, -7.6, 5.4, -0.6, 0.6], [17.4, -9, 5.2, 0.9, 0.2], [20.3, 1.6, 5.4, 0.7, 0], [-6.4, -6.6, 4.4, 0.8, 1.9]].forEach((a) => palm(...a));
  for (let i = 0; i < 40; i++) { const x = 1 + rnd() * 24, z = -14 - rnd() * 8; shrub(x, height(x, z) - 0.1, z, 1 + rnd() * 1.1, 0); } for (const [x, z] of [[-4.6, 1.5], [-3, 2.2], [11, 1.2], [10.6, -0.6], [-1.9, 2.8], [0.4, -4.7], [3, -4.8], [6.2, -4.9], [9, -4.7], [20, -2], [19.8, -4]]) shrub(x, 3.2, z, 1, 0.55);

  /* 배, 갈매기 */
  const yacht = group(-24, 0, -20, 0.6), hull = add(new T.CapsuleGeometry(0.75, 3.6, 6, 14), white, 0, 0.25, 0, yacht); hull.rotation.z = Math.PI / 2; hull.scale.set(0.55, 1, 0.9); box(3.4, 0.06, 1.05, wood, 0, 0.62, 0, yacht); rod([0.2, 0.5, 0], [0.2, 6, 0], 0.05, white, yacht);
  const sail = (pts, c) => { const s = new T.Shape(); pts.forEach((p, i) => (i ? s.lineTo(...p) : s.moveTo(...p))); return add(new T.ShapeGeometry(s), new T.MeshStandardMaterial({ color: c, side: T.DoubleSide, roughness: 0.9 }), 0, 0, 0, yacht); }; sail([[0.3, 1], [0.3, 5.8], [2.5, 1.1]], 0xffffff).rotation.y = 0.2; sail([[0, 1], [0, 5.2], [-2.2, 0.9]], 0xf3a68c).rotation.y = -0.15;
  const row = group(-4.1, 0.1, 9.4, 1.35); { const b = add(new T.SphereGeometry(1, 18, 10, 0, 6.3, Math.PI / 2, Math.PI / 2), new T.MeshStandardMaterial({ color: 0x2f8d92, side: T.DoubleSide, roughness: 0.7 }), 0, 0.42, 0, row); b.scale.set(1.45, 0.5, 0.58); for (const x of [-0.5, 0.35]) box(0.24, 0.05, 0.95, wood, x, 0.36, 0, row); rod([-0.9, 0.45, 0.5], [0.9, 0.55, 0.62], 0.025, wood, row); tube([[1.4, 0.42, 0], [1.44, 0.44, 0.02]], 0.03, linen, row); }
  const gulls = Array.from({ length: 6 }, (_, i) => { const g = group(), w = []; for (const s of [-1, 1]) { const f = new T.BufferGeometry(); f.setAttribute('position', new T.Float32BufferAttribute([0, 0, -0.12, 0, 0, 0.16, s * 0.85, 0.06, 0.1], 3)); f.computeVertexNormals(); w.push(add(f, mat(0xffffff, 0.8, { side: T.DoubleSide }), 0, 0, 0, g, false)); } add(new T.CapsuleGeometry(0.06, 0.24, 3, 6), white, 0, 0, 0, g, false).rotation.x = Math.PI / 2; g.userData = { w, i }; return g; });

  /* 때마다 다른 사람들 */
  const crowd = {}, who = (time, g) => { (crowd[time] ||= []).push(g); return g; }, P = S.person;
  who('아침', P(-3.6, 3.5, -0.7, 2.6, { shirt: 0xfffaf0, pants: 0x4a6d7c })); const early = who('아침', P(-6.1, 0.95, 7, 0, { shirt: 0xe9c46a, pants: 0x3f5560 })); who('아침', P(4.6, 9.3, -7, 0.2, { shirt: 0xffffff, dress: true })); who('아침', P(-8.6, 0.6, 4, -0.4, { shirt: 0x7fb7be, pants: 0x596a70 }));
  const swim = [who('낮', P(2.8, 3.66, 1.6, 1, { shirt: 0xe3b08c, pose: 'swim' })), who('낮', P(6.6, 3.66, 2.4, -1, { shirt: 0xe8604c, pose: 'swim', hair: 0x4a2f22 })), who('낮', P(5.2, 3.66, 0.8, 2, { shirt: 0xe3b08c, pose: 'swim', k: 0.85 }))]; who('낮', P(9.7, 3.3, 0.4, -0.7, { shirt: 0xf6c85f, dress: true, hat: 0xead2a0 })); who('낮', P(-10.3, 0.35, 5.4, 0.5, { shirt: 0xe8604c, pants: 0x3a8d95, k: 0.62 })); who('낮', P(-9.5, 0.35, 5.7, -0.8, { shirt: 0xffd166, pants: 0x3a6d95, k: 0.58 })); who('낮', P(-8.7, 0.55, 3.7, 0.2, { shirt: 0xffffff, dress: true, hat: 0xead2a0 }));
  who('해 질 녘', P(-6.45, 0.95, 18, -2.5, { shirt: 0xffffff, pants: 0x5a6f7c })); who('해 질 녘', P(-5.95, 0.95, 18, -2.7, { shirt: 0xe8785e, dress: true })); who('해 질 녘', P(2.3, 3.3, -3.4, -0.4, { shirt: 0x3f8f94, pants: 0x39434c })); who('해 질 녘', P(-4.2, 3.5, -1.2, 0.5, { shirt: 0xf0c060, dress: true })); who('해 질 녘', P(-3.2, 3.5, -1, -0.9, { shirt: 0x32556b, pants: 0x2c3238 }));
  // 밤: 모래밭의 불과 둘러앉은 사람
  const fire = who('밤', group(-9.6, 0.62, 3.6)); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28; add(new T.DodecahedronGeometry(0.16, 0), stone, Math.cos(a) * 0.5, 0.05, Math.sin(a) * 0.5, fire); } const flameMat = new T.MeshBasicMaterial({ color: 0xffa132 }), flames = [0, 1, 2].map((i) => add(new T.ConeGeometry(0.17 - i * 0.03, 0.65 - i * 0.12, 7), flameMat, (i - 1) * 0.14, 0.32, (i % 2) * 0.1, fire, false)); const fireHalo = halo(0, 0.4, 0, 4.2, 0xff8a35, fire); fireHalo.material.opacity = 0.7; const fireLight = new T.PointLight(0xff9040, 0, 10, 1.4); fireLight.position.set(-9.6, 1.6, 3.6); scene.add(fireLight);
  [[-10.7, 3.3, 1.4, 0x7fb7be], [-9.3, 2.5, -0.2, 0xe8785e], [-8.5, 3.7, -1.7, 0xf0c060]].forEach(([x, z, t, c]) => { const g = who('밤', P(x, 0.62, z, t, { shirt: c, pose: 'sit' })); cyl(0.2, 0.2, 0.34, wood, 0, 0.2, 0, g); }); who('밤', P(8.2, 9.3, -7, -0.4, { shirt: 0xffffff, pants: 0x49565e }));

  const people = Object.values(crowd).flat(); S.merge([yacht, row, ...gulls, ...gulls.flatMap((g) => g.userData.w), ...crowns, ...people, ...flames]);

  /* 빛 */
  const hemi = new T.HemisphereLight(0xffffff, 0x888888, 1), key = new T.DirectionalLight(0xffffff, 2); scene.add(hemi, key); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0006; key.shadow.normalBias = 0.05; key.shadow.radius = 3; Object.assign(key.shadow.camera, { left: -26, right: 26, top: 22, bottom: -22, near: 1, far: 90 }); key.target.position.set(3, 3, 0); scene.add(key.target);
  const all = {}; for (const k in TIMES) all[k] = state(TIMES[k]); let now = '해 질 녘', cur = copy(all[now]);
  const apply = () => {
    const u = S.sky.uniforms; u.top.value.copy(cur.top); u.mid.value.copy(cur.mid); u.low.value.copy(cur.low); u.sun.value.copy(cur.sun); u.dir.value.copy(cur.dir); u.stars.value = cur.stars; u.cloud.value = cur.cloud; u.cloudCol.value.copy(cur.cloudCol); u.size.value = 0.026;
    for (const w of [sea, pool]) { const v = w.material.uniforms; v.sun.value.copy(cur.sun); v.dir.value.copy(cur.dir); v.foam.value.copy(cur.foam); } sea.material.uniforms.dark.value.copy(cur.sea); sea.material.uniforms.light.value.copy(cur.shallow); const pw = pool.material.uniforms; pw.dark.value.set(0x1aa9b4).lerp(cur.sea, 0.25); pw.light.value.set(0x55d6d6).lerp(cur.shallow, 0.2); pool.material.uniforms.foam.value.copy(pw.light.value);
    key.color.copy(cur.light); key.intensity = cur.power; key.position.copy(cur.key).add(key.target.position); hemi.color.copy(cur.hemi); hemi.groundColor.copy(cur.ground); hemi.intensity = cur.fill; scene.fog.color.copy(cur.haze); scene.fog.near = cur.near; S.renderer.toneMappingExposure = cur.expo;
    for (const f of lit) f(cur.lamp); for (const [m, o] of halos) m.opacity = o * Math.max(0, cur.lamp - 0.1); S.shadow();
  };
  for (const g of people) g.userData.k = g.scale.x; const seat = () => { for (const t in crowd) for (const g of crowd[t]) g.visible = t === now; };
  apply(); seat(); let changing = false;
  S.ticks.push((dt, t) => {
    if (changing) { changing = blend(cur, all[now], still ? 1 : 1 - Math.exp(-dt * 2.4)); apply(); }
    sea.material.uniforms.time.value = pool.material.uniforms.time.value = t;
    const s = (t * 0.35) % 60; yacht.position.set(-52 + s, Math.sin(t * 0.9) * 0.12, -26 + s * 0.22); yacht.rotation.set(Math.sin(t * 0.8) * 0.05, -0.2 + Math.PI, 0.03 * Math.sin(t)); row.position.y = 0.06 + Math.sin(t * 1.3) * 0.07; row.rotation.z = Math.sin(t * 1.1) * 0.04;
    gulls.forEach((g) => { const i = g.userData.i, a = t * (0.16 + i * 0.012) + i * 1.05, r = 9 + i * 1.7; g.visible = now !== '밤'; g.position.set(-9 + Math.cos(a) * r, 8.4 + i * 0.75 + Math.sin(t * 0.7 + i) * 0.5, 2 + Math.sin(a) * r * 0.7); g.rotation.y = -a; g.userData.w.forEach((w, k) => { w.rotation.z = (k ? 1 : -1) * Math.sin(t * 5 + i) * 0.38; }); });
    crowns.forEach((c, i) => { c.rotation.z = Math.sin(t * 0.8 + i) * 0.035; c.rotation.x = Math.sin(t * 0.6 + i * 2) * 0.03; });
    if (now === '낮') swim.forEach((g, i) => { g.position.x += Math.sin(t * 0.35 + i * 2) * dt * 0.35; g.position.y = 3.66 + Math.sin(t * 2 + i) * 0.03; }); if (now === '아침') early.position.z = 11 + Math.sin(t * 0.14) * 5, early.rotation.y = Math.cos(t * 0.14) > 0 ? 0 : Math.PI;
    if (now === '밤') { flames.forEach((f, i) => { f.scale.y = 0.85 + Math.sin(t * 11 + i * 2) * 0.22; f.rotation.y = t * 2 + i; }); fireLight.intensity = 20 + Math.sin(t * 13) * 3 + Math.sin(t * 7.3) * 3; } else fireLight.intensity = 0;
  });
  S.run();
  return { time(name) { now = name; changing = true; seat(); S.settle(); }, room: S.go, jump: S.jump, shot: S.shot, get calls() { return S.calls; } };
}
