import { useCallback, useEffect, useMemo, useState } from 'react';
import { AlleyExplorationView } from './components/AlleyExplorationView';
import { BottomThumbNav } from './components/BottomThumbNav';
import { CharacterArchiveView } from './components/CharacterArchiveView';
import { DarkroomDiaryModal } from './components/DarkroomDiaryModal';
import { DarkroomView } from './components/DarkroomView';
import { DeductionAndAlbumView } from './components/DeductionAndAlbumView';
import { FilmStripTopBar } from './components/FilmStripTopBar';
import { NegativeWorldView } from './components/NegativeWorldView';
import { StatusModals } from './components/StatusModals';
import { StudioAndCodexView } from './components/StudioAndCodexView';
import { ThreeEnlargerScene } from './components/ThreeEnlargerScene';
import { TitleScreen } from './components/TitleScreen';
import { soundEngine } from './game/audio';
import { CHAPTERS, CHARACTERS, INITIAL_UPGRADES } from './game/chapters';
import {
  MAX_DEVELOPER,
  applyFixingStep,
  computeChapterCompletionRatio,
  computeDailyCommissionReward,
  getUpgradeCost,
} from './game/rules';
import type {
  ChapterProgress,
  CharacterState,
  DarkroomResult,
  DiaryEntry,
  GameState,
  Inventory,
  StationId,
  StudioUpgrade,
} from './game/types';

function createInitialProgress(): Record<number, ChapterProgress> {
  const map: Record<number, ChapterProgress> = {};
  for (const ch of CHAPTERS) {
    map[ch.id] = {
      exploredHotspots: [],
      darkroomGrade: null,
      darkroomScore: 0,
      negativeNodesRead: [],
      restored: false,
      deduced: false,
      wrongDeductions: 0,
      albumPlaced: false,
    };
  }
  return map;
}

function createInitialCharacters(): Record<string, CharacterState> {
  return {
    grandma: { id: 'grandma', level: 1, exp: 0, shards: 3 },
    lin: { id: 'lin', level: 1, exp: 0, shards: 2 },
    shen: { id: 'shen', level: 1, exp: 0, shards: 2 },
    zhou: { id: 'zhou', level: 1, exp: 0, shards: 2 },
    lu: { id: 'lu', level: 1, exp: 0, shards: 2 },
  };
}

function createInitialInventory(): Inventory {
  return {
    coins: 120,
    heartfelt: 0,
    developer: 120,
    silverSalt: 36,
    photoPaper: 4,
  };
}

