import React, { useState } from 'react';
import { soundEngine } from '../game/audio';
import {
  CASSETTE_TAPES,
  CHAPTERS,
  FUTURE_ACTS_ROADMAP,
} from '../game/chapters';
import { computeDailyCommissionReward, getUpgradeCost } from '../game/rules';
import type {
  ChapterProgress,
  DiaryEntry,
  Inventory,
  StudioUpgrade,
} from '../game/types';
import { PhotoPlateArtwork } from './PhotoPlateArtwork';

interface StudioAndCodexViewProps {
  upgrades: StudioUpgrade[];
  inventory: Inventory;
  chapterProgress: Record<number, ChapterProgress>;
  diaryEntries: Record<number, DiaryEntry>;
  dailyCommissionsDone: number;
  onUpgradeStudio: (upgradeId: StudioUpgrade['id']) => void;
  onCompleteDailyCommission: () => void;
  onOpenDiaryForChapter: (chapterId: number) => void;
}

export const StudioAndCodexView: React.FC<StudioAndCodexViewProps> = ({
  upgrades,
  inventory,
  chapterProgress,
  diaryEntries,
  dailyCommissionsDone,
  onUpgradeStudio,
  onCompleteDailyCommission,
  onOpenDiaryForChapter,
}) => {
  const [playingTapeId, setPlayingTapeId] = useState<string | null>(null);

  const reputationLevel = upgrades.reduce((acc, u) => acc + u.level, 0);
  const commissionReward = computeDailyCommissionReward(reputationLevel);
  const placedCount = Object.values(chapterProgress).filter(
    (p) => p.albumPlaced
  ).length;

  const canRunCommission =
    dailyCommissionsDone < 3 &&
    inventory.developer >= commissionReward.developerCost;

  return (
    <div className="relative flex h-full w-full flex-col overflow-y-auto bg-[#F3ECE0] text-[#2C221C]">
      <div className="mx-auto grid w-full max-w-6xl flex-1 grid-cols-1 gap-6 p-4 sm:p-6 lg:grid-cols-12">
        {/* Left: Studio Management & Daily Commissions */}
        <section className="lg:col-span-5 space-y-5">
          <div className="rounded-lg border border-[#3B2E26]/15 bg-[#FAF5EC] p-5 shadow-sm">
            <div className="flex items-center justify-between text-xs text-[#7D6655]">
              <span>照相馆经营 · 每日街坊委托</span>
              <span className="font-meter">口碑指数 {reputationLevel}</span>
            </div>
            <h2 className="mt-1 font-editorial text-xl font-bold">
              临水巷日常洗印
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-[#5E4D3F]">
              替邻里洗几卷平平淡淡的生活照，积攒零钱与银盐，店面越妥帖，远方来的珍贵胶卷也越愿意敲门。
            </p>

            <div className="mt-4 flex items-center justify-between rounded border border-[#3B2E26]/15 bg-[#EFE6D8] p-3 text-xs">
              <div>
                <div>
                  今日已接单{' '}
                  <strong className="font-meter">{dailyCommissionsDone}/3</strong>
                </div>
                <div className="font-meter mt-0.5 text-[#6E5949]">
                  报酬：+{commissionReward.coins} 零钱 · +{commissionReward.silverSalt} 银盐（耗显影液 {commissionReward.developerCost}）
                </div>
              </div>
              <button
                type="button"
                disabled={!canRunCommission}
                onClick={() => {
                  soundEngine.playShutter();
                  onCompleteDailyCommission();
                }}
                className="cursor-pointer rounded bg-[#C86D51] px-3.5 py-2 text-xs font-semibold text-[#FDF8F2] hover:bg-[#B45B40] disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap"
              >
                {dailyCommissionsDone >= 3 ? '今日已满单' : '洗印一单'}
              </button>
            </div>
          </div>

          <div className="rounded-lg border border-[#3B2E26]/15 bg-[#FAF5EC] p-5 shadow-sm">
            <h3 className="font-editorial text-lg font-bold">暗房器物修缮</h3>
            <div className="mt-3 space-y-2.5">
              {upgrades.map((up) => {
                const cost = getUpgradeCost(up.baseCost, up.level);
                const maxed = up.level >= up.maxLevel;
                const affordable = inventory.coins >= cost && !maxed;
                return (
                  <div
                    key={up.id}
                    className="flex items-center justify-between gap-3 rounded border border-[#3B2E26]/12 bg-[#F4ECE0] p-3"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-xs font-semibold">
                        <span>{up.name}</span>
                        <span className="font-meter text-[#7E6756]">
                          Lv.{up.level}/{up.maxLevel}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[11px] text-[#5E4D3F]">
                        {up.description}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={!affordable}
                      onClick={() => {
                        soundEngine.playChime('warm');
                        onUpgradeStudio(up.id);
                      }}
                      className="cursor-pointer rounded bg-[#2C221C] px-3 py-2 text-xs font-medium text-[#F7F1E6] hover:bg-[#41332B] disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap shrink-0"
                    >
                      {maxed ? '已臻妥帖' : `${cost} 零钱升级`}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Right: Album Codex + Darkroom Diary Margin Notes + Grandma Cassette Tapes */}
        <section className="lg:col-span-7 space-y-5">
          <div className="rounded-lg border border-[#3B2E26]/15 bg-[#FAF5EC] p-5 shadow-sm">
            <div className="flex items-center justify-between text-xs text-[#7D6655]">
              <span>银盐相册图鉴 & 暗房日记侧记</span>
              <span className="font-meter">已归位 {placedCount}/{CHAPTERS.length}</span>
            </div>
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
              {CHAPTERS.map((ch) => {
                const p = chapterProgress[ch.id];
                const diary = diaryEntries[ch.id];
                const unlocked = p?.albumPlaced;
                return (
                  <div
                    key={ch.id}
                    className="flex flex-col justify-between rounded border border-[#3B2E26]/15 bg-[#F4ECE0] p-3"
                  >
                    <div>
                      <PhotoPlateArtwork
                        motif={ch.photoMotif}
                        photoUrl={ch.photoUrl}
                        developMethod={ch.developMethod}
                        clarity={unlocked ? 1 : 0.18}
                      />
                      <div className="mt-2 font-editorial text-xs font-bold">
                        {unlocked ? ch.photoTitle : `第${ch.id}章 · 待归位`}
                      </div>
                      <p className="mt-1 text-[11px] leading-snug text-[#5E4D3F]">
                        {diary
                          ? diary.marginNote
                          : unlocked
                            ? ch.photoCaption
                            : '完成本章修片与推理后入册。'}
                      </p>
                    </div>
                    {p?.restored && (
                      <button
                        type="button"
                        onClick={() => onOpenDiaryForChapter(ch.id)}
                        className="mt-2 cursor-pointer text-left text-[11px] font-medium text-[#8C3B2B] hover:underline"
                      >
                        {diary ? '翻阅/改写日记' : '补写暗房日记'}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Grandma's Cassette Tapes */}
          <div className="rounded-lg border border-[#3B2E26]/15 bg-[#FAF5EC] p-5 shadow-sm">
            <h3 className="font-editorial text-lg font-bold">
              外婆的录音带（集齐相册解锁）
            </h3>
            <div className="mt-3 space-y-2.5">
              {CASSETTE_TAPES.map((tape) => {
                const unlocked = placedCount >= tape.requiredPlacedChapters;
                const playing = playingTapeId === tape.id;
                return (
                  <div
                    key={tape.id}
                    className="rounded border border-[#3B2E26]/15 bg-[#F4ECE0] p-3 text-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="font-semibold text-[#2C221C]">
                          {tape.title}
                        </span>
                        <span className="ml-2 text-[#7D6655]">{tape.year}</span>
                      </div>
                      {unlocked ? (
                        <button
                          type="button"
                          onClick={() => {
                            soundEngine.playTapeClick();
                            setPlayingTapeId(playing ? null : tape.id);
                          }}
                          className="cursor-pointer rounded bg-[#5B7A6D] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#4B685C] whitespace-nowrap"
                        >
                          {playing ? '按下停止' : '放入随身听播放'}
                        </button>
                      ) : (
                        <span className="text-[11px] text-[#8A7766]">
                          {tape.unlockRequirementText}
                        </span>
                      )}
                    </div>
                    {playing && (
                      <div className="mt-2.5 space-y-1 border-t border-[#3B2E26]/15 pt-2 font-editorial text-xs leading-relaxed text-[#3E3026]">
                        {tape.transcript.map((line, i) => (
                          <p key={i}>{line}</p>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Chapters 4-12 Archive Preview */}
            <div className="mt-4 border-t border-[#3B2E26]/15 pt-3">
              <div className="text-xs font-semibold text-[#6E5949]">
                全四幕六章胶卷档案总览（第 1–6 章全开放）
              </div>
              <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-3">
                {FUTURE_ACTS_ROADMAP.map((item) => (
                  <div
                    key={item.act}
                    className="rounded border border-[#3B2E26]/10 bg-[#EFE6D8]/70 p-2.5 text-[11px]"
                  >
                    <div className="font-semibold text-[#2C221C]">{item.act}</div>
                    <div className="mt-1 text-[#5E4D3F]">{item.chapters}</div>
                    <div className="mt-1 font-meter text-[#8C3B2B]">
                      {item.status}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
