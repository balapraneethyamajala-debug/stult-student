import { GradeChapter, GradeLevel, DialogueNode, NPC, ExamQuestion, BattleOpponent } from '../types/game';

export const GRADE_CHAPTERS: Record<GradeLevel, GradeChapter> = {
  1: {
    grade: 1,
    title: 'Grade 1: The First Spark',
    subtitle: 'Classroom 1-1 Antics & The Great Escape',
    description: 'A mischievous new beginning. Test your aim with the infamous chalk throw, handle teacher accusations, and sneak past Officer Bruce.',
    startingLocation: 'CLASSROOM',
    initialObjective: 'Sit at your desk and listen to Mrs. Vance... or plan your prank!',
  },
  2: {
    grade: 2,
    title: 'Grade 2: The Science Room Rumor',
    subtitle: 'Locker Gossip & False Allegations',
    description: 'A broken test tube triggers classroom gossip. Interview witnesses to find who framed you and clear your academic record.',
    startingLocation: 'HALLWAY',
    initialObjective: 'Investigate the hallway lockers to uncover the real beaker culprit.',
  },
  3: {
    grade: 3,
    title: 'Grade 3: The First Formal Exam',
    subtitle: 'Single Invigilator & Stealth Tactics',
    description: 'Mr. Harrison patrols the aisles with an eagle eye. Solve real science questions while managing stress and concealment choices.',
    startingLocation: 'CLASSROOM',
    initialObjective: 'Take your seat for the Grade 3 General Science examination.',
  },
  4: {
    grade: 4,
    title: 'Grade 4: Festival Rivalry & Secret Blueprints',
    subtitle: 'Restricted Library Archive & The Blueprint Cipher',
    description: 'Takeshi vandalizes the school festival banner and hides the evidence. Sneak into the restricted Library section, decode Bookshelf #7, and uncover the 1984 campus escape blueprints.',
    startingLocation: 'LIBRARY',
    initialObjective: 'Grade 4 Task: Search Bookshelf #7 in the Library to decode the 1984 campus blueprint cipher!',
  },
  5: {
    grade: 5,
    title: 'Grade 5: The Science Wing Infiltration',
    subtitle: 'Midnight Chemistry Lab & Rubric Recovery',
    description: 'Takeshi locked the stolen exam formula rubric inside the science lab cabinet. Infiltrate the chemistry wing after hours, bypass chemical tripwires, and perform the luminescent copper reaction.',
    startingLocation: 'HALLWAY',
    initialObjective: 'Grade 5 Task: Infiltrate the Science Wing chemical cabinet in the Hallway to crack the rubric safe!',
  },
  6: {
    grade: 6,
    title: 'Grade 6: The Inter-School Tournament & The Accident',
    subtitle: 'Sports Sabotage & Rival Confrontation',
    description: 'Takeshi hides the track squad shoes. Retrieve them, battle the rival squad in turn-based combat, and experience the fateful bicycle event.',
    startingLocation: 'PLAYGROUND',
    initialObjective: 'Grade 6 Task: Find the stolen track spikes behind the soccer bleachers and defeat the rivals!',
  },
  7: {
    grade: 7,
    title: 'Grade 7: The Great Cafeteria Food Fight Riot',
    subtitle: 'Syndicate Extortion & Freshmen Voucher Liberation',
    description: 'Takeshi’s gang hoards all the lunch meal vouchers, extorting younger students. Coordinate with Kenji and Maya to execute the chaotic food fight distraction and crack the voucher safe.',
    startingLocation: 'PLAYGROUND',
    initialObjective: 'Grade 7 Task: Takeshi is hoarding lunch vouchers at the cafeteria tables! Rally Kenji & Maya for the food fight riot!',
  },
  8: {
    grade: 8,
    title: 'Grade 8: The Invigilator Squad',
    subtitle: 'Coordinated Setup & Quick Disposal',
    description: 'Takeshi slips illicit study notes into your backpack. Neutralize the evidence before the inspection squad begins bag checks.',
    startingLocation: 'CLASSROOM',
    initialObjective: 'Grade 8 Task: Dispose of the planted cheat paper before the inspection squad enters.',
  },
  9: {
    grade: 9,
    title: 'Grade 9: The Stormy Rooftop Summit',
    subtitle: 'Live Campus PA Exposure & Extortion Neutralization',
    description: 'On the eve of the final board exam, Takeshi surrounds your squad on the stormy school roof with forged cheat sheets. Hack into the campus PA system with Leo and Daiki to expose their blackmail to the entire school.',
    startingLocation: 'GATE',
    initialObjective: 'Grade 9 Task: Takeshi summoned you to the stormy rooftop! Climb the staircase to expose the syndicate on the PA!',
  },
  10: {
    grade: 10,
    title: 'Grade 10: The Senior Board Finale',
    subtitle: 'Grand Board Exam & Ultimate Resolution',
    description: 'The culmination of 10 years. Complete the Board Exam, confront rival Takeshi once and for all, and determine your ultimate graduation fate.',
    startingLocation: 'CLASSROOM',
    initialObjective: 'Complete your final Grade 10 Board Exam paper with flying colors.',
  },
};

