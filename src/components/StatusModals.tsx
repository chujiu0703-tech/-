import React from 'react';
import type { ChapterData, ChapterProgress, GameState } from '../game/types';

interface StatusModalsProps {
  gameState: GameState;
  activeChapter: ChapterData;
  progress: ChapterProgress;
  completionPct: number;
  hasNextChapter: boolean;
  onResume: () => void;
  onRestartChapter: () => void;
  onNextChapter: () => void;
  onReturnTitle: () => void;
}

export const StatusModals: React.FC<StatusModalsProps> = ({
  gameState,
  activeChapter,
  progress,
  completionPct,
  hasNextChapter,
  onResume,
  onRestartChapter,
  onNextChapter,
  onReturnTitle,
}) => {
  if (gameState !== 'paused' && gameState !== 'gameover') return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={gameState === 'paused' ? '暂停菜单' : '章节显影完成'}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
    >
      <div className="w-full max-w-md rounded-lg border border-[#6E5644]/40 bg-[#F7F1E6] p-7 text-[#2C221C] shadow-2xl">
        {gameState === 'paused' ? (
          <>
            <p className="font-meter text-xs tracking-widest text-[#7E6756]">
              暗房暂停 · {activeChapter.solarTerm}
            </p>
            <h2 className="mt-1 font-editorial text-2xl font-bold">
              {activeChapter.title}
            </h2>
            <p className="mt-2 text-sm text-[#5E4D3F]">
              红灯亮着的时候，你可以随时歇一歇。所有线索与日记都会妥善留在这里。
            </p>

            <div className="mt-5 grid grid-cols-2 gap-3 rounded-md border border-[#3B2E26]/12 bg-[#EFE6D8] p-3.5">
              <div>
                <div className="text-xs text-[#735E4E]">本章显影进度</div>
                <div className="font-meter mt-0.5 text-xl font-semibold">
                  {completionPct}%
                </div>
              </div>
              <div>
                <div className="text-xs text-[#735E4E]">暗房评级</div>
                <div className="font-meter mt-0.5 text-xl font-semibold">
                  {progress.darkroomGrade ?? '待冲洗'}
                </div>
              </div>
            </div>

            <div className="mt-6 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={onResume}
                className="w-full cursor-pointer rounded-md bg-[#C86D51] px-4 py-2.5 text-sm font-semibold text-[#FDF8F2] transition-colors hover:bg-[#B45B40] whitespace-nowrap"
              >
                继续修片
              </button>
              <button
                type="button"
                onClick={onRestartChapter}
                className="w-full cursor-pointer rounded-md border border-[#3B2E26]/20 bg-[#EFE6D8] px-4 py-2.5 text-sm font-medium text-[#2C221C] transition-colors hover:bg-[#E4D8C7] whitespace-nowrap"
              >
                重洗本章胶卷
              </button>
              <button
                type="button"
                onClick={onReturnTitle}
                className="w-full cursor-pointer rounded-md px-4 py-2 text-sm text-[#6E5949] transition-colors hover:bg-[#E8DEC9] whitespace-nowrap"
              >
                返回标题界面
              </button>
            </div>
          </>
        ) : (
          <>
            <p className="font-meter text-xs tracking-widest text-[#5B7A6D]">
              照片归位 · {activeChapter.solarTerm}
            </p>
            <h2 className="mt-1 font-editorial text-2xl font-bold">
              《{activeChapter.photoTitle}》已定影
            </h2>
            <p className="mt-2 font-editorial text-sm leading-relaxed text-[#554437]">
              “{activeChapter.photoCaption}”
            </p>
            {progress.endingChoice && (
              <div className="mt-3 rounded border border-[#8C3B2B]/25 bg-[#F2E4D1] p-3 text-xs leading-relaxed text-[#5C3124]">
                {progress.endingChoice === 'step_into_spring'
                  ? '【结局 A · 走向春天】铜门铃清脆地响了一声。你合上银盐相册，带着满巷子的思念迈出了 1998 年的门槛。'
                  : '【结局 B · 红灯守夜人】暗房红灯温柔亮起。你换上外婆那件旧棉袄，静静等待下一位敲门寻找昨天的旅人。'}
              </div>
            )}

            <div className="mt-5 grid grid-cols-3 gap-2.5 rounded-md border border-[#3B2E26]/12 bg-[#EFE6D8] p-3.5 text-center">
              <div>
                <div className="text-xs text-[#735E4E]">显影评级</div>
                <div className="font-meter mt-0.5 text-lg font-bold">
                  {progress.darkroomGrade ?? 'A'}
                </div>
              </div>
              <div>
                <div className="text-xs text-[#735E4E]">心意奖励</div>
                <div className="font-meter mt-0.5 text-lg font-bold">
                  +{activeChapter.rewardHeartfelt}
                </div>
              </div>
              <div>
                <div className="text-xs text-[#735E4E]">零钱酬劳</div>
                <div className="font-meter mt-0.5 text-lg font-bold">
                  +{activeChapter.rewardCoins}
                </div>
              </div>
            </div>

            <div className="mt-6 flex flex-col gap-2.5">
              {hasNextChapter ? (
                <button
                  type="button"
                  data-start="true"
                  onClick={onNextChapter}
                  className="w-full cursor-pointer rounded-md bg-[#C86D51] px-4 py-2.5 text-sm font-semibold text-[#FDF8F2] transition-colors hover:bg-[#B45B40] whitespace-nowrap"
                >
                  拆封下一卷胶卷
                </button>
              ) : (
                <button
                  type="button"
                  data-start="true"
                  onClick={onResume}
                  className="w-full cursor-pointer rounded-md bg-[#5B7A6D] px-4 py-2.5 text-sm font-semibold text-[#FDF8F2] transition-colors hover:bg-[#4B685C] whitespace-nowrap"
                >
                  回到临水巷照相馆
                </button>
              )}
              <button
                type="button"
                onClick={onReturnTitle}
                className="w-full cursor-pointer rounded-md px-4 py-2 text-sm text-[#6E5949] transition-colors hover:bg-[#E8DEC9] whitespace-nowrap"
              >
                返回标题界面
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
