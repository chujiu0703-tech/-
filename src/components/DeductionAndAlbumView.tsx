import React, { useState } from 'react';
import { soundEngine } from '../game/audio';
import { evaluateDeductionChain } from '../game/rules';
import type { ChapterData, ChapterProgress, DiaryEntry } from '../game/types';
import { PhotoPlateArtwork } from './PhotoPlateArtwork';

interface DeductionAndAlbumViewProps {
  chapter: ChapterData;
  restored: boolean;
  deduced: boolean;
  wrongDeductions: number;
  albumPlaced: boolean;
  endingChoice?: ChapterProgress['endingChoice'];
  diaryEntry?: DiaryEntry;
  onRecordWrongDeduction: (count: number) => void;
  onSolvedDeduction: () => void;
  onOpenDiary: () => void;
  onPlaceInAlbum: (endingChoice?: ChapterProgress['endingChoice']) => void;
}

export const DeductionAndAlbumView: React.FC<DeductionAndAlbumViewProps> = ({
  chapter,
  restored,
  deduced,
  wrongDeductions,
  albumPlaced,
  endingChoice,
  diaryEntry,
  onRecordWrongDeduction,
  onSolvedDeduction,
  onOpenDiary,
  onPlaceInAlbum,
}) => {
  const [selectedKeyEvidence, setSelectedKeyEvidence] = useState<string>(() =>
    deduced
      ? chapter.keyEvidenceOptions.find((o) => o.isCorrect)?.id ?? ''
      : ''
  );
  const [keyEvidenceMsg, setKeyEvidenceMsg] = useState<string>('');
  const [causeId, setCauseId] = useState<string>(
    deduced ? chapter.solution.causeId : ''
  );
  const [momentId, setMomentId] = useState<string>(
    deduced ? chapter.solution.momentId : ''
  );
  const [truthId, setTruthId] = useState<string>(
    deduced ? chapter.solution.truthId : ''
  );
  const [pickedEnding, setPickedEnding] = useState<
    NonNullable<ChapterProgress['endingChoice']>
  >(endingChoice ?? 'step_into_spring');
  const [feedback, setFeedback] = useState<string>(
    deduced
      ? '因果链已清晰显影。现在可以把修好的照片放进相册了。'
      : '先钉入核心现场物证，再从下方线索中选择“前因 · 瞬间 · 真相”连成完整因果链。'
  );
  const [softBlur, setSoftBlur] = useState(false);

  React.useEffect(() => {
    setSelectedKeyEvidence(
      deduced
        ? chapter.keyEvidenceOptions.find((o) => o.isCorrect)?.id ?? ''
        : ''
    );
    setKeyEvidenceMsg('');
    setCauseId(deduced ? chapter.solution.causeId : '');
    setMomentId(deduced ? chapter.solution.momentId : '');
    setTruthId(deduced ? chapter.solution.truthId : '');
    setSoftBlur(false);
    setFeedback(
      deduced
        ? '因果链已清晰显影。现在可以把修好的照片放进相册了。'
        : '先钉入核心现场物证，再从下方线索中选择“前因 · 瞬间 · 真相”连成完整因果链。'
    );
  }, [chapter.id, deduced, chapter.solution, chapter.keyEvidenceOptions]);

  const causes = chapter.evidenceCards.filter((c) => c.kind === 'cause');
  const moments = chapter.evidenceCards.filter((c) => c.kind === 'moment');
  const truths = chapter.evidenceCards.filter((c) => c.kind === 'truth');

  const keyEvidenceConfirmed = Boolean(
    chapter.keyEvidenceOptions.find(
      (o) => o.id === selectedKeyEvidence && o.isCorrect
    )
  );

  const handleVerify = () => {
    if (!keyEvidenceConfirmed) {
      soundEngine.playChime('softError');
      setFeedback('请先在上方挑选出真正支撑本案的核心现场物证。');
      return;
    }

    const res = evaluateDeductionChain(
      { causeId, momentId, truthId },
      chapter.solution,
      wrongDeductions
    );
    setFeedback(res.message);

    if (res.solved) {
      setSoftBlur(false);
      soundEngine.playChime('warm');
      onSolvedDeduction();
    } else {
      setSoftBlur(true);
      soundEngine.playChime('softError');
      if (res.wrongCount !== wrongDeductions) {
        onRecordWrongDeduction(res.wrongCount);
      }
      window.setTimeout(() => setSoftBlur(false), 950);
    }
  };

  const showHint = !deduced && wrongDeductions >= 2;
  const isFinalChapter = chapter.id === 6;

  return (
    <div className="relative flex h-full w-full flex-col overflow-y-auto bg-[#F3ECE0] text-[#2C221C]">
      <div className="mx-auto grid w-full max-w-6xl flex-1 grid-cols-1 gap-6 p-4 sm:p-6 lg:grid-cols-12">
        {/* Left: Two-Stage Gentle Evidence Deduction Board */}
        <section className="lg:col-span-7 flex flex-col justify-between rounded-lg border border-[#3B2E26]/15 bg-[#FAF5EC] p-5 shadow-sm">
          <div>
            <div className="flex items-center justify-between text-xs text-[#7D6655]">
              <span>心证推理板 · 物证交叉核验</span>
              <span className="font-meter">
                {deduced ? '因果已明' : `试错 ${wrongDeductions} 次（无惩罚）`}
              </span>
            </div>
            <h2 className="mt-1 font-editorial text-xl font-bold">
              还原《{chapter.photoTitle}》背后的那一秒
            </h2>

            {/* Stage 1: Anchor Key Physical Evidence */}
            <div className="mt-3 rounded-md border border-[#8C3B2B]/25 bg-[#F4E9D7] p-3">
              <div className="text-xs font-semibold text-[#6F4C37]">
                第一步 · {chapter.keyEvidencePrompt}
              </div>
              <div className="mt-2 flex flex-wrap gap-2">
                {chapter.keyEvidenceOptions.map((opt) => {
                  const chosen = selectedKeyEvidence === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={deduced}
                      onClick={() => {
                        soundEngine.playTapeClick();
                        setSelectedKeyEvidence(opt.id);
                        if (opt.isCorrect) {
                          setKeyEvidenceMsg('✓ 核心物证已钉牢，现在可以连线下方因果。');
                        } else {
                          setKeyEvidenceMsg('这件线索与矛盾核心无关，再换一枚试试。');
                        }
                      }}
                      className={`cursor-pointer rounded border px-2.5 py-1.5 text-xs transition-colors ${
                        chosen && opt.isCorrect
                          ? 'border-[#5B7A6D] bg-[#5B7A6D] text-white'
                          : chosen
                            ? 'border-amber-700/50 bg-amber-100 text-amber-950'
                            : 'border-[#3B2E26]/20 bg-[#FAF5EC] text-[#3E2E24] hover:bg-[#EBE0CE]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
              {keyEvidenceMsg && (
                <p className="mt-1.5 text-[11px] text-[#6A4C37]">{keyEvidenceMsg}</p>
              )}
            </div>

            {/* Visual Red-Thread Causal Chain Indicator */}
            <div className="mt-3 flex items-center justify-between rounded-md border border-[#8C3B2B]/20 bg-[#F3E9D8] px-3 py-2 text-[11px] text-[#5C4636]">
              <span className={causeId ? 'font-semibold text-[#8C3B2B]' : ''}>
                ● 起因{causeId ? '已钉' : '待选'}
              </span>
              <span
                className={`mx-2 h-0.5 flex-1 transition-colors ${
                  causeId && momentId ? 'bg-[#C86D51]' : 'bg-[#3B2E26]/15'
                }`}
              />
              <span className={momentId ? 'font-semibold text-[#8C3B2B]' : ''}>
                ● 瞬间{momentId ? '已钉' : '待选'}
              </span>
              <span
                className={`mx-2 h-0.5 flex-1 transition-colors ${
                  momentId && truthId ? 'bg-[#C86D51]' : 'bg-[#3B2E26]/15'
                }`}
              />
              <span className={truthId ? 'font-semibold text-[#8C3B2B]' : ''}>
                ● 真相{truthId ? '已钉' : '待选'}
              </span>
            </div>

            {/* Stage 2: 3-slot Causal Chain */}
            <div
              className={`mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3 transition-all duration-300 ${
                softBlur ? 'opacity-65 grayscale blur-[1.5px]' : ''
              }`}
            >
              {[
                { label: '一 · 起因', list: causes, value: causeId, setter: setCauseId },
                { label: '二 · 瞬间', list: moments, value: momentId, setter: setMomentId },
                { label: '三 · 真相', list: truths, value: truthId, setter: setTruthId },
              ].map((col) => (
                <div
                  key={col.label}
                  className="rounded-md border border-[#3B2E26]/15 bg-[#F1E8D9] p-3"
                >
                  <div className="text-xs font-semibold text-[#695241]">
                    {col.label}
                  </div>
                  <div className="mt-2 space-y-2">
                    {col.list.map((card) => {
                      const picked = col.value === card.id;
                      return (
                        <button
                          key={card.id}
                          type="button"
                          disabled={deduced}
                          onClick={() => {
                            soundEngine.playTapeClick();
                            col.setter(card.id);
                          }}
                          className={`w-full cursor-pointer rounded border p-2.5 text-left transition-colors ${
                            picked
                              ? 'border-[#C86D51] bg-[#C86D51] text-[#FDF8F2]'
                              : 'border-[#3B2E26]/15 bg-[#FAF5EC] text-[#2C221C] hover:bg-[#EAE0CE]'
                          }`}
                        >
                          <div className="text-xs font-semibold">{card.label}</div>
                          <div
                            className={`mt-1 text-[11px] leading-snug ${
                              picked ? 'text-amber-50/90' : 'text-[#6D5A4B]'
                            }`}
                          >
                            {card.caption}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>

            {/* Feedback & Grandma's Gentle Hint */}
            <div className="mt-4 rounded-md border border-[#3B2E26]/15 bg-[#EFE6D7] p-3.5 text-xs leading-relaxed text-[#4A3A2E]">
              <p>{feedback}</p>
              {showHint && (
                <p className="mt-2 border-t border-[#3B2E26]/15 pt-2 font-editorial text-[#8C3B2B]">
                  外婆的提醒：{chapter.grandmaHint}
                </p>
              )}
            </div>
          </div>

          {!deduced && (
            <div className="mt-4 flex justify-end">
              <button
                type="button"
                onClick={handleVerify}
                className="cursor-pointer rounded-md bg-[#2C221C] px-6 py-2.5 text-sm font-semibold text-[#F7F1E6] hover:bg-[#3F3129] whitespace-nowrap"
              >
                核对心证连线
              </button>
            </div>
          )}
        </section>

        {/* Right: Photo Placement Ceremony + Final Chapter Dual Ending + Diary */}
        <section className="lg:col-span-5 flex flex-col justify-between rounded-lg border border-[#3B2E26]/15 bg-[#FAF5EC] p-5 shadow-sm">
          <div>
            <div className="flex items-center justify-between text-xs text-[#7D6655]">
              <span>相册归位 · 仪式收束</span>
              <span>{albumPlaced ? '已收录相册' : '等待归位'}</span>
            </div>
            <h2 className="mt-1 font-editorial text-xl font-bold">
              《{chapter.photoTitle}》
            </h2>

            <div className="mt-4 rounded-md border border-[#3B2E26]/20 bg-[#EAE0CE] p-4">
              <PhotoPlateArtwork
                motif={chapter.photoMotif}
                photoUrl={chapter.photoUrl}
                developMethod={chapter.developMethod}
                clarity={restored ? 1 : 0.65}
              />
              <p className="mt-3 text-center font-editorial text-xs text-[#544337]">
                {deduced
                  ? chapter.photoCaption
                  : '完成左侧“物证核验与心证连线”后，照片背后的故事便会彻底落定。'}
              </p>
            </div>

            {/* Darkroom Diary Margin Note Card */}
            <div className="mt-4 rounded-md border border-[#8A6D53]/30 bg-[#F4EAD7] p-3.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#6F5540]">
                  暗房日记 · 相册侧记
                </span>
                <button
                  type="button"
                  onClick={onOpenDiary}
                  className="cursor-pointer text-xs font-medium text-[#8C3B2B] underline-offset-2 hover:underline"
                >
                  {diaryEntry ? '修改手记' : '写一条日记'}
                </button>
              </div>
              <p className="mt-1.5 font-editorial text-xs leading-relaxed text-[#382A1F]">
                {diaryEntry
                  ? diaryEntry.marginNote
                  : '修片完成后，不妨在暗房日记选一个心情标签，替这张相片留一段手写侧记。'}
              </p>
            </div>

            {deduced && (
              <div className="mt-3 space-y-1.5 rounded border border-[#5B7A6D]/30 bg-[#5B7A6D]/10 p-3 text-xs text-[#2B463B]">
                {chapter.closingNarration.map((line) => (
                  <p key={line.id} className="font-editorial leading-relaxed">
                    <strong>{line.speaker}：</strong>
                    {line.text}
                  </p>
                ))}
              </div>
            )}

            {/* Chapter 6 Dual Finale Choice */}
            {isFinalChapter && deduced && !albumPlaced && (
              <div className="mt-3 rounded-md border border-[#8C3B2B]/30 bg-[#F4E6D3] p-3">
                <div className="text-xs font-semibold text-[#6E3524]">
                  终章抉择 · 决定自己的定影去向
                </div>
                <div className="mt-2 grid grid-cols-1 gap-2">
                  {[
                    {
                      id: 'step_into_spring' as const,
                      title: '结局 A · 把自己洗出相纸，走向1999年的春天',
                      desc: '离开永远停留在1998的暗房，带着外婆的祝福成为被大家温柔记住的普通人。',
                    },
                    {
                      id: 'stay_in_darkroom' as const,
                      title: '结局 B · 永远留在暗房红灯里，替下一位迷路人显影',
                      desc: '接过外婆的位置守住临水巷铜铃木门，让每个带着遗憾而来的人都能拿回完整昨天。',
                    },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        soundEngine.playTapeClick();
                        setPickedEnding(opt.id);
                      }}
                      className={`cursor-pointer rounded border p-2.5 text-left transition-colors ${
                        pickedEnding === opt.id
                          ? 'border-[#8C3B2B] bg-[#8C3B2B] text-[#FDF8F2]'
                          : 'border-[#3B2E26]/20 bg-[#FAF5EC] text-[#3E2D20]'
                      }`}
                    >
                      <div className="text-xs font-semibold">{opt.title}</div>
                      <div
                        className={`mt-0.5 text-[11px] ${
                          pickedEnding === opt.id ? 'text-amber-100' : 'text-[#6D5A4B]'
                        }`}
                      >
                        {opt.desc}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="mt-5">
            <button
              type="button"
              disabled={!deduced || albumPlaced}
              onClick={() => {
                soundEngine.playShutter();
                onPlaceInAlbum(isFinalChapter ? pickedEnding : undefined);
              }}
              className="w-full cursor-pointer rounded-md bg-[#C86D51] px-5 py-3 text-sm font-semibold text-[#FDF8F2] transition-colors hover:bg-[#B45B40] disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap"
            >
              {albumPlaced
                ? '已放入银盐相册 ✓'
                : deduced
                  ? isFinalChapter
                    ? '定影终章并合上相册'
                    : '将照片归入相册（完成本章）'
                  : '请先完成左侧心证推理'}
            </button>
          </div>
        </section>
      </div>
    </div>
  );
};
