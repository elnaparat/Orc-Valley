import React, { useEffect, useRef } from 'react';
import {
  CropType,
  FloatingText,
  GameState,
  HotbarSlot,
  HudSnapshot,
  OrcMob,
  Particle,
  PlayerState,
  Projectile,
  RunStatsSnapshot,
  TileData,
  ToolId,
} from '../game/types';
import {
  addOrIncrementHotbarItem,
  advanceMapDay,
  createInitialMap,
  CROPS,
  formatGameClock,
  harvestTile,
  INITIAL_HOTBAR,
  isTileWalkable,
  MAP_COLS,
  MAP_ROWS,
  placeFenceOnTile,
  plantSeedOnTile,
  spawnDayOrcs,
  TILE_SIZE,
  tillTile,
  trampleCropOnTile,
  waterTile,
} from '../game/rules';
import { sound } from '../game/sound';

export interface GameControllerApi {
  selectSlot: (idx: number) => void;
  buySeed: (id: ToolId, cost: number) => void;
  upgradeSword: () => void;
  upgradeTools: () => void;
  shipAllLootAndCrops: () => void;
  sleepInBed: () => void;
  closeShop: () => void;
  restartGame: () => void;
}

interface GameCanvasProps {
  gameState: GameState;
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onGameEnd: (outcome: 'victory' | 'gameover', stats: RunStatsSnapshot) => void;
  onTogglePause: () => void;
  controllerRef: React.MutableRefObject<GameControllerApi | null>;
}

const PARTICLE_POOL_SIZE = 140;
const PROJECTILE_POOL_SIZE = 32;
const FLOATING_TEXT_POOL_SIZE = 32;

