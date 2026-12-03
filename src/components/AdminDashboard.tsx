import React, { useRef, useState } from 'react';
import {
  BookOpen,
  Copy,
  Download,
  Eye,
  FileArchive,
  FileCode,
  Pencil,
  Plus,
  RotateCcw,
  Save,
  Trash2,
  User,
  X,
} from 'lucide-react';
import type {
  CurriculumModule,
  CustomTaskInput,
  TaskItem,
  TaskType,
} from '../types/portal';
import { formatDueDate } from '../data/curriculum';

interface AdminDashboardProps {
  section?: 'tasks' | 'modules' | 'all';
  tasks: TaskItem[];
  customTasks: CustomTaskInput[];
  modules: CurriculumModule[];
  onAddCustomTask: (task: CustomTaskInput) => void;
  onUpdateCustomTask: (task: CustomTaskInput) => void;
  onDeleteCustomTask: (taskId: string) => void;
  onAddModule: (mod: CurriculumModule) => void;
  onUpdateModule: (mod: CurriculumModule) => void;
  onDeleteModule: (modId: string) => void;
  onExportBackup: () => void;
  onDownloadHtml: () => void;
  onDownloadSourceZip: () => void;
  onResetSampleData: () => void;
  onToast: (msg: string) => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  section = 'all',
  tasks,
  customTasks,
  modules,
  onAddCustomTask,
  onUpdateCustomTask,
  onDeleteCustomTask,
  onAddModule,
  onUpdateModule,
  onDeleteModule,
  onExportBackup,
  onDownloadHtml,
  onDownloadSourceZip,
  onResetSampleData,
  onToast,
}) => {
  // Assessment Schedule (Projects & Assignments) form state
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [newType, setNewType] = useState<TaskType>('p');
  const [newMax, setNewMax] = useState<string>('10');
  const [newTitle, setNewTitle] = useState('');
  const [newGuide, setNewGuide] = useState('');
  const [newDue, setNewDue] = useState('');
  const [newBody, setNewBody] = useState('');
  const [showGuide, setShowGuide] = useState(true);
  const [showDue, setShowDue] = useState(true);
  const [showMarks, setShowMarks] = useState(true);
  const [showBrief, setShowBrief] = useState(true);
  const [allowVideo, setAllowVideo] = useState(false);
  const [showLivePreview, setShowLivePreview] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  // Programme Modules & Syllabus form state
  const [moduleFormOpen, setModuleFormOpen] = useState(false);
  const [editingModuleId, setEditingModuleId] = useState<string | null>(null);
  const [modCode, setModCode] = useState('');
  const [modTitle, setModTitle] = useState('');
  const [modTerm, setModTerm] = useState('');
  const [modGuide, setModGuide] = useState('');
  const [modHours, setModHours] = useState('');
  const [modDescription, setModDescription] = useState('');
  const [modTopicsText, setModTopicsText] = useState('');
  const [confirmDeleteModId, setConfirmDeleteModId] = useState<string | null>(null);

  const formRef = useRef<HTMLElement>(null);
  const moduleSectionRef = useRef<HTMLElement>(null);

  const resetForm = () => {
    setEditingTaskId(null);
    setNewType('p');
    setNewMax('10');
    setNewTitle('');
    setNewGuide('');
    setNewDue('');
    setNewBody('');
    setShowGuide(true);
    setShowDue(true);
    setShowMarks(true);
    setShowBrief(true);
    setAllowVideo(false);
  };

  const handleStartEdit = (task: TaskItem) => {
    const raw = customTasks.find((c) => c.id === task.id);
    setEditingTaskId(task.id);
    setNewType(raw?.type || task.type);
    setNewMax(String(raw?.max ?? task.max));
    setNewTitle(raw?.n || task.n);
    setNewGuide(raw?.g || task.g);
    setNewDue(raw?.d || task.d);
    setNewBody(raw?.b ?? task.customBody ?? '');
    setShowGuide(raw?.sh ? raw.sh.g : task.sh?.g ?? true);
    setShowDue(raw?.sh ? raw.sh.d : task.sh?.d ?? true);
    setShowMarks(raw?.sh ? raw.sh.m : task.sh?.m ?? true);
    setShowBrief(raw?.sh ? raw.sh.b : task.sh?.b ?? true);
    setAllowVideo(raw ? Boolean(raw.vid) : Boolean(task.vid));
    setConfirmDeleteId(null);
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleDuplicateTask = (task: TaskItem) => {
    const raw = customTasks.find((c) => c.id === task.id);
    setEditingTaskId(null);
    setNewType(raw?.type || task.type);
    setNewMax(String(raw?.max ?? task.max));
    setNewTitle(`${raw?.n || task.n} (Copy)`);
    setNewGuide(raw?.g || task.g);
    setNewDue(raw?.d || task.d);
    setNewBody(raw?.b ?? task.customBody ?? '');
    setShowGuide(raw?.sh ? raw.sh.g : task.sh?.g ?? true);
    setShowDue(raw?.sh ? raw.sh.d : task.sh?.d ?? true);
    setShowMarks(raw?.sh ? raw.sh.m : task.sh?.m ?? true);
    setShowBrief(raw?.sh ? raw.sh.b : task.sh?.b ?? true);
    setAllowVideo(raw ? Boolean(raw.vid) : Boolean(task.vid));
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    onToast('Loaded a copy into the form. Adjust details and click Add task.');
  };

  const handleSubmitForm = (e: React.FormEvent) => {
    e.preventDefault();
    const title = newTitle.trim();
    const maxVal = Number(newMax);
    if (!title) {
      onToast('Enter a task title.');
      return;
    }
    if (!newDue) {
      onToast('Choose a due date.');
      return;
    }
    if (!(maxVal > 0)) {
      onToast('Enter valid max marks.');
      return;
    }

    if (editingTaskId) {
      const existing = customTasks.find((c) => c.id === editingTaskId);
      onUpdateCustomTask({
        id: editingTaskId,
        type: newType,
        n: title,
        g: newGuide.trim() || 'Guide',
        d: newDue,
        max: maxVal,
        b: newBody.trim(),
        sh: { g: showGuide, d: showDue, m: showMarks, b: showBrief },
        vid: allowVideo,
        at: existing?.at || new Date().toISOString(),
      });
      resetForm();
      onToast('Task updated across Curriculum and My Submissions.');
      return;
    }

    onAddCustomTask({
      id: `x${Date.now().toString(36)}`,
      type: newType,
      n: title,
      g: newGuide.trim() || 'Guide',
      d: newDue,
      max: maxVal,
      b: newBody.trim(),
      sh: { g: showGuide, d: showDue, m: showMarks, b: showBrief },
      vid: allowVideo,
      at: new Date().toISOString(),
    });

    resetForm();
    onToast('Added task to Assessment Schedule and Trainee Submissions.');
  };

  const resetModuleForm = () => {
    setModuleFormOpen(false);
    setEditingModuleId(null);
    setModCode('');
    setModTitle('');
    setModTerm('');
    setModGuide('');
    setModHours('');
    setModDescription('');
    setModTopicsText('');
  };

  const openAddModule = () => {
    const nextNum = modules.length + 1;
    setEditingModuleId(null);
    setModCode(`M${nextNum}`);
    setModTitle('');
    setModTerm('Year 1 · 2026–2027');
    setModGuide('');
    setModHours('40 hrs');
    setModDescription('');
    setModTopicsText('');
    setConfirmDeleteModId(null);
    setModuleFormOpen(true);
    setTimeout(
      () => moduleSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }),
      20
    );
  };

  const openEditModule = (mod: CurriculumModule) => {
    setEditingModuleId(mod.id);
    setModCode(mod.code);
    setModTitle(mod.title);
    setModTerm(mod.term);
    setModGuide(mod.guide);
    setModHours(mod.hours || '');
    setModDescription(mod.description);
    setModTopicsText(mod.topics.join('\n'));
    setConfirmDeleteModId(null);
    setModuleFormOpen(true);
    setTimeout(
      () => moduleSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }),
      20
    );
  };

  const handleSaveModule = (e: React.FormEvent) => {
    e.preventDefault();
    const code = modCode.trim() || `M${modules.length + 1}`;
    const title = modTitle.trim();
    if (!title) {
      onToast('Enter a module title.');
      return;
    }
    const topics = modTopicsText
      .split(/\n|,/)
      .map((s) => s.trim())
      .filter(Boolean);

    if (editingModuleId) {
      const existing = modules.find((m) => m.id === editingModuleId);
      onUpdateModule({
        id: editingModuleId,
        code,
        title,
        term: modTerm.trim() || 'Programme Term',
        guide: modGuide.trim() || 'Guide',
        hours: modHours.trim() || undefined,
        description: modDescription.trim(),
        topics,
        custom: existing?.custom,
      });
      resetModuleForm();
      onToast(`Updated curriculum module ${code}.`);
      return;
    }

    onAddModule({
      id: `mod-${Date.now().toString(36)}`,
      code,
      title,
      term: modTerm.trim() || 'Programme Term',
      guide: modGuide.trim() || 'Guide',
      hours: modHours.trim() || undefined,
      description: modDescription.trim(),
      topics,
      custom: true,
    });
    resetModuleForm();
    onToast(`Added ${code} · ${title} to Curriculum.`);
  };

  const addedTasks = tasks.filter((t) => t.custom);
  const editingTaskMeta = editingTaskId
    ? addedTasks.find((t) => t.id === editingTaskId)
    : null;

  const showTasksSection = section === 'all' || section === 'tasks';
  const showModulesSection = section === 'all' || section === 'modules';

  return (
    <div className="space-y-6">
      {/* Add / Edit Assessment Schedule Deliverables (Projects & Assignments) */}
      {showTasksSection && (
      <section
        ref={formRef}
        className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 sm:p-6 space-y-5"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-3 border-b border-zinc-100 dark:border-zinc-800 pb-3">
          <div>
            <h2 className="font-display text-base font-bold tracking-tight">
              {editingTaskId
                ? `Edit ${editingTaskMeta ? editingTaskMeta.k : 'Deliverable'}`
                : 'Assessment Schedule & Guides — Add Project or Assignment'}
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
              {editingTaskId
                ? 'Update title, guide, due date, marks, or visibility settings.'
                : 'Published immediately to Curriculum and trainee My Submissions.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onDownloadSourceZip}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 hover:bg-zinc-800 dark:hover:bg-zinc-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FileArchive className="h-3.5 w-3.5" />
              Download full code (.zip)
            </button>

            <button
              type="button"
              onClick={onDownloadHtml}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FileCode className="h-3.5 w-3.5 text-rose-600 dark:text-rose-400" />
              Download HTML
            </button>

            <button
              type="button"
              onClick={onExportBackup}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              Export backup JSON
            </button>

            <button
              type="button"
              onClick={() => {
                if (!confirmReset) {
                  setConfirmReset(true);
                  return;
                }
                onResetSampleData();
                setConfirmReset(false);
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                confirmReset
                  ? 'border-red-500 bg-red-600 text-white'
                  : 'border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-50 dark:hover:bg-zinc-800'
              }`}
            >
              <RotateCcw className="h-3.5 w-3.5" />
              {confirmReset ? 'Confirm reset sample data' : 'Reset sample data'}
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmitForm} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                Type
              </label>
              <select
                value={newType}
                onChange={(e) => setNewType(e.target.value as TaskType)}
                className="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 px-3 py-2 text-sm"
              >
                <option value="p">Project</option>
                <option value="a">Assignment</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                Max marks
              </label>
              <input
                type="number"
                min={1}
                value={newMax}
                onChange={(e) => setNewMax(e.target.value)}
                className="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 px-3 py-2 text-sm font-mono tabular-nums"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
              Title / Prompt
            </label>
            <input
              type="text"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="e.g. Lesson plan on shapes for LKG"
              className="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 px-3 py-2 text-sm"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                Guide (evaluator)
              </label>
              <input
                type="text"
                value={newGuide}
                onChange={(e) => setNewGuide(e.target.value)}
                placeholder="Guide name"
                className="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                Due date
              </label>
              <input
                type="date"
                value={newDue}
                onChange={(e) => setNewDue(e.target.value)}
                className="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 px-3 py-2 text-sm tabular-nums"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
              Instructions / brief (optional)
            </label>
            <textarea
              rows={4}
              value={newBody}
              onChange={(e) => setNewBody(e.target.value)}
              placeholder="What students should do, word limit, grading criteria…"
              className="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 px-3 py-2 text-sm"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
            <div>
              <span className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-2">
                Show to students
              </span>
              <div className="flex flex-wrap gap-x-4 gap-y-2 text-xs">
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={showGuide}
                    onChange={(e) => setShowGuide(e.target.checked)}
                    className="rounded border-zinc-300 text-rose-600 focus:ring-rose-500"
                  />
                  Guide name
                </label>
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={showDue}
                    onChange={(e) => setShowDue(e.target.checked)}
                    className="rounded border-zinc-300 text-rose-600 focus:ring-rose-500"
                  />
                  Due date
                </label>
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={showMarks}
                    onChange={(e) => setShowMarks(e.target.checked)}
                    className="rounded border-zinc-300 text-rose-600 focus:ring-rose-500"
                  />
                  Marks
                </label>
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={showBrief}
                    onChange={(e) => setShowBrief(e.target.checked)}
                    className="rounded border-zinc-300 text-rose-600 focus:ring-rose-500"
                  />
                  Instructions
                </label>
              </div>
            </div>

            <div>
              <span className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-2">
                Students can also upload
              </span>
              <label className="inline-flex items-center gap-1.5 text-xs cursor-pointer">
                <input
                  type="checkbox"
                  checked={allowVideo}
                  onChange={(e) => setAllowVideo(e.target.checked)}
                  className="rounded border-zinc-300 text-rose-600 focus:ring-rose-500"
                />
                Video attachment
              </label>
            </div>
          </div>

          {/* Live Trainee Card Preview */}
          {showLivePreview && (
            <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50/80 dark:bg-zinc-950/70 p-4 space-y-2">
              <div className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                Trainee view preview
              </div>
              <div className="flex items-start gap-3">
                <span
                  className={`font-mono text-xs font-semibold h-8 w-8 shrink-0 rounded-lg flex items-center justify-center border ${
                    newType === 'p'
                      ? 'bg-sky-50 dark:bg-sky-950/50 border-sky-200 dark:border-sky-900 text-sky-700 dark:text-sky-300'
                      : 'bg-rose-50 dark:bg-rose-950/50 border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300'
                  }`}
                >
                  {newType === 'p' ? 'P+' : 'A+'}
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                    {newTitle.trim() || 'Untitled deliverable'}
                  </p>
                  <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400 tabular-nums">
                    {newType === 'p' ? 'Project' : 'Assignment'}
                    {showGuide && ` · Guide: ${newGuide.trim() || 'Guide'}`}
                    {showDue && ` · Due ${newDue ? formatDueDate(newDue) : 'TBD'}`}
                    {showMarks && ` · ${Number(newMax) || 10} marks`}
                    {allowVideo && ' · Video supported'}
                  </p>
                  {showBrief && newBody.trim() && (
                    <p className="mt-2 text-xs text-zinc-600 dark:text-zinc-400">
                      {newBody.trim()}
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}

          <div className="pt-2 flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-rose-600 hover:bg-rose-700 text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {editingTaskId ? (
                  <>
                    <Save className="h-3.5 w-3.5" />
                    Save changes
                  </>
                ) : (
                  <>
                    <Plus className="h-3.5 w-3.5" />
                    Add task
                  </>
                )}
              </button>

              {editingTaskId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                  Cancel editing
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => setShowLivePreview((prev) => !prev)}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Eye className="h-3.5 w-3.5" />
              {showLivePreview ? 'Hide preview' : 'Preview card'}
            </button>
          </div>
        </form>

        {addedTasks.length > 0 && (
          <div className="pt-4 border-t border-zinc-100 dark:border-zinc-800 space-y-2.5">
            <h3 className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">
              Added by admin ({addedTasks.length})
            </h3>
            <div className="divide-y divide-zinc-100 dark:divide-zinc-800 rounded-lg border border-zinc-200 dark:border-zinc-800">
              {addedTasks.map((ct) => {
                const isEditingThis = editingTaskId === ct.id;
                return (
                  <div
                    key={ct.id}
                    className={`flex flex-wrap items-center justify-between gap-3 px-3.5 py-3 text-xs ${
                      isEditingThis ? 'bg-rose-50/50 dark:bg-rose-950/20' : ''
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                        {ct.k}
                      </span>
                      <span className="text-zinc-500 dark:text-zinc-400">
                        {' · '}
                        {ct.n}
                        {' · '}
                        Guide: {ct.g}
                        {' · '}
                        due {formatDueDate(ct.d)}
                        {' · '}
                        {ct.max} marks
                      </span>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleDuplicateTask(ct)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <Copy className="h-3 w-3" />
                        Duplicate
                      </button>

                      <button
                        type="button"
                        onClick={() => handleStartEdit(ct)}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          isEditingThis
                            ? 'border-rose-500 bg-rose-600 text-white'
                            : 'border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                        }`}
                      >
                        <Pencil className="h-3 w-3" />
                        {isEditingThis ? 'Editing' : 'Edit'}
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          if (confirmDeleteId !== ct.id) {
                            setConfirmDeleteId(ct.id);
                            return;
                          }
                          if (editingTaskId === ct.id) resetForm();
                          onDeleteCustomTask(ct.id);
                          setConfirmDeleteId(null);
                          onToast(`Deleted ${ct.k}.`);
                        }}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          confirmDeleteId === ct.id
                            ? 'border-red-500 bg-red-600 text-white'
                            : 'border-zinc-200 dark:border-zinc-700 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30'
                        }`}
                      >
                        <Trash2 className="h-3 w-3" />
                        {confirmDeleteId === ct.id ? 'Tap again to delete' : 'Delete'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </section>
      )}

      {/* Programme Modules & Syllabus Manager (Admin Add / Edit / Delete) */}
      {showModulesSection && (
      <section
        ref={moduleSectionRef}
        className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 overflow-hidden"
      >
        <div className="px-5 py-4 border-b border-zinc-200 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-bold tracking-tight">
              Programme Modules &amp; Syllabus
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5 tabular-nums">
              {modules.length} {modules.length === 1 ? 'module' : 'modules'} · Shown read-only to teachers in Curriculum
            </p>
          </div>

          <button
            type="button"
            onClick={() => (moduleFormOpen && !editingModuleId ? resetModuleForm() : openAddModule())}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-rose-600 hover:bg-rose-700 text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            Add module
          </button>
        </div>

        {moduleFormOpen && (
          <form
            onSubmit={handleSaveModule}
            className="p-5 border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/60 space-y-4"
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-semibold text-zinc-800 dark:text-zinc-200">
                {editingModuleId ? `Edit Module · ${modCode}` : 'New Curriculum Module'}
              </h3>
              <button
                type="button"
                onClick={resetModuleForm}
                aria-label="Close module form"
                className="p-1 rounded-md text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3.5">
              <div>
                <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                  Module code
                </label>
                <input
                  type="text"
                  value={modCode}
                  onChange={(e) => setModCode(e.target.value)}
                  placeholder="e.g. M5"
                  className="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm font-mono"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                  Module title
                </label>
                <input
                  type="text"
                  value={modTitle}
                  onChange={(e) => setModTitle(e.target.value)}
                  placeholder="e.g. Inclusive Early Childhood Education"
                  className="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                  Study hours
                </label>
                <input
                  type="text"
                  value={modHours}
                  onChange={(e) => setModHours(e.target.value)}
                  placeholder="e.g. 40 hrs"
                  className="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                  Term / Year
                </label>
                <input
                  type="text"
                  value={modTerm}
                  onChange={(e) => setModTerm(e.target.value)}
                  placeholder="e.g. Year 2 · 2026–2027"
                  className="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                  Lead guide(s)
                </label>
                <input
                  type="text"
                  value={modGuide}
                  onChange={(e) => setModGuide(e.target.value)}
                  placeholder="e.g. Rubeena & Hameeda"
                  className="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                Module description
              </label>
              <textarea
                rows={2}
                value={modDescription}
                onChange={(e) => setModDescription(e.target.value)}
                placeholder="Overview of syllabus objectives and classroom outcomes…"
                className="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                Key syllabus topics (one per line or comma-separated)
              </label>
              <textarea
                rows={3}
                value={modTopicsText}
                onChange={(e) => setModTopicsText(e.target.value)}
                placeholder={'Sensory integration activities\nIndividualised observation checklists\nParent communication workshops'}
                className="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-rose-600 hover:bg-rose-700 text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {editingModuleId ? (
                  <>
                    <Save className="h-3.5 w-3.5" />
                    Save module
                  </>
                ) : (
                  <>
                    <Plus className="h-3.5 w-3.5" />
                    Add to curriculum
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={resetModuleForm}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </form>
        )}

        {modules.length === 0 ? (
          <div className="p-8 text-center text-sm text-zinc-500 dark:text-zinc-400">
            No curriculum modules yet. Click &ldquo;Add module&rdquo; to publish a syllabus unit.
          </div>
        ) : (
          <div className="p-5 grid grid-cols-1 md:grid-cols-2 gap-4">
            {modules.map((mod) => {
              const isEditingThis = editingModuleId === mod.id && moduleFormOpen;
              return (
                <article
                  key={mod.id}
                  className={`rounded-lg border p-4 flex flex-col justify-between gap-3 transition-colors ${
                    isEditingThis
                      ? 'border-rose-400 dark:border-rose-700 bg-rose-50/40 dark:bg-rose-950/20'
                      : 'border-zinc-200 dark:border-zinc-800 bg-zinc-50/60 dark:bg-zinc-950/60'
                  }`}
                >
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                          <span className="font-mono font-semibold text-rose-600 dark:text-rose-400">
                            {mod.code}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{mod.term}</span>
                          {mod.hours && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="tabular-nums">{mod.hours}</span>
                            </>
                          )}
                        </div>
                        <h3 className="mt-1 font-display text-sm font-bold text-zinc-900 dark:text-zinc-100 leading-snug">
                          {mod.title}
                        </h3>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => openEditModule(mod)}
                          aria-label={`Edit ${mod.code}`}
                          className={`inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                            isEditingThis
                              ? 'border-rose-500 bg-rose-600 text-white'
                              : 'border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                          }`}
                        >
                          <Pencil className="h-3 w-3" />
                          {isEditingThis ? 'Editing' : 'Edit'}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (confirmDeleteModId !== mod.id) {
                              setConfirmDeleteModId(mod.id);
                              return;
                            }
                            if (editingModuleId === mod.id) resetModuleForm();
                            onDeleteModule(mod.id);
                            setConfirmDeleteModId(null);
                            onToast(`Removed module ${mod.code}.`);
                          }}
                          className={`inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                            confirmDeleteModId === mod.id
                              ? 'border-red-500 bg-red-600 text-white'
                              : 'border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30'
                          }`}
                        >
                          <Trash2 className="h-3 w-3" />
                          {confirmDeleteModId === mod.id ? 'Confirm' : 'Delete'}
                        </button>
                      </div>
                    </div>

                    {mod.description && (
                      <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
                        {mod.description}
                      </p>
                    )}

                    {mod.topics.length > 0 && (
                      <ul className="space-y-1 text-xs text-zinc-700 dark:text-zinc-300">
                        {mod.topics.map((topic, idx) => (
                          <li key={idx} className="flex items-start gap-2">
                            <BookOpen className="h-3.5 w-3.5 text-zinc-400 shrink-0 mt-0.5" />
                            <span>{topic}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  <div className="pt-2 border-t border-zinc-200/70 dark:border-zinc-800/80 flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
                    <span className="inline-flex items-center gap-1.5">
                      <User className="h-3.5 w-3.5 text-zinc-400" />
                      Guide: {mod.guide}
                    </span>
                    {mod.custom && (
                      <span className="font-medium text-sky-700 dark:text-sky-400">
                        Added by admin
                      </span>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
      )}
    </div>
  );
};
