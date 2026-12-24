import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { WanayasaAudio } from './audio';
import { getChapterConfig, getPlayerStatsForChapter, JURUS_DEFS, RELIC_DEFS } from './chapters';
import type {
  ChapterConfig,
  DialogChoice,
  DialogNode,
  GamePhase,
  HudSnapshot,
  InteractKind,
  JurusId,
  RelicId,
  SaveData,
} from './chapters/types';
import {
  buildWanayasaWorld,
  createClueLanternModel,
  createFebriModel,
  createKangUjangModel,
  createPocongModel,
  createSobekanSuratModel,
  type ColliderBox,
  type FebriRig,
  type PickupProp,
  type PocongRig,
  type VillagerRig,
  type WorldRefs,
} from './models';
import { clearSave, loadSave, writeSave } from './save';
import { createProceduralTextures, type ProceduralTextureSet } from './textures';

// Pre-allocated scratch helpers (Zero GC inside render loop)
const _vA = new THREE.Vector3();
const _vB = new THREE.Vector3();
const _camTargetPos = new THREE.Vector3();
const _camLookTarget = new THREE.Vector3();
const _curLook = new THREE.Vector3();

interface Particle {
  active: boolean;
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
  scale0: number;
  gravity: number;
}

type PocongState = 'idle' | 'chase' | 'telegraph' | 'lunge' | 'recover' | 'stagger' | 'defeated';

const PLAYER_SPEED = 6.2;
const PLAYER_RADIUS = 0.48;
const VILLAGER_POS = new THREE.Vector3(-3.35, 0, -2.5);
const CLUE_POS = new THREE.Vector3(1.6, 0, -14.8);
const PLAYER_START_POS = new THREE.Vector3(0, 0, 8.8);
const POCONG_HOME_POS = new THREE.Vector3(0, 0, -30.5);
const RELIC_DROP_POS = new THREE.Vector3(-5.8, 0, -34.2); // Tucked near bamboo edge — rewards exploring!
const INTERACT_RANGE = 3.2;
const ATTACK_RANGE = 3.15;
const ATTACK_COOLDOWN = 0.44;
const DODGE_DURATION = 0.28;
const DODGE_COOLDOWN = 0.92;
const DODGE_SPEED = 12.6;

