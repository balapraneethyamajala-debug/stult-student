import React, { useState, useEffect } from 'react';
import { ExamQuestion, GradeLevel, PlayerStats } from '../types/game';
import { EXAM_QUESTIONS } from '../data/storyData';
import { sounds } from '../utils/audio';
import { GAME_ASSETS } from '../assets/gameAssets';

interface ExamViewProps {
  grade: GradeLevel;
  playerStats: PlayerStats;
  onExamPass: (reward: { knowledge: number; academicScore: number; reputation: number }) => void;
  onCaughtCheating: () => void;
}

export const ExamView: React.FC<ExamViewProps> = ({
  grade,
  playerStats,
  onExamPass,
  onCaughtCheating,
}) => {
  // Generate randomized questions with shuffled options for this exam session
  const [questions, setQuestions] = useState<ExamQuestion[]>(() => {
    const rawList = EXAM_QUESTIONS[grade] || EXAM_QUESTIONS[3];
    // Shuffle question order and shuffle options for every question
    const shuffled = [...rawList].sort(() => Math.random() - 0.5);
    return shuffled.map((q) => {
      const shuffledOptions = [...q.options].sort(() => Math.random() - 0.5);
      const labels = ['A', 'B', 'C', 'D'];
      return {
        ...q,
        options: shuffledOptions.map((opt, i) => ({
          ...opt,
          label: labels[i] || opt.label,
        })),
      };
    });
  });

  const [currentQIdx, setCurrentQIdx] = useState(0);
  const [suspicion, setSuspicion] = useState(playerStats.suspicion);
  const [timeLeft, setTimeLeft] = useState(120); // 2 minutes
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [isSneaking, setIsSneaking] = useState(false);
  const [isHiding, setIsHiding] = useState(false);
  const [flyingChit, setFlyingChit] = useState<{ target: 'friend' | 'invigilator'; active: boolean } | null>(null);
  const [chitMenuOpen, setChitMenuOpen] = useState(false);
  const [chitOnInvigilator, setChitOnInvigilator] = useState(false);
  const [cheatUsedCount, setCheatUsedCount] = useState(0);
  const [showCheatHelp, setShowCheatHelp] = useState(false);
  const [examOutcome, setExamOutcome] = useState<'SUCCESS_HONORS' | 'SUCCESS_SNEAKY' | 'SUCCESS_CLOSE' | 'CAUGHT' | null>(null);

  // Whispering & Confrontation Excuse State
  const [isWhispering, setIsWhispering] = useState(false);
  const [confrontationOpen, setConfrontationOpen] = useState(false);
  const [confrontationMessage, setConfrontationMessage] = useState<string | null>(null);

  // Animated moving invigilator positions (pacing up and down aisles)
  const [invig1X, setInvig1X] = useState(25); // percentage
  const [invig1Dir, setInvig1Dir] = useState<1 | -1>(1);
  const [invig2X, setInvig2X] = useState(72);
  const [invig2Dir, setInvig2Dir] = useState<1 | -1>(-1);
  const [walkTick, setWalkTick] = useState(0);

  // Sweeping CCTV camera state
  const [cameraAngle, setCameraAngle] = useState(15); // 0 to 100% sweep
  const [cameraSweepDir, setCameraSweepDir] = useState<1 | -1>(1);
  const [cameraAlertActive, setCameraAlertActive] = useState(false);

  // Invigilator pacing state (more invigilators in higher grades)
  const invigilatorCount = grade <= 5 ? 1 : grade <= 7 ? 2 : 3;
  const [invigilatorFacing, setInvigilatorFacing] = useState<'away' | 'towards'>('away');

  // Move invigilators continuously across the aisle
  useEffect(() => {
    const paceInterval = setInterval(() => {
      setWalkTick((t) => t + 1);
      setInvig1X((prev) => {
        let next = prev + invig1Dir * 0.8;
        if (next > 46) {
          setInvig1Dir(-1);
          return 46;
        }
        if (next < 16) {
          setInvig1Dir(1);
          return 16;
        }
        return next;
      });

      setInvig2X((prev) => {
        let next = prev + invig2Dir * 0.7;
        if (next > 85) {
          setInvig2Dir(-1);
          return 85;
        }
        if (next < 54) {
          setInvig2Dir(1);
          return 54;
        }
        return next;
      });
    }, 100);

    return () => clearInterval(paceInterval);
  }, [invig1Dir, invig2Dir]);

  const currQ = questions[currentQIdx] || questions[0];

  // Camera sweep animation loop
  useEffect(() => {
    const sweepInterval = setInterval(() => {
      setCameraAngle((prev) => {
        let next = prev + cameraSweepDir * 1.8;
        if (next >= 85) {
          setCameraSweepDir(-1);
          next = 85;
        } else if (next <= 15) {
          setCameraSweepDir(1);
          next = 15;
        }
        return next;
      });
    }, 50);

    return () => clearInterval(sweepInterval);
  }, [cameraSweepDir]);

  // Check if camera beam is directly scanning player desk (center zone 40% - 62%)
  const isBeamOverPlayer = cameraAngle >= 38 && cameraAngle <= 64;

  useEffect(() => {
    if (isBeamOverPlayer) {
      if (!isHiding) {
        setCameraAlertActive(true);
        sounds.playAlert();
        setSuspicion((prev) => Math.min(100, prev + 12));
        setFeedback('⚠️ CCTV CAMERA SCANNED YOUR DESK! Duck and hide to avoid suspicion penalties!');
      } else {
        setCameraAlertActive(false);
      }
    } else {
      setCameraAlertActive(false);
    }
  }, [isBeamOverPlayer, isHiding]);

  useEffect(() => {
    if (suspicion >= 100) {
      onCaughtCheating();
    }
  }, [suspicion, onCaughtCheating]);

  // Keyboard shortcuts for all Cheat Tactics and Options
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      // If confrontation modal is open, 1-4 triggers excuses
      if (confrontationOpen) {
        if (k === '1') handleExcusePenPencil();
        else if (k === '2') handleExcusePushBlame();
        else if (k === '3') handleExcuseDropStepChit();
        else if (k === '4') handleExcuseCoughSneeze();
        return;
      }

      if (k === 'h') {
        setIsHiding((prev) => !prev);
        sounds.playSelect();
      } else if (k === 'w') {
        e.preventDefault();
        handleWhisperAnswer();
      } else if (k === 'p') {
        e.preventDefault();
        handleSneakPeek();
      } else if (k === 't') {
        e.preventDefault();
        handleThrowChitToFriend();
      } else if (k === 's') {
        e.preventDefault();
        handleStickChitOnInvigilator();
      } else if (k === 'd') {
        e.preventDefault();
        handleSwallowChit();
      } else if (k === '1' || k === 'a') {
        if (currQ.options[0]) handleSelectAnswer(currQ.options[0].label);
      } else if (k === '2' || k === 'b') {
        if (currQ.options[1]) handleSelectAnswer(currQ.options[1].label);
      } else if (k === '3' || k === 'c') {
        if (currQ.options[2]) handleSelectAnswer(currQ.options[2].label);
      } else if (k === '4') {
        if (currQ.options[3]) handleSelectAnswer(currQ.options[3].label);
      } else if (k === 'enter') {
        e.preventDefault();
        handleSubmitAnswer();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [confrontationOpen, selectedOption, currQ, isHiding, isSneaking, invigilatorFacing]);

  // Invigilator gaze oscillation
  useEffect(() => {
    const gazeTimer = setInterval(() => {
      setInvigilatorFacing((prev) => (prev === 'away' ? 'towards' : 'away'));
    }, 3800 + Math.random() * 2000);
    return () => clearInterval(gazeTimer);
  }, []);

  // Countdown timer
  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft((t) => (t > 0 ? t - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // 1. Whispering Answer to Classmate (Tense gamble)
  const handleWhisperAnswer = () => {
    if (isWhispering || isHiding) return;
    setIsWhispering(true);
    setCheatUsedCount((c) => c + 1);
    sounds.playWhoosh();
    setFeedback('🤫 *pssst!* Whispering answer to classmate in desk 2...');

    setTimeout(() => {
      setIsWhispering(false);
      // If invigilator was facing towards or high suspicion, confrontation triggers!
      const caughtRisk = invigilatorFacing === 'towards' ? 0.75 : 0.25;
      if (Math.random() < caughtRisk || suspicion > 55) {
        sounds.playAlert();
        sounds.playBuzzer();
        setConfrontationOpen(true);
        setConfrontationMessage('The Invigilator heard whispering in your row and stomped right to your desk with a scowl!');
      } else {
        sounds.playSuccess();
        setFeedback('🤝 CLEAN WHISPER! Jun whispered back: "Thanks Ren! Formula for Question ' + (currentQIdx + 1) + ' is option ' + (currQ.options.find(o => o.isCorrect)?.label || 'B') + '!"');
        const correct = currQ.options.find((o) => o.isCorrect);
        if (correct) setSelectedOption(correct.label);
      }
    }, 900);
  };

  // 2. Excuse Option 1: "I was asking for an extra pen/pencil!"
  const handleExcusePenPencil = () => {
    sounds.playSelect();
    setConfrontationOpen(false);
    setSuspicion((s) => Math.min(100, s + 6)); // tiny suspicion increase instead of getting kicked out
    setFeedback('✏️ QUICK EXCUSE: Ren held up a clicked-out ballpoint pen: "Sir, my ink ran dry! I was just borrowing an HB pencil from Jun!" The Invigilator grunted: "Next time bring spares!"');
  };

  // 3. Excuse Option 2: "Push blame on others!"
  const handleExcusePushBlame = () => {
    sounds.playSuccess();
    setConfrontationOpen(false);
    setSuspicion((s) => Math.max(0, s - 25)); // teacher focuses on Takeshi!
    setFeedback('👉 PUSHED BLAME! Ren pointed behind: "Takeshi dropped his ruler and was trying to peek at my answer sheet!" The Invigilator turned around and interrogated Takeshi!');
  };

  // 4. Excuse Option 3: "Drop slip on floor and step on it"
  const handleExcuseDropStepChit = () => {
    sounds.playHit();
    setConfrontationOpen(false);
    setSuspicion((s) => Math.max(0, s - 15));
    setFeedback('👟 SLIP CONCEALED: Ren slipped the formula paper under his shoe heel before the teacher arrived. Desk was completely clean!');
  };

  // 5. Excuse Option 4: "Pretend you were coughing / sneezing"
  const handleExcuseCoughSneeze = () => {
    sounds.playAlert();
    setConfrontationOpen(false);
    setSuspicion((s) => Math.min(100, s + 10));
    setFeedback('🤧 DRAMATIC COUGH: "COUGH! ACHOO! My throat has been terribly ticklish all morning!" Invigilator handed you a paper napkin: "Cover your mouth!"');
  };

  // When sneaking a peek at chit
  const handleSneakPeek = () => {
    if (isSneaking) return;
    setIsSneaking(true);
    setCheatUsedCount((c) => c + 1);
    sounds.playWhoosh();

    if (invigilatorFacing === 'towards') {
      sounds.playAlert();
      sounds.playBuzzer();
      setSuspicion((s) => {
        const next = s + 35;
        if (next >= 100) {
          setExamOutcome('CAUGHT');
          onCaughtCheating();
        }
        return next;
      });
      setFeedback('CAUTION! The Invigilator looked right at your desk while you reached into your sleeve!');
    } else {
      sounds.playSuccess();
      setFeedback('You discreetly peeked at the study formula! The correct option has been illuminated.');
      const correct = currQ.options.find((o) => o.isCorrect);
      if (correct) {
        setSelectedOption(correct.label);
      }
    }

    setTimeout(() => {
      setIsSneaking(false);
    }, 1200);
  };

  // Naughty Student Chit Throwing & Disposal Actions
  const handleThrowChitToFriend = () => {
    sounds.playWhoosh();
    setFlyingChit({ target: 'friend', active: true });
    setChitMenuOpen(false);
    setCheatUsedCount((c) => c + 1);

    setTimeout(() => {
      setFlyingChit(null);
      if (invigilatorFacing === 'towards') {
        sounds.playAlert();
        setSuspicion((s) => {
          const next = Math.min(100, s + 30);
          if (next >= 100) {
            setExamOutcome('CAUGHT');
            onCaughtCheating();
          }
          return next;
        });
        setFeedback('⚠️ The invigilator saw a white projectile fly across aisles! Suspicion spiked!');
      } else {
        sounds.playSuccess();
        setFeedback('🎯 Direct throw! Friend at desk 4 caught the chit and passed back the formula!');
        const correct = currQ.options.find((o) => o.isCorrect);
        if (correct) setSelectedOption(correct.label);
      }
    }, 600);
  };

  const handleStickChitOnInvigilator = () => {
    sounds.playWhoosh();
    setFlyingChit({ target: 'invigilator', active: true });
    setChitMenuOpen(false);
    setCheatUsedCount((c) => c + 1);

    setTimeout(() => {
      setFlyingChit(null);
      sounds.playSuccess();
      setChitOnInvigilator(true);
      setSuspicion((s) => Math.max(0, s - 25));
      setFeedback('📌 MASTERMIND! You stuck the cheat sheet right on the invigilator’s back! Every student in the room can now read the answers as they patrol!');
      const correct = currQ.options.find((o) => o.isCorrect);
      if (correct) setSelectedOption(correct.label);
    }, 600);
  };

  const handleSwallowChit = () => {
    sounds.playHit();
    setChitMenuOpen(false);
    setCheatUsedCount((c) => c + 1);
    setSuspicion((s) => Math.max(0, s - 40));
    setFeedback('🤤 EMERGENCY DISPOSAL! You chewed and swallowed the paper chit whole! All evidence eradicated. Suspicion reduced by 40%!');
  };

  const handleHideUnderEraser = () => {
    sounds.playSelect();
    setChitMenuOpen(false);
    setCheatUsedCount((c) => c + 1);
    setSuspicion((s) => Math.max(0, s - 20));
    setFeedback('🧼 HIDDEN: You carved a slot under your rubber eraser and concealed the formula safely!');
  };

  const handleSelectAnswer = (optionLabel: string) => {
    sounds.playSelect();
    setSelectedOption(optionLabel);
  };

  const handleSubmitAnswer = () => {
    if (!selectedOption) return;
    const selected = currQ.options.find((o) => o.label === selectedOption);
    if (selected?.isCorrect) {
      sounds.playSuccess();
      setFeedback(`Correct! ${currQ.explanation}`);
      setTimeout(() => {
        setFeedback(null);
        setSelectedOption(null);
        if (currentQIdx + 1 < questions.length) {
          setCurrentQIdx((idx) => idx + 1);
        } else {
          // Determine multi-outcome result
          if (cheatUsedCount === 0 && suspicion < 35) {
            setExamOutcome('SUCCESS_HONORS');
          } else if (cheatUsedCount > 0 && suspicion < 70) {
            setExamOutcome('SUCCESS_SNEAKY');
          } else {
            setExamOutcome('SUCCESS_CLOSE');
          }
        }
      }, 1500);
    } else {
      sounds.playBuzzer();
      setFeedback('Incorrect answer. The strict marking deduction raises academic stress. Try again!');
    }
  };

  const formatTimer = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `00:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="relative w-full max-w-4xl mx-auto bg-slate-950 border-4 border-blue-700 rounded-lg shadow-2xl overflow-hidden font-sans select-none">
      {/* Top Banner */}
      <div className="bg-slate-900 px-4 py-2 border-b-2 border-blue-600 flex items-center justify-between flex-wrap gap-2">
        <div className="flex items-center gap-2">
          <span className="bg-blue-600 text-white text-xs px-2 py-0.5 rounded font-pixel">EXAM</span>
          <span className="text-amber-300 font-pixel text-xs">
            ! Grade {grade} Formal Exam
          </span>
          <span className="hidden sm:inline-flex items-center gap-1 bg-red-950/80 border border-red-500/60 px-2 py-0.5 rounded text-[9px] font-pixel text-red-400">
            <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-ping"></span>
            CCTV ACTIVE
          </span>
          <button
            onClick={() => {
              sounds.playSelect();
              setShowCheatHelp(true);
            }}
            className="px-2 py-0.5 bg-purple-900 hover:bg-purple-800 text-purple-200 border border-purple-400 rounded text-[9px] font-pixel cursor-pointer flex items-center gap-1"
          >
            <span>📜</span>
            <span>HOW CHEATING WORKS [?]</span>
          </button>
        </div>
        <div className="flex items-center gap-4 text-xs font-mono">
          <span className="text-amber-400 font-bold">Time: {formatTimer(timeLeft)}</span>
          <div className="flex items-center gap-1">
            <span className="text-slate-400">Suspicion:</span>
            <div className="w-24 h-2.5 bg-slate-800 border border-slate-700 rounded-sm overflow-hidden">
              <div
                className={`h-full transition-all duration-300 ${
                  suspicion > 60 ? 'bg-red-500 animate-pulse' : suspicion > 30 ? 'bg-amber-400' : 'bg-emerald-400'
                }`}
                style={{ width: `${Math.min(100, suspicion)}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Exam Hall Overhead Scene (With High-Res Anime Exam Hall Backdrop & Sweeping Red Camera) */}
      <div className="relative w-full h-64 bg-slate-950 border-b-4 border-slate-800 p-4 overflow-hidden">
        {/* Anime Exam Hall Background */}
        <img
          src={GAME_ASSETS.examHall}
          alt="Exam Hall Scene"
          className="absolute inset-0 w-full h-full object-cover opacity-50 pointer-events-none"
        />
        <div className="absolute inset-0 bg-slate-950/50 backdrop-blur-[1px]"></div>

        {/* Floor grid */}
        <div className="absolute inset-0 opacity-15 bg-[linear-gradient(to_right,#808080_1px,transparent_1px),linear-gradient(to_bottom,#808080_1px,transparent_1px)] bg-[size:32px_32px]"></div>

        {/* Ceiling Mounted CCTV Camera (Top Right) */}
        <div className="absolute top-2 right-4 z-20 flex items-center gap-2 bg-slate-950/90 border border-red-500/80 rounded px-2.5 py-1 shadow-lg">
          <div className="flex items-center gap-1.5">
            <div className="w-2 h-2 rounded-full bg-red-500 animate-ping"></div>
            <span className="text-[9px] font-pixel text-red-400">REC ● CAM-01</span>
          </div>
          {/* Swiveling Camera Lens */}
          <div
            className="w-4 h-3 bg-slate-700 border border-slate-500 rounded-sm transition-transform duration-75"
            style={{ transform: `rotate(${(cameraAngle - 50) * 0.8}deg)` }}
          >
            <div className="w-1.5 h-1.5 bg-red-500 rounded-full mx-auto mt-0.5"></div>
          </div>
        </div>

        {/* Sweeping Red Camera Laser Overlay */}
        <div
          className="absolute inset-y-0 pointer-events-none transition-all duration-75 z-10 flex flex-col items-center"
          style={{
            left: `${cameraAngle - 14}%`,
            width: '28%',
          }}
        >
          {/* Conical Light Beam */}
          <div className="w-full h-full bg-gradient-to-b from-red-600/40 via-red-600/25 to-red-500/15 border-x-2 border-red-500/60 shadow-[0_0_25px_rgba(239,68,68,0.4)] flex flex-col justify-between p-2">
            <div className="text-[8px] font-pixel text-red-300 text-center uppercase tracking-widest bg-red-950/80 border border-red-500/50 rounded py-0.5">
              🔴 SWEEP BEAM
            </div>
            {/* Scanlines inside beam */}
            <div className="w-full h-24 bg-[linear-gradient(rgba(239,68,68,0.15)_50%,transparent_50%)] bg-[size:100%_4px] opacity-70"></div>
            <div className="text-center text-[7px] font-mono text-red-200">
              {isBeamOverPlayer ? (isHiding ? 'TARGET OBSCURED' : '⚠️ MOTION DETECTED!') : 'SCANNING AISLE'}
            </div>
          </div>
        </div>

        {/* Moving Invigilators pacing across the aisle */}
        <div className="absolute inset-0 pointer-events-none z-10 overflow-hidden">
          {/* Invigilator 1 */}
          <div
            className="absolute top-12 transition-all duration-100 flex flex-col items-center"
            style={{ left: `${invig1X}%` }}
          >
            {/* Vision Cone Indicator */}
            <div
              className={`w-20 h-9 border-b-2 transition-all duration-300 rounded-t-full flex items-center justify-center ${
                invigilatorFacing === 'towards'
                  ? 'border-red-500 bg-red-500/25 text-red-300 shadow-[0_0_15px_rgba(239,68,68,0.5)]'
                  : 'border-emerald-500 bg-emerald-500/10 text-emerald-300'
              }`}
            >
              <span className="text-[7px] font-pixel">
                {invigilatorFacing === 'towards' ? '👀 WATCHING' : 'TURNING'}
              </span>
            </div>

            {/* Invigilator Character Sprite with animated walking feet */}
            <div className="w-11 h-18 bg-slate-900 border-2 border-slate-600 rounded flex flex-col items-center p-1 shadow-2xl relative">
              <div className="w-6 h-6 rounded-full bg-slate-700 border border-slate-500 flex items-center justify-center text-[10px]">
                👨‍🏫
              </div>
              <div className="w-8 h-8 bg-slate-950 mt-1 rounded-sm flex items-center justify-center">
                <span className="text-[7px] font-pixel text-amber-300">#INV-1</span>
              </div>
              {/* Walking feet */}
              <div className="flex gap-2 -mb-2 mt-1">
                <div
                  className="w-2.5 h-3 bg-slate-700 rounded-b transition-transform"
                  style={{
                    transform: `translateY(${Math.sin(walkTick * 0.8) * 3}px)`,
                  }}
                ></div>
                <div
                  className="w-2.5 h-3 bg-slate-700 rounded-b transition-transform"
                  style={{
                    transform: `translateY(${-Math.sin(walkTick * 0.8) * 3}px)`,
                  }}
                ></div>
              </div>

              {/* Cheat sheet stuck on invigilator back! */}
              {chitOnInvigilator && (
                <div className="absolute -top-1 -right-3 bg-yellow-200 border border-slate-800 text-slate-950 font-pixel text-[6px] px-1 py-0.5 rounded shadow rotate-12 animate-pulse">
                  📌 CHIT
                </div>
              )}
            </div>
          </div>

          {/* Invigilator 2 (In Grade 6+) */}
          {invigilatorCount > 1 && (
            <div
              className="absolute top-12 transition-all duration-100 flex flex-col items-center"
              style={{ left: `${invig2X}%` }}
            >
              <div
                className={`w-20 h-9 border-b-2 transition-all duration-300 rounded-t-full flex items-center justify-center ${
                  invigilatorFacing === 'towards'
                    ? 'border-red-500 bg-red-500/25 text-red-300 shadow-[0_0_15px_rgba(239,68,68,0.5)]'
                    : 'border-emerald-500 bg-emerald-500/10 text-emerald-300'
                }`}
              >
                <span className="text-[7px] font-pixel">
                  {invigilatorFacing === 'towards' ? '👀 SCANNING' : 'TURNING'}
                </span>
              </div>

              <div className="w-11 h-18 bg-slate-900 border-2 border-slate-600 rounded flex flex-col items-center p-1 shadow-2xl relative">
                <div className="w-6 h-6 rounded-full bg-slate-700 border border-slate-500 flex items-center justify-center text-[10px]">
                  👮
                </div>
                <div className="w-8 h-8 bg-slate-950 mt-1 rounded-sm flex items-center justify-center">
                  <span className="text-[7px] font-pixel text-sky-300">#INV-2</span>
                </div>
                <div className="flex gap-2 -mb-2 mt-1">
                  <div
                    className="w-2.5 h-3 bg-slate-700 rounded-b transition-transform"
                    style={{
                      transform: `translateY(${Math.cos(walkTick * 0.8) * 3}px)`,
                    }}
                  ></div>
                  <div
                    className="w-2.5 h-3 bg-slate-700 rounded-b transition-transform"
                    style={{
                      transform: `translateY(${-Math.cos(walkTick * 0.8) * 3}px)`,
                    }}
                  ></div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Animated Flying Paper Chit Projectile */}
        {flyingChit && (
          <div
            className={`absolute z-30 pointer-events-none transition-all duration-500 transform ${
              flyingChit.target === 'friend'
                ? 'top-48 left-1/2 translate-x-28 -translate-y-8 animate-spin'
                : 'top-48 left-1/2 -translate-x-12 -translate-y-24 animate-bounce'
            }`}
          >
            <div className="bg-white border-2 border-slate-900 text-slate-950 text-[10px] font-pixel px-2 py-1 rounded shadow-2xl rotate-45 flex items-center gap-1 font-bold">
              <span>📜</span>
              <span>CHIT!</span>
            </div>
          </div>
        )}

        {/* Student Desk Row (Center Desk is Player) */}
        <div className="absolute bottom-2 inset-x-6 flex justify-between items-end z-0">
          {/* Classmate Desk 1 */}
          <div className="w-14 h-12 bg-amber-800/90 border-2 border-amber-950 rounded flex flex-col items-center justify-center shadow">
            <div className="w-5 h-5 rounded-full bg-slate-800 -mt-6 border border-slate-600"></div>
            <div className="w-7 h-4 bg-white/70 rounded-sm text-[6px] font-mono text-slate-800 text-center">EXAM</div>
          </div>

          {/* Classmate Desk 2 */}
          <div className="w-14 h-12 bg-amber-800/90 border-2 border-amber-950 rounded flex flex-col items-center justify-center shadow">
            <div className="w-5 h-5 rounded-full bg-amber-700 -mt-6 border border-amber-900"></div>
            <div className="w-7 h-4 bg-white/70 rounded-sm text-[6px] font-mono text-slate-800 text-center">EXAM</div>
          </div>

          {/* PLAYER DESK (Center) */}
          <div
            className={`w-24 h-16 rounded border-2 transition-all flex flex-col items-center justify-between p-1.5 shadow-xl relative ${
              isBeamOverPlayer
                ? isHiding
                  ? 'bg-emerald-950/80 border-emerald-400'
                  : 'bg-red-950/90 border-red-500 animate-pulse'
                : 'bg-amber-900 border-amber-500'
            }`}
          >
            {/* Player Character Sprite */}
            <div className="absolute -top-7 flex flex-col items-center">
              {isHiding ? (
                /* Hunched Ducking Pose */
                <div className="flex flex-col items-center animate-bounce">
                  <div className="w-8 h-4 rounded-full bg-blue-900 border border-sky-400"></div>
                  <span className="text-[7px] font-pixel bg-emerald-600 text-white px-1 rounded -mt-1">
                    DUCKED
                  </span>
                </div>
              ) : (
                /* Sitting Upright Pose */
                <div className="flex flex-col items-center">
                  <div className="w-7 h-7 rounded-full bg-blue-900 border-2 border-sky-400 flex items-center justify-center text-xs">
                    🧑
                  </div>
                </div>
              )}
            </div>

            {/* Exam Paper on desk */}
            <div className="w-12 h-6 bg-white rounded border border-slate-300 text-[6px] font-mono text-slate-800 text-center flex items-center justify-center mt-2">
              REN\'S PAPER
            </div>

            <div className="text-[7px] font-pixel text-amber-200">
              {isHiding ? '🛡️ HIDDEN' : 'YOUR DESK'}
            </div>
          </div>

          {/* Classmate Desk 4 */}
          <div className="w-14 h-12 bg-amber-800/90 border-2 border-amber-950 rounded flex flex-col items-center justify-center shadow">
            <div className="w-5 h-5 rounded-full bg-purple-900 -mt-6 border border-purple-700"></div>
            <div className="w-7 h-4 bg-white/70 rounded-sm text-[6px] font-mono text-slate-800 text-center">EXAM</div>
          </div>

          {/* Classmate Desk 5 */}
          <div className="w-14 h-12 bg-amber-800/90 border-2 border-amber-950 rounded flex flex-col items-center justify-center shadow">
            <div className="w-5 h-5 rounded-full bg-slate-900 -mt-6 border border-slate-700"></div>
            <div className="w-7 h-4 bg-white/70 rounded-sm text-[6px] font-mono text-slate-800 text-center">EXAM</div>
          </div>
        </div>
      </div>

      {/* Question & Interactive Cheating / Knowledge Board (Matches Panel 7 in image) */}
      <div className="bg-slate-950 p-4">
        {/* Question Header Card with Protagonist Portrait on left */}
        <div className="flex flex-col md:flex-row gap-4 mb-3">
          {/* Protagonist Anime Portrait in Blue Card */}
          <div className="relative w-28 h-32 md:w-32 md:h-36 rounded-lg overflow-hidden border-2 border-blue-400 bg-slate-900 shadow-xl shrink-0">
            <img
              src={GAME_ASSETS.protagonistPortrait}
              alt="Protagonist Portrait"
              className="w-full h-full object-cover"
            />
            <div className="absolute bottom-0 inset-x-0 bg-blue-950/90 text-center text-[9px] font-pixel text-sky-200 py-0.5 border-t border-blue-400/50">
              REN · EXAMINEE
            </div>
          </div>

          {/* Question Text & Options */}
          <div className="flex-1 flex flex-col justify-between">
            <div className="bg-slate-900/90 border-2 border-blue-500/70 rounded p-3 mb-2 shadow">
              <div className="text-[10px] font-pixel text-blue-400 mb-1">
                QUESTION {currentQIdx + 1} OF {questions.length} · {currQ.subject}
              </div>
              <div className="text-sm font-medium text-slate-100 leading-snug">{currQ.question}</div>
            </div>

            {/* 4 Choices (A, B, C, D) matching glowing pill buttons in image */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {currQ.options.map((opt) => (
                <button
                  key={opt.label}
                  onClick={() => handleSelectAnswer(opt.label)}
                  className={`p-2.5 rounded-lg border-2 text-left transition-all flex items-start gap-2.5 cursor-pointer ${
                    selectedOption === opt.label
                      ? 'bg-blue-600/90 border-blue-400 text-white shadow-lg ring-2 ring-blue-400/40'
                      : 'bg-slate-900 hover:bg-slate-800 border-slate-700 text-slate-300'
                  }`}
                >
                  <span
                    className={`w-5 h-5 rounded flex items-center justify-center font-pixel text-[10px] shrink-0 ${
                      selectedOption === opt.label ? 'bg-white text-blue-900 font-bold' : 'bg-slate-800 text-slate-400'
                    }`}
                  >
                    {opt.label}
                  </span>
                  <span className="text-xs pt-0.5 font-medium leading-relaxed">{opt.text}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Feedback Banner */}
        {feedback && (
          <div className="bg-slate-900 border border-amber-500/80 rounded p-2 mb-3 text-xs font-mono text-amber-200">
            {feedback}
          </div>
        )}

        {/* Actions Bar: Direct Cheat Tasks Deck with Shortcut Badges & Confirm Answer */}
        <div className="flex flex-col gap-2 pt-2 border-t border-slate-800 relative">
          {/* Direct Cheat Task Buttons with Key Badges */}
          <div className="flex flex-wrap items-center gap-1.5">
            {/* Whisper Answer to Classmate */}
            <button
              onClick={handleWhisperAnswer}
              disabled={isHiding || isWhispering}
              className={`px-3 py-1.5 rounded font-pixel text-[10px] transition-all flex items-center gap-1.5 border-2 shadow cursor-pointer active:scale-95 ${
                isWhispering
                  ? 'bg-amber-600 text-slate-950 border-amber-300 animate-pulse'
                  : 'bg-purple-950 hover:bg-purple-900 text-purple-200 border-purple-500'
              }`}
            >
              <span>🤫 WHISPER TO FRIEND</span>
              <span className="text-[9px] bg-purple-900 px-1 py-0.2 rounded font-mono font-bold text-purple-100">[W]</span>
            </button>

            {/* Hide / Duck Toggle */}
            <button
              onClick={() => {
                sounds.playSelect();
                setIsHiding((prev) => !prev);
              }}
              className={`px-3 py-1.5 rounded font-pixel text-[10px] transition-all border-2 flex items-center gap-1.5 cursor-pointer shadow active:scale-95 ${
                isHiding
                  ? 'bg-emerald-900 hover:bg-emerald-800 text-emerald-100 border-emerald-400 ring-2 ring-emerald-500/40'
                  : isBeamOverPlayer
                  ? 'bg-red-700 hover:bg-red-600 text-white border-red-300 animate-bounce'
                  : 'bg-slate-800 hover:bg-slate-700 text-amber-300 border-amber-500'
              }`}
            >
              <span>{isHiding ? '🛡️ DUCKED UNDER DESK' : '🙇 DUCK & HIDE SLIPS'}</span>
              <span className="text-[9px] bg-slate-900 px-1 py-0.2 rounded font-mono font-bold text-amber-300">[H]</span>
            </button>

            {/* Peek at Sleeve Chit */}
            <button
              onClick={handleSneakPeek}
              disabled={isHiding || isSneaking}
              className="px-2.5 py-1.5 bg-slate-900 hover:bg-slate-800 text-sky-200 border border-sky-500 rounded font-pixel text-[10px] flex items-center gap-1.5 cursor-pointer active:scale-95 shadow"
            >
              <span>👀 PEEK SLEEVE</span>
              <span className="text-[9px] bg-sky-950 px-1 py-0.2 rounded font-mono font-bold text-sky-300">[P]</span>
            </button>

            {/* Throw Chit */}
            <button
              onClick={handleThrowChitToFriend}
              disabled={isHiding}
              className="px-2.5 py-1.5 bg-slate-900 hover:bg-slate-800 text-indigo-200 border border-indigo-500 rounded font-pixel text-[10px] flex items-center gap-1.5 cursor-pointer active:scale-95 shadow"
            >
              <span>🚀 THROW CHIT</span>
              <span className="text-[9px] bg-indigo-950 px-1 py-0.2 rounded font-mono font-bold text-indigo-300">[T]</span>
            </button>

            {/* Stick Chit on Invigilator */}
            <button
              onClick={handleStickChitOnInvigilator}
              disabled={isHiding}
              className="px-2.5 py-1.5 bg-slate-900 hover:bg-slate-800 text-emerald-200 border border-emerald-500 rounded font-pixel text-[10px] flex items-center gap-1.5 cursor-pointer active:scale-95 shadow"
            >
              <span>📌 STICK ON TEACHER</span>
              <span className="text-[9px] bg-emerald-950 px-1 py-0.2 rounded font-mono font-bold text-emerald-300">[S]</span>
            </button>

            {/* Swallow Chit / Dispose */}
            <button
              onClick={handleSwallowChit}
              disabled={isHiding}
              className="px-2.5 py-1.5 bg-slate-900 hover:bg-slate-800 text-amber-200 border border-amber-600 rounded font-pixel text-[10px] flex items-center gap-1.5 cursor-pointer active:scale-95 shadow"
            >
              <span>🤤 SWALLOW CHIT</span>
              <span className="text-[9px] bg-amber-950 px-1 py-0.2 rounded font-mono font-bold text-amber-300">[D]</span>
            </button>
          </div>

          {/* Confirm & Status row */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-800/80">
            <span className="text-[10px] font-mono text-slate-400">
              💡 Keyboard Keys: <strong>[W]</strong> Whisper | <strong>[H]</strong> Hide | <strong>[P]</strong> Peek | <strong>[T]</strong> Throw | <strong>[S]</strong> Stick | <strong>[1-4]</strong> Choices | <strong>[ENTER]</strong> Submit
            </span>
            {/* Submit Answer button */}
            <button
              onClick={handleSubmitAnswer}
              disabled={!selectedOption || isHiding}
              className={`px-6 py-2 rounded font-pixel text-xs tracking-wider transition-all border-2 ${
                selectedOption && !isHiding
                  ? 'bg-blue-600 hover:bg-blue-500 text-white border-blue-300 shadow-lg cursor-pointer active:scale-95'
                  : 'bg-slate-800 text-slate-500 border-slate-700 cursor-not-allowed'
              }`}
            >
              CONFIRM ANSWER [ENTER]
            </button>
          </div>
        </div>
      </div>

      {/* Tense Confrontation / Caught Excuse Modal */}
      {confrontationOpen && (
        <div className="absolute inset-0 z-50 bg-black/90 backdrop-blur-md flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-slate-900 border-4 border-red-500 rounded-xl p-5 shadow-2xl flex flex-col gap-3 animate-fade-in">
            <div className="flex items-center gap-2 text-red-400 font-pixel text-xs border-b border-red-800/60 pb-2">
              <span className="text-xl">🚨</span>
              <span>INVIGILATOR CONFRONTATION! HE HEARD TALKING!</span>
            </div>
            <p className="text-xs font-mono text-slate-200 bg-red-950/60 p-2.5 rounded border border-red-700/60">
              {confrontationMessage || 'The Invigilator heard murmuring and marched right up to your desk with folded arms: "Ren! What was that noise?!"'}
            </p>
            <div className="text-[10px] font-pixel text-amber-300">
              QUICK! CHOOSE YOUR EXCUSE OR STRATAGEM [KEYS 1 - 4]:
            </div>

            <div className="flex flex-col gap-2">
              {/* Option 1: Borrowing pen/pencil */}
              <button
                onClick={handleExcusePenPencil}
                className="p-2.5 bg-slate-800 hover:bg-amber-950/80 border border-slate-600 hover:border-amber-400 rounded-lg text-left cursor-pointer transition-all flex items-start gap-2.5 group"
              >
                <span className="font-pixel text-amber-400 font-bold shrink-0">[1]</span>
                <div>
                  <div className="text-xs font-bold text-slate-100 group-hover:text-amber-200">
                    ✏️ "I was just asking for an extra pen or pencil!"
                  </div>
                  <div className="text-[10px] text-slate-400 font-mono mt-0.5">
                    Hold up a clicked-out ballpoint pen. Teacher grunts, checks it, and gives a mild warning (+5% suspicion).
                  </div>
                </div>
              </button>

              {/* Option 2: Push blame on others */}
              <button
                onClick={handleExcusePushBlame}
                className="p-2.5 bg-slate-800 hover:bg-amber-950/80 border border-slate-600 hover:border-amber-400 rounded-lg text-left cursor-pointer transition-all flex items-start gap-2.5 group"
              >
                <span className="font-pixel text-amber-400 font-bold shrink-0">[2]</span>
                <div>
                  <div className="text-xs font-bold text-slate-100 group-hover:text-amber-200">
                    👉 "Push blame on others: Takeshi was trying to peek at my answers!"
                  </div>
                  <div className="text-[10px] text-slate-400 font-mono mt-0.5">
                    Invigilator turns to scold Takeshi and inspects his desk! Diverts suspicion away from you (-25% suspicion).
                  </div>
                </div>
              </button>

              {/* Option 3: Drop slip and step on it */}
              <button
                onClick={handleExcuseDropStepChit}
                className="p-2.5 bg-slate-800 hover:bg-amber-950/80 border border-slate-600 hover:border-amber-400 rounded-lg text-left cursor-pointer transition-all flex items-start gap-2.5 group"
              >
                <span className="font-pixel text-amber-400 font-bold shrink-0">[3]</span>
                <div>
                  <div className="text-xs font-bold text-slate-100 group-hover:text-amber-200">
                    👟 "Drop slip on the floor and step on it with shoe heel!"
                  </div>
                  <div className="text-[10px] text-slate-400 font-mono mt-0.5">
                    Conceal the slip under your sole before the teacher looks down. Desk is completely clean (-15% suspicion).
                  </div>
                </div>
              </button>

              {/* Option 4: Pretend bad cough / sneeze */}
              <button
                onClick={handleExcuseCoughSneeze}
                className="p-2.5 bg-slate-800 hover:bg-amber-950/80 border border-slate-600 hover:border-amber-400 rounded-lg text-left cursor-pointer transition-all flex items-start gap-2.5 group"
              >
                <span className="font-pixel text-amber-400 font-bold shrink-0">[4]</span>
                <div>
                  <div className="text-xs font-bold text-slate-100 group-hover:text-amber-200">
                    🤧 "Dramatically pretend to cough & sneeze: ACHOO!"
                  </div>
                  <div className="text-[10px] text-slate-400 font-mono mt-0.5">
                    "Just clearing my throat, sir!" Teacher steps back in disgust (+10% suspicion).
                  </div>
                </div>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Cheating Controls Guide Modal */}
      {showCheatHelp && (
        <div className="absolute inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-slate-900 border-4 border-purple-500 rounded-xl p-5 shadow-2xl flex flex-col gap-3">
            <div className="flex justify-between items-center border-b border-purple-800 pb-2">
              <span className="font-pixel text-xs text-purple-300 flex items-center gap-2">
                <span>📜</span> EXAM CHEATING & STEALTH CONTROLS
              </span>
              <button
                onClick={() => setShowCheatHelp(false)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                ✕
              </button>
            </div>
            <div className="space-y-2 text-xs font-mono text-slate-200 overflow-y-auto max-h-[60vh] pr-1">
              <div className="bg-slate-950/80 p-2.5 rounded border border-purple-900/60">
                <div className="font-bold text-sky-300 font-pixel text-[10px]">1. 🙇 [H] DUCK UNDER DESK (Hide)</div>
                <p className="text-slate-400 text-[11px] mt-0.5">
                  Press <strong>[H]</strong> on your keyboard or tap the Duck button. While ducked, the sweeping red CCTV camera cannot detect you, preventing automatic +12% suspicion penalties!
                </p>
              </div>
              <div className="bg-slate-950/80 p-2.5 rounded border border-purple-900/60">
                <div className="font-bold text-amber-300 font-pixel text-[10px]">2. 👀 PEEK AT SLEEVE (Formula Check)</div>
                <p className="text-slate-400 text-[11px] mt-0.5">
                  Only use when patrolling invigilators have their backs turned (<span className="text-emerald-400">TURNING</span>). Instantly illuminates the correct answer! If used when an invigilator is facing you, suspicion spikes by +35%!
                </p>
              </div>
              <div className="bg-slate-950/80 p-2.5 rounded border border-purple-900/60">
                <div className="font-bold text-purple-300 font-pixel text-[10px]">3. 🚀 THROW CHIT TO FRIEND (Across Aisle)</div>
                <p className="text-slate-400 text-[11px] mt-0.5">
                  Hurls an origami cheat paper to your classmate at desk 4. They catch it and return the correct formula! Watch the invigilator's path before throwing.
                </p>
              </div>
              <div className="bg-slate-950/80 p-2.5 rounded border border-purple-900/60">
                <div className="font-bold text-emerald-300 font-pixel text-[10px]">4. 📌 STICK CHIT ON INVIGILATOR'S BACK</div>
                <p className="text-slate-400 text-[11px] mt-0.5">
                  The ultimate prankster masterstroke! Sneaks the answer cheat sheet right onto the teacher's blazer back as they patrol past, dropping suspicion by -25%!
                </p>
              </div>
              <div className="bg-slate-950/80 p-2.5 rounded border border-purple-900/60">
                <div className="font-bold text-red-300 font-pixel text-[10px]">5. 🤤 SWALLOW CHIT & 🧼 ERASER STASH</div>
                <p className="text-slate-400 text-[11px] mt-0.5">
                  If suspicion is dangerously close to 100%, swallow the paper whole (-40% suspicion) or stash it inside your hollowed rubber eraser (-20% suspicion) to destroy all evidence!
                </p>
              </div>
            </div>
            <button
              onClick={() => setShowCheatHelp(false)}
              className="w-full py-2 bg-purple-700 hover:bg-purple-600 text-white font-pixel text-xs rounded border border-purple-400 cursor-pointer"
            >
              GOT IT, RETURN TO EXAM!
            </button>
          </div>
        </div>
      )}

      {/* Multi-Outcome Result Modal */}
      {examOutcome && (
        <div className="absolute inset-0 z-50 bg-black/90 backdrop-blur-md flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-slate-900 border-4 rounded-xl p-5 shadow-2xl flex flex-col gap-3 animate-fade-in text-center">
            {examOutcome === 'SUCCESS_HONORS' && (
              <>
                <div className="text-4xl">🏆</div>
                <div className="font-pixel text-base text-amber-300">VALEDICTORIAN DISTINCTION!</div>
                <p className="text-xs font-mono text-slate-300">
                  Flawless academic performance with zero cheating detected! The Principal and Mrs. Vance applaud your unshakeable integrity and brilliant intellect.
                </p>
                <div className="bg-slate-950 p-2.5 rounded border border-amber-600 text-xs font-mono text-amber-200">
                  REWARDS: +30 Knowledge · +35 Academic Score · +25 Reputation
                </div>
                <button
                  onClick={() => {
                    sounds.playSuccess();
                    onExamPass({ knowledge: 30, academicScore: 35, reputation: 25 });
                  }}
                  className="w-full py-2.5 bg-amber-600 hover:bg-amber-500 text-slate-950 font-pixel text-xs rounded border border-amber-300 cursor-pointer font-bold"
                >
                  CLAIM ACADEMIC HONOURS & ADVANCE ▶
                </button>
              </>
            )}

            {examOutcome === 'SUCCESS_SNEAKY' && (
              <>
                <div className="text-4xl">🦊</div>
                <div className="font-pixel text-base text-purple-300">MASTER SHADOW TACTICIAN!</div>
                <p className="text-xs font-mono text-slate-300">
                  You outwitted the sweeping CCTV cameras, passed chits across aisles, and evaded the invigilators completely! A true legend of the classroom shadows.
                </p>
                <div className="bg-slate-950 p-2.5 rounded border border-purple-600 text-xs font-mono text-purple-200">
                  REWARDS: +25 Knowledge · +25 Academic Score · +20 Street Rep
                </div>
                <button
                  onClick={() => {
                    sounds.playSuccess();
                    onExamPass({ knowledge: 25, academicScore: 25, reputation: 20 });
                  }}
                  className="w-full py-2.5 bg-purple-700 hover:bg-purple-600 text-white font-pixel text-xs rounded border border-purple-300 cursor-pointer font-bold"
                >
                  SLIP AWAY WITH VICTORY ▶
                </button>
              </>
            )}

            {examOutcome === 'SUCCESS_CLOSE' && (
              <>
                <div className="text-4xl">😅</div>
                <div className="font-pixel text-base text-sky-300">NARROW ESCAPE PASS!</div>
                <p className="text-xs font-mono text-slate-300">
                  You submitted your paper just as the bell rang! The invigilator stared right through you with high suspicion, but couldn't find physical evidence. You passed by the skin of your teeth!
                </p>
                <div className="bg-slate-950 p-2.5 rounded border border-sky-600 text-xs font-mono text-sky-200">
                  REWARDS: +15 Knowledge · +15 Academic Score · +5 Reputation
                </div>
                <button
                  onClick={() => {
                    sounds.playSuccess();
                    onExamPass({ knowledge: 15, academicScore: 15, reputation: 5 });
                  }}
                  className="w-full py-2.5 bg-sky-700 hover:bg-sky-600 text-white font-pixel text-xs rounded border border-sky-300 cursor-pointer font-bold"
                >
                  BREATHE SIGH OF RELIEF & CONTINUE ▶
                </button>
              </>
            )}

            {examOutcome === 'CAUGHT' && (
              <>
                <div className="text-4xl">🚨</div>
                <div className="font-pixel text-base text-red-400">CAUGHT BY INVIGILATOR!</div>
                <p className="text-xs font-mono text-slate-300">
                  *SLAP!* A wooden ruler slams on your desk! "Cheating in my examination hall?!" The invigilator seizes your exam sheet!
                </p>
                <div className="flex flex-col gap-2">
                  <button
                    onClick={() => {
                      sounds.playSelect();
                      setSuspicion(40);
                      setExamOutcome(null);
                      setFeedback('You made up an excuse: "Takeshi threw this paper onto my desk!" Invigilator issues a strict warning.');
                    }}
                    className="w-full py-2 bg-slate-800 hover:bg-slate-700 text-amber-300 font-pixel text-xs rounded border border-slate-600 cursor-pointer"
                  >
                    1. "Takeshi framed me! He threw this chit!" (Plead)
                  </button>
                  <button
                    onClick={() => {
                      sounds.playHit();
                      setSuspicion(10);
                      setCheatUsedCount(0);
                      setExamOutcome(null);
                      setCurrentQIdx(0);
                      setTimeLeft(120);
                      setFeedback('You accepted a 1-minute detention and restarted the paper with clean conscience.');
                    }}
                    className="w-full py-2 bg-red-700 hover:bg-red-600 text-white font-pixel text-xs rounded border border-red-400 cursor-pointer"
                  >
                    2. Serve Quick Detention & Retry Exam
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
