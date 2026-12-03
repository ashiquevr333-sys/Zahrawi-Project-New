import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Award,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Download,
  FileText,
  Film,
  Pencil,
  Search,
  Sparkles,
  Trash2,
  Unlock,
  UserPlus,
  X,
} from 'lucide-react';
import type {
  AdminStatusFilter,
  EvaluateFilter,
  GradeValue,
  ReviewTarget,
  StudentRecord,
  StudentTaskFilter,
  SubmissionEntry,
  TaskItem,
} from '../types/portal';
import {
  QUICK_REMARKS,
  calcSuggestedGrade,
  formatDateTime,
  formatDueDate,
  formatShortDate,
  getTaskStatus,
  isEvaluated,
} from '../data/curriculum';
import { StatusLabel } from './StatusLabel';
import type { PreviewTarget } from './DocumentPreviewModal';

interface EvaluateQueueProps {
  students: Record<string, StudentRecord>;
  tasks: TaskItem[];
  evaluatorName: string;
  onAddStudent: (details: { name: string; adm: string; batch: string; year: string }) => void;
  onUpdateStudentDetails: (
    uid: string,
    details: { name: string; adm: string | null; batch: string | null; year: string | null }
  ) => void;
  onSaveEvaluation: (
    uid: string,
    taskId: string,
    patch: Partial<SubmissionEntry>
  ) => void;
  onUnlockSubmission: (uid: string, taskId: string) => void;
  onClearEvaluation: (uid: string, taskId: string) => void;
  onPreview: (target: PreviewTarget) => void;
  onOpenTranscript: (student: StudentRecord) => void;
  onToast: (msg: string) => void;
}

interface InlineEvalDraft {
  marks: string;
  grade: GradeValue;
  fb: string;
}

const STUDENT_TASK_FILTERS: Array<[StudentTaskFilter, string]> = [
  ['all', 'All'],
  ['p', 'Projects'],
  ['a', 'Assignments'],
  ['todo', 'To evaluate'],
  ['done', 'Evaluated'],
  ['late', 'Late'],
  ['none', 'Not submitted'],
];

