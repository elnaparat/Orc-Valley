import { CropInfo, CropType, HotbarSlot, OrcArchetype, OrcMob, TileData, TileType, ToolId } from './types';

export const TILE_SIZE = 48;
export const MAP_COLS = 34;
export const MAP_ROWS = 24;

export const CROPS: Record<CropType, CropInfo> = {
  parsnip: {
    id: 'parsnip',
    name: 'Parsnip',
    seedPrice: 20,
    sellPrice: 55,
    daysToGrow: 2,
    energyRestore: 28,
    hpRestore: 15,
    color: '#f3d078',
    leafColor: '#4d9e45',
  },
  pumpkin: {
    id: 'pumpkin',
    name: 'Ember Pumpkin',
    seedPrice: 50,
    sellPrice: 145,
    daysToGrow: 3,
    energyRestore: 55,
    hpRestore: 35,
    color: '#e66c2c',
    leafColor: '#3b8236',
  },
  sunberry: {
    id: 'sunberry',
    name: 'Golden Sunberry',
    seedPrice: 80,
    sellPrice: 240,
    daysToGrow: 4,
    energyRestore: 85,
    hpRestore: 60,
    color: '#f5b727',
    leafColor: '#2c785c',
  },
};

export const INITIAL_HOTBAR: HotbarSlot[] = [
  {
    id: 'sword',
    name: 'Scythe & Homestead Blade',
    role: 'Melee Slash · Harvests Crops & Cleaves Orcs',
    key: '1',
    category: 'weapon',
    energyCost: 2,
  },
  {
    id: 'hoe',
    name: 'Iron Hoe',
    role: 'Till Soil · Prepare Farm Plots',
    key: '2',
    category: 'tool',
    energyCost: 4,
  },
  {
    id: 'watering_can',
    name: 'Copper Water Can',
    role: 'Water Crops · Refill at Pond',
    key: '3',
    category: 'tool',
    energyCost: 2,
  },
  {
    id: 'axe',
    name: 'Woodsman Axe',
    role: 'Chop Trees (+2 Fence) & Break Totems',
    key: '4',
    category: 'tool',
    energyCost: 5,
  },
  {
    id: 'pickaxe',
    name: 'Miner Pickaxe',
    role: 'Mine Rocks, Remove Fences & Untill Dirt',
    key: '5',
    category: 'tool',
    energyCost: 5,
  },
  {
    id: 'seed_parsnip',
    name: 'Parsnip Seeds',
    role: '2 Days · Sells 55g',
    key: '6',
    category: 'seed',
    count: 6,
    energyCost: 1,
    sellValue: 10,
  },
  {
    id: 'seed_pumpkin',
    name: 'Pumpkin Seeds',
    role: '3 Days · Sells 145g',
    key: '7',
    category: 'seed',
    count: 3,
    energyCost: 1,
    sellValue: 25,
  },
  {
    id: 'wood_fence',
    name: 'Wood Fence Post',
    role: 'Place Barrier · Blocks Night Orc Trampling',
    key: '8',
    category: 'build',
    count: 6,
    energyCost: 1,
    sellValue: 15,
  },
  {
    id: 'orc_tusk',
    name: 'Orc Tusk Trophy',
    role: 'Monster Spoils · Ship for 90g',
    key: '9',
    category: 'loot',
    count: 0,
    energyCost: 0,
    sellValue: 90,
  },
];

