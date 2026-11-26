import React from 'react';
import { GameState, HudSnapshot, RunStatsSnapshot, ToolId } from '../game/types';
import { CROPS, formatGameClock } from '../game/rules';
import { ToolSvgIcon, VitalityHeartIcon } from './HudIcons';

interface GameHudProps {
  gameState: GameState;
  hud: HudSnapshot;
  runStats: RunStatsSnapshot | null;
  muted: boolean;
  onStartGame: () => void;
  onSelectSlot: (idx: number) => void;
  onTogglePause: () => void;
  onToggleMute: () => void;
  onRestart: () => void;
  onReturnTitle: () => void;
  onBuySeed: (id: ToolId, cost: number) => void;
  onUpgradeSword: () => void;
  onUpgradeTools: () => void;
  onShipAllLootAndCrops: () => void;
  onSleepInBed: () => void;
  onCloseShop: () => void;
}

export function GameHud({
  gameState,
  hud,
  runStats,
  muted,
  onStartGame,
  onSelectSlot,
  onTogglePause,
  onToggleMute,
  onRestart,
  onReturnTitle,
  onBuySeed,
  onUpgradeSword,
  onUpgradeTools,
  onShipAllLootAndCrops,
  onSleepInBed,
  onCloseShop,
}: GameHudProps) {
  const clockInfo = formatGameClock(hud.timeMinutes);
  const selectedSlot = hud.hotbar[hud.selectedSlotIndex] || hud.hotbar[0];

  // Discrete vitality hearts (5 hearts = 100 HP)
  const heartStates: ('full' | 'half' | 'empty')[] = [0, 1, 2, 3, 4].map((idx) => {
    const thresholdFull = (idx + 1) * (hud.maxHp / 5);
    const thresholdHalf = idx * (hud.maxHp / 5) + hud.maxHp / 10;
    if (hud.hp >= thresholdFull - 1) return 'full';
    if (hud.hp >= thresholdHalf) return 'half';
    return 'empty';
  });

  const lowHpRatio = hud.hp / Math.max(1, hud.maxHp);

  return (
    <div className="fixed inset-0 pointer-events-none select-none overflow-hidden z-10">
      {/* Peripheral critical HP vignette */}
      {gameState === 'playing' && lowHpRatio <= 0.35 && (
        <div
          className="fixed inset-0 pointer-events-none transition-opacity duration-300"
          style={{
            boxShadow: 'inset 0 0 110px 36px rgba(185, 28, 28, 0.55)',
          }}
        />
      )}

      {/* ==================== TITLE SCREEN ==================== */}
      {gameState === 'title' && (
        <div
          className="fixed inset-0 flex flex-col justify-between p-8 md:p-14 pointer-events-auto"
          style={{
            background:
              'linear-gradient(90deg, rgba(16,11,7,0.92) 0%, rgba(16,11,7,0.78) 44%, rgba(16,11,7,0.18) 100%)',
          }}
        >
          {/* Left-third negative-space composition */}
          <div className="max-w-lg my-auto space-y-6">
            {/* Bespoke SVG Crest & Display Title Lockup */}
            <div className="space-y-3">
              <svg
                viewBox="0 0 420 115"
                className="w-full max-w-[400px] h-auto drop-shadow-[0_6px_14px_rgba(0,0,0,0.8)]"
                aria-label="Embervale & Orcs Crest"
              >
                {/* Wooden Homestead Plaque Frame */}
                <rect
                  x="4"
                  y="8"
                  width="412"
                  height="98"
                  rx="14"
                  fill="#291b12"
                  stroke="#b45309"
                  strokeWidth="3"
                />
                <rect
                  x="11"
                  y="15"
                  width="398"
                  height="84"
                  rx="9"
                  fill="#1c120c"
                  stroke="#78350f"
                  strokeWidth="1.5"
                />
                {/* Crossed Wheat & Orc Cleaver Crest on Left */}
                <g transform="translate(26, 26)">
                  <circle cx="30" cy="30" r="26" fill="#2e1f14" stroke="#d97706" strokeWidth="2" />
                  {/* Golden Wheat Stalk */}
                  <path
                    d="M17 45C23 35 32 23 43 13"
                    stroke="#f59e0b"
                    strokeWidth="3"
                    strokeLinecap="round"
                  />
                  <ellipse cx="34" cy="21" rx="3" ry="5" transform="rotate(35 34 21)" fill="#fbbf24" />
                  <ellipse cx="28" cy="27" rx="3" ry="5" transform="rotate(35 28 27)" fill="#fbbf24" />
                  <ellipse cx="40" cy="16" rx="3" ry="5" transform="rotate(35 40 16)" fill="#fde047" />
                  {/* Iron Sword Blade */}
                  <path
                    d="M43 45L17 15"
                    stroke="#e2e8f0"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                  />
                  <path d="M35 43L43 35" stroke="#d97706" strokeWidth="3" strokeLinecap="round" />
                </g>
                {/* Title Lettering */}
                <text
                  x="98"
                  y="56"
                  fill="#fef3c7"
                  fontFamily="Fraunces, Georgia, serif"
                  fontWeight="700"
                  fontSize="33"
                  letterSpacing="0.5"
                >
                  EMBERVALE
                </text>
                <text
                  x="100"
                  y="84"
                  fill="#f97316"
                  fontFamily="Fraunces, Georgia, serif"
                  fontWeight="700"
                  fontSize="21"
                  letterSpacing="2.5"
                >
                  &amp; ORCS FRONTIER
                </text>
              </svg>

              <p className="text-amber-100/85 text-base leading-relaxed max-w-md">
                Cultivate golden parsnips and ember pumpkins by sunrise, erect timber fences around
                your plots, and cleave through the eastern Orc warband before night raiders trample
                your harvest.
              </p>
            </div>

            {/* Primary Start CTA */}
            <div className="pt-2 flex items-center gap-4">
              <button
                type="button"
                data-start="true"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onStartGame();
                }}
                className="px-7 py-3.5 rounded-xl font-display font-bold text-lg text-amber-950 bg-amber-400 hover:bg-amber-300 active:translate-y-0.5 transition-all shadow-[0_4px_0_#92400e] cursor-pointer whitespace-nowrap shrink-0"
              >
                Start Homestead
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onToggleMute();
                }}
                className="px-4 py-3.5 rounded-xl font-medium text-sm text-amber-200/90 bg-[#281b12] hover:bg-[#362519] border border-amber-800/60 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                {muted ? 'Sound: Muted' : 'Sound: On'}
              </button>
            </div>
          </div>

          {/* Single Flat Inline Control Hint Line */}
          <div className="text-xs md:text-sm text-amber-200/80 font-mono-tabular tracking-wide">
            WASD / Arrows Move · Space / Click Use Tool or Attack · 1–9 Select Slot · E Interact /
            Harvest · Shift Dash · Esc Pause
          </div>
        </div>
      )}

      {/* ==================== PLAYING HUD ==================== */}
      {gameState === 'playing' && (
        <>
          {/* TOP BAR: Compact Left Boss/Objective & Right Clock/Gold/Utility */}
          <div className="fixed top-3 left-3 right-3 flex items-start justify-between gap-4 pointer-events-none">
            {/* Top-Left: Valley Frontier Status & Warchief Rally Bar */}
            <div className="flex flex-col gap-2">
              <div
                className="px-3.5 py-2 rounded-xl border border-amber-900/80 flex items-center gap-4 shadow-lg"
                style={{ backgroundColor: 'rgba(28, 19, 13, 0.92)' }}
              >
                <div>
                  <div className="text-[10px] font-semibold tracking-wider text-amber-400/90 uppercase">
                    ORCS IN VALLEY
                  </div>
                  <div className="text-xl font-bold font-mono-tabular text-amber-50 leading-tight">
                    {Math.round(hud.orcsAlive)}
                  </div>
                </div>
                <div className="h-7 w-px bg-amber-900/70" />
                <div>
                  <div className="text-[10px] font-semibold tracking-wider text-amber-400/90 uppercase">
                    ORCS SLAIN
                  </div>
                  <div className="text-xl font-bold font-mono-tabular text-emerald-400 leading-tight">
                    {Math.round(hud.orcsSlain)}
                  </div>
                </div>
                <div className="h-7 w-px bg-amber-900/70" />
                <div>
                  <div className="text-[10px] font-semibold tracking-wider text-amber-400/90 uppercase">
                    HARVESTED
                  </div>
                  <div className="text-xl font-bold font-mono-tabular text-amber-200 leading-tight">
                    {Math.round(hud.cropsHarvested)}
                  </div>
                </div>
              </div>

              {/* Warchief Boss Bar if alive */}
              {hud.warchiefHp > 0 && (
                <div
                  className="px-3.5 py-2 rounded-xl border border-red-900/80 shadow-lg w-64"
                  style={{ backgroundColor: 'rgba(32, 14, 14, 0.92)' }}
                >
                  <div className="flex items-center justify-between text-[11px] font-bold text-red-300 mb-1">
                    <span>WARCHIEF GROMMASH</span>
                    <span className="font-mono-tabular">
                      {Math.round(hud.warchiefHp)}/{Math.round(hud.warchiefMaxHp)}
                    </span>
                  </div>
                  <div className="w-full h-2.5 bg-red-950 rounded-full overflow-hidden border border-red-900/60">
                    <div
                      className="h-full bg-red-500 transition-transform duration-150 origin-left"
                      style={{
                        transform: `scaleX(${Math.max(0, Math.min(1, hud.warchiefHp / Math.max(1, hud.warchiefMaxHp)))})`,
                      }}
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Center Contextual Notice or Interact Prompt */}
            <div className="flex flex-col items-center gap-1.5 mt-1">
              {hud.nearbyInteractPrompt && (
                <div
                  className="px-4 py-1.5 rounded-lg border border-amber-500/80 text-amber-100 text-xs md:text-sm font-semibold shadow-md"
                  style={{ backgroundColor: 'rgba(38, 25, 16, 0.94)' }}
                >
                  {hud.nearbyInteractPrompt}
                </div>
              )}
              {hud.activeNotice && (
                <div
                  className="px-3.5 py-1 rounded-lg border border-amber-700/70 text-amber-300 text-xs font-medium shadow"
                  style={{ backgroundColor: 'rgba(24, 16, 11, 0.9)' }}
                >
                  {hud.activeNotice}
                </div>
              )}
            </div>

            {/* Top-Right: Day, Clock, Gold & Utility Buttons */}
            <div className="flex items-start gap-2.5">
              <div
                className="px-4 py-2 rounded-xl border border-amber-900/80 flex items-center gap-4 shadow-lg"
                style={{ backgroundColor: 'rgba(28, 19, 13, 0.92)' }}
              >
                <div>
                  <div className="text-[10px] font-semibold tracking-wider text-amber-400/90 uppercase">
                    DAY {Math.round(hud.day)} · {clockInfo.phaseLabel}
                  </div>
                  <div className="text-lg font-bold font-mono-tabular text-amber-50 leading-tight">
                    {clockInfo.timeString}
                  </div>
                </div>
                <div className="h-7 w-px bg-amber-900/70" />
                <div>
                  <div className="text-[10px] font-semibold tracking-wider text-amber-400/90 uppercase">
                    GOLD
                  </div>
                  <div
                    data-testid="hud-gold"
                    className="text-xl font-bold font-mono-tabular text-amber-400 leading-tight"
                  >
                    {Math.round(hud.gold)}g
                  </div>
                </div>
              </div>

              {/* Compact Utility Controls (Shop [B], Mute [M], Pause [P], Restart [R]) */}
              <div className="flex items-center gap-1.5 pointer-events-auto">
                <button
                  type="button"
                  tabIndex={-1}
                  aria-label="Open Trading Post"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onCloseShop();
                  }}
                  className="px-3 h-10 rounded-xl border border-amber-800/90 flex items-center gap-1.5 text-xs font-bold text-amber-300 hover:bg-amber-950/80 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  style={{ backgroundColor: 'rgba(28, 19, 13, 0.92)' }}
                  title="Open Trading Post & Forge (B)"
                >
                  <span>Shop [B]</span>
                </button>

                <button
                  type="button"
                  tabIndex={-1}
                  aria-label={muted ? 'Unmute Audio' : 'Mute Audio'}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onToggleMute();
                  }}
                  className="w-10 h-10 rounded-xl border border-amber-900/80 flex items-center justify-center text-amber-200 hover:bg-amber-950/80 transition-colors cursor-pointer"
                  style={{ backgroundColor: 'rgba(28, 19, 13, 0.92)' }}
                  title="Mute Audio (M)"
                >
                  {muted ? (
                    <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M11 5L6 9H2V15H6L11 19V5Z" />
                      <path d="M22 9L16 15M16 9L22 15" />
                    </svg>
                  ) : (
                    <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M11 5L6 9H2V15H6L11 19V5Z" />
                      <path d="M15.5 8.5C16.8 9.8 16.8 14.2 15.5 15.5" />
                      <path d="M19 5C22 8 22 16 19 19" />
                    </svg>
                  )}
                </button>

                <button
                  type="button"
                  tabIndex={-1}
                  aria-label="Pause Game"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onTogglePause();
                  }}
                  className="w-10 h-10 rounded-xl border border-amber-900/80 flex items-center justify-center text-amber-200 hover:bg-amber-950/80 transition-colors cursor-pointer"
                  style={{ backgroundColor: 'rgba(28, 19, 13, 0.92)' }}
                  title="Pause Game (Esc / P)"
                >
                  <svg viewBox="0 0 24 24" className="w-5 h-5" fill="currentColor">
                    <rect x="6" y="5" width="4" height="14" rx="1" />
                    <rect x="14" y="5" width="4" height="14" rx="1" />
                  </svg>
                </button>

                <button
                  type="button"
                  tabIndex={-1}
                  aria-label="Restart Homestead"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onRestart();
                  }}
                  className="w-10 h-10 rounded-xl border border-amber-900/80 flex items-center justify-center text-amber-200 hover:bg-amber-950/80 transition-colors cursor-pointer"
                  style={{ backgroundColor: 'rgba(28, 19, 13, 0.92)' }}
                  title="Restart Game (R)"
                >
                  <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M3 12A9 9 0 1 0 6 5.3L3 8" />
                    <path d="M3 3V8H8" />
                  </svg>
                </button>
              </div>
            </div>
          </div>

          {/* BOTTOM BAR: Hotbar (Bottom-Center) & Health/Stamina Vitality Cluster (Bottom-Right) */}
          <div className="fixed bottom-3 left-3 right-3 flex items-end justify-between gap-4 pointer-events-none">
            {/* Bottom-Left: Active Tool Role Card */}
            <div
              className="hidden lg:flex flex-col px-3.5 py-2.5 rounded-xl border border-amber-900/80 shadow-lg min-w-[230px]"
              style={{ backgroundColor: 'rgba(28, 19, 13, 0.92)' }}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-amber-300">
                  [{selectedSlot.key}] {selectedSlot.name}
                </span>
                {selectedSlot.id === 'watering_can' && (
                  <span className="text-[11px] font-mono-tabular text-sky-300">
                    Water: {Math.round(hud.waterCharge)}/{Math.round(hud.maxWaterCharge)}
                  </span>
                )}
              </div>
              <span className="text-[11px] text-amber-100/80 mt-0.5">{selectedSlot.role}</span>
            </div>

            {/* Bottom-Center: 9-Slot Wooden Homestead Dock */}
            <div
              className="mx-auto px-2.5 py-2 rounded-2xl border-2 border-amber-800/90 shadow-2xl flex items-center gap-1.5 pointer-events-auto"
              style={{ backgroundColor: 'rgba(28, 19, 13, 0.95)' }}
              role="toolbar"
              aria-label="Equipment and Seed Hotbar"
            >
              {hud.hotbar.map((slot, index) => {
                const isSelected = index === hud.selectedSlotIndex;
                return (
                  <button
                    key={slot.id}
                    type="button"
                    tabIndex={-1}
                    aria-label={`${slot.name} Slot ${slot.key}`}
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onSelectSlot(index);
                    }}
                    className={`relative w-12 h-12 md:w-13 md:h-13 rounded-xl flex items-center justify-center transition-transform cursor-pointer ${
                      isSelected
                        ? 'bg-amber-500/25 border-2 border-amber-400 -translate-y-1 shadow-md'
                        : 'bg-[#281b12] border border-amber-900/70 hover:border-amber-700'
                    }`}
                  >
                    {/* Key Binding Corner Label */}
                    <span className="absolute top-0.5 left-1.5 text-[10px] font-mono-tabular font-bold text-amber-300/90">
                      {slot.key}
                    </span>

                    <ToolSvgIcon id={slot.id} className="w-7 h-7" />

                    {/* Stack Count for Seeds, Crops, Fences, or Loot */}
                    {slot.count !== undefined && (
                      <span className="absolute bottom-0.5 right-1.5 text-[11px] font-mono-tabular font-bold text-amber-100 drop-shadow">
                        {Math.round(slot.count)}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Bottom-Right: Vitality Hearts + Delayed Ghost HP & Stamina Bars */}
            <div
              className="px-4 py-2.5 rounded-xl border border-amber-900/80 shadow-lg flex flex-col gap-2 min-w-[220px]"
              style={{ backgroundColor: 'rgba(28, 19, 13, 0.92)' }}
            >
              {/* HP Row */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <div className="flex items-center gap-1">
                    {heartStates.map((st, i) => (
                      <VitalityHeartIcon key={i} state={st} />
                    ))}
                  </div>
                  <span className="text-xs font-bold font-mono-tabular text-red-200">
                    HP {Math.round(hud.hp)}/{Math.round(hud.maxHp)}
                  </span>
                </div>
                <div className="relative w-full h-2.5 bg-[#160d08] rounded-full overflow-hidden border border-amber-950">
                  {/* Delayed Damage Ghost Bar */}
                  <div
                    className="absolute inset-y-0 left-0 right-0 bg-amber-300/70 origin-left transition-transform duration-300"
                    style={{
                      transform: `scaleX(${Math.max(0, Math.min(1, hud.ghostHp / Math.max(1, hud.maxHp)))})`,
                    }}
                  />
                  {/* Live HP Fill */}
                  <div
                    className="absolute inset-y-0 left-0 right-0 bg-red-500 origin-left transition-transform duration-75"
                    style={{
                      transform: `scaleX(${Math.max(0, Math.min(1, hud.hp / Math.max(1, hud.maxHp)))})`,
                    }}
                  />
                </div>
              </div>

              {/* Stamina / Energy Row */}
              <div>
                <div className="flex items-center justify-between text-xs font-bold mb-1">
                  <span className="text-[10px] tracking-wider text-emerald-400 uppercase">
                    STAMINA
                  </span>
                  <span className="font-mono-tabular text-emerald-200">
                    {Math.round(hud.energy)}/{Math.round(hud.maxEnergy)}
                  </span>
                </div>
                <div className="relative w-full h-2.5 bg-[#160d08] rounded-full overflow-hidden border border-amber-950">
                  {/* Delayed Drain Ghost Bar */}
                  <div
                    className="absolute inset-y-0 left-0 right-0 bg-amber-200/60 origin-left transition-transform duration-300"
                    style={{
                      transform: `scaleX(${Math.max(0, Math.min(1, hud.ghostEnergy / Math.max(1, hud.maxEnergy)))})`,
                    }}
                  />
                  {/* Live Energy Fill */}
                  <div
                    className="absolute inset-y-0 left-0 right-0 bg-emerald-500 origin-left transition-transform duration-75"
                    style={{
                      transform: `scaleX(${Math.max(0, Math.min(1, hud.energy / Math.max(1, hud.maxEnergy)))})`,
                    }}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* ==================== MERCHANT & FORGE SHOP DRAWER ==================== */}
          {hud.shopOpen && (
            <div
              className="fixed inset-0 flex items-center justify-center p-4 pointer-events-auto z-20"
              style={{ backgroundColor: 'rgba(12, 8, 5, 0.72)' }}
            >
              <div className="w-full max-w-xl rounded-2xl border-2 border-amber-700 bg-[#1e140d] p-6 shadow-2xl text-amber-50 space-y-5">
                <div className="flex items-center justify-between border-b border-amber-900/80 pb-3">
                  <div>
                    <h2 className="text-2xl font-display font-bold text-amber-300">
                      Embervale Trading Post &amp; Forge
                    </h2>
                    <p className="text-xs text-amber-200/75">
                      Buy seeds, buildable fences, and forge upgrades — or ship harvested crops &amp;
                      Orc spoils.
                    </p>
                  </div>
                  <div className="text-right">
                    <div className="text-[10px] uppercase tracking-wider text-amber-400">
                      Purse
                    </div>
                    <div className="text-xl font-bold font-mono-tabular text-amber-300">
                      {Math.round(hud.gold)}g
                    </div>
                  </div>
                </div>

                {/* Buy Seeds & Fences Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => onBuySeed('seed_parsnip', CROPS.parsnip.seedPrice)}
                    className="flex items-center justify-between p-3 rounded-xl bg-[#2a1c12] hover:bg-[#352317] border border-amber-800/70 text-left transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5">
                      <ToolSvgIcon id="seed_parsnip" className="w-7 h-7 shrink-0" />
                      <div>
                        <div className="text-sm font-bold text-amber-100">Parsnip Seeds (x1)</div>
                        <div className="text-[11px] text-amber-200/70">2 Days · Sells 55g</div>
                      </div>
                    </div>
                    <span className="font-mono-tabular font-bold text-amber-400 text-sm">20g</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onBuySeed('seed_pumpkin', CROPS.pumpkin.seedPrice)}
                    className="flex items-center justify-between p-3 rounded-xl bg-[#2a1c12] hover:bg-[#352317] border border-amber-800/70 text-left transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5">
                      <ToolSvgIcon id="seed_pumpkin" className="w-7 h-7 shrink-0" />
                      <div>
                        <div className="text-sm font-bold text-amber-100">Pumpkin Seeds (x1)</div>
                        <div className="text-[11px] text-amber-200/70">3 Days · Sells 145g</div>
                      </div>
                    </div>
                    <span className="font-mono-tabular font-bold text-amber-400 text-sm">50g</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onBuySeed('seed_sunberry', CROPS.sunberry.seedPrice)}
                    className="flex items-center justify-between p-3 rounded-xl bg-[#2a1c12] hover:bg-[#352317] border border-amber-800/70 text-left transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5">
                      <ToolSvgIcon id="seed_sunberry" className="w-7 h-7 shrink-0" />
                      <div>
                        <div className="text-sm font-bold text-amber-100">Sunberry Seeds (x1)</div>
                        <div className="text-[11px] text-amber-200/70">4 Days · Sells 240g</div>
                      </div>
                    </div>
                    <span className="font-mono-tabular font-bold text-amber-400 text-sm">80g</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onBuySeed('wood_fence', 25)}
                    className="flex items-center justify-between p-3 rounded-xl bg-[#2a1c12] hover:bg-[#352317] border border-amber-800/70 text-left transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5">
                      <ToolSvgIcon id="wood_fence" className="w-7 h-7 shrink-0" />
                      <div>
                        <div className="text-sm font-bold text-amber-100">Wood Fence (x2)</div>
                        <div className="text-[11px] text-amber-200/70">Blocks Orc Crop Raids</div>
                      </div>
                    </div>
                    <span className="font-mono-tabular font-bold text-amber-400 text-sm">25g</span>
                  </button>
                </div>

                {/* Forge Upgrades & Shipping Actions */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={onUpgradeSword}
                    className="flex items-center justify-between p-3 rounded-xl bg-amber-950/60 hover:bg-amber-900/60 border border-amber-600/70 text-left transition-colors cursor-pointer"
                  >
                    <div>
                      <div className="text-sm font-bold text-amber-200">
                        Sharpen Blade (Lv.{hud.swordLevel + 1})
                      </div>
                      <div className="text-[11px] text-amber-200/70">+14 Melee Cleave Damage</div>
                    </div>
                    <span className="font-mono-tabular font-bold text-amber-300 text-sm">
                      {120 * hud.swordLevel}g
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={onUpgradeTools}
                    className="flex items-center justify-between p-3 rounded-xl bg-amber-950/60 hover:bg-amber-900/60 border border-amber-600/70 text-left transition-colors cursor-pointer"
                  >
                    <div>
                      <div className="text-sm font-bold text-amber-200">
                        Temper Tools (Lv.{hud.toolLevel + 1})
                      </div>
                      <div className="text-[11px] text-amber-200/70">
                        +25 Max Stamina &amp; Can Capacity
                      </div>
                    </div>
                    <span className="font-mono-tabular font-bold text-amber-300 text-sm">
                      {100 * hud.toolLevel}g
                    </span>
                  </button>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-amber-900/80">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={onShipAllLootAndCrops}
                      className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-slate-950 font-bold text-xs cursor-pointer whitespace-nowrap shrink-0"
                    >
                      Sell All Harvest &amp; Orc Tusks
                    </button>
                    <button
                      type="button"
                      onClick={onSleepInBed}
                      className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-amber-950 font-bold text-xs cursor-pointer whitespace-nowrap shrink-0"
                    >
                      Sleep Until Dawn (Next Day)
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={onCloseShop}
                    className="px-5 py-2.5 rounded-xl bg-[#2d1f14] hover:bg-[#3b291b] border border-amber-800 text-amber-100 font-semibold text-xs cursor-pointer whitespace-nowrap shrink-0"
                  >
                    Close [Esc]
                  </button>
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {/* ==================== PAUSE MODAL ==================== */}
      {gameState === 'paused' && (
        <div
          className="fixed inset-0 flex items-center justify-center p-4 pointer-events-auto z-30"
          style={{ backgroundColor: 'rgba(12, 8, 5, 0.78)' }}
        >
          <div className="w-full max-w-md rounded-2xl border-2 border-amber-700 bg-[#1e140d] p-7 shadow-2xl text-center space-y-6">
            <div className="space-y-1">
              <div className="text-xs font-semibold uppercase tracking-widest text-amber-400">
                Homestead Paused
              </div>
              <h2 className="text-3xl font-display font-bold text-amber-100">
                Rest by the Hearth
              </h2>
            </div>

            <div className="grid grid-cols-3 gap-2.5 text-center">
              <div className="p-3 rounded-xl bg-[#281b12] border border-amber-900/80">
                <div className="text-[10px] uppercase text-amber-400">Day</div>
                <div className="text-xl font-bold font-mono-tabular text-amber-100">
                  {Math.round(hud.day)}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-[#281b12] border border-amber-900/80">
                <div className="text-[10px] uppercase text-amber-400">Gold</div>
                <div className="text-xl font-bold font-mono-tabular text-amber-300">
                  {Math.round(hud.gold)}g
                </div>
              </div>
              <div className="p-3 rounded-xl bg-[#281b12] border border-amber-900/80">
                <div className="text-[10px] uppercase text-amber-400">Orcs Slain</div>
                <div className="text-xl font-bold font-mono-tabular text-emerald-400">
                  {Math.round(hud.orcsSlain)}
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-2.5">
              <button
                type="button"
                onClick={onTogglePause}
                className="w-full py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-amber-950 font-display font-bold text-base cursor-pointer"
              >
                Resume Homestead
              </button>
              <button
                type="button"
                onClick={onRestart}
                className="w-full py-2.5 rounded-xl bg-[#2a1c12] hover:bg-[#382619] border border-amber-800 text-amber-100 font-semibold text-sm cursor-pointer"
              >
                Restart Valley
              </button>
              <button
                type="button"
                onClick={onReturnTitle}
                className="w-full py-2.5 rounded-xl bg-transparent hover:bg-amber-950/60 text-amber-300/80 font-medium text-sm cursor-pointer"
              >
                Return to Title Screen
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================== VICTORY / GAME OVER MODAL ==================== */}
      {(gameState === 'gameover' || gameState === 'victory') && runStats && (
        <div
          className="fixed inset-0 flex items-center justify-center p-4 pointer-events-auto z-30"
          style={{ backgroundColor: 'rgba(12, 8, 5, 0.84)' }}
        >
          <div className="w-full max-w-md rounded-2xl border-2 border-amber-600 bg-[#1e140d] p-7 shadow-2xl text-center space-y-6">
            <div className="space-y-1.5">
              <div
                className={`text-xs font-bold uppercase tracking-widest ${
                  runStats.warchiefSlain ? 'text-emerald-400' : 'text-red-400'
                }`}
              >
                {runStats.warchiefSlain ? 'Frontier Liberated' : 'Homestead Overrun'}
              </div>
              <h2 className="text-3xl font-display font-bold text-amber-50">
                {runStats.warchiefSlain
                  ? 'Warchief Grommash Defeated!'
                  : 'Fallen in Embervale'}
              </h2>
              <p className="text-xs text-amber-200/75">{runStats.causeOfEnd}</p>
            </div>

            <div className="grid grid-cols-3 gap-2.5 text-center">
              <div className="p-3 rounded-xl bg-[#281b12] border border-amber-900/80">
                <div className="text-[10px] uppercase text-amber-400">Days</div>
                <div className="text-xl font-bold font-mono-tabular text-amber-100">
                  {Math.round(runStats.day)}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-[#281b12] border border-amber-900/80">
                <div className="text-[10px] uppercase text-amber-400">Total Gold</div>
                <div className="text-xl font-bold font-mono-tabular text-amber-300">
                  {Math.round(runStats.goldEarned)}g
                </div>
              </div>
              <div className="p-3 rounded-xl bg-[#281b12] border border-amber-900/80">
                <div className="text-[10px] uppercase text-amber-400">Orcs Slain</div>
                <div className="text-xl font-bold font-mono-tabular text-emerald-400">
                  {Math.round(runStats.orcsSlain)}
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-2.5">
              <button
                type="button"
                data-start="true"
                onClick={onRestart}
                className="w-full py-3.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-amber-950 font-display font-bold text-base cursor-pointer shadow-[0_4px_0_#92400e]"
              >
                {runStats.warchiefSlain ? 'Play Again' : 'Try Again'}
              </button>
              <button
                type="button"
                onClick={onReturnTitle}
                className="w-full py-2.5 rounded-xl bg-[#2a1c12] hover:bg-[#382619] border border-amber-800 text-amber-200 font-semibold text-sm cursor-pointer"
              >
                Title Screen
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
