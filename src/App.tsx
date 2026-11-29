import React, { useState, useEffect } from 'react';
import { GradeLevel, LocationId, GameMode, PlayerStats, DialogueNode, ChoiceOption, NPC, SquadMember } from './types/game';
import { GRADE_CHAPTERS, STORY_DIALOGUES, RIVAL_BATTLE_SQUAD } from './data/storyData';
import { INITIAL_SQUAD_MEMBERS, RIVAL_26_GANG } from './data/squadData';
import { GameCanvas } from './components/GameCanvas';
import { ChalkMinigame } from './components/ChalkMinigame';
import { BattleView } from './components/BattleView';
import { ExamView } from './components/ExamView';
import { DialogueBox } from './components/DialogueBox';
import { HospitalCutscene } from './components/HospitalCutscene';
import { HUD } from './components/HUD';
import { GameController } from './components/GameController';
import { GradeSelectModal } from './components/GradeSelectModal';
import { GraduationModal } from './components/GraduationModal';
import { ExplorationView } from './components/ExplorationView';
import { SportsPeriodView } from './components/SportsPeriodView';
import { MischiefView } from './components/MischiefView';
import { GymView } from './components/GymView';
import { CinematicIntro } from './components/CinematicIntro';
import { SquadModal } from './components/SquadModal';
import { LevelGuideModal } from './components/LevelGuideModal';
import { StudentTerminalModal } from './components/StudentTerminalModal';
import { MultiplayerHubModal } from './components/MultiplayerHubModal';
import { CharacterCreatorModal } from './components/CharacterCreatorModal';
import { sounds } from './utils/audio';

const INITIAL_STATS: PlayerStats = {
  name: 'Ren',
  grade: 1,
  hp: 100,
  maxHp: 100,
  sp: 100,
  maxSp: 100,
  knowledge: 25,
  academicScore: 80,
  reputation: 50,
  suspicion: 10,
  discipline: 85,
  stress: 20,
  attackPower: 30,
  unlockedGymMoves: ['iron_jab', 'crescent_kick'],
};