export function createInitialMap(): TileData[][] {
  const grid: TileData[][] = [];

  for (let y = 0; y < MAP_ROWS; y++) {
    const row: TileData[] = [];
    for (let x = 0; x < MAP_COLS; x++) {
      let type: TileType = 'grass';
      let obstacle: TileData['obstacle'] = undefined;
      let obstacleHp: number | undefined = undefined;

      // Perimeter border trees/cliffs
      if (x === 0 || y === 0 || x === MAP_COLS - 1 || y === MAP_ROWS - 1) {
        type = 'grass';
        obstacle = 'tree';
        obstacleHp = 3;
      }

      // Pond in bottom-left of homestead (x: 3..6, y: 15..18)
      if (x >= 3 && x <= 6 && y >= 15 && y <= 18) {
        type = 'water';
        obstacle = undefined;
      }

      // Main East-West dirt road (y: 11..12, x: 4..28)
      if (y >= 11 && y <= 12 && x >= 4 && x <= 28) {
        type = 'path';
        obstacle = undefined;
      }

      // Homestead courtyard & farmable soil area (x: 6..15, y: 13..18)
      if (x >= 6 && x <= 15 && y >= 13 && y <= 18) {
        type = 'dirt';
      }

      // Pre-tilled & planted starter garden patch (x: 8..11, y: 14..16)
      let crop: TileData['crop'] = undefined;
      if (x >= 8 && x <= 11 && y >= 14 && y <= 16) {
        type = 'watered';
        if (y === 14) {
          crop = {
            type: 'parsnip',
            stage: 3, // Ready to harvest right away!
            daysGrown: 2,
            wateredToday: true,
          };
        } else if (y === 15) {
          crop = {
            type: 'parsnip',
            stage: 1,
            daysGrown: 1,
            wateredToday: true,
          };
        } else {
          type = 'tilled';
        }
      }

      // Farmhouse Cabin footprint (x: 5..7, y: 7..9)
      if (x >= 5 && x <= 7 && y >= 7 && y <= 9) {
        type = 'cabin';
        obstacle = undefined;
      }
      // Bed inside/front-right of cabin (x: 8, y: 8)
      if (x === 8 && y === 8) {
        type = 'bed';
        obstacle = undefined;
      }
      // Shipping Bin (x: 10, y: 9)
      if (x === 10 && y === 9) {
        type = 'shipping_bin';
        obstacle = undefined;
      }
      // Merchant & Forge Stall (x: 13, y: 9)
      if (x === 13 && y === 9) {
        type = 'shop_stall';
        obstacle = undefined;
      }

      // Wooden fence separating homestead from the Orc Wilderness (x === 17, with gaps at y=11,12 and y=15,16)
      if (x === 17 && y >= 3 && y <= 20 && y !== 11 && y !== 12 && y !== 15 && y !== 16) {
        type = 'fence';
        obstacle = undefined;
      }

      // Eastern Orc Wilderness / Forest Zone (x >= 19)
      if (x >= 19 && x < MAP_COLS - 1 && y >= 1 && y < MAP_ROWS - 1) {
        if ((x + y * 3) % 4 === 0 && y !== 11 && y !== 12) {
          type = 'orc_ground';
        }
        // Orc totems, wilderness trees & iron rocks
        if ((x === 22 && y === 6) || (x === 26 && y === 16) || (x === 29 && y === 8)) {
          obstacle = 'totem';
          obstacleHp = 3;
        } else if ((x * 5 + y * 11) % 17 === 0 && y !== 11 && y !== 12 && x < 28) {
          obstacle = 'tree';
          obstacleHp = 3;
        } else if ((x * 7 + y * 13) % 19 === 0 && y !== 11 && y !== 12 && x < 28) {
          obstacle = 'rock';
          obstacleHp = 2;
        }
      }

      // Scattered rocks/trees/weeds in western homestead outskirts
      if (
        x >= 2 &&
        x <= 15 &&
        y >= 2 &&
        y <= 21 &&
        type === 'grass' &&
        !obstacle
      ) {
        if ((x === 3 && y === 5) || (x === 15 && y === 4) || (x === 15 && y === 20)) {
          obstacle = 'tree';
          obstacleHp = 3;
        } else if ((x === 4 && y === 13) || (x === 14 && y === 20)) {
          obstacle = 'rock';
          obstacleHp = 2;
        } else if ((x + y) % 9 === 0 && x > 3 && y > 13) {
          obstacle = 'weed';
          obstacleHp = 1;
        }
      }

      row.push({
        x,
        y,
        type,
        crop,
        obstacle,
        obstacleHp,
      });
    }
    grid.push(row);
  }

  return grid;
}

