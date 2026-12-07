import React, { useEffect, useRef, useState } from 'react';
import { soundEngine } from '../game/audio';
import { ASSET_URLS } from '../game/chapters';
import type {
  ChapterData,
  DialogueChoice,
  DialogueLine,
  Hotspot,
} from '../game/types';
import { TactileHotspotProp } from './TactileHotspotProp';

interface AlleyExplorationViewProps {
  chapter: ChapterData;
  exploredHotspots: string[];
  onExploreHotspot: (hotspotId: string) => void;
  onGoToDarkroom: () => void;
}

type PortraitId = NonNullable<DialogueLine['portrait']>;

interface CharacterStyleSpec {
  roleTag: string;
  eraLabel: string;
  accent: string;
  frameBg: string;
  imageUrl: string;
}

const CHARACTER_STYLE_MAP: Record<PortraitId, CharacterStyleSpec> = {
  grandma: {
    roleTag: '银盐初代修片师',
    eraLabel: '1931 · 暗房守望',
    accent: '#9E352B',
    frameBg: '#F6E8DD',
    imageUrl: ASSET_URLS.portraitGrandma,
  },
  lin: {
    roleTag: '巷口语文老师',
    eraLabel: '1995 · 雨夜信笺',
    accent: '#4F6C7A',
    frameBg: '#EBF1F4',
    imageUrl: ASSET_URLS.portraitLin,
  },
  shen: {
    roleTag: '录像厅青年老板',
    eraLabel: '1994 · 红标磁带',
    accent: '#3F6584',
    frameBg: '#E8EFF6',
    imageUrl: ASSET_URLS.portraitShen,
  },
  zhou: {
    roleTag: '退休铁路扳道工',
    eraLabel: '1992 · 二号月台',
    accent: '#4E6B58',
    frameBg: '#EBF1EC',
    imageUrl: ASSET_URLS.portraitZhou,
  },
  lu: {
    roleTag: '临水卫生院医师',
    eraLabel: '1990 · 微缩夜诊',
    accent: '#635196',
    frameBg: '#EFEBF7',
    imageUrl: ASSET_URLS.portraitLu,
  },
  player: {
    roleTag: '见习修片师 · 阿澄',
    eraLabel: '1998 · 接店继承人',
    accent: '#B55B41',
    frameBg: '#F8EFE6',
    imageUrl: ASSET_URLS.portraitPlayer,
  },
  narrator: {
    roleTag: '临水巷拾光记录者',
    eraLabel: '1998 · 街巷手记',
    accent: '#7D6655',
    frameBg: '#EFE6D7',
    imageUrl: ASSET_URLS.portraitNarrator,
  },
};

interface VisualNovelDialogueStageProps {
  speaker: string;
  portrait?: PortraitId;
  metaLeft: string;
  counterText: string;
  text: string;
  pauseWaiting: boolean;
  pausePlaceholder: string;
  choices?: DialogueChoice[];
  pickedChoice?: DialogueChoice;
  onPickChoice: (choice: DialogueChoice) => void;
  children?: React.ReactNode;
  leftControls: React.ReactNode;
  primaryButtonLabel: string;
  onPrimaryAction: () => void;
  primaryAccentHex: string;
  historyPanel?: React.ReactNode;
}

