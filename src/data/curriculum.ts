import type {
  CurriculumModule,
  CustomTaskInput,
  GradeValue,
  StudentRecord,
  SubmissionEntry,
  TaskItem,
  TaskStatus,
} from '../types/portal';

export const INITIAL_CURRICULUM_MODULES: CurriculumModule[] = [
  {
    id: 'mod-1',
    code: 'M1',
    title: 'ECCE Foundations & Child Observation',
    term: 'Year 1 · 2025–2026',
    guide: 'Rubeena & Hameeda',
    hours: '45 hrs',
    description:
      'Foundational child development theory, Maslow’s hierarchy of needs, Gardner’s multiple intelligences, and structured natural-setting observations across 5 developmental domains.',
    topics: [
      'Child observation across 5 developmental domains (ages 3–6)',
      'Abraham Maslow’s hierarchy of needs in preschool care',
      'Howard Gardner’s Multiple Intelligence Theory',
      'Reflective child profiling and developmental interlinkages',
    ],
  },
  {
    id: 'mod-2',
    code: 'M2',
    title: 'Play-Based Learning & Classroom Pedagogy',
    term: 'Year 2 · 2026–2027',
    guide: 'Mahsooma & Nisamol',
    hours: '50 hrs',
    description:
      'Designing active, joyful preschool environments using play-based pedagogy, graphic reading strategies, and hands-on numeracy lesson plans.',
    topics: [
      'Integrating play-based activities from ZeeQue Creative Kids',
      'Preschool numeracy & subtraction lesson planning',
      'Graphic reading methods and early literacy readiness',
      'Constructivism vs. behaviourism in early childhood classrooms',
    ],
  },
  {
    id: 'mod-3',
    code: 'M3',
    title: 'English Communication & Classroom Practice',
    term: 'Year 2–3 · 2027–2028',
    guide: 'Farha & Thahleela',
    hours: '40 hrs',
    description:
      'Practical spoken and written English fluency for preschool educators, classroom interaction scripts, bilingual story translation, and teaching video demonstrations.',
    topics: [
      'Classroom functional phrases and interactive scripts',
      'Meaningful application of English tense forms and prepositions',
      'Malayalam / Kannada to English literary story translation',
      '5-minute classroom activity video demonstration',
    ],
  },
  {
    id: 'mod-4',
    code: 'M4',
    title: 'Quran Memorisation, Tajweed & Reflective Practice',
    term: 'Year 3 · 2028–2029',
    guide: 'Ummu Salma & Salima',
    hours: '45 hrs',
    description:
      'Guided memorisation of the last Juzu’ with accurate Tajweed articulation alongside teacher ethics, classroom care, and professional self-appraisal.',
    topics: [
      'Last Juzu’ memorisation and mentor-verified recitation',
      'Tajweed rules and correcting common Surah Al-Fatiha errors',
      'Sensitive classroom care, guidance, and teacher-child rapport',
      'Comprehensive ECCE educator self-appraisal',
    ],
  },
];

