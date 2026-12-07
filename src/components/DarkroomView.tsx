import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ASSET_URLS } from '../game/chapters';
import { soundEngine } from '../game/audio';
import { applyStopAndFixBonus, evaluateDarkroomDevelopment } from '../game/rules';
import type { ChapterData, DarkroomResult } from '../game/types';

interface DarkroomViewProps {
  chapter: ChapterData;
  developerStock: number;
  priorGrade: string | null;
  onDevelopComplete: (result: DarkroomResult) => void;
  onProceedTo3DOrNegative: () => void;
}

type BathStage = 'developing' | 'awaiting_stop' | 'awaiting_fix' | 'done';

export const DarkroomView: React.FC<DarkroomViewProps> = ({
  chapter,
  developerStock,
  priorGrade,
  onDevelopComplete,
  onProceedTo3DOrNegative,
}) => {
  const [tempC, setTempC] = useState<number>(chapter.targetTempC - 1.0);
  const [dilution, setDilution] = useState<'standard' | 'fine'>('standard');
  const [agitationHits, setAgitationHits] = useState(0);
  const [agitationAccuracySum, setAgitationAccuracySum] = useState(0);
  const [beatPhase, setBeatPhase] = useState(0);
  const [isDeveloping, setIsDeveloping] = useState(false);
  const [heldSeconds, setHeldSeconds] = useState(0);
  const [bathStage, setBathStage] = useState<BathStage>('developing');
  const [liftedAtMs, setLiftedAtMs] = useState<number | null>(null);
  const [stopDelaySec, setStopDelaySec] = useState(0);
  const [pendingBaseResult, setPendingBaseResult] = useState<DarkroomResult | null>(
    null
  );
  const [result, setResult] = useState<DarkroomResult | null>(null);

  const [ripples, setRipples] = useState<
    Array<{ born: number; strength: number; x: number; y: number }>
  >([]);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const loadedImgRef = useRef<HTMLImageElement | null>(null);
  const heldStartRef = useRef<number | null>(null);
  const rafRef = useRef<number>(0);

  const isCyan = chapter.developMethod === 'cyanotype';
  const agitationTarget = 6;

  // Reset bath controls cleanly when switching chapters
  useEffect(() => {
    setTempC(chapter.targetTempC - 1.0);
    setResult(null);
    setPendingBaseResult(null);
    setBathStage('developing');
    setHeldSeconds(0);
    setStopDelaySec(0);
    setLiftedAtMs(null);
    setAgitationHits(0);
    setAgitationAccuracySum(0);
  }, [chapter.id, chapter.targetTempC]);

  // Load real AI chapter photograph for live Canvas2D darkroom emergence
  useEffect(() => {
    let mounted = true;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = chapter.photoUrl;
    img.onload = () => {
      if (mounted) {
        loadedImgRef.current = img;
      }
    };
    return () => {
      mounted = false;
    };
  }, [chapter.photoUrl]);

  // Beat clock for tray agitation rhythm
  useEffect(() => {
    const start = performance.now();
    let active = true;
    const loop = (now: number) => {
      if (!active) return;
      const period = 1100;
      setBeatPhase(((now - start) % period) / period);
      rafRef.current = requestAnimationFrame(loop);
    };
    rafRef.current = requestAnimationFrame(loop);
    return () => {
      active = false;
      cancelAnimationFrame(rafRef.current);
    };
  }, []);

  // Residual drift timer while awaiting Stop Bath
  useEffect(() => {
    if (bathStage !== 'awaiting_stop' || liftedAtMs === null) return;
    const id = window.setInterval(() => {
      setStopDelaySec((performance.now() - liftedAtMs) / 1000);
    }, 100);
    return () => window.clearInterval(id);
  }, [bathStage, liftedAtMs]);

  // Render live photographic paper emergence on Canvas2D using the real AI photograph
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    const now = performance.now();

    const effectiveTarget =
      chapter.targetDevelopSeconds * (dilution === 'fine' ? 1.08 : 1.0);
    const driftRatio = bathStage === 'awaiting_stop' ? stopDelaySec * 0.04 : 0;
    const progress = Math.min(1.45, heldSeconds / effectiveTarget + driftRatio);
    const overExposeFactor = Math.max(0, progress - 1.05);

    ctx.clearRect(0, 0, w, h);

    // Porcelain tray liquid bath
    const bathGrad = ctx.createLinearGradient(0, 0, w, h);
    if (bathStage === 'awaiting_stop') {
      bathGrad.addColorStop(0, '#2B1F10');
      bathGrad.addColorStop(1, '#3D2B15');
    } else if (bathStage === 'awaiting_fix' || bathStage === 'done') {
      bathGrad.addColorStop(0, '#0D2129');
      bathGrad.addColorStop(1, '#143340');
    } else if (isCyan) {
      bathGrad.addColorStop(0, '#0C1E30');
      bathGrad.addColorStop(1, '#152F49');
    } else {
      bathGrad.addColorStop(0, '#1B0E10');
      bathGrad.addColorStop(1, '#2B1416');
    }
    ctx.fillStyle = bathGrad;
    ctx.fillRect(0, 0, w, h);

    // Inner tray rim highlight
    ctx.strokeStyle = isCyan ? 'rgba(165,212,246,0.22)' : 'rgba(244,210,192,0.18)';
    ctx.lineWidth = 2;
    ctx.strokeRect(10, 10, w - 20, h - 20);

    // Photographic paper sheet
    const px = 30;
    const py = 18;
    const pw = w - 60;
    const ph = h - 36;

    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.45)';
    ctx.shadowBlur = 12;
    ctx.fillStyle = isCyan ? '#EAF2FA' : '#F4ECE0';
    ctx.fillRect(px, py, pw, ph);
    ctx.restore();

    const ix = px + 12;
    const iy = py + 10;
    const iw = pw - 24;
    const ih = ph - 28;

    const alpha = Math.max(0.04, Math.min(1, progress * 1.12 - overExposeFactor * 0.6));
    ctx.save();
    ctx.beginPath();
    ctx.rect(ix, iy, iw, ih);
    ctx.clip();

    // Base unexposed emulsion tone
    ctx.fillStyle = isCyan ? '#102A43' : '#DFD2BE';
    ctx.fillRect(ix, iy, iw, ih);

    // Draw real AI photo emerging smoothly
    if (loadedImgRef.current) {
      ctx.globalAlpha = alpha;
      ctx.filter = isCyan
        ? 'grayscale(1) contrast(1.15) sepia(1) hue-rotate(174deg) saturate(1.75)'
        : 'sepia(0.28) contrast(1.06)';
      ctx.drawImage(loadedImgRef.current, ix, iy, iw, ih);
      ctx.filter = 'none';
    }
    ctx.restore();

    // Film margin stamp along bottom border
    ctx.save();
    ctx.globalAlpha = Math.max(0.3, alpha);
    ctx.fillStyle = isCyan ? '#143352' : '#6A5342';
    ctx.font = '10px monospace';
    ctx.fillText(
      isCyan ? 'CYANOTYPE · 18.8°C · 1998' : 'LUCKY SHD 100 · 临水巷暗房',
      px + 12,
      py + ph - 6
    );
    ctx.restore();

    // Traveling developer sheen
    ctx.strokeStyle = isCyan ? 'rgba(155, 208, 245, 0.32)' : 'rgba(235, 110, 95, 0.28)';
    ctx.lineWidth = 1.4;
    const rippleY = py + ((beatPhase * ph) % ph);
    ctx.beginPath();
    ctx.moveTo(px + 8, rippleY);
    ctx.quadraticCurveTo(w / 2, rippleY + Math.sin(beatPhase * Math.PI * 2) * 8, px + pw - 8, rippleY);
    ctx.stroke();

    // Expanding concentric ripples from player tray agitations or direct poke
    ripples.forEach((rp) => {
      const age = (now - rp.born) / 900;
      if (age >= 0 && age <= 1) {
        ctx.save();
        ctx.strokeStyle = isCyan
          ? `rgba(170, 222, 255, ${(1 - age) * 0.55 * rp.strength})`
          : `rgba(250, 175, 145, ${(1 - age) * 0.55 * rp.strength})`;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.ellipse(rp.x, rp.y, 18 + age * 120, 12 + age * 80, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    });

    // Overexposure white wash warning
    if (overExposeFactor > 0.05) {
      ctx.fillStyle = `rgba(255,250,242,${Math.min(0.65, overExposeFactor)})`;
      ctx.fillRect(px, py, pw, ph);
    }
  }, [
    heldSeconds,
    beatPhase,
    ripples,
    bathStage,
    stopDelaySec,
    dilution,
    chapter.targetDevelopSeconds,
    isCyan,
  ]);

  // Update held timer while holding develop button
  useEffect(() => {
    if (!isDeveloping) return;
    let active = true;
    const tick = () => {
      if (!active || heldStartRef.current === null) return;
      const elapsed = (performance.now() - heldStartRef.current) / 1000;
      setHeldSeconds(elapsed);
      if (elapsed < 7.2) {
        requestAnimationFrame(tick);
      }
    };
    requestAnimationFrame(tick);
    return () => {
      active = false;
    };
  }, [isDeveloping]);

  const spawnRipple = useCallback((x: number, y: number, strength: number) => {
    const now = performance.now();
    setRipples((prev) => [
      ...prev.filter((r) => now - r.born < 900),
      { born: now, strength, x, y },
    ]);
  }, []);

  const handleAgitate = useCallback(() => {
    if (bathStage !== 'developing') return;
    const distFromCenter = Math.abs(beatPhase - 0.5);
    const hitAccuracy = Math.max(0.25, 1 - distFromCenter * 1.8);
    soundEngine.playTraySlosh(0.9 + hitAccuracy * 0.25);
    spawnRipple(180, 115, hitAccuracy);
    setAgitationHits((c) => c + 1);
    setAgitationAccuracySum((s) => s + hitAccuracy);
  }, [beatPhase, bathStage, spawnRipple]);

  const handleCanvasPoke = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * canvas.width;
    const y = ((e.clientY - rect.top) / rect.height) * canvas.height;
    soundEngine.playTraySlosh(1.05);
    spawnRipple(x, y, 0.9);
  };

  const startDeveloping = useCallback(() => {
    if (isDeveloping || bathStage !== 'developing' || developerStock < 8) return;
    setResult(null);
    setPendingBaseResult(null);
    setHeldSeconds(0);
    setStopDelaySec(0);
    heldStartRef.current = performance.now();
    setIsDeveloping(true);
    soundEngine.playTraySlosh(1.0);
  }, [isDeveloping, bathStage, developerStock]);

  const finishDeveloping = useCallback(() => {
    if (!isDeveloping || heldStartRef.current === null) return;
    const finalSeconds = Math.max(0.4, (performance.now() - heldStartRef.current) / 1000);
    setIsDeveloping(false);
    heldStartRef.current = null;
    setHeldSeconds(finalSeconds);

    const avgAcc =
      agitationHits > 0 ? agitationAccuracySum / agitationHits : 0.45;
    const evaluated = evaluateDarkroomDevelopment({
      tempC,
      targetTempC: chapter.targetTempC,
      agitationHits,
      agitationTargetHits: agitationTarget,
      agitationAccuracy: avgAcc + (dilution === 'fine' ? 0.04 : 0),
      heldSeconds: finalSeconds,
      targetSeconds:
        chapter.targetDevelopSeconds * (dilution === 'fine' ? 1.08 : 1.0),
    });
    setPendingBaseResult(evaluated);
    setLiftedAtMs(performance.now());
    setBathStage('awaiting_stop');
    soundEngine.playTapeClick();
  }, [
    isDeveloping,
    agitationHits,
    agitationAccuracySum,
    tempC,
    dilution,
    chapter.targetTempC,
    chapter.targetDevelopSeconds,
  ]);

  const handleStopBath = useCallback(() => {
    if (bathStage !== 'awaiting_stop') return;
    soundEngine.playTraySlosh(1.15);
    spawnRipple(180, 115, 1.0);
    setBathStage('awaiting_fix');
  }, [bathStage, spawnRipple]);

  const handleFixerBath = useCallback(() => {
    if (bathStage !== 'awaiting_fix' || !pendingBaseResult) return;
    const finalRes = applyStopAndFixBonus(pendingBaseResult, stopDelaySec, true);
    setResult(finalRes);
    setBathStage('done');
    soundEngine.playChime(finalRes.grade === 'B' ? 'silver' : 'warm');
    onDevelopComplete(finalRes);
  }, [bathStage, pendingBaseResult, stopDelaySec, onDevelopComplete]);

  const handleResetTray = () => {
    setResult(null);
    setPendingBaseResult(null);
    setBathStage('developing');
    setHeldSeconds(0);
    setStopDelaySec(0);
    setLiftedAtMs(null);
    setAgitationHits(0);
    setAgitationAccuracySum(0);
  };

  // Keyboard shortcuts: A = Agitate, Space = Hold to Develop, S = Stop Bath, F = Fixer
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (e.key === 'a' || e.key === 'A') {
        handleAgitate();
      } else if (e.code === 'Space' && bathStage === 'developing' && !isDeveloping) {
        e.preventDefault();
        startDeveloping();
      } else if ((e.key === 's' || e.key === 'S') && bathStage === 'awaiting_stop') {
        handleStopBath();
      } else if ((e.key === 'f' || e.key === 'F') && bathStage === 'awaiting_fix') {
        handleFixerBath();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space' && isDeveloping) {
        e.preventDefault();
        finishDeveloping();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [
    handleAgitate,
    bathStage,
    isDeveloping,
    startDeveloping,
    finishDeveloping,
    handleStopBath,
    handleFixerBath,
  ]);

  const effectiveTarget =
    chapter.targetDevelopSeconds * (dilution === 'fine' ? 1.08 : 1.0);
  const contrastRatio = Math.min(
    100,
    Math.round((heldSeconds / effectiveTarget) * 100)
  );

  return (
    <div className="relative flex h-full w-full flex-col overflow-y-auto bg-[#140D0E] text-[#F4EAE2]">
      <img
        src={ASSET_URLS.darkroomBench}
        alt="暗房红灯工作台"
        referrerPolicy="no-referrer"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-22"
      />

      <div className="relative z-10 mx-auto flex w-full max-w-5xl flex-1 flex-col justify-center gap-5 p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="font-meter text-xs text-rose-300/85">
              {chapter.theme.filmStock} · {isCyan ? '蓝晒冷水显影' : '银盐三浴（显影 → 停显 → 定影）'} · 推荐时长{' '}
              {effectiveTarget.toFixed(1)}s
            </p>
            <h2 className="font-editorial text-xl font-bold sm:text-2xl">
              显影盘 · 《{chapter.photoTitle}》
            </h2>
          </div>
          {priorGrade && (
            <span className="font-meter text-xs text-amber-200">
              历史最佳评级：{priorGrade}
            </span>
          )}
        </div>

        {/* Live Chapter Contextual Darkroom Whisper */}
        <div
          className="rounded border px-3.5 py-2 font-editorial text-xs text-rose-100/90"
          style={{
            borderColor: `${chapter.theme.accentHex}55`,
            backgroundColor: 'rgba(28, 16, 18, 0.78)',
          }}
        >
          <span className="font-semibold text-amber-200">暗房低语 · </span>
          {bathStage === 'developing' && chapter.darkroomCue.developing}
          {bathStage === 'awaiting_stop' && chapter.darkroomCue.stopBath}
          {(bathStage === 'awaiting_fix' || bathStage === 'done') &&
            chapter.darkroomCue.fixed}
        </div>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Left: Live Photographic Tray Canvas */}
          <div className="lg:col-span-7 flex flex-col items-center justify-center rounded-lg border border-rose-200/15 bg-[#1B1012]/90 p-4">
            <canvas
              ref={canvasRef}
              width={360}
              height={240}
              onPointerDown={handleCanvasPoke}
              data-testid="darkroom-tray-canvas"
              className="w-full max-w-[430px] cursor-pointer rounded border border-rose-300/20 shadow-inner"
            />
            <div className="mt-2 text-[11px] text-rose-200/70">
              轻触药盘液面可激起显影波纹 · 起盘后需及时转入停显与定影液
            </div>
            <div className="mt-2 flex w-full max-w-[430px] items-center justify-between text-xs text-rose-100/80">
              <span className="font-meter">
                已显影时间：{heldSeconds.toFixed(1)}s
              </span>
              <span className="font-meter">
                反差峰值：{contrastRatio}%{contrastRatio > 108 ? '（将过曝！）' : ''}
              </span>
            </div>
          </div>

          {/* Right: 3-Bath Physical Controls */}
          <div className="lg:col-span-5 flex flex-col justify-between gap-3.5 rounded-lg border border-rose-200/15 bg-[#1B1012]/92 p-5">
            {/* 1. Formula Dilution + Temperature */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-rose-100">1. 配液稀释与温度</span>
                <span className="font-meter text-amber-300">
                  {tempC.toFixed(1)}℃（目标 {chapter.targetTempC.toFixed(1)}℃）
                </span>
              </div>
              <div className="flex gap-2">
                {[
                  { id: 'standard' as const, label: 'D-76 标准 1:1' },
                  { id: 'fine' as const, label: '微粒慢显 1:3' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={bathStage !== 'developing' || isDeveloping}
                    onClick={() => {
                      soundEngine.playTapeClick();
                      setDilution(opt.id);
                    }}
                    className={`flex-1 cursor-pointer rounded border px-2 py-1 text-[11px] transition-colors ${
                      dilution === opt.id
                        ? 'border-amber-300/70 bg-amber-400/20 text-amber-200'
                        : 'border-rose-200/20 bg-black/30 text-rose-200/70'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
              <input
                id="temp-slider"
                type="range"
                min={18}
                max={24}
                step={0.1}
                value={tempC}
                disabled={bathStage !== 'developing' || isDeveloping}
                onChange={(e) => setTempC(parseFloat(e.target.value))}
                className="w-full accent-[#C86D51] cursor-pointer"
              />
            </div>

            {/* 2. Agitation Rhythm */}
            <div>
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-rose-100">
                  2. 摇晃药盘节拍 [A]
                </span>
                <span className="font-meter text-amber-200">
                  {agitationHits}/{agitationTarget} 次
                </span>
              </div>
              <div className="mt-1.5 relative h-3 w-full overflow-hidden rounded bg-black/50">
                <div
                  className="absolute inset-y-0 left-[38%] w-[24%] border-x border-emerald-400/50 bg-emerald-500/30"
                  aria-hidden="true"
                />
                <div
                  className="absolute top-0 bottom-0 w-2 rounded bg-amber-300"
                  style={{ left: `calc(${Math.round(beatPhase * 100)}% - 4px)` }}
                />
              </div>
              <button
                type="button"
                onClick={handleAgitate}
                disabled={bathStage !== 'developing'}
                className="mt-2 min-h-[38px] w-full cursor-pointer rounded border border-rose-200/25 bg-rose-950/60 px-3 py-1.5 text-xs font-medium text-rose-100 transition-colors hover:bg-rose-900/70 disabled:opacity-45"
              >
                随节拍轻晃药盘（点击或按 A 键）
              </button>
            </div>

            {/* 3. Three-Bath Sequence */}
            <div>
              <div className="text-xs font-medium text-rose-100">
                3. 三浴操作（显影 → 停显 → 定影）
              </div>

              {bathStage === 'developing' && (
                <button
                  type="button"
                  onPointerDown={startDeveloping}
                  onPointerUp={finishDeveloping}
                  onPointerLeave={() => {
                    if (isDeveloping) finishDeveloping();
                  }}
                  disabled={developerStock < 8}
                  className={`mt-2 min-h-[46px] w-full cursor-pointer rounded-md px-4 py-2.5 text-sm font-semibold transition-transform active:scale-[0.98] ${
                    isDeveloping
                      ? 'bg-amber-500 text-stone-950 shadow-lg'
                      : 'bg-[#C86D51] text-[#FDF8F2] hover:bg-[#B45B40]'
                  }`}
                >
                  {isDeveloping
                    ? '显影中……松开起盘！'
                    : '长按浸入显影液（或按住 Space）'}
                </button>
              )}

              {bathStage === 'awaiting_stop' && (
                <div className="mt-2 rounded border border-amber-300/40 bg-amber-950/40 p-3">
                  <div className="flex items-center justify-between text-xs text-amber-200">
                    <span>余液仍在微反应（已流逝 {stopDelaySec.toFixed(1)}s）</span>
                    <span className="font-meter">4s 内停显最佳</span>
                  </div>
                  <button
                    type="button"
                    onClick={handleStopBath}
                    className="mt-2 min-h-[42px] w-full cursor-pointer rounded bg-amber-500 px-3 py-2 text-xs font-bold text-stone-950 hover:bg-amber-400"
                  >
                    投入 5% 冰醋酸停显液 [S]
                  </button>
                </div>
              )}

              {bathStage === 'awaiting_fix' && (
                <div className="mt-2 rounded border border-sky-300/40 bg-sky-950/40 p-3">
                  <div className="text-xs text-sky-200">
                    停显完成，最后用定影液冲洗残余银盐以永久定格影像：
                  </div>
                  <button
                    type="button"
                    onClick={handleFixerBath}
                    className="mt-2 min-h-[42px] w-full cursor-pointer rounded bg-[#5B7A6D] px-3 py-2 text-xs font-bold text-white hover:bg-[#4B685C]"
                  >
                    流水定影并风干评级 [F]
                  </button>
                </div>
              )}

              {bathStage === 'done' && result && (
                <div className="mt-2 rounded-md border border-amber-300/30 bg-black/40 p-3">
                  <div className="flex items-center justify-between">
                    <span className="font-editorial text-base font-bold text-amber-300">
                      显影评级：{result.grade}（{result.score} 分）
                    </span>
                    <span className="font-meter text-xs text-emerald-300">
                      +{result.silverSaltEarned} 银盐 · +{result.paperEarned} 相纸
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-rose-100/85">
                    {result.feedback}
                  </p>
                  <div className="mt-3 flex gap-2">
                    <button
                      type="button"
                      onClick={handleResetTray}
                      className="flex-1 cursor-pointer rounded border border-rose-200/25 px-3 py-2 text-xs text-rose-100 hover:bg-white/10 whitespace-nowrap"
                    >
                      再洗一次
                    </button>
                    <button
                      type="button"
                      onClick={onProceedTo3DOrNegative}
                      className="flex-1 cursor-pointer rounded bg-[#5B7A6D] px-3 py-2 text-xs font-semibold text-white hover:bg-[#4B685C] whitespace-nowrap"
                    >
                      进入底片修片 →
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
