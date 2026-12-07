import React, { useState } from 'react';
import { ASSET_URLS } from '../game/chapters';
import { soundEngine } from '../game/audio';
import {
  isChapterSpecialtySolved,
  isFullOpticalRestorationComplete,
  isLayerAligned,
} from '../game/rules';
import type {
  ChapterData,
  ChapterSpecialtyKind,
  RestorationLayer,
} from '../game/types';
import { PhotoPlateArtwork } from './PhotoPlateArtwork';

interface NegativeWorldViewProps {
  chapter: ChapterData;
  readNodeIds: string[];
  restored: boolean;
  onReadNode: (nodeId: string) => void;
  onCompleteRestoration: () => void;
  onOpenDiary: () => void;
  onGoToDeduction: () => void;
}

const APERTURE_STOPS = [2.8, 4.0, 5.6, 8.0, 11.0];

function getInitialSpecialtyValue(kind: ChapterSpecialtyKind, restored: boolean): number {
  if (restored) {
    switch (kind) {
      case 'viewfinder':
        return 70;
      case 'heat_ink':
        return 95;
      case 'cyan_uv':
        return 120;
      case 'fog_nd':
        return 18;
      case 'overlay_diff':
      case 'dual_light':
        return 50;
    }
  }
  switch (kind) {
    case 'viewfinder':
      return 35;
    case 'heat_ink':
      return 20;
    case 'cyan_uv':
      return 80;
    case 'fog_nd':
      return 10;
    case 'overlay_diff':
    case 'dual_light':
      return 20;
  }
}