export function GameCanvas({
  gameState,
  onHudUpdate,
  onGameEnd,
  onTogglePause,
  controllerRef,
}: GameCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const gameStateRef = useRef<GameState>(gameState);
  gameStateRef.current = gameState;

  const callbacksRef = useRef({ onHudUpdate, onGameEnd, onTogglePause });
  callbacksRef.current = { onHudUpdate, onGameEnd, onTogglePause };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Live canvas dimensions via ResizeObserver
    let viewWidth = window.innerWidth;
    let viewHeight = window.innerHeight;
    const updateSize = () => {
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      viewWidth = Math.max(320, rect.width || window.innerWidth);
      viewHeight = Math.max(240, rect.height || window.innerHeight);
      canvas.width = viewWidth;
      canvas.height = viewHeight;
    };
    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(canvas);

    // ==================== MUTABLE SIMULATION STATE ====================
    let mapGrid: TileData[][] = createInitialMap();
    let day = 1;
    let timeMinutes = 390; // 6:30 AM
    let hotbar: HotbarSlot[] = INITIAL_HOTBAR.map((s) => ({ ...s }));
    let selectedSlotIndex = 0;
    let orcs: OrcMob[] = spawnDayOrcs(1, true);
    let orcsSlain = 0;
    let cropsHarvested = 0;
    let totalGoldEarned = 120;
    let warchiefSlain = false;
    let shopOpen = false;
    let activeNotice: string | null = 'Welcome to Embervale! Harvest ripe parsnips below or fight Orcs to the East.';
    let noticeTimer = 6.0;

    // Hitstop & Camera Trauma
    let hitstopTimer = 0;
    let cameraTrauma = 0;
    let camX = 8 * TILE_SIZE;
    let camY = 12 * TILE_SIZE;
    let titlePanTime = 0;

    const createInitialPlayer = (): PlayerState => ({
      x: 9.5 * TILE_SIZE,
      y: 11.5 * TILE_SIZE, // Open 2-tile wide dirt path facing East/South
      vx: 0,
      vy: 0,
      facingX: 0,
      facingY: 1,
      hp: 100,
      maxHp: 100,
      ghostHp: 100,
      energy: 100,
      maxEnergy: 100,
      ghostEnergy: 100,
      gold: 120,
      waterCharge: 20,
      maxWaterCharge: 20,
      swordLevel: 1,
      toolLevel: 1,
      attackPhase: 'idle',
      attackTimer: 0,
      dashCooldown: 0,
      dashTimer: 0,
      invulnTimer: 0,
      hitFlashTimer: 0,
      walkDist: 0,
      scaleX: 1,
      scaleY: 1,
    });

    let player: PlayerState = createInitialPlayer();

    // Pre-allocated Zero-GC Ring Buffers
    const particles: Particle[] = Array.from({ length: PARTICLE_POOL_SIZE }, () => ({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      size: 4,
      color: '#ffffff',
      life: 0,
      maxLife: 1,
      gravity: 0,
    }));
    let particleHead = 0;

    const projectiles: Projectile[] = Array.from({ length: PROJECTILE_POOL_SIZE }, () => ({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      damage: 10,
      fromPlayer: false,
      life: 0,
      color: '#a855f7',
      radius: 6,
    }));
    let projectileHead = 0;

    const floatingTexts: FloatingText[] = Array.from({ length: FLOATING_TEXT_POOL_SIZE }, () => ({
      active: false,
      x: 0,
      y: 0,
      vy: -28,
      text: '',
      color: '#ffffff',
      life: 0,
      maxLife: 0.9,
    }));
    let floatingTextHead = 0;

    const spawnParticles = (
      x: number,
      y: number,
      count: number,
      color: string,
      speed = 90,
      size = 4,
      life = 0.4
    ) => {
      for (let i = 0; i < count; i++) {
        const p = particles[particleHead];
        particleHead = (particleHead + 1) % PARTICLE_POOL_SIZE;
        const angle = Math.random() * Math.PI * 2;
        const spd = speed * (0.4 + Math.random() * 0.8);
        p.active = true;
        p.x = x + (Math.random() - 0.5) * 10;
        p.y = y + (Math.random() - 0.5) * 10;
        p.vx = Math.cos(angle) * spd;
        p.vy = Math.sin(angle) * spd - 20;
        p.size = size * (0.75 + Math.random() * 0.5);
        p.color = color;
        p.life = life;
        p.maxLife = life;
        p.gravity = 160;
      }
    };

    const spawnFloatingText = (x: number, y: number, text: string, color = '#fef08a') => {
      const ft = floatingTexts[floatingTextHead];
      floatingTextHead = (floatingTextHead + 1) % FLOATING_TEXT_POOL_SIZE;
      ft.active = true;
      ft.x = x;
      ft.y = y - 16;
      ft.vy = -38;
      ft.text = text;
      ft.color = color;
      ft.life = 0.95;
      ft.maxLife = 0.95;
    };

    const spawnProjectile = (
      x: number,
      y: number,
      vx: number,
      vy: number,
      damage: number,
      fromPlayer: boolean,
      color: string
    ) => {
      const proj = projectiles[projectileHead];
      projectileHead = (projectileHead + 1) % PROJECTILE_POOL_SIZE;
      proj.active = true;
      proj.x = x;
      proj.y = y;
      proj.vx = vx;
      proj.vy = vy;
      proj.damage = damage;
      proj.fromPlayer = fromPlayer;
      proj.life = 2.4;
      proj.color = color;
      proj.radius = 7;
    };

    const showNotice = (msg: string, duration = 3.5) => {
      activeNotice = msg;
      noticeTimer = duration;
    };

    // ==================== INPUT HUB ====================
    const keysHeld = new Set<string>();
    const keysJustPressed = new Set<string>();
    let mouseWorldX = player.x;
    let mouseWorldY = player.y + TILE_SIZE;
    let mouseJustClicked = false;

    const screenToWorld = (clientX: number, clientY: number) => {
      const rect = canvas.getBoundingClientRect();
      const sx = clientX - rect.left;
      const sy = clientY - rect.top;
      return {
        wx: sx + camX - viewWidth / 2,
        wy: sy + camY - viewHeight / 2,
      };
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      const code = e.code;
      if (!keysHeld.has(code)) {
        keysJustPressed.add(code);
      }
      keysHeld.add(code);

      if (gameStateRef.current === 'playing') {
        if (code.startsWith('Digit')) {
          const num = parseInt(code.replace('Digit', ''), 10);
          if (num >= 1 && num <= hotbar.length) {
            selectedSlotIndex = num - 1;
            syncHud(true);
          }
        }
        if (code === 'Escape' || code === 'KeyP') {
          if (shopOpen) {
            shopOpen = false;
            syncHud(true);
          } else {
            callbacksRef.current.onTogglePause();
          }
        }
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      keysHeld.delete(e.code);
    };

    const clearInputs = () => {
      keysHeld.clear();
      keysJustPressed.clear();
      mouseJustClicked = false;
    };

    const handleMouseMove = (e: MouseEvent) => {
      const { wx, wy } = screenToWorld(e.clientX, e.clientY);
      mouseWorldX = wx;
      mouseWorldY = wy;
    };

    const handleMouseDown = (e: MouseEvent) => {
      if (e.button !== 0) return;
      if (gameStateRef.current !== 'playing' || shopOpen) return;
      const { wx, wy } = screenToWorld(e.clientX, e.clientY);
      mouseWorldX = wx;
      mouseWorldY = wy;
      const dx = wx - player.x;
      const dy = wy - player.y;
      const len = Math.hypot(dx, dy);
      if (len > 4) {
        player.facingX = dx / len;
        player.facingY = dy / len;
      }
      mouseJustClicked = true;
    };

    const handleWheel = (e: WheelEvent) => {
      if (gameStateRef.current !== 'playing' || shopOpen) return;
      const dir = e.deltaY > 0 ? 1 : -1;
      selectedSlotIndex = (selectedSlotIndex + dir + hotbar.length) % hotbar.length;
      syncHud(true);
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', clearInputs);
    canvas.addEventListener('mousemove', handleMouseMove);
    canvas.addEventListener('mousedown', handleMouseDown);
    canvas.addEventListener('wheel', handleWheel, { passive: true });

    // ==================== GAME ACTIONS & INTERACTIONS ====================
    const getTargetTileCoords = () => {
      const reach = TILE_SIZE * 0.95;
      const tx = Math.floor((player.x + player.facingX * reach) / TILE_SIZE);
      const ty = Math.floor((player.y + player.facingY * reach) / TILE_SIZE);
      return {
        tx: Math.max(0, Math.min(MAP_COLS - 1, tx)),
        ty: Math.max(0, Math.min(MAP_ROWS - 1, ty)),
      };
    };

    const checkNearbyInteractive = (): {
      type: 'bed' | 'shipping_bin' | 'shop_stall' | 'pond' | 'mature_crop' | null;
      prompt: string | null;
      cropTile?: { x: number; y: number };
    } => {
      const ptx = Math.floor(player.x / TILE_SIZE);
      const pty = Math.floor(player.y / TILE_SIZE);

      // Check 3x3 neighborhood around player
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const nx = ptx + dx;
          const ny = pty + dy;
          const tile = mapGrid[ny]?.[nx];
          if (!tile) continue;
          if (tile.type === 'bed') {
            return {
              type: 'bed',
              prompt: 'Press [E] Sleep Until Dawn (Restores HP/Stamina & Grows Watered Crops)',
            };
          }
          if (tile.type === 'shop_stall') {
            return {
              type: 'shop_stall',
              prompt: 'Press [E] Open Embervale Trading Post & Forge',
            };
          }
          if (tile.type === 'shipping_bin') {
            return {
              type: 'shipping_bin',
              prompt: 'Press [E] Ship Harvested Crops & Orc Spoils for Gold',
            };
          }
          if (tile.crop && tile.crop.stage >= 3) {
            return {
              type: 'mature_crop',
              prompt: `Press [E] Harvest Ripe ${CROPS[tile.crop.type].name}`,
              cropTile: { x: nx, y: ny },
            };
          }
          if (
            tile.type === 'water' &&
            hotbar[selectedSlotIndex]?.id === 'watering_can' &&
            player.waterCharge < player.maxWaterCharge
          ) {
            return {
              type: 'pond',
              prompt: 'Press [E] or [Space] Refill Copper Watering Can',
            };
          }
        }
      }
      return { type: null, prompt: null };
    };

    const shipAllLootAndCrops = () => {
      let totalSale = 0;
      hotbar = hotbar.map((slot) => {
        if (
          (slot.category === 'crop' || slot.category === 'loot') &&
          slot.count &&
          slot.count > 0 &&
          slot.sellValue
        ) {
          totalSale += slot.count * slot.sellValue;
          return { ...slot, count: 0 };
        }
        return slot;
      });

      if (totalSale > 0) {
        player.gold += totalSale;
        totalGoldEarned += totalSale;
        sound.playCoin();
        spawnFloatingText(player.x, player.y, `+${totalSale}g Shipped!`, '#fbbf24');
        showNotice(`Shipped harvest and Orc spoils for +${totalSale}g!`);
      } else {
        showNotice('No harvested crops or Orc Tusk trophies in your pack to ship.');
      }
      syncHud(true);
    };

    const sleepInBed = () => {
      shopOpen = false;
      day += 1;
      timeMinutes = 390; // 6:30 AM
      player.hp = player.maxHp;
      player.energy = player.maxEnergy;
      mapGrid = advanceMapDay(mapGrid);

      // Respawn Orcs in the Eastern Frontier (preserve Warchief death if already slain)
      const warchiefStillAlive = orcs.some((o) => o.archetype === 'warchief' && o.state !== 'ko');
      orcs = spawnDayOrcs(day, warchiefStillAlive && !warchiefSlain);

      sound.playHarvest();
      spawnParticles(player.x, player.y, 18, '#fbbf24', 110, 5, 0.55);
      spawnFloatingText(player.x, player.y, `Day ${day} Dawn!`, '#fde047');
      showNotice(
        `Day ${day} has dawned! Watered crops grew overnight and Orc patrols regrouped in the East.`
      );
      syncHud(true);
    };

    const performSwordSlash = () => {
      player.attackPhase = 'windup';
      player.attackTimer = 0.06;
      player.scaleX = 1.18;
      player.scaleY = 0.84;
      sound.playSwordSwing();

      const slashRange = 64;
      const slashCenterX = player.x + player.facingX * 36;
      const slashCenterY = player.y + player.facingY * 36;
      const baseDamage = 20 + (player.swordLevel - 1) * 14;

      // Also clear weeds or harvest mature crops in front tile with scythe/blade
      const { tx, ty } = getTargetTileCoords();
      const targetTile = mapGrid[ty]?.[tx];
      if (targetTile) {
        if (targetTile.obstacle === 'weed') {
          mapGrid[ty][tx] = { ...targetTile, obstacle: undefined, obstacleHp: undefined };
          spawnParticles(
            (tx + 0.5) * TILE_SIZE,
            (ty + 0.5) * TILE_SIZE,
            8,
            '#4ade80',
            80,
            4,
            0.35
          );
          if (Math.random() < 0.45) {
            hotbar = addOrIncrementHotbarItem(hotbar, 'seed_parsnip', 1);
            spawnFloatingText(
              (tx + 0.5) * TILE_SIZE,
              (ty + 0.5) * TILE_SIZE,
              '+1 Parsnip Seed',
              '#86efac'
            );
          }
        } else if (targetTile.crop && targetTile.crop.stage >= 3) {
          const harv = harvestTile(targetTile);
          if (harv.harvested) {
            mapGrid[ty][tx] = harv.updated;
            const cropItemId = `crop_${harv.harvested}` as ToolId;
            hotbar = addOrIncrementHotbarItem(hotbar, cropItemId, 1);
            cropsHarvested += 1;
            sound.playHarvest();
            spawnParticles(
              (tx + 0.5) * TILE_SIZE,
              (ty + 0.5) * TILE_SIZE,
              12,
              CROPS[harv.harvested].color,
              95,
              5,
              0.45
            );
            spawnFloatingText(
              (tx + 0.5) * TILE_SIZE,
              (ty + 0.5) * TILE_SIZE,
              `+1 ${CROPS[harv.harvested].name}`,
              '#fde047'
            );
          }
        }
      }

      // Check Orc hits
      let hitCount = 0;
      for (const orc of orcs) {
        if (orc.state === 'ko') continue;
        const dist = Math.hypot(orc.x - slashCenterX, orc.y - slashCenterY);
        if (dist <= slashRange + orc.radius) {
          hitCount++;
          orc.hp -= baseDamage;
          orc.hitFlashTimer = 0.08;
          orc.scaleX = 1.25;
          orc.scaleY = 0.78;

          // Directional knockback impulse
          const kAngle = Math.atan2(orc.y - player.y, orc.x - player.x);
          const knockForce = orc.archetype === 'warchief' ? 140 : orc.archetype === 'brute' ? 190 : 260;
          orc.vx = Math.cos(kAngle) * knockForce;
          orc.vy = Math.sin(kAngle) * knockForce;

          if (orc.hp <= 0) {
            orc.hp = 0;
            orc.state = 'ko';
            orc.stateTimer = 0.42; // 0.42s KO topple transition
            orcsSlain += 1;
            sound.playOrcHit(true);
            hitstopTimer = 0.065;
            cameraTrauma = Math.min(1, cameraTrauma + 0.45);
            spawnParticles(orc.x, orc.y, 22, '#ef4444', 145, 5.5, 0.55);

            // Orc Loot Drops (Gold + Orc Tusk + Rare Sunberry Seeds)
            const goldDrop =
              orc.archetype === 'warchief'
                ? 250
                : orc.archetype === 'brute'
                  ? 55
                  : orc.archetype === 'shaman'
                    ? 40
                    : 28;
            player.gold += goldDrop;
            totalGoldEarned += goldDrop;
            hotbar = addOrIncrementHotbarItem(
              hotbar,
              'orc_tusk',
              orc.archetype === 'brute' ? 2 : 1
            );

            // Drop rare Sunberry Seeds from Shamans or Brutes
            if (orc.archetype === 'shaman' || orc.archetype === 'brute') {
              hotbar = addOrIncrementHotbarItem(hotbar, 'seed_sunberry', 1);
              spawnFloatingText(
                orc.x,
                orc.y - 18,
                `+${goldDrop}g · +Tusk · +Sunberry Seed!`,
                '#fde047'
              );
            } else {
              spawnFloatingText(orc.x, orc.y, `+${goldDrop}g & Orc Tusk!`, '#fbbf24');
            }

            if (orc.archetype === 'warchief') {
              warchiefSlain = true;
              sound.playVictoryFanfare();
              showNotice('Warchief Grommash has been vanquished! Embervale is safe!');
              setTimeout(() => {
                callbacksRef.current.onGameEnd('victory', {
                  day,
                  goldEarned: totalGoldEarned,
                  cropsHarvested,
                  orcsSlain,
                  warchiefSlain: true,
                  causeOfEnd:
                    'You cultivated a thriving homestead and shattered Warchief Grommash’s warband!',
                });
              }, 550);
            }
          } else {
            if (orc.state !== 'windup') {
              orc.state = 'hitstun';
              orc.stateTimer = 0.18;
            }
            sound.playOrcHit(false);
            hitstopTimer = 0.04;
            cameraTrauma = Math.min(1, cameraTrauma + 0.24);
            spawnParticles(orc.x, orc.y, 12, '#f97316', 110, 4.5, 0.35);
            spawnFloatingText(orc.x, orc.y, `-${baseDamage}`, '#fca5a5');
          }
        }
      }

      if (hitCount > 0) {
        player.energy = Math.max(0, player.energy - 2);
      }
    };

    const useEquippedToolOrItem = () => {
      if (shopOpen) return;
      const slot = hotbar[selectedSlotIndex];
      if (!slot) return;

      if (slot.id === 'sword') {
        if (player.attackPhase === 'idle') {
          performSwordSlash();
          syncHud(true);
        }
        return;
      }

      const { tx, ty } = getTargetTileCoords();
      const targetTile = mapGrid[ty]?.[tx];
      if (!targetTile) return;
      const tileCenterX = (tx + 0.5) * TILE_SIZE;
      const tileCenterY = (ty + 0.5) * TILE_SIZE;

      // Consume edible crop if holding a harvested crop
      if (slot.category === 'crop' && slot.count && slot.count > 0) {
        const cropKey = slot.id.replace('crop_', '') as CropType;
        const info = CROPS[cropKey];
        if (info) {
          hotbar = addOrIncrementHotbarItem(hotbar, slot.id, -1);
          player.energy = Math.min(player.maxEnergy, player.energy + info.energyRestore);
          player.hp = Math.min(player.maxHp, player.hp + info.hpRestore);
          sound.playHarvest();
          spawnParticles(player.x, player.y, 12, '#4ade80', 85, 4, 0.4);
          spawnFloatingText(
            player.x,
            player.y,
            `+${info.energyRestore} Stamina · +${info.hpRestore} HP`,
            '#86efac'
          );
          syncHud(true);
        }
        return;
      }

      // Place Wood Fence
      if (slot.id === 'wood_fence') {
        if (!slot.count || slot.count <= 0) {
          showNotice('Out of Wood Fence posts! Chop trees with your Axe or buy more at the stall.');
          return;
        }
        const res = placeFenceOnTile(targetTile);
        if (res.placed) {
          mapGrid[ty][tx] = res.updated;
          hotbar = addOrIncrementHotbarItem(hotbar, 'wood_fence', -1);
          sound.playTill();
          spawnParticles(tileCenterX, tileCenterY, 10, '#d97706', 80, 4, 0.35);
          spawnFloatingText(tileCenterX, tileCenterY, 'Fence Built', '#fcd34d');
          syncHud(true);
        } else {
          showNotice('Place Wood Fences on clear grass, dirt, or path tiles.');
        }
        return;
      }

      if (player.energy < slot.energyCost) {
        spawnFloatingText(player.x, player.y, 'Low Stamina! Eat or Sleep', '#f87171');
        showNotice('Too exhausted! Eat a harvested crop [Slot 8] or sleep in your farmhouse bed.');
        return;
      }

      if (slot.id === 'hoe') {
        const res = tillTile(targetTile);
        if (res.changed) {
          mapGrid[ty][tx] = res.updated;
          player.energy = Math.max(0, player.energy - slot.energyCost);
          player.scaleX = 1.14;
          player.scaleY = 0.88;
          sound.playTill();
          spawnParticles(tileCenterX, tileCenterY, 10, '#92400e', 75, 4, 0.35);
          syncHud(true);
        } else {
          showNotice('Aim at clear dirt or grass to till soil for planting.');
        }
        return;
      }

      if (slot.id === 'watering_can') {
        // Check if near pond to refill
        const nearby = checkNearbyInteractive();
        if (nearby.type === 'pond' || targetTile.type === 'water') {
          player.waterCharge = player.maxWaterCharge;
          sound.playWater();
          spawnParticles(tileCenterX, tileCenterY, 14, '#38bdf8', 90, 4.5, 0.45);
          spawnFloatingText(player.x, player.y, 'Can Refilled!', '#7dd3fc');
          syncHud(true);
          return;
        }
        if (player.waterCharge <= 0) {
          spawnFloatingText(player.x, player.y, 'Water Can Empty!', '#38bdf8');
          showNotice('Refill your Copper Watering Can at the southwestern homestead pond!');
          return;
        }
        const res = waterTile(targetTile);
        if (res.changed) {
          mapGrid[ty][tx] = res.updated;
          player.waterCharge = Math.max(0, player.waterCharge - 1);
          player.energy = Math.max(0, player.energy - slot.energyCost);
          sound.playWater();
          spawnParticles(tileCenterX, tileCenterY, 10, '#38bdf8', 70, 4, 0.35);
          syncHud(true);
        }
        return;
      }

      if (slot.id === 'axe') {
        if (targetTile.obstacle === 'tree' || targetTile.obstacle === 'totem') {
          const hp = (targetTile.obstacleHp || 2) - 1;
          player.energy = Math.max(0, player.energy - slot.energyCost);
          player.scaleX = 1.16;
          player.scaleY = 0.86;
          sound.playTill();
          spawnParticles(tileCenterX, tileCenterY, 12, '#b45309', 95, 4.5, 0.4);
          if (hp <= 0) {
            const wasTotem = targetTile.obstacle === 'totem';
            mapGrid[ty][tx] = { ...targetTile, obstacle: undefined, obstacleHp: undefined };
            if (wasTotem) {
              player.gold += 45;
              totalGoldEarned += 45;
              sound.playCoin();
              spawnFloatingText(tileCenterX, tileCenterY, '+45g Totem Shattered!', '#fbbf24');
            } else {
              hotbar = addOrIncrementHotbarItem(hotbar, 'wood_fence', 2);
              spawnFloatingText(tileCenterX, tileCenterY, '+2 Wood Fence Posts', '#fcd34d');
            }
          } else {
            mapGrid[ty][tx] = { ...targetTile, obstacleHp: hp };
          }
          syncHud(true);
        }
        return;
      }

      if (slot.id === 'pickaxe') {
        if (targetTile.obstacle === 'rock') {
          const hp = (targetTile.obstacleHp || 2) - 1;
          player.energy = Math.max(0, player.energy - slot.energyCost);
          player.scaleX = 1.16;
          player.scaleY = 0.86;
          sound.playTill();
          spawnParticles(tileCenterX, tileCenterY, 12, '#94a3b8', 95, 4.5, 0.4);
          if (hp <= 0) {
            mapGrid[ty][tx] = { ...targetTile, obstacle: undefined, obstacleHp: undefined };
            player.gold += 20;
            totalGoldEarned += 20;
            spawnFloatingText(tileCenterX, tileCenterY, '+20g Iron Ore', '#cbd5e1');
          } else {
            mapGrid[ty][tx] = { ...targetTile, obstacleHp: hp };
          }
          syncHud(true);
        } else if (targetTile.type === 'fence') {
          mapGrid[ty][tx] = { ...targetTile, type: 'dirt' };
          hotbar = addOrIncrementHotbarItem(hotbar, 'wood_fence', 1);
          sound.playTill();
          spawnFloatingText(tileCenterX, tileCenterY, '+1 Fence Recovered', '#fcd34d');
          syncHud(true);
        } else if (targetTile.type === 'tilled' && !targetTile.crop) {
          mapGrid[ty][tx] = { ...targetTile, type: 'dirt' };
          sound.playTill();
          syncHud(true);
        }
        return;
      }

      if (slot.category === 'seed') {
        if (!slot.count || slot.count <= 0) {
          showNotice(`Out of ${slot.name}! Visit the Trading Post stall to buy more seeds.`);
          return;
        }
        const cropKey = slot.id.replace('seed_', '') as CropType;
        const res = plantSeedOnTile(targetTile, cropKey);
        if (res.planted) {
          mapGrid[ty][tx] = res.updated;
          hotbar = addOrIncrementHotbarItem(hotbar, slot.id, -1);
          player.energy = Math.max(0, player.energy - slot.energyCost);
          sound.playPlant();
          spawnParticles(tileCenterX, tileCenterY, 8, CROPS[cropKey].color, 65, 3.5, 0.35);
          spawnFloatingText(tileCenterX, tileCenterY, `Planted ${CROPS[cropKey].name}`, '#bef264');
          syncHud(true);
        } else {
          showNotice('Till soil with your Iron Hoe [2] before planting seeds!');
        }
      }
    };

    const handleContextualInteract = () => {
      const nearby = checkNearbyInteractive();
      if (nearby.type === 'bed') {
        sleepInBed();
        return;
      }
      if (nearby.type === 'shop_stall') {
        shopOpen = !shopOpen;
        syncHud(true);
        return;
      }
      if (nearby.type === 'shipping_bin') {
        shipAllLootAndCrops();
        return;
      }
      if (nearby.type === 'mature_crop' && nearby.cropTile) {
        const { x, y } = nearby.cropTile;
        const tile = mapGrid[y][x];
        const harv = harvestTile(tile);
        if (harv.harvested) {
          mapGrid[y][x] = harv.updated;
          const cropItemId = `crop_${harv.harvested}` as ToolId;
          hotbar = addOrIncrementHotbarItem(hotbar, cropItemId, 1);
          cropsHarvested += 1;
          sound.playHarvest();
          spawnParticles(
            (x + 0.5) * TILE_SIZE,
            (y + 0.5) * TILE_SIZE,
            12,
            CROPS[harv.harvested].color,
            95,
            5,
            0.45
          );
          spawnFloatingText(
            (x + 0.5) * TILE_SIZE,
            (y + 0.5) * TILE_SIZE,
            `+1 ${CROPS[harv.harvested].name}`,
            '#fde047'
          );
          syncHud(true);
        }
        return;
      }
      if (nearby.type === 'pond') {
        player.waterCharge = player.maxWaterCharge;
        sound.playWater();
        spawnFloatingText(player.x, player.y, 'Can Refilled!', '#7dd3fc');
        syncHud(true);
      }
    };

    // Expose Controller API to React HUD
    const resetSimulation = () => {
      mapGrid = createInitialMap();
      day = 1;
      timeMinutes = 390;
      hotbar = INITIAL_HOTBAR.map((s) => ({ ...s }));
      selectedSlotIndex = 0;
      orcs = spawnDayOrcs(1, true);
      orcsSlain = 0;
      cropsHarvested = 0;
      totalGoldEarned = 120;
      warchiefSlain = false;
      shopOpen = false;
      player = createInitialPlayer();
      clearInputs();
      syncHud(true);
    };

    controllerRef.current = {
      selectSlot: (idx: number) => {
        selectedSlotIndex = idx;
        syncHud(true);
      },
      buySeed: (id: ToolId, cost: number) => {
        if (player.gold < cost) {
          showNotice('Not enough gold! Ship crops or slay Orcs for gold.');
          return;
        }
        player.gold -= cost;
        const qty = id === 'wood_fence' ? 2 : 1;
        hotbar = addOrIncrementHotbarItem(hotbar, id, qty);
        sound.playCoin();
        syncHud(true);
      },
      upgradeSword: () => {
        const cost = 120 * player.swordLevel;
        if (player.gold < cost) {
          showNotice(`Need ${cost}g to sharpen your Homestead Blade.`);
          return;
        }
        player.gold -= cost;
        player.swordLevel += 1;
        sound.playVictoryFanfare();
        spawnFloatingText(player.x, player.y, `Blade Lv.${player.swordLevel}!`, '#fde047');
        syncHud(true);
      },
      upgradeTools: () => {
        const cost = 100 * player.toolLevel;
        if (player.gold < cost) {
          showNotice(`Need ${cost}g to temper your homestead tools.`);
          return;
        }
        player.gold -= cost;
        player.toolLevel += 1;
        player.maxEnergy += 25;
        player.energy = player.maxEnergy;
        player.maxWaterCharge += 10;
        player.waterCharge = player.maxWaterCharge;
        sound.playVictoryFanfare();
        spawnFloatingText(player.x, player.y, `Tools Lv.${player.toolLevel}!`, '#86efac');
        syncHud(true);
      },
      shipAllLootAndCrops,
      sleepInBed,
      closeShop: () => {
        shopOpen = !shopOpen;
        syncHud(true);
      },
      restartGame: resetSimulation,
    };

    // ==================== HUD DISCRETE-CHANGE SYNC ====================
    let lastHudSignature = '';
    const syncHud = (force = false) => {
      const warchief = orcs.find((o) => o.archetype === 'warchief' && o.state !== 'ko');
      const nearby = checkNearbyInteractive();
      const orcsAliveCount = orcs.filter((o) => o.state !== 'ko').length;
      const clockTenMinBucket = Math.floor(timeMinutes / 10);
      const hpInt = Math.round(player.hp);
      const ghostHpInt = Math.round(player.ghostHp);
      const energyInt = Math.round(player.energy);
      const ghostEnergyInt = Math.round(player.ghostEnergy);
      const goldInt = Math.round(player.gold);
      const wHpInt = warchief ? Math.round(warchief.hp) : 0;
      const noticeVal = noticeTimer > 0 ? activeNotice : null;

      const sig = `${day}|${clockTenMinBucket}|${hpInt}|${ghostHpInt}|${energyInt}|${ghostEnergyInt}|${goldInt}|${player.waterCharge}|${player.swordLevel}|${player.toolLevel}|${selectedSlotIndex}|${orcsAliveCount}|${orcsSlain}|${cropsHarvested}|${wHpInt}|${nearby.prompt || ''}|${shopOpen}|${noticeVal || ''}`;

      if (!force && sig === lastHudSignature) return;
      lastHudSignature = sig;

      callbacksRef.current.onHudUpdate({
        day,
        timeMinutes,
        hp: player.hp,
        maxHp: player.maxHp,
        ghostHp: player.ghostHp,
        energy: player.energy,
        maxEnergy: player.maxEnergy,
        ghostEnergy: player.ghostEnergy,
        gold: player.gold,
        waterCharge: player.waterCharge,
        maxWaterCharge: player.maxWaterCharge,
        swordLevel: player.swordLevel,
        toolLevel: player.toolLevel,
        selectedSlotIndex,
        hotbar: [...hotbar],
        orcsAlive: orcsAliveCount,
        orcsSlain,
        cropsHarvested,
        warchiefHp: warchief ? warchief.hp : 0,
        warchiefMaxHp: warchief ? warchief.maxHp : 220,
        nearbyInteractPrompt: nearby.prompt,
        shopOpen,
        activeNotice: noticeVal,
      });
    };

    // ==================== COLLISION HELPERS ====================
    const canMoveTo = (wx: number, wy: number, radius = 13): boolean => {
      const points = [
        { x: wx - radius, y: wy - radius },
        { x: wx + radius, y: wy - radius },
        { x: wx - radius, y: wy + radius },
        { x: wx + radius, y: wy + radius },
      ];
      for (const pt of points) {
        const tx = Math.floor(pt.x / TILE_SIZE);
        const ty = Math.floor(pt.y / TILE_SIZE);
        if (!isTileWalkable(mapGrid[ty]?.[tx])) {
          return false;
        }
      }
      return true;
    };

    // ==================== MAIN 60FPS SIMULATION STEP ====================
    let lastFrameTime = performance.now();
    let rafId = 0;

    const damagePlayer = (amount: number, sourceX: number, sourceY: number) => {
      if (player.invulnTimer > 0 || gameStateRef.current !== 'playing') return;
      player.hp = Math.max(0, player.hp - amount);
      player.invulnTimer = 0.65;
      player.hitFlashTimer = 0.12;
      player.scaleX = 1.24;
      player.scaleY = 0.76;
      hitstopTimer = 0.055;
      cameraTrauma = Math.min(1, cameraTrauma + 0.45);
      sound.playPlayerHurt();

      const angle = Math.atan2(player.y - sourceY, player.x - sourceX);
      const kx = player.x + Math.cos(angle) * 20;
      const ky = player.y + Math.sin(angle) * 20;
      if (canMoveTo(kx, player.y)) player.x = kx;
      if (canMoveTo(player.x, ky)) player.y = ky;

      spawnParticles(player.x, player.y, 16, '#ef4444', 120, 4.5, 0.45);
      spawnFloatingText(player.x, player.y, `-${amount} HP`, '#f87171');
      syncHud(true);

      if (player.hp <= 0) {
        setTimeout(() => {
          callbacksRef.current.onGameEnd('gameover', {
            day,
            goldEarned: totalGoldEarned,
            cropsHarvested,
            orcsSlain,
            warchiefSlain,
            causeOfEnd: 'You were overwhelmed in combat by the Orc Warband.',
          });
        }, 450);
      }
    };

    const stepSimulation = (rawDt: number) => {
      const dt = Math.min(rawDt, 0.05);

      // Camera trauma decay & squash recovery always tick in real dt
      cameraTrauma = Math.max(0, cameraTrauma - dt * 1.8);
      player.scaleX += (1 - player.scaleX) * Math.min(1, dt * 14);
      player.scaleY += (1 - player.scaleY) * Math.min(1, dt * 14);
      player.ghostHp += (player.hp - player.ghostHp) * Math.min(1, dt * 4.5);
      player.ghostEnergy += (player.energy - player.ghostEnergy) * Math.min(1, dt * 5.0);

      if (noticeTimer > 0) {
        noticeTimer = Math.max(0, noticeTimer - dt);
      }

      // Title screen live camera tour (clamped to map bounds)
      const minCamX = Math.min((MAP_COLS * TILE_SIZE) / 2, viewWidth / 2);
      const maxCamX = Math.max((MAP_COLS * TILE_SIZE) / 2, MAP_COLS * TILE_SIZE - viewWidth / 2);
      const minCamY = Math.min((MAP_ROWS * TILE_SIZE) / 2, viewHeight / 2);
      const maxCamY = Math.max((MAP_ROWS * TILE_SIZE) / 2, MAP_ROWS * TILE_SIZE - viewHeight / 2);

      if (gameStateRef.current === 'title') {
        titlePanTime += dt;
        const rawTargetX = 16 * TILE_SIZE + Math.sin(titlePanTime * 0.35) * 3.5 * TILE_SIZE;
        const rawTargetY = 12 * TILE_SIZE + Math.cos(titlePanTime * 0.25) * 2.0 * TILE_SIZE;
        const targetCamX = Math.max(minCamX, Math.min(maxCamX, rawTargetX));
        const targetCamY = Math.max(minCamY, Math.min(maxCamY, rawTargetY));
        camX += (targetCamX - camX) * Math.min(1, dt * 3);
        camY += (targetCamY - camY) * Math.min(1, dt * 3);
        keysJustPressed.clear();
        mouseJustClicked = false;
        return;
      }

      if (gameStateRef.current !== 'playing') {
        keysJustPressed.clear();
        mouseJustClicked = false;
        return;
      }

      // Hitstop pauses gameplay physics while keeping visual shake/flashes active
      if (hitstopTimer > 0) {
        hitstopTimer = Math.max(0, hitstopTimer - dt);
        return;
      }

      if (!shopOpen) {
        // Advance Day/Night Clock (1 real second = 8 in-game minutes)
        timeMinutes += dt * 8;
        if (timeMinutes >= 1440) {
          // Passed midnight exhaustion -> auto-dawn next day
          sleepInBed();
        }
      }

      // Handle one-shot edge triggers
      if (keysJustPressed.has('KeyE')) {
        handleContextualInteract();
      }
      if (keysJustPressed.has('KeyB')) {
        shopOpen = !shopOpen;
        syncHud(true);
      }
      if (
        (keysJustPressed.has('Space') || mouseJustClicked) &&
        !shopOpen
      ) {
        useEquippedToolOrItem();
      }

      // Dash (Shift)
      if (player.dashCooldown > 0) player.dashCooldown = Math.max(0, player.dashCooldown - dt);
      if (player.dashTimer > 0) player.dashTimer = Math.max(0, player.dashTimer - dt);
      if (
        (keysJustPressed.has('ShiftLeft') || keysJustPressed.has('ShiftRight')) &&
        player.dashCooldown <= 0 &&
        player.energy >= 5 &&
        !shopOpen
      ) {
        player.dashTimer = 0.16;
        player.dashCooldown = 0.65;
        player.energy = Math.max(0, player.energy - 5);
        player.scaleX = 1.22;
        player.scaleY = 0.8;
        spawnParticles(player.x, player.y, 8, '#fde68a', 95, 3.5, 0.28);
      }

      keysJustPressed.clear();
      mouseJustClicked = false;

      // Player Movement
      let moveX = 0;
      let moveY = 0;
      if (!shopOpen) {
        if (keysHeld.has('KeyW') || keysHeld.has('ArrowUp')) moveY -= 1;
        if (keysHeld.has('KeyS') || keysHeld.has('ArrowDown')) moveY += 1;
        if (keysHeld.has('KeyA') || keysHeld.has('ArrowLeft')) moveX -= 1;
        if (keysHeld.has('KeyD') || keysHeld.has('ArrowRight')) moveX += 1;
      }

      if (moveX !== 0 || moveY !== 0) {
        const len = Math.hypot(moveX, moveY);
        moveX /= len;
        moveY /= len;
        player.facingX = moveX;
        player.facingY = moveY;
      }

      const speedMult = player.dashTimer > 0 ? 2.35 : 1.0;
      const moveSpeed = 175 * speedMult;
      const nextX = player.x + moveX * moveSpeed * dt;
      const nextY = player.y + moveY * moveSpeed * dt;

      if (canMoveTo(nextX, player.y)) player.x = nextX;
      if (canMoveTo(player.x, nextY)) player.y = nextY;

      if (moveX !== 0 || moveY !== 0) {
        player.walkDist += moveSpeed * dt;
      }

      // Attack swing phase timer
      if (player.attackPhase !== 'idle') {
        player.attackTimer -= dt;
        if (player.attackTimer <= 0) {
          if (player.attackPhase === 'windup') {
            player.attackPhase = 'active';
            player.attackTimer = 0.12;
          } else if (player.attackPhase === 'active') {
            player.attackPhase = 'recover';
            player.attackTimer = 0.08;
          } else {
            player.attackPhase = 'idle';
          }
        }
      }

      if (player.invulnTimer > 0) player.invulnTimer = Math.max(0, player.invulnTimer - dt);
      if (player.hitFlashTimer > 0) player.hitFlashTimer = Math.max(0, player.hitFlashTimer - dt);

      // Smooth Camera Follow (Clamped to Map Bounds so zero dark void shows on edges)
      const clampedTargetX = Math.max(minCamX, Math.min(maxCamX, player.x));
      const clampedTargetY = Math.max(minCamY, Math.min(maxCamY, player.y));
      camX += (clampedTargetX - camX) * Math.min(1, dt * 8.5);
      camY += (clampedTargetY - camY) * Math.min(1, dt * 8.5);
      camX = Math.max(minCamX, Math.min(maxCamX, camX));
      camY = Math.max(minCamY, Math.min(maxCamY, camY));

      // ==================== ORC ARCHETYPE AI & CROWD TOKEN POOL ====================
      const clock = formatGameClock(timeMinutes);
      let activeAttackers = orcs.filter(
        (o) => o.state === 'windup' || o.state === 'attack'
      ).length;
      const maxConcurrentAttackers = 3;

      for (let i = orcs.length - 1; i >= 0; i--) {
        const orc = orcs[i];
        orc.scaleX += (1 - orc.scaleX) * Math.min(1, dt * 12);
        orc.scaleY += (1 - orc.scaleY) * Math.min(1, dt * 12);
        if (orc.hitFlashTimer > 0) orc.hitFlashTimer = Math.max(0, orc.hitFlashTimer - dt);

        if (orc.state === 'ko') {
          orc.stateTimer -= dt;
          orc.x += orc.vx * dt;
          orc.y += orc.vy * dt;
          orc.vx *= 0.88;
          orc.vy *= 0.88;
          if (orc.stateTimer <= 0) {
            orcs.splice(i, 1);
          }
          continue;
        }

        // Apply knockback velocity decay
        if (Math.hypot(orc.vx, orc.vy) > 5) {
          const kx = orc.x + orc.vx * dt;
          const ky = orc.y + orc.vy * dt;
          if (canMoveTo(kx, orc.y, orc.radius * 0.7)) orc.x = kx;
          if (canMoveTo(orc.x, ky, orc.radius * 0.7)) orc.y = ky;
          orc.vx *= Math.pow(0.05, dt);
          orc.vy *= Math.pow(0.05, dt);
        }

        if (orc.state === 'hitstun') {
          orc.stateTimer -= dt;
          if (orc.stateTimer <= 0) {
            orc.state = 'chase';
          }
          continue;
        }

        const dx = player.x - orc.x;
        const dy = player.y - orc.y;
        const distToPlayer = Math.hypot(dx, dy);
        const aggroRadius = clock.isNightRaid ? 440 : 250;

        // Nighttime Farming-Combat Synergy: Orcs trample unfenced crops if they step on them
        if (clock.isNightRaid) {
          const otx = Math.floor(orc.x / TILE_SIZE);
          const oty = Math.floor(orc.y / TILE_SIZE);
          const underfoot = mapGrid[oty]?.[otx];
          if (underfoot && underfoot.crop) {
            const tramp = trampleCropOnTile(underfoot);
            if (tramp.trampled) {
              mapGrid[oty][otx] = tramp.updated;
              spawnParticles(orc.x, orc.y, 10, '#ef4444', 80, 4, 0.4);
              spawnFloatingText(orc.x, orc.y, 'Crop Trampled!', '#f87171');
            }
          }
        }

        if (orc.state === 'patrol' || orc.state === 'idle') {
          orc.stateTimer -= dt;
          if (distToPlayer <= aggroRadius) {
            orc.state = 'chase';
          } else if (orc.stateTimer <= 0) {
            // Pick a patrol direction (bias westward during night raid)
            const angle = clock.isNightRaid
              ? Math.PI + (Math.random() - 0.5) * 1.1
              : Math.random() * Math.PI * 2;
            orc.facingX = Math.cos(angle);
            orc.facingY = Math.sin(angle);
            orc.stateTimer = 1.6 + Math.random() * 1.5;
          } else {
            const px = orc.x + orc.facingX * orc.speed * 0.45 * dt;
            const py = orc.y + orc.facingY * orc.speed * 0.45 * dt;
            if (canMoveTo(px, py, orc.radius * 0.7)) {
              orc.x = px;
              orc.y = py;
              orc.walkDist += orc.speed * 0.45 * dt;
            } else {
              orc.facingX = -orc.facingX;
              orc.facingY = -orc.facingY;
            }
          }
        } else if (orc.state === 'chase') {
          if (distToPlayer > aggroRadius * 1.45 && !clock.isNightRaid) {
            orc.state = 'patrol';
            continue;
          }

          const dirX = dx / Math.max(1, distToPlayer);
          const dirY = dy / Math.max(1, distToPlayer);
          orc.facingX = dirX;
          orc.facingY = dirY;

          // Distinct Archetype Movement & Decision Policies:
          if (orc.archetype === 'shaman') {
            // Policy 1: Kiter / Ranged Shaman (keeps 150-220px distance, retreats if too close)
            let moveMult = 0;
            if (distToPlayer < 130) moveMult = -0.85;
            else if (distToPlayer > 210) moveMult = 0.9;

            if (moveMult !== 0) {
              const nx = orc.x + dirX * orc.speed * moveMult * dt;
              const ny = orc.y + dirY * orc.speed * moveMult * dt;
              if (canMoveTo(nx, orc.y, orc.radius * 0.7)) orc.x = nx;
              if (canMoveTo(orc.x, ny, orc.radius * 0.7)) orc.y = ny;
              orc.walkDist += Math.abs(moveMult) * orc.speed * dt;
            }

            if (distToPlayer <= 255 && activeAttackers < maxConcurrentAttackers) {
              orc.state = 'windup';
              orc.stateTimer = 0.52; // Visible & audible telegraph
              orc.chargeDirX = dirX;
              orc.chargeDirY = dirY;
              activeAttackers++;
              sound.playOrcTelegraph();
            }
          } else if (orc.archetype === 'brute' || orc.archetype === 'warchief') {
            // Policy 2: Heavy Line-of-Sight Charger / Ground Slammer
            const nx = orc.x + dirX * orc.speed * dt;
            const ny = orc.y + dirY * orc.speed * dt;
            if (canMoveTo(nx, orc.y, orc.radius * 0.7)) orc.x = nx;
            if (canMoveTo(orc.x, ny, orc.radius * 0.7)) orc.y = ny;
            orc.walkDist += orc.speed * dt;

            const triggerDist = orc.archetype === 'warchief' ? 135 : 95;
            if (distToPlayer <= triggerDist && activeAttackers < maxConcurrentAttackers) {
              orc.state = 'windup';
              orc.stateTimer = 0.62; // 0.62s ground telegraph ring before slam/charge
              orc.chargeDirX = dirX;
              orc.chargeDirY = dirY;
              activeAttackers++;
              sound.playOrcTelegraph();
            }
          } else {
            // Policy 3: Fast Melee Scout Flanker
            const flankAngle = Math.atan2(dirY, dirX) + Math.sin(orc.walkDist * 0.05) * 0.35;
            const fx = Math.cos(flankAngle);
            const fy = Math.sin(flankAngle);
            const nx = orc.x + fx * orc.speed * dt;
            const ny = orc.y + fy * orc.speed * dt;
            if (canMoveTo(nx, orc.y, orc.radius * 0.7)) orc.x = nx;
            if (canMoveTo(orc.x, ny, orc.radius * 0.7)) orc.y = ny;
            orc.walkDist += orc.speed * dt;

            if (distToPlayer <= 48 && activeAttackers < maxConcurrentAttackers) {
              orc.state = 'windup';
              orc.stateTimer = 0.36;
              orc.chargeDirX = dirX;
              orc.chargeDirY = dirY;
              activeAttackers++;
              sound.playOrcTelegraph();
            }
          }
        } else if (orc.state === 'windup') {
          orc.stateTimer -= dt;
          if (orc.stateTimer <= 0) {
            orc.state = 'attack';
            orc.stateTimer = 0.22;
            orc.scaleX = 1.24;
            orc.scaleY = 0.78;

            if (orc.archetype === 'shaman') {
              // Fire hex bolt projectile
              spawnProjectile(
                orc.x + orc.chargeDirX * 16,
                orc.y + orc.chargeDirY * 16,
                orc.chargeDirX * 235,
                orc.chargeDirY * 235,
                orc.damage,
                false,
                '#c084fc'
              );
            } else if (orc.archetype === 'warchief') {
              // Warchief radial cleave + dash
              orc.vx = orc.chargeDirX * 280;
              orc.vy = orc.chargeDirY * 280;
              for (let a = 0; a < 4; a++) {
                const ang = Math.atan2(orc.chargeDirY, orc.chargeDirX) + (a - 1.5) * 0.35;
                spawnProjectile(
                  orc.x,
                  orc.y,
                  Math.cos(ang) * 200,
                  Math.sin(ang) * 200,
                  16,
                  false,
                  '#f97316'
                );
              }
            } else {
              // Scout or Brute lunge
              const lungeSpeed = orc.archetype === 'brute' ? 250 : 210;
              orc.vx = orc.chargeDirX * lungeSpeed;
              orc.vy = orc.chargeDirY * lungeSpeed;
            }
          }
        } else if (orc.state === 'attack') {
          orc.stateTimer -= dt;
          if (
            orc.archetype !== 'shaman' &&
            distToPlayer <= orc.radius + 22
          ) {
            damagePlayer(orc.damage, orc.x, orc.y);
          }
          if (orc.stateTimer <= 0) {
            orc.state = 'recover';
            orc.stateTimer = 0.65;
          }
        } else if (orc.state === 'recover') {
          orc.stateTimer -= dt;
          if (orc.stateTimer <= 0) {
            orc.state = 'chase';
          }
        }
      }

      // ==================== PROJECTILES & PARTICLES ====================
      for (const proj of projectiles) {
        if (!proj.active) continue;
        proj.x += proj.vx * dt;
        proj.y += proj.vy * dt;
        proj.life -= dt;

        const ptx = Math.floor(proj.x / TILE_SIZE);
        const pty = Math.floor(proj.y / TILE_SIZE);
        const tile = mapGrid[pty]?.[ptx];
        if (!tile || tile.obstacle === 'tree' || tile.obstacle === 'rock' || tile.type === 'cabin') {
          proj.active = false;
          spawnParticles(proj.x, proj.y, 6, proj.color, 65, 3, 0.25);
          continue;
        }

        if (!proj.fromPlayer) {
          const dist = Math.hypot(proj.x - player.x, proj.y - player.y);
          if (dist <= proj.radius + 14) {
            proj.active = false;
            damagePlayer(proj.damage, proj.x, proj.y);
            continue;
          }
        }

        if (proj.life <= 0) proj.active = false;
      }

      for (const p of particles) {
        if (!p.active) continue;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += p.gravity * dt;
        p.life -= dt;
        if (p.life <= 0) p.active = false;
      }

      for (const ft of floatingTexts) {
        if (!ft.active) continue;
        ft.y += ft.vy * dt;
        ft.life -= dt;
        if (ft.life <= 0) ft.active = false;
      }

      syncHud(false);
    };

    // ==================== CANVAS 2D RENDERER ====================
    const drawScene = () => {
      ctx.clearRect(0, 0, viewWidth, viewHeight);
      ctx.fillStyle = '#151c12';
      ctx.fillRect(0, 0, viewWidth, viewHeight);

      ctx.save();
      const shakeMag = cameraTrauma * cameraTrauma * 11;
      const shakeX = (Math.random() * 2 - 1) * shakeMag;
      const shakeY = (Math.random() * 2 - 1) * shakeMag;

      const offsetX = Math.round(viewWidth / 2 - camX + shakeX);
      const offsetY = Math.round(viewHeight / 2 - camY + shakeY);
      ctx.translate(offsetX, offsetY);

      // Visible tile culling bounds
      const minCol = Math.max(0, Math.floor((camX - viewWidth / 2) / TILE_SIZE) - 1);
      const maxCol = Math.min(MAP_COLS - 1, Math.ceil((camX + viewWidth / 2) / TILE_SIZE) + 1);
      const minRow = Math.max(0, Math.floor((camY - viewHeight / 2) / TILE_SIZE) - 1);
      const maxRow = Math.min(MAP_ROWS - 1, Math.ceil((camY + viewHeight / 2) / TILE_SIZE) + 1);

      // 1. Draw Ground Tiles
      for (let y = minRow; y <= maxRow; y++) {
        for (let x = minCol; x <= maxCol; x++) {
          const tile = mapGrid[y][x];
          const px = x * TILE_SIZE;
          const py = y * TILE_SIZE;

          if (tile.type === 'grass') {
            ctx.fillStyle = (x + y) % 2 === 0 ? '#467838' : '#406f33';
            ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
            // Grass tuft detail
            if ((x * 5 + y * 3) % 4 === 0) {
              ctx.fillStyle = '#578f46';
              ctx.fillRect(px + 10, py + 12, 4, 7);
              ctx.fillRect(px + 16, py + 14, 3, 5);
            }
          } else if (tile.type === 'dirt') {
            ctx.fillStyle = (x + y) % 2 === 0 ? '#8c6239' : '#825a34';
            ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
          } else if (tile.type === 'tilled') {
            ctx.fillStyle = '#6b4423';
            ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
            ctx.fillStyle = '#543419';
            ctx.fillRect(px + 5, py + 8, TILE_SIZE - 10, 5);
            ctx.fillRect(px + 5, py + 21, TILE_SIZE - 10, 5);
            ctx.fillRect(px + 5, py + 34, TILE_SIZE - 10, 5);
          } else if (tile.type === 'watered') {
            ctx.fillStyle = '#3f2612';
            ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
            ctx.fillStyle = '#2d1a0b';
            ctx.fillRect(px + 5, py + 8, TILE_SIZE - 10, 6);
            ctx.fillRect(px + 5, py + 21, TILE_SIZE - 10, 6);
            ctx.fillRect(px + 5, py + 34, TILE_SIZE - 10, 6);
          } else if (tile.type === 'path') {
            ctx.fillStyle = '#b08959';
            ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
            ctx.fillStyle = '#997346';
            ctx.fillRect(px + 6, py + 6, 6, 4);
            ctx.fillRect(px + 28, py + 26, 7, 5);
          } else if (tile.type === 'water') {
            ctx.fillStyle = '#1d6fa5';
            ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
            ctx.fillStyle = '#3898d4';
            ctx.fillRect(px + 8, py + 14, 16, 4);
            ctx.fillRect(px + 20, py + 30, 14, 3);
          } else if (tile.type === 'orc_ground') {
            ctx.fillStyle = '#4c382e';
            ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
            ctx.fillStyle = '#382820';
            ctx.fillRect(px + 12, py + 12, 8, 8);
          } else {
            ctx.fillStyle = '#467838';
            ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
          }

          // Structures & Interactive Props
          if (tile.type === 'fence') {
            ctx.fillStyle = '#78350f';
            ctx.fillRect(px + 6, py + 8, 10, 34);
            ctx.fillRect(px + 32, py + 8, 10, 34);
            ctx.fillStyle = '#b45309';
            ctx.fillRect(px + 2, py + 15, TILE_SIZE - 4, 7);
            ctx.fillRect(px + 2, py + 28, TILE_SIZE - 4, 7);
          } else if (tile.type === 'bed') {
            ctx.fillStyle = '#78350f';
            ctx.fillRect(px + 4, py + 4, TILE_SIZE - 8, TILE_SIZE - 8);
            ctx.fillStyle = '#dc2626';
            ctx.fillRect(px + 7, py + 16, TILE_SIZE - 14, TILE_SIZE - 22);
            ctx.fillStyle = '#fef3c7';
            ctx.fillRect(px + 9, py + 7, TILE_SIZE - 18, 9);
          } else if (tile.type === 'shipping_bin') {
            ctx.fillStyle = '#92400e';
            ctx.fillRect(px + 4, py + 10, TILE_SIZE - 8, TILE_SIZE - 14);
            ctx.fillStyle = '#d97706';
            ctx.fillRect(px + 2, py + 8, TILE_SIZE - 4, 10);
            ctx.fillStyle = '#fbbf24';
            ctx.fillRect(px + 18, py + 16, 12, 6);
          } else if (tile.type === 'shop_stall') {
            ctx.fillStyle = '#78350f';
            ctx.fillRect(px + 2, py + 12, TILE_SIZE - 4, TILE_SIZE - 14);
            // Striped awning
            ctx.fillStyle = '#dc2626';
            ctx.fillRect(px, py + 4, 16, 12);
            ctx.fillRect(px + 32, py + 4, 16, 12);
            ctx.fillStyle = '#fef3c7';
            ctx.fillRect(px + 16, py + 4, 16, 12);
          }

          // Crops
          if (tile.crop) {
            const info = CROPS[tile.crop.type];
            const cx = px + TILE_SIZE / 2;
            const cy = py + TILE_SIZE / 2;
            if (tile.crop.stage === 0) {
              ctx.fillStyle = '#fde68a';
              ctx.beginPath();
              ctx.arc(cx - 5, cy - 2, 3, 0, Math.PI * 2);
              ctx.arc(cx + 6, cy + 4, 3, 0, Math.PI * 2);
              ctx.fill();
            } else if (tile.crop.stage === 1) {
              ctx.fillStyle = info.leafColor;
              ctx.beginPath();
              ctx.arc(cx, cy, 7, 0, Math.PI * 2);
              ctx.fill();
            } else if (tile.crop.stage === 2) {
              ctx.fillStyle = info.leafColor;
              ctx.beginPath();
              ctx.arc(cx - 5, cy, 8, 0, Math.PI * 2);
              ctx.arc(cx + 5, cy, 8, 0, Math.PI * 2);
              ctx.fill();
            } else {
              // Mature Stage 3 with golden harvest indicator
              ctx.fillStyle = info.leafColor;
              ctx.beginPath();
              ctx.arc(cx, cy - 6, 11, 0, Math.PI * 2);
              ctx.fill();
              ctx.fillStyle = info.color;
              ctx.beginPath();
              ctx.arc(cx, cy + 4, 10, 0, Math.PI * 2);
              ctx.fill();
              ctx.strokeStyle = '#fef08a';
              ctx.lineWidth = 2;
              ctx.stroke();
            }
          }

          // Obstacles (Trees, Rocks, Weeds, Orc Totems)
          if (tile.obstacle === 'tree') {
            ctx.fillStyle = '#5c3a21';
            ctx.fillRect(px + 18, py + 24, 12, 20);
            ctx.fillStyle = '#245224';
            ctx.beginPath();
            ctx.arc(px + 24, py + 18, 19, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#336e33';
            ctx.beginPath();
            ctx.arc(px + 20, py + 14, 13, 0, Math.PI * 2);
            ctx.fill();
          } else if (tile.obstacle === 'rock') {
            ctx.fillStyle = '#64748b';
            ctx.beginPath();
            ctx.arc(px + 24, py + 26, 15, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#94a3b8';
            ctx.beginPath();
            ctx.arc(px + 20, py + 22, 9, 0, Math.PI * 2);
            ctx.fill();
          } else if (tile.obstacle === 'weed') {
            ctx.fillStyle = '#15803d';
            ctx.beginPath();
            ctx.arc(px + 24, py + 26, 11, 0, Math.PI * 2);
            ctx.fill();
          } else if (tile.obstacle === 'totem') {
            ctx.fillStyle = '#7f1d1d';
            ctx.fillRect(px + 15, py + 8, 18, 34);
            ctx.fillStyle = '#ef4444';
            ctx.fillRect(px + 18, py + 14, 4, 4);
            ctx.fillRect(px + 26, py + 14, 4, 4);
            ctx.fillStyle = '#fef3c7';
            ctx.fillRect(px + 14, py + 24, 5, 8);
            ctx.fillRect(px + 29, py + 24, 5, 8);
          }
        }
      }

      // Draw Farmhouse Cabin Roof over (5..7, 7..9)
      const cabinPx = 5 * TILE_SIZE;
      const cabinPy = 7 * TILE_SIZE;
      ctx.fillStyle = '#5c3317';
      ctx.fillRect(cabinPx, cabinPy, 3 * TILE_SIZE, 3 * TILE_SIZE);
      ctx.fillStyle = '#9a3412';
      ctx.fillRect(cabinPx - 4, cabinPy - 6, 3 * TILE_SIZE + 8, 2 * TILE_SIZE + 8);
      // Cabin Door & Warm Window
      ctx.fillStyle = '#451a03';
      ctx.fillRect(cabinPx + TILE_SIZE + 10, cabinPy + 2 * TILE_SIZE + 6, 28, 42);
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(cabinPx + 16, cabinPy + 2 * TILE_SIZE + 12, 22, 20);

      // Draw Target Tile Reticle when Playing
      if (gameStateRef.current === 'playing' && !shopOpen) {
        const { tx, ty } = getTargetTileCoords();
        ctx.strokeStyle = 'rgba(251, 191, 36, 0.78)';
        ctx.lineWidth = 2;
        ctx.strokeRect(tx * TILE_SIZE + 2, ty * TILE_SIZE + 2, TILE_SIZE - 4, TILE_SIZE - 4);
      }

      // 2. Draw Orc Mobs & Attack Telegraphs
      for (const orc of orcs) {
        ctx.save();
        ctx.translate(orc.x, orc.y);

        // Telegraph Ring / Sight Line during windup
        if (orc.state === 'windup') {
          ctx.strokeStyle = 'rgba(239, 68, 68, 0.9)';
          ctx.fillStyle = 'rgba(239, 68, 68, 0.22)';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(0, 0, orc.radius + 18, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          // Aim line
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(orc.chargeDirX * 70, orc.chargeDirY * 70);
          ctx.stroke();
        }

        const bob = Math.sin(orc.walkDist * 0.12) * 2.5;
        ctx.scale(orc.scaleX, orc.scaleY);

        // Shadow
        ctx.fillStyle = 'rgba(0,0,0,0.35)';
        ctx.beginPath();
        ctx.ellipse(0, orc.radius - 2, orc.radius * 0.85, 6, 0, 0, Math.PI * 2);
        ctx.fill();

        // Orc Body Silhouette by Archetype
        const isFlash = orc.hitFlashTimer > 0;
        if (isFlash) {
          ctx.fillStyle = '#ffffff';
        } else if (orc.archetype === 'warchief') {
          ctx.fillStyle = '#dc2626';
        } else if (orc.archetype === 'brute') {
          ctx.fillStyle = '#3f6212';
        } else if (orc.archetype === 'shaman') {
          ctx.fillStyle = '#6b21a8';
        } else {
          ctx.fillStyle = '#4d7c0f';
        }

        ctx.beginPath();
        ctx.arc(0, bob, orc.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = '#1a120b';
        ctx.stroke();

        // Orc Tusks & Glowing Eyes
        if (!isFlash) {
          ctx.fillStyle = '#fef08a';
          ctx.fillRect(-7, bob + 3, 4, 6);
          ctx.fillRect(3, bob + 3, 4, 6);
          ctx.fillStyle = '#ef4444';
          ctx.fillRect(-6, bob - 5, 4, 3);
          ctx.fillRect(2, bob - 5, 4, 3);
        }

        ctx.restore();

        // Orc HP Bar above head
        if (orc.state !== 'ko' && orc.hp < orc.maxHp) {
          const bw = 34;
          const bh = 5;
          ctx.fillStyle = 'rgba(0,0,0,0.75)';
          ctx.fillRect(orc.x - bw / 2, orc.y - orc.radius - 13, bw, bh);
          ctx.fillStyle = '#ef4444';
          ctx.fillRect(
            orc.x - bw / 2,
            orc.y - orc.radius - 13,
            bw * Math.max(0, orc.hp / orc.maxHp),
            bh
          );
        }
      }

      // 3. Draw Player Farmer-Warrior
      ctx.save();
      ctx.translate(player.x, player.y);
      const playerBob = Math.sin(player.walkDist * 0.14) * 2.5;
      ctx.scale(player.scaleX, player.scaleY);

      // Shadow
      ctx.fillStyle = 'rgba(0,0,0,0.38)';
      ctx.beginPath();
      ctx.ellipse(0, 14, 13, 5.5, 0, 0, Math.PI * 2);
      ctx.fill();

      // Sword Swing Cleave Arc
      if (player.attackPhase === 'active' || player.attackPhase === 'windup') {
        const baseAngle = Math.atan2(player.facingY, player.facingX);
        ctx.save();
        ctx.strokeStyle = '#fef08a';
        ctx.fillStyle = 'rgba(253, 224, 71, 0.32)';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, 56, baseAngle - 0.85, baseAngle + 0.85);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      // Farmer Body & Straw Homestead Hat
      ctx.fillStyle = player.hitFlashTimer > 0 ? '#ffffff' : '#2563eb';
      ctx.beginPath();
      ctx.arc(0, playerBob, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 2.2;
      ctx.strokeStyle = '#1e1b18';
      ctx.stroke();

      // Straw Farmer Hat
      ctx.fillStyle = player.hitFlashTimer > 0 ? '#ffffff' : '#eab308';
      ctx.beginPath();
      ctx.arc(0, playerBob - 5, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#b91c1c';
      ctx.fillRect(-8, playerBob - 7, 16, 3);

      ctx.restore();

      // 4. Draw Projectiles
      for (const proj of projectiles) {
        if (!proj.active) continue;
        ctx.fillStyle = proj.color;
        ctx.beginPath();
        ctx.arc(proj.x, proj.y, proj.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }

      // 5. Draw Pooled Particles
      for (const p of particles) {
        if (!p.active) continue;
        ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
      }
      ctx.globalAlpha = 1;

      // 6. Draw Floating Combat & Harvest Text
      ctx.font = 'bold 13px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      for (const ft of floatingTexts) {
        if (!ft.active) continue;
        ctx.globalAlpha = Math.max(0, ft.life / ft.maxLife);
        ctx.fillStyle = '#1a110a';
        ctx.fillText(ft.text, ft.x + 1, ft.y + 1);
        ctx.fillStyle = ft.color;
        ctx.fillText(ft.text, ft.x, ft.y);
      }
      ctx.globalAlpha = 1;

      ctx.restore();

      // 7. Ambient Dusk / Night Lighting Tint
      const clock = formatGameClock(timeMinutes);
      if (clock.phaseLabel === 'DUSK') {
        ctx.fillStyle = 'rgba(180, 83, 9, 0.16)';
        ctx.fillRect(0, 0, viewWidth, viewHeight);
      } else if (clock.phaseLabel === 'NIGHT') {
        ctx.fillStyle = 'rgba(15, 23, 42, 0.34)';
        ctx.fillRect(0, 0, viewWidth, viewHeight);
      }
    };

    let frameTimeoutId = 0;
    const loop = (now: number) => {
      const rawDt = (now - lastFrameTime) / 1000;
      lastFrameTime = now;
      stepSimulation(rawDt);
      drawScene();
      frameTimeoutId = window.setTimeout(() => {
        rafId = requestAnimationFrame(loop);
      }, 16);
    };

    syncHud(true);
    rafId = requestAnimationFrame(loop);

    return () => {
      clearTimeout(frameTimeoutId);
      cancelAnimationFrame(rafId);
      ro.disconnect();
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', clearInputs);
      canvas.removeEventListener('mousemove', handleMouseMove);
      canvas.removeEventListener('mousedown', handleMouseDown);
      canvas.removeEventListener('wheel', handleWheel);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      data-testid="game-canvas"
      className="fixed inset-0 w-full h-full block cursor-crosshair"
    />
  );
}
