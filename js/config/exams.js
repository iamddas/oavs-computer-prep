// Exam configurations. NOT confirmed against the official notice (oav.edu.in returned HTTP 403
// on 2026-12-26). Update values, source and effectiveDate when you have the official PDF.
const PARTS = [
  { id: 'I', name: 'Part I (qualifying)', qualifying: true, sections: [{ subject: 'English', count: 20 }, { subject: 'Odia', count: 20 }] },
  { id: 'II', name: 'Part II', qualifying: false, sections: [{ subject: 'Current Affairs', count: 30 }, { subject: 'Reasoning', count: 30 }] },
  { id: 'III', name: 'Part III', qualifying: false, sections: [{ subject: 'Computer Science', count: 100 }] }
];

const META = {
  verified: false,
  effectiveDate: '2026-10-12 (application opening reported for Advt. 01/2026)',
  source: 'https://www.freejobalert.com/articles/oavs-teacher-recruitment-2026-apply-online-for-815-principals-and-teachers-posts-3069031',
  note: 'Aggregator source only. The official notification has not been checked. Qualifying minimums (5/5/13) are stated there for the Principal post; confirm they apply to this post.'
};

const common = {
  parts: PARTS,
  totalQuestions: 200,
  totalMarks: 200,
  durationMin: 200,
  marking: { correct: 1, wrong: -0.25, blank: 0 },
  qualifying: { English: 5, Odia: 5, combined: 13 },
  meta: META
};

export const EXAMS = {
  'computer-teacher': {
    ...common, id: 'computer-teacher', name: 'OAVS Computer Teacher',
    selection: [
      { key: 'cbt', label: 'CBT (Parts II + III)', weight: 50 },
      { key: 'performance', label: 'Performance Test', weight: 20 },
      { key: 'interview', label: 'Interview', weight: 30 }
    ]
  },
  'pgt-computer-science': {
    ...common, id: 'pgt-computer-science', name: 'OAVS PGT Computer Science',
    selection: [
      { key: 'cbt', label: 'CBT (Parts II + III)', weight: 70 },
      { key: 'interview', label: 'Interview', weight: 30 }
    ]
  }
};

export const SUBJECTS = ['Computer Science', 'English', 'Odia', 'Current Affairs', 'Reasoning'];