export const NegativeWorldView: React.FC<NegativeWorldViewProps> = ({
  chapter,
  readNodeIds,
  restored,
  onReadNode,
  onCompleteRestoration,
  onOpenDiary,
  onGoToDeduction,
}) => {
  const [selectedWhisper, setSelectedWhisper] = useState<{
    title: string;
    whisper: string;
    shardText: string;
  } | null>(null);

  const [layers, setLayers] = useState<RestorationLayer[]>(() =>
    chapter.restorationLayers.map((l) =>
      restored
        ? { ...l, currentAngle: l.targetAngle, offsetX: 0, offsetY: 0 }
        : { ...l }
    )
  );
  const [apertureF, setApertureF] = useState<number>(restored ? 5.6 : 2.8);
  const [retouchedSpots, setRetouchedSpots] = useState<string[]>(() =>
    restored ? chapter.dodgeBurnSpots.map((s) => s.id) : []
  );
  const [specialtyValue, setSpecialtyValue] = useState<number>(() =>
    getInitialSpecialtyValue(chapter.specialty.kind, restored)
  );

  const [loupeEnabled, setLoupeEnabled] = useState(true);
  const [loupePos, setLoupePos] = useState<{ xPct: number; yPct: number } | null>(
    null
  );

  // Sync when chapter switches
  React.useEffect(() => {
    setSelectedWhisper(null);
    setLoupePos(null);
    setApertureF(restored ? 5.6 : 2.8);
    setRetouchedSpots(restored ? chapter.dodgeBurnSpots.map((s) => s.id) : []);
    setSpecialtyValue(getInitialSpecialtyValue(chapter.specialty.kind, restored));
    setLayers(
      chapter.restorationLayers.map((l) =>
        restored
          ? { ...l, currentAngle: l.targetAngle, offsetX: 0, offsetY: 0 }
          : { ...l }
      )
    );
  }, [chapter, restored]);

  const checkAndComplete = (
    nextLayers: RestorationLayer[],
    nextAperture: number,
    nextRetouched: string[],
    nextSpecialtyVal: number
  ) => {
    const reqIds = chapter.dodgeBurnSpots.map((s) => s.id);
    const specOk = isChapterSpecialtySolved(
      chapter.specialty.kind,
      nextSpecialtyVal
    );
    if (
      !restored &&
      isFullOpticalRestorationComplete(
        nextLayers,
        nextAperture,
        nextRetouched,
        reqIds,
        specOk
      )
    ) {
      soundEngine.playShutter();
      onCompleteRestoration();
    }
  };

  const handleSelectNode = (nodeId: string) => {
    const node = chapter.negativeNodes.find((n) => n.id === nodeId);
    if (!node) return;
    soundEngine.playChime('silver');
    setSelectedWhisper({
      title: node.title,
      whisper: node.whisper,
      shardText: node.shardText,
    });
    if (!readNodeIds.includes(nodeId)) {
      onReadNode(nodeId);
    }
  };

  const updateLayer = (
    id: string,
    updater: (layer: RestorationLayer) => RestorationLayer
  ) => {
    soundEngine.playTapeClick();
    const next = layers.map((l) => (l.id === id ? updater(l) : l));
    setLayers(next);
    checkAndComplete(next, apertureF, retouchedSpots, specialtyValue);
  };

  const handleApertureChange = (f: number) => {
    soundEngine.playTapeClick();
    setApertureF(f);
    checkAndComplete(layers, f, retouchedSpots, specialtyValue);
  };

  const handleRetouchSpot = (spotId: string) => {
    if (retouchedSpots.includes(spotId)) return;
    soundEngine.playChime('warm');
    const next = [...retouchedSpots, spotId];
    setRetouchedSpots(next);
    checkAndComplete(layers, apertureF, next, specialtyValue);
  };

  const handleSpecialtyChange = (val: number) => {
    const prevSolved = isChapterSpecialtySolved(
      chapter.specialty.kind,
      specialtyValue
    );
    const nextSolved = isChapterSpecialtySolved(chapter.specialty.kind, val);
    setSpecialtyValue(val);
    if (!prevSolved && nextSolved) {
      soundEngine.playChime('warm');
    }
    checkAndComplete(layers, apertureF, retouchedSpots, val);
  };

  const alignedCount = layers.filter(isLayerAligned).length;
  const focusAligned = apertureF >= 5.6 && apertureF <= 8.0;
  const specialtySolved =
    restored || isChapterSpecialtySolved(chapter.specialty.kind, specialtyValue);
  const retouchProgress =
    chapter.dodgeBurnSpots.length > 0
      ? retouchedSpots.length / chapter.dodgeBurnSpots.length
      : 1;
  const clarity = restored
    ? 1
    : 0.22 +
      (alignedCount / layers.length) * 0.4 +
      (focusAligned ? 0.14 : 0) +
      (specialtySolved ? 0.12 : 0) +
      retouchProgress * 0.12;

  return (
    <div className="relative flex h-full w-full flex-col overflow-y-auto bg-[#090B0E] text-zinc-100">
      <img
        src={ASSET_URLS.negativeWorld}
        alt="高对比银盐黑白底片世界"
        referrerPolicy="no-referrer"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-32"
      />
      <div
        className="negative-vignette pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at center, transparent 35%, rgba(0,0,0,0.9) 100%)',
        }}
      />

      <div className="relative z-10 mx-auto grid w-full max-w-6xl flex-1 grid-cols-1 gap-5 p-4 sm:p-6 lg:grid-cols-12">
        {/* Left: Negative World 3 Memory Nodes */}
        <section className="lg:col-span-5 flex flex-col justify-between rounded-lg border border-zinc-700/60 bg-[#0D1014]/88 p-4">
          <div>
            <div className="flex items-center justify-between text-xs text-zinc-400">
              <span>{chapter.theme.negativeTitle}</span>
              <span className="font-meter">
                干版碎片 {readNodeIds.length}/{chapter.negativeNodes.length}
              </span>
            </div>
            <h2 className="mt-1 font-editorial text-lg font-bold text-zinc-100">
              拾取遗失的银盐干版
            </h2>

            <div className="relative mt-3 h-64 overflow-hidden rounded border border-zinc-700 bg-black">
              <img
                src={ASSET_URLS.negativeWorld}
                alt="记忆内部玻璃干版空间"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover opacity-85"
              />
              {chapter.negativeNodes.map((node) => {
                const read = readNodeIds.includes(node.id);
                return (
                  <button
                    key={node.id}
                    type="button"
                    onClick={() => handleSelectNode(node.id)}
                    style={{ left: `${node.xPercent}%`, top: `${node.yPercent}%` }}
                    className="absolute flex -translate-x-1/2 -translate-y-1/2 cursor-pointer flex-col items-center"
                    aria-label={`触碰 ${node.title}`}
                  >
                    <span
                      className={`flex h-11 w-11 items-center justify-center rounded-full border-2 text-xs font-bold transition-transform hover:scale-105 ${
                        read
                          ? 'border-zinc-300 bg-zinc-100 text-zinc-950'
                          : 'border-rose-400 bg-black/85 text-rose-200'
                      }`}
                    >
                      {read ? '✓' : '片'}
                    </span>
                    <span className="mt-1 block rounded bg-black/85 px-2 py-0.5 text-[11px] text-zinc-200 whitespace-nowrap">
                      {node.title}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-3 min-h-[92px] rounded border border-zinc-800 bg-black/60 p-3 text-xs leading-relaxed">
            {selectedWhisper ? (
              <>
                <div className="font-semibold text-zinc-100">{selectedWhisper.title}</div>
                <p className="mt-1 font-editorial text-zinc-300">{selectedWhisper.whisper}</p>
                <div className="mt-1 text-emerald-300">{selectedWhisper.shardText}</div>
              </>
            ) : (
              <p className="text-zinc-400">
                点击画框中的 3 枚玻璃干版，听见当时镜头背后没有说出口的声音。
              </p>
            )}
          </div>
        </section>

        {/* Right: Multi-Axis Optical Alignment + Aperture Ring + Dodge & Burn + Loupe */}
        <section className="lg:col-span-7 flex flex-col justify-between rounded-lg border border-zinc-700/60 bg-[#0D1014]/92 p-4">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-400">
              <span>放大机精修 · 叠层 + 光圈 + 遮光减曝</span>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playTapeClick();
                    setLoupeEnabled((v) => !v);
                  }}
                  className="cursor-pointer text-amber-300 underline-offset-2 hover:underline"
                >
                  {loupeEnabled ? '光学放大镜：开' : '光学放大镜：关'}
                </button>
                <span className="font-meter">
                  叠层 {alignedCount}/{layers.length} · 遮光 {retouchedSpots.length}/
                  {chapter.dodgeBurnSpots.length}
                </span>
              </div>
            </div>
            <h2 className="mt-1 font-editorial text-lg font-bold text-zinc-100">
              手工修片复原 · 《{chapter.photoTitle}》
            </h2>

            {/* Live AI Photograph Plate + Dodge & Burn Targets + Optical Loupe */}
            <div className="relative mt-3 overflow-hidden rounded border border-zinc-700 bg-zinc-950 p-3">
              <div
                className="relative mx-auto w-[300px] touch-none"
                onPointerMove={(e) => {
                  if (!loupeEnabled) return;
                  const rect = e.currentTarget.getBoundingClientRect();
                  const xPct = Math.max(
                    8,
                    Math.min(92, ((e.clientX - rect.left) / rect.width) * 100)
                  );
                  const yPct = Math.max(
                    10,
                    Math.min(90, ((e.clientY - rect.top) / rect.height) * 100)
                  );
                  setLoupePos({ xPct, yPct });
                }}
                onPointerLeave={() => setLoupePos(null)}
              >
                <PhotoPlateArtwork
                  motif={chapter.photoMotif}
                  photoUrl={chapter.photoUrl}
                  developMethod={chapter.developMethod}
                  clarity={clarity}
                  dodgeBurnSpots={chapter.dodgeBurnSpots}
                  retouchedSpots={retouchedSpots}
                  onRetouchSpot={handleRetouchSpot}
                />

                {loupeEnabled && loupePos && (
                  <div
                    style={{
                      left: `${loupePos.xPct}%`,
                      top: `${loupePos.yPct}%`,
                    }}
                    className="pointer-events-none absolute z-20 h-24 w-24 -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-full border-2 border-[#D4A75E] bg-[#161210] shadow-[0_0_24px_rgba(0,0,0,0.75)]"
                  >
                    <div
                      className="absolute left-0 top-0 w-[300px] origin-top-left"
                      style={{
                        transform: `translate(${
                          48 - (loupePos.xPct / 100) * 300 * 1.65
                        }px, ${
                          48 - (loupePos.yPct / 100) * 238 * 1.65
                        }px) scale(1.65)`,
                      }}
                    >
                      <PhotoPlateArtwork
                        motif={chapter.photoMotif}
                        photoUrl={chapter.photoUrl}
                        developMethod={chapter.developMethod}
                        clarity={1}
                      />
                    </div>
                    <div className="pointer-events-none absolute inset-0 rounded-full ring-1 ring-inset ring-amber-200/40" />
                  </div>
                )}
              </div>

              {loupeEnabled && loupePos && (
                <div className="mx-auto mt-2 max-w-[320px] rounded bg-black/75 px-2 py-1 text-center font-meter text-[10px] text-amber-200">
                  {chapter.loupeInscription}
                </div>
              )}

              {!restored && (
                <div className="mt-1.5 text-center font-meter text-[11px] text-zinc-400">
                  ① 点按照片 2 处斑点 · ② 完成特色工序 · ③ 光圈 f/5.6–f/8 · ④ 三层叠片归位
                </div>
              )}
            </div>

            {/* Chapter-Specific Specialty Optical Stage */}
            <div
              className={`mt-3 rounded border px-3 py-2.5 text-xs transition-colors ${
                specialtySolved
                  ? 'border-emerald-500/45 bg-emerald-950/30 text-emerald-200'
                  : 'border-zinc-700/90 bg-zinc-900/80 text-zinc-200'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold text-zinc-100">
                  {chapter.specialty.title}
                </span>
                <span className="font-meter text-[11px]">
                  {chapter.specialty.kind === 'fog_nd'
                    ? `${(specialtyValue / 10).toFixed(1)} EV`
                    : chapter.specialty.kind === 'cyan_uv'
                      ? `${specialtyValue}°`
                      : `${specialtyValue}%`}
                  {specialtySolved ? ' · 已校妥 ✓' : ''}
                </span>
              </div>
              <p className="mt-1 text-[11px] leading-relaxed text-zinc-400">
                {specialtySolved
                  ? chapter.specialty.completionLabel
                  : chapter.specialty.instruction}
              </p>
              <div className="mt-2 flex items-center gap-3">
                <input
                  type="range"
                  aria-label={chapter.specialty.title}
                  min={
                    chapter.specialty.kind === 'fog_nd'
                      ? 8
                      : chapter.specialty.kind === 'cyan_uv'
                        ? 60
                        : chapter.specialty.kind === 'heat_ink'
                          ? 0
                          : 10
                  }
                  max={
                    chapter.specialty.kind === 'fog_nd'
                      ? 28
                      : chapter.specialty.kind === 'cyan_uv'
                        ? 160
                        : chapter.specialty.kind === 'heat_ink'
                          ? 100
                          : 90
                  }
                  step={chapter.specialty.kind === 'fog_nd' ? 1 : 2}
                  value={specialtyValue}
                  disabled={restored}
                  onChange={(e) => handleSpecialtyChange(Number(e.target.value))}
                  className="flex-1 cursor-pointer accent-[#D4A75E] disabled:opacity-60"
                />
                <span className="font-meter text-[10px] text-amber-200/80 whitespace-nowrap">
                  {chapter.specialty.kind === 'viewfinder' && '留白区 62–78%'}
                  {chapter.specialty.kind === 'heat_ink' && '显字阈值 ≥85%'}
                  {chapter.specialty.kind === 'cyan_uv' && '弧度 115–125°'}
                  {chapter.specialty.kind === 'fog_nd' && 'ND 1.6–2.2 EV'}
                  {chapter.specialty.kind === 'overlay_diff' && '比对中轴 45–55%'}
                  {chapter.specialty.kind === 'dual_light' && '光平衡 45–55%'}
                </span>
              </div>
            </div>

            {/* Aperture Focus Ring */}
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded border border-zinc-700/80 bg-zinc-900/75 px-3 py-2 text-xs">
              <div>
                <span className="font-medium text-zinc-200">放大镜头光圈</span>
                <span
                  className={`ml-2 font-meter ${
                    focusAligned ? 'text-emerald-300' : 'text-amber-300'
                  }`}
                >
                  f/{apertureF.toFixed(1)} {focusAligned ? '（景深合焦 ✓）' : '（需调至 f/5.6–f/8）'}
                </span>
              </div>
              <div className="flex items-center gap-1">
                {APERTURE_STOPS.map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => handleApertureChange(f)}
                    className={`cursor-pointer rounded border px-2 py-1 font-meter text-[11px] transition-colors ${
                      apertureF === f
                        ? 'border-amber-300 bg-amber-300/20 text-amber-200'
                        : 'border-zinc-700 bg-zinc-800 text-zinc-300 hover:bg-zinc-700'
                    }`}
                  >
                    f/{f}
                  </button>
                ))}
              </div>
            </div>

            {/* Tactile 4-way Directional Micro-Nudge + Rotate Controls */}
            <div className="mt-2.5 space-y-2">
              {layers.map((layer) => {
                const ok = isLayerAligned(layer);
                const angleAligned =
                  ((layer.currentAngle % 360) + 360) % 360 ===
                  ((layer.targetAngle % 360) + 360) % 360;
                const offsetAligned = layer.offsetX === 0 && layer.offsetY === 0;
                return (
                  <div
                    key={layer.id}
                    className={`flex flex-wrap items-center justify-between gap-2 rounded border px-3 py-2 text-xs ${
                      ok
                        ? 'border-emerald-500/40 bg-emerald-950/30 text-emerald-200'
                        : 'border-zinc-700 bg-zinc-900/70 text-zinc-200'
                    }`}
                  >
                    <div>
                      <span className="font-medium">{layer.label}</span>
                      <span className="font-meter ml-2 text-zinc-400">
                        {layer.currentAngle % 360}° · 偏({layer.offsetX},{layer.offsetY})
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-1">
                      <button
                        type="button"
                        disabled={angleAligned}
                        onClick={() =>
                          updateLayer(layer.id, (l) => ({
                            ...l,
                            currentAngle: (l.currentAngle + 90) % 360,
                          }))
                        }
                        className="min-h-[34px] cursor-pointer rounded border border-zinc-600 bg-zinc-800 px-2.5 py-1 hover:bg-zinc-700 disabled:cursor-default disabled:opacity-45 whitespace-nowrap"
                      >
                        {angleAligned ? '角度正 ✓' : '旋 90°'}
                      </button>

                      {/* 4-Way Directional Optical Micro-Nudgers */}
                      {[
                        { label: '←', dx: -1, dy: 0, title: '左移' },
                        { label: '→', dx: 1, dy: 0, title: '右移' },
                        { label: '↑', dx: 0, dy: 1, title: '上移' },
                        { label: '↓', dx: 0, dy: -1, title: '下移' },
                      ].map((dir) => (
                        <button
                          key={dir.label}
                          type="button"
                          title={dir.title}
                          aria-label={`${layer.label} ${dir.title}`}
                          disabled={offsetAligned}
                          onClick={() =>
                            updateLayer(layer.id, (l) => ({
                              ...l,
                              offsetX: Math.max(-2, Math.min(2, l.offsetX + dir.dx)),
                              offsetY: Math.max(-2, Math.min(2, l.offsetY + dir.dy)),
                            }))
                          }
                          className="min-h-[34px] min-w-[30px] cursor-pointer rounded border border-zinc-600 bg-zinc-800 px-1.5 py-1 font-meter hover:bg-zinc-700 disabled:cursor-default disabled:opacity-35"
                        >
                          {dir.label}
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {restored && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded border border-emerald-500/40 bg-emerald-950/35 p-3">
              <span className="text-xs text-emerald-200">
                底片修片复原完成！可以在暗房日记写下此刻心情，或前往心证推理。
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={onOpenDiary}
                  className="cursor-pointer rounded bg-[#E7B87D] px-3 py-2 text-xs font-semibold text-stone-950 hover:bg-[#D9A769] whitespace-nowrap"
                >
                  记入暗房日记
                </button>
                <button
                  type="button"
                  onClick={onGoToDeduction}
                  className="cursor-pointer rounded bg-[#5B7A6D] px-3 py-2 text-xs font-semibold text-white hover:bg-[#4B685C] whitespace-nowrap"
                >
                  去心证归位 →
                </button>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
