import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  Calendar,
  ChevronDown,
  ChevronRight,
  Film,
  GraduationCap,
  Search,
  User,
} from 'lucide-react';
import type { CurriculumModule, TaskItem } from '../types/portal';
import { formatDueDate, getDayDifference } from '../data/curriculum';

interface CurriculumViewProps {
  tasks: TaskItem[];
  modules: CurriculumModule[];
  onGoToSubmissions: () => void;
}

type ScheduleFilter = 'all' | 'p' | 'a' | 'video';

const GRADE_BANDS = [
  { grade: 'A+', range: '90% – 100%', note: 'Distinction · Exceptional depth and practical reflection' },
  { grade: 'A', range: '80% – 89%', note: 'Merit · Strong comprehension and specific classroom examples' },
  { grade: 'B', range: '70% – 79%', note: 'Proficient · Clear structure meeting core objectives' },
  { grade: 'C', range: '60% – 69%', note: 'Developing · Meets minimum criteria; needs deeper detail' },
  { grade: 'D', range: 'Below 60%', note: 'Needs improvement · Incomplete analysis or observation notes' },
  { grade: 'U', range: '0 marks', note: 'Plagiarism found · Must be unlocked by guide for re-submission' },
];

export const CurriculumView: React.FC<CurriculumViewProps> = ({
  tasks,
  modules,
  onGoToSubmissions,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [scheduleFilter, setScheduleFilter] = useState<ScheduleFilter>('all');
  const [expandedBriefIds, setExpandedBriefIds] = useState<Record<string, boolean>>({});

  const projects = tasks.filter((t) => t.type === 'p');
  const assignments = tasks.filter((t) => t.type === 'a');
  const totalMarks = tasks.reduce((sum, t) => sum + t.max, 0);

  const q = searchQuery.trim().toLowerCase();

  const filteredModules = useMemo(() => {
    if (!q) return modules;
    return modules.filter(
      (m) =>
        m.code.toLowerCase().includes(q) ||
        m.title.toLowerCase().includes(q) ||
        m.guide.toLowerCase().includes(q) ||
        m.term.toLowerCase().includes(q) ||
        m.description.toLowerCase().includes(q) ||
        m.topics.some((t) => t.toLowerCase().includes(q))
    );
  }, [modules, q]);

  const filteredTasks = useMemo(() => {
    return tasks.filter((t) => {
      if (scheduleFilter === 'p' && t.type !== 'p') return false;
      if (scheduleFilter === 'a' && t.type !== 'a') return false;
      if (scheduleFilter === 'video' && !t.vid && t.id !== 'p3') return false;
      if (!q) return true;
      return (
        t.no.toLowerCase().includes(q) ||
        t.k.toLowerCase().includes(q) ||
        t.n.toLowerCase().includes(q) ||
        t.g.toLowerCase().includes(q)
      );
    });
  }, [tasks, scheduleFilter, q]);

  const toggleBrief = (id: string) => {
    setExpandedBriefIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className="space-y-8">
      {/* Programme Overview */}
      <section className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-rose-600 dark:text-rose-400">
              <GraduationCap className="h-4 w-4" />
              <span>Programme Syllabus 2025–2028</span>
            </div>
            <h2 className="font-display text-xl font-bold tracking-tight">
              Zahrawi Teacher Development Programme
            </h2>
            <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
              Structured across {modules.length} core modules, {projects.length} major field &amp; practicum
              projects, and {assignments.length} theoretical &amp; pedagogical assignments totalling{' '}
              <span className="font-mono font-semibold text-zinc-900 dark:text-zinc-100 tabular-nums">
                {totalMarks} marks
              </span>
              . All deliverables are submitted as PDFs (with optional video where enabled).
            </p>
          </div>
          <button
            type="button"
            onClick={onGoToSubmissions}
            className="px-4 py-2 text-xs font-semibold rounded-lg bg-rose-600 hover:bg-rose-700 text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer self-start md:self-center"
          >
            Go to submissions
          </button>
        </div>
      </section>

      {/* Search & Filter Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="h-4 w-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search modules, topics, guides, or tasks…"
            className="w-full rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 pl-9 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500/30 focus:border-rose-500"
          />
        </div>

        <div className="inline-flex flex-wrap items-center gap-1 rounded-lg bg-zinc-200/70 dark:bg-zinc-800/80 p-1">
          {(
            [
              ['all', `All (${tasks.length})`],
              ['p', `Projects (${projects.length})`],
              ['a', `Assignments (${assignments.length})`],
              ['video', 'With video'],
            ] as Array<[ScheduleFilter, string]>
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setScheduleFilter(key)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                scheduleFilter === key
                  ? 'bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 shadow-xs font-semibold'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Programme Modules & Syllabus (Read-only for teachers) */}
      <section className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 overflow-hidden">
        <div className="px-5 py-4 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between gap-3">
          <h3 className="font-display text-base font-bold tracking-tight">
            Programme Modules &amp; Syllabus
          </h3>
          <span className="text-xs text-zinc-500 dark:text-zinc-400 tabular-nums">
            {filteredModules.length} of {modules.length} {modules.length === 1 ? 'module' : 'modules'}
          </span>
        </div>

        {filteredModules.length === 0 ? (
          <div className="p-8 text-center text-sm text-zinc-500 dark:text-zinc-400">
            No syllabus modules match your search.
          </div>
        ) : (
          <div className="p-5 grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredModules.map((mod) => (
              <article
                key={mod.id}
                className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50/60 dark:bg-zinc-950/60 p-4 flex flex-col justify-between gap-3"
              >
                <div className="space-y-2.5">
                  <div>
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
                    <h4 className="mt-1 font-display text-sm font-bold text-zinc-900 dark:text-zinc-100 leading-snug">
                      {mod.title}
                    </h4>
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
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Assessment Schedule & Guides (Read-only for teachers, with expandable briefs) */}
      <section className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 overflow-hidden">
        <div className="px-5 py-4 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between">
          <div>
            <h3 className="font-display text-base font-bold tracking-tight">
              Assessment Schedule &amp; Guides
            </h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
              Expand any project or assignment brief to view full criteria and word limits.
            </p>
          </div>
          <span className="text-xs text-zinc-500 dark:text-zinc-400 tabular-nums">
            {filteredTasks.length} of {tasks.length} deliverables
          </span>
        </div>

        {filteredTasks.length === 0 ? (
          <div className="p-8 text-center text-sm text-zinc-500 dark:text-zinc-400">
            No deliverables match your current filter.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950/60 text-xs font-semibold text-zinc-500 dark:text-zinc-400">
                  <th className="py-2.5 px-4 whitespace-nowrap">Code</th>
                  <th className="py-2.5 px-4">Task Title / Prompt</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Guide</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Due Date</th>
                  <th className="py-2.5 px-4 text-right whitespace-nowrap">Max Marks</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800 text-sm">
                {filteredTasks.map((t) => {
                  const hasBrief = Boolean(
                    (t.briefSections && t.briefSections.length > 0) || t.customBody
                  );
                  const isOpen = Boolean(expandedBriefIds[t.id]);
                  const dayDiff = getDayDifference(t.d);
                  const hasVideo = Boolean(t.vid || t.id === 'p3');

                  return (
                    <React.Fragment key={t.id}>
                      <tr className="hover:bg-zinc-50/80 dark:hover:bg-zinc-800/40 transition-colors">
                        <td className="py-3 px-4 font-mono text-xs font-semibold whitespace-nowrap align-top">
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
                        <td className="py-3 px-4 text-zinc-800 dark:text-zinc-200 max-w-xl align-top">
                          <div>{t.n}</div>
                          {(hasBrief || hasVideo) && (
                            <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                              {hasBrief && (
                                <button
                                  type="button"
                                  onClick={() => toggleBrief(t.id)}
                                  className="inline-flex items-center gap-1 font-medium text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
                                >
                                  {isOpen ? (
                                    <ChevronDown className="h-3.5 w-3.5" />
                                  ) : (
                                    <ChevronRight className="h-3.5 w-3.5" />
                                  )}
                                  {isOpen ? 'Hide brief' : 'View brief & criteria'}
                                </button>
                              )}
                              {hasVideo && (
                                <span className="inline-flex items-center gap-1 text-sky-700 dark:text-sky-400">
                                  <Film className="h-3.5 w-3.5" />
                                  Video supported
                                </span>
                              )}
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-4 text-xs text-zinc-600 dark:text-zinc-400 whitespace-nowrap align-top">
                          <span className="inline-flex items-center gap-1.5">
                            <User className="h-3.5 w-3.5 text-zinc-400" />
                            {t.g}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-xs text-zinc-600 dark:text-zinc-400 whitespace-nowrap tabular-nums align-top">
                          <span className="inline-flex items-center gap-1.5">
                            <Calendar className="h-3.5 w-3.5 text-zinc-400" />
                            {formatDueDate(t.d)}
                          </span>
                          <span
                            className={`block mt-0.5 text-[11px] ${
                              dayDiff < 0
                                ? 'text-zinc-400 dark:text-zinc-500'
                                : dayDiff <= 30
                                  ? 'text-amber-600 dark:text-amber-400 font-medium'
                                  : 'text-zinc-400 dark:text-zinc-500'
                            }`}
                          >
                            {dayDiff < 0
                              ? `${-dayDiff}d past due`
                              : dayDiff === 0
                                ? 'Due today'
                                : `In ${dayDiff}d`}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right font-mono text-xs font-semibold tabular-nums whitespace-nowrap align-top">
                          {t.max}
                        </td>
                      </tr>

                      {isOpen && hasBrief && (
                        <tr className="bg-zinc-50/70 dark:bg-zinc-950/60">
                          <td colSpan={5} className="px-6 py-4">
                            <div className="space-y-3 max-w-3xl text-xs">
                              {t.briefSections?.map((sec) => (
                                <div key={sec.heading}>
                                  <h4 className="font-bold text-zinc-900 dark:text-zinc-100 mb-1">
                                    {sec.heading}
                                  </h4>
                                  {sec.paragraphs?.map((p, idx) => (
                                    <p key={idx} className="text-zinc-600 dark:text-zinc-400 leading-relaxed">
                                      {p}
                                    </p>
                                  ))}
                                  {sec.ordered && (
                                    <ol className="list-decimal pl-5 space-y-1 text-zinc-600 dark:text-zinc-400 leading-relaxed">
                                      {sec.ordered.map((item, idx) => (
                                        <li key={idx}>{item}</li>
                                      ))}
                                    </ol>
                                  )}
                                  {sec.unordered && (
                                    <ul className="list-disc pl-5 space-y-1 text-zinc-600 dark:text-zinc-400 leading-relaxed">
                                      {sec.unordered.map((item, idx) => (
                                        <li key={idx}>{item}</li>
                                      ))}
                                    </ul>
                                  )}
                                </div>
                              ))}
                              {t.customBody && (
                                <div className="space-y-1 text-zinc-600 dark:text-zinc-400 leading-relaxed">
                                  {t.customBody.split(/\n+/).map((line, i) => (
                                    <p key={i}>{line}</p>
                                  ))}
                                </div>
                              )}
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Grading Scale Reference */}
      <section className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5">
        <h3 className="font-display text-base font-bold tracking-tight mb-3">
          Evaluation &amp; Grading Scale
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {GRADE_BANDS.map((band) => (
            <div
              key={band.grade}
              className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 p-3.5"
            >
              <div className="flex items-baseline justify-between">
                <span
                  className={`font-display text-lg font-extrabold ${
                    band.grade === 'U'
                      ? 'text-red-600 dark:text-red-400'
                      : 'text-zinc-900 dark:text-zinc-100'
                  }`}
                >
                  {band.grade}
                </span>
                <span className="font-mono text-xs font-medium text-zinc-500 dark:text-zinc-400 tabular-nums">
                  {band.range}
                </span>
              </div>
              <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
                {band.note}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