const VisualNovelDialogueStage: React.FC<VisualNovelDialogueStageProps> = ({
  speaker,
  portrait = 'narrator',
  metaLeft,
  counterText,
  text,
  pauseWaiting,
  pausePlaceholder,
  choices,
  pickedChoice,
  onPickChoice,
  children,
  leftControls,
  primaryButtonLabel,
  onPrimaryAction,
  primaryAccentHex,
  historyPanel,
}) => {
  const spec = CHARACTER_STYLE_MAP[portrait] ?? CHARACTER_STYLE_MAP.narrator;
  const badgeColor = spec.accent || primaryAccentHex;

  return (
    <div className="mx-auto w-full max-w-4xl">
      <div className="relative flex flex-col sm:flex-row sm:items-end">
        {/* Large Standing Character Portrait rising above the left side of the dialogue box */}
        <div className="pointer-events-none relative z-10 ml-3 -mb-5 w-28 shrink-0 sm:ml-0 sm:-mb-2 sm:w-44 md:w-48">
          <div
            className="-rotate-[1.2deg] overflow-hidden rounded-t-md border-2 p-1.5 shadow-[0_14px_30px_rgba(16,10,6,0.48)]"
            style={{
              borderColor: `${badgeColor}77`,
              backgroundColor: spec.frameBg,
            }}
          >
            <img
              src={spec.imageUrl}
              alt={speaker}
              referrerPolicy="no-referrer"
              className="aspect-[3/4] w-full rounded-sm object-cover object-top"
              style={{
                filter:
                  portrait === 'grandma'
                    ? 'sepia(0.1) contrast(1.03)'
                    : portrait === 'lu'
                      ? 'saturate(0.92) contrast(1.05)'
                      : 'contrast(1.02)',
              }}
            />
          </div>
        </div>

        {/* Torn-Paper Cream Dialogue Banner */}
        <div className="dialogue-paper-banner relative z-20 min-w-0 flex-1 rounded-xl px-4 pb-4 pt-6 sm:-ml-6 sm:pl-9 sm:pr-6 sm:pt-5">
          {/* Overlapping Speaker Nameplate Badge */}
          <div
            className="absolute -top-3.5 left-5 z-30 flex items-center gap-1.5 rounded-sm px-3.5 py-1 text-xs font-bold tracking-wide text-[#FDF8F2] shadow-md -rotate-[0.6deg]"
            style={{ backgroundColor: badgeColor }}
          >
            <span>{speaker}</span>
            <span aria-hidden="true" className="opacity-70">
              ·
            </span>
            <span className="font-normal opacity-90">{spec.roleTag}</span>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#7D6655]">
            <span className="truncate">{metaLeft}</span>
            <span className="font-meter shrink-0 text-[#8A7361]">
              {counterText}
            </span>
          </div>

          <p className="mt-2 min-h-[3.4rem] font-editorial text-sm leading-relaxed text-[#2C221C] sm:text-[16px]">
            {pauseWaiting ? (
              <span className="italic text-[#8A7361]">{pausePlaceholder}</span>
            ) : (
              text
            )}
          </p>

          {/* Situational Branching Choices */}
          {!pauseWaiting && choices && (
            <div className="mt-3 space-y-2 border-t border-[#3B2E26]/12 pt-2.5">
              {!pickedChoice ? (
                <>
                  <div className="text-[11px] font-medium text-[#7D6655]">
                    情景回应：
                  </div>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {choices.map((ch) => (
                      <button
                        key={ch.id}
                        type="button"
                        onClick={() => onPickChoice(ch)}
                        className="min-h-[42px] cursor-pointer rounded border border-[#3B2E26]/22 bg-[#FAF4E8] px-3 py-2 text-left text-xs font-medium text-[#2C221C] transition-colors hover:bg-[#EFE2CE]"
                      >
                        ▸ {ch.label}
                      </button>
                    ))}
                  </div>
                </>
              ) : (
                <div className="rounded border border-[#5B7A6D]/35 bg-[#E9F0EC] px-3 py-2.5 text-xs">
                  <div className="font-semibold text-[#2D4A3E]">
                    {pickedChoice.replySpeaker}
                  </div>
                  <p className="mt-1 font-editorial leading-relaxed text-[#2C221C]">
                    {pickedChoice.replyText}
                  </p>
                  <div className="mt-0.5 text-[11px] italic text-[#5B7A6D]">
                    {pickedChoice.moodCue}
                  </div>
                </div>
              )}
            </div>
          )}

          {children}

          <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">{leftControls}</div>

            <button
              type="button"
              onClick={onPrimaryAction}
              className="min-h-[40px] cursor-pointer rounded px-5 py-2 text-xs font-semibold text-[#FDF8F2] shadow hover:opacity-92 whitespace-nowrap"
              style={{ backgroundColor: badgeColor }}
            >
              {primaryButtonLabel}
            </button>
          </div>

          {historyPanel}

          {/* Classic RPG bottom-center continue triangle indicator */}
          <div
            aria-hidden="true"
            className="animate-cue-bob pointer-events-none absolute -bottom-2.5 left-1/2 -translate-x-1/2"
          >
            <svg viewBox="0 0 18 12" className="h-3 w-4 drop-shadow">
              <polygon
                points="1,1 17,1 9,11"
                fill={badgeColor}
                stroke="#FAF4E8"
                strokeWidth="1.5"
              />
            </svg>
          </div>
        </div>
      </div>
    </div>
  );
};

