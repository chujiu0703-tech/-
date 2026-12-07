import React, { useEffect, useState } from 'react';
import { soundEngine } from '../game/audio';
import {
  calculateCharacterExpForLevel,
  canApplyFixing,
  getClarityFilterValues,
  getClarityStage,
  getFixingCost,
} from '../game/rules';
import type { CharacterData, CharacterState } from '../game/types';

interface CharacterArchiveViewProps {
  characters: CharacterData[];
  charStates: Record<string, CharacterState>;
  silverSalt: number;
  photoPaper: number;
  onUpgradeCharacter: (charId: string) => void;
}

export const CharacterArchiveView: React.FC<CharacterArchiveViewProps> = ({
  characters,
  charStates,
  silverSalt,
  photoPaper,
  onUpgradeCharacter,
}) => {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [activeTab, setActiveTab] = useState<'shards' | 'monologue' | 'work'>('monologue');
  const [shutterFlash, setShutterFlash] = useState(false);

  // 2.8s Kraft Envelope Photo-Developing Level-Up Ritual state
  const [ritualActive, setRitualActive] = useState(false);
  const [ritualProgress, setRitualProgress] = useState(0); // 0..1
  const [ritualAgitated, setRitualAgitated] = useState(false);

  const char = characters[selectedIndex] ?? characters[0];
  const state = charStates[char.id] ?? { id: char.id, level: 1, exp: 0, shards: 0 };
  const clarityStage = getClarityStage(state.level);
  const { blurPx, sepia, contrast, meterDegrees } = getClarityFilterValues(state.level);
  const nextExp = calculateCharacterExpForLevel(state.level);
  const cost = getFixingCost(state.level);
  const canFix = canApplyFixing(state, silverSalt, photoPaper);

  const handleSwitchCharacter = (nextIdx: number) => {
    if (nextIdx === selectedIndex) return;
    soundEngine.playShutter();
    setShutterFlash(true);
    setSelectedIndex(nextIdx);
    window.setTimeout(() => setShutterFlash(false), 180);
  };

  // Run 2.8s Kraft Envelope Developing Ritual
  useEffect(() => {
    if (!ritualActive) return;
    const start = performance.now();
    const duration = 2800;
    let raf = 0;

    const step = (now: number) => {
      const p = Math.min(1, (now - start) / duration);
      setRitualProgress(p);
      if (p < 1) {
        raf = requestAnimationFrame(step);
      } else {
        soundEngine.playShutter();
        onUpgradeCharacter(char.id);
        setRitualActive(false);
        setRitualAgitated(false);
      }
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [ritualActive, char.id, onUpgradeCharacter]);

  const handleStartFixingRitual = () => {
    if (!canFix || ritualActive) return;
    soundEngine.playTraySlosh(1.05);
    setRitualProgress(0);
    setRitualAgitated(false);
    setRitualActive(true);
  };

  const handleSkipRitual = () => {
    if (!ritualActive) return;
    soundEngine.playShutter();
    setRitualActive(false);
    setRitualAgitated(false);
    onUpgradeCharacter(char.id);
  };

  return (
    <div className="relative flex h-full w-full flex-col overflow-y-auto bg-[#F3ECE0] text-[#2C221C]">
      {/* Camera shutter white flash on character slide */}
      {shutterFlash && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-40 bg-white/75 transition-opacity duration-150"
        />
      )}

      <div className="mx-auto grid w-full max-w-6xl flex-1 grid-cols-1 gap-6 p-4 sm:p-6 lg:grid-cols-12">
        {/* Left: Live Clarity Portrait & Representative Backdrop */}
        <section className="lg:col-span-5 flex flex-col justify-between rounded-lg border border-[#3B2E26]/15 bg-[#FAF5EC] p-5 shadow-sm">
          <div>
            <div className="flex items-center justify-between text-xs text-[#7D6655]">
              <span>人物定影 · 清晰度实演</span>
              <span className="font-meter">
                {selectedIndex + 1}/{characters.length}
              </span>
            </div>

            <div className="relative mt-3 overflow-hidden rounded-md border border-[#3B2E26]/20 bg-[#EAE0CE] p-3">
              <img
                src={char.portraitUrl}
                alt={char.name}
                referrerPolicy="no-referrer"
                className="mx-auto h-72 w-full rounded object-cover object-top transition-all duration-300 sm:h-80"
                style={{
                  filter: `blur(${blurPx}px) sepia(${sepia}) contrast(${contrast})`,
                }}
              />
              <div className="mt-2.5 flex items-center justify-between text-xs text-[#5B493B]">
                <span>当前阶段：{clarityStage}</span>
                <span className="font-meter">清晰度 Lv.{state.level}/60</span>
              </div>
            </div>
          </div>

          {/* Character Switcher */}
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2 sm:justify-between">
            <button
              type="button"
              onClick={() =>
                handleSwitchCharacter(
                  (selectedIndex - 1 + characters.length) % characters.length
                )
              }
              className="cursor-pointer rounded border border-[#3B2E26]/20 bg-[#EFE6D8] px-3.5 py-2 text-xs font-medium hover:bg-[#E2D5C2] whitespace-nowrap"
            >
              ← 上一位
            </button>
            <div className="flex flex-wrap justify-center gap-1.5">
              {characters.map((c, idx) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => handleSwitchCharacter(idx)}
                  className={`cursor-pointer rounded px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                    idx === selectedIndex
                      ? 'bg-[#2C221C] text-[#F7F1E6]'
                      : 'bg-[#EFE6D8] text-[#5C4B3E] hover:bg-[#E2D5C2]'
                  }`}
                >
                  {c.name.split('（')[0]}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() =>
                handleSwitchCharacter((selectedIndex + 1) % characters.length)
              }
              className="cursor-pointer rounded border border-[#3B2E26]/20 bg-[#EFE6D8] px-3.5 py-2 text-xs font-medium hover:bg-[#E2D5C2] whitespace-nowrap"
            >
              下一位 →
            </button>
          </div>
        </section>

        {/* Right: Exposure Meter Gauge + 3 Cards (Shards / Monologue / Work) */}
        <section className="lg:col-span-7 flex flex-col justify-between rounded-lg border border-[#3B2E26]/15 bg-[#FAF5EC] p-5 shadow-sm">
          <div>
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="text-xs text-[#7D6655]">
                  {char.role} · {char.eraYear}
                </p>
                <h2 className="mt-0.5 font-editorial text-2xl font-bold">
                  {char.name}
                </h2>
              </div>

              {/* Exposure Meter Gauge (曝光表指针) */}
              <div className="flex items-center gap-3 rounded-md border border-[#3B2E26]/20 bg-[#EFE6D8] px-3.5 py-2">
                <svg viewBox="0 0 90 50" className="h-11 w-20" aria-label="曝光表清晰度指针">
                  <path
                    d="M 10 44 A 35 35 0 0 1 80 44"
                    fill="none"
                    stroke="#8A7361"
                    strokeWidth="2.5"
                  />
                  {[-60, -30, 0, 30, 60].map((deg) => {
                    const rad = ((deg - 90) * Math.PI) / 180;
                    const x1 = 45 + Math.cos(rad) * 29;
                    const y1 = 44 + Math.sin(rad) * 29;
                    const x2 = 45 + Math.cos(rad) * 35;
                    const y2 = 44 + Math.sin(rad) * 35;
                    return (
                      <line
                        key={deg}
                        x1={x1}
                        y1={y1}
                        x2={x2}
                        y2={y2}
                        stroke="#2C221C"
                        strokeWidth="1.4"
                      />
                    );
                  })}
                  <g transform={`translate(45, 44) rotate(${meterDegrees})`}>
                    <line
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="-30"
                      stroke="#C86D51"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                    />
                    <circle cx="0" cy="0" r="3" fill="#2C221C" />
                  </g>
                </svg>
                <div className="text-xs">
                  <div className="font-semibold text-[#2C221C]">曝光表 · {clarityStage}</div>
                  <div className="font-meter text-[11px] text-[#6E5949]">
                    EXP {state.exp}/{nextExp}
                  </div>
                </div>
              </div>
            </div>

            {/* 3-Card Segmented Tabs */}
            <div className="mt-4 flex gap-1.5 rounded-md bg-[#EFE6D8] p-1">
              {[
                { id: 'monologue' as const, label: '私密独白' },
                { id: 'shards' as const, label: `底片碎片 (${state.shards})` },
                { id: 'work' as const, label: '代表作相片' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex-1 cursor-pointer rounded px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                    activeTab === tab.id
                      ? 'bg-[#FAF5EC] text-[#2C221C] shadow-sm'
                      : 'text-[#6D5A4B] hover:text-[#2C221C]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="mt-4 min-h-[210px] rounded-md border border-[#3B2E26]/12 bg-[#F4ECE0] p-4">
              {activeTab === 'monologue' && (
                <div className="space-y-3">
                  {char.monologues.map((m) => {
                    const unlocked = state.level >= m.minLevel;
                    return (
                      <div
                        key={m.stage}
                        className={`rounded border p-3 text-xs ${
                          unlocked
                            ? 'border-[#5B7A6D]/30 bg-[#FAF5EC] text-[#2C221C]'
                            : 'border-[#3B2E26]/10 bg-[#EAE0CE]/60 text-[#8A7766]'
                        }`}
                      >
                        <div className="flex items-center justify-between font-semibold">
                          <span>阶段 · {m.stage}</span>
                          <span className="font-meter">Lv.{m.minLevel}</span>
                        </div>
                        <p className="mt-1 font-editorial leading-relaxed">
                          {unlocked
                            ? m.text
                            : `定影清晰度达到 Lv.${m.minLevel} 后显影这段心声……`}
                        </p>
                      </div>
                    );
                  })}
                </div>
              )}

              {activeTab === 'shards' && (
                <div className="space-y-3 text-xs text-[#4C3D32]">
                  <p>
                    当前持有 <strong>{char.name}</strong> 的专属底片碎片：
                    <strong className="font-meter ml-1 text-base text-[#8C3B2B]">
                      {state.shards} 枚
                    </strong>
                  </p>
                  <p className="leading-relaxed">
                    每次在暗房完成显影（无论 S/A/B 评级）或推进主线，都会产出角色底片碎片，用于替他们把模糊的轮廓定影清晰。
                  </p>
                  <div className="rounded border border-[#3B2E26]/15 bg-[#FAF5EC] p-3 font-meter">
                    下次定影消耗：碎片 {cost.shards} · 银盐 {cost.silverSalt} · 相纸 {cost.photoPaper}
                  </div>
                </div>
              )}

              {activeTab === 'work' && (
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                  <img
                    src={char.portraitUrl}
                    alt={char.representativeTitle}
                    referrerPolicy="no-referrer"
                    className="h-36 w-36 rounded border border-[#3B2E26]/20 object-cover"
                    style={{ filter: `blur(${blurPx}px) sepia(${sepia})` }}
                  />
                  <div className="text-xs leading-relaxed text-[#4C3D32]">
                    <div className="font-editorial text-base font-bold text-[#2C221C]">
                      {char.representativeTitle}
                    </div>
                    <p className="mt-1.5">{char.representativeDesc}</p>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Fixing Upgrade CTA */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#3B2E26]/15 pt-4">
            <div className="font-meter text-xs text-[#6E5949]">
              消耗：碎片 {cost.shards} · 银盐 {cost.silverSalt} · 相纸 {cost.photoPaper}
            </div>
            <button
              type="button"
              disabled={!canFix || ritualActive}
              onClick={handleStartFixingRitual}
              className="cursor-pointer rounded-md bg-[#C86D51] px-5 py-2.5 text-sm font-semibold text-[#FDF8F2] transition-colors hover:bg-[#B45B40] disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap"
            >
              {canFix ? '置入药盘 · 定影升级' : '材料不足（去暗房显影获取）'}
            </button>
          </div>
        </section>
      </div>

      {/* 2.8s Kraft Paper Envelope Developing Ritual Overlay */}
      {ritualActive && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="相纸定影仪式"
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#140D0E]/92 p-6 text-[#F7EFE2]"
        >
          <div className="relative flex w-full max-w-sm flex-col items-center">
            <div className="text-xs tracking-widest text-amber-200/80">
              正在显影被看清的那一刻……
            </div>

            {/* Photographic Paper Emerging from Kraft Envelope */}
            <div className="animate-paper-rise relative mt-5 w-56 overflow-hidden rounded border-4 border-[#F4EAD7] bg-[#1E1314] shadow-2xl">
              <img
                src={char.portraitUrl}
                alt={char.name}
                referrerPolicy="no-referrer"
                className="h-64 w-full object-cover transition-all duration-100"
                style={{
                  opacity: 0.15 + ritualProgress * 0.85,
                  filter: `blur(${Math.max(0, (1 - ritualProgress) * 8)}px)`,
                }}
              />
            </div>

            {/* Kraft Paper Envelope Lip at Bottom */}
            <div className="relative -mt-6 h-16 w-64 rounded-b-lg border border-amber-900/50 bg-[#A77D52] px-4 py-3 text-center shadow-lg">
              <div className="font-editorial text-xs font-semibold text-[#2A190C]">
                银盐照相馆 · 1998 留存相纸袋
              </div>
              <div className="font-meter mt-0.5 text-[11px] text-[#3B2414]">
                清晰度浮现 {Math.round(ritualProgress * 100)}%
              </div>
            </div>

            <div className="mt-6 flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playTraySlosh(1.15);
                  setRitualAgitated(true);
                }}
                className="cursor-pointer rounded border border-amber-300/40 bg-amber-950/60 px-4 py-2 text-xs font-medium text-amber-200 hover:bg-amber-900/70 whitespace-nowrap"
              >
                {ritualAgitated ? '药液摇匀了 ✓' : '长按轻晃药盘（彩蛋）'}
              </button>
              <button
                type="button"
                onClick={handleSkipRitual}
                className="cursor-pointer rounded bg-white/15 px-4 py-2 text-xs text-zinc-200 hover:bg-white/25 whitespace-nowrap"
              >
                跳过快门
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
