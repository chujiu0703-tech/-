import React from 'react';
import type { ChapterData, Inventory } from '../game/types';
import { MAX_DEVELOPER } from '../game/rules';

interface FilmStripTopBarProps {
  chapters: ChapterData[];
  activeChapterId: number;
  unlockedChapterId: number;
  completionPct: number;
  inventory: Inventory;
  muted: boolean;
  isNegativeMode: boolean;
  onSelectChapter: (chapterId: number) => void;
  onToggleMute: () => void;
  onPause: () => void;
}

export const FilmStripTopBar: React.FC<FilmStripTopBarProps> = ({
  chapters,
  activeChapterId,
  unlockedChapterId,
  completionPct,
  inventory,
  muted,
  isNegativeMode,
  onSelectChapter,
  onToggleMute,
  onPause,
}) => {
  const activeChapter = chapters.find((c) => c.id === activeChapterId) ?? chapters[0];
  const sprocketFrames = 12;
  const filledFrames = Math.round((completionPct / 100) * sprocketFrames);

  return (
    <header
      className={`relative z-20 flex flex-wrap items-center justify-between gap-3 border-b px-4 py-2.5 transition-colors duration-200 sm:px-6 ${
        isNegativeMode
          ? 'border-zinc-800 bg-[#101215] text-zinc-100'
          : 'border-[#3B2E26]/15 bg-[#F5EFE5] text-[#2C221C]'
      }`}
    >
      {/* Left: Chapter Switcher & 35mm Film Progress Strip */}
      <div className="flex min-w-0 flex-wrap items-center gap-4">
        <div className="flex items-center gap-2">
          <span className="font-editorial text-sm font-bold tracking-wide whitespace-nowrap sm:text-base">
            银盐往事
          </span>
          <span
            aria-hidden="true"
            className={isNegativeMode ? 'text-zinc-600' : 'text-[#8C7A6B]'}
          >
            ·
          </span>
          <div className="flex flex-wrap items-center gap-1" role="tablist" aria-label="章节选择">
            {chapters.map((ch) => {
              const unlocked = ch.id <= unlockedChapterId;
              const active = ch.id === activeChapterId;
              return (
                <button
                  key={ch.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  disabled={!unlocked}
                  onClick={() => onSelectChapter(ch.id)}
                  className={`cursor-pointer rounded px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 disabled:cursor-not-allowed disabled:opacity-40 ${
                    active
                      ? isNegativeMode
                        ? 'bg-zinc-200 text-zinc-950'
                        : 'bg-[#2C221C] text-[#F5EFE5]'
                      : isNegativeMode
                        ? 'text-zinc-300 hover:bg-zinc-800'
                        : 'text-[#5C4B3E] hover:bg-[#E7DDD0]'
                  }`}
                >
                  第{ch.id}章
                </button>
              );
            })}
          </div>
        </div>

        {/* 35mm Film Perforation Progress Bar */}
        <div
          className="hidden items-center gap-2.5 lg:flex"
          title={`${activeChapter.title} · 显影进度 ${completionPct}%`}
        >
          <span
            className={`text-xs truncate max-w-[180px] ${
              isNegativeMode ? 'text-zinc-300' : 'text-[#5C4B3E]'
            }`}
          >
            {activeChapter.title}
          </span>
          <div
            className={`flex items-center gap-1 rounded border px-1.5 py-1 ${
              isNegativeMode
                ? 'border-zinc-700 bg-zinc-900'
                : 'border-[#3B2E26]/20 bg-[#231B16]'
            }`}
            aria-label={`章节胶卷进度 ${completionPct}%`}
          >
            {Array.from({ length: sprocketFrames }).map((_, idx) => {
              const filled = idx < filledFrames;
              return (
                <span
                  key={idx}
                  className={`h-2.5 w-2 rounded-[1px] transition-colors ${
                    filled ? '' : 'bg-white/15'
                  }`}
                  style={
                    filled
                      ? {
                          backgroundColor: isNegativeMode
                            ? '#E4E4E7'
                            : activeChapter.theme.accentHex,
                        }
                      : undefined
                  }
                />
              );
            })}
          </div>
          <span className="font-meter text-xs opacity-80">{completionPct}%</span>
        </div>
      </div>

      {/* Right: Tabular Currencies + Audio/Pause SVG Buttons */}
      <div className="flex items-center gap-3 sm:gap-5">
        <div
          className={`flex items-center gap-2 text-xs sm:hidden ${
            isNegativeMode ? 'text-zinc-300' : 'text-[#544337]'
          }`}
        >
          <span className="font-meter whitespace-nowrap">
            零钱 <strong>{Math.round(inventory.coins)}</strong>
          </span>
          <span aria-hidden="true">·</span>
          <span className="font-meter whitespace-nowrap">
            显影液 <strong>{Math.round(inventory.developer)}</strong>
          </span>
        </div>

        <div
          className={`hidden items-center gap-3 text-xs sm:flex ${
            isNegativeMode ? 'text-zinc-300' : 'text-[#544337]'
          }`}
        >
          <span className="font-meter whitespace-nowrap">
            零钱 <strong>{Math.round(inventory.coins)}</strong>
          </span>
          <span aria-hidden="true">·</span>
          <span className="font-meter whitespace-nowrap">
            心意 <strong>{Math.round(inventory.heartfelt)}</strong>
          </span>
          <span aria-hidden="true">·</span>
          <span className="font-meter whitespace-nowrap">
            显影液{' '}
            <strong>
              {Math.round(inventory.developer)}/{MAX_DEVELOPER}
            </strong>
          </span>
          <span aria-hidden="true">·</span>
          <span className="font-meter whitespace-nowrap">
            银盐 <strong>{Math.round(inventory.silverSalt)}</strong>
          </span>
          <span aria-hidden="true">·</span>
          <span className="font-meter whitespace-nowrap">
            相纸 <strong>{Math.round(inventory.photoPaper)}</strong>
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleMute();
            }}
            aria-label={muted ? '取消静音 (M)' : '静音 (M)'}
            title={muted ? '开启声音 [M]' : '静音 [M]'}
            className={`flex h-9 w-9 cursor-pointer items-center justify-center rounded border transition-colors ${
              isNegativeMode
                ? 'border-zinc-700 bg-zinc-900 text-zinc-200 hover:bg-zinc-800'
                : 'border-[#3B2E26]/20 bg-[#ECE3D5] text-[#2C221C] hover:bg-[#E1D4C1]'
            }`}
          >
            {muted ? (
              <svg viewBox="0 0 24 24" className="h-4 w-4 fill-none stroke-current" strokeWidth="2">
                <path d="M11 5L6 9H2v6h4l5 4V5z" />
                <line x1="23" y1="9" x2="17" y2="15" />
                <line x1="17" y1="9" x2="23" y2="15" />
              </svg>
            ) : (
              <svg viewBox="0 0 24 24" className="h-4 w-4 fill-none stroke-current" strokeWidth="2">
                <path d="M11 5L6 9H2v6h4l5 4V5z" />
                <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
                <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
              </svg>
            )}
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onPause();
            }}
            aria-label="暂停菜单 (Esc)"
            title="暂停 [Esc / P]"
            className={`flex h-9 w-9 cursor-pointer items-center justify-center rounded border transition-colors ${
              isNegativeMode
                ? 'border-zinc-700 bg-zinc-900 text-zinc-200 hover:bg-zinc-800'
                : 'border-[#3B2E26]/20 bg-[#ECE3D5] text-[#2C221C] hover:bg-[#E1D4C1]'
            }`}
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current">
              <rect x="6" y="4" width="4" height="16" rx="1" />
              <rect x="14" y="4" width="4" height="16" rx="1" />
            </svg>
          </button>
        </div>
      </div>
    </header>
  );
};
