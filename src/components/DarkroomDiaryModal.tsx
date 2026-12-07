import React, { useState } from 'react';
import { EMOTION_TAGS, generateAlbumMarginNote } from '../game/rules';
import { soundEngine } from '../game/audio';
import type { ChapterData, DiaryEntry, EmotionTag } from '../game/types';

interface DarkroomDiaryModalProps {
  open: boolean;
  chapter: ChapterData;
  existingEntry?: DiaryEntry;
  onSaveEntry: (entry: DiaryEntry) => void;
  onClose: () => void;
}

export const DarkroomDiaryModal: React.FC<DarkroomDiaryModalProps> = ({
  open,
  chapter,
  existingEntry,
  onSaveEntry,
  onClose,
}) => {
  const [emotion, setEmotion] = useState<EmotionTag>(
    existingEntry?.emotion ?? '温柔'
  );
  const [note, setNote] = useState(existingEntry?.note ?? '');

  React.useEffect(() => {
    if (open) {
      setEmotion(existingEntry?.emotion ?? '温柔');
      setNote(existingEntry?.note ?? '');
    }
  }, [open, existingEntry]);

  if (!open) return null;

  const previewMargin = generateAlbumMarginNote(chapter.id, emotion, note);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    soundEngine.playChime('warm');
    onSaveEntry({
      chapterId: chapter.id,
      emotion,
      note: note.trim(),
      marginNote: previewMargin,
      createdAtLabel: chapter.solarTerm,
    });
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="暗房日记"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/72 p-4"
    >
      <form
        onSubmit={handleSave}
        className="diary-paper relative w-full max-w-xl rounded-md border border-[#8A6D53]/40 p-6 pl-14 text-[#2C221C]"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="font-meter text-xs text-[#7E624A]">
              暗房日记 · {chapter.solarTerm}
            </p>
            <h2 className="mt-0.5 font-editorial text-2xl font-bold">
              《{chapter.photoTitle}》修片手记
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded px-2 py-1 text-xs text-[#6E5644] hover:bg-black/10"
          >
            先合上
          </button>
        </div>

        {/* Emotion Tag Selector */}
        <div className="mt-5">
          <div className="text-xs font-semibold text-[#5E4735]">
            此刻的心情标签
          </div>
          <div className="mt-2 flex flex-wrap gap-2">
            {EMOTION_TAGS.map((tag) => {
              const active = emotion === tag;
              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() => {
                    soundEngine.playTapeClick();
                    setEmotion(tag);
                  }}
                  className={`cursor-pointer rounded border px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                    active
                      ? 'border-[#8C3B2B] bg-[#8C3B2B] text-[#FDF8F2]'
                      : 'border-[#7E624A]/35 bg-[#EFE2CC]/70 text-[#4A382A] hover:bg-[#E7D5B7]'
                  }`}
                >
                  {tag}
                </button>
              );
            })}
          </div>
        </div>

        {/* Handwritten Note Input */}
        <div className="mt-4">
          <label
            htmlFor="diary-note-input"
            className="block text-xs font-semibold text-[#5E4735]"
          >
            写给相纸背后的一句话（选填）
          </label>
          <textarea
            id="diary-note-input"
            rows={3}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="例如：原来站在镜头外面的人，心里也是暖的……"
            className="mt-1.5 w-full rounded border border-[#7E624A]/35 bg-[#FBF6EC]/80 p-3 font-editorial text-sm text-[#2C221C] placeholder:text-[#9A8470] focus:border-[#8C3B2B] focus:outline-none"
          />
        </div>

        {/* Generated Album Margin Note Preview */}
        <div className="mt-4 rounded border border-[#7E624A]/30 bg-[#EAE0CC]/75 p-3">
          <div className="text-[11px] font-semibold text-[#6F5540]">
            将生成的相册侧记预览：
          </div>
          <p className="mt-1 font-editorial text-xs leading-relaxed text-[#382A1F]">
            {previewMargin}
          </p>
        </div>

        <div className="mt-5 flex justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded border border-[#7E624A]/35 px-4 py-2 text-xs font-medium text-[#544031] hover:bg-black/5 whitespace-nowrap"
          >
            稍后再写
          </button>
          <button
            type="submit"
            className="cursor-pointer rounded bg-[#8C3B2B] px-5 py-2 text-xs font-semibold text-[#FDF8F2] hover:bg-[#752F21] whitespace-nowrap"
          >
            落笔定影 · 生成相册侧记
          </button>
        </div>
      </form>
    </div>
  );
};