export default function App() {
  const [stats, setStats] = useState<PlayerStats>(() => {
    try {
      const saved = localStorage.getItem('school_rpg_stats');
      if (saved) return JSON.parse(saved);
    } catch {}
    return INITIAL_STATS;
  });

  const [unlockedGrade, setUnlockedGrade] = useState<GradeLevel>(() => {
    try {
      const saved = localStorage.getItem('school_rpg_unlocked_grade');
      if (saved) return Number(saved) as GradeLevel;
    } catch {}
    return 1;
  });

  const [currentLocation, setCurrentLocation] = useState<LocationId>('CLASSROOM');
  const [gameMode, setGameMode] = useState<GameMode>('EXPLORATION');
  const [currentObjective, setCurrentObjective] = useState<string>(
    GRADE_CHAPTERS[1].initialObjective
  );
  const [activeDialogue, setActiveDialogue] = useState<DialogueNode | null>(null);
  const [showGradeModal, setShowGradeModal] = useState(false);
  const [showGraduationModal, setShowGraduationModal] = useState(false);
  const [showExplorationModal, setShowExplorationModal] = useState(false);
  const [showSquadModal, setShowSquadModal] = useState(false);
  const [showGuideModal, setShowGuideModal] = useState(false);
  const [showTerminalModal, setShowTerminalModal] = useState(false);
  const [showArenaHubModal, setShowArenaHubModal] = useState(false);
  const [showAvatarModal, setShowAvatarModal] = useState(false);
  const [showIntro, setShowIntro] = useState(true);
  const [squad, setSquad] = useState<SquadMember[]>(() => {
    try {
      const saved = localStorage.getItem('school_rpg_squad');
      if (saved) return JSON.parse(saved);
    } catch {}
    return INITIAL_SQUAD_MEMBERS;
  });
  const [activeBattleOpponents, setActiveBattleOpponents] = useState(RIVAL_BATTLE_SQUAD);

  // Character 3D / 2D Animation visual switching mode (persisted)
  const [is3DCharacterMode, setIs3DCharacterMode] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('school_rpg_character_3d_mode');
      if (saved !== null) return saved === 'true';
    } catch {}
    return true; // Default to 3D mode enabled!
  });

  const [visualModeToast, setVisualModeToast] = useState<string | null>(null);

  const is3DRef = React.useRef(is3DCharacterMode);
  is3DRef.current = is3DCharacterMode;

  const handleToggle3DCharacterMode = () => {
    sounds.playSelect();
    const next = !is3DRef.current;
    setIs3DCharacterMode(next);
    try {
      localStorage.setItem('school_rpg_character_3d_mode', String(next));
    } catch {}
    setVisualModeToast(
      next
        ? '🎥 3D CHARACTER MODE ENABLED (Volumetric & Dynamic Expressions) · Press [V] to switch'
        : '🖼️ 2D CLASSIC ANIME MODE ENABLED (Sharp Manga Profiles) · Press [V] to switch'
    );
    setTimeout(() => setVisualModeToast(null), 2400);
  };

  // Global Hotkey Listener: Press [V] anytime to toggle 3D / 2D character animation
  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'v' || e.key === 'V') {
        handleToggle3DCharacterMode();
      }
    };
    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, []);

  // Trigger final 26-Rival Gang battle
  const handleTriggerFinalBattle = () => {
    setActiveBattleOpponents(RIVAL_26_GANG);
    setGameMode('BATTLE');
    setCurrentObjective('FINAL SHOWDOWN: Defeat all 26 members of the Rival Gang with your 6-member squad!');
  };

  // Sync to localStorage
  useEffect(() => {
    try {
      localStorage.setItem('school_rpg_stats', JSON.stringify(stats));
      localStorage.setItem('school_rpg_unlocked_grade', stats.grade.toString());
    } catch {}
  }, [stats]);

  // Load Grade Chapter
  const loadGrade = (targetGrade: GradeLevel) => {
    const chapter = GRADE_CHAPTERS[targetGrade];
    setStats((prev) => ({
      ...prev,
      grade: targetGrade,
      hp: prev.maxHp,
      sp: prev.maxSp,
      stress: Math.max(10, prev.stress - 20),
    }));
    setCurrentLocation(chapter.startingLocation);
    setCurrentObjective(chapter.initialObjective);
    setGameMode('EXPLORATION');
    setActiveDialogue(null);
    setShowGradeModal(false);

    // Initial Grade triggers
    if (targetGrade === 1) {
      setTimeout(() => {
        triggerDialogue(STORY_DIALOGUES.g1_teacher_desk_tapping);
      }, 500);
    } else if (targetGrade === 2) {
      setCurrentObjective('Grade 2: Investigate the hallway lockers to uncover the real beaker culprit.');
    } else if (targetGrade === 3) {
      setCurrentObjective('Grade 3: Take your desk position for the General Science examination!');
    } else if (targetGrade === 4) {
      setCurrentLocation('LIBRARY');
      setCurrentObjective('Grade 4 Task: Search Bookshelf #7 in the Library to decode the 1984 campus blueprint cipher!');
      setTimeout(() => {
        triggerDialogue(STORY_DIALOGUES.story_library_archive);
      }, 600);
    } else if (targetGrade === 5) {
      setCurrentLocation('HALLWAY');
      setCurrentObjective('Grade 5 Task: Infiltrate the Science Wing chemical cabinet in the Hallway to crack the rubric safe!');
      setTimeout(() => {
        triggerDialogue(STORY_DIALOGUES.story_chem_lab);
      }, 600);
    } else if (targetGrade === 6) {
      setCurrentObjective('Grade 6 Task: Head to the Bleachers to challenge the rival crew and recover the track spikes!');
    } else if (targetGrade === 7) {
      setCurrentLocation('PLAYGROUND');
      setCurrentObjective('Grade 7 Task: Takeshi is hoarding lunch vouchers at the cafeteria tables! Rally Kenji & Maya for the food fight riot!');
      setTimeout(() => {
        triggerDialogue(STORY_DIALOGUES.story_cafeteria_riot);
      }, 600);
    } else if (targetGrade === 8) {
      setCurrentObjective('Grade 8 Task: Dispose of the planted cheat paper before the inspection squad enters.');
    } else if (targetGrade === 9) {
      setCurrentLocation('GATE');
      setCurrentObjective('Grade 9 Task: Takeshi summoned you to the stormy rooftop! Climb the staircase to expose the syndicate on the PA!');
      setTimeout(() => {
        triggerDialogue(STORY_DIALOGUES.story_rooftop_summit);
      }, 600);
    } else if (targetGrade === 10) {
      setCurrentObjective('Grade 10 Finale: Complete your final Senior Board Exam paper and graduate with honors!');
    }
  };

  const triggerDialogue = (dialogue: DialogueNode) => {
    setActiveDialogue(dialogue);
    setGameMode('DIALOGUE');
    sounds.playSelect();
  };

  // Progression logic when choice is made
  const handleDialogueChoice = (choice: ChoiceOption) => {
    // Apply stat changes if any
    if (choice.statChanges) {
      setStats((prev) => ({
        ...prev,
        hp: Math.max(0, Math.min(prev.maxHp, prev.hp + (choice.statChanges?.hp || 0))),
        knowledge: Math.max(0, Math.min(100, prev.knowledge + (choice.statChanges?.knowledge || 0))),
        reputation: Math.max(0, Math.min(100, prev.reputation + (choice.statChanges?.reputation || 0))),
        suspicion: Math.max(0, Math.min(100, prev.suspicion + (choice.statChanges?.suspicion || 0))),
        discipline: Math.max(0, Math.min(100, prev.discipline + (choice.statChanges?.discipline || 0))),
        stress: Math.max(0, Math.min(100, prev.stress + (choice.statChanges?.stress || 0))),
      }));
    }

    if (!choice.isCorrect) {
      // User must try again with the correct option as required by fixed-progression rule
      return;
    }

    // Correct Option Selected!
    if (choice.nextStep === 'RECRUIT_MAYA_SUCCESS') {
      sounds.playSuccess();
      setSquad((prev) => {
        const next = prev.map((m) => (m.id === 'maya' ? { ...m, vibeMatched: true } : m));
        try { localStorage.setItem('school_rpg_squad', JSON.stringify(next)); } catch {}
        return next;
      });
      setCurrentObjective('🎉 VIBE MATCHED! Maya joined your squad! Talk to other classmates to build your 6-member crew!');
      setGameMode('EXPLORATION');
      setActiveDialogue(null);
    } else if (choice.nextStep === 'RECRUIT_KENJI_SUCCESS') {
      sounds.playSuccess();
      setSquad((prev) => {
        const next = prev.map((m) => (m.id === 'kenji' ? { ...m, vibeMatched: true } : m));
        try { localStorage.setItem('school_rpg_squad', JSON.stringify(next)); } catch {}
        return next;
      });
      setCurrentObjective('🎉 VIBE MATCHED! Kenji joined your squad as Frontline Tank! Talk to others to form your team!');
      setGameMode('EXPLORATION');
      setActiveDialogue(null);
    } else if (choice.nextStep === 'RECRUIT_LEO_SUCCESS') {
      sounds.playSuccess();
      setSquad((prev) => {
        const next = prev.map((m) => (m.id === 'leo' ? { ...m, vibeMatched: true } : m));
        try { localStorage.setItem('school_rpg_squad', JSON.stringify(next)); } catch {}
        return next;
      });
      setCurrentObjective('🎉 VIBE MATCHED! Leo joined your squad as Master Saboteur!');
      setGameMode('EXPLORATION');
      setActiveDialogue(null);
    } else if (choice.nextStep === 'RECRUIT_DAIKI_SUCCESS') {
      sounds.playSuccess();
      setSquad((prev) => {
        const next = prev.map((m) => (m.id === 'daiki' ? { ...m, vibeMatched: true } : m));
        try { localStorage.setItem('school_rpg_squad', JSON.stringify(next)); } catch {}
        return next;
      });
      setCurrentObjective('🎉 VIBE MATCHED! Daiki reformed and joined your squad as Titan Shield!');
      setGameMode('EXPLORATION');
      setActiveDialogue(null);
    } else if (choice.nextStep === 'RECRUIT_SORA_SUCCESS') {
      sounds.playSuccess();
      setSquad((prev) => {
        const next = prev.map((m) => (m.id === 'sora' ? { ...m, vibeMatched: true } : m));
        try { localStorage.setItem('school_rpg_squad', JSON.stringify(next)); } catch {}
        return next;
      });
      setCurrentObjective('🎉 VIBE MATCHED! Sora joined your squad as Acrobatic Striker!');
      setGameMode('EXPLORATION');
      setActiveDialogue(null);
    } else if (choice.nextStep === 'CHALK_OBJECTIVE') {
      setCurrentObjective('TASK: Aim and throw the chalk at the blackboard target!');
      setGameMode('EXPLORATION');
      setActiveDialogue(null);
    } else if (choice.nextStep === 'ESCAPE_GATE_OBJECTIVE') {
      setCurrentObjective('ESCAPE: Sneak to the School Gate and jump the low perimeter wall!');
      setCurrentLocation('GATE');
      setGameMode('EXPLORATION');
      setActiveDialogue(null);
    } else if (choice.nextStep === 'G2_CONFRONT_TEACHER') {
      triggerDialogue(STORY_DIALOGUES.g2_teacher_hearing);
    } else if (choice.nextStep === 'STORY_LIBRARY_ARCHIVE_COMPLETE') {
      sounds.playSuccess();
      setStats((prev) => ({
        ...prev,
        knowledge: Math.min(100, prev.knowledge + 35),
        suspicion: Math.max(0, prev.suspicion - 20),
        reputation: Math.min(100, prev.reputation + 25),
      }));
      setCurrentObjective('🎉 Grade 4 Triumph! Secret 1984 tunnel blueprints recovered! Advance to Grade 5!');
      const nextGrade = 5 as GradeLevel;
      setUnlockedGrade((g) => (nextGrade > g ? nextGrade : g));
      setTimeout(() => loadGrade(nextGrade), 1200);
    } else if (choice.nextStep === 'STORY_CHEM_LAB_COMPLETE') {
      sounds.playSuccess();
      setStats((prev) => ({
        ...prev,
        knowledge: Math.min(100, prev.knowledge + 30),
        reputation: Math.min(100, prev.reputation + 20),
        discipline: Math.min(100, prev.discipline + 15),
      }));
      setCurrentObjective('🎉 Grade 5 Triumph! Luminescent chemistry formula unlocked the safe! Advance to Grade 6!');
      const nextGrade = 6 as GradeLevel;
      setUnlockedGrade((g) => (nextGrade > g ? nextGrade : g));
      setTimeout(() => loadGrade(nextGrade), 1200);
    } else if (choice.nextStep === 'STORY_CAFETERIA_RIOT_COMPLETE') {
      sounds.playSuccess();
      setStats((prev) => ({
        ...prev,
        reputation: Math.min(100, prev.reputation + 35),
        stress: Math.max(0, prev.stress - 20),
        discipline: Math.min(100, prev.discipline + 20),
      }));
      setCurrentObjective('🎉 Grade 7 Triumph! Freshmen meal vouchers liberated! Advance to Grade 8!');
      const nextGrade = 8 as GradeLevel;
      setUnlockedGrade((g) => (nextGrade > g ? nextGrade : g));
      setTimeout(() => loadGrade(nextGrade), 1200);
    } else if (choice.nextStep === 'STORY_ROOFTOP_SUMMIT_COMPLETE') {
      sounds.playSuccess();
      setStats((prev) => ({
        ...prev,
        reputation: Math.min(100, prev.reputation + 40),
        discipline: Math.min(100, prev.discipline + 35),
        stress: Math.max(0, prev.stress - 30),
      }));
      setCurrentObjective('🎉 Grade 9 Triumph! Takeshi\'s extortion exposed across campus PA! Advance to Grade 10 Finale!');
      const nextGrade = 10 as GradeLevel;
      setUnlockedGrade((g) => (nextGrade > g ? nextGrade : g));
      setTimeout(() => loadGrade(nextGrade), 1200);
    } else if (choice.nextStep === 'HOSPITAL_CUTSCENE') {
      setGameMode('CUTSCENE');
      setActiveDialogue(null);
    } else if (choice.nextStep === 'ADVANCE_GRADE') {
      sounds.playSuccess();
      const nextGrade = (stats.grade + 1) as GradeLevel;
      if (nextGrade <= 10) {
        setUnlockedGrade((g) => (nextGrade > g ? nextGrade : g));
        loadGrade(nextGrade);
      }
    } else if (choice.nextStep === 'VICTORY_GRADUATION') {
      sounds.playSuccess();
      setCurrentObjective('🌟 GRADE 10 LAST LEVEL: COMPLETED! ALL TASKS ACROSS ALL 10 GRADES 100% COMPLETE!');
      setShowGraduationModal(true);
      setActiveDialogue(null);
      setGameMode('EXPLORATION');
    } else {
      setGameMode('EXPLORATION');
      setActiveDialogue(null);
    }
  };

  // Canvas NPC interaction
  const handleInteractNPC = (npc: NPC) => {
    sounds.playSelect();
    if (npc.role === 'teacher') {
      if (stats.grade === 1) {
        triggerDialogue(STORY_DIALOGUES.g1_teacher_desk_tapping);
      } else if (stats.grade === 2) {
        triggerDialogue(STORY_DIALOGUES.g2_teacher_hearing);
      } else if (stats.grade === 3) {
        setGameMode('EXAM');
      } else {
        triggerDialogue({
          id: 'teacher_chat',
          speaker: npc.name,
          portrait: 'teacher_vance',
          text: 'Focus on your studies, Ren. Your academic score reflects your true capabilities.',
        });
      }
    } else if (npc.name === 'Maya') {
      const isMayaRecruited = squad.find((m) => m.id === 'maya')?.vibeMatched;
      if (!isMayaRecruited) {
        triggerDialogue(STORY_DIALOGUES.recruit_maya);
      } else if (stats.grade === 2) {
        triggerDialogue(STORY_DIALOGUES.g2_locker_investigation);
      } else {
        triggerDialogue({
          id: 'maya_chat',
          speaker: 'Maya',
          portrait: 'friend_maya',
          text: 'Hey Ren! I’m with you 100%. Whenever you need a distraction in exams or HP in battle, call my tag assist!',
        });
      }
    } else if (npc.name === 'Kenji') {
      const isKenjiRecruited = squad.find((m) => m.id === 'kenji')?.vibeMatched;
      if (!isKenjiRecruited) {
        triggerDialogue(STORY_DIALOGUES.recruit_kenji);
      } else {
        triggerDialogue({
          id: 'kenji_chat',
          speaker: 'Kenji',
          portrait: 'student_kenji',
          text: 'Ren! My knuckles are itching for Takeshi’s crew. When are we throwing down in the yard?',
        });
      }
    } else if (npc.name === 'Leo') {
      const isLeoRecruited = squad.find((m) => m.id === 'leo')?.vibeMatched;
      if (!isLeoRecruited) {
        triggerDialogue(STORY_DIALOGUES.recruit_leo);
      } else {
        triggerDialogue({
          id: 'leo_chat',
          speaker: 'Leo',
          portrait: 'student_kenji',
          text: 'Got my prank wire and fake thermometers ready. Takeshi won’t know what hit him!',
        });
      }
    } else if (npc.name === 'Daiki') {
      const isDaikiRecruited = squad.find((m) => m.id === 'daiki')?.vibeMatched;
      if (!isDaikiRecruited) {
        triggerDialogue(STORY_DIALOGUES.recruit_daiki);
      } else {
        triggerDialogue({
          id: 'daiki_chat',
          speaker: 'Daiki',
          portrait: 'student_kenji',
          text: 'Thanks for trusting me, Ren. I’ll stand in front of any punches meant for you guys.',
        });
      }
    } else if (npc.name === 'Sora') {
      const isSoraRecruited = squad.find((m) => m.id === 'sora')?.vibeMatched;
      if (!isSoraRecruited) {
        triggerDialogue(STORY_DIALOGUES.recruit_sora);
      } else {
        triggerDialogue({
          id: 'sora_chat',
          speaker: 'Sora',
          portrait: 'friend_maya',
          text: 'Study sessions at the tuition center are our secret training ground. Let’s stay sharp!',
        });
      }
    } else if (npc.name === 'Takeshi') {
      if (stats.grade === 6) {
        setGameMode('BATTLE');
      } else if (stats.grade === 10) {
        triggerDialogue(STORY_DIALOGUES.g10_rival_finale);
      } else {
        triggerDialogue({
          id: 'takeshi_chat',
          speaker: 'Takeshi',
          portrait: 'rival_takeshi',
          text: 'Stay out of my way, nerd. School belongs to those who run the yard.',
        });
      }
    }
  };

  // Canvas Object interaction
  const handleInteractObject = (objId: string) => {
    sounds.playSelect();
    if (objId === 'locker_42') {
      triggerDialogue({
        id: 'locker_42_found',
        speaker: 'Inspection',
        portrait: 'protagonist',
        text: 'You inspect Locker #42. Inside are muddy gym cleats matching Takeshi\'s size, and hidden glass fragments from the chemistry beaker!',
        choices: [
          {
            id: 1,
            text: '1. Present this concrete evidence to Mr. Harrison',
            isCorrect: true,
            feedbackText: 'Confronting with physical proof!',
            nextStep: 'G2_CONFRONT_TEACHER',
          },
        ],
      });
    } else if (objId === 'library_shelf_7') {
      triggerDialogue(STORY_DIALOGUES.story_library_archive);
    } else if (objId === 'science_chem_cabinet') {
      triggerDialogue(STORY_DIALOGUES.story_chem_lab);
    } else if (objId === 'cafeteria_tables') {
      triggerDialogue(STORY_DIALOGUES.story_cafeteria_riot);
    } else if (objId === 'rooftop_staircase') {
      triggerDialogue(STORY_DIALOGUES.story_rooftop_summit);
    }
  };

  // Wall jump escape
  const handleEscapeWallJump = () => {
    sounds.playSuccess();
    triggerDialogue(STORY_DIALOGUES.g1_wall_jump_success);
  };

  // Chalk throw minigame success / fail
  const handleChalkSuccess = () => {
    sounds.playSuccess();
    setStats((prev) => ({ ...prev, knowledge: prev.knowledge + 5, reputation: prev.reputation + 5 }));
    triggerDialogue(STORY_DIALOGUES.g1_after_chalk_hit);
  };

  const handleChalkFailRetry = () => {
    sounds.playBuzzer();
    setCurrentObjective('Chalk missed! Step up to the blackboard to try aiming again.');
    setGameMode('EXPLORATION');
  };

  // Exam completion
  const handleExamPass = (reward: { knowledge: number; academicScore: number; reputation: number }) => {
    sounds.playSuccess();
    setStats((prev) => ({
      ...prev,
      knowledge: Math.min(100, prev.knowledge + reward.knowledge),
      academicScore: Math.min(100, prev.academicScore + reward.academicScore),
      reputation: Math.min(100, prev.reputation + reward.reputation),
      suspicion: Math.max(0, prev.suspicion - 10),
    }));

    if (stats.grade === 3) {
      triggerDialogue(STORY_DIALOGUES.g3_chit_emergency);
    } else if (stats.grade === 8) {
      triggerDialogue(STORY_DIALOGUES.g8_squad_search);
    } else if (stats.grade === 10) {
      triggerDialogue(STORY_DIALOGUES.g10_rival_finale);
    } else {
      // Advance to next grade
      const nextGrade = (stats.grade + 1) as GradeLevel;
      if (nextGrade <= 10) {
        setUnlockedGrade((g) => (nextGrade > g ? nextGrade : g));
        loadGrade(nextGrade);
      }
    }
  };

  // Battle victory
  const handleBattleVictory = (rewardStats: Partial<PlayerStats>) => {
    sounds.playSuccess();
    setStats((prev) => ({ ...prev, ...rewardStats }));
    // In Grade 6, post battle triggers bicycle accident cutscene
    triggerDialogue(STORY_DIALOGUES.g6_post_battle_accident);
  };

  const handleResetGame = () => {
    localStorage.removeItem('school_rpg_stats');
    localStorage.removeItem('school_rpg_unlocked_grade');
    setStats(INITIAL_STATS);
    setUnlockedGrade(1);
    loadGrade(1);
  };

  return (
    <div className="min-h-screen w-full bg-slate-950 text-slate-100 flex flex-col items-center justify-center p-2 md:p-4 select-none relative">
      {/* 3D / 2D Visual Mode Switching Toast Notification */}
      {visualModeToast && (
        <div className="fixed top-3 z-50 animate-bounce pointer-events-none">
          <div className="bg-gradient-to-r from-indigo-950 via-purple-900 to-indigo-950 border-2 border-indigo-400 text-white font-pixel text-xs px-4 py-2 rounded-xl shadow-[0_0_25px_rgba(99,102,241,0.7)] flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping" />
            <span>{visualModeToast}</span>
          </div>
        </div>
      )}

      {/* HUD Header */}
      <HUD
        stats={stats}
        currentObjective={currentObjective}
        currentLocation={currentLocation}
        onOpenGradeSelect={() => setShowGradeModal(true)}
        onResetGame={handleResetGame}
        onLocationSelect={(loc) => {
          sounds.playSelect();
          setCurrentLocation(loc);
        }}
        onOpenExploration={() => setShowExplorationModal(true)}
        onOpenSports={() => setGameMode('SPORTS_PERIOD')}
        onOpenPranks={() => setGameMode('PRANKS')}
        onOpenGym={() => setGameMode('GYM')}
        onOpenExam={() => setGameMode('EXAM')}
        onOpenSquad={() => setShowSquadModal(true)}
        onOpenIntro={() => setShowIntro(true)}
        onOpenGuide={() => setShowGuideModal(true)}
        onOpenTerminal={() => setShowTerminalModal(true)}
        onOpenArenaHub={() => setShowArenaHubModal(true)}
        onOpenCharacterCreator={() => setShowAvatarModal(true)}
        squadCount={squad.filter((m) => m.vibeMatched).length}
        is3DMode={is3DCharacterMode}
        onToggle3DMode={handleToggle3DCharacterMode}
      />

      {/* Main Playable Arena */}
      <main className="w-full max-w-4xl mx-auto relative flex flex-col items-center">
        {gameMode === 'EXPLORATION' && (
          <GameCanvas
            location={currentLocation}
            playerStats={stats}
            onInteractNPC={handleInteractNPC}
            onInteractObject={handleInteractObject}
            onTriggerChalkTask={() => setGameMode('CHALK_THROW')}
            onTriggerExam={() => setGameMode('EXAM')}
            onTriggerBattle={() => setGameMode('BATTLE')}
            onEscapeWallJump={handleEscapeWallJump}
            onLocationChange={(newLoc) => setCurrentLocation(newLoc)}
          />
        )}

        {gameMode === 'SPORTS_PERIOD' && (
          <SportsPeriodView
            playerStats={stats}
            onUpdateStats={(updates) => setStats((prev) => ({ ...prev, ...updates }))}
            onClose={() => setGameMode('EXPLORATION')}
          />
        )}

        {gameMode === 'PRANKS' && (
          <MischiefView
            playerStats={stats}
            onUpdateStats={(updates) => setStats((prev) => ({ ...prev, ...updates }))}
            onClose={() => setGameMode('EXPLORATION')}
          />
        )}

        {gameMode === 'GYM' && (
          <GymView
            playerStats={stats}
            playerSquad={squad}
            onUpdateStats={(updates) => setStats((prev) => ({ ...prev, ...updates }))}
            onClose={() => setGameMode('EXPLORATION')}
            is3DMode={is3DCharacterMode}
            onToggle3DMode={handleToggle3DCharacterMode}
          />
        )}

        {gameMode === 'CHALK_THROW' && (
          <ChalkMinigame
            onSuccess={handleChalkSuccess}
            onFailRetry={handleChalkFailRetry}
          />
        )}

        {gameMode === 'BATTLE' && (
          <BattleView
            playerStats={stats}
            opponents={activeBattleOpponents}
            playerSquad={squad}
            onVictory={handleBattleVictory}
            onDefeat={() => {
              sounds.playBuzzer();
              setGameMode('EXPLORATION');
              setCurrentObjective('Defeated by rivals! Rest and challenge them again behind bleachers.');
            }}
            is3DMode={is3DCharacterMode}
            onToggle3DMode={handleToggle3DCharacterMode}
          />
        )}

        {gameMode === 'EXAM' && (
          <ExamView
            grade={stats.grade}
            playerStats={stats}
            onExamPass={handleExamPass}
            onCaughtCheating={() => {
              sounds.playBuzzer();
              triggerDialogue({
                id: 'exam_caught',
                speaker: 'Invigilator',
                portrait: 'teacher_harrison',
                text: 'Step away from your desk! Your suspicion level reached 100%! You have been issued a formal disciplinary warning.',
                choices: [
                  {
                    id: 1,
                    text: '1. Apologize sincerely and retake the paper under strict observation',
                    isCorrect: true,
                    feedbackText: 'Suspicion reset. Retaking exam paper.',
                    statChanges: { suspicion: -50, stress: 20 },
                  },
                ],
              });
            }}
          />
        )}

        {gameMode === 'CUTSCENE' && (
          <HospitalCutscene
            onComplete={() => {
              sounds.playSelect();
              setCurrentLocation('CLASSROOM');
              triggerDialogue(STORY_DIALOGUES.g6_hospital_teacher);
            }}
          />
        )}

        {/* Dialogue Box Overlay */}
        {gameMode === 'DIALOGUE' && activeDialogue && (
          <div className="absolute inset-0 flex items-center justify-center p-4 bg-black/60 z-30">
            <DialogueBox
              dialogue={activeDialogue}
              onChoiceSelected={handleDialogueChoice}
              onContinue={() => {
                setGameMode('EXPLORATION');
                setActiveDialogue(null);
              }}
              is3DMode={is3DCharacterMode}
              onToggle3DMode={handleToggle3DCharacterMode}
            />
          </div>
        )}
      </main>

      {/* Onscreen Controller with Combat Command Deck */}
      <GameController
        isBattleMode={gameMode === 'BATTLE'}
        onActionPress={(action) => {
          if (action === 'menu') {
            setShowGradeModal(true);
          }
        }}
      />

      {/* Grade Selector Modal */}
      {showGradeModal && (
        <GradeSelectModal
          currentGrade={stats.grade}
          unlockedGrade={unlockedGrade}
          onSelectGrade={(g) => loadGrade(g)}
          onClose={() => setShowGradeModal(false)}
        />
      )}

      {/* Graduation Victory Modal */}
      {showGraduationModal && (
        <GraduationModal
          stats={stats}
          onRestart={handleResetGame}
        />
      )}

      {/* Campus Exploration 5-Zone Map Modal */}
      {showExplorationModal && (
        <ExplorationView
          currentLocation={currentLocation}
          onSelectLocation={(loc) => {
            setCurrentLocation(loc);
            setGameMode('EXPLORATION');
          }}
          onClose={() => setShowExplorationModal(false)}
        />
      )}

      {/* 6-Member Squad & Vibe Match Modal */}
      {showSquadModal && (
        <SquadModal
          squad={squad}
          onUpdateSquad={(updated) => {
            setSquad(updated);
            try {
              localStorage.setItem('school_rpg_squad', JSON.stringify(updated));
            } catch {}
          }}
          onTriggerFinalBattle={handleTriggerFinalBattle}
          onClose={() => setShowSquadModal(false)}
          is3DMode={is3DCharacterMode}
          onToggle3DMode={handleToggle3DCharacterMode}
        />
      )}

      {/* 3D / Shadow Fight Style Cinematic Backstory Intro */}
      {showIntro && (
        <CinematicIntro
          onComplete={() => {
            setShowIntro(false);
            try {
              localStorage.setItem('school_rpg_intro_seen', 'true');
            } catch {}
          }}
          onOpenGuide={() => setShowGuideModal(true)}
        />
      )}

      {/* Student Survival & Level Guide Modal */}
      {showGuideModal && (
        <LevelGuideModal
          onClose={() => setShowGuideModal(false)}
          onOpenGradeSelect={() => setShowGradeModal(true)}
          onOpenSquad={() => setShowSquadModal(true)}
        />
      )}

      {/* Campus Terminal Console Modal (bun.lock technical inspector) */}
      {showTerminalModal && (
        <StudentTerminalModal
          stats={stats}
          squad={squad}
          onClose={() => setShowTerminalModal(false)}
          onOpenGym={() => setGameMode('GYM')}
          onOpenSports={() => setGameMode('SPORTS_PERIOD')}
        />
      )}

      {/* Online/Offline Multiplayer, Tournament, Art Studio & Impostor Hub */}
      {showArenaHubModal && (
        <MultiplayerHubModal
          playerStats={stats}
          playerSquad={squad}
          is3DMode={is3DCharacterMode}
          onToggle3DMode={handleToggle3DCharacterMode}
          onUpdateStats={(updates) => setStats((prev) => ({ ...prev, ...updates }))}
          onClose={() => setShowArenaHubModal(false)}
        />
      )}

      {/* Pokemon-Style Boy/Girl Starter Picker & Character Styling Studio */}
      {showAvatarModal && (
        <CharacterCreatorModal
          is3DMode={is3DCharacterMode}
          onSave={(style) => {
            setStats((prev) => ({
              ...prev,
              name: style.displayName || prev.name,
            }));
          }}
          onClose={() => setShowAvatarModal(false)}
        />
      )}
    </div>
  );
}
