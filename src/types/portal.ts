export type TaskType = 'p' | 'a';

export type GradeValue = '' | 'A+' | 'A' | 'B' | 'C' | 'D' | 'U';

export type TaskStatus = 'Pending' | 'Overdue' | 'Submitted' | 'Late' | 'Evaluated' | 'U';

export interface BriefSection {
  heading: string;
  ordered?: string[];
  unordered?: string[];
  paragraphs?: string[];
}

export interface TaskVisibility {
  g: boolean; // Guide name
  d: boolean; // Due date
  m: boolean; // Marks
  b: boolean; // Instructions / brief
}

export interface TaskItem {
  id: string;
  type: TaskType;
  k: string; // e.g. "Project 1" or "Assignment 1"
  no: string; // e.g. "P1" or "A1"
  n: string; // Title / full prompt
  g: string; // Guide name
  d: string; // YYYY-MM-DD
  max: number;
  custom?: boolean;
  sh?: TaskVisibility;
  vid?: boolean;
  briefSections?: BriefSection[];
  customBody?: string;
}

export interface CustomTaskInput {
  id: string;
  type: TaskType;
  n: string;
  g: string;
  d: string;
  max: number;
  b: string;
  sh: TaskVisibility;
  vid: boolean;
  at: string;
}

export interface SubmissionEntry {
  file: string;
  url: string;
  isSample?: boolean;
  video?: string | null;
  videoName?: string | null;
  at: string;
  late: boolean;
  unlocked: boolean;
  marks: number | null;
  grade: GradeValue | null;
  fb: string;
  evAt: string | null;
  evBy: string | null;
}

export interface StudentRecord {
  uid: string;
  name: string;
  adm: string | null;
  batch: string | null;
  year: string | null;
  tasks: Record<string, SubmissionEntry>;
}

export interface ReviewTarget {
  u: string;
  d: StudentRecord;
  t: TaskItem;
  s: SubmissionEntry;
}

export type PortalPanel = 'student' | 'admin';
export type StudentTab = 'submissions' | 'curriculum';
export type AdminTab = 'evaluate' | 'tasks' | 'modules';

export type StudentFilter = 'all' | 'p' | 'a' | 'pending' | 'done';
export type AdminStatusFilter = 'all' | 'todo' | 'done' | 'late';
export type StudentTaskFilter = 'all' | 'p' | 'a' | 'todo' | 'done' | 'late' | 'none';
export type EvaluateFilter = 'todo' | 'done' | 'all';

export interface CurriculumModule {
  id: string;
  code: string;
  title: string;
  term: string;
  guide: string;
  hours?: string;
  topics: string[];
  description: string;
  custom?: boolean;
}
