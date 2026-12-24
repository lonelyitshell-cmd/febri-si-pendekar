import * as THREE from 'three';
import type { ProceduralTextureSet } from './textures';

export interface ColliderBox {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface FebriRig {
  group: THREE.Group;
  bodyPivot: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  headGroup: THREE.Group;
  tailRibbon: THREE.Mesh;
  slashArc: THREE.Mesh;
  slashMat: THREE.MeshBasicMaterial;
  hipLanternLight: THREE.PointLight;
  allMaterials: THREE.MeshStandardMaterial[];
}

export interface VillagerRig {
  group: THREE.Group;
  upperBody: THREE.Group;
  lanternArm: THREE.Group;
  lanternLight: THREE.PointLight;
  lanternSprite: THREE.Sprite;
  markerMesh: THREE.Mesh;
}

export interface PocongRig {
  group: THREE.Group;
  bodyPivot: THREE.Group;
  shroudMat: THREE.MeshStandardMaterial;
  eyeLeftMat: THREE.MeshBasicMaterial;
  eyeRightMat: THREE.MeshBasicMaterial;
  auraRing: THREE.Mesh;
  auraMat: THREE.MeshBasicMaterial;
  shadowMesh: THREE.Mesh;
  eyelight: THREE.PointLight;
}

export interface LanternRef {
  light: THREE.PointLight;
  flame: THREE.Mesh;
  sprite: THREE.Sprite;
  baseIntensity: number;
  phase: number;
}

export interface WorldRefs {
  group: THREE.Group;
  colliders: ColliderBox[];
  lanterns: LanternRef[];
  windowMaterials: { mat: THREE.MeshStandardMaterial; isLitInitially: boolean }[];
  bambooLeaves: THREE.InstancedMesh;
  fireflies: THREE.Points;
  fireflyBasePos: Float32Array;
  moonMesh: THREE.Mesh;
}

export interface PickupProp {
  group: THREE.Group;
  glowLight: THREE.PointLight;
  beaconRing: THREE.Mesh;
  floatGroup: THREE.Group;
}

export function createClueLanternModel(tex: ProceduralTextureSet): PickupProp {
  const group = new THREE.Group();
  const floatGroup = new THREE.Group();
  group.add(floatGroup);

  // Broken fallen oil lantern lying on the dirt lane
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x26282c, roughness: 0.58, metalness: 0.72 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0xffd288,
    emissive: 0xaa6c20,
    emissiveIntensity: 0.7,
    roughness: 0.35,
  });

  const frame = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.17, 0.32, 6), glassMat);
  frame.rotation.z = Math.PI * 0.42;
  frame.position.set(0, 0.14, 0);
  frame.castShadow = true;
  group.add(frame);

  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.20, 0.14, 6), ironMat);
  cap.rotation.z = Math.PI * 0.42;
  cap.position.set(-0.20, 0.18, 0);
  group.add(cap);

  // Subtle brass diamond clue marker hovering gently above
  const marker = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.13, 0),
    new THREE.MeshStandardMaterial({
      color: 0x9be5ff,
      emissive: 0x3ea8d4,
      emissiveIntensity: 1.0,
      roughness: 0.25,
    }),
  );
  marker.position.y = 0.92;
  floatGroup.add(marker);

  const beaconRing = new THREE.Mesh(
    new THREE.RingGeometry(0.32, 0.44, 24),
    new THREE.MeshBasicMaterial({
      color: 0x8cd8f5,
      transparent: true,
      opacity: 0.45,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  beaconRing.rotation.x = -Math.PI / 2;
  beaconRing.position.y = 0.05;
  group.add(beaconRing);

  const glowLight = new THREE.PointLight(0x88d4f5, 2.2, 5.5, 1.8);
  glowLight.position.set(0, 0.65, 0);
  group.add(glowLight);

  group.add(makeContactShadow(tex.contactShadow, 0.95, 0.48));
  return { group, glowLight, beaconRing, floatGroup };
}

export function createSobekanSuratModel(tex: ProceduralTextureSet): PickupProp {
  const group = new THREE.Group();
  const floatGroup = new THREE.Group();
  floatGroup.position.y = 0.58;
  group.add(floatGroup);

  // Procedural parchment texture with faint torn calligraphy lines
  const pc = document.createElement('canvas');
  pc.width = 128;
  pc.height = 128;
  const pctx = pc.getContext('2d')!;
  pctx.fillStyle = '#e5d3a6';
  pctx.fillRect(0, 0, 128, 128);
  pctx.strokeStyle = '#5c462b';
  pctx.lineWidth = 4;
  for (let y = 26; y <= 98; y += 18) {
    pctx.beginPath();
    pctx.moveTo(18, y);
    pctx.lineTo(y === 98 ? 74 : 108, y + (Math.random() - 0.5) * 4);
    pctx.stroke();
  }
  const pTex = new THREE.CanvasTexture(pc);
  pTex.colorSpace = THREE.SRGBColorSpace;

  const paper = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 0.54, 0.025),
    new THREE.MeshStandardMaterial({
      map: pTex,
      emissive: 0x6b4f1b,
      emissiveIntensity: 0.45,
      roughness: 0.68,
    }),
  );
  paper.rotation.set(0.22, 0, 0.14);
  floatGroup.add(paper);

  // Wax seal accent dot
  const seal = new THREE.Mesh(
    new THREE.CylinderGeometry(0.055, 0.055, 0.036, 10),
    new THREE.MeshStandardMaterial({ color: 0x992a22, roughness: 0.5 }),
  );
  seal.rotation.x = Math.PI / 2 + 0.22;
  seal.position.set(0.08, -0.14, 0.025);
  floatGroup.add(seal);

  // Warm golden glint sprite
  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: tex.glowSprite,
      color: 0xffde88,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  sprite.scale.set(1.25, 1.25, 1);
  floatGroup.add(sprite);

  const beaconRing = new THREE.Mesh(
    new THREE.RingGeometry(0.36, 0.52, 24),
    new THREE.MeshBasicMaterial({
      color: 0xffd272,
      transparent: true,
      opacity: 0.58,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  beaconRing.rotation.x = -Math.PI / 2;
  beaconRing.position.y = 0.05;
  group.add(beaconRing);

  const glowLight = new THREE.PointLight(0xffcb66, 3.8, 7.0, 1.7);
  glowLight.position.set(0, 0.8, 0);
  group.add(glowLight);

  group.add(makeContactShadow(tex.contactShadow, 0.9, 0.4));
  return { group, glowLight, beaconRing, floatGroup };
}

function makeContactShadow(tex: THREE.CanvasTexture, size: number, opacity = 0.55): THREE.Mesh {
  const geo = new THREE.PlaneGeometry(size, size);
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    opacity,
    depthWrite: false,
  });
  const m = new THREE.Mesh(geo, mat);
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.03;
  return m;
}

// =============================================================================
// FEBRI — HERO PENDEKAR (Sundanese Pangsi, Red Iket, Curved Golok)
// =============================================================================
export function createFebriModel(tex: ProceduralTextureSet): FebriRig {
  const group = new THREE.Group();
  const bodyPivot = new THREE.Group();
  group.add(bodyPivot);

  const shadow = makeContactShadow(tex.contactShadow, 1.45, 0.58);
  group.add(shadow);

  const pangsiMat = new THREE.MeshStandardMaterial({
    map: tex.pangsiAlbedo,
    color: 0x262c38,
    roughness: 0.88,
    metalness: 0.05,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0x8f2920,
    roughness: 0.72,
    metalness: 0.08,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xc99c4a,
    roughness: 0.28,
    metalness: 0.86,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xc6936c,
    roughness: 0.65,
    metalness: 0.02,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: 0x161412,
    roughness: 0.82,
    metalness: 0.05,
  });
  const bladeMat = new THREE.MeshStandardMaterial({
    color: 0xdde5ee,
    roughness: 0.16,
    metalness: 0.94,
    emissive: 0x203040,
    emissiveIntensity: 0.25,
  });
  const hiltMat = new THREE.MeshStandardMaterial({
    color: 0x3b2615,
    roughness: 0.7,
    metalness: 0.12,
  });

  const allMaterials = [pangsiMat, trimMat, goldMat, skinMat, hairMat, bladeMat, hiltMat];

  // Legs (articulated at hip y = 0.86)
  const makeLeg = (xOff: number): THREE.Group => {
    const leg = new THREE.Group();
    leg.position.set(xOff, 0.86, 0);

    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.095, 0.46, 10), pangsiMat);
    thigh.position.y = -0.23;
    thigh.castShadow = true;
    leg.add(thigh);

    const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.068, 0.34, 10), pangsiMat);
    shin.position.y = -0.60;
    shin.castShadow = true;
    leg.add(shin);

    const ankleWrap = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.072, 0.10, 10), trimMat);
    ankleWrap.position.y = -0.74;
    leg.add(ankleWrap);

    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 0.25), hairMat);
    foot.position.set(0, -0.82, 0.04);
    foot.castShadow = true;
    leg.add(foot);

    return leg;
  };

  const leftLeg = makeLeg(-0.14);
  const rightLeg = makeLeg(0.14);
  bodyPivot.add(leftLeg, rightLeg);

  // Torso (traditional fitted pangsi tunic)
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.20, 0.62, 12), pangsiMat);
  torso.position.y = 1.15;
  torso.scale.set(1.06, 1, 0.78);
  torso.castShadow = true;
  bodyPivot.add(torso);

  // Crimson chest lapel accent
  const lapel = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.42, 0.36), trimMat);
  lapel.position.set(0, 1.24, 0.02);
  lapel.scale.set(1, 1, 0.92);
  bodyPivot.add(lapel);

  // Samping / batik waist sash + brass buckle
  const sash = new THREE.Mesh(new THREE.CylinderGeometry(0.225, 0.245, 0.22, 12), trimMat);
  sash.position.y = 0.89;
  sash.scale.set(1.08, 1, 0.82);
  bodyPivot.add(sash);

  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.232, 0.232, 0.055, 12), goldMat);
  belt.position.y = 0.92;
  belt.scale.set(1.08, 1, 0.84);
  bodyPivot.add(belt);

  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.08, 0.04), goldMat);
  buckle.position.set(0, 0.92, 0.195);
  bodyPivot.add(buckle);

  // Trailing sash cloth at hip
  const hipCloth = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.34, 0.03), trimMat);
  hipCloth.position.set(-0.22, 0.72, 0.08);
  hipCloth.rotation.z = 0.18;
  bodyPivot.add(hipCloth);

  // Small brass belt charm lantern (helps read Febri clearly against night scene!)
  const charmLantern = new THREE.Mesh(
    new THREE.CylinderGeometry(0.045, 0.045, 0.11, 8),
    new THREE.MeshStandardMaterial({
      color: 0xffd27a,
      emissive: 0xff9a2e,
      emissiveIntensity: 1.5,
      roughness: 0.3,
    }),
  );
  charmLantern.position.set(0.24, 0.82, -0.06);
  bodyPivot.add(charmLantern);

  const hipLanternLight = new THREE.PointLight(0xffb45c, 2.2, 6.8, 1.7);
  hipLanternLight.position.set(0.32, 1.05, -0.15);
  bodyPivot.add(hipLanternLight);

  // Neck & Head
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.50, 0);
  bodyPivot.add(headGroup);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.095, 0.12, 10), skinMat);
  neck.position.y = 0.02;
  headGroup.add(neck);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.17, 16, 14), skinMat);
  head.position.y = 0.18;
  head.scale.set(0.95, 1.05, 0.98);
  head.castShadow = true;
  headGroup.add(head);

  // Hair + traditional Sundanese bun/crown
  const hair = new THREE.Mesh(
    new THREE.SphereGeometry(0.176, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.56),
    hairMat,
  );
  hair.position.set(0, 0.19, -0.01);
  headGroup.add(hair);

  // Red Sundanese iket headband (totopong)
  const iket = new THREE.Mesh(new THREE.TorusGeometry(0.165, 0.036, 8, 18), trimMat);
  iket.rotation.x = Math.PI / 2 - 0.12;
  iket.position.set(0, 0.23, 0);
  headGroup.add(iket);

  const iketPeak = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.12, 4), trimMat);
  iketPeak.position.set(0, 0.295, 0.12);
  iketPeak.rotation.x = -0.35;
  iketPeak.rotation.y = Math.PI / 4;
  headGroup.add(iketPeak);

  const tailRibbon = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.26, 0.018), trimMat);
  tailRibbon.position.set(0, 0.12, -0.20);
  tailRibbon.rotation.x = 0.42;
  headGroup.add(tailRibbon);

  // Eyes (facing +Z in local rig space)
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x161210 });
  const lEye = new THREE.Mesh(new THREE.SphereGeometry(0.019, 8, 8), eyeMat);
  lEye.position.set(-0.055, 0.185, 0.155);
  const rEye = lEye.clone();
  rEye.position.x = 0.055;
  headGroup.add(lEye, rEye);

  // Arms
  const makeArm = (xOff: number): THREE.Group => {
    const arm = new THREE.Group();
    arm.position.set(xOff, 1.38, 0);

    const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.095, 10, 10), pangsiMat);
    shoulder.castShadow = true;
    arm.add(shoulder);

    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.068, 0.34, 10), pangsiMat);
    upper.position.y = -0.17;
    upper.castShadow = true;
    arm.add(upper);

    const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.052, 0.28, 10), skinMat);
    forearm.position.set(0, -0.43, 0.06);
    forearm.rotation.x = -0.35;
    arm.add(forearm);

    const wrist = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.07, 8), trimMat);
    wrist.position.set(0, -0.50, 0.10);
    wrist.rotation.x = -0.35;
    arm.add(wrist);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.056, 8, 8), skinMat);
    hand.position.set(0, -0.56, 0.12);
    arm.add(hand);

    return arm;
  };

  const leftArm = makeArm(-0.29);
  const rightArm = makeArm(0.29);
  bodyPivot.add(leftArm, rightArm);

  // Curved Sundanese Golok blade attached to right hand
  const weaponGroup = new THREE.Group();
  weaponGroup.position.set(0, -0.56, 0.14);
  weaponGroup.rotation.x = Math.PI * 0.42;
  rightArm.add(weaponGroup);

  const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.032, 0.19, 8), hiltMat);
  hilt.position.y = -0.02;
  weaponGroup.add(hilt);

  const guard = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.03, 0.045), goldMat);
  guard.position.y = 0.08;
  weaponGroup.add(guard);

  const bladeShape = new THREE.Shape();
  bladeShape.moveTo(-0.024, 0);
  bladeShape.lineTo(0.024, 0);
  bladeShape.quadraticCurveTo(0.055, 0.34, 0.038, 0.62);
  bladeShape.quadraticCurveTo(0.015, 0.72, -0.012, 0.78);
  bladeShape.quadraticCurveTo(-0.025, 0.45, -0.024, 0);

  const bladeGeo = new THREE.ExtrudeGeometry(bladeShape, {
    depth: 0.014,
    bevelEnabled: true,
    bevelThickness: 0.005,
    bevelSize: 0.005,
    bevelSegments: 2,
  });
  bladeGeo.center();
  const blade = new THREE.Mesh(bladeGeo, bladeMat);
  blade.rotation.y = Math.PI / 2;
  blade.position.set(0, 0.46, 0.01);
  blade.castShadow = true;
  weaponGroup.add(blade);

  // 3D slash arc crescent mesh shown briefly during attacks
  const slashGeo = new THREE.RingGeometry(0.75, 1.85, 22, 1, -Math.PI * 0.58, Math.PI * 1.16);
  const slashMat = new THREE.MeshBasicMaterial({
    color: 0xffd782,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const slashArc = new THREE.Mesh(slashGeo, slashMat);
  slashArc.rotation.x = -Math.PI / 2;
  slashArc.position.set(0, 1.05, 0.35);
  group.add(slashArc);

  return {
    group,
    bodyPivot,
    leftLeg,
    rightLeg,
    leftArm,
    rightArm,
    headGroup,
    tailRibbon,
    slashArc,
    slashMat,
    hipLanternLight,
    allMaterials,
  };
}

// =============================================================================
// KANG UJANG — ELDERLY SUNDANESE VILLAGER (Holding Oil Lantern)
// =============================================================================
export function createKangUjangModel(tex: ProceduralTextureSet): VillagerRig {
  const group = new THREE.Group();
  const upperBody = new THREE.Group();
  group.add(upperBody);

  group.add(makeContactShadow(tex.contactShadow, 1.4, 0.52));

  const shirtMat = new THREE.MeshStandardMaterial({
    color: 0x5c4733,
    roughness: 0.9,
    metalness: 0.02,
  });
  const sarungMat = new THREE.MeshStandardMaterial({
    color: 0x2f5446,
    roughness: 0.85,
    metalness: 0.04,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xb7845e,
    roughness: 0.72,
  });
  const peciMat = new THREE.MeshStandardMaterial({
    color: 0x1e1a18,
    roughness: 0.88,
  });
  const woodMat = new THREE.MeshStandardMaterial({
    map: tex.woodAlbedo,
    color: 0x6b4c30,
    roughness: 0.82,
  });

  // Lower body (sarung)
  const sarung = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.25, 0.84, 12), sarungMat);
  sarung.position.y = 0.44;
  sarung.castShadow = true;
  group.add(sarung);

  // Feet
  const footL = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.06, 0.20), peciMat);
  footL.position.set(-0.10, 0.03, 0.04);
  const footR = footL.clone();
  footR.position.x = 0.10;
  group.add(footL, footR);

  // Upper body slightly hunched
  upperBody.position.y = 0.84;
  upperBody.rotation.x = 0.08;

  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.21, 0.56, 12), shirtMat);
  torso.position.y = 0.28;
  torso.scale.set(1.05, 1, 0.82);
  torso.castShadow = true;
  upperBody.add(torso);

  // Folded sash over shoulder
  const shawl = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.54, 0.36), sarungMat);
  shawl.position.set(-0.13, 0.30, 0);
  shawl.rotation.z = -0.18;
  upperBody.add(shawl);

  // Head
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 12), skinMat);
  head.position.set(0, 0.72, 0.03);
  head.castShadow = true;
  upperBody.add(head);

  // Mustache / gray beard touch
  const beard = new THREE.Mesh(
    new THREE.BoxGeometry(0.11, 0.05, 0.06),
    new THREE.MeshStandardMaterial({ color: 0xc8c3ba, roughness: 0.9 }),
  );
  beard.position.set(0, 0.64, 0.16);
  upperBody.add(beard);

  // Black velvet Peci cap
  const peci = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.155, 0.12, 12), peciMat);
  peci.position.set(0, 0.84, 0.02);
  peci.scale.set(0.95, 1, 1.08);
  upperBody.add(peci);

  // Left arm holding walking cane
  const caneArm = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.055, 0.44, 8), shirtMat);
  caneArm.position.set(-0.27, 0.34, 0.08);
  caneArm.rotation.x = -0.35;
  caneArm.rotation.z = 0.15;
  upperBody.add(caneArm);

  const cane = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.018, 1.06, 8), woodMat);
  cane.position.set(-0.34, 0.52, 0.24);
  group.add(cane);

  // Right arm holding oil lantern (lentera/obor)
  const lanternArm = new THREE.Group();
  lanternArm.position.set(0.27, 0.48, 0.05);
  upperBody.add(lanternArm);

  const rSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.055, 0.44, 8), shirtMat);
  rSleeve.position.set(0, -0.10, 0.16);
  rSleeve.rotation.x = -1.05;
  lanternArm.add(rSleeve);

  const lanternBody = new THREE.Mesh(
    new THREE.CylinderGeometry(0.075, 0.09, 0.22, 6),
    new THREE.MeshStandardMaterial({
      color: 0xffd388,
      emissive: 0xff9b28,
      emissiveIntensity: 2.2,
      roughness: 0.25,
    }),
  );
  lanternBody.position.set(0, -0.20, 0.40);
  lanternArm.add(lanternBody);

  const lanternCap = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.09, 6), peciMat);
  lanternCap.position.set(0, -0.06, 0.40);
  lanternArm.add(lanternCap);

  const lanternLight = new THREE.PointLight(0xffb454, 8.5, 13, 1.6);
  lanternLight.position.set(0, -0.12, 0.42);
  lanternArm.add(lanternLight);

  const lanternSprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: tex.glowSprite,
      color: 0xffbe66,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  lanternSprite.position.set(0, -0.16, 0.40);
  lanternSprite.scale.set(0.95, 0.95, 1);
  lanternArm.add(lanternSprite);

  // Subtle floating 3D brass diamond marker above Kang Ujang (guides player cleanly)
  const markerMesh = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.16, 0),
    new THREE.MeshStandardMaterial({
      color: 0xf4c164,
      emissive: 0xd98f26,
      emissiveIntensity: 0.95,
      roughness: 0.3,
      metalness: 0.7,
    }),
  );
  markerMesh.position.set(0, 2.25, 0);
  group.add(markerMesh);

  return {
    group,
    upperBody,
    lanternArm,
    lanternLight,
    lanternSprite,
    markerMesh,
  };
}