export const EvaluateQueue: React.FC<EvaluateQueueProps> = ({
  students,
  tasks,
  evaluatorName,
  onAddStudent,
  onUpdateStudentDetails,
  onSaveEvaluation,
  onUnlockSubmission,
  onClearEvaluation,
  onPreview,
  onOpenTranscript,
  onToast,
}) => {
  const [viewMode, setViewMode] = useState<'students' | 'queue'>('students');
  const [selectedStudentUid, setSelectedStudentUid] = useState<string | null>(null);

  // List filters & sorting
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<AdminStatusFilter>('all');
  const [batchFilter, setBatchFilter] = useState<string>('all');
  const [sortStudentsBy, setSortStudentsBy] = useState<'pending' | 'name' | 'marks' | 'submitted'>('pending');
  const [queueFilter, setQueueFilter] = useState<EvaluateFilter>('todo');

  // Add Trainee inline form
  const [addTraineeOpen, setAddTraineeOpen] = useState(false);
  const [newStuName, setNewStuName] = useState('');
  const [newStuAdm, setNewStuAdm] = useState('');
  const [newStuBatch, setNewStuBatch] = useState('Batch 2026');
  const [newStuYear, setNewStuYear] = useState('2026');

  // Dedicated Student Page state
  const [studentTaskFilter, setStudentTaskFilter] = useState<StudentTaskFilter>('all');
  const [editingStudentInfo, setEditingStudentInfo] = useState(false);
  const [draftDetails, setDraftDetails] = useState<
    Record<string, { name: string; adm: string; batch: string; year: string }>
  >({});
  const [inlineDrafts, setInlineDrafts] = useState<Record<string, InlineEvalDraft>>({});
  const [editingEvalKeys, setEditingEvalKeys] = useState<Record<string, boolean>>({});
  const [confirmClearKey, setConfirmClearKey] = useState<string | null>(null);
  const [openBriefKeys, setOpenBriefKeys] = useState<Record<string, boolean>>({});

  const batches = useMemo(() => {
    const set = new Set<string>();
    Object.values(students).forEach((s) => {
      if (s.batch) set.add(s.batch);
    });
    return Array.from(set).sort();
  }, [students]);

  const maxTotalMarks = useMemo(
    () => tasks.reduce((sum, t) => sum + t.max, 0) || 1,
    [tasks]
  );

  const allRows = useMemo(() => {
    const rows: ReviewTarget[] = [];
    Object.entries(students).forEach(([u, d]) => {
      Object.entries(d.tasks || {}).forEach(([tid, s]) => {
        const t = tasks.find((x) => x.id === tid);
        if (t) rows.push({ u, d, t, s });
      });
    });
    return rows.sort((a, b) => b.s.at.localeCompare(a.s.at));
  }, [students, tasks]);

  const batchMatches = (d: StudentRecord) => {
    if (batchFilter === 'all') return true;
    if (batchFilter === '__none') return !d.batch;
    return d.batch === batchFilter;
  };

  const kpis = useMemo(() => {
    const filteredRows = allRows.filter((r) => batchMatches(r.d));
    const studentCount = Object.values(students).filter(batchMatches).length;
    const evaluatedRows = filteredRows.filter((r) => isEvaluated(r.s));

    const gradeCounts: Record<'A+' | 'A' | 'B' | 'C' | 'D' | 'U', number> = {
      'A+': 0,
      A: 0,
      B: 0,
      C: 0,
      D: 0,
      U: 0,
    };
    evaluatedRows.forEach((r) => {
      const g = r.s.grade;
      if (g && g in gradeCounts) {
        gradeCounts[g as keyof typeof gradeCounts] += 1;
      }
    });

    return {
      submissions: filteredRows.length,
      toEvaluate: filteredRows.filter((r) => !isEvaluated(r.s)).length,
      evaluatedTotal: evaluatedRows.length,
      late: filteredRows.filter((r) => r.s.late).length,
      students: studentCount,
      gradeCounts,
    };
  }, [allRows, students, batchFilter]);

  const filteredStudents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = Object.entries(students).filter(([, d]) => {
      if (!batchMatches(d)) return false;
      const matchesQuery =
        !q ||
        (d.name || '').toLowerCase().includes(q) ||
        (d.adm || '').toLowerCase().includes(q);
      if (!matchesQuery) return false;

      const stuSubs = tasks
        .map((t) => d.tasks[t.id])
        .filter((s): s is NonNullable<typeof s> => Boolean(s));

      if (statusFilter === 'todo') return stuSubs.some((s) => !isEvaluated(s));
      if (statusFilter === 'done') return stuSubs.some((s) => isEvaluated(s));
      if (statusFilter === 'late') return stuSubs.some((s) => s.late);
      return true;
    });

    const getMetrics = (d: StudentRecord) => {
      const subs = tasks.filter((t) => Boolean(d.tasks?.[t.id]));
      const todo = subs.filter((t) => !isEvaluated(d.tasks?.[t.id])).length;
      const marks = subs.reduce((sum, t) => sum + (Number(d.tasks?.[t.id]?.marks) || 0), 0);
      return { submitted: subs.length, todo, marks };
    };

    return [...list].sort(([, a], [, b]) => {
      if (sortStudentsBy === 'name') {
        return (a.name || '').localeCompare(b.name || '');
      }
      const ma = getMetrics(a);
      const mb = getMetrics(b);
      if (sortStudentsBy === 'marks') return mb.marks - ma.marks;
      if (sortStudentsBy === 'submitted') return mb.submitted - ma.submitted;
      // 'pending': most pending first, then submitted count
      if (mb.todo !== ma.todo) return mb.todo - ma.todo;
      return mb.submitted - ma.submitted;
    });
  }, [students, tasks, searchQuery, statusFilter, batchFilter, sortStudentsBy]);

  const queueItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allRows.filter((item) => {
      if (!batchMatches(item.d)) return false;
      const ev = isEvaluated(item.s);
      const matchesQuery =
        !q ||
        (item.d.name || '').toLowerCase().includes(q) ||
        (item.d.adm || '').toLowerCase().includes(q) ||
        item.t.n.toLowerCase().includes(q);
      const matchesFilter =
        queueFilter === 'all' ||
        (queueFilter === 'todo' && !ev) ||
        (queueFilter === 'done' && ev);
      return matchesQuery && matchesFilter;
    });
  }, [allRows, searchQuery, queueFilter, batchFilter]);

  const handleExportCsv = () => {
    const headers = [
      'Student',
      'Admission No',
      'Batch',
      'Year',
      'Task',
      'Submitted',
      'Status',
      'Marks',
      'Max',
      'Grade',
      'Remarks',
      'Evaluated on',
    ];
    const rows = allRows.map((x) => [
      x.d.name,
      x.d.adm || '',
      x.d.batch || '',
      x.d.year || '',
      x.t.k,
      x.s.at,
      getTaskStatus(x.t, x.s),
      x.s.marks !== null && x.s.marks !== undefined ? x.s.marks : '',
      x.t.max,
      x.s.grade || '',
      x.s.fb || '',
      x.s.evAt || '',
    ]);
    const csv = [headers, ...rows]
      .map((row) =>
        row.map((val) => `"${String(val ?? '').replace(/"/g, '""')}"`).join(',')
      )
      .join('\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'zahrawi-submissions.csv';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    onToast('Exported zahrawi-submissions.csv');
  };

  const getStuDraft = (u: string, d: StudentRecord) => {
    return (
      draftDetails[u] || {
        name: d.name || '',
        adm: d.adm || '',
        batch: d.batch || '',
        year: d.year || '',
      }
    );
  };

  const setStuDraftField = (
    u: string,
    d: StudentRecord,
    field: 'name' | 'adm' | 'batch' | 'year',
    value: string
  ) => {
    const cur = getStuDraft(u, d);
    setDraftDetails((prev) => ({
      ...prev,
      [u]: { ...cur, [field]: value },
    }));
  };

  const getInlineDraft = (key: string, s: SubmissionEntry): InlineEvalDraft => {
    if (inlineDrafts[key]) return inlineDrafts[key];
    return {
      marks:
        s.marks !== null && s.marks !== undefined
          ? String(s.marks)
          : '',
      grade: s.grade || '',
      fb: s.fb || '',
    };
  };

  const updateInlineDraft = (
    key: string,
    s: SubmissionEntry,
    patch: Partial<InlineEvalDraft>
  ) => {
    const cur = getInlineDraft(key, s);
    setInlineDrafts((prev) => ({ ...prev, [key]: { ...cur, ...patch } }));
  };

  const handleMarksChangeWithAutoGrade = (
    key: string,
    s: SubmissionEntry,
    taskMax: number,
    rawMarks: string
  ) => {
    const cur = getInlineDraft(key, s);
    if (cur.grade === 'U') {
      updateInlineDraft(key, s, { marks: rawMarks });
      return;
    }
    if (rawMarks.trim() === '') {
      updateInlineDraft(key, s, { marks: rawMarks, grade: '' });
      return;
    }
    const num = Number(rawMarks);
    if (!Number.isNaN(num) && num >= 0 && num <= taskMax) {
      updateInlineDraft(key, s, {
        marks: rawMarks,
        grade: calcSuggestedGrade(num, taskMax),
      });
    } else {
      updateInlineDraft(key, s, { marks: rawMarks });
    }
  };

  const handleSaveInlineEval = (
    uid: string,
    studentName: string,
    task: TaskItem,
    sub: SubmissionEntry
  ) => {
    const key = `${uid}:${task.id}`;
    const d = getInlineDraft(key, sub);
    const isU = d.grade === 'U';

    if (!isU && d.marks.trim() === '') {
      onToast('Enter marks (or select U grade).');
      return;
    }
    const num = isU ? 0 : Number(d.marks);
    if (!isU && (Number.isNaN(num) || num < 0 || num > task.max)) {
      onToast(`Marks must be between 0 and ${task.max}.`);
      return;
    }
    const finalGrade: GradeValue = isU
      ? 'U'
      : d.grade || calcSuggestedGrade(num, task.max);

    onSaveEvaluation(uid, task.id, {
      grade: finalGrade,
      marks: num,
      fb: d.fb.trim(),
      evAt: new Date().toISOString(),
      evBy: evaluatorName || task.g,
    });
    setEditingEvalKeys((prev) => ({ ...prev, [key]: false }));
    setConfirmClearKey(null);
    onToast(
      `Saved · ${studentName} · ${task.k} · ${isU ? 'U' : `${num}/${task.max}`} · ${finalGrade}`
    );
  };

  const startEditingEval = (key: string, sub: SubmissionEntry) => {
    setInlineDrafts((prev) => ({
      ...prev,
      [key]: {
        marks:
          sub.marks !== null && sub.marks !== undefined
            ? String(sub.marks)
            : '',
        grade: sub.grade || '',
        fb: sub.fb || '',
      },
    }));
    setEditingEvalKeys((prev) => ({ ...prev, [key]: true }));
    setConfirmClearKey(null);
  };

  const cancelEditingEval = (key: string) => {
    setInlineDrafts((prev) => {
      const next = { ...prev };
      delete next[key];
      return next;
    });
    setEditingEvalKeys((prev) => ({ ...prev, [key]: false }));
    setConfirmClearKey(null);
  };

  const openStudentPage = (uid: string) => {
    setSelectedStudentUid(uid);
    setStudentTaskFilter('all');
    setEditingStudentInfo(false);
    setEditingEvalKeys({});
    setConfirmClearKey(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // =========================================================================
  // DEDICATED STUDENT EVALUATION PAGE (when a student is opened)
  // =========================================================================
  const selectedStudent = selectedStudentUid ? students[selectedStudentUid] : null;
  if (selectedStudentUid && selectedStudent) {
    const tk = selectedStudent.tasks || {};
    const stuSubs = tasks.filter((t) => Boolean(tk[t.id]));
    const evaluatedCount = stuSubs.filter((t) => isEvaluated(tk[t.id])).length;
    const todoCount = stuSubs.length - evaluatedCount;
    const marksTotal = stuSubs.reduce((sum, t) => {
      const m = tk[t.id]?.marks;
      return sum + (m !== null && m !== undefined ? Number(m) : 0);
    }, 0);
    const pctScore = Math.round((marksTotal / maxTotalMarks) * 100);
    const subProgress = tasks.length > 0 ? (stuSubs.length / tasks.length) * 100 : 0;

    // Order: Submitted tasks first (or matching filter), sorted cleanly by Projects then Assignments
    const visibleTasks = tasks.filter((t) => {
      const sub = tk[t.id];
      if (studentTaskFilter === 'all') return true;
      if (studentTaskFilter === 'p' || studentTaskFilter === 'a')
        return t.type === studentTaskFilter;
      if (studentTaskFilter === 'none') return !sub;
      if (!sub) return false;
      if (studentTaskFilter === 'todo') return !isEvaluated(sub);
      if (studentTaskFilter === 'done') return isEvaluated(sub);
      if (studentTaskFilter === 'late') return sub.late;
      return true;
    });

    const submittedVisible = visibleTasks.filter((t) => Boolean(tk[t.id]));
    const unsubmittedVisible = visibleTasks.filter((t) => !tk[t.id]);

    const studentKeys = filteredStudents.map(([id]) => id);
    const curIndex = studentKeys.indexOf(selectedStudentUid);
    const prevUid = curIndex > 0 ? studentKeys[curIndex - 1] : null;
    const nextUid =
      curIndex >= 0 && curIndex < studentKeys.length - 1
        ? studentKeys[curIndex + 1]
        : null;

    const draft = getStuDraft(selectedStudentUid, selectedStudent);

    return (
      <div className="space-y-6">
        {/* Top Back Navigation & Prev/Next Student Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSelectedStudentUid(null)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to all students
            </button>
            <span className="text-xs text-zinc-500 dark:text-zinc-400 truncate hidden sm:inline">
              Evaluate Submissions ›{' '}
              <strong className="font-semibold text-zinc-900 dark:text-zinc-100">
                {selectedStudent.name}
              </strong>
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={!prevUid}
              onClick={() => prevUid && openStudentPage(prevUid)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 hover:bg-zinc-50 dark:hover:bg-zinc-800 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              Prev
            </button>
            <button
              type="button"
              disabled={!nextUid}
              onClick={() => nextUid && openStudentPage(nextUid)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 hover:bg-zinc-50 dark:hover:bg-zinc-800 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              Next
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Student Profile & KPI Summary Card */}
        <section className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-start gap-3.5 min-w-0">
              <div className="h-11 w-11 shrink-0 rounded-full bg-rose-600 text-white flex items-center justify-center font-display text-base font-bold">
                {(selectedStudent.name || 'S')[0].toUpperCase()}
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-baseline gap-x-2.5">
                  <h2 className="font-display text-xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100">
                    {selectedStudent.name || 'Student'}
                  </h2>
                  {selectedStudent.adm && (
                    <span className="font-mono text-xs text-zinc-500 dark:text-zinc-400">
                      {selectedStudent.adm}
                    </span>
                  )}
                </div>
                <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400 tabular-nums">
                  <span className="font-medium text-sky-700 dark:text-sky-400">
                    {selectedStudent.batch || 'No batch'}
                  </span>
                  {selectedStudent.year && ` · Year ${selectedStudent.year}`}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => onOpenTranscript(selectedStudent)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 hover:bg-zinc-800 dark:hover:bg-zinc-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Award className="h-3.5 w-3.5" />
                Grade sheet
              </button>
              <button
                type="button"
                onClick={() => setEditingStudentInfo((prev) => !prev)}
                className="px-3 py-1.5 text-xs font-medium rounded-lg border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {editingStudentInfo ? 'Close edit' : 'Edit student details'}
              </button>
            </div>
          </div>

          {editingStudentInfo && (
            <div className="pt-4 border-t border-zinc-100 dark:border-zinc-800 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
              <div>
                <label className="block text-[11px] font-medium text-zinc-500 dark:text-zinc-400 mb-1">
                  Name
                </label>
                <input
                  type="text"
                  value={draft.name}
                  onChange={(e) =>
                    setStuDraftField(
                      selectedStudentUid,
                      selectedStudent,
                      'name',
                      e.target.value
                    )
                  }
                  className="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 px-2.5 py-1.5 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-zinc-500 dark:text-zinc-400 mb-1">
                  Admission no.
                </label>
                <input
                  type="text"
                  value={draft.adm}
                  onChange={(e) =>
                    setStuDraftField(
                      selectedStudentUid,
                      selectedStudent,
                      'adm',
                      e.target.value
                    )
                  }
                  className="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 px-2.5 py-1.5 text-xs font-mono"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-zinc-500 dark:text-zinc-400 mb-1">
                  Batch no.
                </label>
                <input
                  type="text"
                  list="evaluate-batch-datalist"
                  value={draft.batch}
                  onChange={(e) =>
                    setStuDraftField(
                      selectedStudentUid,
                      selectedStudent,
                      'batch',
                      e.target.value
                    )
                  }
                  className="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 px-2.5 py-1.5 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-zinc-500 dark:text-zinc-400 mb-1">
                  Year
                </label>
                <input
                  type="text"
                  value={draft.year}
                  onChange={(e) =>
                    setStuDraftField(
                      selectedStudentUid,
                      selectedStudent,
                      'year',
                      e.target.value
                    )
                  }
                  className="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 px-2.5 py-1.5 text-xs tabular-nums"
                />
              </div>
              <div>
                <button
                  type="button"
                  onClick={() => {
                    onUpdateStudentDetails(selectedStudentUid, {
                      name: draft.name.trim() || selectedStudent.name || 'Student',
                      adm: draft.adm.trim() || null,
                      batch: draft.batch.trim() || null,
                      year: draft.year.trim() || null,
                    });
                    setEditingStudentInfo(false);
                    onToast(`Saved details for ${draft.name || selectedStudent.name}.`);
                  }}
                  className="w-full px-3 py-1.5 text-xs font-semibold rounded-lg bg-rose-600 hover:bg-rose-700 text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Save details
                </button>
              </div>
            </div>
          )}

          {/* 4-Column KPI strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-zinc-100 dark:border-zinc-800">
            <div>
              <span className="text-xs text-zinc-500 dark:text-zinc-400">Submitted</span>
              <strong className="mt-0.5 block font-display text-lg font-bold tabular-nums">
                {stuSubs.length}/{tasks.length}
              </strong>
            </div>
            <div>
              <span className="text-xs text-zinc-500 dark:text-zinc-400">Evaluated</span>
              <strong className="mt-0.5 block font-display text-lg font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
                {evaluatedCount}
              </strong>
            </div>
            <div>
              <span className="text-xs text-zinc-500 dark:text-zinc-400">To evaluate</span>
              <strong className="mt-0.5 block font-display text-lg font-bold tabular-nums text-amber-600 dark:text-amber-400">
                {todoCount}
              </strong>
            </div>
            <div>
              <span className="text-xs text-zinc-500 dark:text-zinc-400">Total marks</span>
              <strong className="mt-0.5 block font-mono text-lg font-bold tabular-nums">
                {marksTotal}/{maxTotalMarks}{' '}
                <span className="text-xs font-normal text-zinc-500 dark:text-zinc-400">
                  ({pctScore}%)
                </span>
              </strong>
            </div>
          </div>

          <div className="h-1.5 w-full rounded-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden">
            <div
              className="h-full rounded-full bg-rose-600 dark:bg-rose-500 transition-[width] duration-300"
              style={{ width: `${subProgress}%` }}
            />
          </div>
        </section>

        {/* Task Filter Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1 p-1 rounded-lg bg-zinc-200/70 dark:bg-zinc-800/80">
            {STUDENT_TASK_FILTERS.map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setStudentTaskFilter(key)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  studentTaskFilter === key
                    ? 'bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 shadow-xs font-semibold'
                    : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <span className="text-xs text-zinc-500 dark:text-zinc-400 tabular-nums">
            {submittedVisible.length} submitted · {unsubmittedVisible.length} pending
          </span>
        </div>

        {/* Submitted Projects & Assignments (Direct Evaluation Cards) */}
        <section className="space-y-4">
          <div className="flex items-baseline justify-between border-b border-zinc-200 dark:border-zinc-800 pb-2">
            <h3 className="font-display text-base font-bold tracking-tight">
              Submitted Projects &amp; Assignments ({submittedVisible.length})
            </h3>
          </div>

          {submittedVisible.length === 0 ? (
            <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-8 text-center text-sm text-zinc-500 dark:text-zinc-400">
              No submitted tasks match this filter.
            </div>
          ) : (
            <div className="space-y-4">
              {submittedVisible.map((task) => {
                const sub = tk[task.id]!;
                const key = `${selectedStudentUid}:${task.id}`;
                const evalDraft = getInlineDraft(key, sub);
                const st = getTaskStatus(task, sub);
                const ev = isEvaluated(sub);
                const isU = evalDraft.grade === 'U';

                return (
                  <article
                    key={task.id}
                    className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 space-y-4"
                  >
                    {/* Task Header & Open PDF */}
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
                          <div className="flex flex-wrap items-center gap-2">
                            <h4 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
                              {task.n}
                            </h4>
                          </div>

                          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-zinc-500 dark:text-zinc-400 tabular-nums">
                            <span className="font-medium text-zinc-700 dark:text-zinc-300">
                              {task.k}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>Guide: {task.g}</span>
                            <span aria-hidden="true">·</span>
                            <span>Submitted {formatDateTime(sub.at)}</span>
                            <span aria-hidden="true">·</span>
                            <span>Max {task.max} marks</span>
                            <span aria-hidden="true">·</span>
                            <StatusLabel status={st} />
                          </div>

                          <p className="mt-1.5 text-xs text-zinc-500 dark:text-zinc-400">
                            File: <span className="font-mono text-zinc-700 dark:text-zinc-300">{sub.file}</span>
                            {sub.unlocked && (
                              <span className="ml-2 text-amber-600 dark:text-amber-400 font-medium">
                                · Unlocked for re-submission
                              </span>
                            )}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            onPreview({
                              mode: 'pdf',
                              studentName: selectedStudent.name,
                              adm: selectedStudent.adm,
                              batch: selectedStudent.batch,
                              task,
                              submission: sub,
                            })
                          }
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 hover:bg-zinc-800 dark:hover:bg-zinc-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <FileText className="h-3.5 w-3.5" />
                          Open PDF
                        </button>

                        {sub.video && (
                          <button
                            type="button"
                            onClick={() =>
                              onPreview({
                                mode: 'video',
                                studentName: selectedStudent.name,
                                adm: selectedStudent.adm,
                                batch: selectedStudent.batch,
                                task,
                                submission: sub,
                              })
                            }
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            <Film className="h-3.5 w-3.5" />
                            Video
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Expandable Brief & Grading Criteria for Evaluator */}
                    {((task.briefSections && task.briefSections.length > 0) || task.customBody) && (
                      <div>
                        <button
                          type="button"
                          onClick={() =>
                            setOpenBriefKeys((prev) => ({ ...prev, [key]: !prev[key] }))
                          }
                          className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-600 dark:text-zinc-400 hover:text-rose-600 dark:hover:text-rose-400 transition-colors cursor-pointer"
                        >
                          {openBriefKeys[key] ? (
                            <ChevronDown className="h-3.5 w-3.5" />
                          ) : (
                            <ChevronRight className="h-3.5 w-3.5" />
                          )}
                          <BookOpen className="h-3.5 w-3.5" />
                          <span>{openBriefKeys[key] ? 'Hide brief & grading criteria' : 'View brief & grading criteria'}</span>
                        </button>

                        {openBriefKeys[key] && (
                          <div className="mt-2.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/60 p-3.5 space-y-2.5 text-xs">
                            {task.briefSections?.map((sec) => (
                              <div key={sec.heading}>
                                <h5 className="font-bold text-zinc-900 dark:text-zinc-100 mb-0.5">
                                  {sec.heading}
                                </h5>
                                {sec.paragraphs?.map((p, idx) => (
                                  <p key={idx} className="text-zinc-600 dark:text-zinc-400 leading-relaxed">
                                    {p}
                                  </p>
                                ))}
                                {sec.ordered && (
                                  <ol className="list-decimal pl-5 space-y-0.5 text-zinc-600 dark:text-zinc-400">
                                    {sec.ordered.map((item, idx) => (
                                      <li key={idx}>{item}</li>
                                    ))}
                                  </ol>
                                )}
                                {sec.unordered && (
                                  <ul className="list-disc pl-5 space-y-0.5 text-zinc-600 dark:text-zinc-400">
                                    {sec.unordered.map((item, idx) => (
                                      <li key={idx}>{item}</li>
                                    ))}
                                  </ul>
                                )}
                              </div>
                            ))}
                            {task.customBody && (
                              <div className="space-y-1 text-zinc-600 dark:text-zinc-400 leading-relaxed">
                                {task.customBody.split(/\n+/).map((line, i) => (
                                  <p key={i}>{line}</p>
                                ))}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Evaluation Summary (when saved) OR Direct Evaluation Controls */}
                    {ev && !editingEvalKeys[key] ? (
                      <div className="pt-4 border-t border-zinc-100 dark:border-zinc-800 space-y-3.5">
                        <div className="rounded-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 p-4 space-y-2.5">
                          <div className="flex flex-wrap items-baseline justify-between gap-4">
                            <div className="flex items-baseline gap-6">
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

                            <div className="text-xs text-zinc-500 dark:text-zinc-400">
                              Evaluated by{' '}
                              <span className="font-medium text-zinc-800 dark:text-zinc-200">
                                {sub.evBy || task.g}
                              </span>
                              {sub.evAt && (
                                <span className="tabular-nums">
                                  {' · '}
                                  {formatShortDate(sub.evAt)}
                                </span>
                              )}
                            </div>
                          </div>

                          {sub.fb ? (
                            <p className="pt-2.5 border-t border-zinc-200/80 dark:border-zinc-800 text-xs leading-relaxed text-zinc-700 dark:text-zinc-300">
                              <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                                Remarks:{' '}
                              </span>
                              {sub.fb}
                            </p>
                          ) : (
                            <p className="pt-2.5 border-t border-zinc-200/80 dark:border-zinc-800 text-xs text-zinc-400 dark:text-zinc-500">
                              No remarks added.
                            </p>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={() => startEditingEval(key, sub)}
                              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 hover:bg-zinc-800 dark:hover:bg-zinc-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                              Edit evaluation
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                onUnlockSubmission(selectedStudentUid, task.id)
                              }
                              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                            >
                              <Unlock className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
                              Allow re-submission
                            </button>
                          </div>

                          <button
                            type="button"
                            onClick={() => {
                              if (confirmClearKey !== key) {
                                setConfirmClearKey(key);
                                return;
                              }
                              onClearEvaluation(selectedStudentUid, task.id);
                              setInlineDrafts((prev) => {
                                const next = { ...prev };
                                delete next[key];
                                return next;
                              });
                              setEditingEvalKeys((prev) => ({ ...prev, [key]: false }));
                              setConfirmClearKey(null);
                            }}
                            className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                              confirmClearKey === key
                                ? 'border-red-500 bg-red-600 text-white'
                                : 'border-zinc-200 dark:border-zinc-700 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30'
                            }`}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            {confirmClearKey === key
                              ? 'Tap again to clear'
                              : 'Clear evaluation'}
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="pt-4 border-t border-zinc-100 dark:border-zinc-800 space-y-3.5">
                        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
                          <div className="sm:col-span-3">
                            <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                              Marks (out of {task.max})
                            </label>
                            <input
                              type="number"
                              min={0}
                              max={task.max}
                              step={0.5}
                              disabled={isU}
                              value={isU ? '0' : evalDraft.marks}
                              onChange={(e) =>
                                handleMarksChangeWithAutoGrade(
                                  key,
                                  sub,
                                  task.max,
                                  e.target.value
                                )
                              }
                              placeholder={`0 – ${task.max}`}
                              className="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 px-3 py-2 text-sm font-mono tabular-nums disabled:opacity-50"
                            />
                          </div>

                          <div className="sm:col-span-4">
                            <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                              Grade
                            </label>
                            <select
                              value={evalDraft.grade}
                              onChange={(e) => {
                                const g = e.target.value as GradeValue;
                                updateInlineDraft(key, sub, {
                                  grade: g,
                                  marks: g === 'U' ? '0' : evalDraft.marks,
                                });
                              }}
                              className="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 px-3 py-2 text-sm"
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

                          <div className="sm:col-span-5 flex items-center gap-2">
                            <button
                              type="button"
                              disabled={isU}
                              onClick={() => {
                                if (evalDraft.marks.trim() === '') {
                                  onToast('Enter marks first.');
                                  return;
                                }
                                const num = Number(evalDraft.marks);
                                if (Number.isNaN(num) || num < 0 || num > task.max) {
                                  onToast(`Marks must be between 0 and ${task.max}.`);
                                  return;
                                }
                                const sug = calcSuggestedGrade(num, task.max);
                                updateInlineDraft(key, sub, { grade: sug });
                              }}
                              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-50 dark:hover:bg-zinc-800 disabled:opacity-45 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                            >
                              <Sparkles className="h-3.5 w-3.5 text-amber-500" />
                              Suggest grade
                            </button>

                            {ev && sub.evAt && (
                              <span className="text-xs text-emerald-700 dark:text-emerald-400 truncate">
                                Evaluated {formatShortDate(sub.evAt)}
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="space-y-2">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <label className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
                              Remarks
                            </label>
                            <div className="flex flex-wrap gap-1.5">
                              {QUICK_REMARKS.map((chip) => (
                                <button
                                  key={chip}
                                  type="button"
                                  onClick={() =>
                                    updateInlineDraft(key, sub, {
                                      fb: evalDraft.fb.trim()
                                        ? `${evalDraft.fb.trim()}. ${chip}`
                                        : chip,
                                    })
                                  }
                                  className="px-2 py-0.5 text-[11px] rounded-md border border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
                                >
                                  + {chip}
                                </button>
                              ))}
                            </div>
                          </div>

                          <textarea
                            rows={2}
                            value={evalDraft.fb}
                            onChange={(e) =>
                              updateInlineDraft(key, sub, { fb: e.target.value })
                            }
                            placeholder="Write feedback or remarks for the student…"
                            className="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 px-3 py-2 text-sm"
                          />
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                handleSaveInlineEval(
                                  selectedStudentUid,
                                  selectedStudent.name,
                                  task,
                                  sub
                                )
                              }
                              className="px-4 py-2 text-xs font-semibold rounded-lg bg-rose-600 hover:bg-rose-700 text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                            >
                              {ev ? 'Save changes' : 'Save evaluation'}
                            </button>

                            {ev && (
                              <button
                                type="button"
                                onClick={() => cancelEditingEval(key)}
                                className="inline-flex items-center gap-1 px-3 py-2 text-xs font-medium rounded-lg border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                              >
                                <X className="h-3.5 w-3.5" />
                                Cancel
                              </button>
                            )}

                            <button
                              type="button"
                              onClick={() =>
                                onUnlockSubmission(selectedStudentUid, task.id)
                              }
                              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                            >
                              <Unlock className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
                              Allow re-submission
                            </button>
                          </div>

                          {ev && (
                            <button
                              type="button"
                              onClick={() => {
                                if (confirmClearKey !== key) {
                                  setConfirmClearKey(key);
                                  return;
                                }
                                onClearEvaluation(selectedStudentUid, task.id);
                                setInlineDrafts((prev) => {
                                  const next = { ...prev };
                                  delete next[key];
                                  return next;
                                });
                                setEditingEvalKeys((prev) => ({ ...prev, [key]: false }));
                                setConfirmClearKey(null);
                              }}
                              className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                                confirmClearKey === key
                                  ? 'border-red-500 bg-red-600 text-white'
                                  : 'border-zinc-200 dark:border-zinc-700 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30'
                              }`}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              {confirmClearKey === key
                                ? 'Tap again to clear'
                                : 'Clear evaluation'}
                            </button>
                          )}
                        </div>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* Remaining Pending / Not Submitted Tasks */}
        {unsubmittedVisible.length > 0 && (
          <section className="space-y-3">
            <div className="flex items-baseline justify-between border-b border-zinc-200 dark:border-zinc-800 pb-2">
              <h3 className="font-display text-base font-bold tracking-tight text-zinc-700 dark:text-zinc-300">
                Not Yet Submitted ({unsubmittedVisible.length})
              </h3>
            </div>

            <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 divide-y divide-zinc-100 dark:divide-zinc-800">
              {unsubmittedVisible.map((task) => {
                const st = getTaskStatus(task, undefined);
                return (
                  <div
                    key={task.id}
                    className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-xs"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="font-mono font-semibold text-zinc-500 dark:text-zinc-400 w-7 shrink-0">
                        {task.no}
                      </span>
                      <div className="min-w-0">
                        <p className="font-medium text-zinc-800 dark:text-zinc-200 truncate">
                          {task.n}
                        </p>
                        <p className="text-zinc-500 dark:text-zinc-400 tabular-nums mt-0.5">
                          {task.k} · Guide: {task.g} · Due {formatDueDate(task.d)} · {task.max} marks
                        </p>
                      </div>
                    </div>
                    <StatusLabel status={st} />
                  </div>
                );
              })}
            </div>
          </section>
        )}

        <datalist id="evaluate-batch-datalist">
          {batches.map((b) => (
            <option key={b} value={b} />
          ))}
        </datalist>
      </div>
    );
  }

  // =========================================================================
  // MAIN EVALUATE LIST VIEW (By Student cards OR Rapid Queue)
  // =========================================================================
  return (
    <div className="space-y-6">
      {/* KPI Overview + Cohort Grade Distribution */}
      <section className="space-y-3">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4">
            <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
              Total submissions
            </span>
            <strong className="mt-1.5 block font-display text-2xl font-bold tracking-tight tabular-nums">
              {kpis.submissions}
            </strong>
          </div>
          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4">
            <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
              To evaluate
            </span>
            <strong className="mt-1.5 block font-display text-2xl font-bold tracking-tight tabular-nums text-amber-600 dark:text-amber-400">
              {kpis.toEvaluate}
            </strong>
          </div>
          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4">
            <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
              Late submissions
            </span>
            <strong className="mt-1.5 block font-display text-2xl font-bold tracking-tight tabular-nums text-red-600 dark:text-red-400">
              {kpis.late}
            </strong>
          </div>
          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4">
            <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
              Active trainees
            </span>
            <strong className="mt-1.5 block font-display text-2xl font-bold tracking-tight tabular-nums">
              {kpis.students}
            </strong>
          </div>
        </div>

        {/* Grade Distribution Strip */}
        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-zinc-800 dark:text-zinc-200">
              Grade Distribution ({kpis.evaluatedTotal} evaluated)
            </span>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-zinc-600 dark:text-zinc-400 tabular-nums">
              <span>A+: <strong className="text-emerald-700 dark:text-emerald-400">{kpis.gradeCounts['A+']}</strong></span>
              <span aria-hidden="true">·</span>
              <span>A: <strong className="text-emerald-600 dark:text-emerald-400">{kpis.gradeCounts.A}</strong></span>
              <span aria-hidden="true">·</span>
              <span>B: <strong className="text-sky-700 dark:text-sky-400">{kpis.gradeCounts.B}</strong></span>
              <span aria-hidden="true">·</span>
              <span>C: <strong className="text-amber-600 dark:text-amber-400">{kpis.gradeCounts.C}</strong></span>
              <span aria-hidden="true">·</span>
              <span>D: <strong className="text-orange-600 dark:text-orange-400">{kpis.gradeCounts.D}</strong></span>
              <span aria-hidden="true">·</span>
              <span>U: <strong className="text-red-600 dark:text-red-400">{kpis.gradeCounts.U}</strong></span>
            </div>
          </div>

          <div className="h-2 w-full rounded-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden flex">
            {kpis.evaluatedTotal > 0 &&
              (
                [
                  ['A+', 'bg-emerald-600'],
                  ['A', 'bg-emerald-500'],
                  ['B', 'bg-sky-500'],
                  ['C', 'bg-amber-500'],
                  ['D', 'bg-orange-500'],
                  ['U', 'bg-red-600'],
                ] as const
              ).map(([g, colorCls]) => {
                const count = kpis.gradeCounts[g];
                if (!count) return null;
                const widthPct = (count / kpis.evaluatedTotal) * 100;
                return (
                  <div
                    key={g}
                    title={`${g}: ${count}`}
                    className={`${colorCls} h-full transition-[width] duration-300`}
                    style={{ width: `${widthPct}%` }}
                  />
                );
              })}
          </div>
        </div>
      </section>

      {/* Mode Switch + Add Trainee / Export Toolbar */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center gap-1 rounded-lg bg-zinc-200/70 dark:bg-zinc-800/80 p-1">
            <button
              type="button"
              onClick={() => setViewMode('students')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                viewMode === 'students'
                  ? 'bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 shadow-xs font-semibold'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100'
              }`}
            >
              By Student ({filteredStudents.length})
            </button>
            <button
              type="button"
              onClick={() => setViewMode('queue')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                viewMode === 'queue'
                  ? 'bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 shadow-xs font-semibold'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100'
              }`}
            >
              Rapid Queue ({kpis.toEvaluate} pending)
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setAddTraineeOpen((prev) => !prev)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-rose-600 hover:bg-rose-700 text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <UserPlus className="h-3.5 w-3.5" />
              {addTraineeOpen ? 'Close form' : 'Add trainee'}
            </button>

            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              Export CSV
            </button>
          </div>
        </div>

        {/* Inline Add Trainee Form */}
        {addTraineeOpen && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!newStuName.trim() || !newStuAdm.trim()) {
                onToast('Enter trainee name and admission number.');
                return;
              }
              onAddStudent({
                name: newStuName.trim(),
                adm: newStuAdm.trim(),
                batch: newStuBatch.trim() || 'Batch 2026',
                year: newStuYear.trim() || '2026',
              });
              setNewStuName('');
              setNewStuAdm('');
              setAddTraineeOpen(false);
            }}
            className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end"
          >
            <div>
              <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                Full name
              </label>
              <input
                type="text"
                value={newStuName}
                onChange={(e) => setNewStuName(e.target.value)}
                placeholder="e.g. Mariyam Jasmin"
                className="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                Admission no.
              </label>
              <input
                type="text"
                value={newStuAdm}
                onChange={(e) => setNewStuAdm(e.target.value)}
                placeholder="e.g. ZQ2026-019"
                className="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 px-3 py-2 text-xs font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                Batch
              </label>
              <input
                type="text"
                value={newStuBatch}
                onChange={(e) => setNewStuBatch(e.target.value)}
                placeholder="Batch 2026"
                className="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                Year
              </label>
              <input
                type="text"
                value={newStuYear}
                onChange={(e) => setNewStuYear(e.target.value)}
                placeholder="2026"
                className="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 px-3 py-2 text-xs tabular-nums"
              />
            </div>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold rounded-lg bg-rose-600 hover:bg-rose-700 text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Enroll trainee
            </button>
          </form>
        )}

        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-4 relative">
            <Search className="h-4 w-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search name or admission no.…"
              className="w-full rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 pl-9 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500/30 focus:border-rose-500"
            />
          </div>

          <div className="md:col-span-3">
            <select
              value={batchFilter}
              onChange={(e) => setBatchFilter(e.target.value)}
              aria-label="Filter by batch"
              className="w-full rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500/30 focus:border-rose-500"
            >
              <option value="all">All batches</option>
              {batches.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
              <option value="__none">No batch assigned</option>
            </select>
          </div>

          <div className="md:col-span-3">
            {viewMode === 'students' ? (
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as AdminStatusFilter)}
                aria-label="Filter by status"
                className="w-full rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500/30 focus:border-rose-500"
              >
                <option value="all">All statuses</option>
                <option value="todo">To evaluate</option>
                <option value="done">Evaluated</option>
                <option value="late">Late submissions</option>
              </select>
            ) : (
              <select
                value={queueFilter}
                onChange={(e) => setQueueFilter(e.target.value as EvaluateFilter)}
                aria-label="Filter queue"
                className="w-full rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500/30 focus:border-rose-500"
              >
                <option value="todo">To evaluate</option>
                <option value="done">Evaluated</option>
                <option value="all">All submissions</option>
              </select>
            )}
          </div>

          {viewMode === 'students' && (
            <div className="md:col-span-2">
              <select
                value={sortStudentsBy}
                onChange={(e) =>
                  setSortStudentsBy(e.target.value as 'pending' | 'name' | 'marks' | 'submitted')
                }
                aria-label="Sort trainees"
                className="w-full rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500/30 focus:border-rose-500"
              >
                <option value="pending">Sort: Pending</option>
                <option value="name">Sort: Name</option>
                <option value="marks">Sort: Score</option>
                <option value="submitted">Sort: Submitted</option>
              </select>
            </div>
          )}
        </div>
      </div>

      {/* BY STUDENT VIEW (clicking any student opens their dedicated evaluation page) */}
      {viewMode === 'students' && (
        <>
          {filteredStudents.length === 0 ? (
            <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-10 text-center text-sm text-zinc-500 dark:text-zinc-400">
              No students match your current filters.
            </div>
          ) : (
            <div className="space-y-3">
              {filteredStudents.map(([uid, student]) => {
                const tk = student.tasks || {};
                const stuSubs = tasks.filter((t) => Boolean(tk[t.id]));
                const evaluatedCount = stuSubs.filter((t) => isEvaluated(tk[t.id])).length;
                const todoCount = stuSubs.length - evaluatedCount;
                const lateCount = stuSubs.filter((t) => tk[t.id]?.late).length;
                const marksTotal = stuSubs.reduce((sum, t) => {
                  const m = tk[t.id]?.marks;
                  return sum + (m !== null && m !== undefined ? Number(m) : 0);
                }, 0);
                const pctScore = Math.round((marksTotal / maxTotalMarks) * 100);
                const subProgress = tasks.length > 0 ? (stuSubs.length / tasks.length) * 100 : 0;

                return (
                  <button
                    key={uid}
                    type="button"
                    onClick={() => openStudentPage(uid)}
                    className="w-full text-left rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4 sm:p-5 hover:border-rose-300 dark:hover:border-rose-800 hover:bg-zinc-50/70 dark:hover:bg-zinc-800/30 transition-colors cursor-pointer group"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3.5 min-w-0">
                        <div className="h-9 w-9 shrink-0 rounded-full bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 flex items-center justify-center font-display text-sm font-bold">
                          {(student.name || 'S')[0].toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-baseline gap-x-2">
                            <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100 group-hover:text-rose-600 dark:group-hover:text-rose-400 transition-colors">
                              {student.name || 'Student'}
                            </h3>
                            {student.adm && (
                              <span className="font-mono text-xs text-zinc-500 dark:text-zinc-400">
                                {student.adm}
                              </span>
                            )}
                          </div>

                          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-zinc-500 dark:text-zinc-400 tabular-nums">
                            <span
                              className={
                                student.batch
                                  ? 'text-sky-700 dark:text-sky-400 font-medium'
                                  : 'text-amber-600 dark:text-amber-400'
                              }
                            >
                              {student.batch || 'No batch'}
                            </span>
                            {student.year && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span>{student.year}</span>
                              </>
                            )}
                            <span aria-hidden="true">·</span>
                            <span>
                              {stuSubs.length}/{tasks.length} submitted
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="text-emerald-700 dark:text-emerald-400 font-medium">
                              {evaluatedCount} evaluated
                            </span>
                            {todoCount > 0 && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="text-amber-600 dark:text-amber-400 font-medium">
                                  {todoCount} to evaluate
                                </span>
                              </>
                            )}
                            {lateCount > 0 && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="text-red-600 dark:text-red-400 font-medium">
                                  {lateCount} late
                                </span>
                              </>
                            )}
                            <span aria-hidden="true">·</span>
                            <span className="font-mono">
                              Marks {marksTotal}/{maxTotalMarks} ({pctScore}%)
                            </span>
                          </div>
                        </div>
                      </div>

                      <span className="inline-flex items-center gap-1 text-xs font-medium text-zinc-500 dark:text-zinc-400 group-hover:text-rose-600 dark:group-hover:text-rose-400 pt-1 shrink-0 transition-colors">
                        <span className="hidden sm:inline">Open &amp; evaluate</span>
                        <ChevronRight className="h-4 w-4" />
                      </span>
                    </div>

                    <div className="mt-3 h-1 w-full rounded-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-rose-600 dark:bg-rose-500"
                        style={{ width: `${subProgress}%` }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* RAPID QUEUE VIEW */}
      {viewMode === 'queue' && (
        <>
          {queueItems.length === 0 ? (
            <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-10 text-center text-sm text-zinc-500 dark:text-zinc-400">
              {queueFilter === 'todo'
                ? 'All submitted tasks have been evaluated.'
                : 'No submissions match your search.'}
            </div>
          ) : (
            <div className="space-y-4">
              {queueItems.map((item) => {
                const { u, d, t, s } = item;
                const key = `${u}:${t.id}`;
                const draft = getInlineDraft(key, s);
                const ev = isEvaluated(s);
                const isU = draft.grade === 'U';

                let liveGrade: string = '—';
                if (isU) {
                  liveGrade = 'U';
                } else if (draft.marks.trim() !== '') {
                  const num = Number(draft.marks);
                  if (!Number.isNaN(num)) {
                    liveGrade = calcSuggestedGrade(num, t.max);
                  }
                }

                return (
                  <article
                    key={key}
                    className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 space-y-4"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                      <div className="flex items-start gap-3.5 min-w-0">
                        <span
                          className={`font-mono text-xs font-semibold h-9 w-9 shrink-0 rounded-lg flex items-center justify-center border ${
                            t.type === 'p'
                              ? 'bg-sky-50 dark:bg-sky-950/50 border-sky-200 dark:border-sky-900 text-sky-700 dark:text-sky-300'
                              : 'bg-rose-50 dark:bg-rose-950/50 border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300'
                          }`}
                        >
                          {t.no}
                        </span>

                        <div className="min-w-0">
                          <div className="flex flex-wrap items-baseline gap-x-2">
                            <button
                              type="button"
                              onClick={() => openStudentPage(u)}
                              className="text-sm font-bold text-zinc-900 dark:text-zinc-100 hover:text-rose-600 dark:hover:text-rose-400 transition-colors cursor-pointer"
                            >
                              {d.name || 'Student'}
                            </button>
                            <span className="text-xs text-zinc-500 dark:text-zinc-400 font-mono">
                              {d.adm || '—'}
                              {d.batch ? ` · ${d.batch}` : ''}
                            </span>
                          </div>
                          <p className="text-xs text-zinc-600 dark:text-zinc-300 mt-0.5">
                            {t.k} · {t.n}
                          </p>
                          <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-zinc-500 dark:text-zinc-400 tabular-nums">
                            <span>Evaluator: {t.g}</span>
                            <span aria-hidden="true">·</span>
                            <span>Submitted {formatShortDate(s.at)}</span>
                            {s.late && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="font-semibold text-red-600 dark:text-red-400">
                                  Late
                                </span>
                              </>
                            )}
                            <span aria-hidden="true">·</span>
                            {ev ? (
                              <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-medium">
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                Evaluated by {s.evBy || t.g}
                                {s.evAt ? ` · ${formatShortDate(s.evAt)}` : ''}
                              </span>
                            ) : (
                              <span className="text-amber-600 dark:text-amber-400 font-medium">
                                Not evaluated
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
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
                            Video
                          </button>
                        )}
                      </div>
                    </div>

                    {ev && !editingEvalKeys[key] ? (
                      <div className="pt-3 border-t border-zinc-100 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-4">
                        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs">
                          <div>
                            <span className="text-zinc-500 dark:text-zinc-400">Grade: </span>
                            <span
                              className={`font-display text-sm font-extrabold ${
                                s.grade === 'U'
                                  ? 'text-red-600 dark:text-red-400'
                                  : 'text-emerald-700 dark:text-emerald-400'
                              }`}
                            >
                              {s.grade || '—'}
                            </span>
                          </div>
                          {s.grade !== 'U' && s.marks !== null && (
                            <div>
                              <span className="text-zinc-500 dark:text-zinc-400">Marks: </span>
                              <span className="font-mono font-semibold tabular-nums">
                                {s.marks}/{t.max}
                              </span>
                            </div>
                          )}
                          <div className="text-zinc-600 dark:text-zinc-300 max-w-xl">
                            <span className="text-zinc-500 dark:text-zinc-400">Remarks: </span>
                            {s.fb || '—'}
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => startEditingEval(key, s)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          Edit
                        </button>
                      </div>
                    ) : (
                      <div className="pt-3 border-t border-zinc-100 dark:border-zinc-800 grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
                        <div className="md:col-span-3">
                          <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                            Marks (out of {t.max})
                          </label>
                          <input
                            type="number"
                            min={0}
                            max={t.max}
                            step={0.5}
                            disabled={isU}
                            value={isU ? '0' : draft.marks}
                            onChange={(e) =>
                              handleMarksChangeWithAutoGrade(key, s, t.max, e.target.value)
                            }
                            placeholder={`0 – ${t.max}`}
                            className="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 px-3 py-2 text-sm font-mono tabular-nums disabled:opacity-50"
                          />
                          <label className="mt-2 inline-flex items-center gap-1.5 text-xs text-zinc-600 dark:text-zinc-400 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={isU}
                              onChange={(e) =>
                                updateInlineDraft(key, s, {
                                  grade: e.target.checked ? 'U' : '',
                                  marks: e.target.checked ? '0' : draft.marks,
                                })
                              }
                              className="rounded border-zinc-300 text-red-600 focus:ring-red-500"
                            />
                            U grade (plagiarism, 0 marks)
                          </label>
                        </div>

                        <div className="md:col-span-2">
                          <span className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                            Grade (auto)
                          </span>
                          <div
                            className={`font-display text-2xl font-extrabold tabular-nums pt-1 ${
                              liveGrade === 'U'
                                ? 'text-red-600 dark:text-red-400'
                                : liveGrade === '—'
                                  ? 'text-zinc-400'
                                  : 'text-emerald-700 dark:text-emerald-400'
                            }`}
                          >
                            {liveGrade}
                          </div>
                        </div>

                        <div className="md:col-span-5">
                          <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                            Remarks
                          </label>
                          <textarea
                            rows={2}
                            value={draft.fb}
                            onChange={(e) =>
                              updateInlineDraft(key, s, { fb: e.target.value })
                            }
                            placeholder="Write remarks for trainee…"
                            className="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 px-3 py-1.5 text-sm"
                          />
                        </div>

                        <div className="md:col-span-2 md:pt-5 flex flex-wrap justify-end gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              handleSaveInlineEval(u, d.name || 'Student', t, s)
                            }
                            className="w-full md:w-auto px-4 py-2 text-xs font-semibold rounded-lg bg-rose-600 hover:bg-rose-700 text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            {ev ? 'Save' : 'Submit'}
                          </button>
                          {ev && (
                            <button
                              type="button"
                              onClick={() => cancelEditingEval(key)}
                              className="w-full md:w-auto px-3 py-2 text-xs font-medium rounded-lg border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                            >
                              Cancel
                            </button>
                          )}
                        </div>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
};
