import React, { useEffect, useRef, useState } from 'react';
import { soundEngine } from '../game/audio';
import type { HotspotInteraction } from '../game/types';

interface TactileHotspotPropProps {
  hotspotId: string;
  interaction: HotspotInteraction;
  completed: boolean;
  onComplete: () => void;
}

const E_PHRASE_SEQUENCE = ['E5', 'D#5', 'E5', 'D#5', 'E5', 'B4'] as const;

const MINI_PIANO_KEYS: Array<{
  note: string;
  freq: number;
  isBlack: boolean;
  leftPct?: number;
}> = [
  { note: 'A4', freq: 440.0, isBlack: false },
  { note: 'B4', freq: 493.88, isBlack: false },
  { note: 'C5', freq: 523.25, isBlack: false },
  { note: 'D5', freq: 587.33, isBlack: false },
  { note: 'E5', freq: 659.25, isBlack: false },
  { note: 'F5', freq: 698.46, isBlack: false },
  { note: 'C#5', freq: 554.37, isBlack: true, leftPct: 42 },
  { note: 'D#5', freq: 622.25, isBlack: true, leftPct: 58 },
];

const PAGER_CODES = [
  {
    code: '0214',
    prompt: '选择 0214 对应的时间含义',
    options: [
      { id: 'a', label: '凌晨 02:14', correct: true },
      { id: 'b', label: '2月14日号', correct: false },
    ],
  },
  {
    code: '5201',
    prompt: '选择 5201 对应的呼机暗号',
    options: [
      { id: 'a', label: '邮局已关门', correct: false },
      { id: 'b', label: '我在老地方', correct: true },
    ],
  },
  {
    code: '8810',
    prompt: '选择 8810 对应的尾缀短语',
    options: [
      { id: 'a', label: '勿念，保重', correct: true },
      { id: 'b', label: '不必再等了', correct: false },
    ],
  },
];

