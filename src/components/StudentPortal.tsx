import React, { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowDownRight,
  Award,
  BookOpen,
  Check,
  ChevronDown,
  ChevronRight,
  FileText,
  Film,
  Lock,
  Search,
  Unlock,
  UploadCloud,
  UserCheck,
  X,
} from 'lucide-react';
import type {
  StudentFilter,
  StudentRecord,
  SubmissionEntry,
  TaskItem,
} from '../types/portal';
import {
  calcSuggestedGrade,
  formatDateTime,
  formatDueDate,
  getDayDifference,
  getTaskStatus,
  isEvaluated,
  parseDueDateEnd,
} from '../data/curriculum';
import { StatusLabel } from './StatusLabel';
import type { PreviewTarget } from './DocumentPreviewModal';

interface StudentPortalProps {
  student: StudentRecord;
  tasks: TaskItem[];
  onSaveDetails: (details: { name: string; adm: string; batch: string; year: string }) => void;
  onSubmitTask: (
    taskId: string,
    payload: {
      file: File;
      videoFile?: File | null;
      late: boolean;
    }
  ) => void;
  onPreview: (target: PreviewTarget) => void;
  onOpenTranscript: () => void;
  onToast: (msg: string) => void;
}

type StudentSort = 'default' | 'due' | 'marks';