// =============================================================================
// POCONG — AUTHENTIC SCULPTED SHROUD GHOST (LatheGeometry + Ties + Aura)
// =============================================================================
export function createPocongModel(tex: ProceduralTextureSet): PocongRig {
  const group = new THREE.Group();
  const bodyPivot = new THREE.Group();
  group.add(bodyPivot);

  const shadowMesh = makeContactShadow(tex.contactShadow, 1.55, 0.64);
  group.add(shadowMesh);

  // Lathe profile for authentic wrapped burial shroud (feet -> legs -> hips -> torso -> shoulders -> neck -> head -> top-knot!)
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.06, 0.00),
    new THREE.Vector2(0.16, 0.08),
    new THREE.Vector2(0.13, 0.22), // ankle tie pinch
    new THREE.Vector2(0.21, 0.48),
    new THREE.Vector2(0.18, 0.68), // knee tie pinch
    new THREE.Vector2(0.27, 0.96),
    new THREE.Vector2(0.25, 1.18), // waist tie
    new THREE.Vector2(0.32, 1.44), // wrapped shoulders
    new THREE.Vector2(0.29, 1.58),
    new THREE.Vector2(0.14, 1.66), // neck tie pinch
    new THREE.Vector2(0.22, 1.84), // head
    new THREE.Vector2(0.21, 1.98),
    new THREE.Vector2(0.06, 2.12), // top tie pinch
    new THREE.Vector2(0.14, 2.28), // bunny-ear tuft (pocong crown)
    new THREE.Vector2(0.03, 2.40),
  ];

  const shroudGeo = new THREE.LatheGeometry(pts, 18);
  const shroudMat = new THREE.MeshStandardMaterial({
    map: tex.shroudAlbedo,
    color: 0xd8d2c2,
    roughness: 0.92,
    metalness: 0.02,
    emissive: 0x0c1816,
    emissiveIntensity: 0.25,
  });
  const shroudMesh = new THREE.Mesh(shroudGeo, shroudMat);
  shroudMesh.castShadow = true;
  bodyPivot.add(shroudMesh);

  // Rope bindings (tali pocong)
  const ropeMat = new THREE.MeshStandardMaterial({ color: 0x6b5842, roughness: 0.95 });
  const tieHeights: [number, number][] = [
    [0.22, 0.14],
    [0.68, 0.19],
    [1.18, 0.26],
    [1.66, 0.15],
    [2.12, 0.07],
  ];
  for (const [y, r] of tieHeights) {
    const rope = new THREE.Mesh(new THREE.TorusGeometry(r, 0.024, 6, 14), ropeMat);
    rope.rotation.x = Math.PI / 2;
    rope.position.y = y;
    bodyPivot.add(rope);
  }

  // Hollow dark face opening facing +Z
  const faceVoid = new THREE.Mesh(
    new THREE.SphereGeometry(0.155, 12, 10),
    new THREE.MeshBasicMaterial({ color: 0x070a09 }),
  );
  faceVoid.position.set(0, 1.88, 0.10);
  faceVoid.scale.set(0.86, 1.02, 0.72);
  bodyPivot.add(faceVoid);

  // Eerie glowing eyes inside the shroud
  const eyeLeftMat = new THREE.MeshBasicMaterial({ color: 0x9cf0c8 });
  const eyeRightMat = new THREE.MeshBasicMaterial({ color: 0x9cf0c8 });
  const lEye = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 8), eyeLeftMat);
  lEye.position.set(-0.052, 1.91, 0.205);
  const rEye = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 8), eyeRightMat);
  rEye.position.set(0.052, 1.91, 0.205);
  bodyPivot.add(lEye, rEye);

  // Subtle eerie spectral light casting pale jade glow on nearby bamboo & road
  const eyelight = new THREE.PointLight(0x70d9b8, 3.2, 8.5, 1.6);
  eyelight.position.set(0, 1.85, 0.45);
  bodyPivot.add(eyelight);

  // Ghostly ground mist ring (also acts as telegraph indicator ring!)
  const auraMat = new THREE.MeshBasicMaterial({
    color: 0x6dd9b3,
    transparent: true,
    opacity: 0.28,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const auraRing = new THREE.Mesh(new THREE.RingGeometry(0.45, 0.85, 24), auraMat);
  auraRing.rotation.x = -Math.PI / 2;
  auraRing.position.y = 0.05;
  group.add(auraRing);

  return {
    group,
    bodyPivot,
    shroudMat,
    eyeLeftMat,
    eyeRightMat,
    auraRing,
    auraMat,
    shadowMesh,
    eyelight,
  };
}

// =============================================================================
// DESA WANAYASA — NIGHT VILLAGE ROAD, RUMAH PANGGUNG, POS RONDA & BAMBOO GROVE
// =============================================================================
function buildRumahPanggung(
  tex: ProceduralTextureSet,
  litWindow: boolean,
  windowRefs: { mat: THREE.MeshStandardMaterial; isLitInitially: boolean }[],
): THREE.Group {
  const house = new THREE.Group();

  const woodMat = new THREE.MeshStandardMaterial({
    map: tex.woodAlbedo,
    color: 0x4b3523,
    roughness: 0.88,
  });
  const bilikMat = new THREE.MeshStandardMaterial({
    map: tex.bilikAlbedo,
    color: 0xa0815b,
    roughness: 0.92,
  });
  const roofMat = new THREE.MeshStandardMaterial({
    map: tex.roofAlbedo,
    color: 0x9c553b,
    roughness: 0.86,
  });

  // Stone foundation pedestals + timber stilts (rumah panggung)
  const stiltPositions: [number, number][] = [
    [-2.4, -2.0], [0, -2.0], [2.4, -2.0],
    [-2.4, 2.0], [0, 2.0], [2.4, 2.0],
  ];
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x3b3d42, roughness: 0.94 });
  for (const [sx, sz] of stiltPositions) {
    const stone = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 0.22, 6), stoneMat);
    stone.position.set(sx, 0.11, sz);
    house.add(stone);

    const post = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.95, 0.20), woodMat);
    post.position.set(sx, 0.65, sz);
    post.castShadow = true;
    house.add(post);
  }

  // Raised wooden deck / floor
  const floor = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.22, 4.9), woodMat);
  floor.position.set(0, 1.12, 0);
  floor.receiveShadow = true;
  floor.castShadow = true;
  house.add(floor);

  // Main woven bamboo body (bilik)
  const walls = new THREE.Mesh(new THREE.BoxGeometry(4.8, 2.45, 3.8), bilikMat);
  walls.position.set(0, 2.42, -0.35);
  walls.castShadow = true;
  walls.receiveShadow = true;
  house.add(walls);

  // Front porch railing (golodog) & stairs
  const porchPosts = [-2.55, -0.85, 0.85, 2.55];
  for (const px of porchPosts) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.25, 0.12), woodMat);
    p.position.set(px, 2.35, 2.25);
    house.add(p);
  }
  const rail = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.10, 0.10), woodMat);
  rail.position.set(0, 1.92, 2.25);
  house.add(rail);

  const stair = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.22, 0.55), woodMat);
  stair.position.set(0, 0.66, 2.65);
  const stair2 = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.22, 0.55), woodMat);
  stair2.position.set(0, 0.25, 3.05);
  house.add(stair, stair2);

  // Door facing +Z (roadside)
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.85, 0.08), woodMat);
  door.position.set(0, 2.15, 1.56);
  house.add(door);

  // Windows (some warm oil-lamp lit, some dark as in prologue)
  const winMat = new THREE.MeshStandardMaterial({
    color: litWindow ? 0xffcf7a : 0x1a1e26,
    emissive: litWindow ? 0xff922b : 0x05070c,
    emissiveIntensity: litWindow ? 1.55 : 0.1,
    roughness: 0.45,
  });
  windowRefs.push({ mat: winMat, isLitInitially: litWindow });

  const winFrameL = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.85, 0.12), woodMat);
  winFrameL.position.set(-1.55, 2.48, 1.56);
  const winGlassL = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 0.65), winMat);
  winGlassL.position.set(-1.55, 2.48, 1.63);
  house.add(winFrameL, winGlassL);

  const winFrameR = winFrameL.clone();
  winFrameR.position.x = 1.55;
  const winGlassR = winGlassL.clone();
  winGlassR.position.x = 1.55;
  house.add(winFrameR, winGlassR);

  // Steep pitched terracotta roof (genteng)
  const roofShape = new THREE.Shape();
  roofShape.moveTo(-3.4, 0);
  roofShape.lineTo(3.4, 0);
  roofShape.lineTo(0, 2.25);
  roofShape.closePath();

  const roofGeo = new THREE.ExtrudeGeometry(roofShape, {
    depth: 5.9,
    bevelEnabled: false,
  });
  roofGeo.translate(0, 0, -2.95);
  const roof = new THREE.Mesh(roofGeo, roofMat);
  roof.rotation.y = Math.PI / 2;
  roof.position.set(0, 3.55, 0.05);
  roof.castShadow = true;
  roof.receiveShadow = true;
  house.add(roof);

  // Bamboo ridge pole
  const ridge = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.11, 6.2, 8),
    new THREE.MeshStandardMaterial({ color: 0x2c2017, roughness: 0.85 }),
  );
  ridge.rotation.z = Math.PI / 2;
  ridge.position.set(0, 5.82, 0.05);
  house.add(ridge);

  return house;
}