// Exam questions for each testing milestone (Grades 1 to 10)
export const EXAM_QUESTIONS: Record<GradeLevel, ExamQuestion[]> = {
  1: [
    {
      id: 'g1_q1',
      subject: 'Elementary Science',
      question: 'Which of these gives plant leaves their vibrant green color?',
      options: [
        { label: 'A', text: 'Chlorophyll', isCorrect: true },
        { label: 'B', text: 'Melanin', isCorrect: false },
        { label: 'C', text: 'Hemoglobin', isCorrect: false },
        { label: 'D', text: 'Keratin', isCorrect: false },
      ],
      explanation: 'Chlorophyll is the green pigment in plant chloroplasts essential for absorbing sunlight.',
    },
    {
      id: 'g1_q2',
      subject: 'Basic Arithmetic',
      question: 'If you have 8 pencils and give 3 to Maya, how many pencils do you have left?',
      options: [
        { label: 'A', text: '4 pencils', isCorrect: false },
        { label: 'B', text: '5 pencils', isCorrect: true },
        { label: 'C', text: '6 pencils', isCorrect: false },
        { label: 'D', text: '11 pencils', isCorrect: false },
      ],
      explanation: '8 - 3 = 5 pencils remaining.',
    },
    {
      id: 'g1_q3',
      subject: 'Nature & Seasons',
      question: 'In which season do leaves change color and drop from deciduous trees?',
      options: [
        { label: 'A', text: 'Spring', isCorrect: false },
        { label: 'B', text: 'Summer', isCorrect: false },
        { label: 'C', text: 'Autumn / Fall', isCorrect: true },
        { label: 'D', text: 'Winter', isCorrect: false },
      ],
      explanation: 'Deciduous trees shed their foliage in autumn in preparation for cold winter dormancy.',
    },
  ],
  2: [
    {
      id: 'g2_q1',
      subject: 'Elementary Math',
      question: 'If a school has 6 classrooms with 25 desks each, how many student desks are there in total?',
      options: [
        { label: 'A', text: '120 desks', isCorrect: false },
        { label: 'B', text: '150 desks', isCorrect: true },
        { label: 'C', text: '175 desks', isCorrect: false },
        { label: 'D', text: '160 desks', isCorrect: false },
      ],
      explanation: '6 × 25 = 150 student desks.',
    },
    {
      id: 'g2_q2',
      subject: 'Living Systems',
      question: 'Which of the following animals is classified as a warm-blooded mammal?',
      options: [
        { label: 'A', text: 'Goldfish', isCorrect: false },
        { label: 'B', text: 'Tree Frog', isCorrect: false },
        { label: 'C', text: 'Dolphin', isCorrect: true },
        { label: 'D', text: 'Lizard', isCorrect: false },
      ],
      explanation: 'Dolphins are aquatic mammals that breathe air through blowholes and nurse their young.',
    },
    {
      id: 'g2_q3',
      subject: 'Measurement Units',
      question: 'How many centimeters are there in 2.5 meters?',
      options: [
        { label: 'A', text: '25 cm', isCorrect: false },
        { label: 'B', text: '250 cm', isCorrect: true },
        { label: 'C', text: '2500 cm', isCorrect: false },
        { label: 'D', text: '0.25 cm', isCorrect: false },
      ],
      explanation: '1 meter = 100 cm, so 2.5 × 100 = 250 cm.',
    },
  ],
  3: [
    {
      id: 'g3_q1',
      subject: 'General Science',
      question: 'What is the primary biological function of photosynthesis in green plants?',
      options: [
        { label: 'A', text: 'Releasing carbon dioxide into the soil', isCorrect: false },
        { label: 'B', text: 'Converting sunlight energy into chemical glucose', isCorrect: true },
        { label: 'C', text: 'Absorbing oxygen from roots to digest water', isCorrect: false },
        { label: 'D', text: 'Cooling the stem during midday heat', isCorrect: false },
      ],
      explanation: 'Photosynthesis synthesizes glucose and oxygen from CO2 and water utilizing photon energy.',
    },
    {
      id: 'g3_q2',
      subject: 'Earth Science',
      question: 'Which layer of the Earth lies directly beneath the solid continental crust?',
      options: [
        { label: 'A', text: 'Outer Core', isCorrect: false },
        { label: 'B', text: 'Mantle', isCorrect: true },
        { label: 'C', text: 'Inner Core', isCorrect: false },
        { label: 'D', text: 'Lithosphere base', isCorrect: false },
      ],
      explanation: 'The mantle is the thickest silicate layer of Earth, extending about 2,900 km deep.',
    },
    {
      id: 'g3_q3',
      subject: 'Fractional Math',
      question: 'Simplify the fraction 18/24 to its lowest terms:',
      options: [
        { label: 'A', text: '2/3', isCorrect: false },
        { label: 'B', text: '3/4', isCorrect: true },
        { label: 'C', text: '6/8', isCorrect: false },
        { label: 'D', text: '9/12', isCorrect: false },
      ],
      explanation: 'Dividing numerator and denominator by their greatest common factor (6) yields 3/4.',
    },
  ],
  4: [
    {
      id: 'g4_q1',
      subject: 'World Geography',
      question: 'Which river is recognized as the longest river in the world by general consensus?',
      options: [
        { label: 'A', text: 'Amazon River', isCorrect: false },
        { label: 'B', text: 'Nile River', isCorrect: true },
        { label: 'C', text: 'Yangtze River', isCorrect: false },
        { label: 'D', text: 'Mississippi River', isCorrect: false },
      ],
      explanation: 'The Nile River spans approximately 6,650 kilometers across northeastern Africa.',
    },
    {
      id: 'g4_q2',
      subject: 'States of Matter',
      question: 'What phase change occurs when solid ice turns directly into water vapor gas?',
      options: [
        { label: 'A', text: 'Condensation', isCorrect: false },
        { label: 'B', text: 'Sublimation', isCorrect: true },
        { label: 'C', text: 'Evaporation', isCorrect: false },
        { label: 'D', text: 'Deposition', isCorrect: false },
      ],
      explanation: 'Sublimation is the direct transition from solid to gaseous state bypassing the liquid phase.',
    },
    {
      id: 'g4_q3',
      subject: 'Geometry',
      question: 'What is the perimeter of a rectangle with length 12 meters and width 7 meters?',
      options: [
        { label: 'A', text: '19 meters', isCorrect: false },
        { label: 'B', text: '38 meters', isCorrect: true },
        { label: 'C', text: '84 meters', isCorrect: false },
        { label: 'D', text: '42 meters', isCorrect: false },
      ],
      explanation: 'Perimeter = 2 × (Length + Width) = 2 × (12 + 7) = 38 meters.',
    },
  ],
  5: [
    {
      id: 'g5_q1',
      subject: 'Physics Mechanics',
      question: 'What form of potential energy is stored in a compressed or stretched spring?',
      options: [
        { label: 'A', text: 'Gravitational potential energy', isCorrect: false },
        { label: 'B', text: 'Elastic potential energy', isCorrect: true },
        { label: 'C', text: 'Chemical energy', isCorrect: false },
        { label: 'D', text: 'Nuclear binding energy', isCorrect: false },
      ],
      explanation: 'Hooke\'s Law states elastic potential energy U = 1/2 k x² is stored in elastic materials.',
    },
    {
      id: 'g5_q2',
      subject: 'Ecology',
      question: 'In an ecological food chain, organisms that produce their own organic food are called:',
      options: [
        { label: 'A', text: 'Primary Consumers', isCorrect: false },
        { label: 'B', text: 'Autotrophs (Producers)', isCorrect: true },
        { label: 'C', text: 'Decomposers', isCorrect: false },
        { label: 'D', text: 'Apex Predators', isCorrect: false },
      ],
      explanation: 'Autotrophs synthesize organic molecules from inorganic substances using light or chemical energy.',
    },
    {
      id: 'g5_q3',
      subject: 'Electromagnetism',
      question: 'What happens when like magnetic poles (North and North) are placed near each other?',
      options: [
        { label: 'A', text: 'They strongly attract', isCorrect: false },
        { label: 'B', text: 'They repel each other', isCorrect: true },
        { label: 'C', text: 'They demagnetize instantly', isCorrect: false },
        { label: 'D', text: 'No force is observed', isCorrect: false },
      ],
      explanation: 'Fundamental magnetic principle: like poles repel, while opposite poles attract.',
    },
  ],
  6: [
    {
      id: 'g6_q1',
      subject: 'Human Physiology',
      question: 'Which chamber of the human heart pumps oxygenated blood out into the systemic aorta?',
      options: [
        { label: 'A', text: 'Right Atrium', isCorrect: false },
        { label: 'B', text: 'Left Ventricle', isCorrect: true },
        { label: 'C', text: 'Right Ventricle', isCorrect: false },
        { label: 'D', text: 'Left Atrium', isCorrect: false },
      ],
      explanation: 'The thick muscular left ventricle generates high pressure to pump oxygenated blood across the body.',
    },
    {
      id: 'g6_q2',
      subject: 'Kinematics',
      question: 'If a bicycle accelerates uniformly from rest at 2 m/s² for 5 seconds, what is its final speed?',
      options: [
        { label: 'A', text: '5 m/s', isCorrect: false },
        { label: 'B', text: '10 m/s', isCorrect: true },
        { label: 'C', text: '15 m/s', isCorrect: false },
        { label: 'D', text: '25 m/s', isCorrect: false },
      ],
      explanation: 'v = u + at = 0 + (2 × 5) = 10 m/s.',
    },
    {
      id: 'g6_q3',
      subject: 'Cell Biology',
      question: 'Which organelle is universally referred to as the "Powerhouse of the Cell"?',
      options: [
        { label: 'A', text: 'Nucleus', isCorrect: false },
        { label: 'B', text: 'Mitochondria', isCorrect: true },
        { label: 'C', text: 'Lysosome', isCorrect: false },
        { label: 'D', text: 'Vacuole', isCorrect: false },
      ],
      explanation: 'Mitochondria generate the majority of cellular chemical energy in the form of ATP.',
    },
  ],
  7: [
    {
      id: 'g7_q1',
      subject: 'Inorganic Chemistry',
      question: 'What is the pH value of pure distilled water at standard ambient conditions (25°C)?',
      options: [
        { label: 'A', text: 'pH 5', isCorrect: false },
        { label: 'B', text: 'pH 7 (Neutral)', isCorrect: true },
        { label: 'C', text: 'pH 9', isCorrect: false },
        { label: 'D', text: 'pH 14', isCorrect: false },
      ],
      explanation: 'At 25°C, [H+] = [OH-] = 10^-7 M, resulting in an exact neutral pH of 7.',
    },
    {
      id: 'g7_q2',
      subject: 'Algebraic Equations',
      question: 'Solve for x in the linear algebraic equation: 4x - 9 = 23',
      options: [
        { label: 'A', text: 'x = 6', isCorrect: false },
        { label: 'B', text: 'x = 8', isCorrect: true },
        { label: 'C', text: 'x = 7', isCorrect: false },
        { label: 'D', text: 'x = 10', isCorrect: false },
      ],
      explanation: '4x = 23 + 9 = 32, hence x = 32 / 4 = 8.',
    },
    {
      id: 'g7_q3',
      subject: 'Periodic Table',
      question: 'What is the chemical symbol and atomic number of the element Gold?',
      options: [
        { label: 'A', text: 'Ag (47)', isCorrect: false },
        { label: 'B', text: 'Au (79)', isCorrect: true },
        { label: 'C', text: 'Pt (78)', isCorrect: false },
        { label: 'D', text: 'Fe (26)', isCorrect: false },
      ],
      explanation: 'Gold symbol Au derives from the Latin "Aurum", with atomic number 79.',
    },
  ],
  8: [
    {
      id: 'g8_q1',
      subject: 'Classical Mechanics',
      question: 'According to Newton’s Second Law of Motion, how is net Force defined mathematically?',
      options: [
        { label: 'A', text: 'Force = Mass × Velocity', isCorrect: false },
        { label: 'B', text: 'Force = Mass × Acceleration (F = ma)', isCorrect: true },
        { label: 'C', text: 'Force = Work ÷ Time', isCorrect: false },
        { label: 'D', text: 'Force = Momentum × Distance', isCorrect: false },
      ],
      explanation: 'F = dp/dt = m · a states that acceleration is proportional to net applied force.',
    },
    {
      id: 'g8_q2',
      subject: 'Genetics & Heredity',
      question: 'In DNA molecular structure, which nitrogenous base binds specifically with Adenine (A)?',
      options: [
        { label: 'A', text: 'Cytosine (C)', isCorrect: false },
        { label: 'B', text: 'Thymine (T)', isCorrect: true },
        { label: 'C', text: 'Guanine (G)', isCorrect: false },
        { label: 'D', text: 'Uracil (U)', isCorrect: false },
      ],
      explanation: 'Watson-Crick base pairing: Adenine pairs with Thymine via two hydrogen bonds (A=T).',
    },
    {
      id: 'g8_q3',
      subject: 'Optics & Wave Physics',
      question: 'What optical phenomenon explains why a straw appears bent when submerged in a glass of water?',
      options: [
        { label: 'A', text: 'Total Internal Reflection', isCorrect: false },
        { label: 'B', text: 'Refraction of Light', isCorrect: true },
        { label: 'C', text: 'Diffraction', isCorrect: false },
        { label: 'D', text: 'Polarization', isCorrect: false },
      ],
      explanation: 'Refraction is the bending of light waves as they transition between media of differing refractive indices.',
    },
  ],
  9: [
    {
      id: 'g9_q1',
      subject: 'Organic Chemistry',
      question: 'What is the chemical molecular formula of the simplest aromatic hydrocarbon, Benzene?',
      options: [
        { label: 'A', text: 'C6H12', isCorrect: false },
        { label: 'B', text: 'C6H6', isCorrect: true },
        { label: 'C', text: 'CH4', isCorrect: false },
        { label: 'D', text: 'C2H5OH', isCorrect: false },
      ],
      explanation: 'Benzene consists of six carbon atoms joined in a planar hexagonal ring with alternating conjugated pi bonds.',
    },
    {
      id: 'g9_q2',
      subject: 'Quadratic Equations',
      question: 'Find the real solutions for the quadratic equation: x² - 7x + 12 = 0',
      options: [
        { label: 'A', text: 'x = 2 and x = 6', isCorrect: false },
        { label: 'B', text: 'x = 3 and x = 4', isCorrect: true },
        { label: 'C', text: 'x = -3 and x = -4', isCorrect: false },
        { label: 'D', text: 'x = 1 and x = 12', isCorrect: false },
      ],
      explanation: 'Factoring: (x - 3)(x - 4) = 0, giving roots x = 3 and x = 4.',
    },
    {
      id: 'g9_q3',
      subject: 'Thermodynamics',
      question: 'Which law of thermodynamics establishes that the total entropy of an isolated system always increases?',
      options: [
        { label: 'A', text: 'Zeroth Law', isCorrect: false },
        { label: 'B', text: 'Second Law of Thermodynamics', isCorrect: true },
        { label: 'C', text: 'First Law (Conservation)', isCorrect: false },
        { label: 'D', text: 'Third Law (Absolute Zero)', isCorrect: false },
      ],
      explanation: 'The Second Law states that natural spontaneous processes move towards thermodynamic equilibrium and maximum entropy.',
    },
  ],
  10: [
    {
      id: 'g10_q1',
      subject: 'Senior Board: Cellular Biochemistry',
      question: 'What cellular membrane complex drives ATP synthesis via proton-motive force in oxidative phosphorylation?',
      options: [
        { label: 'A', text: 'DNA Polymerase III', isCorrect: false },
        { label: 'B', text: 'ATP Synthase Complex V', isCorrect: true },
        { label: 'C', text: 'Ribosomal Peptidyl Transferase', isCorrect: false },
        { label: 'D', text: 'Cytochrome P450', isCorrect: false },
      ],
      explanation: 'ATP Synthase harnesses the electrochemical proton gradient across the inner mitochondrial membrane to phosphorylate ADP.',
    },
    {
      id: 'g10_q2',
      subject: 'Senior Board: Differential Calculus',
      question: 'Calculate the derivative f\'(x) for the function f(x) = 4x³ - 5x² + 7x - 9:',
      options: [
        { label: 'A', text: '12x² - 10x + 7', isCorrect: true },
        { label: 'B', text: '4x² - 10x + 7', isCorrect: false },
        { label: 'C', text: '12x³ - 5x + 7', isCorrect: false },
        { label: 'D', text: '12x² - 5x', isCorrect: false },
      ],
      explanation: 'By power rule: d/dx(4x³) = 12x², d/dx(-5x²) = -10x, d/dx(7x) = 7, d/dx(-9) = 0.',
    },
    {
      id: 'g10_q3',
      subject: 'Senior Board: Quantum Physics',
      question: 'What is the relationship between photon energy (E) and its frequency (ν) defined by Max Planck?',
      options: [
        { label: 'A', text: 'E = m c²', isCorrect: false },
        { label: 'B', text: 'E = h · ν (where h is Planck constant)', isCorrect: true },
        { label: 'C', text: 'E = 1/2 m v²', isCorrect: false },
        { label: 'D', text: 'E = F · d', isCorrect: false },
      ],
      explanation: 'Planck\'s quantum relation E = hν states energy is quantized in discrete packets proportional to frequency.',
    },
  ],
};

