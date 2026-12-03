import type { AppDataState, Subject } from '../types/study';

export function getLocalDateString(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function addDaysToDateString(baseDate: Date, offsetDays: number): string {
  const d = new Date(baseDate);
  d.setDate(d.getDate() + offsetDays);
  return getLocalDateString(d);
}

export const DEFAULT_SUBJECTS: Subject[] = [
  { id: 'cs', name: 'Computer Science', shortName: 'Comp Sci', color: 'blue' },
  { id: 'math', name: 'Mathematics', shortName: 'Maths', color: 'indigo' },
  { id: 'bio', name: 'Biology', shortName: 'Biology', color: 'emerald' },
];

export function createSeedState(now: Date = new Date()): AppDataState {
  const today = getLocalDateString(now);
  const tomorrow = addDaysToDateString(now, 1);
  const inThreeDays = addDaysToDateString(now, 3);
  const yesterday = addDaysToDateString(now, -1);

  return {
    version: 1,
    theme: 'light',
    subjects: DEFAULT_SUBJECTS,
    notes: [
      {
        id: 'note-cs-1',
        subjectId: 'cs',
        topic: 'Algorithms & Big-O',
        title: 'Binary Search vs Linear Search',
        content:
          'Binary search halves the search interval on each step, achieving O(log n) time complexity, but strictly requires a sorted array.\n\nLinear search checks each element sequentially in O(n) time and works on unsorted collections.\n\nKey takeaway: For a sorted list of 1,024 items, binary search takes at most 10 comparisons, whereas linear search may take up to 1,024.',
        updatedAt: now.toISOString(),
      },
      {
        id: 'note-cs-2',
        subjectId: 'cs',
        topic: 'Boolean Logic',
        title: 'Truth Tables & Logic Gates',
        content:
          'AND gate outputs 1 only when both inputs are 1. OR gate outputs 1 when at least one input is 1.\n\nXOR (exclusive OR) outputs 1 when inputs differ (1,0 or 0,1).\n\nDe Morgan’s Laws:\n- NOT (A AND B) = (NOT A) OR (NOT B)\n- NOT (A OR B) = (NOT A) AND (NOT B)',
        updatedAt: now.toISOString(),
      },
      {
        id: 'note-math-1',
        subjectId: 'math',
        topic: 'Quadratic Functions',
        title: 'Discriminant & Nature of Roots',
        content:
          'For ax^2 + bx + c = 0, the discriminant is Δ = b^2 - 4ac.\n\n- If Δ > 0: Two distinct real roots (parabola crosses x-axis twice).\n- If Δ = 0: One repeated real root (vertex touches x-axis).\n- If Δ < 0: No real roots (parabola never touches x-axis).',
        updatedAt: now.toISOString(),
      },
      {
        id: 'note-math-2',
        subjectId: 'math',
        topic: 'Trigonometry',
        title: 'Unit Circle & Pythagorean Identity',
        content:
          'On the unit circle, any angle θ corresponds to coordinates (cos θ, sin θ).\n\nFundamental identity: sin^2(θ) + cos^2(θ) = 1.\n\nExact values to memorize:\n- sin(30°) = 1/2, cos(30°) = √3/2\n- sin(45°) = √2/2, cos(45°) = √2/2\n- sin(60°) = √3/2, cos(60°) = 1/2',
        updatedAt: now.toISOString(),
      },
      {
        id: 'note-bio-1',
        subjectId: 'bio',
        topic: 'Cellular Respiration',
        title: 'Aerobic Respiration Stages & ATP Yield',
        content:
          'Overall equation: C6H12O6 + 6O2 -> 6CO2 + 6H2O + ~36–38 ATP.\n\n1. Glycolysis (cytoplasm): Glucose splits into 2 pyruvate, net 2 ATP + 2 NADH.\n2. Krebs Cycle (mitochondrial matrix): Releases CO2, yields 2 ATP, NADH, FADH2.\n3. Electron Transport Chain (inner mitochondrial membrane): Oxygen acts as final electron acceptor, generating ~32–34 ATP.',
        updatedAt: now.toISOString(),
      },
      {
        id: 'note-bio-2',
        subjectId: 'bio',
        topic: 'Cell Division',
        title: 'Mitosis Phases (PMAT)',
        content:
          'Mitosis produces two genetically identical diploid daughter cells for growth and tissue repair.\n\n- Prophase: Chromatin condenses into chromosomes; nuclear envelope breaks down.\n- Metaphase: Chromosomes line up along the cell equator.\n- Anaphase: Sister chromatids separate toward opposite poles.\n- Telophase: Two new nuclei form, followed by cytokinesis.',
        updatedAt: now.toISOString(),
      },
    ],
    decks: [
      {
        id: 'deck-cs-algo',
        subjectId: 'cs',
        topic: 'Algorithms & Big-O',
        title: 'Searching, Sorting & Complexity',
        updatedAt: now.toISOString(),
        cards: [
          {
            id: 'fc-cs-1',
            front: 'What prerequisite must an array satisfy before using Binary Search?',
            back: 'The array must be sorted in ascending or descending order.',
            status: 'mastered',
          },
          {
            id: 'fc-cs-2',
            front: 'What is the worst-case time complexity of Binary Search?',
            back: 'O(log n) — the search space halves after each comparison.',
            status: 'needs-review',
          },
          {
            id: 'fc-cs-3',
            front: 'When does Merge Sort outperform Insertion Sort?',
            back: 'On large datasets: Merge Sort stays O(n log n) in the worst case, whereas Insertion Sort degrades to O(n²).',
            status: 'unseen',
          },
          {
            id: 'fc-cs-4',
            front: 'Simplify NOT(A AND B) using De Morgan’s Law.',
            back: '(NOT A) OR (NOT B)',
            status: 'needs-review',
          },
          {
            id: 'fc-cs-5',
            front: 'Which logic gate outputs 1 only when its two inputs are different?',
            back: 'The XOR (Exclusive OR) gate.',
            status: 'mastered',
          },
        ],
      },
      {
        id: 'deck-math-quad',
        subjectId: 'math',
        topic: 'Quadratic Functions',
        title: 'Quadratics, Discriminant & Vertex',
        updatedAt: now.toISOString(),
        cards: [
          {
            id: 'fc-math-1',
            front: 'What is the formula for the discriminant of ax² + bx + c = 0?',
            back: 'Δ = b² − 4ac',
            status: 'needs-review',
          },
          {
            id: 'fc-math-2',
            front: 'If Δ < 0, how many x-intercepts does the quadratic graph have?',
            back: 'Zero real x-intercepts (the parabola lies entirely above or below the x-axis).',
            status: 'needs-review',
          },
          {
            id: 'fc-math-3',
            front: 'How do you find the x-coordinate of the vertex from ax² + bx + c?',
            back: 'x = −b / (2a)',
            status: 'unseen',
          },
          {
            id: 'fc-math-4',
            front: 'State the Pythagorean trigonometric identity.',
            back: 'sin²(θ) + cos²(θ) = 1',
            status: 'mastered',
          },
        ],
      },
      {
        id: 'deck-bio-cell',
        subjectId: 'bio',
        topic: 'Cellular Respiration',
        title: 'ATP, Mitochondria & Mitosis',
        updatedAt: now.toISOString(),
        cards: [
          {
            id: 'fc-bio-1',
            front: 'Where does Glycolysis take place inside a eukaryotic cell?',
            back: 'In the cytoplasm (cytosol); it does not require oxygen.',
            status: 'mastered',
          },
          {
            id: 'fc-bio-2',
            front: 'What role does oxygen play in the Electron Transport Chain?',
            back: 'It serves as the final electron acceptor, combining with H⁺ to form water (H₂O).',
            status: 'needs-review',
          },
          {
            id: 'fc-bio-3',
            front: 'During which phase of mitosis do sister chromatids separate?',
            back: 'Anaphase (pulled apart by spindle fibres to opposite poles).',
            status: 'mastered',
          },
          {
            id: 'fc-bio-4',
            front: 'How many net ATP molecules are produced directly by Glycolysis per glucose?',
            back: '2 net ATP molecules (4 produced minus 2 invested).',
            status: 'unseen',
          },
        ],
      },
    ],
    quizzes: [
      {
        id: 'quiz-cs-algo',
        subjectId: 'cs',
        topic: 'Algorithms & Big-O',
        title: 'Algorithms & Logic Check',
        questions: [
          {
            id: 'q-cs-1',
            question: 'What is the maximum number of comparisons Binary Search needs on a sorted list of 128 items?',
            options: ['7 comparisons', '16 comparisons', '64 comparisons', '128 comparisons'],
            correctIndex: 0,
            explanation: 'Since 2⁷ = 128, halving 128 elements takes at most log₂(128) = 7 steps (or 8 including final check).',
          },
          {
            id: 'q-cs-2',
            question: 'Which statement is true about Linear Search?',
            options: [
              'It requires the array to be sorted first',
              'Its worst-case complexity is O(n)',
              'It always finishes in O(1) time',
              'It uses a divide-and-conquer strategy',
            ],
            correctIndex: 1,
            explanation: 'Linear search inspects items one by one, so in the worst case it checks all n elements: O(n).',
          },
          {
            id: 'q-cs-3',
            question: 'According to De Morgan’s Law, NOT(A OR B) is equivalent to:',
            options: ['(NOT A) OR (NOT B)', 'A AND B', '(NOT A) AND (NOT B)', 'A XOR B'],
            correctIndex: 2,
            explanation: 'Inverting an OR flips the operator to AND and negates both operands: (NOT A) AND (NOT B).',
          },
          {
            id: 'q-cs-4',
            question: 'Which sorting algorithm guarantees O(n log n) in both average and worst cases?',
            options: ['Bubble Sort', 'Insertion Sort', 'Merge Sort', 'Selection Sort'],
            correctIndex: 2,
            explanation: 'Merge Sort always splits the list in half and merges in linear time, maintaining O(n log n).',
          },
        ],
      },
      {
        id: 'quiz-math-quad',
        subjectId: 'math',
        topic: 'Quadratic Functions',
        title: 'Quadratics & Discriminant Drill',
        questions: [
          {
            id: 'q-math-1',
            question: 'For 2x² − 4x + 2 = 0, what is the value of the discriminant Δ?',
            options: ['−16', '0', '16', '32'],
            correctIndex: 1,
            explanation: 'Δ = b² − 4ac = (−4)² − 4(2)(2) = 16 − 16 = 0, meaning one repeated real root.',
          },
          {
            id: 'q-math-2',
            question: 'What is the x-coordinate of the vertex of y = x² − 6x + 5?',
            options: ['−3', '3', '5', '6'],
            correctIndex: 1,
            explanation: 'Using x = −b / (2a): −(−6) / (2 × 1) = 3.',
          },
          {
            id: 'q-math-3',
            question: 'If Δ = 25 for a quadratic equation, how many distinct real roots exist?',
            options: ['0 real roots', '1 repeated real root', '2 distinct real roots', 'Infinite roots'],
            correctIndex: 2,
            explanation: 'Whenever Δ > 0, the quadratic has two distinct real roots.',
          },
          {
            id: 'q-math-4',
            question: 'Which exact value equals cos(60°)?',
            options: ['1/2', '√2/2', '√3/2', '1'],
            correctIndex: 0,
            explanation: 'In a 30-60-90 triangle, cos(60°) = adjacent / hypotenuse = 1/2.',
          },
        ],
      },
      {
        id: 'quiz-bio-cell',
        subjectId: 'bio',
        topic: 'Cellular Respiration',
        title: 'Respiration & Mitosis Quiz',
        questions: [
          {
            id: 'q-bio-1',
            question: 'Which stage of cellular respiration produces the largest share of ATP?',
            options: ['Glycolysis', 'Krebs Cycle', 'Electron Transport Chain', 'Fermentation'],
            correctIndex: 2,
            explanation: 'The Electron Transport Chain & chemiosmosis yield ~32–34 ATP per glucose molecule.',
          },
          {
            id: 'q-bio-2',
            question: 'What happens during Metaphase in mitosis?',
            options: [
              'Sister chromatids separate to poles',
              'Chromosomes align along the equator',
              'Nuclear membrane reforms',
              'DNA is replicated',
            ],
            correctIndex: 1,
            explanation: 'During Metaphase ("Middle"), condensed chromosomes align along the metaphase plate.',
          },
          {
            id: 'q-bio-3',
            question: 'Where does the Krebs Cycle occur in eukaryotic cells?',
            options: ['Cytoplasm', 'Mitochondrial matrix', 'Chloroplast stroma', 'Nucleolus'],
            correctIndex: 1,
            explanation: 'Pyruvate enters the mitochondrial matrix where the Krebs Cycle takes place.',
          },
          {
            id: 'q-bio-4',
            question: 'What is the end product of Glycolysis before entering the mitochondria?',
            options: ['Lactate', 'Pyruvate', 'Oxygen', 'Cellulose'],
            correctIndex: 1,
            explanation: 'Each 6-carbon glucose is broken down into two 3-carbon pyruvate molecules.',
          },
        ],
      },
    ],
    quizResults: [
      {
        id: 'res-seed-1',
        quizId: 'quiz-math-quad',
        subjectId: 'math',
        topic: 'Quadratic Functions',
        score: 50,
        correctCount: 2,
        totalCount: 4,
        completedAt: new Date(now.getTime() - 86400000).toISOString(),
      },
      {
        id: 'res-seed-2',
        quizId: 'quiz-cs-algo',
        subjectId: 'cs',
        topic: 'Algorithms & Big-O',
        score: 75,
        correctCount: 3,
        totalCount: 4,
        completedAt: new Date(now.getTime() - 43200000).toISOString(),
      },
      {
        id: 'res-seed-3',
        quizId: 'quiz-bio-cell',
        subjectId: 'bio',
        topic: 'Cellular Respiration',
        score: 100,
        correctCount: 4,
        totalCount: 4,
        completedAt: new Date(now.getTime() - 21600000).toISOString(),
      },
    ],
    homework: [
      {
        id: 'hw-1',
        title: 'Complete Quadratic Discriminant Worksheet (Q1–Q10)',
        subjectId: 'math',
        dueDate: today,
        reminderTime: '17:00',
        priority: 'high',
        completed: false,
        createdAt: now.toISOString(),
      },
      {
        id: 'hw-2',
        title: 'Trace Binary Search Pseudocode on 8-element Array',
        subjectId: 'cs',
        dueDate: today,
        reminderTime: '18:30',
        priority: 'medium',
        completed: false,
        createdAt: now.toISOString(),
      },
      {
        id: 'hw-3',
        title: 'Annotate Mitosis Microscope Lab Diagram',
        subjectId: 'bio',
        dueDate: tomorrow,
        reminderTime: '16:00',
        priority: 'medium',
        completed: false,
        createdAt: now.toISOString(),
      },
      {
        id: 'hw-4',
        title: 'Revise De Morgan’s Laws Practice Sheet',
        subjectId: 'cs',
        dueDate: inThreeDays,
        reminderTime: '19:00',
        priority: 'low',
        completed: false,
        createdAt: now.toISOString(),
      },
      {
        id: 'hw-5',
        title: 'Summarize Glycolysis & Krebs Cycle Inputs/Outputs',
        subjectId: 'bio',
        dueDate: yesterday,
        reminderTime: '15:30',
        priority: 'medium',
        completed: true,
        createdAt: now.toISOString(),
      },
    ],
    streak: {
      currentDays: 4,
      lastActiveDate: today,
      totalFocusMinutes: 75,
    },
  };
}