export const BASE_TASKS: TaskItem[] = [
  {
    id: 'p1',
    type: 'p',
    k: 'Project 1',
    no: 'P1',
    n: 'Understanding ECCE: Observations of Children in Multiple Settings',
    g: 'Rubeena',
    d: '2026-12-31',
    max: 20,
    briefSections: [
      {
        heading: 'Objectives',
        ordered: [
          'Observe children in natural settings',
          'Document development of children in 5 domains',
          'Reflect on your understanding about children’s development',
        ],
      },
      {
        heading: 'Part 1 – Observe',
        ordered: [
          'Select any five children of different ages in the age group 3–6 years',
          'Observe each child for 60 minutes',
          'Observe for 10 minutes at a stretch',
          'Observe them in different contexts (playing alone or with others, conversing with parents, watching mobile/TV etc.) and different settings (home, park, playground, classroom etc.)',
        ],
      },
      {
        heading: 'Part 2 – Notes',
        ordered: [
          'Note the characteristics the child is showing in the five domains',
          'Be specific (what the child is saying, how the child is playing etc.)',
        ],
      },
      {
        heading: 'Part 3 – Documenting (to be submitted)',
        paragraphs: [
          'Write a profile of five children based on your notes, separate for each child. Include age, gender, settings in which observed, and the characteristics in the five domains.',
        ],
      },
      {
        heading: 'Part 4 – Reflection (to be submitted)',
        ordered: [
          'Do they indicate age characteristics? What probable factors must be influencing?',
          'Can you see differences in development with different ages? Give one example.',
          'Can you see interlinkages in the domains? Give one example.',
        ],
      },
      {
        heading: 'Word limit',
        paragraphs: ['1500 words (maximum 2000) for report and reflections.'],
      },
      {
        heading: 'Grading criteria',
        unordered: [
          'Specificity of observations',
          'Reflecting on the observations',
          'Evidence of personal examples / classroom discussions',
          'Adhering to word limit',
        ],
      },
    ],
  },
  {
    id: 'p2',
    type: 'p',
    k: 'Project 2',
    no: 'P2',
    n: 'Impact of play-based learning on Early Childhood Development',
    g: 'Mahsooma',
    d: '2027-03-30',
    max: 20,
    briefSections: [
      {
        heading: 'Objectives',
        ordered: [
          'Investigate the effectiveness of play-based learning in enhancing cognitive development among young children',
          'Explore the social and emotional benefits of play-based learning',
          'Provide insights into how play-based learning can be integrated into Early Childhood Education curricula',
        ],
      },
      {
        heading: 'Part 1 – Research',
        ordered: [
          'Identify relevant academic websites and books',
          'Search using keywords such as play-based learning, cognitive development, social-emotional learning',
          'Discuss with senior practicing teachers the impact of play-based learning',
        ],
      },
      {
        heading: 'Part 2 – Practice',
        ordered: [
          'Document different types of play-based learning activities being used',
          'Put into practice five activities from ZeeQue Creative Kids: A Symphony of Learning Through Play (ZeeQue Publication, 2024)',
          'Observe children’s engagement, behaviour and developmental milestones during these activities',
          'Record the process and response of the activities',
        ],
      },
      {
        heading: 'Part 3 – Documenting (to be submitted)',
        paragraphs: [
          'Write an essay on the impact of play-based learning on Early Childhood Development.',
        ],
      },
      {
        heading: 'Part 4 – Reflection (to be submitted)',
        ordered: [
          'How did you feel when you conducted these activities?',
          'How did you ensure children’s active participation in the activity?',
          'How did you organize the classroom to make it play-based?',
        ],
      },
      {
        heading: 'Word limit',
        paragraphs: ['1200 words (maximum 1500).'],
      },
      {
        heading: 'Grading criteria',
        unordered: [
          'Clarity of thoughts and ideas',
          'Specificity of observations',
          'Practical relevance of findings',
        ],
      },
    ],
  },
  {
    id: 'p3',
    type: 'p',
    k: 'Project 3',
    no: 'P3',
    n: 'Developing communication skills in English',
    g: 'Farha',
    d: '2027-12-31',
    max: 20,
    vid: true,
    briefSections: [
      {
        heading: 'Objectives',
        ordered: [
          'To develop English language competency',
          'To give exposure to practical classroom processing of the language',
          'To develop reading and writing skills',
        ],
      },
      {
        heading: 'Part 1 – Study',
        ordered: [
          'Identify relevant academic websites and books',
          'Search using keywords related to English language learning',
          'Study the uses of different tense forms using authentic examples from relevant sources',
        ],
      },
      {
        heading: 'Part 2 – Tasks',
        ordered: [
          'Identify 10 different classroom functions and the appropriate phrases and expressions used in such contexts',
          'Prepare a table using these phrases and expressions',
          'Write the script of classroom interactions in the light of the table',
          'Translate one Malayalam/Kannada short story by a well-known writer into English',
          'Develop a story in English in which all tense forms are meaningfully used in appropriate contexts',
        ],
      },
      {
        heading: 'Part 3 – Video',
        ordered: [
          'Record a 5-minute video of your class / an activity / a game (upload in the video field)',
        ],
      },
      {
        heading: 'Grading criteria',
        unordered: [
          'Quality of writing / video / presentation',
          'Time-bound submissions',
          'Accuracy of language',
        ],
      },
    ],
  },
  {
    id: 'p4',
    type: 'p',
    k: 'Project 4',
    no: 'P4',
    n: 'Memorising Quran: last Juzu’ with Thajweed',
    g: 'Ummu Salma',
    d: '2029-01-30',
    max: 20,
    briefSections: [
      {
        heading: 'Objectives',
        ordered: [
          'Enable the candidates to learn the last Juzu’ of the Quran by heart',
          'Help the candidates master reciting the Quran in accordance with Thajweed rules',
        ],
      },
      {
        heading: 'Part 1',
        ordered: [
          'Identify authentic sources and audio-visual aids for studying',
          'Seek the assistance of mentors',
          'Recite to the mentor and make sure your recitation is correct',
        ],
      },
      {
        heading: 'Part 2',
        ordered: [
          'Learn the rules of reciting Quran and practice',
          'Memorise chapters of the last Juzu’',
          'Revise as many times as possible',
        ],
      },
      {
        heading: 'Part 3 – Documenting (to be submitted)',
        paragraphs: ['Write a journal of your learning process and procedure.'],
      },
      {
        heading: 'Part 4 – Reflection (to be submitted)',
        ordered: ['How did you learn? Share your learning experience in 700 words.'],
      },
      {
        heading: 'Grading criteria',
        unordered: [
          'Ability to quote from any part of the last Juzu’',
          'Ability to recite Quran following the Tajweed rules',
        ],
      },
    ],
  },
  {
    id: 'a1',
    type: 'a',
    k: 'Assignment 1',
    no: 'A1',
    n: 'What are the needs of a child? Discuss Abraham Maslow’s hierarchy of needs Theory.',
    g: 'Hameeda',
    d: '2026-11-30',
    max: 10,
  },
  {
    id: 'a2',
    type: 'a',
    k: 'Assignment 2',
    no: 'A2',
    n: 'Discuss Howard Gardner’s Multiple Intelligence Theory.',
    g: 'Sabira',
    d: '2027-02-28',
    max: 10,
  },
  {
    id: 'a3',
    type: 'a',
    k: 'Assignment 3',
    no: 'A3',
    n: 'Prepare a lesson plan for 30-minutes to teach subtraction in preschool.',
    g: 'Nisamol',
    d: '2027-05-31',
    max: 10,
  },
  {
    id: 'a4',
    type: 'a',
    k: 'Assignment 4',
    no: 'A4',
    n: 'Explain the idea of graphic reading with illustrative examples.',
    g: 'Rahila',
    d: '2027-07-30',
    max: 10,
  },
  {
    id: 'a5',
    type: 'a',
    k: 'Assignment 5',
    no: 'A5',
    n: 'Write a note on the common errors that may occur while reciting Surah Al-Fathiha.',
    g: 'Salima',
    d: '2027-09-30',
    max: 10,
  },
  {
    id: 'a6',
    type: 'a',
    k: 'Assignment 6',
    no: 'A6',
    n: 'Discuss the use of the prepositions in, at and on for time and place with suitable examples.',
    g: 'Thahleela',
    d: '2028-02-28',
    max: 10,
  },
  {
    id: 'a7',
    type: 'a',
    k: 'Assignment 7',
    no: 'A7',
    n: 'What would you do if a 4-year-old girl passes urine in the classroom? Answer in a paragraph.',
    g: 'Safura',
    d: '2028-04-30',
    max: 10,
  },
  {
    id: 'a8',
    type: 'a',
    k: 'Assignment 8',
    no: 'A8',
    n: 'How constructivism is different from behaviourism?',
    g: 'Shifana',
    d: '2028-06-30',
    max: 10,
  },
  {
    id: 'a9',
    type: 'a',
    k: 'Assignment 9',
    no: 'A9',
    n: 'Prepare an activity for vegetable day for LZQ students.',
    g: 'Ashifa',
    d: '2028-08-30',
    max: 10,
  },
  {
    id: 'a10',
    type: 'a',
    k: 'Assignment 10',
    no: 'A10',
    n: 'What factors most influence a child’s development in the first five years of life?',
    g: 'Thafseena',
    d: '2028-10-30',
    max: 10,
  },
  {
    id: 'a11',
    type: 'a',
    k: 'Assignment 11',
    no: 'A11',
    n: 'What makes a great teacher and how can they balance being a role model, friend and educator while continuously learning and inspiring their students?',
    g: 'Zainaba',
    d: '2028-11-30',
    max: 10,
  },
  {
    id: 'a12',
    type: 'a',
    k: 'Assignment 12',
    no: 'A12',
    n: 'Write a self-appraisal of your performance as an early childhood care provider.',
    g: 'Rubeena',
    d: '2028-12-31',
    max: 10,
  },
];