function buildLanternPost(
  tex: ProceduralTextureSet,
  x: number,
  z: number,
  sideSign: number,
  phase: number,
  intensity = 10,
): { group: THREE.Group; ref: LanternRef } {
  const group = new THREE.Group();
  group.position.set(x, 0, z);

  const bamMat = new THREE.MeshStandardMaterial({
    map: tex.bambooAlbedo,
    roughness: 0.72,
  });
  const ironMat = new THREE.MeshStandardMaterial({
    color: 0x26282c,
    roughness: 0.55,
    metalness: 0.7,
  });

  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.09, 3.2, 8), bamMat);
  post.position.y = 1.6;
  post.castShadow = true;
  group.add(post);

  const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.045, 0.95, 6), bamMat);
  arm.rotation.z = Math.PI / 2;
  arm.position.set(sideSign * 0.42, 3.05, 0);
  group.add(arm);

  const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.35, 6), ironMat);
  cord.position.set(sideSign * 0.76, 2.86, 0);
  group.add(cord);

  const hood = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.14, 6), ironMat);
  hood.position.set(sideSign * 0.76, 2.70, 0);
  group.add(hood);

  const flameMat = new THREE.MeshBasicMaterial({ color: 0xffd580 });
  const flame = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.105, 0.24, 6), flameMat);
  flame.position.set(sideSign * 0.76, 2.54, 0);
  group.add(flame);

  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: tex.glowSprite,
      color: 0xffb34e,
      transparent: true,
      opacity: 0.8,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  sprite.position.set(sideSign * 0.76, 2.54, 0);
  sprite.scale.set(1.9, 1.9, 1);
  group.add(sprite);

  const light = new THREE.PointLight(0xffa94d, intensity, 15, 1.65);
  light.position.set(sideSign * 0.76, 2.5, 0);
  group.add(light);

  return {
    group,
    ref: {
      light,
      flame,
      sprite,
      baseIntensity: intensity,
      phase,
    },
  };
}

