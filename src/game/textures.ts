import * as THREE from 'three';

export interface ProceduralTextureSet {
  roadAlbedo: THREE.CanvasTexture;
  roadBump: THREE.CanvasTexture;
  grassAlbedo: THREE.CanvasTexture;
  bilikAlbedo: THREE.CanvasTexture;
  roofAlbedo: THREE.CanvasTexture;
  woodAlbedo: THREE.CanvasTexture;
  bambooAlbedo: THREE.CanvasTexture;
  shroudAlbedo: THREE.CanvasTexture;
  pangsiAlbedo: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  glowSprite: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

function seededRand(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export function createProceduralTextures(maxAnisotropy: number): ProceduralTextureSet {
  const all: THREE.CanvasTexture[] = [];

  const finalize = (tex: THREE.CanvasTexture, isColor: boolean, repeatX = 1, repeatY = 1): THREE.CanvasTexture => {
    if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    tex.anisotropy = Math.min(8, maxAnisotropy);
    tex.needsUpdate = true;
    all.push(tex);
    return tex;
  };

  // 1. Dirt & cobblestone village road (albedo + bump)
  const [roadC, roadCtx] = makeCanvas(512, 512);
  const [roadBC, roadBCtx] = makeCanvas(512, 512);
  const rand1 = seededRand(101);
  roadCtx.fillStyle = '#3a3027';
  roadCtx.fillRect(0, 0, 512, 512);
  roadBCtx.fillStyle = '#707070';
  roadBCtx.fillRect(0, 0, 512, 512);

  // Subtle earthen variation
  for (let i = 0; i < 600; i++) {
    const x = rand1() * 512;
    const y = rand1() * 512;
    const r = 6 + rand1() * 26;
    const v = 42 + Math.floor(rand1() * 34);
    roadCtx.fillStyle = `rgba(${v + 16}, ${v + 5}, ${v - 4}, 0.22)`;
    roadCtx.beginPath();
    roadCtx.arc(x, y, r, 0, Math.PI * 2);
    roadCtx.fill();

    const bv = 95 + Math.floor(rand1() * 65);
    roadBCtx.fillStyle = `rgba(${bv},${bv},${bv},0.28)`;
    roadBCtx.beginPath();
    roadBCtx.arc(x, y, r * 0.7, 0, Math.PI * 2);
    roadBCtx.fill();
  }

  // Scattered rounded river stepping stones down center lane
  for (let i = 0; i < 150; i++) {
    const x = 32 + rand1() * 448;
    const y = rand1() * 512;
    const rw = 10 + rand1() * 18;
    const rh = 7 + rand1() * 13;
    const ang = rand1() * Math.PI;
    const g = 74 + Math.floor(rand1() * 36);
    roadCtx.save();
    roadCtx.translate(x, y);
    roadCtx.rotate(ang);
    roadCtx.fillStyle = `rgb(${g + 6}, ${g + 3}, ${g})`;
    roadCtx.beginPath();
    roadCtx.ellipse(0, 0, rw, rh, 0, 0, Math.PI * 2);
    roadCtx.fill();
    roadCtx.strokeStyle = 'rgba(20, 16, 12, 0.55)';
    roadCtx.lineWidth = 2;
    roadCtx.stroke();
    roadCtx.restore();

    roadBCtx.save();
    roadBCtx.translate(x, y);
    roadBCtx.rotate(ang);
    roadBCtx.fillStyle = '#cfcfcf';
    roadBCtx.beginPath();
    roadBCtx.ellipse(0, 0, rw, rh, 0, 0, Math.PI * 2);
    roadBCtx.fill();
    roadBCtx.restore();
  }

  const roadAlbedo = finalize(new THREE.CanvasTexture(roadC), true, 1, 8);
  const roadBump = finalize(new THREE.CanvasTexture(roadBC), false, 1, 8);

  // 2. Night forest grass & fallen leaves
  const [grassC, grassCtx] = makeCanvas(512, 512);
  const rand2 = seededRand(202);
  grassCtx.fillStyle = '#1d2d1d';
  grassCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 1400; i++) {
    const x = rand2() * 512;
    const y = rand2() * 512;
    const h = 4 + rand2() * 9;
    const tint = rand2();
    grassCtx.strokeStyle = tint > 0.85 ? '#3c3b24' : tint > 0.4 ? '#284023' : '#162417';
    grassCtx.lineWidth = 1.5;
    grassCtx.beginPath();
    grassCtx.moveTo(x, y);
    grassCtx.lineTo(x + (rand2() - 0.5) * 4, y - h);
    grassCtx.stroke();
  }
  const grassAlbedo = finalize(new THREE.CanvasTexture(grassC), true, 10, 10);

  // 3. Woven bamboo wall (bilik) for Sundanese rumah panggung
  const [bilikC, bilikCtx] = makeCanvas(256, 256);
  bilikCtx.fillStyle = '#5e452a';
  bilikCtx.fillRect(0, 0, 256, 256);
  const step = 16;
  for (let y = 0; y < 256; y += step) {
    for (let x = 0; x < 256; x += step) {
      const parity = ((x / step) + (y / step)) % 2 === 0;
      bilikCtx.fillStyle = parity ? '#7e5f3b' : '#503922';
      bilikCtx.fillRect(x + 1, y + 1, step - 2, step - 2);
      bilikCtx.strokeStyle = '#332415';
      bilikCtx.lineWidth = 1;
      bilikCtx.strokeRect(x + 0.5, y + 0.5, step - 1, step - 1);
      bilikCtx.fillStyle = parity ? 'rgba(220,185,130,0.12)' : 'rgba(0,0,0,0.14)';
      if (parity) {
        bilikCtx.fillRect(x + 2, y + 3, step - 4, 3);
      } else {
        bilikCtx.fillRect(x + 3, y + 2, 3, step - 4);
      }
    }
  }
  const bilikAlbedo = finalize(new THREE.CanvasTexture(bilikC), true, 2, 1.5);

  // 4. Terracotta clay roof tiles (genteng)
  const [roofC, roofCtx] = makeCanvas(256, 256);
  const rand4 = seededRand(404);
  roofCtx.fillStyle = '#3f2219';
  roofCtx.fillRect(0, 0, 256, 256);
  const tw = 32;
  const th = 28;
  for (let row = 0; row < 10; row++) {
    const off = (row % 2) * (tw * 0.5);
    for (let col = -1; col < 10; col++) {
      const x = col * tw + off;
      const y = row * th;
      const r = 92 + Math.floor(rand4() * 34);
      const g = 45 + Math.floor(rand4() * 18);
      const b = 30 + Math.floor(rand4() * 14);
      const grad = roofCtx.createLinearGradient(x, y, x, y + th);
      grad.addColorStop(0, `rgb(${r + 12}, ${g + 8}, ${b + 5})`);
      grad.addColorStop(1, `rgb(${r - 22}, ${g - 14}, ${b - 10})`);
      roofCtx.fillStyle = grad;
      roofCtx.fillRect(x + 1, y + 1, tw - 2, th - 2);
      roofCtx.strokeStyle = 'rgba(20, 10, 8, 0.55)';
      roofCtx.lineWidth = 1.5;
      roofCtx.strokeRect(x + 0.5, y + 0.5, tw - 1, th - 1);
    }
  }
  const roofAlbedo = finalize(new THREE.CanvasTexture(roofC), true, 3, 2);

  // 5. Dark weathered timber wood
  const [woodC, woodCtx] = makeCanvas(256, 256);
  woodCtx.fillStyle = '#3b291a';
  woodCtx.fillRect(0, 0, 256, 256);
  const rand5 = seededRand(505);
  for (let i = 0; i < 120; i++) {
    const x = rand5() * 256;
    const w = 1 + rand5() * 4;
    woodCtx.fillStyle = rand5() > 0.5 ? 'rgba(85, 58, 34, 0.35)' : 'rgba(25, 16, 9, 0.45)';
    woodCtx.fillRect(x, 0, w, 256);
  }
  const woodAlbedo = finalize(new THREE.CanvasTexture(woodC), true, 1, 1);

  // 6. Segmented bamboo stalk texture
  const [bamC, bamCtx] = makeCanvas(128, 256);
  const bGrad = bamCtx.createLinearGradient(0, 0, 128, 0);
  bGrad.addColorStop(0, '#364d2c');
  bGrad.addColorStop(0.5, '#617d45');
  bGrad.addColorStop(1, '#314728');
  bamCtx.fillStyle = bGrad;
  bamCtx.fillRect(0, 0, 128, 256);
  for (let y = 32; y < 256; y += 64) {
    bamCtx.fillStyle = '#25351e';
    bamCtx.fillRect(0, y - 3, 128, 6);
    bamCtx.fillStyle = '#7e965d';
    bamCtx.fillRect(0, y + 3, 128, 2);
  }
  const bambooAlbedo = finalize(new THREE.CanvasTexture(bamC), true, 1, 2);

  // 7. Weathered kain kafan (pocong burial shroud)
  const [shroudC, shroudCtx] = makeCanvas(256, 512);
  const rand7 = seededRand(707);
  shroudCtx.fillStyle = '#cfc7b5';
  shroudCtx.fillRect(0, 0, 256, 512);
  // Subtle vertical cloth folds
  for (let x = 0; x < 256; x += 12) {
    const shade = 175 + Math.floor(Math.sin(x * 0.14) * 28);
    shroudCtx.fillStyle = `rgba(${shade}, ${shade - 8}, ${shade - 22}, 0.45)`;
    shroudCtx.fillRect(x, 0, 8, 512);
  }
  // Grave soil stains toward bottom and seams
  for (let i = 0; i < 240; i++) {
    const x = rand7() * 256;
    const y = Math.pow(rand7(), 0.55) * 512;
    const r = 8 + rand7() * 28;
    const alpha = 0.06 + (y / 512) * 0.16;
    shroudCtx.fillStyle = `rgba(68, 58, 42, ${alpha})`;
    shroudCtx.beginPath();
    shroudCtx.arc(x, y, r, 0, Math.PI * 2);
    shroudCtx.fill();
  }
  const shroudAlbedo = finalize(new THREE.CanvasTexture(shroudC), true, 1, 1);

  // 8. Dark Sundanese pangsi cloth weave
  const [pangsiC, pangsiCtx] = makeCanvas(128, 128);
  pangsiCtx.fillStyle = '#1b2029';
  pangsiCtx.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 4) {
    pangsiCtx.fillStyle = y % 8 === 0 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.16)';
    pangsiCtx.fillRect(0, y, 128, 2);
  }
  const pangsiAlbedo = finalize(new THREE.CanvasTexture(pangsiC), true, 2, 2);

  // 9. Soft radial contact shadow
  const [shC, shCtx] = makeCanvas(128, 128);
  const shGrad = shCtx.createRadialGradient(64, 64, 8, 64, 64, 60);
  shGrad.addColorStop(0, 'rgba(0, 0, 0, 0.72)');
  shGrad.addColorStop(0.55, 'rgba(0, 0, 0, 0.34)');
  shGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  shCtx.fillStyle = shGrad;
  shCtx.fillRect(0, 0, 128, 128);
  const contactShadow = new THREE.CanvasTexture(shC);
  contactShadow.colorSpace = THREE.SRGBColorSpace;
  all.push(contactShadow);

  // 10. Warm lantern glow / firefly sprite
  const [glC, glCtx] = makeCanvas(128, 128);
  const glGrad = glCtx.createRadialGradient(64, 64, 4, 64, 64, 62);
  glGrad.addColorStop(0, 'rgba(255, 244, 200, 1)');
  glGrad.addColorStop(0.3, 'rgba(255, 178, 72, 0.65)');
  glGrad.addColorStop(0.7, 'rgba(255, 120, 20, 0.16)');
  glGrad.addColorStop(1, 'rgba(255, 90, 0, 0)');
  glCtx.fillStyle = glGrad;
  glCtx.fillRect(0, 0, 128, 128);
  const glowSprite = new THREE.CanvasTexture(glC);
  glowSprite.colorSpace = THREE.SRGBColorSpace;
  all.push(glowSprite);

  return {
    roadAlbedo,
    roadBump,
    grassAlbedo,
    bilikAlbedo,
    roofAlbedo,
    woodAlbedo,
    bambooAlbedo,
    shroudAlbedo,
    pangsiAlbedo,
    contactShadow,
    glowSprite,
    dispose: () => {
      all.forEach((t) => t.dispose());
    },
  };
}
