import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  FileText,
  Film,
  Sparkles,
  Trash2,
  Unlock,
  X,
} from 'lucide-react';
import type { GradeValue, ReviewTarget, SubmissionEntry } from '../types/portal';
import {
  QUICK_REMARKS,
  calcSuggestedGrade,
  formatDateTime,
  isEvaluated,
} from '../data/curriculum';
import type { PreviewTarget } from './DocumentPreviewModal';

interface ReviewDrawerProps {
  target: ReviewTarget | null;
  evaluatorName: string;
  onClose: () => void;
  onSaveEvaluation: (
    uid: string,
    taskId: string,
    patch: Partial<SubmissionEntry>,
    goNext?: boolean
  ) => void;
  onUnlockSubmission: (uid: string, taskId: string) => void;
  onClearEvaluation: (uid: string, taskId: string) => void;
  onPreview: (target: PreviewTarget) => void;
  onToast: (msg: string) => void;
}

export const ReviewDrawer: React.FC<ReviewDrawerProps> = ({
  target,
  evaluatorName,
  onClose,
  onSaveEvaluation,
  onUnlockSubmission,
  onClearEvaluation,
  onPreview,
  onToast,
}) => {
  const [marks, setMarks] = useState<string>('');
  const [grade, setGrade] = useState<GradeValue>('');
  const [remarks, setRemarks] = useState<string>('');
  const [confirmClear, setConfirmClear] = useState(false);

  useEffect(() => {
    if (!target) return;
    setMarks(
      target.s.marks !== null && target.s.marks !== undefined ? String(target.s.marks) : ''
    );
    setGrade(target.s.grade || '');
    setRemarks(target.s.fb || '');
    setConfirmClear(false);
  }, [target]);

  useEffect(() => {
    if (!target) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [target, onClose]);

  if (!target) return null;

  const { u, d, t, s } = target;
  const max = t.max;
  const isU = grade === 'U';
  const evaluated = isEvaluated(s);

  const handleGradeChange = (val: GradeValue) => {
    setGrade(val);
    if (val === 'U') {
      setMarks('0');
    }
  };

  const handleSuggestGrade = () => {
    if (marks.trim() === '') {
      onToast('Enter marks first to suggest a grade.');
      return;
    }
    const num = Number(marks);
    if (Number.isNaN(num) || num < 0 || num > max) {
      onToast(`Marks must be between 0 and ${max}.`);
      return;
    }
    const sug = calcSuggestedGrade(num, max);
    setGrade(sug);
    onToast(`Suggested grade: ${sug}`);
  };

  const handleSave = (goNext = false) => {
    if (!isU && marks.trim() === '') {
      onToast('Enter marks (or select grade U).');
      return;
    }
    const num = isU ? 0 : Number(marks);
    if (!isU && (Number.isNaN(num) || num < 0 || num > max)) {
      onToast(`Marks must be between 0 and ${max}.`);
      return;
    }
    if (!isU && !grade) {
      onToast('Select a grade (or use Suggest grade).');
      return;
    }

    onSaveEvaluation(
      u,
      t.id,
      {
        grade,
        marks: num,
        fb: remarks.trim(),
        evAt: new Date().toISOString(),
        evBy: evaluatorName || t.g,
      },
      goNext
    );
  };

  return (
    <div
      className="fixed inset-0 z-40 flex justify-end bg-zinc-950/50 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Review submission"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl h-full bg-white dark:bg-zinc-900 border-l border-zinc-200 dark:border-zinc-800 shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 px-6 py-5 border-b border-zinc-200 dark:border-zinc-800">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs font-medium text-zinc-500 dark:text-zinc-400">
              <span className="font-mono font-semibold text-rose-600 dark:text-rose-400">
                {t.no}
              </span>
              <span aria-hidden="true">·</span>
              <span>{t.k}</span>
              {d.adm && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono">{d.adm}</span>
                </>
              )}
            </div>
            <h3 className="mt-1 font-display text-lg font-bold tracking-tight truncate">
              {d.name}
            </h3>
            <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400 line-clamp-2">
              {t.n}
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-zinc-500 dark:text-zinc-400 tabular-nums">
              <span>Guide: {t.g}</span>
              <span aria-hidden="true">·</span>
              <span>Submitted {formatDateTime(s.at)}</span>
              {s.late && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-semibold text-amber-600 dark:text-amber-400">
                    Late
                  </span>
                </>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close review drawer"
            className="h-8 w-8 shrink-0 inline-flex items-center justify-center rounded-lg text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          {/* Status banner & attachments */}
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-zinc-100 dark:border-zinc-800">
            <div className="flex items-center gap-2 text-xs font-medium">
              {evaluated ? (
                <span className="inline-flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400">
                  <CheckCircle2 className="h-4 w-4" />
                  Evaluated{s.evAt ? ` · ${formatDateTime(s.evAt)}` : ''}
                </span>
              ) : (
                <span className="text-amber-700 dark:text-amber-400 font-semibold">
                  Not evaluated yet
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  onPreview({
                    mode: 'pdf',
                    studentName: d.name,
                    adm: d.adm,
                    batch: d.batch,
                    task: t,
                    submission: s,
                  })
                }
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 hover:bg-zinc-800 dark:hover:bg-zinc-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <FileText className="h-3.5 w-3.5" />
                Open PDF
              </button>

              {s.video && (
                <button
                  type="button"
                  onClick={() =>
                    onPreview({
                      mode: 'video',
                      studentName: d.name,
                      adm: d.adm,
                      batch: d.batch,
                      task: t,
                      submission: s,
                    })
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Film className="h-3.5 w-3.5" />
                  View video
                </button>
              )}
            </div>
          </div>

          {/* Marks & Grade inputs */}
          <div className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1.5">
                  Marks (out of {max})
                </label>
                <input
                  type="number"
                  min={0}
                  max={max}
                  step={0.5}
                  disabled={isU}
                  value={isU ? '0' : marks}
                  onChange={(e) => setMarks(e.target.value)}
                  placeholder={`0 – ${max}`}
                  className="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 px-3 py-2 text-sm font-mono tabular-nums disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-rose-500/30 focus:border-rose-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1.5">
                  Grade
                </label>
                <select
                  value={grade}
                  onChange={(e) => handleGradeChange(e.target.value as GradeValue)}
                  className="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500/30 focus:border-rose-500"
                >
                  <option value="">— select —</option>
                  <option value="A+">A+ (90%+)</option>
                  <option value="A">A (80–89%)</option>
                  <option value="B">B (70–79%)</option>
                  <option value="C">C (60–69%)</option>
                  <option value="D">D (&lt;60%)</option>
                  <option value="U">U (plagiarism, marks 0)</option>
                </select>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                disabled={isU}
                onClick={handleSuggestGrade}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-50 dark:hover:bg-zinc-800 disabled:opacity-45 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Sparkles className="h-3.5 w-3.5 text-amber-500" />
                Suggest grade from marks
              </button>
              <span className="text-xs text-zinc-500 dark:text-zinc-400">
                90/80/70/60% cut-offs (editable)
              </span>
            </div>
          </div>

          {/* Quick Remarks & Textarea */}
          <div className="space-y-2.5">
            <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400">
              Remarks for trainee
            </label>
            <div className="flex flex-wrap gap-1.5">
              {QUICK_REMARKS.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() =>
                    setRemarks((prev) =>
                      prev.trim() ? `${prev.trim()}. ${chip}` : chip
                    )
                  }
                  className="px-2.5 py-1 text-xs rounded-md border border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
                >
                  + {chip}
                </button>
              ))}
            </div>
            <textarea
              rows={4}
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="Write constructive feedback for the student…"
              className="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 px-3 py-2.5 text-sm leading-relaxed focus:outline-none focus:ring-2 focus:ring-rose-500/30 focus:border-rose-500"
            />
          </div>
        </div>

        {/* Footer Actions */}
        <div className="px-6 py-4 border-t border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950/60 flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => handleSave(false)}
              className="px-4 py-2 text-xs font-semibold rounded-lg bg-rose-600 hover:bg-rose-700 text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Save evaluation
            </button>
            <button
              type="button"
              onClick={() => handleSave(true)}
              className="px-3.5 py-2 text-xs font-medium rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Save &amp; next task
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onUnlockSubmission(u, t.id)}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Unlock className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
              Allow re-submission
            </button>

            {evaluated && (
              <button
                type="button"
                onClick={() => {
                  if (!confirmClear) {
                    setConfirmClear(true);
                    return;
                  }
                  onClearEvaluation(u, t.id);
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  confirmClear
                    ? 'border-red-500 bg-red-600 text-white hover:bg-red-700'
                    : 'border-zinc-200 dark:border-zinc-700 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30'
                }`}
              >
                <Trash2 className="h-3.5 w-3.5" />
                {confirmClear ? 'Tap again to clear' : 'Clear'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
