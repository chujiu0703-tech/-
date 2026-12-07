import React from 'react';
import type { ChapterProgress, StationId } from '../game/types';

interface BottomThumbNavProps {
  activeStation: StationId;
  progress: ChapterProgress;
  totalHotspots: number;
  isNegativeMode: boolean;
  onSelectStation: (station: StationId) => void;
}

export const BottomThumbNav: React.FC<BottomThumbNavProps> = ({
  activeStation,
  progress,
  totalHotspots,
  isNegativeMode,
  onSelectStation,
}) => {
  const items: {
    id: StationId;
    label: string;
    done?: boolean;
  }[] = [
    {
      id: 'alley',
      label: '漫游取证',
      done: progress.exploredHotspots.length >= totalHotspots,
    },
    {
      id: 'darkroom',
      label: '暗房显影',
      done: progress.darkroomGrade !== null,
    },
    {
      id: 'enlarger3d',
      label: '3D 放大台',
    },
    {
      id: 'negative',
      label: '底片修片',
      done: progress.restored,
    },
    {
      id: 'deduction',
      label: '心证归位',
      done: progress.albumPlaced,
    },
    {
      id: 'characters',
      label: '人物定影',
    },
    {
      id: 'studio',
      label: '照相馆',
    },
  ];

  return (
    <nav
      aria-label="照相馆工作台导航"
      className={`relative z-20 flex items-center justify-start gap-1.5 overflow-x-auto border-t px-3 py-2 sm:justify-center sm:gap-2 sm:px-6 ${
        isNegativeMode
          ? 'border-zinc-800 bg-[#0D0F12] text-zinc-200'
          : 'border-[#3B2E26]/15 bg-[#EFE6D8] text-[#2C221C]'
      }`}
    >
      {items.map((item) => {
        const active = activeStation === item.id;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onSelectStation(item.id)}
            className={`relative flex min-h-[42px] cursor-pointer items-center gap-1.5 rounded-md px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 sm:text-sm ${
              active
                ? isNegativeMode
                  ? 'bg-zinc-100 text-zinc-950 shadow-sm'
                  : 'bg-[#C86D51] text-[#FDF8F2] shadow-sm'
                : isNegativeMode
                  ? 'bg-zinc-900/70 text-zinc-300 hover:bg-zinc-800'
                  : 'bg-[#F8F3EA] text-[#4C3D32] hover:bg-[#E4D8C7]'
            }`}
          >
            <span>{item.label}</span>
            {item.done && (
              <span
                aria-label="已完成"
                className={`text-[11px] font-bold ${
                  active
                    ? isNegativeMode
                      ? 'text-emerald-700'
                      : 'text-amber-100'
                    : isNegativeMode
                      ? 'text-emerald-400'
                      : 'text-[#5B7A6D]'
                }`}
              >
                ✓
              </span>
            )}
          </button>
        );
      })}
    </nav>
  );
};
