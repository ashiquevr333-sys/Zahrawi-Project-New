import React, { useEffect } from 'react';
import { Award, Download, GraduationCap, Printer, X } from 'lucide-react';
import type { StudentRecord, TaskItem } from '../types/portal';
import {
  calcSuggestedGrade,
  formatShortDate,
  getTaskStatus,
  isEvaluated,
} from '../data/curriculum';
import { StatusLabel } from './StatusLabel';

interface TranscriptModalProps {
  student: StudentRecord | null;
  tasks: TaskItem[];
  onClose: () => void;
}

export const TranscriptModal: React.FC<TranscriptModalProps> = ({
  student,
  tasks,
  onClose,
}) => {
  useEffect(() => {
    if (!student) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [student, onClose]);

  if (!student) return null;

  const tk = student.tasks || {};
  const submitted = tasks.filter((t) => Boolean(tk[t.id]));
  const evaluated = submitted.filter((t) => isEvaluated(tk[t.id]));

  const earnedMarks = evaluated.reduce((sum, t) => {
    const m = tk[t.id]?.marks;
    return sum + (m !== null && m !== undefined ? Number(m) : 0);
  }, 0);
  const evaluatedMax = evaluated.reduce((sum, t) => sum + t.max, 0);
  const totalMax = tasks.reduce((sum, t) => sum + t.max, 0) || 1;
  const evalPct = evaluatedMax > 0 ? Math.round((earnedMarks / evaluatedMax) * 100) : 0;
  const overallPct = Math.round((earnedMarks / totalMax) * 100);
  const standingGrade = evaluatedMax > 0 ? calcSuggestedGrade(earnedMarks, evaluatedMax) : '—';

  const handleDownloadText = () => {
    const lines = [
      'ZAHRAWI TEACHER DEVELOPMENT PROGRAMME (2025–2028)',
      'ACADEMIC PROGRESS & EVALUATION TRANSCRIPT',
      '==================================================',
      `Trainee: ${student.name}`,
      `Admission No: ${student.adm || '—'}`,
      `Batch: ${student.batch || '—'} · Year: ${student.year || '—'}`,
      `Generated: ${formatShortDate(new Date().toISOString())}`,
      '',
      `Submitted Tasks: ${submitted.length} / ${tasks.length}`,
      `Evaluated Tasks: ${evaluated.length}`,
      `Evaluated Average: ${earnedMarks}/${evaluatedMax} (${evalPct}%) · Standing ${standingGrade}`,
      `Cumulative Marks: ${earnedMarks}/${totalMax} (${overallPct}%)`,
      '',
      'TASK BREAKDOWN',
      '--------------------------------------------------',
      ...tasks.map((t) => {
        const sub = tk[t.id];
        const status = getTaskStatus(t, sub);
        const marksStr =
          sub && sub.marks !== null && sub.marks !== undefined
            ? `${sub.marks}/${t.max}`
            : `—/${t.max}`;
        const gradeStr = sub?.grade || '—';
        const remarksStr = sub?.fb ? ` | Remarks: ${sub.fb}` : '';
        return `[${t.no}] ${t.n}\n    Guide: ${t.g} | Status: ${status} | Marks: ${marksStr} | Grade: ${gradeStr}${remarksStr}`;
      }),
    ];

    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(student.adm || student.name || 'trainee').replace(/\s+/g, '_')}_transcript.txt`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/65 backdrop-blur-xs p-4 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Trainee academic transcript"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 shadow-2xl overflow-hidden flex flex-col max-h-[88vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-zinc-200 dark:border-zinc-800">
          <div className="flex items-center gap-3 min-w-0">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400">
              <GraduationCap className="h-4.5 w-4.5" />
            </span>
            <div className="min-w-0">
              <h3 className="font-display text-sm font-bold truncate">
                Academic Progress &amp; Grade Sheet
              </h3>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate">
                {student.name} · {student.adm || 'No Admission No.'} · {student.batch || 'No batch'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 no-print">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Printer className="h-3.5 w-3.5" />
              Print
            </button>
            <button
              type="button"
              onClick={handleDownloadText}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 hover:bg-zinc-800 dark:hover:bg-zinc-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              Download report
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close transcript"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-auto p-5 sm:p-6 space-y-6">
          {/* Summary KPI Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 p-4">
            <div>
              <span className="text-xs text-zinc-500 dark:text-zinc-400">Submitted</span>
              <strong className="mt-1 block font-display text-xl font-bold tabular-nums">
                {submitted.length}/{tasks.length}
              </strong>
            </div>
            <div>
              <span className="text-xs text-zinc-500 dark:text-zinc-400">Evaluated Avg</span>
              <strong className="mt-1 block font-display text-xl font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
                {evaluatedMax > 0 ? `${evalPct}%` : '—'}
              </strong>
            </div>
            <div>
              <span className="text-xs text-zinc-500 dark:text-zinc-400">Cumulative Marks</span>
              <strong className="mt-1 block font-mono text-xl font-bold tabular-nums">
                {earnedMarks}/{totalMax}
              </strong>
            </div>
            <div>
              <span className="text-xs text-zinc-500 dark:text-zinc-400">Current Standing</span>
              <strong className="mt-1 inline-flex items-center gap-1.5 font-display text-xl font-bold text-rose-600 dark:text-rose-400">
                <Award className="h-4 w-4" />
                {standingGrade}
              </strong>
            </div>
          </div>

          {/* Detailed Breakdown Table */}
          <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950/60 text-xs font-semibold text-zinc-500 dark:text-zinc-400">
                    <th className="py-2.5 px-3.5 whitespace-nowrap">Code</th>
                    <th className="py-2.5 px-3.5">Deliverable</th>
                    <th className="py-2.5 px-3.5 whitespace-nowrap">Status</th>
                    <th className="py-2.5 px-3.5 text-right whitespace-nowrap">Marks</th>
                    <th className="py-2.5 px-3.5 text-center whitespace-nowrap">Grade</th>
                    <th className="py-2.5 px-3.5">Guide Remarks</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800 text-xs">
                  {tasks.map((t) => {
                    const sub = tk[t.id];
                    const status = getTaskStatus(t, sub);
                    return (
                      <tr key={t.id} className="hover:bg-zinc-50/60 dark:hover:bg-zinc-800/30">
                        <td className="py-2.5 px-3.5 font-mono font-semibold whitespace-nowrap">
                          <span
                            className={
                              t.type === 'p'
                                ? 'text-sky-700 dark:text-sky-400'
                                : 'text-rose-600 dark:text-rose-400'
                            }
                          >
                            {t.no}
                          </span>
                        </td>
                        <td className="py-2.5 px-3.5 text-zinc-800 dark:text-zinc-200 min-w-[200px]">
                          <p className="font-medium leading-snug">{t.n}</p>
                          <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5">
                            Guide: {sub?.evBy || t.g}
                          </p>
                        </td>
                        <td className="py-2.5 px-3.5 whitespace-nowrap">
                          <StatusLabel status={status} compact />
                        </td>
                        <td className="py-2.5 px-3.5 text-right font-mono font-semibold tabular-nums whitespace-nowrap">
                          {sub && sub.marks !== null && sub.marks !== undefined
                            ? `${sub.marks}/${t.max}`
                            : `—/${t.max}`}
                        </td>
                        <td className="py-2.5 px-3.5 text-center font-display font-bold whitespace-nowrap">
                          <span
                            className={
                              sub?.grade === 'U'
                                ? 'text-red-600 dark:text-red-400'
                                : sub?.grade
                                  ? 'text-emerald-700 dark:text-emerald-400'
                                  : 'text-zinc-400'
                            }
                          >
                            {sub?.grade || '—'}
                          </span>
                        </td>
                        <td className="py-2.5 px-3.5 text-zinc-600 dark:text-zinc-400 max-w-xs">
                          {sub?.fb || '—'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