export const INITIAL_STUDENTS: Record<string, StudentRecord> = {
  'stu-01': {
    uid: 'stu-01',
    name: 'Fathima Nasrin',
    adm: 'ZQ2025-014',
    batch: 'Batch 2025',
    year: '2026',
    tasks: {
      a1: {
        file: 'Maslow_Hierarchy_Fathima_Nasrin.pdf',
        url: 'sample://a1/Fathima_Nasrin',
        isSample: true,
        at: '2026-11-26T10:15:00.000Z',
        late: false,
        unlocked: false,
        marks: 9.5,
        grade: 'A+',
        fb: 'Excellent work. Clear linkage between Maslow’s foundational needs and early childhood classroom readiness.',
        evAt: '2026-11-29T14:20:00.000Z',
        evBy: 'Hameeda',
      },
      p1: {
        file: 'ECCE_Child_Observations_5_Profiles.pdf',
        url: 'sample://p1/Fathima_Nasrin',
        isSample: true,
        at: '2026-12-01T16:40:00.000Z',
        late: false,
        unlocked: false,
        marks: null,
        grade: null,
        fb: '',
        evAt: null,
        evBy: null,
      },
    },
  },
  'stu-02': {
    uid: 'stu-02',
    name: 'Aysha Shafna',
    adm: 'ZQ2025-008',
    batch: 'Batch 2025',
    year: '2026',
    tasks: {
      a1: {
        file: 'Aysha_Shafna_Child_Needs.pdf',
        url: 'sample://a1/Aysha_Shafna',
        isSample: true,
        at: '2026-12-01T09:10:00.000Z',
        late: true,
        unlocked: false,
        marks: null,
        grade: null,
        fb: '',
        evAt: null,
        evBy: null,
      },
      p1: {
        file: 'Aysha_ECCE_Observations_Report.pdf',
        url: 'sample://p1/Aysha_Shafna',
        isSample: true,
        at: '2026-11-28T11:30:00.000Z',
        late: false,
        unlocked: false,
        marks: 17,
        grade: 'A',
        fb: 'Good effort. Strong domain notes across playground and home settings; add one more age-comparison example in Part 4.',
        evAt: '2026-12-01T08:45:00.000Z',
        evBy: 'Rubeena',
      },
      a2: {
        file: 'Gardner_Multiple_Intelligences_Aysha.pdf',
        url: 'sample://a2/Aysha_Shafna',
        isSample: true,
        at: '2026-12-02T07:20:00.000Z',
        late: false,
        unlocked: false,
        marks: null,
        grade: null,
        fb: '',
        evAt: null,
        evBy: null,
      },
    },
  },
  'stu-03': {
    uid: 'stu-03',
    name: 'Nadia Mariyam',
    adm: 'ZQ2025-021',
    batch: 'Batch 2025',
    year: '2026',
    tasks: {
      a1: {
        file: 'Nadia_Mariyam_Assignment1.pdf',
        url: 'sample://a1/Nadia_Mariyam',
        isSample: true,
        at: '2026-11-24T13:05:00.000Z',
        late: false,
        unlocked: false,
        marks: 8,
        grade: 'A',
        fb: 'Well organized summary of Maslow’s five stages with helpful ECCE notes.',
        evAt: '2026-11-27T11:00:00.000Z',
        evBy: 'Hameeda',
      },
      p1: {
        file: 'Nadia_Project1_Observations.pdf',
        url: 'sample://p1/Nadia_Mariyam',
        isSample: true,
        at: '2026-12-02T05:15:00.000Z',
        late: false,
        unlocked: false,
        marks: null,
        grade: null,
        fb: '',
        evAt: null,
        evBy: null,
      },
    },
  },
  'stu-04': {
    uid: 'stu-04',
    name: 'Hanna Firdous',
    adm: 'ZQ2026-003',
    batch: 'Batch 2026',
    year: '2026',
    tasks: {
      a1: {
        file: 'Hanna_Maslow_Theory.pdf',
        url: 'sample://a1/Hanna_Firdous',
        isSample: true,
        at: '2026-11-29T18:50:00.000Z',
        late: false,
        unlocked: false,
        marks: 0,
        grade: 'U',
        fb: 'Please re-submit with original writing and classroom observations.',
        evAt: '2026-12-01T10:15:00.000Z',
        evBy: 'Hameeda',
      },
      a3: {
        file: 'Hanna_Preschool_Subtraction_Plan.pdf',
        url: 'sample://a3/Hanna_Firdous',
        isSample: true,
        at: '2026-12-01T14:20:00.000Z',
        late: false,
        unlocked: false,
        marks: null,
        grade: null,
        fb: '',
        evAt: null,
        evBy: null,
      },
    },
  },
};

