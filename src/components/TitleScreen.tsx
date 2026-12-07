import React, { useEffect } from 'react';
import { ASSET_URLS } from '../game/chapters';

interface TitleScreenProps {
  onStart: () => void;
  hasSavedProgress: boolean;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  onStart,
  hasSavedProgress,
}) => {
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onStart();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onStart]);

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#121011] select-none">
      {/* Illustrated Key-Art Backdrop */}
      <img
        src={ASSET_URLS.titleBg}
        alt="1998年江南临水巷黄昏下的银盐照相馆"
        referrerPolicy="no-referrer"
        className="absolute inset-0 h-full w-full object-cover object-center opacity-90"
      />

      {/* Calm Twilight Scrim preserving upper-left negative space contrast */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'linear-gradient(108deg, rgba(13,12,16,0.88) 0%, rgba(16,14,18,0.58) 44%, rgba(16,12,10,0.18) 100%)',
        }}
      />

      {/* Subtle 35mm film sprocket border top & bottom */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-3 bg-[#100d0b]/85 border-b border-amber-200/10" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-3 bg-[#100d0b]/85 border-t border-amber-200/10" />

      {/* Title Lockup + Single Primary CTA anchored in Upper/Left Negative Space */}
      <main className="relative z-10 flex h-full flex-col justify-between px-8 py-12 sm:px-14 lg:px-20">
        <div className="max-w-xl pt-4 sm:pt-8">
          {/* Bespoke Inline SVG Title Emblem (35mm Film Frame + Chinese Title Lockup) */}
          <svg
            viewBox="0 0 460 170"
            className="w-full max-w-[440px] overflow-visible"
            role="img"
            aria-label="银盐往事 · 1998"
          >
            {/* Outer film frame hairline */}
            <rect
              x="2"
              y="10"
              width="450"
              height="144"
              rx="4"
              fill="rgba(18,15,14,0.38)"
              stroke="rgba(240,218,178,0.34)"
              strokeWidth="1.2"
            />
            {/* Sprocket notches */}
            {[24, 64, 104, 144, 184, 224, 264, 304, 344, 384, 424].map((x) => (
              <g key={x} fill="rgba(240,218,178,0.28)">
                <rect x={x} y="17" width="12" height="7" rx="1.5" />
                <rect x={x} y="140" width="12" height="7" rx="1.5" />
              </g>
            ))}

            {/* Twin-lens shutter aperture mark */}
            <circle
              cx="48"
              cy="82"
              r="22"
              fill="none"
              stroke="#E7A965"
              strokeWidth="1.8"
            />
            <circle
              cx="48"
              cy="82"
              r="11"
              fill="none"
              stroke="rgba(244,234,215,0.65)"
              strokeWidth="1.2"
            />
            <circle cx="48" cy="82" r="3.5" fill="#C86D51" />

            {/* Title Calligraphy & Year */}
            <text
              x="86"
              y="88"
              fill="#F7EFE2"
              fontSize="46"
              fontWeight="700"
              letterSpacing="4"
              style={{ fontFamily: "'Noto Serif SC', serif" }}
            >
              银盐往事
            </text>
            <text
              x="90"
              y="120"
              fill="#E7B87D"
              fontSize="16"
              fontWeight="600"
              letterSpacing="5"
              style={{ fontFamily: "'JetBrains Mono', monospace" }}
            >
              1998 · 临水巷照相馆
            </text>
          </svg>

          <p className="mt-5 max-w-md font-editorial text-base leading-relaxed text-[#E7DDD0]/90 sm:text-lg">
            把模糊的昨天洗干净——替临水巷里来不及告别的人，从空白底片里找回那句话、那个人。
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-4">
            <button
              type="button"
              data-start="true"
              onClick={onStart}
              className="inline-flex cursor-pointer items-center gap-3 rounded-md bg-[#C86D51] px-7 py-3.5 text-base font-semibold tracking-wide text-[#FDF8F2] shadow-lg transition-transform duration-150 hover:bg-[#B85D42] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300 whitespace-nowrap shrink-0"
            >
              <span>{hasSavedProgress ? '继续修片' : '推门入馆'}</span>
              <svg viewBox="0 0 20 20" className="h-4 w-4 fill-current" aria-hidden="true">
                <path d="M7.2 4.3a1 1 0 0 1 1.4 0l5 5a1 1 0 0 1 0 1.4l-5 5a1 1 0 1 1-1.4-1.4L11.5 10 7.2 5.7a1 1 0 0 1 0-1.4z" />
              </svg>
            </button>
          </div>
        </div>

        {/* Single flat control hint line in bottom safe margin */}
        <footer className="pb-1 text-xs tracking-wider text-[#DDD1C1]/75 sm:text-sm">
          点击热点取证 · 长按显影 · 拖拽旋转修片 · 写下暗房日记 · Enter 开始 · Esc 暂停
        </footer>
      </main>
    </div>
  );
};