export const AlleyExplorationView: React.FC<AlleyExplorationViewProps> = ({
  chapter,
  exploredHotspots,
  onExploreHotspot,
  onGoToDarkroom,
}) => {
  const [prologueOpen, setPrologueOpen] = useState<boolean>(
    exploredHotspots.length === 0
  );
  const [prologueIdx, setPrologueIdx] = useState(0);
  const [activeHotspot, setActiveHotspot] = useState<Hotspot | null>(null);
  const [lineIndex, setLineIndex] = useState(0);
  const [autoPlay, setAutoPlay] = useState(false);
  const [showLog, setShowLog] = useState(false);
  const [pauseWaiting, setPauseWaiting] = useState(false);
  const [dialogueHistory, setDialogueHistory] = useState<DialogueLine[]>([]);
  const [chosenChoices, setChosenChoices] = useState<
    Record<string, DialogueChoice>
  >({});

  const [interactedIds, setInteractedIds] = useState<Record<string, boolean>>({});
  const weatherCanvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    setPrologueOpen(exploredHotspots.length === 0);
    setPrologueIdx(0);
    setActiveHotspot(null);
    setLineIndex(0);
    setAutoPlay(false);
    setShowLog(false);
    setChosenChoices({});
    setInteractedIds({});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chapter.id]);

  // Ambient weather particle canvas (autumn leaves / silver rain / frost)
  useEffect(() => {
    const canvas = weatherCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    let lastTime = performance.now();

    const particles = Array.from({ length: 34 }, (_, idx) => ({
      x: (idx * 97) % 1440,
      y: (idx * 61) % 800,
      speed:
        chapter.moodTheme === 'rain'
          ? 340 + (idx % 5) * 55
          : 22 + (idx % 4) * 9,
      drift: chapter.moodTheme === 'rain' ? -45 : ((idx % 3) - 1) * 18,
      size: chapter.moodTheme === 'rain' ? 14 + (idx % 10) : 2.5 + (idx % 4),
      alpha: 0.22 + (idx % 5) * 0.1,
    }));

    const render = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const w = canvas.clientWidth || 1280;
      const h = canvas.clientHeight || 720;
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }

      ctx.clearRect(0, 0, w, h);

      particles.forEach((p, idx) => {
        p.y += p.speed * dt;
        p.x += p.drift * dt;
        if (chapter.moodTheme !== 'rain') {
          p.x += Math.sin(now * 0.001 + idx) * 12 * dt;
        }
        if (p.y > h + 20) {
          p.y = -20;
          p.x = Math.random() * w;
        }
        if (p.x < -20) p.x = w + 10;
        if (p.x > w + 20) p.x = -10;

        if (chapter.moodTheme === 'rain') {
          ctx.strokeStyle = `rgba(218, 232, 245, ${p.alpha})`;
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x - 4, p.y + p.size);
          ctx.stroke();
        } else if (chapter.moodTheme === 'autumn') {
          ctx.fillStyle = `rgba(232, 168, 92, ${p.alpha})`;
          ctx.beginPath();
          ctx.ellipse(
            p.x,
            p.y,
            p.size * 1.4,
            p.size * 0.7,
            now * 0.001 + idx,
            0,
            Math.PI * 2
          );
          ctx.fill();
        } else {
          ctx.fillStyle = `rgba(220, 235, 250, ${p.alpha})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * 0.7, 0, Math.PI * 2);
          ctx.fill();
        }
      });

      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animId);
  }, [chapter.moodTheme]);

  const currentLines = activeHotspot?.dialogue ?? [];
  const currentLine = currentLines[lineIndex] ?? null;

  useEffect(() => {
    const activeLine = prologueOpen
      ? chapter.prologueLines[prologueIdx]
      : currentLine;
    if (!activeLine?.pauseBeforeMs) {
      setPauseWaiting(false);
      return;
    }
    setPauseWaiting(true);
    const t = window.setTimeout(() => {
      setPauseWaiting(false);
    }, activeLine.pauseBeforeMs);
    return () => window.clearTimeout(t);
  }, [prologueOpen, prologueIdx, chapter.prologueLines, currentLine]);

  useEffect(() => {
    if (!autoPlay || !activeHotspot || pauseWaiting) return;
    if (currentLine?.choices && !chosenChoices[currentLine.id]) return;
    const t = window.setTimeout(() => {
      if (lineIndex + 1 < currentLines.length) {
        setLineIndex((i) => i + 1);
      } else {
        setAutoPlay(false);
      }
    }, 2600);
    return () => window.clearTimeout(t);
  }, [
    autoPlay,
    activeHotspot,
    lineIndex,
    currentLines.length,
    pauseWaiting,
    currentLine,
    chosenChoices,
  ]);

  const handleOpenHotspot = (spot: Hotspot) => {
    soundEngine.playShutter();
    setActiveHotspot(spot);
    setLineIndex(0);
    setShowLog(false);
    setDialogueHistory((prev) => {
      const existingIds = new Set(prev.map((l) => l.id));
      const fresh = spot.dialogue.filter((l) => !existingIds.has(l.id));
      return [...prev, ...fresh];
    });
    if (!exploredHotspots.includes(spot.id)) {
      onExploreHotspot(spot.id);
    }
  };

  const handleSelectChoice = (lineId: string, choice: DialogueChoice) => {
    soundEngine.playTapeClick();
    setChosenChoices((prev) => ({ ...prev, [lineId]: choice }));
    setDialogueHistory((prev) => {
      const replyId = `${lineId}_${choice.id}`;
      if (prev.some((l) => l.id === replyId)) return prev;
      return [
        ...prev,
        {
          id: replyId,
          speaker: choice.replySpeaker,
          text: choice.replyText,
        },
      ];
    });
  };

  const handleAdvanceDialogue = () => {
    if (!activeHotspot) return;
    if (lineIndex + 1 < currentLines.length) {
      setLineIndex((i) => i + 1);
    } else {
      setActiveHotspot(null);
    }
  };

  const handleAdvancePrologue = () => {
    soundEngine.playTapeClick();
    if (prologueIdx + 1 < chapter.prologueLines.length) {
      setPrologueIdx((i) => i + 1);
    } else {
      soundEngine.playShutter();
      setPrologueOpen(false);
    }
  };

  const allExplored = exploredHotspots.length >= chapter.hotspots.length;
  const moodFilter =
    chapter.moodTheme === 'rain'
      ? 'brightness(0.82) saturate(0.8) hue-rotate(-8deg)'
      : chapter.moodTheme === 'frost'
        ? 'brightness(0.88) saturate(0.72) contrast(1.06)'
        : 'brightness(1) saturate(1.04)';

  const currentSpotInteracted = activeHotspot
    ? Boolean(interactedIds[activeHotspot.id])
    : false;

  const prologueLine = chapter.prologueLines[prologueIdx];
  const prologueChoicePicked = prologueLine
    ? chosenChoices[prologueLine.id]
    : undefined;
  const hotspotChoicePicked = currentLine
    ? chosenChoices[currentLine.id]
    : undefined;

  return (
    <div className="relative flex h-full w-full flex-col overflow-hidden bg-[#ECE4D6]">
      <div className="relative flex-1 overflow-hidden">
        <img
          src={ASSET_URLS.realityAlley}
          alt="1998年江南临水巷斜45度手绘微缩场景"
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover object-center transition-all duration-500"
          style={{ filter: moodFilter }}
        />

        {/* Chapter-specific atmospheric wash */}
        <div
          className="pointer-events-none absolute inset-0 transition-opacity duration-500"
          style={{
            background: `radial-gradient(circle at 75% 24%, ${chapter.theme.accentHex}28 0%, transparent 55%)`,
          }}
        />

        {/* Ambient Weather Particle Canvas */}
        <canvas
          ref={weatherCanvasRef}
          className="pointer-events-none absolute inset-0 h-full w-full"
        />

        {/* Soft bottom-top warm paper vignette */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'linear-gradient(to bottom, rgba(244,238,227,0.34) 0%, transparent 24%, transparent 70%, rgba(36,27,20,0.48) 100%)',
          }}
        />

        {/* Top-left Editorial Chapter Dossier Card */}
        <div
          className="absolute left-4 top-4 z-10 max-w-md rounded-md border bg-[#F7F1E6]/94 px-4 py-3 text-[#2C221C] shadow-md sm:left-6"
          style={{ borderColor: `${chapter.theme.accentHex}44` }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#7E6756]">
            <div className="font-meter tracking-wide">
              <span>{chapter.theme.filmStock}</span>
            </div>
            <button
              type="button"
              onClick={() => {
                setPrologueIdx(0);
                setPrologueOpen(true);
              }}
              className="cursor-pointer font-medium hover:underline whitespace-nowrap"
              style={{ color: chapter.theme.accentHex }}
            >
              重温开篇
            </button>
          </div>

          <h2
            className="mt-1 font-editorial text-base font-bold text-[#2C221C]"
            style={{ textWrap: 'balance' }}
          >
            {chapter.title}
          </h2>

          <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-[#6E5644]">
            <span>{chapter.actTitle}</span>
            <span aria-hidden="true">·</span>
            <span>{chapter.solarTerm}</span>
            <span aria-hidden="true">·</span>
            <span>委托人：{chapter.clientName}</span>
          </div>

          <div className="my-2 h-px w-full bg-[#3B2E26]/12" />

          <p className="font-editorial text-xs leading-relaxed text-[#3E3026]">
            {chapter.summary}
          </p>
          <p className="mt-1.5 text-[11px] italic text-[#7D6655]">
            {chapter.theme.atmosphereHint}
          </p>
        </div>

        {/* Breathing Light-Spot Hotspots */}
        {chapter.hotspots.map((spot) => {
          const explored = exploredHotspots.includes(spot.id);
          return (
            <button
              key={spot.id}
              type="button"
              onClick={() => handleOpenHotspot(spot)}
              style={{ left: `${spot.xPercent}%`, top: `${spot.yPercent}%` }}
              aria-label={`调查 ${spot.label}`}
              className="group absolute -translate-x-1/2 -translate-y-1/2 cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-400"
            >
              <span className="relative flex h-12 w-12 items-center justify-center">
                <span
                  className="hotspot-ring absolute inset-1 rounded-full border-2"
                  style={{
                    borderColor: explored
                      ? '#5B7A6D'
                      : chapter.theme.accentHex,
                    backgroundColor: explored
                      ? 'rgba(91,122,109,0.2)'
                      : `${chapter.theme.accentHex}33`,
                  }}
                />
                <span
                  className="relative h-3.5 w-3.5 rounded-full shadow"
                  style={{
                    backgroundColor: explored ? '#5B7A6D' : '#FCE3A6',
                  }}
                />
              </span>
              <span className="mt-0.5 block rounded bg-[#231B16]/90 px-2 py-0.5 text-xs font-medium text-[#F7EFE2] shadow whitespace-nowrap">
                {spot.label}
                {explored ? ' · 已取证' : ''}
              </span>
            </button>
          );
        })}

        {/* Bottom-right Clue Counter & Next Step Prompt */}
        <div className="absolute bottom-4 right-4 z-10 flex items-center gap-3 sm:right-6">
          <div className="rounded-md border border-[#3B2E26]/20 bg-[#F7F1E6]/95 px-3.5 py-2 text-xs text-[#3E3026] shadow">
            <span>
              现场线索{' '}
              <strong className="font-meter">
                {exploredHotspots.length}/{chapter.hotspots.length}
              </strong>
            </span>
          </div>
          {allExplored && (
            <button
              type="button"
              onClick={onGoToDarkroom}
              className="cursor-pointer rounded-md px-4 py-2 text-xs font-semibold text-[#FDF8F2] shadow-lg transition-colors whitespace-nowrap sm:text-sm"
              style={{ backgroundColor: chapter.theme.accentHex }}
            >
              带底片进暗房 →
            </button>
          )}
        </div>

        {/* Chapter Opening Prologue: Bottom-Anchored Visual Novel Standing-Portrait Dialogue Stage */}
        {prologueOpen && prologueLine && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`${chapter.title} 开篇序幕`}
            className="absolute inset-0 z-40 flex flex-col justify-end bg-[#140F0D]/45 px-3 pb-4 pt-12 sm:px-8 sm:pb-6"
          >
            <VisualNovelDialogueStage
              speaker={prologueLine.speaker}
              portrait={prologueLine.portrait}
              metaLeft={`${chapter.actTitle} · ${chapter.title}`}
              counterText={`${prologueIdx + 1}/${chapter.prologueLines.length}`}
              text={prologueLine.text}
              pauseWaiting={pauseWaiting}
              pausePlaceholder="（……）"
              choices={prologueLine.choices}
              pickedChoice={prologueChoicePicked}
              onPickChoice={(ch) => handleSelectChoice(prologueLine.id, ch)}
              primaryAccentHex={chapter.theme.accentHex}
              primaryButtonLabel={
                prologueIdx + 1 < chapter.prologueLines.length
                  ? '继续聆听'
                  : '接下这份委托'
              }
              onPrimaryAction={handleAdvancePrologue}
              leftControls={
                <button
                  type="button"
                  onClick={() => setPrologueOpen(false)}
                  className="min-h-[38px] cursor-pointer rounded bg-[#E7DDD0] px-3 py-1.5 text-xs font-medium text-[#5C493A] hover:bg-[#DCCEBC] whitespace-nowrap"
                >
                  跳过序幕
                </button>
              }
            />
          </div>
        )}

        {/* Hotspot Investigation: Bottom-Anchored Visual Novel Standing-Portrait Stage + Tactile Props */}
        {activeHotspot && currentLine && (
          <div className="absolute inset-x-3 bottom-3 z-30 sm:inset-x-8 sm:bottom-5">
            <VisualNovelDialogueStage
              speaker={currentLine.speaker}
              portrait={currentLine.portrait}
              metaLeft={activeHotspot.itemName}
              counterText={`${lineIndex + 1}/${currentLines.length}`}
              text={currentLine.text}
              pauseWaiting={pauseWaiting}
              pausePlaceholder="（微弱的呼吸声……）"
              choices={currentLine.choices}
              pickedChoice={hotspotChoicePicked}
              onPickChoice={(ch) => handleSelectChoice(currentLine.id, ch)}
              primaryAccentHex={chapter.theme.accentHex}
              primaryButtonLabel={
                lineIndex + 1 < currentLines.length ? '下一句' : '收好线索'
              }
              onPrimaryAction={handleAdvanceDialogue}
              leftControls={
                <>
                  <button
                    type="button"
                    onClick={() => setAutoPlay((v) => !v)}
                    className={`min-h-[36px] cursor-pointer rounded px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                      autoPlay
                        ? 'bg-[#2C221C] text-[#F5EFE5]'
                        : 'bg-[#E7DDD0] text-[#4C3D32] hover:bg-[#DCCEBC]'
                    }`}
                  >
                    {autoPlay ? '自动播放中' : '自动'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowLog((v) => !v)}
                    className="min-h-[36px] cursor-pointer rounded bg-[#E7DDD0] px-2.5 py-1 text-xs font-medium text-[#4C3D32] hover:bg-[#DCCEBC] whitespace-nowrap"
                  >
                    {showLog ? '收起回看' : '回看'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveHotspot(null)}
                    className="min-h-[36px] cursor-pointer rounded bg-[#E7DDD0] px-2.5 py-1 text-xs font-medium text-[#4C3D32] hover:bg-[#DCCEBC] whitespace-nowrap"
                  >
                    跳过
                  </button>
                </>
              }
              historyPanel={
                showLog ? (
                  <div className="mt-3 max-h-28 overflow-y-auto border-t border-[#3B2E26]/15 pt-2 text-xs text-[#544337]">
                    {dialogueHistory.map((h) => (
                      <p key={h.id} className="py-0.5">
                        <strong>{h.speaker}：</strong>
                        {h.text}
                      </p>
                    ))}
                  </div>
                ) : undefined
              }
            >
              {activeHotspot.interaction &&
                lineIndex === currentLines.length - 1 &&
                !pauseWaiting && (
                  <TactileHotspotProp
                    key={activeHotspot.id}
                    hotspotId={activeHotspot.id}
                    interaction={activeHotspot.interaction}
                    completed={currentSpotInteracted}
                    onComplete={() =>
                      setInteractedIds((p) => ({
                        ...p,
                        [activeHotspot.id]: true,
                      }))
                    }
                  />
                )}

              {lineIndex === currentLines.length - 1 && !pauseWaiting && (
                <div className="mt-2.5 rounded border border-[#5B7A6D]/30 bg-[#5B7A6D]/10 px-3 py-1.5 text-xs text-[#2D4A3E]">
                  记录线索：{activeHotspot.clueTitle} — {activeHotspot.clueSummary}
                </div>
              )}
            </VisualNovelDialogueStage>
          </div>
        )}
      </div>
    </div>
  );
};
