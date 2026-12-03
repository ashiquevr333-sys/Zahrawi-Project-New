import React, { useEffect } from 'react';
import { Download, FileText, Film, X } from 'lucide-react';
import type { SubmissionEntry, TaskItem } from '../types/portal';
import { formatDateTime } from '../data/curriculum';

export interface PreviewTarget {
  mode: 'pdf' | 'video';
  studentName: string;
  adm?: string | null;
  batch?: string | null;
  task: TaskItem;
  submission: SubmissionEntry;
}

interface DocumentPreviewModalProps {
  target: PreviewTarget | null;
  onClose: () => void;
}

export const DocumentPreviewModal: React.FC<DocumentPreviewModalProps> = ({
  target,
  onClose,
}) => {
  useEffect(() => {
    if (!target) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [target, onClose]);

  if (!target) return null;

  const { mode, studentName, adm, batch, task, submission } = target;
  const isSample = mode === 'pdf' && (submission.isSample || submission.url.startsWith('sample://'));
  const mediaUrl = mode === 'video' ? submission.video : submission.url;

  const handleDownloadSample = () => {
    const content = [
      'ZAHRAWI TEACHER DEVELOPMENT PROGRAMME (2025-2028)',
      '================================================',
      `Student: ${studentName}`,
      `Admission No: ${adm || 'Not assigned'}`,
      `Batch: ${batch || 'Not assigned'}`,
      `Task: ${task.k} (${task.no})`,
      `Title: ${task.n}`,
      `Guide: ${task.g}`,
      `Submitted: ${formatDateTime(submission.at)}`,
      `File: ${submission.file}`,
      '',
      'Submission Summary:',
      'This is an archived submission record from the Zahrawi Submission Portal.',
    ].join('\n');

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const dlUrl = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = dlUrl;
    a.download = submission.file.replace(/\.pdf$/i, '') + '_record.txt';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(dlUrl);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/65 backdrop-blur-xs p-4 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Submission preview"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 shadow-2xl overflow-hidden flex flex-col max-h-[88vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 px-5 py-3.5 border-b border-zinc-200 dark:border-zinc-800">
          <div className="flex items-center gap-3 min-w-0">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-zinc-100 dark:bg-zinc-800 text-rose-600 dark:text-rose-400">
              {mode === 'video' ? <Film className="h-4 w-4" /> : <FileText className="h-4 w-4" />}
            </span>
            <div className="min-w-0">
              <h3 className="text-sm font-semibold truncate">
                {mode === 'video' ? submission.videoName || `${task.no} Class Video` : submission.file}
              </h3>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate">
                {studentName} · {task.k} · Submitted {formatDateTime(submission.at)}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {isSample ? (
              <button
                type="button"
                onClick={handleDownloadSample}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" />
                Download record
              </button>
            ) : (
              mediaUrl && (
                <a
                  href={mediaUrl}
                  download={mode === 'video' ? submission.videoName || 'video' : submission.file}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors whitespace-nowrap shrink-0"
                >
                  <Download className="h-3.5 w-3.5" />
                  Download
                </a>
              )
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close preview"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-auto bg-zinc-50 dark:bg-zinc-950 p-4 sm:p-6">
          {mode === 'video' && mediaUrl ? (
            <div className="flex items-center justify-center">
              <video
                src={mediaUrl}
                controls
                className="w-full max-h-[65vh] rounded-lg bg-black border border-zinc-200 dark:border-zinc-800"
              />
            </div>
          ) : isSample ? (
            <div className="mx-auto max-w-2xl rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 sm:p-10 shadow-xs space-y-6">
              <div className="flex items-start justify-between gap-4 border-b border-zinc-200 dark:border-zinc-800 pb-5">
                <div>
                  <p className="text-xs font-medium text-rose-600 dark:text-rose-400">
                    Zahrawi Teacher Development Programme 2025–2028
                  </p>
                  <h4 className="mt-1 text-lg font-bold tracking-tight">
                    {task.k}: {task.n}
                  </h4>
                </div>
                <span className="font-mono text-xs text-zinc-500 dark:text-zinc-400 shrink-0 tabular-nums">
                  {task.no} · {task.max} marks
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs border-b border-zinc-200 dark:border-zinc-800 pb-5">
                <div>
                  <span className="block text-zinc-500 dark:text-zinc-400">Trainee</span>
                  <span className="font-semibold mt-0.5 block">{studentName}</span>
                </div>
                <div>
                  <span className="block text-zinc-500 dark:text-zinc-400">Admission no.</span>
                  <span className="font-mono font-medium mt-0.5 block">{adm || '—'}</span>
                </div>
                <div>
                  <span className="block text-zinc-500 dark:text-zinc-400">Batch</span>
                  <span className="font-medium mt-0.5 block">{batch || '—'}</span>
                </div>
                <div>
                  <span className="block text-zinc-500 dark:text-zinc-400">Guide</span>
                  <span className="font-medium mt-0.5 block">{task.g}</span>
                </div>
              </div>

              <div className="space-y-3 text-sm leading-relaxed text-zinc-700 dark:text-zinc-300">
                <p className="font-medium text-zinc-900 dark:text-zinc-100">
                  Archived PDF Submission Document
                </p>
                <p>
                  Submitted file <span className="font-mono text-xs">{submission.file}</span> was
                  received on {formatDateTime(submission.at)}
                  {submission.late ? ' (marked as late submission)' : ' (within deadline)'}.
                </p>
                <p className="text-zinc-500 dark:text-zinc-400 text-xs">
                  Note: Upload your own local PDF file in My Submissions to preview a full multi-page
                  document directly inside this viewer.
                </p>
              </div>
            </div>
          ) : mediaUrl ? (
            <iframe
              src={mediaUrl}
              title={submission.file}
              className="w-full h-[68vh] rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white"
            />
          ) : (
            <div className="py-12 text-center text-sm text-zinc-500">
              Preview unavailable for this file.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