export const StudentPortal: React.FC<StudentPortalProps> = ({
  student,
  tasks,
  onSaveDetails,
  onSubmitTask,
  onPreview,
  onOpenTranscript,
  onToast,
}) => {
  const [filter, setFilter] = useState<StudentFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<StudentSort>('default');

  const [editingDetails, setEditingDetails] = useState<boolean>(
    !student.name || !student.adm || !student.batch || !student.year
  );

  const [nameInput, setNameInput] = useState(student.name === 'Student' ? '' : student.name);
  const [admInput, setAdmInput] = useState(student.adm || '');
  const [batchInput, setBatchInput] = useState(student.batch || '');
  const [yearInput, setYearInput] = useState(student.year || '');

  const [selectedFiles, setSelectedFiles] = useState<Record<string, File>>({});
  const [selectedVideos, setSelectedVideos] = useState<Record<string, File>>({});
  const [dragOverId, setDragOverId] = useState<string | null>(null);
  const [confirmTaskId, setConfirmTaskId] = useState<string | null>(null);
  const [openBriefs, setOpenBriefs] = useState<Record<string, boolean>>({});
  const detailsSectionRef = useRef<HTMLDivElement>(null);

  const detailsComplete = Boolean(
    student.name &&
      student.name.trim() !== '' &&
      student.name !== 'Student' &&
      student.adm?.trim() &&
      student.batch?.trim() &&
      student.year?.trim()
  );

  const stats = useMemo(() => {
    const subs = tasks.filter((t) => Boolean(student.tasks[t.id]));
    const evaluatedTasks = subs.filter((t) => isEvaluated(student.tasks[t.id]));
    const evaluatedCount = evaluatedTasks.length;
    const awaitingCount = subs.length - evaluatedCount;

    const overdueTask = tasks
      .filter((t) => !student.tasks[t.id] && getDayDifference(t.d) < 0)
      .sort((a, b) => parseDueDateEnd(a.d).getTime() - parseDueDateEnd(b.d).getTime())[0];

    const nextDue = tasks
      .filter((t) => !student.tasks[t.id] && getDayDifference(t.d) >= 0)
      .sort((a, b) => parseDueDateEnd(a.d).getTime() - parseDueDateEnd(b.d).getTime())[0];

    const urgentTask = overdueTask || nextDue || null;

    let nextDueLabel = 'All clear';
    if (nextDue) {
      const diff = getDayDifference(nextDue.d);
      nextDueLabel =
        diff === 0 ? `${nextDue.no} · Today` : `${nextDue.no} · ${diff} day${diff === 1 ? '' : 's'}`;
    } else if (overdueTask) {
      const diff = Math.abs(getDayDifference(overdueTask.d));
      nextDueLabel = `${overdueTask.no} · ${diff}d overdue`;
    }

    const totalMarks = tasks.reduce((acc, t) => {
      const s = student.tasks[t.id];
      return acc + (s && s.marks !== null && s.marks !== undefined ? Number(s.marks) : 0);
    }, 0);
    const maxPossible = tasks.reduce((acc, t) => acc + t.max, 0) || 1;
    const evaluatedMax = evaluatedTasks.reduce((acc, t) => acc + t.max, 0);
    const evalAvgPct = evaluatedMax > 0 ? Math.round((totalMarks / evaluatedMax) * 100) : 0;
    const standing = evaluatedMax > 0 ? calcSuggestedGrade(totalMarks, evaluatedMax) : '—';

    const projectsAll = tasks.filter((t) => t.type === 'p');
    const projectsDone = projectsAll.filter((t) => Boolean(student.tasks[t.id])).length;
    const assignmentsAll = tasks.filter((t) => t.type === 'a');
    const assignmentsDone = assignmentsAll.filter((t) => Boolean(student.tasks[t.id])).length;

    return {
      submitted: subs.length,
      total: tasks.length,
      evaluated: evaluatedCount,
      awaiting: awaitingCount,
      nextDueLabel,
      urgentTask,
      isOverdueUrgent: Boolean(overdueTask),
      progressPct: tasks.length > 0 ? Math.round((subs.length / tasks.length) * 100) : 0,
      totalMarks,
      maxPossible,
      evalAvgPct,
      standing,
      projectsDone,
      projectsTotal: projectsAll.length,
      assignmentsDone,
      assignmentsTotal: assignmentsAll.length,
    };
  }, [tasks, student.tasks]);

  const projectCount = stats.projectsTotal;
  const projectMarks = tasks
    .filter((t) => t.type === 'p')
    .reduce((acc, t) => acc + t.max, 0);
  const assignmentCount = stats.assignmentsTotal;
  const assignmentMarks = tasks
    .filter((t) => t.type === 'a')
    .reduce((acc, t) => acc + t.max, 0);

  const filteredTasks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = tasks.filter((t) => {
      if (filter === 'p' || filter === 'a') {
        if (t.type !== filter) return false;
      } else if (filter === 'pending') {
        if (student.tasks[t.id]) return false;
      } else if (filter === 'done') {
        if (!student.tasks[t.id]) return false;
      }

      if (!q) return true;
      return (
        t.n.toLowerCase().includes(q) ||
        t.no.toLowerCase().includes(q) ||
        t.k.toLowerCase().includes(q) ||
        t.g.toLowerCase().includes(q)
      );
    });

    if (sortBy === 'due') {
      return [...list].sort(
        (a, b) => parseDueDateEnd(a.d).getTime() - parseDueDateEnd(b.d).getTime()
      );
    }
    if (sortBy === 'marks') {
      return [...list].sort((a, b) => b.max - a.max);
    }
    return list;
  }, [tasks, filter, searchQuery, sortBy, student.tasks]);

  const handleSaveDetails = (e: React.FormEvent) => {
    e.preventDefault();
    const n = nameInput.trim();
    const a = admInput.trim();
    const b = batchInput.trim();
    const y = yearInput.trim();
    if (!n || !a || !b || !y) {
      onToast('Please fill name, admission number, batch number, and year.');
      return;
    }
    onSaveDetails({ name: n, adm: a, batch: b, year: y });
    setEditingDetails(false);
    onToast('Student details saved.');
  };

  const handlePickPdf = (taskId: string, file?: File | null) => {
    if (!file) return;
    if (!(file.type === 'application/pdf' || /\.pdf$/i.test(file.name))) {
      onToast('Only PDF files are accepted. Please convert your document to PDF.');
      return;
    }
    if (file.size > 20 * 1048576) {
      onToast('File exceeds the 20 MB limit.');
      return;
    }
    setSelectedFiles((prev) => ({ ...prev, [taskId]: file }));
    setConfirmTaskId(null);
  };

  const handlePickVideo = (taskId: string, file?: File | null) => {
    if (!file) return;
    if (file.size > 100 * 1048576) {
      onToast('Video file exceeds 100 MB.');
      return;
    }
    setSelectedVideos((prev) => ({ ...prev, [taskId]: file }));
  };

  const handleAttemptSubmit = (task: TaskItem) => {
    const file = selectedFiles[task.id];
    if (!file) return;

    if (!detailsComplete) {
      setEditingDetails(true);
      onToast('Please fill and save your trainee details first.');
      detailsSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }

    if (confirmTaskId !== task.id) {
      setConfirmTaskId(task.id);
      return;
    }

    const late = getDayDifference(task.d) < 0;
    onSubmitTask(task.id, {
      file,
      videoFile: selectedVideos[task.id] || null,
      late,
    });

    setSelectedFiles((prev) => {
      const next = { ...prev };
      delete next[task.id];
      return next;
    });
    setSelectedVideos((prev) => {
      const next = { ...prev };
      delete next[task.id];
      return next;
    });
    setConfirmTaskId(null);
    onToast(late ? `${task.no} submitted (marked Late).` : `${task.no} submitted successfully.`);
  };

  const jumpToTask = (taskId: string) => {
    setFilter('all');
    setSearchQuery('');
    setTimeout(() => {
      const el = document.getElementById(`task-card-${taskId}`);
      el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 40);
  };

  const renderDueTiming = (task: TaskItem, sub?: SubmissionEntry) => {
    const d = sub
      ? getDayDifference(task.d, sub.at)
      : getDayDifference(task.d, new Date());

    if (!sub) {
      if (d < 0) {
        return (
          <span className="text-red-600 dark:text-red-400 font-medium">
            Overdue by {-d} day{-d > 1 ? 's' : ''}
          </span>
        );
      }
      if (d === 0) {
        return (
          <span className="text-amber-600 dark:text-amber-400 font-medium">Due today</span>
        );
      }
      return (
        <span
          className={
            d <= 7
              ? 'text-amber-600 dark:text-amber-400 font-medium'
              : 'text-zinc-500 dark:text-zinc-400'
          }
        >
          {d} day{d > 1 ? 's' : ''} left
        </span>
      );
    }

    if (d < 0) {
      return (
        <span className="text-red-600 dark:text-red-400 font-medium">
          Submitted {-d} day{-d > 1 ? 's' : ''} late
        </span>
      );
    }
    if (d === 0) {
      return (
        <span className="text-emerald-700 dark:text-emerald-400 font-medium">
          Submitted on due date
        </span>
      );
    }
    return (
      <span className="text-emerald-700 dark:text-emerald-400 font-medium">
        Submitted {d} day{d > 1 ? 's' : ''} early
      </span>
    );
  };

  const ringRadius = 26;
  const ringCirc = 2 * Math.PI * ringRadius;
  const ringOffset = ringCirc - (stats.progressPct / 100) * ringCirc;

  return (
    <div className="space-y-6">
      {/* Unified Progress & Grade Standing Hero */}
      <section
        aria-label="Submission progress overview"
        className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 sm:p-6 space-y-5"
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          {/* Left: Ring + Programme Completion Breakdown */}
          <div className="flex items-center gap-4 sm:gap-5">
            <div className="relative h-16 w-16 shrink-0 flex items-center justify-center">
              <svg className="h-16 w-16 -rotate-90" viewBox="0 0 64 64" aria-hidden="true">
                <circle
                  cx="32"
                  cy="32"
                  r={ringRadius}
                  fill="none"
                  strokeWidth="5"
                  className="stroke-zinc-200 dark:stroke-zinc-800"
                />
                <circle
                  cx="32"
                  cy="32"
                  r={ringRadius}
                  fill="none"
                  strokeWidth="5"
                  strokeLinecap="round"
                  strokeDasharray={ringCirc}
                  strokeDashoffset={ringOffset}
                  className="stroke-rose-600 dark:stroke-rose-500 transition-[stroke-dashoffset] duration-500 ease-out"
                />
              </svg>
              <span className="absolute font-mono text-xs font-bold tabular-nums text-zinc-900 dark:text-zinc-100">
                {stats.progressPct}%
              </span>
            </div>

            <div className="space-y-1.5 min-w-0">
              <h2 className="font-display text-base sm:text-lg font-bold tracking-tight">
                {stats.submitted} of {stats.total} deliverables submitted
              </h2>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-zinc-500 dark:text-zinc-400 tabular-nums">
                <span>
                  Projects: <strong className="text-zinc-800 dark:text-zinc-200">{stats.projectsDone}/{stats.projectsTotal}</strong>
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  Assignments: <strong className="text-zinc-800 dark:text-zinc-200">{stats.assignmentsDone}/{stats.assignmentsTotal}</strong>
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  Standing: <strong className="text-rose-600 dark:text-rose-400">{stats.standing}</strong>
                </span>
              </div>
            </div>
          </div>

          {/* Right: Action Buttons */}
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {stats.urgentTask && (
              <button
                type="button"
                onClick={() => jumpToTask(stats.urgentTask!.id)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  stats.isOverdueUrgent
                    ? 'border-red-200 dark:border-red-900/60 bg-red-50/70 dark:bg-red-950/30 text-red-700 dark:text-red-300 hover:bg-red-100/70 dark:hover:bg-red-950/50'
                    : 'border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/70 text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                }`}
              >
                <ArrowDownRight className="h-3.5 w-3.5" />
                Jump to {stats.urgentTask.no}
              </button>
            )}

            <button
              type="button"
              onClick={onOpenTranscript}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 hover:bg-zinc-800 dark:hover:bg-zinc-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Award className="h-3.5 w-3.5" />
              View grade sheet
            </button>
          </div>
        </div>

        {/* Clean 4-Metric Hairline Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 pt-4 border-t border-zinc-100 dark:border-zinc-800">
          <div>
            <span className="text-xs text-zinc-500 dark:text-zinc-400">Evaluated</span>
            <div className="mt-1 flex items-baseline gap-2">
              <strong className="font-display text-xl font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
                {stats.evaluated}
              </strong>
              <span className="text-xs text-zinc-500 dark:text-zinc-400 tabular-nums">
                {stats.evaluated > 0 ? `${stats.evalAvgPct}% avg` : 'pending'}
              </span>
            </div>
          </div>

          <div>
            <span className="text-xs text-zinc-500 dark:text-zinc-400">Cumulative Marks</span>
            <strong className="mt-1 block font-mono text-xl font-bold tabular-nums">
              {stats.totalMarks}/{stats.maxPossible}
            </strong>
          </div>

          <div>
            <span className="text-xs text-zinc-500 dark:text-zinc-400">Awaiting review</span>
            <strong className="mt-1 block font-display text-xl font-bold tabular-nums text-amber-600 dark:text-amber-400">
              {stats.awaiting}
            </strong>
          </div>

          <div>
            <span className="text-xs text-zinc-500 dark:text-zinc-400">
              {stats.isOverdueUrgent ? 'Action needed' : 'Next deadline'}
            </span>
            <strong
              className={`mt-1 block font-display text-lg sm:text-xl font-bold tabular-nums ${
                stats.isOverdueUrgent
                  ? 'text-red-600 dark:text-red-400'
                  : 'text-zinc-900 dark:text-zinc-100'
              }`}
            >
              {stats.nextDueLabel}
            </strong>
          </div>
        </div>
      </section>

      {/* Trainee Details Bar / Form */}
      <section
        ref={detailsSectionRef}
        className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300">
              <UserCheck className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-semibold">Trainee Details</h2>
              {!editingDetails && detailsComplete ? (
                <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate mt-0.5">
                  <span className="font-medium text-zinc-800 dark:text-zinc-200">
                    {student.name}
                  </span>
                  {' · '}
                  <span className="font-mono">{student.adm}</span>
                  {' · '}
                  <span>{student.batch}</span>
                  {' · '}
                  <span className="tabular-nums">Year {student.year}</span>
                </p>
              ) : (
                <p className="text-xs text-amber-600 dark:text-amber-400 mt-0.5">
                  Fill once before your first submission. Visible to your guide.
                </p>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() => setEditingDetails((prev) => !prev)}
            className="px-3 py-1.5 text-xs font-medium rounded-lg border border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {editingDetails ? 'Close' : 'Edit details'}
          </button>
        </div>

        {editingDetails && (
          <form
            onSubmit={handleSaveDetails}
            className="mt-4 pt-4 border-t border-zinc-100 dark:border-zinc-800 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5"
          >
            <div>
              <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                Student name
              </label>
              <input
                type="text"
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                placeholder="Full name"
                className="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500/30 focus:border-rose-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                Admission number
              </label>
              <input
                type="text"
                value={admInput}
                onChange={(e) => setAdmInput(e.target.value)}
                placeholder="e.g. ZQ2025-014"
                className="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 px-3 py-2 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-rose-500/30 focus:border-rose-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                Batch number
              </label>
              <input
                type="text"
                value={batchInput}
                onChange={(e) => setBatchInput(e.target.value)}
                placeholder="e.g. Batch 2025"
                className="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500/30 focus:border-rose-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                Year
              </label>
              <input
                type="text"
                value={yearInput}
                onChange={(e) => setYearInput(e.target.value)}
                placeholder="e.g. 2026"
                className="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 px-3 py-2 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-rose-500/30 focus:border-rose-500"
              />
            </div>

            <div className="sm:col-span-2 lg:col-span-4 flex items-center justify-end gap-3 pt-1">
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Check className="h-3.5 w-3.5" />
                Save my details
              </button>
            </div>
          </form>
        )}
      </section>

      {/* Filter, Search & Sort Bar */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div
            className="inline-flex flex-wrap items-center gap-1 rounded-lg bg-zinc-200/70 dark:bg-zinc-800/80 p-1"
            role="tablist"
            aria-label="Filter tasks"
          >
            {(
              [
                ['all', `All (${tasks.length})`],
                ['p', `Projects (${projectCount})`],
                ['a', `Assignments (${assignmentCount})`],
                ['pending', 'Pending'],
                ['done', 'Submitted'],
              ] as Array<[StudentFilter, string]>
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={filter === key}
                onClick={() => setFilter(key)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  filter === key
                    ? 'bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 shadow-xs font-semibold'
                    : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <p className="text-xs text-zinc-500 dark:text-zinc-400 tabular-nums">
            Showing {filteredTasks.length} of {tasks.length} tasks
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          <div className="sm:col-span-8 relative">
            <Search className="h-4 w-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by title, code (P1, A3), or guide name…"
              className="w-full rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 pl-9 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500/30 focus:border-rose-500"
            />
          </div>
          <div className="sm:col-span-4">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as StudentSort)}
              aria-label="Sort tasks"
              className="w-full rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500/30 focus:border-rose-500"
            >
              <option value="default">Sort: Syllabus order</option>
              <option value="due">Sort: Due date (soonest)</option>
              <option value="marks">Sort: Highest marks</option>
            </select>
          </div>
        </div>
      </div>

      {/* Grouped Task Cards */}
      {filteredTasks.length === 0 ? (
        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-10 text-center">
          <p className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
            No tasks match your current filter or search.
          </p>
          <button
            type="button"
            onClick={() => {
              setFilter('all');
              setSearchQuery('');
            }}
            className="mt-3 px-4 py-2 text-xs font-medium rounded-lg border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
          >
            Reset filters
          </button>
        </div>
      ) : (
        <div className="space-y-8">
          {(['p', 'a'] as const).map((groupType) => {
            const groupItems = filteredTasks.filter((t) => t.type === groupType);
            if (groupItems.length === 0) return null;

            return (
              <section key={groupType} className="space-y-3">
                <div className="flex items-baseline justify-between border-b border-zinc-200 dark:border-zinc-800 pb-2">
                  <h2 className="font-display text-lg font-bold tracking-tight">
                    {groupType === 'p' ? 'Projects' : 'Assignments'}
                  </h2>
                  <span className="text-xs text-zinc-500 dark:text-zinc-400 tabular-nums">
                    {groupType === 'p'
                      ? `${projectCount} projects · ${projectMarks} marks total`
                      : `${assignmentCount} assignments · ${assignmentMarks} marks total`}
                  </span>
                </div>

                <div className="space-y-3">
                  {groupItems.map((task) => {
                    const sub = student.tasks[task.id];
                    const st = getTaskStatus(task, sub);
                    const locked = Boolean(sub && !sub.unlocked);
                    const pickedPdf = selectedFiles[task.id];
                    const pickedVid = selectedVideos[task.id];
                    const isBriefOpen = Boolean(openBriefs[task.id]);
                    const hasBrief = Boolean(
                      (task.briefSections && task.briefSections.length > 0) || task.customBody
                    );
                    const isEv = isEvaluated(sub);

                    const showGuide = !(task.sh && task.sh.g === false);
                    const showDue = !(task.sh && task.sh.d === false);
                    const showMarks = !(task.sh && task.sh.m === false);

                    return (
                      <article
                        key={task.id}
                        id={`task-card-${task.id}`}
                        className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 transition-colors hover:border-zinc-300 dark:hover:border-zinc-700"
                      >
                        {/* Header row */}
                        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                          <div className="flex items-start gap-3.5 min-w-0">
                            <span
                              className={`font-mono text-xs font-semibold h-9 w-9 shrink-0 rounded-lg flex items-center justify-center border ${
                                task.type === 'p'
                                  ? 'bg-sky-50 dark:bg-sky-950/50 border-sky-200 dark:border-sky-900 text-sky-700 dark:text-sky-300'
                                  : 'bg-rose-50 dark:bg-rose-950/50 border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300'
                              }`}
                            >
                              {task.no}
                            </span>

                            <div className="min-w-0">
                              <h3 className="text-[15px] font-semibold leading-snug text-zinc-900 dark:text-zinc-100">
                                {task.n}
                              </h3>

                              {/* Zero-Pill clean unboxed metadata line */}
                              <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-zinc-500 dark:text-zinc-400 tabular-nums">
                                <span>{task.k}</span>
                                {showGuide && (
                                  <>
                                    <span aria-hidden="true">·</span>
                                    <span>Guide: {task.g}</span>
                                  </>
                                )}
                                {showDue && (
                                  <>
                                    <span aria-hidden="true">·</span>
                                    <span>Due {formatDueDate(task.d)}</span>
                                  </>
                                )}
                                {showMarks && (
                                  <>
                                    <span aria-hidden="true">·</span>
                                    <span>{task.max} marks</span>
                                  </>
                                )}
                                {showDue && (
                                  <>
                                    <span aria-hidden="true">·</span>
                                    {renderDueTiming(task, sub)}
                                  </>
                                )}
                              </div>
                            </div>
                          </div>

                          <div className="sm:pt-0.5 self-start shrink-0">
                            <StatusLabel status={st} />
                          </div>
                        </div>

                        {/* Brief / Instructions disclosure */}
                        {hasBrief && (
                          <div className="mt-3.5">
                            <button
                              type="button"
                              onClick={() =>
                                setOpenBriefs((prev) => ({
                                  ...prev,
                                  [task.id]: !prev[task.id],
                                }))
                              }
                              className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:text-rose-700 dark:hover:text-rose-300 transition-colors cursor-pointer"
                            >
                              {isBriefOpen ? (
                                <ChevronDown className="h-3.5 w-3.5" />
                              ) : (
                                <ChevronRight className="h-3.5 w-3.5" />
                              )}
                              <BookOpen className="h-3.5 w-3.5" />
                              <span>
                                {task.type === 'p'
                                  ? 'View full project brief'
                                  : 'View instructions'}
                              </span>
                            </button>

                            {isBriefOpen && (
                              <div className="mt-3 pt-3 border-t border-zinc-100 dark:border-zinc-800 space-y-3 text-sm text-zinc-700 dark:text-zinc-300">
                                {task.briefSections?.map((sec) => (
                                  <div key={sec.heading}>
                                    <h4 className="text-xs font-bold text-zinc-900 dark:text-zinc-100 mb-1">
                                      {sec.heading}
                                    </h4>
                                    {sec.paragraphs?.map((p, idx) => (
                                      <p key={idx} className="text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
                                        {p}
                                      </p>
                                    ))}
                                    {sec.ordered && (
                                      <ol className="list-decimal pl-5 space-y-1 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
                                        {sec.ordered.map((item, idx) => (
                                          <li key={idx}>{item}</li>
                                        ))}
                                      </ol>
                                    )}
                                    {sec.unordered && (
                                      <ul className="list-disc pl-5 space-y-1 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
                                        {sec.unordered.map((item, idx) => (
                                          <li key={idx}>{item}</li>
                                        ))}
                                      </ul>
                                    )}
                                  </div>
                                ))}

                                {task.customBody && (
                                  <div className="space-y-1.5 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
                                    {task.customBody.split(/\n+/).map((line, i) => (
                                      <p key={i}>{line}</p>
                                    ))}
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        )}

                        {/* Submitted Record & Evaluation Outcome */}
                        {sub && (
                          <div className="mt-4 pt-4 border-t border-zinc-100 dark:border-zinc-800 space-y-3">
                            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                                <button
                                  type="button"
                                  onClick={() =>
                                    onPreview({
                                      mode: 'pdf',
                                      studentName: student.name,
                                      adm: student.adm,
                                      batch: student.batch,
                                      task,
                                      submission: sub,
                                    })
                                  }
                                  className="inline-flex items-center gap-1.5 font-semibold text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
                                >
                                  <FileText className="h-3.5 w-3.5" />
                                  <span>{sub.file}</span>
                                </button>
                                <span className="text-zinc-500 dark:text-zinc-400 tabular-nums">
                                  Uploaded {formatDateTime(sub.at)}
                                </span>
                                {sub.video && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      onPreview({
                                        mode: 'video',
                                        studentName: student.name,
                                        adm: student.adm,
                                        batch: student.batch,
                                        task,
                                        submission: sub,
                                      })
                                    }
                                    className="inline-flex items-center gap-1 font-semibold text-sky-600 dark:text-sky-400 hover:underline cursor-pointer"
                                  >
                                    <Film className="h-3.5 w-3.5" />
                                    <span>View video</span>
                                  </button>
                                )}
                              </div>

                              <span className="inline-flex items-center gap-1 text-zinc-500 dark:text-zinc-400">
                                {locked ? (
                                  <>
                                    <Lock className="h-3 w-3" />
                                    <span>Final submission</span>
                                  </>
                                ) : (
                                  <>
                                    <Unlock className="h-3 w-3 text-amber-600 dark:text-amber-400" />
                                    <span className="text-amber-700 dark:text-amber-400 font-medium">
                                      Re-submission unlocked by guide
                                    </span>
                                  </>
                                )}
                              </span>
                            </div>

                            {isEv ? (
                              <div className="rounded-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 p-3.5">
                                <div className="flex flex-wrap items-baseline justify-between gap-4">
                                  <div className="flex items-baseline gap-5">
                                    <div>
                                      <span className="block text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                                        Grade
                                      </span>
                                      <span
                                        className={`font-display text-2xl font-extrabold tabular-nums ${
                                          sub.grade === 'U'
                                            ? 'text-red-600 dark:text-red-400'
                                            : 'text-emerald-700 dark:text-emerald-400'
                                        }`}
                                      >
                                        {sub.grade || '—'}
                                      </span>
                                    </div>
                                    {sub.grade !== 'U' && sub.marks !== null && (
                                      <div>
                                        <span className="block text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                                          Marks
                                        </span>
                                        <span className="font-mono text-base font-semibold tabular-nums text-zinc-900 dark:text-zinc-100">
                                          {sub.marks}/{task.max}
                                        </span>
                                      </div>
                                    )}
                                  </div>

                                  <div className="text-xs text-zinc-500 dark:text-zinc-400 text-right">
                                    Evaluated by{' '}
                                    <span className="font-medium text-zinc-800 dark:text-zinc-200">
                                      {sub.evBy && sub.evBy !== 'Student' ? sub.evBy : task.g}
                                    </span>
                                    {sub.evAt && (
                                      <span className="tabular-nums">
                                        {' · '}
                                        {formatDueDate(sub.evAt.slice(0, 10))}
                                      </span>
                                    )}
                                  </div>
                                </div>

                                {sub.grade === 'U' && (
                                  <p className="mt-2 text-xs font-medium text-red-600 dark:text-red-400 flex items-center gap-1.5">
                                    <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                                    Grade U: plagiarism found. Ask your guide to unlock for re-submission.
                                  </p>
                                )}

                                {sub.fb && (
                                  <p className="mt-2.5 pt-2.5 border-t border-zinc-200/80 dark:border-zinc-800 text-xs leading-relaxed text-zinc-700 dark:text-zinc-300">
                                    <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                                      Remarks:{' '}
                                    </span>
                                    {sub.fb}
                                  </p>
                                )}
                              </div>
                            ) : (
                              <p className="text-xs text-amber-700 dark:text-amber-400 font-medium">
                                Awaiting evaluation by {task.g} (guide)
                              </p>
                            )}
                          </div>
                        )}

                        {/* Upload Dropzone & Controls */}
                        {!locked && (
                          <div className="mt-4 pt-4 border-t border-zinc-100 dark:border-zinc-800 space-y-3">
                            <label
                              onDragOver={(e) => {
                                e.preventDefault();
                                setDragOverId(task.id);
                              }}
                              onDragLeave={() => setDragOverId(null)}
                              onDrop={(e) => {
                                e.preventDefault();
                                setDragOverId(null);
                                handlePickPdf(task.id, e.dataTransfer.files[0]);
                              }}
                              className={`flex flex-col sm:flex-row items-center justify-center gap-2 rounded-lg border border-dashed px-4 py-3.5 text-xs transition-colors cursor-pointer ${
                                dragOverId === task.id
                                  ? 'border-rose-500 bg-rose-50/70 dark:bg-rose-950/30 text-rose-700 dark:text-rose-300'
                                  : pickedPdf
                                    ? 'border-rose-500/70 bg-rose-50/40 dark:bg-rose-950/20 text-zinc-900 dark:text-zinc-100'
                                    : 'border-zinc-300 dark:border-zinc-700 hover:border-zinc-400 dark:hover:border-zinc-600 text-zinc-600 dark:text-zinc-400'
                              }`}
                            >
                              <input
                                type="file"
                                accept=".pdf,application/pdf"
                                className="sr-only"
                                onChange={(e) => handlePickPdf(task.id, e.target.files?.[0])}
                              />
                              <UploadCloud className="h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
                              {pickedPdf ? (
                                <span className="font-medium truncate max-w-full">
                                  {pickedPdf.name}{' '}
                                  <span className="text-zinc-500 dark:text-zinc-400 tabular-nums">
                                    ({(pickedPdf.size / 1048576).toFixed(2)} MB)
                                  </span>
                                </span>
                              ) : (
                                <span>
                                  Drop your <strong className="font-semibold">PDF</strong> here or
                                  click to browse (max 20 MB)
                                </span>
                              )}
                            </label>

                            {(task.id === 'p3' || task.vid) && (
                              <div className="flex flex-col sm:flex-row sm:items-center gap-2 text-xs">
                                <label className="text-zinc-600 dark:text-zinc-400 font-medium shrink-0">
                                  {task.id === 'p3'
                                    ? '5-minute class video (optional):'
                                    : 'Video attachment (optional):'}
                                </label>
                                <input
                                  type="file"
                                  accept="video/*"
                                  onChange={(e) => handlePickVideo(task.id, e.target.files?.[0])}
                                  className="text-xs text-zinc-600 dark:text-zinc-300 file:mr-3 file:rounded-md file:border file:border-zinc-200 dark:file:border-zinc-700 file:bg-zinc-50 dark:file:bg-zinc-800 file:px-2.5 file:py-1 file:text-xs file:font-medium file:text-zinc-700 dark:file:text-zinc-200 hover:file:bg-zinc-100 cursor-pointer"
                                />
                                {pickedVid && (
                                  <span className="text-zinc-500 dark:text-zinc-400 truncate">
                                    {pickedVid.name}
                                  </span>
                                )}
                              </div>
                            )}

                            <div className="flex flex-wrap items-center gap-2">
                              <button
                                type="button"
                                disabled={!pickedPdf}
                                onClick={() => handleAttemptSubmit(task)}
                                className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                                  !pickedPdf
                                    ? 'bg-zinc-100 dark:bg-zinc-800 text-zinc-400 dark:text-zinc-600 cursor-not-allowed'
                                    : confirmTaskId === task.id
                                      ? 'bg-amber-600 hover:bg-amber-700 text-white cursor-pointer'
                                      : 'bg-rose-600 hover:bg-rose-700 text-white cursor-pointer'
                                }`}
                              >
                                {confirmTaskId === task.id
                                  ? 'Confirm final submission'
                                  : sub
                                    ? 'Re-submit PDF'
                                    : 'Submit PDF'}
                              </button>

                              {confirmTaskId === task.id && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmTaskId(null)}
                                    className="inline-flex items-center gap-1 px-3 py-2 text-xs font-medium rounded-lg border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
                                  >
                                    <X className="h-3.5 w-3.5" />
                                    Cancel
                                  </button>
                                  <span className="text-xs text-amber-700 dark:text-amber-400">
                                    Submissions are final and locked after upload.
                                  </span>
                                </>
                              )}

                              {pickedPdf && confirmTaskId !== task.id && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setSelectedFiles((prev) => {
                                      const next = { ...prev };
                                      delete next[task.id];
                                      return next;
                                    })
                                  }
                                  className="px-3 py-2 text-xs font-medium text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200 cursor-pointer"
                                >
                                  Clear file
                                </button>
                              )}
                            </div>
                          </div>
                        )}
                      </article>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
};
