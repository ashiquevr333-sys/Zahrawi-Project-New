import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  CheckSquare,
  ClipboardList,
  FileUp,
  GraduationCap,
  Layers,
  Menu,
  Moon,
  ShieldCheck,
  Sun,
  X,
} from 'lucide-react';
import type {
  AdminTab,
  CurriculumModule,
  CustomTaskInput,
  PortalPanel,
  ReviewTarget,
  StudentRecord,
  StudentTab,
  SubmissionEntry,
} from './types/portal';
import {
  CURRENT_STUDENT_UID,
  INITIAL_CURRICULUM_MODULES,
  INITIAL_STUDENTS,
  buildTaskCatalog,
  isEvaluated,
} from './data/curriculum';
import { StudentPortal } from './components/StudentPortal';
import { CurriculumView } from './components/CurriculumView';
import { AdminDashboard } from './components/AdminDashboard';
import { EvaluateQueue } from './components/EvaluateQueue';
import { ReviewDrawer } from './components/ReviewDrawer';
import {
  DocumentPreviewModal,
  type PreviewTarget,
} from './components/DocumentPreviewModal';
import { TranscriptModal } from './components/TranscriptModal';

const STORAGE_KEY = 'zahrawi_portal_state_v1';
const THEME_KEY = 'zahrawi_portal_theme';

interface PersistedState {
  students: Record<string, StudentRecord>;
  customTasks: CustomTaskInput[];
  modules?: CurriculumModule[];
  activeStudentUid?: string;
}

function loadInitialState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as PersistedState;
      if (parsed && parsed.students && typeof parsed.students === 'object') {
        return {
          students: parsed.students,
          customTasks: Array.isArray(parsed.customTasks) ? parsed.customTasks : [],
          modules: Array.isArray(parsed.modules)
            ? parsed.modules
            : INITIAL_CURRICULUM_MODULES,
          activeStudentUid:
            parsed.activeStudentUid && parsed.students[parsed.activeStudentUid]
              ? parsed.activeStudentUid
              : CURRENT_STUDENT_UID,
        };
      }
    }
  } catch {
    // Fallback to seed data
  }
  return {
    students: INITIAL_STUDENTS,
    customTasks: [],
    modules: INITIAL_CURRICULUM_MODULES,
    activeStudentUid: CURRENT_STUDENT_UID,
  };
}

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