export const TactileHotspotProp: React.FC<TactileHotspotPropProps> = ({
  interaction,
  completed,
  onComplete,
}) => {
  // 1. Two-stage Train Ticket (Canvas rub + glued corner tab peel)
  const ticketCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const wipingRef = useRef(false);
  const clearedGridRef = useRef<Set<string>>(new Set());
  const [wipePct, setWipePct] = useState(0);
  const [stubPeeled, setStubPeeled] = useState(false);

  // 2. Three-codebook BB Pager decoder
  const [pagerIndex, setPagerIndex] = useState(0);
  const [pagerFeedback, setPagerFeedback] = useState('');

  // 3. Foldable Envelope flap + oblique lamp angle
  const [flapOpen, setFlapOpen] = useState(false);
  const [lampAngle, setLampAngle] = useState(15);

  // 4. Twin-spool TDK cassette rewind (3 turns) + Play button
  const [reelAngle, setReelAngle] = useState(0);
  const [rewindSteps, setRewindSteps] = useState(0);

  // 5. 8-key Upright Piano phrase
  const [pianoStep, setPianoStep] = useState(0);
  const [activeKey, setActiveKey] = useState<string | null>(null);

  // 6. Ch.4 Analog Shortwave Radio Tuner (lock 94.2 MHz)
  const [radioFreq, setRadioFreq] = useState(88.4);

  // 7. Ch.5 Microfilm Strip Reader (#01 -> #04 + UV lamp)
  const [microFrame, setMicroFrame] = useState(1);
  const [uvLightOn, setUvLightOn] = useState(false);

  // 8. Ch.6 Brass Exposure Timer (4.5s + shutter cable)
  const [timerSec, setTimerSec] = useState(2.5);

  // 9. Ch.1 Mercury Darkroom Thermometer Calibration (20.0°C)
  const [thermoC, setThermoC] = useState(18.2);

  // 10. Ch.4 Shanghai Brass Pocket Watch Wind (17:42 -> 17:59, i.e., minute 42..59)
  const [watchMin, setWatchMin] = useState(42);

  // 11. Ch.5 UV Fluorescence Wavelength Tuner (365nm)
  const [uvNm, setUvNm] = useState(325);

  // 12. Ch.6 Neighborhood Memory Brass Scale Balance (5 weights)
  const MEMORY_WEIGHTS = [
    { id: 'w1', label: '外婆铜铃' },
    { id: 'w2', label: '晚晴信封' },
    { id: 'w3', label: '修远磁带' },
    { id: 'w4', label: '周伯路徽' },
    { id: 'w5', label: '陆医手电' },
  ];
  const [placedWeights, setPlacedWeights] = useState<string[]>([]);

  // Initialize frosted mist layer on the Train Ticket Canvas
  useEffect(() => {
    if (interaction.kind !== 'wipe_ticket' || completed) return;
    const canvas = ticketCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.globalCompositeOperation = 'source-over';
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const grad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
    grad.addColorStop(0, 'rgba(220, 212, 198, 0.94)');
    grad.addColorStop(0.5, 'rgba(205, 197, 184, 0.96)');
    grad.addColorStop(1, 'rgba(224, 215, 200, 0.93)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.strokeStyle = 'rgba(130, 112, 95, 0.25)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(85, 42, 26, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(195, 48, 32, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = 'rgba(92, 74, 60, 0.72)';
    ctx.font = '11px serif';
    ctx.fillText('① 拖动擦去票面水雾，② 揭开右侧粘贴角', 34, 49);
  }, [interaction.kind, completed]);

  const eraseMistAt = (clientX: number, clientY: number) => {
    const canvas = ticketCanvasRef.current;
    if (!canvas || completed) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * canvas.width;
    const y = ((clientY - rect.top) / rect.height) * canvas.height;

    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath();
    ctx.arc(x, y, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    const gx = Math.max(0, Math.min(7, Math.floor((x / canvas.width) * 8)));
    const gy = Math.max(0, Math.min(3, Math.floor((y / canvas.height) * 4)));
    clearedGridRef.current.add(`${gx},${gy}`);
    const pct = Math.min(100, Math.round((clearedGridRef.current.size / 14) * 100));
    setWipePct(pct);
    if (pct >= 100 && stubPeeled) {
      soundEngine.playChime('warm');
      onComplete();
    }
  };

  if (completed) {
    return (
      <div className="mt-2.5 rounded-md border border-[#5B7A6D]/40 bg-[#E6EFE9] p-3 text-xs">
        <div className="font-semibold text-[#2D4A3E]">
          {interaction.revealedTitle}
        </div>
        <p className="mt-1 font-editorial leading-relaxed text-[#3E3026]">
          {interaction.revealedText}
        </p>
      </div>
    );
  }

  return (
    <div className="mt-2.5 rounded-md border border-[#8C3B2B]/25 bg-[#EFE4D1] p-3 text-xs">
      <div className="font-semibold text-[#6F4C37]">
        现场触感：{interaction.promptLabel}
      </div>

      {/* 1. Rub-to-Wipe Canvas + Peel Tab */}
      {interaction.kind === 'wipe_ticket' && (
        <div className="mt-2 space-y-2">
          <div className="relative mx-auto h-[88px] w-full max-w-[300px] overflow-hidden rounded border border-dashed border-[#8B735B] bg-[#FBF4E4] shadow-inner select-none">
            <div className="pointer-events-none flex h-full items-center justify-between px-3 text-[#3E2D20]">
              <div>
                <div className="font-meter text-[10px] text-[#7D6655]">
                  NO. 1988-0807 · 临水站
                </div>
                <div className="mt-0.5 font-editorial text-sm font-bold">
                  临水 ──→ 省城
                </div>
                <div className="font-meter text-[10px] text-[#6E5644]">
                  硬座 · 票价 ¥14.50
                </div>
              </div>
              {stubPeeled ? (
                <div className="flex h-14 w-14 rotate-[-12deg] items-center justify-center rounded-full border-2 border-[#9E352B] text-center font-editorial text-[11px] font-bold leading-tight text-[#9E352B]">
                  退票
                  <br />
                  作废
                </div>
              ) : (
                <div className="h-14 w-16 rounded border border-[#A08B74] bg-[#D9CBB5] p-1 text-center text-[10px] text-[#5C4636]">
                  旧浆糊贴边
                </div>
              )}
            </div>

            <canvas
              ref={ticketCanvasRef}
              width={300}
              height={88}
              aria-label="擦拭火车票水渍画布"
              onPointerDown={(e) => {
                wipingRef.current = true;
                eraseMistAt(e.clientX, e.clientY);
              }}
              onPointerMove={(e) => {
                if (wipingRef.current) {
                  eraseMistAt(e.clientX, e.clientY);
                }
              }}
              onPointerUp={() => {
                wipingRef.current = false;
              }}
              onPointerLeave={() => {
                wipingRef.current = false;
              }}
              className="absolute inset-0 h-full w-full cursor-grab touch-none active:cursor-grabbing"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#6E5644]">
            <span className="font-meter">水雾擦净：{wipePct}%</span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playTapeClick();
                  setStubPeeled(true);
                  if (wipePct >= 80) {
                    soundEngine.playChime('warm');
                    onComplete();
                  }
                }}
                disabled={stubPeeled}
                className="cursor-pointer rounded border border-[#8C3B2B]/40 bg-[#FAF2E6] px-2.5 py-1 text-[11px] font-medium text-[#8C3B2B] hover:bg-[#F3E5D0] disabled:opacity-50"
              >
                {stubPeeled ? '✓ 已揭开浆糊贴边' : '② 揭开右下贴边'}
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playChime('warm');
                  setWipePct(100);
                  setStubPeeled(true);
                  onComplete();
                }}
                className="cursor-pointer text-[#6E5644] underline-offset-2 hover:underline"
              >
                全部抹净
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 2. 1995 Pager Codebook 3-Step Decoder */}
      {interaction.kind === 'pager_decode' && (
        <div className="mt-2 space-y-2">
          <div className="w-full max-w-[320px] rounded-md border-2 border-[#232528] bg-[#2D3136] p-2.5 text-zinc-100 shadow-md">
            <div className="flex items-center justify-between text-[9px] tracking-widest text-zinc-400">
              <span>MOTOROLA · 1995</span>
              <span>CODE {pagerIndex + 1}/3</span>
            </div>
            <div className="mt-1.5 rounded border border-[#3B4A38] bg-[#8EA87E] px-2.5 py-1.5 font-meter text-xs font-bold tracking-wider text-[#1C2A18]">
              [{PAGER_CODES[pagerIndex].code}] · {PAGER_CODES[pagerIndex].prompt}
            </div>
            <div className="mt-2 flex gap-2">
              {PAGER_CODES[pagerIndex].options.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    soundEngine.playPagerBeep();
                    if (opt.correct) {
                      setPagerFeedback('');
                      if (pagerIndex + 1 >= PAGER_CODES.length) {
                        onComplete();
                      } else {
                        setPagerIndex((i) => i + 1);
                      }
                    } else {
                      setPagerFeedback('密码本对应有误，再核对一次数字谐音。');
                    }
                  }}
                  className="flex-1 cursor-pointer rounded bg-[#4A5058] px-2.5 py-1.5 text-[11px] font-medium text-white hover:bg-[#5E656F]"
                >
                  {opt.label}
                </button>
              ))}
            </div>
            {pagerFeedback && (
              <p className="mt-1.5 text-[10px] text-amber-300">{pagerFeedback}</p>
            )}
          </div>
        </div>
      )}

      {/* 3. Foldable Wax-Sealed Paper Envelope + Oblique Lamp Angle */}
      {interaction.kind === 'envelope_open' && (
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => {
              soundEngine.playTapeClick();
              setFlapOpen(true);
            }}
            className="relative h-20 w-40 cursor-pointer overflow-hidden rounded border border-[#8C6D4E]/40 bg-[#F6EBDC] shadow-sm"
          >
            <div
              className="absolute inset-x-0 top-0 h-11 origin-top border-b border-[#8C6D4E]/35 bg-[#EBDAC3] transition-transform duration-300"
              style={{
                clipPath: 'polygon(0 0, 100% 0, 50% 100%)',
                transform: flapOpen ? 'rotateX(160deg)' : 'rotateX(0deg)',
              }}
            />
            <span className="relative z-10 mt-6 inline-block rounded-full bg-[#8C3B2B] px-2.5 py-0.5 text-[10px] font-semibold text-[#FDF8F2] shadow">
              {flapOpen ? '✓ 信封已拆开' : '① 轻揭紫漆封口'}
            </span>
          </button>

          <div className="min-w-[160px] flex-1">
            <div className="flex items-center justify-between text-[11px] text-[#6E5644]">
              <span>② 暖灯斜照显字（调至 55°–75°）</span>
              <span className="font-meter">{lampAngle}°</span>
            </div>
            <input
              type="range"
              min={15}
              max={85}
              value={lampAngle}
              disabled={!flapOpen}
              onChange={(e) => {
                const v = Number(e.target.value);
                setLampAngle(v);
                if (flapOpen && v >= 55 && v <= 75) {
                  soundEngine.playChime('warm');
                  onComplete();
                }
              }}
              className="mt-1.5 w-full accent-[#8C3B2B] cursor-pointer disabled:opacity-40"
            />
          </div>
        </div>
      )}

      {/* 4. Twin-Spool TDK C60 Cassette Rewind + Play */}
      {interaction.kind === 'cassette_rewind' && (
        <div className="mt-2 w-full max-w-[300px] rounded-md border border-[#3B2E26] bg-[#241E1B] p-2.5 text-[#F2E6D8] shadow">
          <div className="flex items-center justify-between text-[10px] text-rose-300">
            <span>TDK D60 · RED LABEL</span>
            <span className="font-meter">
              0{Math.max(0, 6 - rewindSteps * 2)}:00
            </span>
          </div>
          <div className="mt-2 flex items-center justify-around rounded bg-[#14100E] py-2">
            {[0, 1].map((spool) => (
              <div
                key={spool}
                className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-amber-200/50 bg-[#2C2420] transition-transform duration-200"
                style={{ transform: `rotate(${reelAngle}deg)` }}
              >
                <div className="h-3 w-3 rounded-full border border-dashed border-amber-100" />
              </div>
            ))}
          </div>
          <div className="mt-2 flex gap-2">
            <button
              type="button"
              disabled={rewindSteps >= 3}
              onClick={() => {
                soundEngine.playTapeClick();
                setRewindSteps((s) => Math.min(3, s + 1));
                setReelAngle((a) => a - 150);
              }}
              className="flex-1 cursor-pointer rounded bg-[#42362F] px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-[#57473E] disabled:opacity-45"
            >
              ↺ 倒带 ({rewindSteps}/3)
            </button>
            <button
              type="button"
              disabled={rewindSteps < 3}
              onClick={() => {
                soundEngine.playPianoNote(659.25);
                onComplete();
              }}
              className="flex-1 cursor-pointer rounded bg-[#8C3B2B] px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-[#742E20] disabled:opacity-45"
            >
              ▶ 播放第6分钟
            </button>
          </div>
        </div>
      )}

      {/* 5. 8-Key Miniature Upright Piano */}
      {interaction.kind === 'piano_keys' && (
        <div className="mt-2">
          <div className="relative inline-flex h-[74px] w-[264px] select-none rounded border border-[#3B2E26]/40 bg-[#2A1D16] p-1 shadow-md">
            {MINI_PIANO_KEYS.filter((k) => !k.isBlack).map((k) => {
              const targetNext = E_PHRASE_SEQUENCE[pianoStep] === k.note;
              const pressed = activeKey === k.note;
              return (
                <button
                  key={k.note}
                  type="button"
                  onClick={() => {
                    soundEngine.playPianoNote(k.freq);
                    setActiveKey(k.note);
                    window.setTimeout(() => setActiveKey(null), 160);
                    if (k.note === E_PHRASE_SEQUENCE[pianoStep]) {
                      const next = pianoStep + 1;
                      setPianoStep(next);
                      if (next >= E_PHRASE_SEQUENCE.length) {
                        onComplete();
                      }
                    }
                  }}
                  className={`relative mx-[1px] flex flex-1 cursor-pointer flex-col items-center justify-end rounded-b border border-[#3B2E26]/30 pb-1 font-meter text-[9px] font-semibold transition-transform ${
                    pressed ? 'translate-y-0.5 bg-[#E7D8C3]' : 'bg-[#FAF5EB]'
                  } ${targetNext ? 'ring-2 ring-inset ring-[#C86D51]' : 'text-[#5D4B3D]'}`}
                >
                  {k.note}
                </button>
              );
            })}

            {MINI_PIANO_KEYS.filter((k) => k.isBlack).map((k) => {
              const targetNext = E_PHRASE_SEQUENCE[pianoStep] === k.note;
              const pressed = activeKey === k.note;
              return (
                <button
                  key={k.note}
                  type="button"
                  style={{ left: `${k.leftPct}%` }}
                  onClick={() => {
                    soundEngine.playPianoNote(k.freq);
                    setActiveKey(k.note);
                    window.setTimeout(() => setActiveKey(null), 160);
                    if (k.note === E_PHRASE_SEQUENCE[pianoStep]) {
                      const next = pianoStep + 1;
                      setPianoStep(next);
                      if (next >= E_PHRASE_SEQUENCE.length) {
                        onComplete();
                      }
                    }
                  }}
                  className={`absolute top-1 z-10 flex h-[44px] w-[28px] -translate-x-1/2 cursor-pointer items-end justify-center rounded-b border border-black pb-1 font-meter text-[8px] text-amber-100 shadow transition-transform ${
                    pressed ? 'translate-y-0.5 bg-[#3A322E]' : 'bg-[#1D1816]'
                  } ${targetNext ? 'ring-2 ring-[#E7B87D]' : ''}`}
                >
                  {k.note}
                </button>
              );
            })}
          </div>
          <div className="mt-1.5 text-[11px] text-[#6E5644]">
            依次弹奏 6 音（{pianoStep}/6）：E5 → D#5 → E5 → D#5 → E5 → B4
          </div>
        </div>
      )}

      {/* 6. Ch.4 Analog Shortwave Radio Frequency Tuner (94.2 MHz) */}
      {interaction.kind === 'radio_tuner' && (
        <div className="mt-2 w-full max-w-[310px] rounded border border-[#5B4534] bg-[#2D221B] p-2.5 text-[#F4E6D3]">
          <div className="flex items-center justify-between font-meter text-xs">
            <span>FM {radioFreq.toFixed(1)} MHz</span>
            <span className="text-amber-300">
              信号强度 {Math.max(12, Math.round(100 - Math.abs(radioFreq - 94.2) * 18))}%
            </span>
          </div>
          <input
            type="range"
            min={88.0}
            max={102.0}
            step={0.2}
            value={radioFreq}
            onChange={(e) => {
              const v = parseFloat(e.target.value);
              setRadioFreq(v);
              if (Math.abs(v - 94.2) <= 0.3) {
                soundEngine.playChime('warm');
                onComplete();
              }
            }}
            className="mt-2 w-full accent-[#E7A965] cursor-pointer"
          />
          <div className="mt-1 flex justify-between text-[10px] text-amber-100/60">
            <span>88.0</span>
            <span>目标调度频段 94.2 MHz</span>
            <span>102.0</span>
          </div>
        </div>
      )}

      {/* 7. Ch.5 Microfilm Strip Reader + UV Lamp */}
      {interaction.kind === 'microfilm_loupe' && (
        <div className="mt-2 w-full max-w-[320px] rounded border border-zinc-700 bg-[#15181C] p-2.5 text-zinc-200">
          <div className="flex items-center justify-between text-[11px]">
            <span className="font-meter">胶片画格：#0{microFrame} / #04</span>
            <button
              type="button"
              onClick={() => {
                soundEngine.playTapeClick();
                const nextUv = !uvLightOn;
                setUvLightOn(nextUv);
                if (microFrame === 4 && nextUv) {
                  soundEngine.playChime('silver');
                  onComplete();
                }
              }}
              className={`cursor-pointer rounded px-2 py-0.5 text-[10px] font-semibold ${
                uvLightOn ? 'bg-violet-500 text-white' : 'bg-zinc-700 text-zinc-200'
              }`}
            >
              {uvLightOn ? '紫外灯：已亮' : '开启紫外检视灯'}
            </button>
          </div>
          <div className="mt-2 flex items-center gap-1.5">
            {[1, 2, 3, 4].map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => {
                  soundEngine.playTapeClick();
                  setMicroFrame(f);
                  if (f === 4 && uvLightOn) {
                    soundEngine.playChime('silver');
                    onComplete();
                  }
                }}
                className={`flex-1 cursor-pointer rounded border py-1.5 font-meter text-[11px] ${
                  microFrame === f
                    ? 'border-amber-300 bg-amber-300/20 text-amber-200'
                    : 'border-zinc-700 bg-zinc-900 text-zinc-400'
                }`}
              >
                #0{f}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* 8. Ch.6 Brass Exposure Timer + Cable Release */}
      {interaction.kind === 'exposure_timer' && (
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <div className="min-w-[175px] flex-1">
            <div className="flex items-center justify-between text-[11px] text-[#6E5644]">
              <span>定时器刻度（目标 4.5s）</span>
              <span className="font-meter font-bold text-[#8C3B2B]">
                {timerSec.toFixed(1)}s
              </span>
            </div>
            <input
              type="range"
              min={1.0}
              max={7.0}
              step={0.5}
              value={timerSec}
              onChange={(e) => setTimerSec(parseFloat(e.target.value))}
              className="mt-1.5 w-full accent-[#8C3B2B] cursor-pointer"
            />
          </div>
          <button
            type="button"
            disabled={Math.abs(timerSec - 4.5) > 0.1}
            onClick={() => {
              soundEngine.playShutter();
              onComplete();
            }}
            className="min-h-[40px] cursor-pointer rounded bg-[#8C3B2B] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#742E20] disabled:opacity-45"
          >
            按下快门线显影
          </button>
        </div>
      )}

      {/* 9. Ch.1 Glass Mercury Darkroom Thermometer (20.0°C) */}
      {interaction.kind === 'thermometer_cal' && (
        <div className="mt-2 w-full max-w-[320px] rounded border border-[#8B735B]/45 bg-[#FAF2E6] p-2.5 text-[#3E3026]">
          <div className="flex items-center justify-between font-meter text-[11px]">
            <span>暗房水银温标校准</span>
            <span
              className={`font-bold ${
                Math.abs(thermoC - 20.0) <= 0.2 ? 'text-[#2D4A3E]' : 'text-[#8C3B2B]'
              }`}
            >
              {thermoC.toFixed(1)}℃ / 20.0℃
            </span>
          </div>
          <div className="mt-2 flex items-center gap-2.5">
            <svg viewBox="0 0 180 28" className="h-7 w-40 shrink-0">
              <rect x="4" y="8" width="168" height="12" rx="6" fill="#E6DAC6" stroke="#7D6655" strokeWidth="1.2" />
              <circle cx="14" cy="14" r="8" fill="#A63A32" stroke="#5C4636" strokeWidth="1" />
              <rect
                x="18"
                y="11"
                width={Math.max(8, Math.min(148, ((thermoC - 17) / 6) * 148))}
                height="6"
                rx="3"
                fill="#A63A32"
              />
              <line x1="92" y1="4" x2="92" y2="24" stroke="#2D4A3E" strokeWidth="1.5" strokeDasharray="2 2" />
            </svg>
            <input
              type="range"
              aria-label="拨调暗房水银温度计"
              min={17.0}
              max={23.0}
              step={0.2}
              value={thermoC}
              onChange={(e) => {
                const v = parseFloat(e.target.value);
                setThermoC(v);
                if (Math.abs(v - 20.0) <= 0.2) {
                  soundEngine.playChime('warm');
                  onComplete();
                }
              }}
              className="flex-1 accent-[#A63A32] cursor-pointer"
            />
          </div>
        </div>
      )}

      {/* 10. Ch.4 Brass Pocket Watch Wind (17:42 -> 17:59) */}
      {interaction.kind === 'pocket_watch' && (
        <div className="mt-2 flex w-full max-w-[330px] items-center gap-3 rounded border border-[#4E6B58]/40 bg-[#F4EFE4] p-2.5 text-[#2C221C]">
          <svg viewBox="0 0 64 64" className="h-14 w-14 shrink-0">
            <circle cx="32" cy="34" r="24" fill="#FCF6E8" stroke="#8B6F47" strokeWidth="3" />
            <circle cx="32" cy="8" r="4" fill="none" stroke="#8B6F47" strokeWidth="2.5" />
            <line
              x1="32"
              y1="34"
              x2="24"
              y2="27"
              stroke="#2C221C"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
            <line
              x1="32"
              y1="34"
              x2={32 + Math.sin((watchMin / 60) * Math.PI * 2) * 17}
              y2={34 - Math.cos((watchMin / 60) * Math.PI * 2) * 17}
              stroke="#8C3B2B"
              strokeWidth="2"
              strokeLinecap="round"
            />
            <circle cx="32" cy="34" r="2.2" fill="#8B6F47" />
          </svg>
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between font-meter text-[11px]">
              <span>上海牌怀表校时</span>
              <span className="font-bold text-[#4E6B58]">17:{watchMin}</span>
            </div>
            <input
              type="range"
              aria-label="拨转怀表分针至 17:59"
              min={42}
              max={59}
              step={1}
              value={watchMin}
              onChange={(e) => {
                const m = Number(e.target.value);
                soundEngine.playTapeClick();
                setWatchMin(m);
                if (m >= 59) {
                  soundEngine.playChime('warm');
                  onComplete();
                }
              }}
              className="mt-1.5 w-full accent-[#4E6B58] cursor-pointer"
            />
            <div className="mt-1 flex items-center justify-between text-[10px] text-[#6E5644]">
              <span>17:42 停摆</span>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playChime('warm');
                  setWatchMin(59);
                  onComplete();
                }}
                className="cursor-pointer font-medium text-[#4E6B58] underline-offset-2 hover:underline"
              >
                拧足发条到 17:59
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 11. Ch.5 UV Fluorescence Wavelength Tuner (365nm) */}
      {interaction.kind === 'prescription_uv' && (
        <div className="mt-2 w-full max-w-[330px] rounded border border-[#635196]/45 bg-[#191624] p-2.5 text-zinc-100">
          <div className="flex items-center justify-between font-meter text-[11px]">
            <span>紫外荧光波长</span>
            <span className="text-violet-300 font-bold">{uvNm} nm / 365 nm</span>
          </div>
          <div className="mt-1.5 rounded border border-violet-400/30 bg-black/45 px-2.5 py-1.5 text-[11px]">
            <span
              className="font-editorial transition-opacity duration-200"
              style={{ opacity: Math.max(0.18, 1 - Math.abs(uvNm - 365) / 35) }}
            >
              “1990.11.22 小雪夜借灯签：阿澄别怕，红灯亮着就不会走丢。”
            </span>
          </div>
          <input
            type="range"
            aria-label="调节紫外灯波长至 365nm"
            min={310}
            max={400}
            step={5}
            value={uvNm}
            onChange={(e) => {
              const nm = Number(e.target.value);
              setUvNm(nm);
              if (Math.abs(nm - 365) <= 5) {
                soundEngine.playChime('silver');
                onComplete();
              }
            }}
            className="mt-2 w-full accent-violet-400 cursor-pointer"
          />
        </div>
      )}

      {/* 12. Ch.6 Brass Memory Balance Scale (5 weights) */}
      {interaction.kind === 'memory_balance' && (
        <div className="mt-2 w-full max-w-[340px] rounded border border-[#A63A32]/35 bg-[#FAF2E6] p-2.5 text-[#2C221C]">
          <div className="flex items-center justify-between text-[11px]">
            <span className="font-medium text-[#6E5644]">银盐回忆天平（还差 {5 - placedWeights.length} 克）</span>
            <span className="font-meter font-bold text-[#A63A32]">
              {placedWeights.length}/5 枚砝码
            </span>
          </div>
          <svg viewBox="0 0 220 56" className="mx-auto mt-1.5 h-12 w-48">
            <line x1="110" y1="8" x2="110" y2="48" stroke="#5C4636" strokeWidth="3" />
            <rect x="86" y="48" width="48" height="4" rx="2" fill="#5C4636" />
            <g
              style={{
                transformOrigin: '110px 14px',
                transform: `rotate(${(5 - placedWeights.length) * -3.5}deg)`,
                transition: 'transform 220ms ease',
              }}
            >
              <line x1="36" y1="14" x2="184" y2="14" stroke="#8B6F47" strokeWidth="2.5" />
              <path d="M22,30 Q36,38 50,30 L42,14 L30,14 Z" fill="none" stroke="#8B6F47" strokeWidth="1.4" />
              <path d="M170,30 Q184,38 198,30 L190,14 L178,14 Z" fill="none" stroke="#8B6F47" strokeWidth="1.4" />
              <rect x="29" y="23" width="14" height="8" rx="1" fill="#A63A32" />
              {placedWeights.map((_, idx) => (
                <rect
                  key={idx}
                  x={172 + (idx % 3) * 8}
                  y={idx >= 3 ? 17 : 24}
                  width="6"
                  height="6"
                  rx="1"
                  fill="#4E6B58"
                />
              ))}
            </g>
          </svg>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {MEMORY_WEIGHTS.map((w) => {
              const placed = placedWeights.includes(w.id);
              return (
                <button
                  key={w.id}
                  type="button"
                  disabled={placed}
                  onClick={() => {
                    soundEngine.playTapeClick();
                    const next = [...placedWeights, w.id];
                    setPlacedWeights(next);
                    if (next.length >= MEMORY_WEIGHTS.length) {
                      soundEngine.playChime('warm');
                      onComplete();
                    }
                  }}
                  className={`min-h-[34px] cursor-pointer rounded border px-2 py-1 text-[11px] font-medium transition-colors ${
                    placed
                      ? 'border-[#5B7A6D]/40 bg-[#E6EFE9] text-[#2D4A3E]'
                      : 'border-[#8C3B2B]/35 bg-white text-[#6E5644] hover:bg-[#F5E6D3]'
                  }`}
                >
                  {placed ? `✓ ${w.label}` : `+ ${w.label}`}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