// Battle Opponents for Grade 6 & Grade 8 (Tough, fight back aggressively!)
export const RIVAL_BATTLE_SQUAD: BattleOpponent[] = [
  {
    name: 'Takeshi (Rival Leader)',
    hp: 160,
    maxHp: 160,
    attackPower: 38,
    defense: 12,
    sprite: 'rival',
    personality: 'Aggressive and smug. Commands the schoolyard pack with heavy lunges.',
    specialMove: 'Bleacher Crushing Kick',
  },
  {
    name: 'Daiki (Takeshi\'s Enforcer)',
    hp: 130,
    maxHp: 130,
    attackPower: 34,
    defense: 15,
    sprite: 'enforcer',
    personality: 'Muscular sports track captain who blocks attacks with an iron guard.',
    specialMove: 'Tackle Shoulder Ram',
  },
  {
    name: 'Ryu (Class Gossip & Kickboxer)',
    hp: 110,
    maxHp: 110,
    attackPower: 30,
    defense: 8,
    sprite: 'gossip',
    personality: 'Fast-talking provocateur who dodges and throws counter-strikes.',
    specialMove: 'Rapid Flurry Punch',
  },
  {
    name: 'Shin (Sneak Striker)',
    hp: 95,
    maxHp: 95,
    attackPower: 28,
    defense: 8,
    sprite: 'sneak',
    personality: 'Quick to throw blame, hurl chalkboard erasers, and kick from behind.',
    specialMove: 'Dirt Toss & Trip',
  },
];