function buildPosRonda(tex: ProceduralTextureSet): THREE.Group {
  const pos = new THREE.Group();
  const bamMat = new THREE.MeshStandardMaterial({ map: tex.bambooAlbedo, roughness: 0.78 });
  const woodMat = new THREE.MeshStandardMaterial({ map: tex.woodAlbedo, roughness: 0.85 });
  const roofMat = new THREE.MeshStandardMaterial({ map: tex.roofAlbedo, color: 0x8f4e36, roughness: 0.9 });

  // Bamboo raised platform
  const deck = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.16, 2.4), bamMat);
  deck.position.y = 0.55;
  deck.castShadow = true;
  deck.receiveShadow = true;
  pos.add(deck);

  for (const [px, pz] of [[-1.1, -1.0], [1.1, -1.0], [-1.1, 1.0], [1.1, 1.0]]) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.095, 2.75, 8), bamMat);
    col.position.set(px, 1.38, pz);
    col.castShadow = true;
    pos.add(col);
  }

  // Pyramid roof
  const roof = new THREE.Mesh(new THREE.ConeGeometry(2.45, 1.25, 4), roofMat);
  roof.rotation.y = Math.PI / 4;
  roof.position.y = 3.2;
  roof.castShadow = true;
  pos.add(roof);

  // Hanging kentongan (traditional wooden alarm drum)
  const kentongan = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.65, 10), woodMat);
  kentongan.position.set(1.05, 1.85, 0.85);
  pos.add(kentongan);

  return pos;
}