export function isTileWalkable(tile: TileData | undefined): boolean {
  if (!tile) return false;
  if (
    tile.type === 'water' ||
    tile.type === 'fence' ||
    tile.type === 'cabin' ||
    tile.type === 'shipping_bin' ||
    tile.type === 'shop_stall'
  ) {
    return false;
  }
  if (tile.obstacle === 'tree' || tile.obstacle === 'rock' || tile.obstacle === 'totem') {
    return false;
  }
  return true;
}

export function tillTile(tile: TileData): { changed: boolean; updated: TileData } {
  if (tile.obstacle || tile.crop) {
    return { changed: false, updated: tile };
  }
  if (tile.type === 'dirt' || tile.type === 'grass') {
    return {
      changed: true,
      updated: {
        ...tile,
        type: 'tilled',
      },
    };
  }
  return { changed: false, updated: tile };
}

export function waterTile(tile: TileData): { changed: boolean; updated: TileData } {
  if (tile.type === 'tilled' || tile.type === 'watered') {
    const updatedCrop = tile.crop
      ? { ...tile.crop, wateredToday: true }
      : undefined;
    const alreadyWatered = tile.type === 'watered' && (!tile.crop || tile.crop.wateredToday);
    return {
      changed: !alreadyWatered,
      updated: {
        ...tile,
        type: 'watered',
        crop: updatedCrop,
      },
    };
  }
  return { changed: false, updated: tile };
}

export function plantSeedOnTile(
  tile: TileData,
  cropType: CropType
): { planted: boolean; updated: TileData } {
  if ((tile.type === 'tilled' || tile.type === 'watered') && !tile.crop && !tile.obstacle) {
    return {
      planted: true,
      updated: {
        ...tile,
        crop: {
          type: cropType,
          stage: 0,
          daysGrown: 0,
          wateredToday: tile.type === 'watered',
        },
      },
    };
  }
  return { planted: false, updated: tile };
}

export function placeFenceOnTile(tile: TileData): { placed: boolean; updated: TileData } {
  if (
    (tile.type === 'grass' || tile.type === 'dirt' || tile.type === 'path') &&
    !tile.crop &&
    !tile.obstacle
  ) {
    return {
      placed: true,
      updated: {
        ...tile,
        type: 'fence',
      },
    };
  }
  return { placed: false, updated: tile };
}

export function trampleCropOnTile(tile: TileData): { trampled: boolean; updated: TileData } {
  if (tile.crop) {
    return {
      trampled: true,
      updated: {
        ...tile,
        type: 'dirt',
        crop: undefined,
      },
    };
  }
  return { trampled: false, updated: tile };
}

export function harvestTile(tile: TileData): {
  harvested: CropType | null;
  updated: TileData;
} {
  if (tile.crop && tile.crop.stage >= 3) {
    const harvestedType = tile.crop.type;
    return {
      harvested: harvestedType,
      updated: {
        ...tile,
        crop: undefined,
      },
    };
  }
  return { harvested: null, updated: tile };
}

export function advanceMapDay(grid: TileData[][]): TileData[][] {
  return grid.map((row) =>
    row.map((tile) => {
      // Respawn some wilderness resources overnight
      if (
        tile.x >= 19 &&
        tile.x < MAP_COLS - 2 &&
        tile.y >= 2 &&
        tile.y < MAP_ROWS - 2 &&
        tile.y !== 11 &&
        tile.y !== 12 &&
        !tile.obstacle &&
        !tile.crop &&
        tile.type === 'orc_ground' &&
        (tile.x * 11 + tile.y * 7) % 23 === 0
      ) {
        return {
          ...tile,
          obstacle: 'rock',
          obstacleHp: 2,
        };
      }

      if (!tile.crop) {
        if (tile.type === 'watered') {
          return { ...tile, type: 'tilled' };
        }
        return tile;
      }

      const info = CROPS[tile.crop.type];
      let daysGrown = tile.crop.daysGrown;
      if (tile.crop.wateredToday || tile.type === 'watered') {
        daysGrown += 1;
      }
      const progressRatio = Math.min(1, daysGrown / info.daysToGrow);
      let stage = 0;
      if (progressRatio >= 1) stage = 3;
      else if (progressRatio >= 0.65) stage = 2;
      else if (progressRatio >= 0.3) stage = 1;

      return {
        ...tile,
        type: 'tilled',
        crop: {
          ...tile.crop,
          daysGrown,
          stage,
          wateredToday: false,
        },
      };
    })
  );
}