// Dialogue trees for Grade progression
export const STORY_DIALOGUES: Record<string, DialogueNode> = {
  // GRADE 1
  g1_teacher_desk_tapping: {
    id: 'g1_teacher_desk_tapping',
    speaker: 'Mrs. Vance',
    portrait: 'teacher_vance',
    text: 'Class! Quiet down this instant! Someone was drumming on their wooden desk while I was solving equations. Kenji tells me it came from your row, young man!',
    choices: [
      {
        id: 1,
        text: '1. Deny aggressively and shout at Kenji',
        isCorrect: false,
        feedbackText: 'Mrs. Vance frowns deeply: "Do not raise your voice in my classroom! Suspicion raised!"',
        statChanges: { suspicion: 15, reputation: -5 },
      },
      {
        id: 2,
        text: '2. Respectfully explain: "Kenji\'s metal ruler slipped off his desk, Ma\'am."',
        isCorrect: true,
        feedbackText: 'Mrs. Vance glances at the floor and spots Kenji\'s fallen ruler: "I see. Pick it up quietly Kenji. Back to work."',
        statChanges: { suspicion: -10, reputation: 5, discipline: 5 },
        nextStep: 'CHALK_OBJECTIVE',
      },
      {
        id: 3,
        text: '3. Stay silent and glare at the floor',
        isCorrect: false,
        feedbackText: 'Silence makes you appear guilty. Mrs. Vance keeps a stern watch on you.',
        statChanges: { suspicion: 10, stress: 10 },
      },
      {
        id: 4,
        text: '4. Blame the girl sitting behind you',
        isCorrect: false,
        feedbackText: 'The entire class groans at your cowardly scapegoating. Reputation plummets.',
        statChanges: { reputation: -15, suspicion: 15 },
      },
    ],
  },
  g1_after_chalk_hit: {
    id: 'g1_after_chalk_hit',
    speaker: 'Mrs. Vance',
    portrait: 'teacher_vance',
    text: '*SMACK!* A chalk piece ricochets right off the blackboard bullseye! Mrs. Vance whips around with chalk dust flying: "WHO threw that piece of chalk?!"',
    choices: [
      {
        id: 1,
        text: '1. Point your finger immediately at Daiki',
        isCorrect: false,
        feedbackText: 'Daiki points back: "He\'s lying, teacher!" Mrs. Vance looks between both of you skeptically.',
        statChanges: { suspicion: 20 },
      },
      {
        id: 2,
        text: '2. Keep head down writing notes intently with both hands visible',
        isCorrect: true,
        feedbackText: 'Mrs. Vance scans the room. Seeing your neat notes and chalk-free hands: "Hmm... nobody owns up? Extra homework for the whole row!" You evaded detection!',
        statChanges: { reputation: 10, suspicion: -15, knowledge: 5 },
        nextStep: 'ESCAPE_GATE_OBJECTIVE',
      },
      {
        id: 3,
        text: '3. Burst out laughing out loud',
        isCorrect: false,
        feedbackText: 'Your sudden laughter gives you away instantly! Detention warning issued!',
        statChanges: { suspicion: 30, discipline: -10 },
      },
      {
        id: 4,
        text: '4. Stand up and confess proudly',
        isCorrect: false,
        feedbackText: 'Mrs. Vance is stunned by your audacity: "Straight to the disciplinary office!" Try a subtler approach.',
        statChanges: { discipline: -20 },
      },
    ],
  },
  g1_wall_jump_success: {
    id: 'g1_wall_jump_success',
    speaker: 'Officer Bruce',
    portrait: 'guard_bruce',
    text: 'Officer Bruce shines his flashlight at the courtyard wall: "Wait... was that a student leaping over the hedge? Must\'ve been a stray school cat..." You made it over the wall cleanly!',
    choices: [
      {
        id: 1,
        text: '1. Celebrate silently and sprint toward the Grade 2 corridor',
        isCorrect: true,
        feedbackText: 'Grade 1 Complete! You navigated the classroom antics, chalk projectile challenge, and the courtyard wall escape!',
        nextStep: 'ADVANCE_GRADE',
      },
    ],
  },

  // GRADE 2
  g2_locker_investigation: {
    id: 'g2_locker_investigation',
    speaker: 'Maya',
    portrait: 'friend_maya',
    text: 'Hey! Takeshi told everyone you cracked the chemistry beaker during lunch. But I saw him stuffing the broken glass fragments into locker #42 with mud on his sneakers!',
    choices: [
      {
        id: 1,
        text: '1. Inspect Locker #42 and photograph the mud prints',
        isCorrect: true,
        feedbackText: 'You found the muddy prints matching Takeshi\'s sneakers! Solid evidence gathered.',
        statChanges: { knowledge: 10, reputation: 10 },
        nextStep: 'G2_CONFRONT_TEACHER',
      },
      {
        id: 2,
        text: '2. Punch Takeshi\'s locker with your fist',
        isCorrect: false,
        feedbackText: 'You bruised your hand and the loud clang brought a teacher running over!',
        statChanges: { stress: 15, hp: -10 },
      },
      {
        id: 3,
        text: '3. Ignore it and hope people forget',
        isCorrect: false,
        feedbackText: 'Ignoring rumors only allowed Takeshi\'s lie to spread to all 4 classrooms.',
        statChanges: { reputation: -15 },
      },
      {
        id: 4,
        text: '4. Start a rumor that Maya did it',
        isCorrect: false,
        feedbackText: 'Betraying your only helpful friend? Maya stops talking to you.',
        statChanges: { reputation: -25 },
      },
    ],
  },
  g2_teacher_hearing: {
    id: 'g2_teacher_hearing',
    speaker: 'Mr. Harrison',
    portrait: 'teacher_harrison',
    text: 'Takeshi claims you damaged lab glassware. What do you have to say before I enter a black mark on your student file?',
    choices: [
      {
        id: 1,
        text: '1. "Check Locker #42 and Takeshi\'s mud-caked soles, Sir."',
        isCorrect: true,
        feedbackText: 'Mr. Harrison inspects locker #42 and finds the shards: "Takeshi! Into my office! Young man, I apologize for jumping to conclusions."',
        statChanges: { reputation: 15, suspicion: -20, discipline: 10 },
        nextStep: 'ADVANCE_GRADE',
      },
      {
        id: 2,
        text: '2. "You teachers always favor the athletes anyway!"',
        isCorrect: false,
        feedbackText: 'Disrespecting the faculty immediately earns you 3 days of detention.',
        statChanges: { discipline: -25, suspicion: 15 },
      },
      {
        id: 3,
        text: '3. "I don\'t know anything about science!"',
        isCorrect: false,
        feedbackText: 'Feigned ignorance fails to refute Takeshi\'s accusation.',
        statChanges: { suspicion: 10 },
      },
      {
        id: 4,
        text: '4. "It was an accident, I promise!"',
        isCorrect: false,
        feedbackText: 'Admitting guilt for something you didn\'t do destroys your record!',
        statChanges: { reputation: -20 },
      },
    ],
  },

  // GRADE 3 - CHEATING DILEMMA
  g3_chit_emergency: {
    id: 'g3_chit_emergency',
    speaker: 'Mr. Harrison',
    portrait: 'teacher_harrison',
    text: 'Mr. Harrison stops right at the head of your desk row! You feel the formula reference chit in your sleeve. His eyes narrow towards your desktop!',
    choices: [
      {
        id: 1,
        text: '1. Swallow the slip of paper whole',
        isCorrect: false,
        feedbackText: 'You start violently choking on dry paper pulp! Mr. Harrison rushes over with a cup of water and catches the paper.',
        statChanges: { suspicion: 30, hp: -15 },
      },
      {
        id: 2,
        text: '2. Slide chit under eraser sleeve and calculate calmly with pencil',
        isCorrect: true,
        feedbackText: 'Your handwriting doesn\'t stutter. Mr. Harrison glances at your neat math steps: "Good concentration." He moves on down the aisle.',
        statChanges: { suspicion: -15, knowledge: 15, academicScore: 20 },
        nextStep: 'ADVANCE_GRADE',
      },
      {
        id: 3,
        text: '3. Throw the paper onto Chloe\'s desk beside you',
        isCorrect: false,
        feedbackText: 'Chloe gasps and screams: "He threw something at me!" You are caught red-handed.',
        statChanges: { suspicion: 40, reputation: -20 },
      },
      {
        id: 4,
        text: '4. Knock your pencil case off the table loudly',
        isCorrect: false,
        feedbackText: 'Pencils clatter everywhere. Mr. Harrison frowns: "Pick those up right now and keep both hands flat!"',
        statChanges: { stress: 25, suspicion: 15 },
      },
    ],
  },

  // GRADE 6 - BICYCLE ACCIDENT STORY CUTSCENE
  g6_post_battle_accident: {
    id: 'g6_post_battle_accident',
    speaker: 'Narrator',
    portrait: 'protagonist',
    text: 'With Takeshi\'s squad defeated behind the bleachers and the sports spikes recovered, you ride your bicycle along the sunset road home... when suddenly headlights blind you!',
    choices: [
      {
        id: 1,
        text: '1. Brake hard and swerve towards the curb!',
        isCorrect: true,
        feedbackText: 'A speeding car clips your front wheel. Metal scrapes concrete. The vehicle speeds off into the night...',
        nextStep: 'HOSPITAL_CUTSCENE',
      },
    ],
  },
  g6_hospital_teacher: {
    id: 'g6_hospital_teacher',
    speaker: 'Mrs. Vance',
    portrait: 'teacher_vance',
    text: 'You return to class with bandages wrapped across your forehead and arm. Mrs. Vance stands before you with folded arms: "Where is yesterday\'s calculus assignment? An accident is no excuse for falling behind your peers."',
    choices: [
      {
        id: 1,
        text: '1. Present your medical discharge certificate and hospital notes calmly',
        isCorrect: true,
        feedbackText: 'Mrs. Vance inspects the doctor\'s seal: "...Very well. You have until Friday. Take your seat." The cold indifference stings, but your discipline holds.',
        statChanges: { discipline: 15, stress: 10, knowledge: 10 },
        nextStep: 'ADVANCE_GRADE',
      },
      {
        id: 2,
        text: '2. Tear off your bandages in fury and scream',
        isCorrect: false,
        feedbackText: 'Your violent outburst shocks the classroom. The nurse is summoned immediately.',
        statChanges: { stress: 30, discipline: -20 },
      },
      {
        id: 3,
        text: '3. Threaten to sue the school board',
        isCorrect: false,
        feedbackText: 'Threats only bring the Principal into the room with an official warning.',
        statChanges: { suspicion: 20 },
      },
      {
        id: 4,
        text: '4. Walk out of the school and drop out',
        isCorrect: false,
        feedbackText: 'Giving up now abandons 6 years of academic perseverance!',
        statChanges: { stress: 40 },
      },
    ],
  },

  // GRADE 8 - SQUAD BAG CHECK
  g8_squad_search: {
    id: 'g8_squad_search',
    speaker: 'Squad Leader',
    portrait: 'teacher_harrison',
    text: 'A 4-member Invigilator Squad enters: "Attention all students! Stand behind your chairs. Random contraband and unauthorized formula inspection begins now!" You spot a rogue sheet of notes slipped into your outer pouch!',
    choices: [
      {
        id: 1,
        text: '1. Slip sheet into the recycling bin behind teacher podium as class stands to bow',
        isCorrect: true,
        feedbackText: 'With fluid timing during the class greeting bow, you deposit the paper into the paper bin. The squad finds zero contraband in your bag!',
        statChanges: { suspicion: -25, reputation: 20, discipline: 15 },
        nextStep: 'ADVANCE_GRADE',
      },
      {
        id: 2,
        text: '2. Stuff the paper inside your sock',
        isCorrect: false,
        feedbackText: 'The squad inspector pats down ankles: "What is this paper crinkling in your sock?!" Busted!',
        statChanges: { suspicion: 35, discipline: -30 },
      },
      {
        id: 3,
        text: '3. Slip it into Maya\'s backpack',
        isCorrect: false,
        feedbackText: 'Maya gets searched and starts crying. You ruined your friendship forever!',
        statChanges: { reputation: -40, stress: 35 },
      },
      {
        id: 4,
        text: '4. Eat the entire sheet of 80gsm paper',
        isCorrect: false,
        feedbackText: 'The ink and cellulose cause violent coughing right in front of the inspectors.',
        statChanges: { hp: -20, suspicion: 20 },
      },
    ],
  },

  // GRADE 10 - GRADUATION FINALE
  g10_rival_finale: {
    id: 'g10_rival_finale',
    speaker: 'Takeshi',
    portrait: 'rival_takeshi',
    text: 'At the school gate under the cherry blossoms, Takeshi blocks the exit: "Ten years, and you still think you\'re better than us? People will always remember you as the troublemaker, not the scholar!"',
    choices: [
      {
        id: 1,
        text: '1. "My knowledge speaks through my results, Takeshi. Your perception was always your own cage."',
        isCorrect: true,
        feedbackText: 'Takeshi stares in stunned silence. The senior class applauds as the Principal hands you your graduation honours! You overcame every trial with wit, resilience, and knowledge!',
        statChanges: { knowledge: 25, reputation: 30, discipline: 20 },
        nextStep: 'VICTORY_GRADUATION',
      },
      {
        id: 2,
        text: '2. Tackle Takeshi into the decorative fountain',
        isCorrect: false,
        feedbackText: 'A brawl on graduation morning strips away your diploma honours! Stay dignified.',
        statChanges: { discipline: -50 },
      },
      {
        id: 3,
        text: '3. Agree with him and hang your head in shame',
        isCorrect: false,
        feedbackText: 'Do not concede your triumph after 10 grades of resilience!',
        statChanges: { stress: 30 },
      },
      {
        id: 4,
        text: '4. Run away crying',
        isCorrect: false,
        feedbackText: 'Stand tall with the knowledge you earned.',
        statChanges: { reputation: -20 },
      },
    ],
  },

  // SQUAD RECRUITMENT DIALOGUES (Vibe Matching in Classroom/Hallway/Playground)
  recruit_maya: {
    id: 'recruit_maya',
    speaker: 'Maya',
    portrait: 'friend_maya',
    expression: 'NERVOUS',
    text: 'Ren, people say you changed after that bicycle accident. The rumors say you’ve become cold... Do you still care about justice in this school?',
    choices: [
      {
        id: 1,
        text: '“I don’t care about being praised anymore. I only protect those who stand with me.”',
        isCorrect: true,
        feedbackText: 'Maya smiles with tears in her eyes: “That’s all I needed to hear. I’ve got your back!” ✨ VIBE MATCHED: Maya joined your squad as Exam Distractor & Medic!',
        nextStep: 'RECRUIT_MAYA_SUCCESS',
      },
      {
        id: 2,
        text: '“Everyone in this school is my enemy now, including you.”',
        isCorrect: false,
        feedbackText: 'Maya looks away sadly: “I hope that’s just the anger talking... Talk to me when you’re calmer.”',
      },
      {
        id: 3,
        text: '“I just want blind revenge on every teacher and student.”',
        isCorrect: false,
        feedbackText: 'Maya shakes her head: “Blind revenge will only destroy you, Ren. That’s not the boy I knew.”',
      },
    ],
  },

  recruit_kenji: {
    id: 'recruit_kenji',
    speaker: 'Kenji',
    portrait: 'student_kenji',
    expression: 'DETERMINED',
    text: 'Takeshi’s crew has 26 goons waiting for us behind Building C. Are we running away like cowards, or standing our ground?',
    choices: [
      {
        id: 1,
        text: '“We don’t run from anyone. We hit them before they even know what happened.”',
        isCorrect: true,
        feedbackText: 'Kenji cracks his knuckles with a wide grin: “Now that’s a real leader! Count my fists in!” 🥊 VIBE MATCHED: Kenji joined your squad as Frontline Tank & Breaker!',
        nextStep: 'RECRUIT_KENJI_SUCCESS',
      },
      {
        id: 2,
        text: '“Let’s go beg the principal and teachers for protection.”',
        isCorrect: false,
        feedbackText: 'Kenji laughs bitterly: “Like that ever worked for you before? I need a leader with backbone.”',
      },
      {
        id: 3,
        text: '“You go fight them Kenji, I’ll watch from the rooftop.”',
        isCorrect: false,
        feedbackText: 'Kenji scowls: “I don’t take orders from cowards hiding behind my back.”',
      },
    ],
  },

  recruit_leo: {
    id: 'recruit_leo',
    speaker: 'Leo',
    portrait: 'student_kenji',
    expression: 'CONFUSED',
    text: 'If we’re actually taking down the corrupt school hierarchy and Takeshi’s gang, how are we going to pull it off?',
    choices: [
      {
        id: 1,
        text: '“Through brains, sabotage, and unexpected chaos where they least expect it.”',
        isCorrect: true,
        feedbackText: 'Leo smirks and twirls a bundle of wires: “Music to my ears! Let’s bring the house down!” 🧢 VIBE MATCHED: Leo joined your squad as Master Saboteur!',
        nextStep: 'RECRUIT_LEO_SUCCESS',
      },
      {
        id: 2,
        text: '“We should follow all school rules strictly and accept detention.”',
        isCorrect: false,
        feedbackText: 'Leo yawns loudly: “Boring! Count me out if you’re becoming another model teacher’s pet.”',
      },
      {
        id: 3,
        text: '“Charge straight into their fists without any strategy or traps.”',
        isCorrect: false,
        feedbackText: 'Leo shakes his head: “Against 26 guys? That’s suicide, Ren, not a masterplan.”',
      },
    ],
  },

  recruit_daiki: {
    id: 'recruit_daiki',
    speaker: 'Daiki',
    portrait: 'student_kenji',
    expression: 'SAD',
    text: 'Ren... I used to stand with Takeshi and laugh when they pushed you around. Can you ever really trust me on your side?',
    choices: [
      {
        id: 1,
        text: '“Past is past. If you stand with us now against the real tyrants, you’re our brother.”',
        isCorrect: true,
        feedbackText: 'Daiki bows with sincere gratitude: “I will put my body on the line to shield this crew!” 🛡️ VIBE MATCHED: Daiki joined your squad as Titan Shield!',
        nextStep: 'RECRUIT_DAIKI_SUCCESS',
      },
      {
        id: 2,
        text: '“I’ll never forgive you. You’re just a disposable pawn to me.”',
        isCorrect: false,
        feedbackText: 'Daiki hangs his head: “I understand... maybe I don’t belong here.”',
      },
      {
        id: 3,
        text: '“Hand over all your lunch money and maybe I’ll consider it.”',
        isCorrect: false,
        feedbackText: 'Daiki frowns: “Then you’ve become no better than Takeshi.”',
      },
    ],
  },

  recruit_sora: {
    id: 'recruit_sora',
    speaker: 'Sora',
    portrait: 'friend_maya',
    expression: 'DETERMINED',
    text: 'At the evening tuition center, everyone judges you because your notes are crumpled and worn. What do you say to those snobs?',
    choices: [
      {
        id: 1,
        text: '“Flawless calligraphy doesn’t mean a sharp mind. True intellect shows in action.”',
        isCorrect: true,
        feedbackText: 'Sora twirls her calligraphy brush with a triumphant cheer: “Spot on! Let’s show those snobs what real knowledge is!” 🥋 VIBE MATCHED: Sora joined your squad as Acrobatic Striker!',
        nextStep: 'RECRUIT_SORA_SUCCESS',
      },
      {
        id: 2,
        text: '“They’re probably right. I’m just a failure who gets beaten up.”',
        isCorrect: false,
        feedbackText: 'Sora sighs: “Don’t let their shallow insults poison your self-belief, Ren.”',
      },
      {
        id: 3,
        text: '“I don’t care about learning or exams anymore.”',
        isCorrect: false,
        feedbackText: 'Sora crosses her arms: “Then we don’t share the same ambition.”',
      },
    ],
  },

  // ========================================================
  // 4 MAJOR STORYLINE EVENTS INTEGRATED INTO CAMPUS LORE
  // ========================================================

  // STORY EVENT 1: Midnight Chemistry Lab Infiltration
  story_chem_lab: {
    id: 'story_chem_lab',
    speaker: 'Ren',
    portrait: 'protagonist',
    expression: 'DETERMINED',
    text: '🔬 [STORY EVENT: MIDNIGHT CHEMISTRY LAB INFILTRATION] \nAfter hours, you sneak past Officer Bruce into the darkened Science Wing. Takeshi’s gang locked the chemical cabinet with the stolen exam formula rubric. Chemical tripwires glint in the moonlight. How do you bypass the lock?',
    choices: [
      {
        id: 1,
        text: '1. Mix Copper Sulfate (CuSO4) with Sodium Hydroxide (NaOH) to create a glowing blue precipitate and reveal the luminescent UV lock combination!',
        isCorrect: true,
        feedbackText: '🧪 SCIENTIFIC TRIUMPH! The azure reaction illuminates the dials: 4-2-9! The cabinet pops open! You recover the stolen rubric and find Takeshi’s fingerprints on the lock! (+30 Knowledge, +20 Cunning)',
        nextStep: 'STORY_CHEM_LAB_COMPLETE',
        statChanges: { knowledge: 30, reputation: 20 },
      },
      {
        id: 2,
        text: '2. Smash the reinforced tempered glass cabinet with a steel tripod',
        isCorrect: false,
        feedbackText: 'CRASH! The sound echoes across the entire building! Officer Bruce’s heavy boots can be heard sprinting up the corridor!',
        statChanges: { suspicion: 30 },
      },
      {
        id: 3,
        text: '3. Inhale deeply from the bubbling yellow beaker to test its contents',
        isCorrect: false,
        feedbackText: 'COUGH! Toxic sulfur vapor fills your lungs! Never inhale lab reagents!',
        statChanges: { hp: -25 },
      },
    ],
  },

  // STORY EVENT 2: The Great Cafeteria Food Fight Riot & Supply Liberation
  story_cafeteria_riot: {
    id: 'story_cafeteria_riot',
    speaker: 'Kenji',
    portrait: 'student_kenji',
    expression: 'DETERMINED',
    text: '🍱 [STORY EVENT: CAFETERIA FOOD FIGHT RIOT & VOUCHER LIBERATION] \nTakeshi’s syndicate hoards all the meal vouchers, extorting freshmen at lunch. Your squad gathers by the trays. Kenji cracks his knuckles: “All 26 goons are sitting at the long tables. How do we liberate the vouchers, Ren?”',
    choices: [
      {
        id: 1,
        text: '1. "Signal Maya to fake a tray stumble, Kenji unleashes a mashed potato barrage, while I slip behind the counter to unlock the voucher safe!"',
        isCorrect: true,
        feedbackText: '🥧 CHAOTIC REVOLUTION! Mashed potatoes and tomato soup fly across the dining hall! In the commotion, you crack the voucher safe and distribute lunch tickets to all the bullied freshmen! (+35 Street Rep, +25 Squad Morale)',
        nextStep: 'STORY_CAFETERIA_RIOT_COMPLETE',
        statChanges: { reputation: 35, stress: -20 },
      },
      {
        id: 2,
        text: '2. March straight up to Takeshi alone with a plastic spork',
        isCorrect: false,
        feedbackText: 'Takeshi’s 5 lieutenants surround you and douse you in cold clam chowder! You need coordinated squad tactics.',
        statChanges: { hp: -15, stress: 25 },
      },
      {
        id: 3,
        text: '3. Write a formal complaint letter to the student council suggestion box',
        isCorrect: false,
        feedbackText: 'Takeshi’s goons literally use the suggestion box as a footrest. Bureaucracy will not free the freshmen.',
      },
    ],
  },

  // STORY EVENT 3: The Forbidden Library Archive & Blueprint Cipher
  story_library_archive: {
    id: 'story_library_archive',
    speaker: 'Maya',
    portrait: 'friend_maya',
    expression: 'NERVOUS',
    text: '📚 [STORY EVENT: FORBIDDEN LIBRARY ARCHIVE & BLUEPRINT CIPHER] \nBehind restricted Bookshelf #7 lies the 1984 architectural blueprints showing the campus secret escape tunnels. Strict Head Librarian Mrs. Gable patrols in silence. How do you unlock the shelf mechanism?',
    choices: [
      {
        id: 1,
        text: '1. Decode Dewey Decimal index 404.09 ("The Phantom Tactician"), pull the antique brass bookend, and slide the heavy mahogany shelf into the secret vault!',
        isCorrect: true,
        feedbackText: '🗝️ SECRET ARCHIVE UNLOCKED! The shelf swings back noiselessly! You secure the 1984 blueprints revealing the maintenance tunnel connecting Library to the Gym! (+35 Knowledge, -20 Campus Suspicion)',
        nextStep: 'STORY_LIBRARY_ARCHIVE_COMPLETE',
        statChanges: { knowledge: 35, suspicion: -20 },
      },
      {
        id: 2,
        text: '2. Yell "FIRE!" into a cardboard megaphone to clear the room',
        isCorrect: false,
        feedbackText: 'Mrs. Gable shushes you with deafening authority and notes your name in the disciplinary logbook!',
        statChanges: { discipline: -30, suspicion: 25 },
      },
      {
        id: 3,
        text: '3. Kick the antique bookshelf with your boot',
        isCorrect: false,
        feedbackText: 'A cascade of heavy encyclopedia volumes falls right on your head! Ouch!',
        statChanges: { hp: -20 },
      },
    ],
  },

  // STORY EVENT 4: The Stormy Rooftop Summit & Broadcast Scheme Exposure
  story_rooftop_summit: {
    id: 'story_rooftop_summit',
    speaker: 'Takeshi',
    portrait: 'rival_takeshi',
    expression: 'ANGRY',
    text: '⚡ [STORY EVENT: STORMY ROOFTOP SUMMIT & BROADCAST EXPOSURE] \nOn the stormy eve before the final board exam, lightning flashes across the school roof. Takeshi and the 26-member syndicate surround your squad: "This is your last warning Ren. Drop out of the honors race or we leak forged cheat sheets with your name to the Board!" How do you end this feud?',
    choices: [
      {
        id: 1,
        text: '1. Stand tall under the storm. With Daiki shielding your flank and Leo patching the audio line, broadcast Takeshi’s blackmail confession through the entire campus PA speaker system!',
        isCorrect: true,
        feedbackText: '🎙️ THE SHADOW TACTICIAN TRIUMPH! Takeshi’s extortion confession echoes across the courtyard, faculty lounge, and dormitories! The syndicate panics and retreats as the Principal arrives! Takeshi is forced into an unconditional truce! Ren is hailed as the campus hero! (+40 Reputation, +35 Discipline)',
        nextStep: 'STORY_ROOFTOP_SUMMIT_COMPLETE',
        statChanges: { reputation: 40, discipline: 35, stress: -30 },
      },
      {
        id: 2,
        text: '2. Hand over your exam notes and promise never to challenge him again',
        isCorrect: false,
        feedbackText: 'Surrender will only guarantee your expulsion! Stand firm with the squad you assembled!',
        statChanges: { stress: 40 },
      },
      {
        id: 3,
        text: '3. Leap off the 4-story rooftop into the courtyard hedge',
        isCorrect: false,
        feedbackText: 'The fall is 40 feet onto cobblestone! Ren is a tactical scholar, not a bird!',
        statChanges: { hp: -50 },
      },
    ],
  },
};