function buildGapuraGate(tex: ProceduralTextureSet): THREE.Group {
  const gate = new THREE.Group();
  const bamMat = new THREE.MeshStandardMaterial({ map: tex.bambooAlbedo, roughness: 0.74 });
  const roofMat = new THREE.MeshStandardMaterial({ map: tex.roofAlbedo, color: 0x8d4b34, roughness: 0.88 });

  for (const sx of [-4.4, 4.4]) {
    const leg1 = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.18, 5.2, 10), bamMat);
    leg1.position.set(sx, 2.6, -0.35);
    leg1.castShadow = true;
    const leg2 = leg1.clone();
    leg2.position.z = 0.35;
    gate.add(leg1, leg2);

    const cross = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.2, 6), bamMat);
    cross.rotation.x = Math.PI / 2;
    cross.position.set(sx, 3.6, 0);
    gate.add(cross);
  }

  const lintel = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 10.6, 8), bamMat);
  lintel.rotation.z = Math.PI / 2;
  lintel.position.set(0, 4.75, 0);
  gate.add(lintel);

  const subLintel = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.10, 9.6, 8), bamMat);
  subLintel.rotation.z = Math.PI / 2;
  subLintel.position.set(0, 4.25, 0);
  gate.add(subLintel);

  const canopy = new THREE.Mesh(new THREE.BoxGeometry(10.8, 0.25, 1.7), roofMat);
  canopy.position.set(0, 5.15, 0);
  canopy.castShadow = true;
  gate.add(canopy);

  // Subtle carved village welcome signboard (CanvasTexture — crisp Indonesian!)
  const signCanvas = document.createElement('canvas');
  signCanvas.width = 512;
  signCanvas.height = 128;
  const ctx = signCanvas.getContext('2d')!;
  ctx.fillStyle = '#2d1e12';
  ctx.fillRect(0, 0, 512, 128);
  ctx.strokeStyle = '#c4984a';
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, 496, 112);
  ctx.fillStyle = '#f2e4c9';
  ctx.font = 'bold 48px "Cormorant Garamond", Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('DESA WANAYASA', 256, 66);
  const signTex = new THREE.CanvasTexture(signCanvas);
  signTex.colorSpace = THREE.SRGBColorSpace;

  const sign = new THREE.Mesh(
    new THREE.BoxGeometry(3.5, 0.85, 0.12),
    new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.7 }),
  );
  sign.position.set(0, 4.42, 0.22);
  gate.add(sign);

  return gate;
}

