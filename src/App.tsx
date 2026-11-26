import React, { useEffect, useRef, useState } from 'react';
import { GameState, HudSnapshot, RunStatsSnapshot, ToolId } from './game/types';
import { INITIAL_HOTBAR } from './game/rules';
import { GameCanvas, GameControllerApi } from './components/GameCanvas';
import { GameHud } from './components/GameHud';
import { sound } from './game/sound';

const INITIAL_HUD: HudSnapshot = {
  day: 1,
  timeMinutes: 390,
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
  selectedSlotIndex: 0,
  hotbar: INITIAL_HOTBAR,
  orcsAlive: 6,
  orcsSlain: 0,
  cropsHarvested: 0,
  warchiefHp: 220,
  warchiefMaxHp: 220,
  nearbyInteractPrompt: null,
  shopOpen: false,
  activeNotice: null,
};

export default function App() {
  const [gameState, setGameState] = useState<GameState>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('autostart') === '1') {
        return 'playing';
      }
    }
    return 'title';
  });

  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [runStats, setRunStats] = useState<RunStatsSnapshot | null>(null);
  const [muted, setMuted] = useState(false);
  const controllerRef = useRef<GameControllerApi | null>(null);

  // Sync game state machine to document.body.dataset.state
  useEffect(() => {
    document.body.dataset.state = gameState === 'victory' ? 'gameover' : gameState;
  }, [gameState]);

  // Title-to-Start keyboard handshake (Enter / Space) & global M / R shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (gameState === 'title' && (e.code === 'Enter' || e.code === 'Space')) {
        e.preventDefault();
        setGameState('playing');
      } else if (e.code === 'KeyM') {
        sound.muted = !sound.muted;
        setMuted(sound.muted);
      } else if (e.code === 'KeyR' && (gameState === 'playing' || gameState === 'paused')) {
        controllerRef.current?.restartGame();
        setRunStats(null);
        setGameState('playing');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [gameState]);

  const handleStartGame = () => {
    setGameState('playing');
  };

  const handleTogglePause = () => {
    setGameState((prev) => (prev === 'playing' ? 'paused' : prev === 'paused' ? 'playing' : prev));
  };

  const handleToggleMute = () => {
    sound.muted = !sound.muted;
    setMuted(sound.muted);
  };

  const handleRestart = () => {
    controllerRef.current?.restartGame();
    setRunStats(null);
    setGameState('playing');
  };

  const handleReturnTitle = () => {
    controllerRef.current?.restartGame();
    setRunStats(null);
    setGameState('title');
  };

  const handleGameEnd = (outcome: 'victory' | 'gameover', stats: RunStatsSnapshot) => {
    setRunStats(stats);
    setGameState(outcome);
  };

  return (
    <main className="relative w-screen h-screen overflow-hidden bg-[#140f0b]">
      <GameCanvas
        gameState={gameState}
        onHudUpdate={setHud}
        onGameEnd={handleGameEnd}
        onTogglePause={handleTogglePause}
        controllerRef={controllerRef}
      />
      <GameHud
        gameState={gameState}
        hud={hud}
        runStats={runStats}
        muted={muted}
        onStartGame={handleStartGame}
        onSelectSlot={(idx) => controllerRef.current?.selectSlot(idx)}
        onTogglePause={handleTogglePause}
        onToggleMute={handleToggleMute}
        onRestart={handleRestart}
        onReturnTitle={handleReturnTitle}
        onBuySeed={(id: ToolId, cost: number) => controllerRef.current?.buySeed(id, cost)}
        onUpgradeSword={() => controllerRef.current?.upgradeSword()}
        onUpgradeTools={() => controllerRef.current?.upgradeTools()}
        onShipAllLootAndCrops={() => controllerRef.current?.shipAllLootAndCrops()}
        onSleepInBed={() => controllerRef.current?.sleepInBed()}
        onCloseShop={() => controllerRef.current?.closeShop()}
      />
    </main>
  );
}
