export type GradeLevel = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10;

export type LocationId = 
  | 'CLASSROOM'
  | 'HALLWAY'
  | 'PLAYGROUND'
  | 'LIBRARY'
  | 'WASHROOM'
  | 'OFFICE'
  | 'GATE'
  | 'BICYCLE_STAND'
  | 'TUITION'
  | 'GYM';

export type GameMode = 
  | 'CINEMATIC_INTRO'
  | 'EXPLORATION'
  | 'DIALOGUE'
  | 'CHALK_THROW'
  | 'EXAM'
  | 'BATTLE'
  | 'CUTSCENE'
  | 'SPORTS_PERIOD'
  | 'PRANKS'
  | 'GYM'
  | 'TOURNAMENT'
  | 'DRAWING'
  | 'IMPOSTOR';

export interface SquadMember {
  id: string;
  name: string;
  nickname: string;
  role: string;
  avatar: string;
  hp: number;
  maxHp: number;
  sp: number;
  maxSp: number;
  vibeMatched: boolean;
  vibeQuestion: string;
  vibeOptions: { text: string; matches: boolean; response: string }[];
  perk: string;
  specialMove: string;
  damage: number;
}

export interface PlayerStats {
  name: string;
  grade: GradeLevel;
  hp: number;
  maxHp: number;
  sp: number;
  maxSp: number;
  knowledge: number; // 0-100
  academicScore: number; // 0-100
  reputation: number; // 0-100 (high = trusted, low = viewed as troublemaker)
  suspicion: number; // 0-100
  discipline: number; // 0-100
  stress: number; // 0-100
  attackPower?: number; // Base attack power (upgraded via Gym training)
  unlockedGymMoves?: string[]; // Martial arts moves learned at the gym
}

export type CharacterExpression =
  | 'NEUTRAL'
  | 'HAPPY'
  | 'ANGRY'
  | 'SAD'
  | 'CONFUSED'
  | 'SURPRISED'
  | 'NERVOUS'
  | 'SUSPICIOUS'
  | 'EMBARRASSED'
  | 'DETERMINED'
  | 'SCARED'
  | 'FRUSTRATED';

export interface ChoiceOption {
  id: number;
  text: string;
  isCorrect: boolean;
  feedbackText: string;
  statChanges?: Partial<PlayerStats>;
  nextStep?: string;
  reactionExpression?: CharacterExpression;
}

export interface DialogueNode {
  id: string;
  speaker: string;
  portrait: 'protagonist' | 'protagonist_bandage' | 'teacher_vance' | 'teacher_harrison' | 'rival_takeshi' | 'friend_maya' | 'student_kenji' | 'guard_bruce' | 'principal';
  expression?: CharacterExpression;
  vocalSound?: 'hey' | 'ouch' | 'gasp' | 'aww' | 'eww' | 'hah';
  text: string;
  choices?: ChoiceOption[];
  onComplete?: () => void;
  nextDialogId?: string;
}

export interface NPC {
  id: string;
  name: string;
  role: 'student' | 'teacher' | 'guard' | 'rival' | 'invigilator' | 'principal';
  x: number;
  y: number;
  direction: 'up' | 'down' | 'left' | 'right';
  spriteType: string;
  hairColor: string;
  uniformColor: string;
  dialogueId?: string;
  patrolPath?: { x: number; y: number }[];
  currentPatrolIdx?: number;
  isAlert?: boolean;
  state?: 'idle' | 'writing' | 'whispering' | 'looking' | 'nervous' | 'pointing' | 'walking';
  animationOffset?: number;
}

export interface ExamQuestion {
  id: string;
  subject: string;
  question: string;
  options: { label: string; text: string; isCorrect: boolean }[];
  explanation: string;
}

export interface BattleOpponent {
  name: string;
  hp: number;
  maxHp: number;
  attackPower?: number;
  defense?: number;
  sprite?: string;
  personality?: string;
  specialMove?: string;
}

export interface GradeChapter {
  grade: GradeLevel;
  title: string;
  subtitle: string;
  description: string;
  startingLocation: LocationId;
  initialObjective: string;
}