export default function App() {
  const [gameState, setGameState] = useState<GameState>(() => {
    if (
      typeof window !== 'undefined' &&
      new URLSearchParams(window.location.search).get('autostart') === '1'
    ) {
      return 'playing';
    }
    return 'title';
  });

  const [activeStation, setActiveStation] = useState<StationId>('alley');
  const [activeChapterId, setActiveChapterId] = useState<number>(1);
  const [unlockedChapterId, setUnlockedChapterId] = useState<number>(
    CHAPTERS.length
  );
  const [chapterProgress, setChapterProgress] = useState<
    Record<number, ChapterProgress>
  >(createInitialProgress);
  const [charStates, setCharStates] = useState<Record<string, CharacterState>>(
    createInitialCharacters
  );
  const [inventory, setInventory] = useState<Inventory>(createInitialInventory);
  const [upgrades, setUpgrades] = useState<StudioUpgrade[]>(INITIAL_UPGRADES);
  const [diaryEntries, setDiaryEntries] = useState<Record<number, DiaryEntry>>({});
  const [diaryModalChapterId, setDiaryModalChapterId] = useState<number | null>(
    null
  );
  const [dailyCommissionsDone, setDailyCommissionsDone] = useState<number>(0);
  const [muted, setMuted] = useState(false);

  // Sync game state machine to document.body.dataset.state
  useEffect(() => {
    document.body.dataset.state = gameState;
  }, [gameState]);

  // Passive developer liquid regeneration (1 point / 6s in interactive preview)
  useEffect(() => {
    if (gameState !== 'playing') return;
    const interval = window.setInterval(() => {
      setInventory((prev) =>
        prev.developer < MAX_DEVELOPER
          ? { ...prev, developer: prev.developer + 1 }
          : prev
      );
    }, 6000);
    return () => window.clearInterval(interval);
  }, [gameState]);

  const handleToggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      soundEngine.setMuted(next);
      return next;
    });
  }, []);

  // Global keyboard shortcuts: Esc / P to Pause, M to Mute
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') {
        if (diaryModalChapterId !== null) {
          setDiaryModalChapterId(null);
          return;
        }
        setGameState((curr) =>
          curr === 'playing' ? 'paused' : curr === 'paused' ? 'playing' : curr
        );
      } else if (e.key === 'm' || e.key === 'M') {
        handleToggleMute();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [diaryModalChapterId, handleToggleMute]);

  const activeChapter = useMemo(
    () => CHAPTERS.find((c) => c.id === activeChapterId) ?? CHAPTERS[0],
    [activeChapterId]
  );

  const activeProgress = chapterProgress[activeChapter.id];
  const completionPct = computeChapterCompletionRatio(
    activeProgress,
    activeChapter.hotspots.length,
    activeChapter.negativeNodes.length
  );

  const hasSavedProgress = useMemo(
    () =>
      Object.values(chapterProgress).some(
        (p) => p.exploredHotspots.length > 0 || p.darkroomGrade !== null
      ),
    [chapterProgress]
  );

  const handleStartGame = useCallback(() => {
    soundEngine.playShutter();
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    setGameState('playing');
  }, []);

  const handleExploreHotspot = (hotspotId: string) => {
    setChapterProgress((prev) => {
      const curr = prev[activeChapter.id];
      if (curr.exploredHotspots.includes(hotspotId)) return prev;
      return {
        ...prev,
        [activeChapter.id]: {
          ...curr,
          exploredHotspots: [...curr.exploredHotspots, hotspotId],
        },
      };
    });
  };

  const handleDarkroomComplete = (res: DarkroomResult) => {
    setInventory((prev) => ({
      ...prev,
      developer: Math.max(0, prev.developer - 8),
      silverSalt: prev.silverSalt + res.silverSaltEarned,
      photoPaper: prev.photoPaper + res.paperEarned,
    }));

    setCharStates((prev) => {
      const targetId = activeChapter.rewardCharId;
      const existing = prev[targetId];
      if (!existing) return prev;
      return {
        ...prev,
        [targetId]: {
          ...existing,
          shards: existing.shards + res.shardsEarned,
        },
      };
    });

    setChapterProgress((prev) => {
      const curr = prev[activeChapter.id];
      const rankWeight = { S: 3, A: 2, B: 1 };
      const betterGrade =
        !curr.darkroomGrade ||
        rankWeight[res.grade] >= rankWeight[curr.darkroomGrade]
          ? res.grade
          : curr.darkroomGrade;
      return {
        ...prev,
        [activeChapter.id]: {
          ...curr,
          darkroomGrade: betterGrade,
          darkroomScore: Math.max(curr.darkroomScore, res.score),
        },
      };
    });
  };

  const handleReadNegativeNode = (nodeId: string) => {
    setChapterProgress((prev) => {
      const curr = prev[activeChapter.id];
      if (curr.negativeNodesRead.includes(nodeId)) return prev;
      return {
        ...prev,
        [activeChapter.id]: {
          ...curr,
          negativeNodesRead: [...curr.negativeNodesRead, nodeId],
        },
      };
    });
  };

  const handleCompleteRestoration = () => {
    setChapterProgress((prev) => ({
      ...prev,
      [activeChapter.id]: {
        ...prev[activeChapter.id],
        restored: true,
      },
    }));
    // Open the Darkroom Diary gently right after completing restoration!
    setDiaryModalChapterId(activeChapter.id);
  };

  const handleSaveDiaryEntry = (entry: DiaryEntry) => {
    setDiaryEntries((prev) => ({
      ...prev,
      [entry.chapterId]: entry,
    }));
  };

  const handleRecordWrongDeduction = (count: number) => {
    setChapterProgress((prev) => ({
      ...prev,
      [activeChapter.id]: {
        ...prev[activeChapter.id],
        wrongDeductions: count,
      },
    }));
  };

  const handleSolvedDeduction = () => {
    setChapterProgress((prev) => ({
      ...prev,
      [activeChapter.id]: {
        ...prev[activeChapter.id],
        deduced: true,
      },
    }));
  };

  const handlePlaceInAlbum = (endingChoice?: ChapterProgress['endingChoice']) => {
    const ch = activeChapter;
    setChapterProgress((prev) => ({
      ...prev,
      [ch.id]: {
        ...prev[ch.id],
        albumPlaced: true,
        endingChoice,
      },
    }));
    setInventory((prev) => ({
      ...prev,
      coins: prev.coins + ch.rewardCoins,
      heartfelt: prev.heartfelt + ch.rewardHeartfelt,
    }));
    setUnlockedChapterId((prev) => Math.max(prev, Math.min(CHAPTERS.length, ch.id + 1)));
    setGameState('gameover');
  };

  const handleUpgradeCharacter = (charId: string) => {
    setCharStates((prev) => {
      const char = prev[charId];
      if (!char) return prev;
      const step = applyFixingStep(
        char,
        inventory.silverSalt,
        inventory.photoPaper,
        42
      );
      if (!step.leveledUp && step.nextChar.exp === char.exp) return prev;
      setInventory((inv) => ({
        ...inv,
        silverSalt: step.nextSilverSalt,
        photoPaper: step.nextPhotoPaper,
      }));
      return {
        ...prev,
        [charId]: step.nextChar,
      };
    });
  };

  const handleUpgradeStudio = (upgradeId: StudioUpgrade['id']) => {
    setUpgrades((prev) =>
      prev.map((u) => {
        if (u.id !== upgradeId || u.level >= u.maxLevel) return u;
        const cost = getUpgradeCost(u.baseCost, u.level);
        if (inventory.coins < cost) return u;
        setInventory((inv) => ({ ...inv, coins: inv.coins - cost }));
        return { ...u, level: u.level + 1 };
      })
    );
  };

  const handleCompleteDailyCommission = () => {
    if (dailyCommissionsDone >= 3) return;
    const rep = upgrades.reduce((acc, u) => acc + u.level, 0);
    const reward = computeDailyCommissionReward(rep);
    if (inventory.developer < reward.developerCost) return;

    setInventory((prev) => ({
      ...prev,
      coins: prev.coins + reward.coins,
      silverSalt: prev.silverSalt + reward.silverSalt,
      developer: prev.developer - reward.developerCost,
    }));
    setDailyCommissionsDone((d) => d + 1);
  };

  const handleRestartChapter = () => {
    setChapterProgress((prev) => ({
      ...prev,
      [activeChapter.id]: {
        exploredHotspots: [],
        darkroomGrade: null,
        darkroomScore: 0,
        negativeNodesRead: [],
        restored: false,
        deduced: false,
        wrongDeductions: 0,
        albumPlaced: false,
      },
    }));
    setActiveStation('alley');
    setGameState('playing');
  };

  const handleNextChapter = () => {
    const nextId = Math.min(CHAPTERS.length, activeChapter.id + 1);
    setActiveChapterId(nextId);
    setActiveStation('alley');
    setGameState('playing');
  };

  const isNegativeMode =
    activeStation === 'negative' ||
    activeStation === 'darkroom' ||
    activeStation === 'enlarger3d';

  const diaryModalChapter =
    CHAPTERS.find((c) => c.id === diaryModalChapterId) ?? activeChapter;

  if (gameState === 'title') {
    return (
      <TitleScreen
        onStart={handleStartGame}
        hasSavedProgress={hasSavedProgress}
      />
    );
  }

  return (
    <div className="flex h-full w-full flex-col overflow-hidden bg-[#140F0D]">
      <FilmStripTopBar
        chapters={CHAPTERS}
        activeChapterId={activeChapter.id}
        unlockedChapterId={unlockedChapterId}
        completionPct={completionPct}
        inventory={inventory}
        muted={muted}
        isNegativeMode={isNegativeMode}
        onSelectChapter={(id) => {
          soundEngine.playTapeClick();
          setActiveChapterId(id);
          setActiveStation('alley');
        }}
        onToggleMute={handleToggleMute}
        onPause={() => setGameState('paused')}
      />

      <main className="relative flex-1 overflow-hidden">
        {activeStation === 'alley' && (
          <AlleyExplorationView
            key={activeChapter.id}
            chapter={activeChapter}
            exploredHotspots={activeProgress.exploredHotspots}
            onExploreHotspot={handleExploreHotspot}
            onGoToDarkroom={() => setActiveStation('darkroom')}
          />
        )}

        {activeStation === 'darkroom' && (
          <DarkroomView
            key={activeChapter.id}
            chapter={activeChapter}
            developerStock={inventory.developer}
            priorGrade={activeProgress.darkroomGrade}
            onDevelopComplete={handleDarkroomComplete}
            onProceedTo3DOrNegative={() => setActiveStation('negative')}
          />
        )}

        {activeStation === 'enlarger3d' && (
          <ThreeEnlargerScene
            chapter={activeChapter}
            onJumpToDarkroom={() => setActiveStation('darkroom')}
          />
        )}

        {activeStation === 'negative' && (
          <NegativeWorldView
            chapter={activeChapter}
            readNodeIds={activeProgress.negativeNodesRead}
            restored={activeProgress.restored}
            onReadNode={handleReadNegativeNode}
            onCompleteRestoration={handleCompleteRestoration}
            onOpenDiary={() => setDiaryModalChapterId(activeChapter.id)}
            onGoToDeduction={() => setActiveStation('deduction')}
          />
        )}

        {activeStation === 'deduction' && (
          <DeductionAndAlbumView
            chapter={activeChapter}
            restored={activeProgress.restored}
            deduced={activeProgress.deduced}
            wrongDeductions={activeProgress.wrongDeductions}
            albumPlaced={activeProgress.albumPlaced}
            endingChoice={activeProgress.endingChoice}
            diaryEntry={diaryEntries[activeChapter.id]}
            onRecordWrongDeduction={handleRecordWrongDeduction}
            onSolvedDeduction={handleSolvedDeduction}
            onOpenDiary={() => setDiaryModalChapterId(activeChapter.id)}
            onPlaceInAlbum={handlePlaceInAlbum}
          />
        )}

        {activeStation === 'characters' && (
          <CharacterArchiveView
            characters={CHARACTERS}
            charStates={charStates}
            silverSalt={inventory.silverSalt}
            photoPaper={inventory.photoPaper}
            onUpgradeCharacter={handleUpgradeCharacter}
          />
        )}

        {activeStation === 'studio' && (
          <StudioAndCodexView
            upgrades={upgrades}
            inventory={inventory}
            chapterProgress={chapterProgress}
            diaryEntries={diaryEntries}
            dailyCommissionsDone={dailyCommissionsDone}
            onUpgradeStudio={handleUpgradeStudio}
            onCompleteDailyCommission={handleCompleteDailyCommission}
            onOpenDiaryForChapter={(id) => setDiaryModalChapterId(id)}
          />
        )}
      </main>

      <BottomThumbNav
        activeStation={activeStation}
        progress={activeProgress}
        totalHotspots={activeChapter.hotspots.length}
        isNegativeMode={isNegativeMode}
        onSelectStation={(st) => {
          soundEngine.playTapeClick();
          setActiveStation(st);
        }}
      />

      <DarkroomDiaryModal
        open={diaryModalChapterId !== null}
        chapter={diaryModalChapter}
        existingEntry={diaryEntries[diaryModalChapter.id]}
        onSaveEntry={handleSaveDiaryEntry}
        onClose={() => setDiaryModalChapterId(null)}
      />

      <StatusModals
        gameState={gameState}
        activeChapter={activeChapter}
        progress={activeProgress}
        completionPct={completionPct}
        hasNextChapter={activeChapter.id < CHAPTERS.length}
        onResume={() => setGameState('playing')}
        onRestartChapter={handleRestartChapter}
        onNextChapter={handleNextChapter}
        onReturnTitle={() => setGameState('title')}
      />
    </div>
  );
}