export function addOrIncrementHotbarItem(
  hotbar: HotbarSlot[],
  id: ToolId,
  delta: number
): HotbarSlot[] {
  const existingIdx = hotbar.findIndex((s) => s.id === id);
  if (existingIdx !== -1) {
    return hotbar.map((slot, idx) => {
      if (idx !== existingIdx) return slot;
      if (slot.count === undefined) return slot;
      return {
        ...slot,
        count: Math.max(0, slot.count + delta),
      };
    });
  }

  if (delta <= 0) return hotbar;

  const metadata: Record<string, Omit<HotbarSlot, 'id' | 'key' | 'count'>> = {
    seed_sunberry: {
      name: 'Sunberry Seeds',
      role: 'Rare Drop · 4 Days · Sells 240g',
      category: 'seed',
      energyCost: 1,
      sellValue: 40,
    },
    crop_parsnip: {
      name: 'Fresh Parsnip',
      role: 'Eat (+28 Energy, +15 HP) or Ship (55g)',
      category: 'crop',
      energyCost: 0,
      sellValue: 55,
    },
    crop_pumpkin: {
      name: 'Ember Pumpkin',
      role: 'Eat (+55 Energy, +35 HP) or Ship (145g)',
      category: 'crop',
      energyCost: 0,
      sellValue: 145,
    },
    crop_sunberry: {
      name: 'Golden Sunberry',
      role: 'Eat (+85 Energy, +60 HP) or Ship (240g)',
      category: 'crop',
      energyCost: 0,
      sellValue: 240,
    },
    wood_fence: {
      name: 'Wood Fence Post',
      role: 'Place Barrier · Blocks Night Orc Trampling',
      category: 'build',
      energyCost: 1,
      sellValue: 15,
    },
  };

  const meta = metadata[id];
  if (!meta) return hotbar;

  return [
    ...hotbar,
    {
      id,
      key: String(hotbar.length + 1),
      count: delta,
      ...meta,
    },
  ];
}

