export type GameState = 'title' | 'playing' | 'paused' | 'gameover' | 'victory';

export type TileType =
  | 'grass'
  | 'dirt'
  | 'tilled'
  | 'watered'
  | 'water'
  | 'path'
  | 'wood_floor'
  | 'fence'
  | 'orc_ground'
  | 'cabin'
  | 'shipping_bin'
  | 'shop_stall'
  | 'bed';

export type CropType = 'parsnip' | 'pumpkin' | 'sunberry';

export interface CropInfo {
  id: CropType;
  name: string;
  seedPrice: number;
  sellPrice: number;
  daysToGrow: number;
  energyRestore: number;
  hpRestore: number;
  color: string;
  leafColor: string;
}

export interface TileData {
  x: number;
  y: number;
  type: TileType;
  crop?: {
    type: CropType;
    stage: number; // 0 = seed, 1 = sprout, 2 = growing, 3 = mature
    daysGrown: number;
    wateredToday: boolean;
  };
  obstacle?: 'tree' | 'rock' | 'weed' | 'totem';
  obstacleHp?: number;
}

export type ToolId =
  | 'sword'
  | 'hoe'
  | 'watering_can'
  | 'axe'
  | 'pickaxe'
  | 'seed_parsnip'
  | 'seed_pumpkin'
  | 'seed_sunberry'
  | 'crop_parsnip'
  | 'crop_pumpkin'
  | 'crop_sunberry'
  | 'wood_fence'
  | 'orc_tusk';

export interface HotbarSlot {
  id: ToolId;
  name: string;
  role: string;
  key: string;
  category: 'tool' | 'weapon' | 'seed' | 'crop' | 'build' | 'loot';
  count?: number; // undefined for permanent tools
  energyCost: number;
  sellValue?: number;
}

export type OrcArchetype = 'scout' | 'shaman' | 'brute' | 'warchief';

export type OrcBehaviorState =
  | 'idle'
  | 'patrol'
  | 'chase'
  | 'windup'
  | 'attack'
  | 'hitstun'
  | 'recover'
  | 'ko';

export interface OrcMob {
  id: string;
  archetype: OrcArchetype;
  name: string;
  x: number; // world pixel X
  y: number; // world pixel Y
  vx: number;
  vy: number;
  hp: number;
  maxHp: number;
  damage: number;
  speed: number;
  radius: number;
  state: OrcBehaviorState;
  stateTimer: number;
  facingX: number;
  facingY: number;
  hitFlashTimer: number;
  homeX: number;
  homeY: number;
  chargeDirX: number;
  chargeDirY: number;
  walkDist: number;
  scaleX: number;
  scaleY: number;
}

export interface Projectile {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  damage: number;
  fromPlayer: boolean;
  life: number;
  color: string;
  radius: number;
}

export interface FloatingText {
  active: boolean;
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

export interface Particle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
  gravity: number;
}

export interface PlayerState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  facingX: number;
  facingY: number;
  hp: number;
  maxHp: number;
  ghostHp: number;
  energy: number;
  maxEnergy: number;
  ghostEnergy: number;
  gold: number;
  waterCharge: number;
  maxWaterCharge: number;
  swordLevel: number;
  toolLevel: number;
  attackPhase: 'idle' | 'windup' | 'active' | 'recover';
  attackTimer: number;
  dashCooldown: number;
  dashTimer: number;
  invulnTimer: number;
  hitFlashTimer: number;
  walkDist: number;
  scaleX: number;
  scaleY: number;
}

export interface RunStatsSnapshot {
  day: number;
  goldEarned: number;
  cropsHarvested: number;
  orcsSlain: number;
  warchiefSlain: boolean;
  causeOfEnd: string;
}

export interface HudSnapshot {
  day: number;
  timeMinutes: number; // 360 (6:00 AM) to 1440 (12:00 AM)
  hp: number;
  maxHp: number;
  ghostHp: number;
  energy: number;
  maxEnergy: number;
  ghostEnergy: number;
  gold: number;
  waterCharge: number;
  maxWaterCharge: number;
  swordLevel: number;
  toolLevel: number;
  selectedSlotIndex: number;
  hotbar: HotbarSlot[];
  orcsAlive: number;
  orcsSlain: number;
  cropsHarvested: number;
  warchiefHp: number;
  warchiefMaxHp: number;
  nearbyInteractPrompt: string | null;
  shopOpen: boolean;
  activeNotice: string | null;
}