export const CURRENT_STUDENT_UID = 'stu-01';

export const QUICK_REMARKS = [
  'Excellent work',
  'Good effort',
  'Needs more detail',
  'Add personal examples',
  'Over word limit',
  'Please re-submit',
];

export function buildTaskCatalog(customTasks: CustomTaskInput[]): TaskItem[] {
  const ct: Record<'p' | 'a', number> = { p: 0, a: 0 };
  BASE_TASKS.forEach((b) => {
    const num = Number(b.no.slice(1));
    if (!Number.isNaN(num)) ct[b.type] = Math.max(ct[b.type], num);
  });

  const sortedCustom = [...customTasks]
    .sort((a, b) => (a.at || '').localeCompare(b.at || ''))
    .map((c): TaskItem => {
      ct[c.type] += 1;
      const n = ct[c.type];
      return {
        id: c.id,
        type: c.type,
        k: `${c.type === 'p' ? 'Project' : 'Assignment'} ${n}`,
        no: `${c.type === 'p' ? 'P' : 'A'}${n}`,
        n: c.n,
        g: c.g || 'Guide',
        d: c.d,
        max: Number(c.max) || 10,
        custom: true,
        sh: c.sh,
        vid: Boolean(c.vid),
        customBody: c.b && !(c.sh && c.sh.b === false) ? c.b : undefined,
      };
    });

  const merged = [...BASE_TASKS, ...sortedCustom];
  return [
    ...merged.filter((t) => t.type === 'p'),
    ...merged.filter((t) => t.type === 'a'),
  ];
}