export function createOrcMob(
  id: string,
  archetype: OrcArchetype,
  tileX: number,
  tileY: number,
  dayMultiplier = 1
): OrcMob {
  const x = (tileX + 0.5) * TILE_SIZE;
  const y = (tileY + 0.5) * TILE_SIZE;

  if (archetype === 'scout') {
    const maxHp = Math.round(45 * dayMultiplier);
    return {
      id,
      archetype,
      name: 'Orc Scout',
      x,
      y,
      vx: 0,
      vy: 0,
      hp: maxHp,
      maxHp,
      damage: 13,
      speed: 105,
      radius: 15,
      state: 'patrol',
      stateTimer: 1.5,
      facingX: -1,
      facingY: 0,
      hitFlashTimer: 0,
      homeX: x,
      homeY: y,
      chargeDirX: -1,
      chargeDirY: 0,
      walkDist: 0,
      scaleX: 1,
      scaleY: 1,
    };
  }

  if (archetype === 'shaman') {
    const maxHp = Math.round(38 * dayMultiplier);
    return {
      id,
      archetype,
      name: 'Orc Shaman',
      x,
      y,
      vx: 0,
      vy: 0,
      hp: maxHp,
      maxHp,
      damage: 16,
      speed: 86,
      radius: 15,
      state: 'patrol',
      stateTimer: 1.2,
      facingX: -1,
      facingY: 0,
      hitFlashTimer: 0,
      homeX: x,
      homeY: y,
      chargeDirX: -1,
      chargeDirY: 0,
      walkDist: 0,
      scaleX: 1,
      scaleY: 1,
    };
  }

  if (archetype === 'brute') {
    const maxHp = Math.round(80 * dayMultiplier);
    return {
      id,
      archetype,
      name: 'Orc Brute',
      x,
      y,
      vx: 0,
      vy: 0,
      hp: maxHp,
      maxHp,
      damage: 24,
      speed: 74,
      radius: 20,
      state: 'patrol',
      stateTimer: 2.0,
      facingX: -1,
      facingY: 0,
      hitFlashTimer: 0,
      homeX: x,
      homeY: y,
      chargeDirX: -1,
      chargeDirY: 0,
      walkDist: 0,
      scaleX: 1,
      scaleY: 1,
    };
  }

  // Warchief Boss
  const maxHp = Math.round(220 * dayMultiplier);
  return {
    id,
    archetype: 'warchief',
    name: 'Warchief Grommash',
    x,
    y,
    vx: 0,
    vy: 0,
    hp: maxHp,
    maxHp,
    damage: 28,
    speed: 92,
    radius: 24,
    state: 'patrol',
    stateTimer: 1.8,
    facingX: -1,
    facingY: 0,
    hitFlashTimer: 0,
    homeX: x,
    homeY: y,
    chargeDirX: -1,
    chargeDirY: 0,
    walkDist: 0,
    scaleX: 1,
    scaleY: 1,
  };
}

export function spawnDayOrcs(day: number, includeWarchief = true): OrcMob[] {
  const mult = 1 + (day - 1) * 0.12;
  const mobs: OrcMob[] = [
    createOrcMob(`orc-scout-1-d${day}`, 'scout', 20, 9, mult),
    createOrcMob(`orc-scout-2-d${day}`, 'scout', 21, 15, mult),
    createOrcMob(`orc-shaman-1-d${day}`, 'shaman', 25, 8, mult),
    createOrcMob(`orc-shaman-2-d${day}`, 'shaman', 25, 16, mult),
    createOrcMob(`orc-brute-1-d${day}`, 'brute', 27, 11, mult),
  ];

  if (day >= 2) {
    mobs.push(createOrcMob(`orc-raid-d${day}`, 'scout', 18, 12, mult));
  }

  if (includeWarchief) {
    mobs.push(createOrcMob(`orc-warchief-d${day}`, 'warchief', 30, 12, 1));
  }

  return mobs;
}

export function formatGameClock(minutes: number): {
  timeString: string;
  phaseLabel: 'DAWN' | 'DAY' | 'DUSK' | 'NIGHT';
  isNightRaid: boolean;
} {
  const clamped = Math.max(360, Math.min(1440, Math.floor(minutes)));
  const hrs24 = Math.floor(clamped / 60) % 24;
  const mins = Math.floor((clamped % 60) / 10) * 10;
  const period = hrs24 >= 12 ? 'PM' : 'AM';
  const hrs12 = hrs24 % 12 === 0 ? 12 : hrs24 % 12;
  const minStr = mins < 10 ? `0${mins}` : `${mins}`;

  let phaseLabel: 'DAWN' | 'DAY' | 'DUSK' | 'NIGHT' = 'DAY';
  if (clamped < 480) phaseLabel = 'DAWN';
  else if (clamped < 1080) phaseLabel = 'DAY';
  else if (clamped < 1200) phaseLabel = 'DUSK';
  else phaseLabel = 'NIGHT';

  return {
    timeString: `${hrs12}:${minStr} ${period}`,
    phaseLabel,
    isNightRaid: clamped >= 1140, // 7:00 PM onwards Orcs march west and trample unfenced outer crops
  };
}