export function buildWanayasaWorld(scene: THREE.Scene, tex: ProceduralTextureSet): WorldRefs {
  const group = new THREE.Group();
  const colliders: ColliderBox[] = [];
  const lanterns: LanternRef[] = [];
  const windowMaterials: { mat: THREE.MeshStandardMaterial; isLitInitially: boolean }[] = [];

  // Extended forest ground plane (never floating in void)
  const groundMat = new THREE.MeshStandardMaterial({
    map: tex.grassAlbedo,
    roughness: 0.96,
    metalness: 0.0,
  });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(180, 180), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  group.add(ground);

  // Main village road (offset Y by 0.02 to prevent Z-fighting)
  const roadMat = new THREE.MeshStandardMaterial({
    map: tex.roadAlbedo,
    bumpMap: tex.roadBump,
    bumpScale: 0.12,
    roughness: 0.92,
    metalness: 0.02,
  });
  const road = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 76), roadMat);
  road.rotation.x = -Math.PI / 2;
  road.position.set(0, 0.02, -14);
  road.receiveShadow = true;
  group.add(road);

  // Misty clearing circle at the end of the road (battle arena with Pocong)
  const arena = new THREE.Mesh(new THREE.CircleGeometry(9.8, 32), roadMat);
  arena.rotation.x = -Math.PI / 2;
  arena.position.set(0, 0.022, -31);
  arena.receiveShadow = true;
  group.add(arena);

  // Distant mountain / hill silhouettes around horizon
  const hillMat = new THREE.MeshStandardMaterial({
    color: 0x111a26,
    roughness: 1,
    metalness: 0,
  });
  const hillSpecs: [number, number, number, number][] = [
    [-26, -68, 28, 18],
    [22, -74, 34, 24],
    [0, -82, 42, 20],
    [-46, -24, 22, 14],
    [48, -28, 24, 15],
  ];
  for (const [hx, hz, hr, hh] of hillSpecs) {
    const hill = new THREE.Mesh(new THREE.ConeGeometry(hr, hh, 12), hillMat);
    hill.position.set(hx, hh * 0.45, hz);
    hill.scale.set(1.25, 1, 0.85);
    group.add(hill);
  }

  // Night Sky Stars (Points)
  const starCount = 420;
  const starPos = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(0.18 + Math.random() * 0.82);
    const r = 92;
    starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    starPos[i * 3 + 1] = r * Math.cos(phi);
    starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta) - 18;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  const stars = new THREE.Points(
    starGeo,
    new THREE.PointsMaterial({ color: 0xdfe8ff, size: 0.48, sizeAttenuation: true, fog: false }),
  );
  group.add(stars);

  // Full moon behind the bamboo grove framing the village road!
  const moonMesh = new THREE.Mesh(
    new THREE.CircleGeometry(5.2, 32),
    new THREE.MeshBasicMaterial({ color: 0xfff3d4, fog: false }),
  );
  moonMesh.position.set(-10, 24, -76);
  group.add(moonMesh);

  const moonGlow = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: tex.glowSprite,
      color: 0xaec8ff,
      transparent: true,
      opacity: 0.38,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    }),
  );
  moonGlow.position.copy(moonMesh.position);
  moonGlow.scale.set(28, 28, 1);
  group.add(moonGlow);

  // Entrance gapura gate
  const gate = buildGapuraGate(tex);
  gate.position.set(0, 0, 12.5);
  group.add(gate);

  // Pos Ronda (night watch hut) near Kang Ujang on left side of road
  const posRonda = buildPosRonda(tex);
  posRonda.position.set(-5.8, 0, -2.5);
  group.add(posRonda);
  colliders.push({ minX: -7.2, maxX: -4.4, minZ: -3.8, maxZ: -1.2 });

  // Sundanese Rumah Panggung lining both sides of the village road
  const houseConfigs: { x: number; z: number; rotY: number; lit: boolean }[] = [
    { x: -8.6, z: 5.5, rotY: Math.PI / 2, lit: false },
    { x: 8.6, z: 3.5, rotY: -Math.PI / 2, lit: true },
    { x: -8.9, z: -12.2, rotY: Math.PI / 2, lit: false },
    { x: 8.8, z: -10.4, rotY: -Math.PI / 2, lit: false },
    { x: 9.2, z: -20.5, rotY: -Math.PI / 2, lit: true },
  ];
  for (const hc of houseConfigs) {
    const h = buildRumahPanggung(tex, hc.lit, windowMaterials);
    h.position.set(hc.x, 0, hc.z);
    h.rotation.y = hc.rotY;
    group.add(h);
    colliders.push({
      minX: hc.x - 3.0,
      maxX: hc.x + 3.0,
      minZ: hc.z - 3.2,
      maxZ: hc.z + 3.2,
    });
  }

  // Hanging lantern posts along the lane
  const lanternCoords: [number, number, number, number][] = [
    [-3.7, 9.5, 1, 9.5],
    [3.7, 1.5, -1, 7.5],
    [-3.7, -8.5, 1, 8.2],
    [3.7, -18.5, -1, 6.2],
    [-4.8, -26.5, 1, 6.8],
  ];
  lanternCoords.forEach(([lx, lz, side, intensity], idx) => {
    const { group: lg, ref } = buildLanternPost(tex, lx, lz, side, idx * 1.7, intensity);
    group.add(lg);
    lanterns.push(ref);
  });

  // Low bamboo fences along road shoulders
  const fenceMat = new THREE.MeshStandardMaterial({ map: tex.bambooAlbedo, roughness: 0.85 });
  const fenceSegments: [number, number, number][] = [
    [-4.2, 1.8, 5.4],
    [4.2, -4.4, 5.2],
    [4.2, -15.4, 4.4],
    [-4.2, -17.5, 6.0],
  ];
  for (const [fx, fz, len] of fenceSegments) {
    const rail1 = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, len, 6), fenceMat);
    rail1.rotation.x = Math.PI / 2;
    rail1.position.set(fx, 0.72, fz);
    const rail2 = rail1.clone();
    rail2.position.y = 0.42;
    group.add(rail1, rail2);
    for (let zOff = -len * 0.45; zOff <= len * 0.45; zOff += 1.4) {
      const stake = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.98, 6), fenceMat);
      stake.position.set(fx, 0.49, fz + zOff);
      group.add(stake);
    }
  }

  // Dense Bamboo Groves via InstancedMesh (±15% scale & tint variation!)
  const bambooSpots: [number, number][] = [];
  let bSeed = 9182;
  const bRand = () => {
    bSeed = (bSeed * 16807) % 2147483647;
    return (bSeed - 1) / 2147483646;
  };

  // Bamboo framing behind the arena (Kebun Bambu Wanayasa)
  for (let i = 0; i < 95; i++) {
    const angle = Math.PI * 0.05 + bRand() * Math.PI * 0.9;
    const rad = 10.6 + bRand() * 14;
    bambooSpots.push([Math.cos(angle) * rad, -31 - Math.sin(angle) * rad]);
  }
  // Bamboo flanking both sides of the village road
  for (let i = 0; i < 95; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const z = 14 - bRand() * 44;
    const x = side * (6.6 + bRand() * 11.5);
    // Avoid spawning right inside Pos Ronda or houses
    if (side < 0 && z > -5.5 && z < 0.5 && x > -8.5) continue;
    if (Math.abs(x) < 11.8 && ((z > 0 && z < 9) || (z > -16 && z < -7) || (z > -24 && z < -17))) continue;
    bambooSpots.push([x, z]);
  }

  const stalkGeo = new THREE.CylinderGeometry(0.09, 0.135, 11.5, 7);
  stalkGeo.translate(0, 5.75, 0);
  const stalkMat = new THREE.MeshStandardMaterial({
    map: tex.bambooAlbedo,
    roughness: 0.72,
    metalness: 0.02,
  });
  const bambooStalks = new THREE.InstancedMesh(stalkGeo, stalkMat, bambooSpots.length);
  bambooStalks.castShadow = false;
  bambooStalks.receiveShadow = true;

  const leafGeo = new THREE.ConeGeometry(1.15, 2.5, 6);
  const leafMat = new THREE.MeshStandardMaterial({
    color: 0x3b5b34,
    roughness: 0.9,
    metalness: 0.0,
  });
  const bambooLeaves = new THREE.InstancedMesh(leafGeo, leafMat, bambooSpots.length * 2);

  const dummy = new THREE.Object3D();
  const tintColor = new THREE.Color();

  bambooSpots.forEach(([bx, bz], i) => {
    const sY = 0.82 + bRand() * 0.42;
    const sXZ = 0.85 + bRand() * 0.3;
    const leanX = (bRand() - 0.5) * 0.14;
    const leanZ = (bRand() - 0.5) * 0.14;
    dummy.position.set(bx, 0, bz);
    dummy.rotation.set(leanX, bRand() * Math.PI * 2, leanZ);
    dummy.scale.set(sXZ, sY, sXZ);
    dummy.updateMatrix();
    bambooStalks.setMatrixAt(i, dummy.matrix);
    tintColor.setHSL(0.24 + (bRand() - 0.5) * 0.04, 0.28 + bRand() * 0.12, 0.65 + (bRand() - 0.5) * 0.2);
    bambooStalks.setColorAt(i, tintColor);

    for (let k = 0; k < 2; k++) {
      const h = (7.2 + k * 2.5) * sY;
      dummy.position.set(bx + Math.sin(leanZ) * h * 0.5, h, bz + Math.sin(leanX) * h * 0.5);
      dummy.rotation.set(leanX * 2, bRand() * Math.PI * 2, (bRand() - 0.5) * 0.5);
      dummy.scale.set(0.9 + bRand() * 0.45, 0.75 + bRand() * 0.45, 0.9 + bRand() * 0.45);
      dummy.updateMatrix();
      bambooLeaves.setMatrixAt(i * 2 + k, dummy.matrix);
      tintColor.setHSL(0.28 + (bRand() - 0.5) * 0.05, 0.32, 0.52 + (bRand() - 0.5) * 0.18);
      bambooLeaves.setColorAt(i * 2 + k, tintColor);
    }
  });

  bambooStalks.instanceMatrix.needsUpdate = true;
  if (bambooStalks.instanceColor) bambooStalks.instanceColor.needsUpdate = true;
  bambooStalks.computeBoundingSphere();
  bambooLeaves.instanceMatrix.needsUpdate = true;
  if (bambooLeaves.instanceColor) bambooLeaves.instanceColor.needsUpdate = true;
  bambooLeaves.computeBoundingSphere();
  group.add(bambooStalks, bambooLeaves);

  // Roadside mossy river boulders (InstancedMesh)
  const rockGeo = new THREE.DodecahedronGeometry(0.45, 1);
  const rockMat = new THREE.MeshStandardMaterial({ color: 0x3b403c, roughness: 0.95 });
  const rockSpots: [number, number, number][] = [
    [-4.3, 6.2, 1.1], [4.5, 7.6, 0.85], [-4.8, -11.5, 1.2],
    [4.4, -22.5, 1.35], [-7.5, -28.0, 1.6], [7.8, -29.5, 1.5],
    [-6.2, -37.2, 1.8], [5.8, -36.5, 1.7], [0.5, -39.5, 1.9],
  ];
  const rocks = new THREE.InstancedMesh(rockGeo, rockMat, rockSpots.length);
  rockSpots.forEach(([rx, rz, rs], i) => {
    dummy.position.set(rx, rs * 0.22, rz);
    dummy.rotation.set(bRand() * 0.4, bRand() * Math.PI, bRand() * 0.4);
    dummy.scale.set(rs * 1.2, rs * 0.72, rs);
    dummy.updateMatrix();
    rocks.setMatrixAt(i, dummy.matrix);
  });
  rocks.instanceMatrix.needsUpdate = true;
  rocks.computeBoundingSphere();
  group.add(rocks);

  // Ambient fireflies (kunang-kunang) floating across the bamboo lane
  const ffCount = 54;
  const ffPos = new Float32Array(ffCount * 3);
  const ffBase = new Float32Array(ffCount * 3);
  for (let i = 0; i < ffCount; i++) {
    const x = (Math.random() - 0.5) * 16;
    const y = 0.7 + Math.random() * 2.8;
    const z = 8 - Math.random() * 48;
    ffPos[i * 3] = x;
    ffPos[i * 3 + 1] = y;
    ffPos[i * 3 + 2] = z;
    ffBase[i * 3] = x;
    ffBase[i * 3 + 1] = y;
    ffBase[i * 3 + 2] = z;
  }
  const ffGeo = new THREE.BufferGeometry();
  ffGeo.setAttribute('position', new THREE.BufferAttribute(ffPos, 3));
  const fireflies = new THREE.Points(
    ffGeo,
    new THREE.PointsMaterial({
      map: tex.glowSprite,
      color: 0xd8ff82,
      size: 0.42,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  group.add(fireflies);

  scene.add(group);

  return {
    group,
    colliders,
    lanterns,
    windowMaterials,
    bambooLeaves,
    fireflies,
    fireflyBasePos: ffBase,
    moonMesh,
  };
}