export default function App() {
  const initial = useMemo(() => loadInitialState(), []);
  const [students, setStudents] = useState<Record<string, StudentRecord>>(
    initial.students
  );
  const [customTasks, setCustomTasks] = useState<CustomTaskInput[]>(
    initial.customTasks
  );
  const [modules, setModules] = useState<CurriculumModule[]>(
    initial.modules || INITIAL_CURRICULUM_MODULES
  );
  const [activeStudentUid, setActiveStudentUid] = useState<string>(
    initial.activeStudentUid || CURRENT_STUDENT_UID
  );

  // Separated top-level workspaces: Student Panel vs Admin Panel
  const [portalPanel, setPortalPanel] = useState<PortalPanel>('student');
  const [studentTab, setStudentTab] = useState<StudentTab>('submissions');
  const [adminTab, setAdminTab] = useState<AdminTab>('evaluate');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(THEME_KEY);
      if (saved === 'dark') return true;
      if (saved === 'light') return false;
    } catch {
      // ignore
    }
    return false;
  });

  const [reviewTarget, setReviewTarget] = useState<ReviewTarget | null>(null);
  const [previewTarget, setPreviewTarget] = useState<PreviewTarget | null>(null);
  const [transcriptStudent, setTranscriptStudent] = useState<StudentRecord | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(THEME_KEY, darkMode ? 'dark' : 'light');
    } catch {
      // ignore
    }
  }, [darkMode]);

  useEffect(() => {
    try {
      const payload: PersistedState = {
        students,
        customTasks,
        modules,
        activeStudentUid,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      try {
        const lightStudents: Record<string, StudentRecord> = {};
        Object.entries(students).forEach(([uid, rec]) => {
          const cleanTasks: Record<string, SubmissionEntry> = {};
          Object.entries(rec.tasks || {}).forEach(([tid, sub]) => {
            cleanTasks[tid] = {
              ...sub,
              url: sub.url.startsWith('data:') ? `sample://${tid}/${uid}` : sub.url,
              video: null,
            };
          });
          lightStudents[uid] = { ...rec, tasks: cleanTasks };
        });
        localStorage.setItem(
          STORAGE_KEY,
          JSON.stringify({
            students: lightStudents,
            customTasks,
            modules,
            activeStudentUid,
          })
        );
      } catch {
        // ignore
      }
    }
  }, [students, customTasks, modules, activeStudentUid]);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMsg(null);
    }, 3400);
  }, []);

  const tasks = useMemo(() => buildTaskCatalog(customTasks), [customTasks]);

  const currentStudent: StudentRecord = useMemo(() => {
    return (
      students[activeStudentUid] ||
      students[CURRENT_STUDENT_UID] ||
      Object.values(students)[0] || {
        uid: CURRENT_STUDENT_UID,
        name: 'Fathima Nasrin',
        adm: 'ZQ2025-014',
        batch: 'Batch 2025',
        year: '2026',
        tasks: {},
      }
    );
  }, [students, activeStudentUid]);

  const studentList = useMemo(
    () =>
      Object.values(students).sort((a, b) =>
        (a.name || '').localeCompare(b.name || '')
      ),
    [students]
  );

  const pendingEvalCount = useMemo(() => {
    let count = 0;
    Object.values(students).forEach((stu) => {
      Object.entries(stu.tasks || {}).forEach(([tid, sub]) => {
        if (tasks.some((t) => t.id === tid) && !isEvaluated(sub)) {
          count += 1;
        }
      });
    });
    return count;
  }, [students, tasks]);

  const handleSaveCurrentDetails = (details: {
    name: string;
    adm: string;
    batch: string;
    year: string;
  }) => {
    const uid = currentStudent.uid;
    setStudents((prev) => ({
      ...prev,
      [uid]: {
        ...(prev[uid] || currentStudent),
        name: details.name,
        adm: details.adm,
        batch: details.batch,
        year: details.year,
      },
    }));
  };

  const handleSubmitTask = async (
    taskId: string,
    payload: { file: File; videoFile?: File | null; late: boolean }
  ) => {
    const uid = currentStudent.uid;
    let fileUrl = URL.createObjectURL(payload.file);
    if (payload.file.size <= 2 * 1024 * 1024) {
      try {
        fileUrl = await fileToDataUrl(payload.file);
      } catch {
        // keep object URL
      }
    }

    const videoUrl = payload.videoFile
      ? URL.createObjectURL(payload.videoFile)
      : null;

    setStudents((prev) => {
      const cur = prev[uid] || currentStudent;
      const existing = cur.tasks[taskId];
      const nextEntry: SubmissionEntry = {
        file: payload.file.name,
        url: fileUrl,
        isSample: false,
        video: videoUrl || existing?.video || null,
        videoName: payload.videoFile?.name || existing?.videoName || null,
        at: new Date().toISOString(),
        late: payload.late,
        unlocked: false,
        marks: null,
        grade: null,
        fb: '',
        evAt: null,
        evBy: null,
      };
      return {
        ...prev,
        [uid]: {
          ...cur,
          tasks: {
            ...cur.tasks,
            [taskId]: nextEntry,
          },
        },
      };
    });
  };

  const handleAddStudent = (details: {
    name: string;
    adm: string;
    batch: string;
    year: string;
  }) => {
    const uid = `stu-${Date.now().toString(36)}`;
    setStudents((prev) => ({
      ...prev,
      [uid]: {
        uid,
        name: details.name,
        adm: details.adm,
        batch: details.batch,
        year: details.year,
        tasks: {},
      },
    }));
    showToast(`Enrolled ${details.name} (${details.adm}).`);
  };

  const handleUpdateStudentDetails = (
    uid: string,
    details: { name: string; adm: string | null; batch: string | null; year: string | null }
  ) => {
    setStudents((prev) => {
      const cur = prev[uid];
      if (!cur) return prev;
      return {
        ...prev,
        [uid]: {
          ...cur,
          ...details,
        },
      };
    });
  };

  const handleSaveEvaluation = (
    uid: string,
    taskId: string,
    patch: Partial<SubmissionEntry>,
    goNext = false
  ) => {
    let updatedStudent: StudentRecord | null = null;
    setStudents((prev) => {
      const cur = prev[uid];
      const existing = cur?.tasks?.[taskId];
      if (!cur || !existing) return prev;
      updatedStudent = {
        ...cur,
        tasks: {
          ...cur.tasks,
          [taskId]: {
            ...existing,
            ...patch,
          },
        },
      };
      return {
        ...prev,
        [uid]: updatedStudent,
      };
    });

    const taskObj = tasks.find((t) => t.id === taskId);
    if (!goNext) {
      if (reviewTarget && taskObj && updatedStudent) {
        showToast(
          `Saved evaluation · ${(updatedStudent as StudentRecord).name} · ${taskObj.k}`
        );
      }
      setReviewTarget(null);
      return;
    }

    const stu = students[uid];
    if (stu) {
      const nextTask = tasks.find(
        (t) =>
          t.id !== taskId &&
          stu.tasks[t.id] &&
          !isEvaluated(stu.tasks[t.id])
      );
      if (nextTask && stu.tasks[nextTask.id]) {
        setReviewTarget({
          u: uid,
          d: updatedStudent || stu,
          t: nextTask,
          s: stu.tasks[nextTask.id],
        });
        showToast(`Saved ${taskObj?.no || ''}. Opened next pending task.`);
        return;
      }
    }

    showToast(`All submitted tasks of ${stu?.name || 'student'} are evaluated.`);
    setReviewTarget(null);
  };

  const handleUnlockSubmission = (uid: string, taskId: string) => {
    setStudents((prev) => {
      const cur = prev[uid];
      const existing = cur?.tasks?.[taskId];
      if (!cur || !existing) return prev;
      return {
        ...prev,
        [uid]: {
          ...cur,
          tasks: {
            ...cur.tasks,
            [taskId]: {
              ...existing,
              unlocked: true,
            },
          },
        },
      };
    });
    showToast('Unlocked. Trainee can now re-submit this task.');
    setReviewTarget(null);
  };

  const handleClearEvaluation = (uid: string, taskId: string) => {
    setStudents((prev) => {
      const cur = prev[uid];
      const existing = cur?.tasks?.[taskId];
      if (!cur || !existing) return prev;
      return {
        ...prev,
        [uid]: {
          ...cur,
          tasks: {
            ...cur.tasks,
            [taskId]: {
              ...existing,
              marks: null,
              grade: null,
              fb: '',
              evAt: null,
              evBy: null,
            },
          },
        },
      };
    });
    showToast('Evaluation cleared.');
    setReviewTarget(null);
  };

  const handleAddCustomTask = (task: CustomTaskInput) => {
    setCustomTasks((prev) => [...prev, task]);
  };

  const handleUpdateCustomTask = (updated: CustomTaskInput) => {
    setCustomTasks((prev) =>
      prev.map((t) => (t.id === updated.id ? updated : t))
    );
  };

  const handleDeleteCustomTask = (taskId: string) => {
    setCustomTasks((prev) => prev.filter((t) => t.id !== taskId));
  };

  const handleAddModule = (mod: CurriculumModule) => {
    setModules((prev) => [...prev, mod]);
  };

  const handleUpdateModule = (updated: CurriculumModule) => {
    setModules((prev) => prev.map((m) => (m.id === updated.id ? updated : m)));
  };

  const handleDeleteModule = (modId: string) => {
    setModules((prev) => prev.filter((m) => m.id !== modId));
  };

  const handleExportBackup = () => {
    const backup = {
      exportedAt: new Date().toISOString(),
      programme: 'Zahrawi Teacher Development Programme',
      modules,
      customTasks,
      students,
    };
    const blob = new Blob([JSON.stringify(backup, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `zahrawi-portal-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast('Downloaded portal backup JSON.');
  };

  const handleDownloadHtml = async () => {
    try {
      let htmlText = '';
      if (window.location.protocol === 'file:') {
        htmlText = '<!doctype html>\n' + document.documentElement.outerHTML;
      } else {
        const res = await fetch('./Zahrawi_Submission_Portal.html');
        if (!res.ok) throw new Error('Failed to fetch standalone HTML');
        htmlText = await res.text();
      }
      const blob = new Blob([htmlText], { type: 'text/html;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'Zahrawi_Submission_Portal.html';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      showToast('Downloaded standalone Zahrawi_Submission_Portal.html.');
    } catch {
      showToast('Could not download standalone HTML.');
    }
  };

  const handleDownloadSourceZip = async () => {
    try {
      if (window.location.protocol === 'file:') {
        showToast('Open the web portal URL to download the full source ZIP archive.');
        return;
      }
      const res = await fetch('./zahrawi-portal-source.zip');
      if (!res.ok) throw new Error('Failed to fetch source archive');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'Zahrawi_Submission_Portal_Source.zip';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      showToast('Downloaded full source code archive (Zahrawi_Submission_Portal_Source.zip).');
    } catch {
      showToast('Could not download source archive.');
    }
  };

  const handleResetSampleData = () => {
    setStudents(INITIAL_STUDENTS);
    setCustomTasks([]);
    setModules(INITIAL_CURRICULUM_MODULES);
    setActiveStudentUid(CURRENT_STUDENT_UID);
    showToast('Restored initial cohort sample data.');
  };

  const studentNavItems: Array<{
    id: StudentTab;
    label: string;
    Icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: 'submissions', label: 'My Submissions', Icon: FileUp },
    { id: 'curriculum', label: 'Curriculum', Icon: BookOpen },
  ];

  const adminNavItems: Array<{
    id: AdminTab;
    label: string;
    Icon: React.ComponentType<{ className?: string }>;
    count?: number;
  }> = [
    {
      id: 'evaluate',
      label: 'Evaluate Queue',
      Icon: CheckSquare,
      count: pendingEvalCount,
    },
    {
      id: 'tasks',
      label: 'Projects & Assignments',
      Icon: ClipboardList,
    },
    {
      id: 'modules',
      label: 'Curriculum & Syllabus',
      Icon: Layers,
    },
  ];

  const headerInfo =
    portalPanel === 'student'
      ? studentTab === 'submissions'
        ? {
            crumb: 'Student Panel › My Submissions',
            title: 'Assignments & Projects',
            sub: 'Zahrawi Teacher Development Programme 2025–2028 · Upload each task as a PDF. Once you submit, it is final. Ask your guide if you need an unlock.',
          }
        : {
            crumb: 'Student Panel › Curriculum & Rubric',
            title: 'Curriculum & Grading Rubric',
            sub: 'Read-only programme syllabus, core modules, assessment deadlines, full project briefs, and percentage grading thresholds.',
          }
      : adminTab === 'evaluate'
        ? {
            crumb: 'Admin Panel › Evaluate Queue',
            title: 'Admin Panel · Evaluate Submissions',
            sub: 'Track cohort progress, inspect grade distribution, enroll trainees, review PDFs, assign marks, unlock re-submissions, and export CSV reports.',
          }
        : adminTab === 'tasks'
          ? {
              crumb: 'Admin Panel › Projects & Assignments',
              title: 'Admin Panel · Assessment Schedule & Guides',
              sub: 'Add, edit, duplicate, or delete Projects and Assignments, and export portal backups or standalone archives.',
            }
          : {
              crumb: 'Admin Panel › Curriculum & Syllabus',
              title: 'Admin Panel · Programme Modules & Syllabus',
              sub: 'Add, edit, or delete core curriculum modules shown read-only inside the Student Panel.',
            };

  const isAdminPanel = portalPanel === 'admin';

  return (
    <div className="min-h-screen flex bg-[#f7f6f2] dark:bg-[#090d16] text-zinc-900 dark:text-zinc-100">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 border-r border-zinc-200 dark:border-zinc-800/90 bg-white dark:bg-[#0c111e]">
        <div className="h-14 flex items-center justify-between px-5 border-b border-zinc-200 dark:border-zinc-800/90">
          <span className="font-display text-xl font-extrabold tracking-tight text-zinc-900 dark:text-zinc-100 whitespace-nowrap">
            Zee<span className="text-rose-600 dark:text-rose-400">Que</span>
          </span>
          <span className="text-[11px] font-medium text-zinc-400 dark:text-zinc-500 whitespace-nowrap">
            Zahrawi
          </span>
        </div>

        {/* Distinct Panel Switcher (Student Panel vs Admin Panel) */}
        <div className="px-3 pt-4 pb-3 border-b border-zinc-100 dark:border-zinc-800/80">
          <p className="px-1 pb-1.5 text-[11px] font-semibold text-zinc-400 dark:text-zinc-500">
            Select Workspace
          </p>
          <div
            className="grid grid-cols-2 gap-1 rounded-lg bg-zinc-100 dark:bg-zinc-900 p-1 border border-zinc-200/70 dark:border-zinc-800"
            role="tablist"
            aria-label="Switch between Student Panel and Admin Panel"
          >
            <button
              type="button"
              role="tab"
              aria-selected={portalPanel === 'student'}
              onClick={() => setPortalPanel('student')}
              className={`flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-md text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                portalPanel === 'student'
                  ? 'bg-rose-600 text-white shadow-2xs'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100'
              }`}
            >
              <GraduationCap className="h-3.5 w-3.5 shrink-0" />
              <span>Student</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={portalPanel === 'admin'}
              onClick={() => setPortalPanel('admin')}
              className={`flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-md text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                portalPanel === 'admin'
                  ? 'bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 shadow-2xs'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100'
              }`}
            >
              <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
              <span>Admin</span>
            </button>
          </div>
        </div>

        {/* Panel-Specific Navigation */}
        <nav
          className="flex-1 px-3 py-4 space-y-1 overflow-y-auto"
          aria-label={isAdminPanel ? 'Admin Panel navigation' : 'Student Panel navigation'}
        >
          {!isAdminPanel ? (
            <>
              <p className="px-3 pb-1.5 text-[11px] font-semibold text-rose-600 dark:text-rose-400">
                Student Panel
              </p>
              {studentNavItems.map(({ id, label, Icon }) => {
                const active = studentTab === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setStudentTab(id)}
                    className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 font-semibold'
                        : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800/60 hover:text-zinc-900 dark:hover:text-zinc-100'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span className="truncate">{label}</span>
                  </button>
                );
              })}
            </>
          ) : (
            <>
              <p className="px-3 pb-1.5 text-[11px] font-semibold text-zinc-700 dark:text-zinc-300">
                Admin Panel
              </p>
              {adminNavItems.map(({ id, label, Icon, count }) => {
                const active = adminTab === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setAdminTab(id)}
                    className={`w-full flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 font-semibold'
                        : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800/60 hover:text-zinc-900 dark:hover:text-zinc-100'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <Icon className="h-4 w-4 shrink-0" />
                      <span className="truncate">{label}</span>
                    </span>
                    {typeof count === 'number' && count > 0 && (
                      <span
                        className={`font-mono text-xs font-semibold tabular-nums ${
                          active
                            ? 'text-amber-300 dark:text-rose-600'
                            : 'text-amber-600 dark:text-amber-400'
                        }`}
                      >
                        {count}
                      </span>
                    )}
                  </button>
                );
              })}
            </>
          )}
        </nav>

        {/* Panel-Specific Sidebar Footer */}
        <div className="p-4 border-t border-zinc-200 dark:border-zinc-800/90 space-y-3">
          {!isAdminPanel && (
            <div>
              <label
                htmlFor="active-trainee-select"
                className="block text-[11px] font-medium text-zinc-500 dark:text-zinc-400 mb-1"
              >
                Active trainee profile
              </label>
              <select
                id="active-trainee-select"
                value={currentStudent.uid}
                onChange={(e) => {
                  setActiveStudentUid(e.target.value);
                  const chosen = students[e.target.value];
                  if (chosen) showToast(`Switched trainee view to ${chosen.name}`);
                }}
                className="w-full rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 px-2.5 py-1.5 text-xs font-medium text-zinc-800 dark:text-zinc-200"
              >
                {studentList.map((stu) => (
                  <option key={stu.uid} value={stu.uid}>
                    {stu.name} ({stu.adm || 'New'})
                  </option>
                ))}
              </select>
            </div>
          )}

          <button
            type="button"
            onClick={() => setDarkMode((prev) => !prev)}
            className="w-full flex items-center justify-between px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-800 text-xs font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800/60 transition-colors cursor-pointer"
          >
            <span className="flex items-center gap-2">
              {darkMode ? (
                <Sun className="h-3.5 w-3.5 text-amber-400" />
              ) : (
                <Moon className="h-3.5 w-3.5 text-zinc-500" />
              )}
              <span>{darkMode ? 'Light theme' : 'Dark theme'}</span>
            </span>
          </button>

          {!isAdminPanel ? (
            <div className="flex items-center gap-2.5 px-1">
              <div className="h-8 w-8 rounded-full bg-rose-600 text-white flex items-center justify-center font-display text-xs font-bold shrink-0">
                {(currentStudent.name || 'Z')[0].toUpperCase()}
              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold truncate">{currentStudent.name}</p>
                <p className="text-[11px] text-zinc-500 dark:text-zinc-400 font-mono truncate">
                  {currentStudent.adm || 'Trainee'}
                </p>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-2.5 px-1">
              <div className="h-8 w-8 rounded-full bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 flex items-center justify-center font-display text-xs font-bold shrink-0">
                R
              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold truncate">Rubeena</p>
                <p className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
                  Guide &amp; Programme Admin
                </p>
              </div>
            </div>
          )}
        </div>
      </aside>

      {/* Mobile Drawer Navigation */}
      {mobileNavOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden bg-zinc-950/50 backdrop-blur-xs"
          onClick={() => setMobileNavOpen(false)}
        >
          <div
            className="w-64 h-full bg-white dark:bg-[#0c111e] border-r border-zinc-200 dark:border-zinc-800 p-4 flex flex-col justify-between"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-zinc-200 dark:border-zinc-800">
                <span className="font-display text-lg font-extrabold tracking-tight">
                  Zee<span className="text-rose-600 dark:text-rose-400">Que</span>
                </span>
                <button
                  type="button"
                  onClick={() => setMobileNavOpen(false)}
                  aria-label="Close menu"
                  className="p-1.5 rounded-lg text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-1 rounded-lg bg-zinc-100 dark:bg-zinc-900 p-1 border border-zinc-200/70 dark:border-zinc-800">
                <button
                  type="button"
                  onClick={() => setPortalPanel('student')}
                  className={`py-2 rounded-md text-xs font-semibold cursor-pointer ${
                    !isAdminPanel
                      ? 'bg-rose-600 text-white'
                      : 'text-zinc-600 dark:text-zinc-400'
                  }`}
                >
                  Student Panel
                </button>
                <button
                  type="button"
                  onClick={() => setPortalPanel('admin')}
                  className={`py-2 rounded-md text-xs font-semibold cursor-pointer ${
                    isAdminPanel
                      ? 'bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900'
                      : 'text-zinc-600 dark:text-zinc-400'
                  }`}
                >
                  Admin Panel
                </button>
              </div>

              <nav className="space-y-1">
                {!isAdminPanel
                  ? studentNavItems.map(({ id, label, Icon }) => {
                      const active = studentTab === id;
                      return (
                        <button
                          key={id}
                          type="button"
                          onClick={() => {
                            setStudentTab(id);
                            setMobileNavOpen(false);
                          }}
                          className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium cursor-pointer ${
                            active
                              ? 'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 font-semibold'
                              : 'text-zinc-600 dark:text-zinc-400'
                          }`}
                        >
                          <Icon className="h-4 w-4" />
                          <span>{label}</span>
                        </button>
                      );
                    })
                  : adminNavItems.map(({ id, label, Icon, count }) => {
                      const active = adminTab === id;
                      return (
                        <button
                          key={id}
                          type="button"
                          onClick={() => {
                            setAdminTab(id);
                            setMobileNavOpen(false);
                          }}
                          className={`w-full flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium cursor-pointer ${
                            active
                              ? 'bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 font-semibold'
                              : 'text-zinc-600 dark:text-zinc-400'
                          }`}
                        >
                          <span className="flex items-center gap-2.5">
                            <Icon className="h-4 w-4" />
                            <span>{label}</span>
                          </span>
                          {typeof count === 'number' && count > 0 && (
                            <span className="font-mono text-xs font-semibold tabular-nums text-amber-600 dark:text-amber-400">
                              {count}
                            </span>
                          )}
                        </button>
                      );
                    })}
              </nav>
            </div>

            <div className="space-y-3">
              {!isAdminPanel && (
                <select
                  value={currentStudent.uid}
                  onChange={(e) => setActiveStudentUid(e.target.value)}
                  aria-label="Switch trainee"
                  className="w-full rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 px-2.5 py-2 text-xs font-medium"
                >
                  {studentList.map((stu) => (
                    <option key={stu.uid} value={stu.uid}>
                      {stu.name}
                    </option>
                  ))}
                </select>
              )}

              <button
                type="button"
                onClick={() => setDarkMode((prev) => !prev)}
                className="w-full flex items-center gap-2 px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-800 text-xs font-medium cursor-pointer"
              >
                {darkMode ? <Sun className="h-3.5 w-3.5 text-amber-400" /> : <Moon className="h-3.5 w-3.5" />}
                <span>{darkMode ? 'Light theme' : 'Dark theme'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-20 h-14 border-b border-zinc-200 dark:border-zinc-800/90 bg-white/90 dark:bg-[#0c111e]/90 backdrop-blur-md px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden h-9 w-9 inline-flex items-center justify-center rounded-lg border border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-300 cursor-pointer shrink-0"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="text-xs text-zinc-500 dark:text-zinc-400 truncate">
              <span className="hidden sm:inline">Zahrawi Portal</span>
              <span className="hidden sm:inline mx-1.5" aria-hidden="true">
                ›
              </span>
              <span
                className={`font-semibold ${
                  isAdminPanel
                    ? 'text-zinc-900 dark:text-zinc-100'
                    : 'text-rose-600 dark:text-rose-400'
                }`}
              >
                {headerInfo.crumb}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {/* Top Bar Quick Panel Switcher */}
            <div className="hidden sm:inline-flex items-center gap-1 rounded-lg bg-zinc-100 dark:bg-zinc-900 p-1 border border-zinc-200/80 dark:border-zinc-800">
              <button
                type="button"
                onClick={() => setPortalPanel('student')}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  !isAdminPanel
                    ? 'bg-rose-600 text-white'
                    : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100'
                }`}
              >
                <GraduationCap className="h-3.5 w-3.5" />
                Student Panel
              </button>
              <button
                type="button"
                onClick={() => setPortalPanel('admin')}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  isAdminPanel
                    ? 'bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900'
                    : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100'
                }`}
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                Admin Panel
                {pendingEvalCount > 0 && (
                  <span
                    className={`font-mono text-[11px] tabular-nums ${
                      isAdminPanel
                        ? 'text-amber-300 dark:text-rose-600'
                        : 'text-amber-600 dark:text-amber-400'
                    }`}
                  >
                    ({pendingEvalCount})
                  </span>
                )}
              </button>
            </div>

            <button
              type="button"
              onClick={() => setDarkMode((prev) => !prev)}
              aria-label="Toggle theme"
              className="lg:hidden h-9 w-9 inline-flex items-center justify-center rounded-lg border border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-300 cursor-pointer"
            >
              {darkMode ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4" />}
            </button>

            <div className="flex items-center gap-2 text-xs font-medium whitespace-nowrap shrink-0">
              <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                {isAdminPanel ? 'Rubeena (Guide)' : currentStudent.name}
              </span>
            </div>
          </div>
        </header>

        {/* Viewport Container */}
        <main className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          <div className="mb-6 sm:mb-8">
            {/* Mobile-only Separated Panel Toggle */}
            <div className="mb-4 sm:hidden grid grid-cols-2 gap-1.5 rounded-lg bg-zinc-200/70 dark:bg-zinc-800/80 p-1">
              <button
                type="button"
                onClick={() => setPortalPanel('student')}
                className={`flex items-center justify-center gap-1.5 py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                  !isAdminPanel
                    ? 'bg-rose-600 text-white'
                    : 'text-zinc-600 dark:text-zinc-400'
                }`}
              >
                <GraduationCap className="h-3.5 w-3.5" />
                Student Panel
              </button>
              <button
                type="button"
                onClick={() => setPortalPanel('admin')}
                className={`flex items-center justify-center gap-1.5 py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                  isAdminPanel
                    ? 'bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900'
                    : 'text-zinc-600 dark:text-zinc-400'
                }`}
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                Admin Panel
              </button>
            </div>

            <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-balance">
              {headerInfo.title}
            </h1>
            <p className="mt-1.5 text-sm text-zinc-600 dark:text-zinc-400 max-w-3xl leading-relaxed">
              {headerInfo.sub}
            </p>

            {/* Student Panel Sub-navigation (Mobile & Quick Switch) */}
            {!isAdminPanel && (
              <div className="mt-4 lg:hidden inline-flex flex-wrap items-center gap-1 rounded-lg bg-zinc-200/70 dark:bg-zinc-800/80 p-1">
                {studentNavItems.map(({ id, label }) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setStudentTab(id)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      studentTab === id
                        ? 'bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 shadow-xs font-semibold'
                        : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            )}

            {/* Admin Panel Internal Tab Bar (Evaluate Queue inside Admin Panel) */}
            {isAdminPanel && (
              <div
                className="mt-5 inline-flex flex-wrap items-center gap-1 rounded-lg bg-zinc-200/75 dark:bg-zinc-800/85 p-1"
                role="tablist"
                aria-label="Admin Panel sections"
              >
                {adminNavItems.map(({ id, label, Icon, count }) => {
                  const active = adminTab === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setAdminTab(id)}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? 'bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 shadow-xs'
                          : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                      <span>{label}</span>
                      {typeof count === 'number' && count > 0 && (
                        <span className="font-mono text-[11px] font-bold tabular-nums text-amber-600 dark:text-amber-400">
                          ({count})
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* STUDENT PANEL */}
          {portalPanel === 'student' && (
            <>
              {studentTab === 'submissions' && (
                <StudentPortal
                  key={currentStudent.uid}
                  student={currentStudent}
                  tasks={tasks}
                  onSaveDetails={handleSaveCurrentDetails}
                  onSubmitTask={handleSubmitTask}
                  onPreview={setPreviewTarget}
                  onOpenTranscript={() => setTranscriptStudent(currentStudent)}
                  onToast={showToast}
                />
              )}

              {studentTab === 'curriculum' && (
                <CurriculumView
                  tasks={tasks}
                  modules={modules}
                  onGoToSubmissions={() => setStudentTab('submissions')}
                />
              )}
            </>
          )}

          {/* ADMIN PANEL (includes Evaluate Queue inside Admin Panel) */}
          {portalPanel === 'admin' && (
            <>
              {adminTab === 'evaluate' && (
                <EvaluateQueue
                  students={students}
                  tasks={tasks}
                  evaluatorName="Rubeena"
                  onAddStudent={handleAddStudent}
                  onUpdateStudentDetails={handleUpdateStudentDetails}
                  onSaveEvaluation={(uid, tid, patch) =>
                    handleSaveEvaluation(uid, tid, patch, false)
                  }
                  onUnlockSubmission={handleUnlockSubmission}
                  onClearEvaluation={handleClearEvaluation}
                  onPreview={setPreviewTarget}
                  onOpenTranscript={setTranscriptStudent}
                  onToast={showToast}
                />
              )}

              {(adminTab === 'tasks' || adminTab === 'modules') && (
                <AdminDashboard
                  section={adminTab}
                  tasks={tasks}
                  customTasks={customTasks}
                  modules={modules}
                  onAddCustomTask={handleAddCustomTask}
                  onUpdateCustomTask={handleUpdateCustomTask}
                  onDeleteCustomTask={handleDeleteCustomTask}
                  onAddModule={handleAddModule}
                  onUpdateModule={handleUpdateModule}
                  onDeleteModule={handleDeleteModule}
                  onExportBackup={handleExportBackup}
                  onDownloadHtml={handleDownloadHtml}
                  onDownloadSourceZip={handleDownloadSourceZip}
                  onResetSampleData={handleResetSampleData}
                  onToast={showToast}
                />
              )}
            </>
          )}
        </main>
      </div>

      {/* Review Slide-over Drawer */}
      <ReviewDrawer
        target={reviewTarget}
        evaluatorName="Rubeena"
        onClose={() => setReviewTarget(null)}
        onSaveEvaluation={handleSaveEvaluation}
        onUnlockSubmission={handleUnlockSubmission}
        onClearEvaluation={handleClearEvaluation}
        onPreview={setPreviewTarget}
        onToast={showToast}
      />

      {/* In-App PDF & Video Preview Modal */}
      <DocumentPreviewModal
        target={previewTarget}
        onClose={() => setPreviewTarget(null)}
      />

      {/* Academic Grade Sheet / Transcript Modal */}
      <TranscriptModal
        student={transcriptStudent}
        tasks={tasks}
        onClose={() => setTranscriptStudent(null)}
      />

      {/* Toast Notification */}
      {toastMsg && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 px-4 py-2.5 text-xs font-medium shadow-xl max-w-[90vw] text-center"
        >
          {toastMsg}
        </div>
      )}
    </div>
  );
}