export function calcSuggestedGrade(marks: number, max: number): GradeValue {
  if (max <= 0) return 'D';
  const pct = (marks / max) * 100;
  if (pct >= 90) return 'A+';
  if (pct >= 80) return 'A';
  if (pct >= 70) return 'B';
  if (pct >= 60) return 'C';
  return 'D';
}

export function parseDueDateEnd(dateStr: string): Date {
  return new Date(`${dateStr}T23:59:59`);
}

export function formatDueDate(dateStr: string): string {
  const d = parseDueDateEnd(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatDateTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatShortDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function getDayDifference(targetDateStr: string, refDate: Date | string = new Date()): number {
  const a = new Date(`${targetDateStr}T00:00:00`);
  const b = new Date(refDate);
  a.setHours(0, 0, 0, 0);
  b.setHours(0, 0, 0, 0);
  return Math.round((a.getTime() - b.getTime()) / 86400000);
}

export function getTaskStatus(task: TaskItem, sub?: SubmissionEntry): TaskStatus {
  if (!sub) {
    return getDayDifference(task.d, new Date()) < 0 ? 'Overdue' : 'Pending';
  }
  if (sub.grade === 'U') return 'U';
  if (sub.marks !== null && sub.marks !== undefined) return 'Evaluated';
  return sub.late ? 'Late' : 'Submitted';
}

export function isEvaluated(sub?: SubmissionEntry): boolean {
  return Boolean(sub && (sub.marks !== null && sub.marks !== undefined || sub.grade === 'U'));
}