function detectSoftwareGl(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export class WanayasaEngine {
  private container: HTMLElement;
  private onHudUpdate: (snap: HudSnapshot) => void;
  private chapter: ChapterConfig;

  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private tex: ProceduralTextureSet;
  private world: WorldRefs;
  private febri: FebriRig;
  private darma: VillagerRig;
  private pocong: PocongRig;
  private clueProp: PickupProp;
  private relicProp: PickupProp;
  private audio = new WanayasaAudio();
  private particles: Particle[] = [];
  private isSoftwareGl: boolean;

  private frameId = 0;
  private lastTime = 0;
  private totalTime = 0;
  private disposed = false;
  private hudEmitAccum = 0;
  private contextLost = false;

  // Game & Chapter Progress State
  private phase: GamePhase = 'title';
  private previousPhaseBeforePause: GamePhase = 'playing';
  private prologueIndex = 0;
  private activeNodeId: string | null = null;
  private talkedToVillager = false;
  private inspectedClue = false;
  private relics: RelicId[] = [];
  private relicDropped = false;
  private chapterCompleted = false;
  private hasSave = false;
  private lastSavedText: string | null = null;
  private lastSavedTimer = 0;
  private toastText: string | null = null;
  private toastTimer = 0;

  // Orbit Camera State (touch/mouse drag!)
  private camYaw = 0; // 0 = behind looking toward -Z
  private camPitch = 0.36; // subtle downward angle
  private camDist = 7.4;

  // Player state
  private playerPos = PLAYER_START_POS.clone();
  private playerVel = new THREE.Vector3();
  private playerYaw = Math.PI;
  private playerLevel = 1;
  private playerHp = 100;
  private playerMaxHp = 100;
  private playerBaseDamage = 16;
  private unlockedJurus: JurusId[] = ['tebasan_beruntun'];
  private activeJurusId: JurusId = 'tebasan_beruntun';
  private jurusTimer = 0; // active multi-slash duration
  private jurusCooldown = 0;
  private jurusHitCount = 0;
  private invulnTimer = 0;
  private walkCycle = 0;
  private stepSoundTimer = 0;
  private attackTimer = 0;
  private attackCooldown = 0;
  private attackBuffer = 0;
  private attackHitDealt = false;
  private comboStep = 0;
  private dodgeTimer = 0;
  private dodgeCooldown = 0;
  private dodgeDir = new THREE.Vector3(0, 0, -1);
  private knockbackVel = new THREE.Vector3();
  private damageFlash = 0;
  private hitsLanded = 0;
  private elapsedPlayTime = 0;

  // Enemy (Pocong) state
  private pocongPos = POCONG_HOME_POS.clone();
  private pocongYaw = 0;
  private pocongHp = 100;
  private pocongMaxHp = 100;
  private pocongState: PocongState = 'idle';
  private pocongEngaged = false;
  private pocongStateTimer = 0;
  private pocongHopY = 0;
  private pocongHopVel = 0;
  private pocongFlashTimer = 0;
  private pocongKnockVel = new THREE.Vector3();
  private pocongLungeDir = new THREE.Vector3(0, 0, 1);
  private pocongDealtLungeHit = false;
  private pocongSquash = 1;
  private victoryEmberTimer = 0;

  // Juice
  private hitstopTimer = 0;
  private shakeIntensity = 0;
  private worldCalmBlend = 0;

  // Input state
  private joyVec = { x: 0, y: 0 };
  private keys: Record<string, boolean> = {};

  constructor(container: HTMLElement, onHudUpdate: (snap: HudSnapshot) => void, chapterId = 1) {
    this.container = container;
    this.onHudUpdate = onHudUpdate;
    this.chapter = getChapterConfig(chapterId);
    const prog = getPlayerStatsForChapter(this.chapter.id);
    this.playerLevel = prog.level;
    this.playerMaxHp = prog.maxHp;
    this.playerHp = prog.maxHp;
    this.playerBaseDamage = prog.baseDamage;
    this.unlockedJurus = prog.unlockedJurus;
    this.activeJurusId = prog.unlockedJurus[0] ?? 'tebasan_beruntun';
    this.pocongMaxHp = this.chapter.enemy.maxHp;
    this.pocongHp = this.chapter.enemy.maxHp;
    this.isSoftwareGl = detectSoftwareGl();

    const existingSave = loadSave();
    this.hasSave = Boolean(existingSave && existingSave.chapterId === this.chapter.id);

    // Renderer
    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.18;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setSize(
      container.clientWidth || window.innerWidth,
      container.clientHeight || window.innerHeight,
    );
    container.appendChild(this.renderer.domElement);

    // Scene & Fog
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x0b1322);
    this.scene.fog = new THREE.FogExp2(0x0b1322, 0.0235);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    // Camera
    const aspect =
      (container.clientWidth || window.innerWidth) /
      Math.max(1, container.clientHeight || window.innerHeight);
    this.camera = new THREE.PerspectiveCamera(56, aspect, 0.1, 140);
    this.camera.position.set(2.4, 3.8, 17.8);
    _curLook.set(0, 1.8, -6);
    this.camera.lookAt(_curLook);

    // Balanced Night Lighting Rig
    const hemi = new THREE.HemisphereLight(0x5273a8, 0x262119, 0.94);
    this.scene.add(hemi);

    const moonKey = new THREE.DirectionalLight(0xaec8f5, 1.65);
    moonKey.position.set(-14, 26, -24);
    moonKey.castShadow = !this.isSoftwareGl;
    moonKey.shadow.mapSize.width = 1024;
    moonKey.shadow.mapSize.height = 1024;
    moonKey.shadow.camera.near = 2;
    moonKey.shadow.camera.far = 90;
    const d = 28;
    moonKey.shadow.camera.left = -d;
    moonKey.shadow.camera.right = d;
    moonKey.shadow.camera.top = d;
    moonKey.shadow.camera.bottom = -d;
    moonKey.shadow.bias = -0.0005;
    moonKey.shadow.normalBias = 0.02;
    this.scene.add(moonKey);

    const fillLight = new THREE.DirectionalLight(0xffcb88, 0.42);
    fillLight.position.set(10, 8, 22);
    this.scene.add(fillLight);

    // Procedural Textures & World
    this.tex = createProceduralTextures(this.renderer.capabilities.getMaxAnisotropy());
    this.world = buildWanayasaWorld(this.scene, this.tex);

    // Characters
    this.febri = createFebriModel(this.tex);
    this.febri.group.position.copy(this.playerPos);
    this.febri.group.rotation.y = this.playerYaw;
    this.scene.add(this.febri.group);

    this.darma = createKangUjangModel(this.tex);
    this.darma.group.position.copy(VILLAGER_POS);
    this.darma.group.rotation.y = Math.PI * 0.42;
    this.scene.add(this.darma.group);

    this.pocong = createPocongModel(this.tex);
    this.pocong.group.position.copy(this.pocongPos);
    this.pocong.group.rotation.y = this.pocongYaw;
    this.scene.add(this.pocong.group);

    // Clue Prop (Broken fallen lantern on village lane)
    this.clueProp = createClueLanternModel(this.tex);
    this.clueProp.group.position.copy(CLUE_POS);
    this.scene.add(this.clueProp.group);

    // Relic Prop (Sobekan Surat — revealed when Pocong falls!)
    this.relicProp = createSobekanSuratModel(this.tex);
    this.relicProp.group.position.copy(RELIC_DROP_POS);
    this.relicProp.group.visible = false;
    this.scene.add(this.relicProp.group);

    this.initParticlePool();

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    window.addEventListener('resize', this.handleResize);
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleBlur);
    this.renderer.domElement.addEventListener('webglcontextlost', this.handleContextLost);
    this.renderer.domElement.addEventListener('webglcontextrestored', this.handleContextRestored);

    this.emitHud();
    this.lastTime = performance.now();
    this.scheduleNextFrame();
  }

  private initParticlePool(): void {
    const pGeo = new THREE.OctahedronGeometry(0.11, 0);
    for (let i = 0; i < 48; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0xffcf70,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const mesh = new THREE.Mesh(pGeo, mat);
      mesh.visible = false;
      this.scene.add(mesh);
      this.particles.push({
        active: false,
        mesh,
        vel: new THREE.Vector3(),
        life: 0,
        maxLife: 0.5,
        scale0: 1,
        gravity: 4,
      });
    }
  }

  private spawnBurst(
    pos: THREE.Vector3,
    colorHex: number,
    count: number,
    speed: number,
    gravity = 5,
    scale0 = 1,
    upBias = 2.0,
  ): void {
    let spawned = 0;
    for (const p of this.particles) {
      if (p.active) continue;
      p.active = true;
      p.mesh.visible = true;
      p.mesh.position.copy(pos);
      (p.mesh.material as THREE.MeshBasicMaterial).color.setHex(colorHex);
      (p.mesh.material as THREE.MeshBasicMaterial).opacity = 1;
      const ang = Math.random() * Math.PI * 2;
      const spd = (0.35 + Math.random() * 0.65) * speed;
      p.vel.set(Math.cos(ang) * spd, upBias + Math.random() * speed * 0.85, Math.sin(ang) * spd);
      p.life = 0;
      p.maxLife = 0.35 + Math.random() * 0.42;
      p.scale0 = scale0 * (0.7 + Math.random() * 0.6);
      p.gravity = gravity;
      spawned++;
      if (spawned >= count) break;
    }
  }

  private showToast(text: string): void {
    this.toastText = text;
    this.toastTimer = 3.2;
    this.emitHud();
  }

  private autoSave(): void {
    const data: SaveData = {
      version: 1,
      chapterId: this.chapter.id,
      level: this.playerLevel,
      activeJurusId: this.activeJurusId,
      talkedToVillager: this.talkedToVillager,
      inspectedClue: this.inspectedClue,
      enemyDefeated: this.pocongState === 'defeated',
      relics: [...this.relics],
      playerHp: this.playerHp,
      hitsLanded: this.hitsLanded,
      elapsedSeconds: Math.floor(this.elapsedPlayTime),
      chapterCompleted: this.chapterCompleted,
      updatedAt: Date.now(),
    };
    writeSave(data);
    this.hasSave = true;
    this.lastSavedText = 'Tersimpan otomatis';
    this.lastSavedTimer = 2.4;
  }

  // ===========================================================================
  // Public Controls called from React shell
  // ===========================================================================
  public startNewGame(): void {
    this.audio.unlock();
    clearSave();
    this.hasSave = false;
    this.resetWorldState();
    this.phase = 'prologue';
    this.prologueIndex = 0;
    this.audio.playDialogChime();
    this.emitHud();
  }

  public continueSavedGame(): void {
    this.audio.unlock();
    const save = loadSave();
    if (!save || save.chapterId !== this.chapter.id) {
      this.startNewGame();
      return;
    }
    this.resetWorldState();
    this.talkedToVillager = save.talkedToVillager;
    this.inspectedClue = save.inspectedClue;
    this.relics = [...save.relics];
    this.playerHp = Math.max(25, Math.min(this.playerMaxHp, save.playerHp));
    this.hitsLanded = save.hitsLanded;
    this.elapsedPlayTime = save.elapsedSeconds;
    this.chapterCompleted = save.chapterCompleted;

    if (save.enemyDefeated) {
      this.pocongState = 'defeated';
      this.pocongHp = 0;
      this.pocong.group.visible = false;
      this.worldCalmBlend = 1;
      if (!this.relics.includes('surat')) {
        this.relicDropped = true;
        this.relicProp.group.visible = true;
      }
      this.playerPos.set(0, 0, -24);
    } else if (this.inspectedClue) {
      this.playerPos.set(0, 0, -11.5);
    } else if (this.talkedToVillager) {
      this.playerPos.set(0, 0, -2.5);
    }

    this.clueProp.floatGroup.visible = !this.inspectedClue;
    this.clueProp.beaconRing.visible = !this.inspectedClue;
    this.phase = 'playing';
    this.showToast('Permainan dilanjutkan');
    this.emitHud();
  }

  public advancePrologue(): void {
    this.audio.unlock();
    if (this.phase !== 'prologue') return;
    if (this.prologueIndex < this.chapter.prologueBeats.length - 1) {
      this.prologueIndex++;
      this.audio.playDialogChime();
    } else {
      this.phase = 'playing';
      this.audio.playDialogChime();
      this.autoSave();
    }
    this.emitHud();
  }

  public skipPrologue(): void {
    this.audio.unlock();
    if (this.phase !== 'prologue') return;
    this.phase = 'playing';
    this.autoSave();
    this.emitHud();
  }

  public restartChapter(): void {
    this.audio.unlock();
    this.resetWorldState();
    this.phase = 'playing';
    this.audio.playDialogChime();
    this.autoSave();
    this.emitHud();
  }

  public returnToTitle(): void {
    this.audio.setCombatMode(false);
    this.phase = 'title';
    this.keys = {};
    this.joyVec.x = 0;
    this.joyVec.y = 0;
    this.emitHud();
  }

  public togglePause(): void {
    if (this.phase === 'playing' || this.phase === 'dialog') {
      this.previousPhaseBeforePause = this.phase;
      this.phase = 'paused';
      this.audio.setCombatMode(false);
      this.keys = {};
      this.joyVec.x = 0;
      this.joyVec.y = 0;
      this.emitHud();
    } else if (this.phase === 'paused') {
      this.phase = this.previousPhaseBeforePause;
      this.lastTime = performance.now();
      this.audio.setCombatMode(this.pocongEngaged && this.pocongState !== 'defeated');
      this.emitHud();
    }
  }

  public toggleMute(): void {
    this.audio.unlock();
    this.audio.toggleMute();
    this.emitHud();
  }

  public setJoystick(x: number, y: number): void {
    this.joyVec.x = THREE.MathUtils.clamp(x, -1, 1);
    this.joyVec.y = THREE.MathUtils.clamp(y, -1, 1);
  }

  public rotateCamera(deltaX: number, deltaY: number): void {
    if (this.phase !== 'playing') return;
    this.camYaw -= deltaX * 0.0068;
    this.camPitch = THREE.MathUtils.clamp(this.camPitch + deltaY * 0.0045, 0.16, 0.68);
  }

  public triggerAttack(): void {
    this.audio.unlock();
    if (this.phase !== 'playing') return;
    if (this.jurusTimer > 0) return;
    this.attackBuffer = 0.22;
  }

  public triggerJurus(): void {
    this.audio.unlock();
    if (this.phase !== 'playing') return;
    if (this.jurusCooldown > 0 || this.jurusTimer > 0 || this.dodgeTimer > 0) return;

    const def = JURUS_DEFS[this.activeJurusId];
    this.jurusCooldown = def.cooldownSec;
    this.jurusTimer = 0.46;
    this.jurusHitCount = 0;
    this.attackTimer = 0;
    this.invulnTimer = Math.max(this.invulnTimer, 0.35);
    this.audio.playJurus();
    this.shakeIntensity = Math.min(1, this.shakeIntensity + 0.32);

    // Face Pocong if nearby
    if (this.pocongState !== 'defeated') {
      const pdx = this.pocongPos.x - this.playerPos.x;
      const pdz = this.pocongPos.z - this.playerPos.z;
      if (Math.hypot(pdx, pdz) < 6.0) {
        this.playerYaw = Math.atan2(pdx, pdz);
      }
    }
    this.knockbackVel.x += Math.sin(this.playerYaw) * 4.2;
    this.knockbackVel.z += Math.cos(this.playerYaw) * 4.2;

    _vA.copy(this.playerPos).setY(1.1);
    this.spawnBurst(_vA, 0xffe285, 14, 4.4, 2.5, 1.05, 1.2);
    this.showToast(def.name);
    this.emitHud();
  }

  public triggerDodge(): void {
    this.audio.unlock();
    if (this.phase !== 'playing') return;
    if (this.dodgeCooldown > 0 || this.dodgeTimer > 0) return;

    this.dodgeTimer = DODGE_DURATION;
    this.dodgeCooldown = DODGE_COOLDOWN;
    this.invulnTimer = Math.max(this.invulnTimer, DODGE_DURATION + 0.12);
    this.attackTimer = 0;
    this.audio.playDodge();

    // Determine camera-relative dodge direction (or forward facing if idle)
    const move = this.getCameraRelativeInput();
    if (Math.hypot(move.x, move.z) > 0.15) {
      this.dodgeDir.set(move.x, 0, move.z).normalize();
      this.playerYaw = Math.atan2(this.dodgeDir.x, this.dodgeDir.z);
    } else {
      this.dodgeDir.set(Math.sin(this.playerYaw), 0, Math.cos(this.playerYaw)).normalize();
    }

    _vA.copy(this.playerPos).setY(0.2);
    this.spawnBurst(_vA, 0xd8c9ad, 8, 2.8, 3.5, 0.72, 0.9);
    this.emitHud();
  }

  public triggerInteract(): void {
    this.audio.unlock();
    if (this.phase === 'prologue') {
      this.advancePrologue();
      return;
    }
    if (this.phase !== 'playing') return;

    const kind = this.getNearestInteract().kind;
    if (kind === 'relic') {
      this.collectRelic('surat');
    } else if (kind === 'clue') {
      this.inspectVillageClue();
    } else if (kind === 'villager') {
      this.openVillagerDialog();
    }
  }

  public chooseDialogOption(choice: DialogChoice): void {
    this.audio.unlock();
    if (this.phase !== 'dialog') return;
    this.audio.playDialogChime();
    if (choice.action) this.applyDialogAction(choice.action);
    if (choice.nextNodeId && this.chapter.dialogNodes[choice.nextNodeId]) {
      this.activeNodeId = choice.nextNodeId;
      const node = this.chapter.dialogNodes[choice.nextNodeId];
      if (node.action) this.applyDialogAction(node.action);
    } else {
      this.closeDialog();
    }
    this.emitHud();
  }

  public advanceDialog(): void {
    this.audio.unlock();
    if (this.phase !== 'dialog' || !this.activeNodeId) return;
    const node = this.chapter.dialogNodes[this.activeNodeId];
    if (!node) {
      this.closeDialog();
      return;
    }
    // Wait for button click if node has choices
    if (node.choices && node.choices.length > 0) return;

    this.audio.playDialogChime();
    if (node.action) this.applyDialogAction(node.action);
    if (node.nextNodeId && this.chapter.dialogNodes[node.nextNodeId]) {
      this.activeNodeId = node.nextNodeId;
    } else {
      this.closeDialog();
    }
    this.emitHud();
  }

  private applyDialogAction(action: 'heal' | 'mark_talked' | 'finish_chapter'): void {
    if (action === 'mark_talked' && !this.talkedToVillager) {
      this.talkedToVillager = true;
      this.autoSave();
    } else if (action === 'heal') {
      this.playerHp = this.playerMaxHp;
      this.audio.playHeal();
      _vA.copy(this.playerPos).setY(1.2);
      this.spawnBurst(_vA, 0xffe28a, 14, 2.2, -1.5, 1.1, 1.8);
      this.showToast('Nyawa Febri pulih penuh');
      this.autoSave();
    } else if (action === 'finish_chapter') {
      this.chapterCompleted = true;
      this.audio.setCombatMode(false);
      this.audio.playVictory();
      this.autoSave();
      this.phase = 'chapter_complete';
    }
  }

  private closeDialog(): void {
    this.activeNodeId = null;
    if (this.phase === 'dialog') {
      this.phase = 'playing';
    }
  }

  private openVillagerDialog(): void {
    this.audio.playDialogChime();
    this.joyVec.x = 0;
    this.joyVec.y = 0;
    this.keys = {};

    if (this.pocongState === 'defeated') {
      this.activeNodeId = this.chapter.villagerVictoryDialogId;
    } else if (!this.talkedToVillager) {
      this.activeNodeId = this.chapter.villagerStartDialogId;
    } else if (this.playerHp <= 45) {
      this.activeNodeId = this.chapter.villagerHealDialogId;
    } else {
      this.activeNodeId = this.chapter.villagerRepeatDialogId;
    }

    const dx = VILLAGER_POS.x - this.playerPos.x;
    const dz = VILLAGER_POS.z - this.playerPos.z;
    this.playerYaw = Math.atan2(dx, dz);
    this.phase = 'dialog';
    this.emitHud();
  }

  private inspectVillageClue(): void {
    this.inspectedClue = true;
    this.clueProp.floatGroup.visible = false;
    this.clueProp.beaconRing.visible = false;
    this.audio.playDialogChime();
    this.activeNodeId = this.chapter.clueInspectionDialogId;
    this.phase = 'dialog';
    this.autoSave();
    this.emitHud();
  }

  private collectRelic(id: RelicId): void {
    if (!this.relics.includes(id)) {
      this.relics.push(id);
    }
    this.relicDropped = false;
    this.relicProp.group.visible = false;
    this.audio.playPickup();
    _vA.copy(RELIC_DROP_POS).setY(0.8);
    this.spawnBurst(_vA, 0xffe28a, 18, 4.2, -1.2, 1.15, 2.2);
    this.showToast(`Ditemukan: ${RELIC_DEFS[id].name}`);
    this.autoSave();
    this.emitHud();
  }

  private resetWorldState(): void {
    this.playerPos.copy(PLAYER_START_POS);
    this.playerVel.set(0, 0, 0);
    this.playerYaw = Math.PI;
    this.camYaw = 0;
    this.camPitch = 0.36;
    this.playerHp = this.playerMaxHp;
    this.invulnTimer = 0;
    this.attackTimer = 0;
    this.attackCooldown = 0;
    this.attackBuffer = 0;
    this.attackHitDealt = false;
    this.comboStep = 0;
    this.jurusTimer = 0;
    this.jurusCooldown = 0;
    this.jurusHitCount = 0;
    this.dodgeTimer = 0;
    this.dodgeCooldown = 0;
    this.knockbackVel.set(0, 0, 0);
    this.damageFlash = 0;
    this.hitsLanded = 0;
    this.elapsedPlayTime = 0;
    this.talkedToVillager = false;
    this.inspectedClue = false;
    this.relics = [];
    this.relicDropped = false;
    this.chapterCompleted = false;
    this.activeNodeId = null;

    this.pocongPos.copy(POCONG_HOME_POS);
    this.pocongYaw = 0;
    this.pocongHp = this.pocongMaxHp;
    this.pocongState = 'idle';
    this.pocongEngaged = false;
    this.pocongStateTimer = 0;
    this.pocongHopY = 0;
    this.pocongHopVel = 0;
    this.pocongFlashTimer = 0;
    this.pocongKnockVel.set(0, 0, 0);
    this.pocongSquash = 1;
    this.worldCalmBlend = 0;
    this.hitstopTimer = 0;
    this.shakeIntensity = 0;
    this.audio.setCombatMode(false);

    this.febri.group.position.copy(this.playerPos);
    this.febri.group.rotation.y = this.playerYaw;
    this.febri.group.visible = true;
    this.febri.slashMat.opacity = 0;

    this.clueProp.floatGroup.visible = true;
    this.clueProp.beaconRing.visible = true;
    this.relicProp.group.visible = false;

    this.pocong.group.position.copy(this.pocongPos);
    this.pocong.group.visible = true;
    this.pocong.bodyPivot.scale.set(1, 1, 1);
    this.pocong.bodyPivot.rotation.set(0, 0, 0);
    this.pocong.shroudMat.opacity = 1;
    this.pocong.shroudMat.transparent = false;
    this.pocong.shroudMat.emissive.setHex(0x0c1816);
    this.pocong.shroudMat.emissiveIntensity = 0.25;
    this.pocong.eyeLeftMat.color.setHex(0x9cf0c8);
    this.pocong.eyeRightMat.color.setHex(0x9cf0c8);
    this.pocong.eyelight.color.setHex(0x70d9b8);
    this.pocong.eyelight.intensity = 3.2;
    this.pocong.auraMat.color.setHex(0x6dd9b3);
    this.pocong.auraMat.opacity = 0.28;
    this.pocong.auraRing.scale.set(1, 1, 1);

    this.world.windowMaterials.forEach((w) => {
      if (!w.isLitInitially) {
        w.mat.color.setHex(0x1a1e26);
        w.mat.emissive.setHex(0x05070c);
        w.mat.emissiveIntensity = 0.1;
      }
    });
  }

  private getNearestInteract(): { kind: InteractKind; label: string } {
    if (this.relicDropped) {
      const rdx = this.playerPos.x - RELIC_DROP_POS.x;
      const rdz = this.playerPos.z - RELIC_DROP_POS.z;
      if (rdx * rdx + rdz * rdz <= 2.6 * 2.6) {
        return { kind: 'relic', label: 'Ambil' };
      }
    }
    if (!this.inspectedClue) {
      const cdx = this.playerPos.x - CLUE_POS.x;
      const cdz = this.playerPos.z - CLUE_POS.z;
      if (cdx * cdx + cdz * cdz <= 2.8 * 2.8) {
        return { kind: 'clue', label: 'Periksa' };
      }
    }
    const vdx = this.playerPos.x - VILLAGER_POS.x;
    const vdz = this.playerPos.z - VILLAGER_POS.z;
    if (vdx * vdx + vdz * vdz <= INTERACT_RANGE * INTERACT_RANGE) {
      return { kind: 'villager', label: 'Bicara' };
    }
    return { kind: null, label: 'Bicara' };
  }

  private getObjectiveText(): string {
    if (this.pocongState === 'defeated') {
      if (this.relicDropped) {
        return 'Periksa tepi kebun bambu atau kembali ke Pak Darma';
      }
      return 'Kembali ke Pak Darma di pos ronda';
    }
    if (!this.talkedToVillager && !this.pocongEngaged) {
      return 'Temui Pak Darma di pos ronda';
    }
    if (!this.inspectedClue && !this.pocongEngaged) {
      return 'Selidiki lentera padam di jalan desa';
    }
    if (!this.pocongEngaged) {
      return 'Lanjutkan ke ujung jalan dekat kebun bambu';
    }
    return `Kalahkan ${this.chapter.enemy.name}`;
  }

  private getCameraRelativeInput(): { x: number; z: number; mag: number } {
    let inX = this.joyVec.x;
    let inY = this.joyVec.y;
    if (this.keys.KeyW || this.keys.ArrowUp) inY -= 1;
    if (this.keys.KeyS || this.keys.ArrowDown) inY += 1;
    if (this.keys.KeyA || this.keys.ArrowLeft) inX -= 1;
    if (this.keys.KeyD || this.keys.ArrowRight) inX += 1;

    const mag = Math.hypot(inX, inY);
    if (mag > 1) {
      inX /= mag;
      inY /= mag;
    }

    // Rotate 2D input by current camera yaw
    const sinY = Math.sin(this.camYaw);
    const cosY = Math.cos(this.camYaw);
    const forwardX = -sinY;
    const forwardZ = -cosY;
    const rightX = cosY;
    const rightZ = -sinY;

    return {
      x: rightX * inX - forwardX * inY,
      z: rightZ * inX - forwardZ * inY,
      mag: Math.min(1, mag),
    };
  }

  // ===========================================================================
  // Input Handlers
  // ===========================================================================
  private handleResize = (): void => {
    if (this.disposed) return;
    const w = this.container.clientWidth || window.innerWidth;
    const h = Math.max(1, this.container.clientHeight || window.innerHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
  };

  private handleKeyDown = (e: KeyboardEvent): void => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
      e.preventDefault();
    }
    if (e.repeat) return;

    this.audio.unlock();
    this.keys[e.code] = true;

    if (e.code === 'Escape' || e.code === 'KeyP') {
      if (this.phase === 'playing' || this.phase === 'dialog' || this.phase === 'paused') {
        this.togglePause();
      }
      return;
    }

    if (this.phase === 'title' && (e.code === 'Enter' || e.code === 'Space')) {
      this.startNewGame();
      return;
    }

    if (this.phase === 'prologue' && (e.code === 'Enter' || e.code === 'Space')) {
      this.advancePrologue();
      return;
    }

    if (this.phase === 'dialog' && (e.code === 'Enter' || e.code === 'Space' || e.code === 'KeyE')) {
      this.advanceDialog();
      return;
    }

    if (this.phase === 'playing') {
      if (e.code === 'Space' || e.code === 'KeyJ' || e.code === 'KeyZ') {
        this.triggerAttack();
      } else if (e.code === 'KeyQ' || e.code === 'KeyF' || e.code === 'KeyU') {
        this.triggerJurus();
      } else if (e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyK') {
        this.triggerDodge();
      } else if (e.code === 'KeyE' || e.code === 'Enter') {
        this.triggerInteract();
      }
    }
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    this.keys[e.code] = false;
  };

  private handleBlur = (): void => {
    this.keys = {};
    this.joyVec.x = 0;
    this.joyVec.y = 0;
  };

  private handleContextLost = (e: Event): void => {
    e.preventDefault();
    this.contextLost = true;
  };

  private handleContextRestored = (): void => {
    this.contextLost = false;
  };

  // ===========================================================================
  // Simulation Loop
  // ===========================================================================
  private scheduleNextFrame(): void {
    if (this.disposed) return;
    if (this.isSoftwareGl) {
      const gl = this.renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      gl.flush();
      const poll = () => {
        if (this.disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (sync && state === gl.UNSIGNALED) {
          this.frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          this.frameId = window.setTimeout(this.tick, 80);
        }
      };
      this.frameId = window.setTimeout(poll, 5);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  }

  private tick = (): void => {
    if (this.disposed) return;
    const now = performance.now();
    const rawDt = (now - this.lastTime) / 1000;
    this.lastTime = now;
    const dt = Math.min(Math.max(rawDt, 0.001), 0.05);

    if (!this.contextLost) {
      if (this.phase !== 'paused') {
        this.totalTime += dt;
        if (this.hitstopTimer > 0) {
          this.hitstopTimer -= dt;
        } else {
          this.updateSimulation(dt);
        }
        this.updateAtmosphere(dt);
        this.updateParticles(dt);
      }
      this.updateCamera(dt);
      this.renderer.render(this.scene, this.camera);
    }

    this.hudEmitAccum += dt;
    if (this.hudEmitAccum >= 0.06) {
      this.hudEmitAccum = 0;
      this.emitHud();
    }

    this.scheduleNextFrame();
  };

  private updateSimulation(dt: number): void {
    if (this.damageFlash > 0) this.damageFlash = Math.max(0, this.damageFlash - dt * 2.8);
    if (this.shakeIntensity > 0) this.shakeIntensity = Math.max(0, this.shakeIntensity - dt * 2.6);
    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) this.toastText = null;
    }
    if (this.lastSavedTimer > 0) {
      this.lastSavedTimer -= dt;
      if (this.lastSavedTimer <= 0) this.lastSavedText = null;
    }

    if (this.phase === 'playing') {
      this.elapsedPlayTime += dt;
      this.updatePlayer(dt);
      this.updatePocong(dt);
    } else if (this.phase === 'dialog' || this.phase === 'prologue') {
      this.animateFebriIdle(dt);
      this.updatePocongIdleOnly(dt);
    } else {
      this.animateFebriIdle(dt);
      if (this.pocongState !== 'defeated') {
        this.updatePocongIdleOnly(dt);
      } else {
        this.victoryEmberTimer += dt;
        if (this.victoryEmberTimer > 0.35) {
          this.victoryEmberTimer = 0;
          _vA.set((Math.random() - 0.5) * 6, 0.5, -31 + (Math.random() - 0.5) * 6);
          this.spawnBurst(_vA, 0xffe49c, 2, 0.8, -1.2, 0.75, 1.4);
        }
      }
    }

    // Pak Darma idle sway & turns toward Febri
    this.darma.upperBody.rotation.x = 0.08 + Math.sin(this.totalTime * 1.9) * 0.025;
    this.darma.lanternArm.rotation.z = Math.sin(this.totalTime * 2.4) * 0.06;
    const dx = this.playerPos.x - VILLAGER_POS.x;
    const dz = this.playerPos.z - VILLAGER_POS.z;
    this.darma.group.rotation.y = THREE.MathUtils.damp(this.darma.group.rotation.y, Math.atan2(dx, dz), 3.0, dt);

    const showMarker = (!this.talkedToVillager || this.pocongState === 'defeated') && !this.chapterCompleted;
    this.darma.markerMesh.visible = showMarker;
    if (showMarker) {
      this.darma.markerMesh.position.y = 2.28 + Math.sin(this.totalTime * 3.2) * 0.12;
      this.darma.markerMesh.rotation.y += dt * 1.6;
    }

    // Clue & Relic floating animations
    if (this.clueProp.floatGroup.visible) {
      this.clueProp.floatGroup.position.y = Math.sin(this.totalTime * 3.0) * 0.09;
      this.clueProp.floatGroup.rotation.y += dt * 1.5;
      this.clueProp.beaconRing.scale.setScalar(1 + Math.sin(this.totalTime * 3.2) * 0.12);
    }
    if (this.relicProp.group.visible) {
      this.relicProp.floatGroup.position.y = 0.62 + Math.sin(this.totalTime * 2.8) * 0.11;
      this.relicProp.floatGroup.rotation.y += dt * 1.3;
      this.relicProp.beaconRing.scale.setScalar(1 + Math.sin(this.totalTime * 3.5) * 0.15);
    }
  }

  private animateFebriIdle(dt: number): void {
    this.febri.bodyPivot.position.y = Math.sin(this.totalTime * 2.4) * 0.025;
    this.febri.bodyPivot.rotation.x = THREE.MathUtils.damp(this.febri.bodyPivot.rotation.x, 0, 10, dt);
    this.febri.leftLeg.rotation.x = THREE.MathUtils.damp(this.febri.leftLeg.rotation.x, 0, 10, dt);
    this.febri.rightLeg.rotation.x = THREE.MathUtils.damp(this.febri.rightLeg.rotation.x, 0, 10, dt);
    this.febri.leftArm.rotation.x = THREE.MathUtils.damp(this.febri.leftArm.rotation.x, 0.08, 10, dt);
    this.febri.rightArm.rotation.x = THREE.MathUtils.damp(this.febri.rightArm.rotation.x, -0.18, 10, dt);
    this.febri.rightArm.rotation.z = THREE.MathUtils.damp(this.febri.rightArm.rotation.z, -0.1, 10, dt);
    this.febri.tailRibbon.rotation.x = 0.42 + Math.sin(this.totalTime * 3.1) * 0.12;
    this.febri.group.position.copy(this.playerPos);
    this.febri.group.rotation.y = THREE.MathUtils.damp(this.febri.group.rotation.y, this.playerYaw, 10, dt);
  }

  private updatePlayer(dt: number): void {
    if (this.invulnTimer > 0) {
      this.invulnTimer = Math.max(0, this.invulnTimer - dt);
      this.febri.group.visible = this.dodgeTimer > 0 || Math.floor(this.invulnTimer * 18) % 2 === 0;
    } else {
      this.febri.group.visible = true;
    }

    if (this.attackCooldown > 0) this.attackCooldown = Math.max(0, this.attackCooldown - dt);
    if (this.attackBuffer > 0) this.attackBuffer = Math.max(0, this.attackBuffer - dt);
    if (this.dodgeCooldown > 0) this.dodgeCooldown = Math.max(0, this.dodgeCooldown - dt);
    if (this.jurusCooldown > 0) this.jurusCooldown = Math.max(0, this.jurusCooldown - dt);

    const move = this.getCameraRelativeInput();

    // Active Jurus: Tebasan Beruntun (3 rapid wide golden slashes)
    if (this.jurusTimer > 0) {
      this.jurusTimer = Math.max(0, this.jurusTimer - dt);
      const elapsed = 0.46 - this.jurusTimer;
      const t = elapsed / 0.46;

      this.febri.bodyPivot.rotation.y = Math.sin(t * Math.PI * 3) * 0.9;
      this.febri.rightArm.rotation.x = -1.45;
      this.febri.rightArm.rotation.y = Math.cos(t * Math.PI * 3) * 1.45;
      this.febri.slashArc.rotation.z = t * Math.PI * 4.5;
      this.febri.slashArc.scale.setScalar(1.32);
      this.febri.slashMat.opacity = Math.sin(t * Math.PI) * 0.92;
      this.febri.slashMat.color.setHex(0xffe078);

      this.playerPos.x += this.knockbackVel.x * dt;
      this.playerPos.z += this.knockbackVel.z * dt;
      this.knockbackVel.multiplyScalar(Math.exp(-8 * dt));
      this.resolvePlayerCollisions();
      this.febri.group.position.copy(this.playerPos);
      this.febri.group.rotation.y = this.playerYaw;

      // Deal up to 3 hits evenly spaced during the jurus animation
      const expectedHits = elapsed >= 0.30 ? 3 : elapsed >= 0.16 ? 2 : elapsed >= 0.04 ? 1 : 0;
      if (this.jurusHitCount < expectedHits) {
        this.jurusHitCount = expectedHits;
        this.applyDamageToPocong(this.playerBaseDamage * 0.78, 3.8, true);
      }
      if (this.jurusTimer <= 0) {
        this.febri.slashArc.scale.setScalar(1.0);
        this.febri.slashMat.opacity = 0;
      }
      return;
    }

    // Handle active Dodge dash
    if (this.dodgeTimer > 0) {
      this.dodgeTimer = Math.max(0, this.dodgeTimer - dt);
      this.playerPos.x += this.dodgeDir.x * DODGE_SPEED * dt;
      this.playerPos.z += this.dodgeDir.z * DODGE_SPEED * dt;
      this.febri.bodyPivot.rotation.x = 0.48;
      this.febri.bodyPivot.position.y = 0.12 * Math.sin((this.dodgeTimer / DODGE_DURATION) * Math.PI);
      this.resolvePlayerCollisions();
      this.febri.group.position.copy(this.playerPos);
      this.febri.group.rotation.y = this.playerYaw;
      return;
    }
    this.febri.bodyPivot.rotation.x = THREE.MathUtils.damp(this.febri.bodyPivot.rotation.x, 0, 12, dt);

    // Buffered Attack
    if (this.attackBuffer > 0 && this.attackCooldown <= 0) {
      this.attackBuffer = 0;
      this.attackCooldown = ATTACK_COOLDOWN;
      this.attackTimer = 0.25;
      this.attackHitDealt = false;
      this.comboStep = (this.comboStep + 1) % 2;
      this.audio.playSlash(this.comboStep);

      if (this.pocongState !== 'defeated') {
        const pdx = this.pocongPos.x - this.playerPos.x;
        const pdz = this.pocongPos.z - this.playerPos.z;
        const pDist = Math.hypot(pdx, pdz);
        if (pDist < 4.5 && pDist > 0.01) {
          this.playerYaw = Math.atan2(pdx, pdz);
        }
      }
      this.knockbackVel.x += Math.sin(this.playerYaw) * 2.8;
      this.knockbackVel.z += Math.cos(this.playerYaw) * 2.8;
    }

    const speedScale = this.attackTimer > 0.08 ? 0.42 : 1.0;
    const targetVx = move.x * PLAYER_SPEED * speedScale;
    const targetVz = move.z * PLAYER_SPEED * speedScale;
    this.playerVel.x = THREE.MathUtils.damp(this.playerVel.x, targetVx, 14, dt);
    this.playerVel.z = THREE.MathUtils.damp(this.playerVel.z, targetVz, 14, dt);

    this.playerPos.x += (this.playerVel.x + this.knockbackVel.x) * dt;
    this.playerPos.z += (this.playerVel.z + this.knockbackVel.z) * dt;
    this.knockbackVel.multiplyScalar(Math.exp(-12 * dt));

    this.resolvePlayerCollisions();

    const moveSpeed = Math.hypot(this.playerVel.x, this.playerVel.z);
    if (move.mag > 0.14 && this.attackTimer <= 0.08) {
      const targetYaw = Math.atan2(move.x, move.z);
      const diff = Math.atan2(Math.sin(targetYaw - this.playerYaw), Math.cos(targetYaw - this.playerYaw));
      this.playerYaw += diff * (1 - Math.exp(-14 * dt));
    }

    if (moveSpeed > 0.35) {
      this.walkCycle += dt * (4.2 + moveSpeed * 1.1);
      const s = Math.sin(this.walkCycle);
      this.febri.leftLeg.rotation.x = s * 0.62;
      this.febri.rightLeg.rotation.x = -s * 0.62;
      this.febri.leftArm.rotation.x = -s * 0.45;
      if (this.attackTimer <= 0) {
        this.febri.rightArm.rotation.x = s * 0.32 - 0.22;
        this.febri.rightArm.rotation.z = -0.1;
      }
      this.febri.bodyPivot.position.y = Math.abs(Math.cos(this.walkCycle)) * 0.065;
      this.febri.tailRibbon.rotation.x = 0.68 + Math.abs(s) * 0.26;

      this.stepSoundTimer -= dt;
      if (this.stepSoundTimer <= 0) {
        this.stepSoundTimer = 0.31;
        this.audio.playFootstep();
      }
    } else {
      this.febri.bodyPivot.position.y = Math.sin(this.totalTime * 2.5) * 0.02;
      this.febri.leftLeg.rotation.x = THREE.MathUtils.damp(this.febri.leftLeg.rotation.x, 0, 12, dt);
      this.febri.rightLeg.rotation.x = THREE.MathUtils.damp(this.febri.rightLeg.rotation.x, 0, 12, dt);
      this.febri.leftArm.rotation.x = THREE.MathUtils.damp(this.febri.leftArm.rotation.x, 0.08, 12, dt);
      this.febri.tailRibbon.rotation.x = 0.42 + Math.sin(this.totalTime * 3.1) * 0.1;
    }

    if (this.attackTimer > 0) {
      this.attackTimer = Math.max(0, this.attackTimer - dt);
      const t = 1 - this.attackTimer / 0.25;
      const swingDir = this.comboStep === 0 ? 1 : -1;
      this.febri.rightArm.rotation.x = -1.35 + Math.sin(t * Math.PI) * 0.35;
      this.febri.rightArm.rotation.y = swingDir * (-1.15 + t * 2.3);
      this.febri.rightArm.rotation.z = swingDir * -0.45;
      this.febri.bodyPivot.rotation.y = swingDir * (t - 0.5) * 0.52;

      this.febri.slashArc.rotation.z = Math.PI * 0.5 + swingDir * (-0.5 + t * 1.1);
      this.febri.slashMat.opacity = Math.sin(t * Math.PI) * 0.78;
      this.febri.slashMat.color.setHex(this.comboStep === 0 ? 0xffd782 : 0xffeec2);

      if (!this.attackHitDealt && t >= 0.22 && t <= 0.72) {
        this.tryHitPocong();
      }
    } else {
      this.febri.slashMat.opacity = 0;
      this.febri.rightArm.rotation.y = THREE.MathUtils.damp(this.febri.rightArm.rotation.y, 0, 14, dt);
      this.febri.bodyPivot.rotation.y = THREE.MathUtils.damp(this.febri.bodyPivot.rotation.y, 0, 14, dt);
    }

    this.febri.group.position.copy(this.playerPos);
    this.febri.group.rotation.y = this.playerYaw;
  }

  private resolvePlayerCollisions(): void {
    if (this.playerPos.z > -22.5) {
      this.playerPos.x = THREE.MathUtils.clamp(this.playerPos.x, -4.6, 4.6);
    } else {
      const dx = this.playerPos.x;
      const dz = this.playerPos.z - -31;
      const dist = Math.hypot(dx, dz);
      const maxR = 8.9;
      if (dist > maxR && dist > 0.001) {
        this.playerPos.x = (dx / dist) * maxR;
        this.playerPos.z = -31 + (dz / dist) * maxR;
      }
    }
    this.playerPos.z = THREE.MathUtils.clamp(this.playerPos.z, -40.2, 11.4);

    for (const box of this.world.colliders) {
      this.pushOutAABB(this.playerPos, box, PLAYER_RADIUS);
    }

    const vx = this.playerPos.x - VILLAGER_POS.x;
    const vz = this.playerPos.z - VILLAGER_POS.z;
    const vDist = Math.hypot(vx, vz);
    if (vDist < 1.05 && vDist > 0.001) {
      const push = 1.05 - vDist;
      this.playerPos.x += (vx / vDist) * push;
      this.playerPos.z += (vz / vDist) * push;
    }
  }

  private pushOutAABB(pos: THREE.Vector3, b: ColliderBox, r: number): void {
    const cx = THREE.MathUtils.clamp(pos.x, b.minX, b.maxX);
    const cz = THREE.MathUtils.clamp(pos.z, b.minZ, b.maxZ);
    const dx = pos.x - cx;
    const dz = pos.z - cz;
    const d2 = dx * dx + dz * dz;
    if (d2 < r * r && d2 > 0.00001) {
      const d = Math.sqrt(d2);
      pos.x += (dx / d) * (r - d);
      pos.z += (dz / d) * (r - d);
    }
  }

  private tryHitPocong(): void {
    const isHeavy = this.comboStep === 1;
    const dmg = isHeavy ? this.playerBaseDamage + 6 : this.playerBaseDamage;
    const hit = this.applyDamageToPocong(dmg, ATTACK_RANGE, isHeavy);
    if (hit) this.attackHitDealt = true;
  }

  private applyDamageToPocong(damage: number, range: number, isHeavy: boolean): boolean {
    if (this.pocongState === 'defeated') return false;
    const dx = this.pocongPos.x - this.playerPos.x;
    const dz = this.pocongPos.z - this.playerPos.z;
    const dist = Math.hypot(dx, dz);
    if (dist > range) return false;

    _vA.set(Math.sin(this.playerYaw), 0, Math.cos(this.playerYaw));
    _vB.set(dx / Math.max(dist, 0.001), 0, dz / Math.max(dist, 0.001));
    if (range <= ATTACK_RANGE + 0.1 && _vA.dot(_vB) < 0.15) return false;

    this.pocongEngaged = true;
    this.audio.setCombatMode(true);
    this.hitsLanded++;

    this.pocongHp = Math.max(0, Math.round(this.pocongHp - damage));
    this.pocongFlashTimer = 0.14;
    this.hitstopTimer = isHeavy ? 0.055 : 0.035;
    this.shakeIntensity = Math.min(1, this.shakeIntensity + (isHeavy ? 0.40 : 0.25));
    this.audio.playHitEnemy(isHeavy);

    this.pocongKnockVel.set(_vB.x * (isHeavy ? 6.8 : 4.8), 0, _vB.z * (isHeavy ? 6.8 : 4.8));
    this.pocongSquash = 1.24;

    _vA.copy(this.pocongPos).setY(1.35);
    this.spawnBurst(_vA, isHeavy ? 0xffe490 : 0xa5f5d5, isHeavy ? 14 : 10, 4.8, 6.2, 1.0, 2.2);

    if (this.pocongHp <= 0) {
      this.pocongState = 'defeated';
      this.pocongStateTimer = 0;
      this.audio.setCombatMode(false);
      this.worldCalmBlend = 0.01;
      this.hitstopTimer = 0.09;
      this.shakeIntensity = 0.65;
      this.audio.playVictory();
      this.pocong.shroudMat.transparent = true;

      _vA.copy(this.pocongPos).setY(1.2);
      this.spawnBurst(_vA, 0xffe084, 24, 5.2, -1.5, 1.35, 3.0);
      this.spawnBurst(_vA, 0x8ef5cb, 16, 4.2, -0.5, 1.1, 2.5);

      if (!this.relics.includes('surat')) {
        this.relicDropped = true;
        this.relicProp.group.visible = true;
      }
      this.showToast('Pocong tumbang! Sesuatu jatuh di dekat kebun bambu.');
      this.autoSave();
    } else if (this.pocongState !== 'lunge') {
      this.pocongState = 'stagger';
      this.pocongStateTimer = 0.36;
    }
    this.emitHud();
    return true;
  }

  private updatePocongIdleOnly(dt: number): void {
    const hover = Math.sin(this.totalTime * 2.1) * 0.14;
    this.pocong.bodyPivot.position.y = Math.max(0, hover);
    this.pocong.bodyPivot.rotation.z = Math.sin(this.totalTime * 1.4) * 0.06;
    this.pocong.group.position.copy(this.pocongPos);
    this.pocong.auraRing.rotation.z += dt * 0.4;
  }

  private updatePocong(dt: number): void {
    if (this.pocongState === 'defeated') {
      this.pocongStateTimer += dt;
      const fade = Math.max(0, 1 - this.pocongStateTimer / 1.1);
      this.pocong.shroudMat.opacity = fade;
      this.pocong.bodyPivot.position.y += dt * 1.5;
      this.pocong.bodyPivot.scale.set(
        1 + this.pocongStateTimer * 0.4,
        1 + this.pocongStateTimer * 0.7,
        1 + this.pocongStateTimer * 0.4,
      );
      this.pocong.auraMat.opacity = fade * 0.35;
      this.pocong.eyelight.intensity = fade * 3.2;
      if (fade <= 0.01) this.pocong.group.visible = false;
      this.worldCalmBlend = Math.min(1, this.worldCalmBlend + dt * 0.55);
      return;
    }

    const dx = this.playerPos.x - this.pocongPos.x;
    const dz = this.playerPos.z - this.pocongPos.z;
    const dist = Math.hypot(dx, dz);
    const dirX = dx / Math.max(dist, 0.001);
    const dirZ = dz / Math.max(dist, 0.001);
    const enraged = this.pocongHp <= this.pocongMaxHp * this.chapter.enemy.enragedThreshold;

    if (!this.pocongEngaged && dist < 14.5) {
      this.pocongEngaged = true;
      this.pocongState = 'chase';
      this.pocongStateTimer = 0.25;
      this.audio.setCombatMode(true);
      this.audio.playPocongTelegraph();
    }

    if (this.pocongFlashTimer > 0) {
      this.pocongFlashTimer = Math.max(0, this.pocongFlashTimer - dt);
      this.pocong.shroudMat.emissive.setHex(0xffffff);
      this.pocong.shroudMat.emissiveIntensity = 1.6;
    } else if (this.pocongState === 'telegraph') {
      this.pocong.shroudMat.emissive.setHex(0xc92a2a);
      this.pocong.shroudMat.emissiveIntensity = 0.75 + Math.sin(this.totalTime * 28) * 0.25;
    } else {
      this.pocong.shroudMat.emissive.setHex(enraged ? 0x261016 : 0x0c1816);
      this.pocong.shroudMat.emissiveIntensity = enraged ? 0.5 : 0.25;
    }

    this.pocongPos.x += this.pocongKnockVel.x * dt;
    this.pocongPos.z += this.pocongKnockVel.z * dt;
    this.pocongKnockVel.multiplyScalar(Math.exp(-10 * dt));
    this.pocongSquash = THREE.MathUtils.damp(this.pocongSquash, 1, 10, dt);

    this.pocongStateTimer -= dt;
    let targetLeanX = 0;

    if (this.pocongState === 'idle') {
      this.pocongYaw = THREE.MathUtils.damp(this.pocongYaw, Math.atan2(dx, dz), 2.5, dt);
      this.pocongHopY = Math.max(0, Math.sin(this.totalTime * 2.1) * 0.14);
      this.pocong.auraMat.color.setHex(0x6dd9b3);
      this.pocong.auraRing.scale.setScalar(1);
    } else if (this.pocongState === 'chase') {
      this.pocongYaw = Math.atan2(dx, dz);
      this.pocong.eyeLeftMat.color.setHex(enraged ? 0xffa8a8 : 0x9cf0c8);
      this.pocong.eyeRightMat.color.setHex(enraged ? 0xffa8a8 : 0x9cf0c8);
      this.pocong.eyelight.color.setHex(enraged ? 0xff6b6b : 0x70d9b8);
      this.pocong.auraMat.color.setHex(enraged ? 0xe05252 : 0x6dd9b3);
      this.pocong.auraRing.scale.setScalar(1.0 + Math.sin(this.totalTime * 4) * 0.08);

      if (this.pocongHopY <= 0.001 && this.pocongStateTimer <= 0) {
        this.pocongHopVel = enraged ? 6.2 : 5.4;
        this.pocongStateTimer = enraged ? 0.56 : 0.78;
        this.pocongSquash = 1.2;
        this.audio.playPocongHop();
      }
      if (this.pocongHopY > 0 || this.pocongHopVel > 0) {
        const hopSpeed = enraged ? 4.4 : this.chapter.enemy.speed;
        this.pocongPos.x += dirX * hopSpeed * dt;
        this.pocongPos.z += dirZ * hopSpeed * dt;
        targetLeanX = 0.24;
      }

      if (dist < 4.7 && this.pocongHopY <= 0.05) {
        this.pocongState = 'telegraph';
        this.pocongStateTimer = enraged ? 0.48 : 0.62;
        this.pocongLungeDir.set(dirX, 0, dirZ);
        this.pocongSquash = 0.76;
        this.audio.playPocongTelegraph();
      }
    } else if (this.pocongState === 'telegraph') {
      this.pocongYaw = Math.atan2(dx, dz);
      this.pocongLungeDir.set(dirX, 0, dirZ);
      targetLeanX = -0.34;
      this.pocong.eyeLeftMat.color.setHex(0xff5252);
      this.pocong.eyeRightMat.color.setHex(0xff5252);
      this.pocong.eyelight.color.setHex(0xff4444);
      this.pocong.auraMat.color.setHex(0xff4d4d);
      this.pocong.auraMat.opacity = 0.62;
      this.pocong.auraRing.scale.setScalar(1.38 + Math.sin(this.totalTime * 22) * 0.14);

      if (this.pocongStateTimer <= 0) {
        this.pocongState = 'lunge';
        this.pocongStateTimer = 0.34;
        this.pocongHopVel = 5.0;
        this.pocongDealtLungeHit = false;
        this.pocongSquash = 1.28;
        this.audio.playPocongHop();
      }
    } else if (this.pocongState === 'lunge') {
      targetLeanX = 0.45;
      const lungeSpeed = enraged ? 10.4 : 8.7;
      this.pocongPos.x += this.pocongLungeDir.x * lungeSpeed * dt;
      this.pocongPos.z += this.pocongLungeDir.z * lungeSpeed * dt;

      if (!this.pocongDealtLungeHit && dist < 1.38) {
        this.pocongDealtLungeHit = true;
        this.damagePlayer(this.pocongLungeDir.x, this.pocongLungeDir.z);
      }

      if (this.pocongStateTimer <= 0) {
        this.pocongState = 'recover';
        this.pocongStateTimer = enraged ? 0.56 : 0.85;
        this.pocong.auraMat.opacity = 0.28;
      }
    } else if (this.pocongState === 'recover') {
      this.pocong.auraRing.scale.setScalar(0.95);
      targetLeanX = 0.12;
      if (this.pocongStateTimer <= 0) {
        this.pocongState = 'chase';
        this.pocongStateTimer = 0.15;
      }
    } else if (this.pocongState === 'stagger') {
      targetLeanX = -0.26;
      if (this.pocongStateTimer <= 0) {
        this.pocongState = 'chase';
        this.pocongStateTimer = 0.2;
      }
    }

    if (this.pocongHopY > 0 || this.pocongHopVel > 0) {
      this.pocongHopY += this.pocongHopVel * dt;
      this.pocongHopVel -= 18 * dt;
      if (this.pocongHopY <= 0) {
        this.pocongHopY = 0;
        this.pocongHopVel = 0;
        this.pocongSquash = 0.84;
        _vA.copy(this.pocongPos).setY(0.15);
        this.spawnBurst(_vA, 0x9aa39a, 4, 1.5, 3, 0.7, 0.8);
      }
    }

    this.pocongPos.x = THREE.MathUtils.clamp(this.pocongPos.x, -7.8, 7.8);
    this.pocongPos.z = THREE.MathUtils.clamp(this.pocongPos.z, -38.8, -11.5);

    this.pocong.group.position.copy(this.pocongPos);
    this.pocong.group.rotation.y = this.pocongYaw;
    this.pocong.bodyPivot.position.y = this.pocongHopY;
    this.pocong.bodyPivot.rotation.x = THREE.MathUtils.damp(this.pocong.bodyPivot.rotation.x, targetLeanX, 10, dt);
    const invXZ = 1 / Math.sqrt(Math.max(0.5, this.pocongSquash));
    this.pocong.bodyPivot.scale.set(invXZ, this.pocongSquash, invXZ);
    this.pocong.shadowMesh.scale.setScalar(Math.max(0.6, 1 - this.pocongHopY * 0.22));
    this.pocong.auraRing.rotation.z += dt * (this.pocongState === 'telegraph' ? 2.5 : 0.6);
  }

  private damagePlayer(dirX: number, dirZ: number): void {
    if (this.invulnTimer > 0 || this.phase !== 'playing') return;
    this.playerHp = Math.max(0, this.playerHp - 20);
    this.invulnTimer = 1.25;
    this.damageFlash = 0.92;
    this.hitstopTimer = 0.06;
    this.shakeIntensity = 0.58;
    this.knockbackVel.set(dirX * 8.5, 0, dirZ * 8.5);
    this.audio.playPlayerHurt();

    _vA.copy(this.playerPos).setY(1.2);
    this.spawnBurst(_vA, 0xff6b57, 12, 4.0, 5.5, 0.95, 2.0);

    if (this.playerHp <= 0) {
      this.phase = 'gameover';
      this.audio.setCombatMode(false);
      this.febri.group.visible = true;
      this.audio.playGameOver();
    }
    this.emitHud();
  }

  private updateAtmosphere(dt: number): void {
    const calmBoost = 1 + this.worldCalmBlend * 0.85;
    for (const l of this.world.lanterns) {
      const flicker =
        0.88 +
        Math.sin(this.totalTime * 6.8 + l.phase) * 0.08 +
        Math.sin(this.totalTime * 15.2 + l.phase * 2) * 0.04;
      l.light.intensity = l.baseIntensity * flicker * calmBoost;
      const sc = (1.75 + (flicker - 0.88) * 1.4) * (1 + this.worldCalmBlend * 0.35);
      l.sprite.scale.set(sc, sc, 1);
    }

    const uFlick = 0.92 + Math.sin(this.totalTime * 7.2) * 0.08;
    this.darma.lanternLight.intensity = 8.5 * uFlick * calmBoost;

    if (this.worldCalmBlend > 0.02) {
      for (const w of this.world.windowMaterials) {
        if (!w.isLitInitially) {
          w.mat.emissive.setHex(0xff922b);
          w.mat.emissiveIntensity = 0.1 + this.worldCalmBlend * 1.35;
          w.mat.color.setHex(0xffcf7a).lerp(new THREE.Color(0x1a1e26), 1 - this.worldCalmBlend);
        }
      }
    }

    const posAttr = this.world.fireflies.geometry.attributes.position as THREE.BufferAttribute;
    const base = this.world.fireflyBasePos;
    for (let i = 0; i < posAttr.count; i++) {
      const bx = base[i * 3];
      const by = base[i * 3 + 1];
      const bz = base[i * 3 + 2];
      posAttr.setXYZ(
        i,
        bx + Math.sin(this.totalTime * 0.7 + i * 1.3) * 0.65,
        by + Math.sin(this.totalTime * 1.2 + i * 0.9) * 0.35,
        bz + Math.cos(this.totalTime * 0.55 + i * 1.7) * 0.55,
      );
    }
    posAttr.needsUpdate = true;

    this.world.bambooLeaves.rotation.z = Math.sin(this.totalTime * 0.65) * 0.012;
  }

  private updateParticles(dt: number): void {
    for (const p of this.particles) {
      if (!p.active) continue;
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.active = false;
        p.mesh.visible = false;
        continue;
      }
      const t = p.life / p.maxLife;
      p.vel.y -= p.gravity * dt;
      p.mesh.position.addScaledVector(p.vel, dt);
      p.mesh.rotation.x += dt * 4;
      p.mesh.rotation.y += dt * 5;
      p.mesh.scale.setScalar(p.scale0 * (1 - t * 0.85));
      (p.mesh.material as THREE.MeshBasicMaterial).opacity = 1 - t;
    }
  }

  private updateCamera(dt: number): void {
    const t = this.totalTime;

    if (this.phase === 'title') {
      _camTargetPos.set(Math.sin(t * 0.22) * 2.4 + 1.6, 3.6 + Math.sin(t * 0.18) * 0.3, 17.6);
      _camLookTarget.set(0, 2.0, -8.5);
    } else if (this.phase === 'prologue') {
      if (this.prologueIndex === 0) {
        _camTargetPos.set(Math.sin(t * 0.25) * 1.2 + 2.2, 4.2, 13.5);
        _camLookTarget.set(0, 2.1, -12);
      } else if (this.prologueIndex === 1) {
        _camTargetPos.set(1.6, 2.4, 2.4);
        _camLookTarget.set(-3.2, 1.45, -2.5);
      } else {
        _camTargetPos.set(1.4, 2.9, -18.5);
        _camLookTarget.set(0, 1.6, -31.5);
      }
    } else if (this.phase === 'dialog') {
      _camTargetPos.set(this.playerPos.x + 2.8, 2.45, this.playerPos.z + 3.6);
      if (this.activeNodeId === this.chapter.clueInspectionDialogId) {
        _camLookTarget.copy(CLUE_POS).setY(0.5);
      } else {
        _camLookTarget.set(
          (this.playerPos.x + VILLAGER_POS.x) * 0.5,
          1.35,
          (this.playerPos.z + VILLAGER_POS.z) * 0.5,
        );
      }
    } else if (this.phase === 'chapter_complete') {
      _camTargetPos.set(
        this.playerPos.x + Math.sin(t * 0.35) * 5.2,
        3.2,
        this.playerPos.z + Math.cos(t * 0.35) * 5.2,
      );
      _camLookTarget.set(this.playerPos.x, 1.45, this.playerPos.z);
    } else {
      // Orbitable third-person follow camera!
      const horiz = Math.cos(this.camPitch) * this.camDist;
      const vert = Math.sin(this.camPitch) * this.camDist + 1.55;
      _camTargetPos.set(
        this.playerPos.x + Math.sin(this.camYaw) * horiz,
        Math.max(1.8, vert),
        this.playerPos.z + Math.cos(this.camYaw) * horiz,
      );
      _camLookTarget.set(this.playerPos.x, 1.38, this.playerPos.z);
    }

    const dampSpeed = this.phase === 'prologue' ? 2.4 : this.phase === 'playing' ? 7.5 : 3.2;
    this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, _camTargetPos.x, dampSpeed, dt);
    this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, _camTargetPos.y, dampSpeed, dt);
    this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, _camTargetPos.z, dampSpeed, dt);

    _curLook.x = THREE.MathUtils.damp(_curLook.x, _camLookTarget.x, dampSpeed + 1, dt);
    _curLook.y = THREE.MathUtils.damp(_curLook.y, _camLookTarget.y, dampSpeed + 1, dt);
    _curLook.z = THREE.MathUtils.damp(_curLook.z, _camLookTarget.z, dampSpeed + 1, dt);

    let shakeX = 0;
    let shakeY = 0;
    if (this.shakeIntensity > 0.005) {
      shakeX = (Math.random() - 0.5) * this.shakeIntensity * 0.55;
      shakeY = (Math.random() - 0.5) * this.shakeIntensity * 0.42;
    }
    this.camera.lookAt(_curLook.x + shakeX, _curLook.y + shakeY, _curLook.z);
  }

  private emitHud(): void {
    const interact = this.getNearestInteract();
    const activeNode: DialogNode | null =
      this.phase === 'dialog' && this.activeNodeId
        ? this.chapter.dialogNodes[this.activeNodeId] ?? null
        : null;

    const jurusDef = JURUS_DEFS[this.activeJurusId];
    this.onHudUpdate({
      phase: this.phase,
      chapterId: this.chapter.id,
      chapterTitle: this.chapter.title,
      chapterSubtitle: this.chapter.subtitle,
      playerLevel: this.playerLevel,
      playerHp: this.playerHp,
      playerMaxHp: this.playerMaxHp,
      unlockedJurus: [...this.unlockedJurus],
      activeJurusId: this.activeJurusId,
      jurusCooldownRatio: Math.min(1, this.jurusCooldown / jurusDef.cooldownSec),
      jurusCooldownSec: Math.ceil(this.jurusCooldown * 10) / 10,
      jurusActive: this.jurusTimer > 0,
      enemyName: this.chapter.enemy.name,
      enemyHp: this.pocongHp,
      enemyMaxHp: this.pocongMaxHp,
      enemyEngaged: this.pocongEngaged,
      enemyDefeated: this.pocongState === 'defeated',
      enemyTelegraph: this.pocongState === 'telegraph',
      interactKind: interact.kind,
      interactLabel: interact.label,
      talkedToVillager: this.talkedToVillager,
      inspectedClue: this.inspectedClue,
      attackCooldownRatio: Math.min(1, this.attackCooldown / ATTACK_COOLDOWN),
      dodgeCooldownRatio: Math.min(1, this.dodgeCooldown / DODGE_COOLDOWN),
      damageFlash: this.damageFlash,
      prologueIndex: this.prologueIndex,
      prologueTotal: this.chapter.prologueBeats.length,
      prologueText: this.chapter.prologueBeats[this.prologueIndex] ?? '',
      activeNode,
      muted: this.audio.isMuted(),
      objectiveText: this.getObjectiveText(),
      relics: [...this.relics],
      toastText: this.toastText,
      hitsLanded: this.hitsLanded,
      elapsedSeconds: Math.floor(this.elapsedPlayTime),
      hasSave: this.hasSave,
      lastSavedText: this.lastSavedText,
      minimap: {
        player: { x: this.playerPos.x, z: this.playerPos.z, yaw: this.playerYaw, visible: true },
        villager: { x: VILLAGER_POS.x, z: VILLAGER_POS.z, visible: true },
        clue: { x: CLUE_POS.x, z: CLUE_POS.z, visible: !this.inspectedClue },
        enemy: { x: this.pocongPos.x, z: this.pocongPos.z, visible: this.pocongState !== 'defeated' },
        relic: { x: RELIC_DROP_POS.x, z: RELIC_DROP_POS.z, visible: this.relicDropped },
      },
    });
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleBlur);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.handleContextLost);
    this.renderer.domElement.removeEventListener('webglcontextrestored', this.handleContextRestored);

    this.audio.dispose();
    this.tex.dispose();
    this.scene.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const m = obj as THREE.Mesh;
        m.geometry?.dispose();
        if (Array.isArray(m.material)) {
          m.material.forEach((mat) => mat.dispose());
        } else {
          m.material?.dispose();
        }
      }
    });
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