// Default Classroom 20-student roster for authentic RPG presence
export const INITIAL_STUDENT_NPCS: NPC[] = [
  { id: 'npc_1', name: 'Maya', role: 'student', x: 4, y: 3, direction: 'up', spriteType: 'girl_braid', hairColor: '#8B4513', uniformColor: '#1E3A8A' },
  { id: 'npc_2', name: 'Kenji', role: 'student', x: 6, y: 3, direction: 'up', spriteType: 'boy_spiky', hairColor: '#1F2937', uniformColor: '#1E3A8A' },
  { id: 'npc_3', name: 'Taro', role: 'student', x: 8, y: 3, direction: 'up', spriteType: 'boy_glasses', hairColor: '#4B5563', uniformColor: '#1E3A8A' },
  { id: 'npc_4', name: 'Chloe', role: 'student', x: 10, y: 3, direction: 'up', spriteType: 'girl_ribbon', hairColor: '#D97706', uniformColor: '#1E3A8A' },
  
  { id: 'npc_5', name: 'Takeshi', role: 'rival', x: 4, y: 5, direction: 'up', spriteType: 'rival_leader', hairColor: '#B91C1C', uniformColor: '#1E3A8A' },
  { id: 'npc_6', name: 'Daiki', role: 'rival', x: 6, y: 5, direction: 'up', spriteType: 'boy_athletic', hairColor: '#111827', uniformColor: '#1E3A8A' },
  { id: 'npc_7', name: 'Ryu', role: 'rival', x: 8, y: 5, direction: 'up', spriteType: 'boy_cap', hairColor: '#059669', uniformColor: '#1E3A8A' },
  { id: 'npc_8', name: 'Shin', role: 'rival', x: 10, y: 5, direction: 'up', spriteType: 'boy_tall', hairColor: '#4338CA', uniformColor: '#1E3A8A' },

  { id: 'npc_9', name: 'Aoi', role: 'student', x: 4, y: 7, direction: 'up', spriteType: 'girl_short', hairColor: '#2563EB', uniformColor: '#1E3A8A' },
  { id: 'npc_10', name: 'Ren', role: 'student', x: 6, y: 7, direction: 'up', spriteType: 'boy_curly', hairColor: '#92400E', uniformColor: '#1E3A8A' },
  { id: 'npc_11', name: 'Yuna', role: 'student', x: 8, y: 7, direction: 'up', spriteType: 'girl_ponytail', hairColor: '#BE185D', uniformColor: '#1E3A8A' },
  { id: 'npc_12', name: 'Kaito', role: 'student', x: 10, y: 7, direction: 'up', spriteType: 'boy_quiet', hairColor: '#374151', uniformColor: '#1E3A8A' },

  { id: 'npc_13', name: 'Hana', role: 'student', x: 4, y: 9, direction: 'up', spriteType: 'girl_twintail', hairColor: '#7C3AED', uniformColor: '#1E3A8A' },
  { id: 'npc_14', name: 'Sora', role: 'student', x: 6, y: 9, direction: 'up', spriteType: 'boy_messy', hairColor: '#047857', uniformColor: '#1E3A8A' },
  { id: 'npc_15', name: 'Nico', role: 'student', x: 8, y: 9, direction: 'up', spriteType: 'girl_bob', hairColor: '#B45309', uniformColor: '#1E3A8A' },
  { id: 'npc_16', name: 'Jun', role: 'student', x: 10, y: 9, direction: 'up', spriteType: 'boy_hoodie', hairColor: '#1E293B', uniformColor: '#1E3A8A' },
  { id: 'npc_17', name: 'Leo', role: 'student', x: 8, y: 7, direction: 'up', spriteType: 'boy_cap', hairColor: '#0284C7', uniformColor: '#1E3A8A' },

  // Teacher at podium
  { id: 'teacher', name: 'Mrs. Vance', role: 'teacher', x: 7, y: 1, direction: 'down', spriteType: 'teacher_vance', hairColor: '#4A0E4E', uniformColor: '#475569' },
];

export const PATROL_GUARD: NPC = {
  id: 'guard_bruce',
  name: 'Officer Bruce',
  role: 'guard',
  x: 2,
  y: 12,
  direction: 'right',
  spriteType: 'guard_bruce',
  hairColor: '#374151',
  uniformColor: '#0F172A',
  patrolPath: [
    { x: 2, y: 12 },
    { x: 7, y: 12 },
    { x: 12, y: 12 },
    { x: 7, y: 12 },
  ],
  currentPatrolIdx: 0,
};
