import React, { useState, useEffect, useRef } from 'react';
import { PlayerStats } from '../types/game';
import { sounds } from '../utils/audio';
import { drawPixelCharacter } from '../utils/pixelArt';

interface MischiefViewProps {
  playerStats: PlayerStats;
  onUpdateStats: (updates: Partial<PlayerStats>) => void;
  onClose: () => void;
}

export type EventId =
  | 'WET_SHOES'
  | 'HIDE_JERSEY'
  | 'PUNCTURE_CYCLE'
  | 'GUM_HAIR'
  | 'STEAL_PROJECT'
  | 'FAKE_SICKNESS'
  | 'JUMP_WALL'
  | 'TUITION_CONFESSION'
  | 'STEAL_LUNCH'
  | 'TEACHER_PROPOSAL';

interface EventConfig {
  id: EventId;
  title: string;
  icon: string;
  location: string;
  risk: string;
  description: string;
  controlsTip: string;
}

const EVENTS_LIST: EventConfig[] = [
  {
    id: 'WET_SHOES',
    title: "Soak Rival Takeshi's Sneakers in Locker",
    icon: '💦',
    location: 'Gymnasium Locker #42',
    risk: 'Major Sports Advantage',
    description: 'Walk Ren to Locker #42 and squirt water into Takeshi\'s athletic sneakers! In upcoming Sports matches, Takeshi will slip and fall every few seconds, making him miss shots and stumble in races!',
    controlsTip: 'Shortcuts: [A/D] Walk to locker | [E/Action] Soak Shoes with Water',
  },
  {
    id: 'HIDE_JERSEY',
    title: 'Stash Rival Team Captain Jersey in Vent',
    icon: '🎽',
    location: 'Gym Changing Room',
    risk: 'Opponent Roster Slashed',
    description: 'Grab Takeshi\'s #10 Captain Jersey and hide it high in the ceiling ventilation duct. Takeshi\'s squad is thrown into chaos, removing 1 opponent and drastically dropping rival defense!',
    controlsTip: 'Shortcuts: [A/D] Walk to locker | [SPACE] Jump | [E/Action] Stash in Vent',
  },
  {
    id: 'JUMP_WALL',
    title: 'Acrobatic School Wall Leap Escape',
    icon: '🧱',
    location: 'Courtyard Perimeter Wall',
    risk: 'Pure Agility',
    description: 'Use the controller to run, SLIDE under the low security laser beam, and JUMP over the 8-foot perimeter stone wall to escape!',
    controlsTip: 'Shortcuts: [A/D] Move | [SPACE/W] Jump Option | [S/DOWN/C] Slide Option',
  },
  {
    id: 'PUNCTURE_CYCLE',
    title: "Puncture Opponent's Cycle with Needles",
    icon: '🚲',
    location: 'Bicycle Shed Path',
    risk: 'Medium Suspicion',
    description: 'Walk Ren near the path and press DROP NEEDLES. Watch Takeshi pedal straight into your tailor trap!',
    controlsTip: 'Shortcuts: [A/D] Move | [E/Action] Drop Needles on path',
  },
  {
    id: 'GUM_HAIR',
    title: 'Stick Pink Bubblegum in Annoying Girl’s Hair',
    icon: '🍬',
    location: 'Classroom 1-1',
    risk: 'High Suspicion',
    description: 'Maneuver Ren behind tattletale Brenda while she brags and stick sticky gooey gum right into her twintails!',
    controlsTip: 'Shortcuts: [A/D] Move behind Brenda | [E/Action] Stick Bubblegum',
  },
  {
    id: 'STEAL_PROJECT',
    title: 'Steal & Swap Science Project Diorama',
    icon: '🎒',
    location: 'Locker Corridor #42',
    risk: 'High Knowledge + Suspicion',
    description: 'Navigate Ren to Locker #42 and swap the nameplate on the 3D Solar System diorama to claim 1st Prize!',
    controlsTip: 'Shortcuts: [A/D] Move to locker | [E/Action] Swap Diorama',
  },
  {
    id: 'FAKE_SICKNESS',
    title: 'Fake High Fever Sickness (Hot Tea Trick)',
    icon: '🤒',
    location: 'Infirmary / Home Clinic',
    risk: 'Full HP Refill',
    description: 'Walk Ren to the hot tea table, press DIP THERMOMETER to reach 102.4°F and convince the nurse to grant sick leave!',
    controlsTip: 'Shortcuts: [A/D] Move | [E/Action] Dip Thermometer in Hot Tea',
  },
  {
    id: 'TUITION_CONFESSION',
    title: 'Confess Feelings to Tuition Crush Maya',
    icon: '💕',
    location: 'Evening Tuition Road',
    risk: 'Romantic Courage',
    description: 'Walk alongside Maya under glowing streetlamps sharing popsicles after tuition and confess your honest feelings!',
    controlsTip: 'Shortcuts: [A/D] Walk together | [E/Action] Confess Feelings',
  },
  {
    id: 'STEAL_LUNCH',
    title: 'Reclaim Bully’s Luxury Wagyu Bento',
    icon: '🍱',
    location: 'Canteen Tables',
    risk: 'Food Justice',
    description: 'Sneak Ren up to Takeshi’s lunch table and swap his gourmet bento box with an empty container!',
    controlsTip: 'Shortcuts: [A/D] Move to table | [E/Action] Swap Bento',
  },
  {
    id: 'TEACHER_PROPOSAL',
    title: 'Cheeky Rhyming Poem on Teacher’s Podium',
    icon: '💌',
    location: 'Faculty Podium',
    risk: 'Audacious Troublemaker',
    description: 'Move Ren to Mrs. Vance’s teacher desk and slip a dramatic Shakespearean love poem onto her podium!',
    controlsTip: 'Shortcuts: [A/D] Move to podium | [E/Action] Place Love Poem',
  },
];

export const MischiefView: React.FC<MischiefViewProps> = ({
  playerStats,
  onUpdateStats,
  onClose,
}) => {
  const [selectedEvent, setSelectedEvent] = useState<EventId>('JUMP_WALL');
  const [eventStage, setEventStage] = useState<'READY' | 'PLAYING' | 'DIALOGUE' | 'OUTCOME'>('READY');
  const [outcomeMessage, setOutcomeMessage] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string>('Use controller buttons or keyboard to play!');

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animFrameRef = useRef<number | null>(null);

  // INTERACTIVE CONTROLLER STATE - Ren is controlled manually by the player!
  const stateRef = useRef({
    tick: 0,
    renX: 70,
    renY: 220,
    renVy: 0,
    renAction: 'idle' as 'idle' | 'run' | 'jump' | 'slide',
    renDir: 'right' as 'left' | 'right',
    isAirborne: false,
    isSliding: false,
    slideCooldown: 0,
    actorX: 520,
    actorY: 220,
    actorAction: 'idle' as 'idle' | 'run' | 'jump',
    needlesPlaced: false,
    bikePunctured: false,
    tyreDeflated: false,
    gumAttached: false,
    projectSwapped: false,
    teaDipped: false,
    thermometerTemp: 98.6,
    slidUnderBeam: false,
    laserAlarmTriggered: false,
    wallJumped: false,
    bentoSwapped: false,
    poemPlaced: false,
    shoesSoaked: false,
    jerseyGrabbed: false,
    jerseyStashed: false,
    keys: {
      left: false,
      right: false,
      jump: false,
      slide: false,
      action: false,
    },
  });

  const eventConfig = EVENTS_LIST.find((e) => e.id === selectedEvent)!;

  // Reset event state
  const resetEventState = () => {
    const s = stateRef.current;
    s.tick = 0;
    s.renX = 60;
    s.renY = 220;
    s.renVy = 0;
    s.renAction = 'idle';
    s.renDir = 'right';
    s.isAirborne = false;
    s.isSliding = false;
    s.slideCooldown = 0;
    s.actorX = 500;
    s.actorY = 220;
    s.actorAction = 'idle';
    s.needlesPlaced = false;
    s.bikePunctured = false;
    s.tyreDeflated = false;
    s.gumAttached = false;
    s.projectSwapped = false;
    s.teaDipped = false;
    s.thermometerTemp = 98.6;
    s.slidUnderBeam = false;
    s.laserAlarmTriggered = false;
    s.wallJumped = false;
    s.bentoSwapped = false;
    s.poemPlaced = false;
    s.shoesSoaked = false;
    s.jerseyGrabbed = false;
    s.jerseyStashed = false;
    s.keys = { left: false, right: false, jump: false, slide: false, action: false };
    setStatusMessage('Use controller buttons or keyboard keys to move Ren!');
  };

  // Start interactive event
  const handleStartEvent = () => {
    sounds.playSelect();
    resetEventState();
    setEventStage('PLAYING');
    setOutcomeMessage(null);
  };

  // Physical Controller JUMP action
  const handleTriggerJump = () => {
    const s = stateRef.current;
    if (s.isAirborne) return;
    s.isAirborne = true;
    s.renVy = -9.2;
    s.renAction = 'jump';
    sounds.playWhoosh();
    setStatusMessage('⏫ JUMP EXECUTED! Vaulting in mid-air!');
  };

  // Physical Controller SLIDE action
  const handleTriggerSlide = () => {
    const s = stateRef.current;
    if (s.isAirborne || s.isSliding) return;
    s.isSliding = true;
    s.slideCooldown = 32; // ~500ms slide duration
    s.renAction = 'slide';
    sounds.playWhoosh();
    setStatusMessage('⏬ SLIDE EXECUTED! Crouching low under obstacles!');
  };

  // Physical Controller PRANK ACTION
  const handleTriggerAction = () => {
    const s = stateRef.current;
    sounds.playHit();

    if (selectedEvent === 'WET_SHOES') {
      if (Math.abs(s.renX - 340) < 55) {
        s.shoesSoaked = true;
        sounds.playSuccess();
        setStatusMessage('💦 SPLASH! Takeshi\'s #42 sneakers are soaked to the soles!');
        setTimeout(() => setEventStage('DIALOGUE'), 1200);
      } else {
        setStatusMessage('⚠️ Walk Ren over to Locker #42 (around x: 340) to soak Takeshi\'s sneakers!');
      }
    } else if (selectedEvent === 'HIDE_JERSEY') {
      if (!s.jerseyGrabbed) {
        if (Math.abs(s.renX - 240) < 55) {
          s.jerseyGrabbed = true;
          sounds.playSelect();
          setStatusMessage('🎽 GRABBED #10 CAPTAIN JERSEY! Now walk right to the Vent (x: 410), JUMP [SPACE] & press [E]!');
        } else {
          setStatusMessage('⚠️ Walk to the Gym Bench (around x: 240) and press [E] to grab the #10 Jersey first!');
        }
      } else if (Math.abs(s.renX - 410) < 60) {
        if (s.isAirborne || s.renY < 205) {
          s.jerseyStashed = true;
          sounds.playSuccess();
          setStatusMessage('🌬️ STASHED IN VENT! Takeshi\'s #10 Captain Jersey vanished into the duct!');
          setTimeout(() => setEventStage('DIALOGUE'), 1200);
        } else {
          // Auto-vault Ren up to stash cleanly if close, or prompt jump
          handleTriggerJump();
          setTimeout(() => {
            if (!stateRef.current.jerseyStashed) {
              stateRef.current.jerseyStashed = true;
              sounds.playSuccess();
              setStatusMessage('🌬️ LEAPED & STASHED! #10 Jersey hidden high inside the ceiling vent!');
              setTimeout(() => setEventStage('DIALOGUE'), 1100);
            }
          }, 220);
        }
      } else {
        setStatusMessage('⚠️ Walk right to the Ceiling Vent (x: 410) and Jump + press [E] to stash the jersey!');
      }
    } else if (selectedEvent === 'JUMP_WALL') {
      if (s.renX >= 340 && s.renX <= 430) {
        handleTriggerJump();
      } else if (s.renX >= 200 && s.renX <= 280) {
        handleTriggerSlide();
      }
    } else if (selectedEvent === 'PUNCTURE_CYCLE') {
      if (s.renX >= 180 && s.renX <= 300) {
        s.needlesPlaced = true;
        sounds.playSuccess();
        setStatusMessage('📌 NEEDLES SCATTERED! Sharp tailor needles placed on bicycle track!');
      } else {
        setStatusMessage('⚠️ Walk Ren closer to the center path (x: 200-280) to drop needles!');
      }
    } else if (selectedEvent === 'GUM_HAIR') {
      if (Math.abs(s.renX - 320) < 40) {
        s.gumAttached = true;
        sounds.playSuccess();
        setStatusMessage('🍬 SNEAKY SUCCESS! Bubblegum firmly stuck into Brenda\'s twintails!');
        setTimeout(() => setEventStage('DIALOGUE'), 1200);
      } else {
        setStatusMessage('⚠️ Sneak right behind Brenda (around x: 320) before pressing Stick Gum!');
      }
    } else if (selectedEvent === 'STEAL_PROJECT') {
      if (Math.abs(s.renX - 330) < 45) {
        s.projectSwapped = true;
        sounds.playSuccess();
        setStatusMessage('🪐 SWAPPED! Ren\'s nameplate attached to the 3D Solar System diorama!');
        setTimeout(() => setEventStage('DIALOGUE'), 1200);
      } else {
        setStatusMessage('⚠️ Walk Ren to Locker #42 (around x: 330) to swap the project!');
      }
    } else if (selectedEvent === 'FAKE_SICKNESS') {
      if (Math.abs(s.renX - 280) < 50) {
        s.teaDipped = true;
        s.thermometerTemp = Math.min(103.8, s.thermometerTemp + 0.9);
        sounds.playBuzzer();
        setStatusMessage(`🌡️ DIPPED IN HOT TEA! Thermometer reads ${s.thermometerTemp.toFixed(1)}°F!`);
        if (s.thermometerTemp >= 102.2) {
          sounds.playSuccess();
          setTimeout(() => setEventStage('DIALOGUE'), 1200);
        }
      } else {
        setStatusMessage('⚠️ Walk to the hot tea cup table (around x: 280) to dip thermometer!');
      }
    } else if (selectedEvent === 'TUITION_CONFESSION') {
      if (Math.abs(s.renX - s.actorX) < 60) {
        sounds.playSuccess();
        setStatusMessage('💕 Maya stops and turns to you with a sweet smile...');
        setTimeout(() => setEventStage('DIALOGUE'), 1000);
      } else {
        setStatusMessage('⚠️ Walk close alongside Maya before opening your heart!');
      }
    } else if (selectedEvent === 'STEAL_LUNCH') {
      if (Math.abs(s.renX - 300) < 45) {
        s.bentoSwapped = true;
        sounds.playSuccess();
        setStatusMessage('🍱 BENTO SWAPPED! Wagyu beef claimed, empty container left!');
        setTimeout(() => setEventStage('DIALOGUE'), 1200);
      } else {
        setStatusMessage('⚠️ Walk Ren to Takeshi\'s table (x: 290-320) to swap the bento!');
      }
    } else if (selectedEvent === 'TEACHER_PROPOSAL') {
      if (Math.abs(s.renX - 330) < 45) {
        s.poemPlaced = true;
        sounds.playSuccess();
        setStatusMessage('💌 POEM PLACED! The theatrical Shakespearean sonnet sits on the podium!');
        setTimeout(() => setEventStage('DIALOGUE'), 1200);
      } else {
        setStatusMessage('⚠️ Move Ren to Mrs. Vance\'s teacher podium (x: 320-350) to leave poem!');
      }
    }
  };

  // Keyboard shortcut listeners
  useEffect(() => {
    if (eventStage !== 'PLAYING') return;

    const handleKeyDown = (e: KeyboardEvent) => {
      const s = stateRef.current;
      const key = e.key.toLowerCase();

      if (key === 'arrowleft' || key === 'a') {
        s.keys.left = true;
      } else if (key === 'arrowright' || key === 'd') {
        s.keys.right = true;
      } else if (key === 'arrowup' || key === 'w' || key === ' ') {
        e.preventDefault();
        handleTriggerJump();
      } else if (key === 'arrowdown' || key === 's' || key === 'c') {
        e.preventDefault();
        handleTriggerSlide();
      } else if (key === 'e' || key === 'enter') {
        e.preventDefault();
        handleTriggerAction();
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      const s = stateRef.current;
      const key = e.key.toLowerCase();

      if (key === 'arrowleft' || key === 'a') {
        s.keys.left = false;
      } else if (key === 'arrowright' || key === 'd') {
        s.keys.right = false;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [eventStage, selectedEvent]);

  // Main Canvas & Physics Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const render = () => {
      stateRef.current.tick++;
      const s = stateRef.current;
      const t = s.tick;

      // PHYSICS & USER CONTROLLER UPDATES
      if (eventStage === 'PLAYING') {
        // Horizontal Movement
        if (s.keys.left) {
          s.renX = Math.max(20, s.renX - (s.isSliding ? 4.2 : 2.8));
          s.renDir = 'left';
          if (!s.isAirborne && !s.isSliding) s.renAction = 'run';
        } else if (s.keys.right) {
          s.renX = Math.min(560, s.renX + (s.isSliding ? 4.8 : 3.0));
          s.renDir = 'right';
          if (!s.isAirborne && !s.isSliding) s.renAction = 'run';
        } else if (!s.isAirborne && !s.isSliding) {
          s.renAction = 'idle';
        }

        // Slide timer
        if (s.isSliding) {
          s.slideCooldown--;
          if (s.slideCooldown <= 0) {
            s.isSliding = false;
            s.renAction = 'idle';
          }
        }

        // Jump Vertical Physics
        if (s.isAirborne) {
          s.renY += s.renVy;
          s.renVy += 0.48; // Gravity

          // Ground collision
          if (s.renY >= 220) {
            s.renY = 220;
            s.renVy = 0;
            s.isAirborne = false;
            s.renAction = s.keys.left || s.keys.right ? 'run' : 'idle';
          }
        }
      }

      // Clear Canvas
      ctx.fillStyle = '#090d16';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Render Scene
      if (selectedEvent === 'WET_SHOES') {
        drawWetShoesScene(ctx, s, t);
      } else if (selectedEvent === 'HIDE_JERSEY') {
        drawHideJerseyScene(ctx, s, t);
      } else if (selectedEvent === 'JUMP_WALL') {
        drawWallJumpScene(ctx, s, t);
      } else if (selectedEvent === 'PUNCTURE_CYCLE') {
        drawBicyclePunctureScene(ctx, s, t);
      } else if (selectedEvent === 'GUM_HAIR') {
        drawGumInHairScene(ctx, s, t);
      } else if (selectedEvent === 'STEAL_PROJECT') {
        drawStealProjectScene(ctx, s, t);
      } else if (selectedEvent === 'FAKE_SICKNESS') {
        drawFakeSicknessScene(ctx, s, t);
      } else if (selectedEvent === 'TUITION_CONFESSION') {
        drawTuitionConfessionScene(ctx, s, t);
      } else if (selectedEvent === 'STEAL_LUNCH') {
        drawStealLunchScene(ctx, s, t);
      } else if (selectedEvent === 'TEACHER_PROPOSAL') {
        drawTeacherProposalScene(ctx, s, t);
      }

      animFrameRef.current = requestAnimationFrame(render);
    };

    animFrameRef.current = requestAnimationFrame(render);
    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, [selectedEvent, eventStage]);

  // 0A. SOAK TAKESHI'S SNEAKERS SCENE
  const drawWetShoesScene = (ctx: CanvasRenderingContext2D, s: any, t: number) => {
    // Gym Locker Room Backdrop
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, 600, 180);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(0, 180, 600, 140);

    // Row of Metal Lockers
    for (let lx = 45; lx < 555; lx += 75) {
      const isTarget = lx === 345;
      ctx.fillStyle = isTarget ? '#0369a1' : '#334155';
      ctx.fillRect(lx, 115, 62, 130);
      ctx.strokeStyle = '#020617';
      ctx.lineWidth = 2;
      ctx.strokeRect(lx, 115, 62, 130);
      ctx.fillStyle = isTarget ? '#fde047' : '#cbd5e1';
      ctx.font = 'bold 9px monospace';
      ctx.fillText(isTarget ? '#42 TAKESHI' : `#${Math.floor(lx / 10) + 34}`, lx + 6, 133);
    }

    // Open Locker #42 Sneakers Bench
    ctx.fillStyle = '#78350f';
    ctx.fillRect(320, 238, 110, 16);
    // Takeshi's Red Sneakers
    ctx.fillStyle = s.shoesSoaked ? '#0284c7' : '#dc2626';
    ctx.fillRect(334, 222, 26, 15);
    ctx.fillRect(366, 222, 26, 15);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(334, 233, 26, 4);
    ctx.fillRect(366, 233, 26, 4);

    // Target Prompt
    ctx.strokeStyle = s.shoesSoaked ? '#38bdf8' : '#f59e0b';
    ctx.setLineDash([4, 4]);
    ctx.strokeRect(310, 200, 96, 66);
    ctx.setLineDash([]);
    ctx.fillStyle = s.shoesSoaked ? '#38bdf8' : '#fde047';
    ctx.font = 'bold 9px monospace';
    ctx.fillText(s.shoesSoaked ? '💦 SOAKED!' : '💦 SOAK SHOES [E]', 306, 194);

    // Animated Water Splash when soaked
    if (s.shoesSoaked) {
      ctx.fillStyle = '#38bdf8';
      for (let i = 0; i < 8; i++) {
        const dropY = 206 + ((t * 3 + i * 7) % 34);
        ctx.beginPath();
        ctx.arc(335 + i * 9, dropY, 3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = 'rgba(56, 189, 248, 0.45)';
      ctx.beginPath();
      ctx.ellipse(362, 258, 36, 7, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    drawPixelCharacter({
      ctx,
      x: s.renX,
      y: s.renY,
      type: 'ren',
      action: s.renAction,
      animTick: t,
      dir: s.renDir,
      label: 'Ren',
      badge: s.shoesSoaked ? 'SPLASHED 💦' : '★ YOU',
    });
  };

  // 0B. STASH RIVAL CAPTAIN JERSEY IN CEILING VENT SCENE
  const drawHideJerseyScene = (ctx: CanvasRenderingContext2D, s: any, t: number) => {
    // Changing Room Walls & Floor
    ctx.fillStyle = '#1e1b4b';
    ctx.fillRect(0, 0, 600, 180);
    ctx.fillStyle = '#334155';
    ctx.fillRect(0, 180, 600, 140);

    // Gym Bench with #10 Captain Jersey
    ctx.fillStyle = '#92400e';
    ctx.fillRect(210, 232, 85, 22);
    if (!s.jerseyGrabbed) {
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(236, 206, 30, 26);
      ctx.fillStyle = '#fef08a';
      ctx.font = 'bold 10px monospace';
      ctx.fillText('#10', 242, 223);
      ctx.fillStyle = '#fde047';
      ctx.font = 'bold 9px monospace';
      ctx.fillText('🎽 GRAB JERSEY [E]', 205, 195);
    } else if (!s.jerseyStashed) {
      // Show jersey floating over Ren's shoulder while carrying
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(s.renX - 10, s.renY - 38, 22, 18);
      ctx.fillStyle = '#fef08a';
      ctx.font = 'bold 8px monospace';
      ctx.fillText('#10', s.renX - 7, s.renY - 26);
    }

    // High Ceiling Ventilation Duct at x: 390..445, y: 95
    ctx.fillStyle = '#475569';
    ctx.fillRect(385, 92, 62, 34);
    ctx.strokeStyle = s.jerseyStashed ? '#10b981' : '#38bdf8';
    ctx.lineWidth = 2;
    ctx.strokeRect(385, 92, 62, 34);
    for (let vx = 393; vx < 442; vx += 8) {
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(vx, 98, 4, 22);
    }
    ctx.fillStyle = s.jerseyStashed ? '#10b981' : '#38bdf8';
    ctx.font = 'bold 9px monospace';
    ctx.fillText(
      s.jerseyStashed ? '✓ STASHED!' : '🌬️ VENT [JUMP + E]',
      372,
      82
    );

    drawPixelCharacter({
      ctx,
      x: s.renX,
      y: s.renY,
      type: 'ren',
      action: s.renAction,
      animTick: t,
      dir: s.renDir,
      label: 'Ren',
      badge: s.jerseyStashed ? 'HIDDEN 🌬️' : s.jerseyGrabbed ? 'CARRYING #10 🎽' : '★ YOU',
    });
  };

  // 1. WALL JUMP ESCAPE SCENE (CONTROLLER DRIVEN: SLIDE UNDER BEAM, JUMP OVER WALL)
  const drawWallJumpScene = (ctx: CanvasRenderingContext2D, s: any, t: number) => {
    // Night Courtyard & Moon
    ctx.fillStyle = '#090d16';
    ctx.fillRect(0, 0, 600, 180);
    // Glowing Moon
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(520, 50, 24, 0, Math.PI * 2);
    ctx.fill();

    // Ground Courtyard pavement
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(0, 180, 600, 140);
    ctx.fillStyle = '#334155';
    ctx.fillRect(0, 260, 600, 2);

    // Obstacle 1: Low Security Laser Beam at x: 230 to 260
    ctx.fillStyle = '#475569';
    ctx.fillRect(230, 200, 6, 65);
    ctx.fillRect(265, 200, 6, 65);
    // Red pulsating laser wire
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(236, 218);
    ctx.lineTo(265, 218);
    ctx.stroke();

    // Laser indicator sign
    ctx.fillStyle = '#ef4444';
    ctx.font = 'bold 8px monospace';
    ctx.fillText('⚠️ LOW SENSOR [SLIDE!]', 200, 205);

    // Obstacle 2: Tall Stone Perimeter Wall at x: 380 to 420
    ctx.fillStyle = '#475569';
    ctx.fillRect(380, 150, 45, 120);
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2;
    ctx.strokeRect(380, 150, 45, 120);
    // Stone bricks pattern
    ctx.fillStyle = '#334155';
    for (let by = 155; by < 265; by += 16) {
      for (let bx = 384; bx < 420; bx += 18) {
        ctx.fillRect(bx + ((by % 32 === 0) ? 0 : 9), by, 14, 10);
      }
    }
    // Perimeter Wall Label
    ctx.fillStyle = '#f59e0b';
    ctx.font = 'bold 9px monospace';
    ctx.fillText('🧗 8-FT WALL [JUMP!]', 350, 140);

    // Check Obstacle Interactions
    if (eventStage === 'PLAYING') {
      // Check Laser Sensor collision (x: 230-265)
      if (s.renX >= 220 && s.renX <= 265) {
        if (!s.isSliding && s.renY > 200) {
          if (!s.laserAlarmTriggered) {
            s.laserAlarmTriggered = true;
            sounds.playAlert();
            sounds.playBuzzer();
            setStatusMessage('🚨 ALARM TRIGGERED! You did not slide! Officer Bruce is turning around!');
          }
        } else if (s.isSliding && !s.slidUnderBeam) {
          s.slidUnderBeam = true;
          sounds.playSuccess();
          setStatusMessage('💨 PERFECT SLIDE! Ducked cleanly under the infrared security wire!');
        }
      }

      // Check Wall Collision (x: 375-420)
      if (s.renX >= 370 && s.renX <= 425) {
        if (s.renY > 175) {
          // Crashed into wall! Push player back
          s.renX = 365;
          sounds.playHit();
          setStatusMessage('💥 BONK! Hit the stone wall! You must press [JUMP OPTION (Space/W)] to vault over!');
        } else {
          // Flying over wall!
          if (!s.wallJumped && s.renX > 400) {
            s.wallJumped = true;
            sounds.playSuccess();
            setStatusMessage('🎉 ACROBATIC VAULT SUCCESS! Leaped over the campus perimeter wall!');
            setTimeout(() => setEventStage('DIALOGUE'), 1200);
          }
        }
      }
    }

    // Outside Street zone on right
    if (s.renX > 430) {
      ctx.fillStyle = '#10b981';
      ctx.font = 'bold 10px monospace';
      ctx.fillText('🏃 FREEDOM! OUTSIDE CAMPUS!', 435, 180);
    }

    // Draw Ren using 16-bit Pixel Art
    drawPixelCharacter({
      ctx,
      x: s.renX,
      y: s.renY,
      type: 'ren',
      action: s.renAction,
      animTick: t,
      dir: s.renDir,
      label: 'Ren',
      badge: s.isSliding ? 'SLIDING ⏬' : s.isAirborne ? 'VAULTING ⏫' : '★ YOU',
    });

    // Draw Guard Officer Bruce in background
    drawPixelCharacter({
      ctx,
      x: 100,
      y: 220,
      type: 'guard',
      action: 'idle',
      animTick: t,
      dir: s.laserAlarmTriggered ? 'right' : 'left',
      label: s.laserAlarmTriggered ? 'Bruce (ALERT!)' : 'Officer Bruce',
    });

    // Flashlight beam from guard
    if (s.laserAlarmTriggered) {
      ctx.fillStyle = 'rgba(239, 68, 68, 0.25)';
      ctx.beginPath();
      ctx.moveTo(115, 235);
      ctx.lineTo(280, 200);
      ctx.lineTo(280, 270);
      ctx.closePath();
      ctx.fill();
    }
  };

  // 2. BICYCLE PUNCTURE SCENE (CONTROLLER: DROP NEEDLES, TAKESHI RIDES & BLOWS TYRE)
  const drawBicyclePunctureScene = (ctx: CanvasRenderingContext2D, s: any, t: number) => {
    // Road & Shed
    ctx.fillStyle = '#334155';
    ctx.fillRect(0, 180, 600, 140);
    ctx.fillStyle = '#64748b';
    ctx.fillRect(0, 180, 600, 4);

    // Drop Zone Target Area
    ctx.strokeStyle = s.needlesPlaced ? '#10b981' : '#f59e0b';
    ctx.setLineDash([4, 4]);
    ctx.strokeRect(210, 240, 80, 30);
    ctx.setLineDash([]);
    ctx.fillStyle = s.needlesPlaced ? '#10b981' : '#f59e0b';
    ctx.font = '8px monospace';
    ctx.fillText(s.needlesPlaced ? '📌 NEEDLES ARMED' : '📌 DROP ZONE [E]', 212, 235);

    // Draw Tailor Needles on road
    if (s.needlesPlaced) {
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 1.5;
      for (let i = 0; i < 6; i++) {
        const nx = 220 + i * 10;
        const ny = 252 + (i % 2 === 0 ? 3 : -3);
        ctx.beginPath();
        ctx.moveTo(nx, ny);
        ctx.lineTo(nx + 6, ny - 6);
        ctx.stroke();
      }
    }

    // Takeshi rides bicycle when needles are placed
    if (s.needlesPlaced && !s.bikePunctured) {
      if (s.actorX > 250) {
        s.actorX -= 3.2;
      } else {
        s.bikePunctured = true;
        s.tyreDeflated = true;
        sounds.playHit();
        sounds.playAlert();
        setStatusMessage('💥 PSSSSHHH! Takeshi\'s racing cycle hit the needles! Front tyre blown flat!');
        setTimeout(() => setEventStage('DIALOGUE'), 1200);
      }
    }

    // Draw Takeshi on Bicycle in Pixel Art
    drawPixelTakeshiOnBike(ctx, s.actorX, 220, s.bikePunctured, t);

    // Draw Ren in Pixel Art
    drawPixelCharacter({
      ctx,
      x: s.renX,
      y: s.renY,
      type: 'ren',
      action: s.renAction,
      animTick: t,
      dir: s.renDir,
      label: 'Ren',
      badge: '★ YOU',
    });
  };

  // Helper to draw Takeshi riding bicycle with spinning spokes
  const drawPixelTakeshiOnBike = (
    ctx: CanvasRenderingContext2D,
    bx: number,
    by: number,
    isPunctured: boolean,
    t: number
  ) => {
    // Wheels (Front & Rear)
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 3;
    // Rear wheel
    ctx.beginPath();
    ctx.arc(bx + 40, by + 40, 16, 0, Math.PI * 2);
    ctx.stroke();
    // Front wheel (deflated flat if punctured)
    ctx.beginPath();
    if (isPunctured) {
      ctx.ellipse(bx - 10, by + 46, 17, 8, 0, 0, Math.PI * 2);
    } else {
      ctx.arc(bx - 10, by + 40, 16, 0, Math.PI * 2);
    }
    ctx.stroke();

    // Bicycle Red Frame
    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(bx + 40, by + 40); // rear hub
    ctx.lineTo(bx + 18, by + 40); // bottom bracket
    ctx.lineTo(bx + 5, by + 22); // seat post
    ctx.lineTo(bx + 40, by + 40);
    ctx.moveTo(bx + 18, by + 40);
    ctx.lineTo(bx - 8, by + 20); // head tube
    ctx.lineTo(bx - 10, by + 40); // fork to front hub
    ctx.moveTo(bx + 5, by + 22);
    ctx.lineTo(bx - 8, by + 20);
    ctx.stroke();

    // Takeshi riding on top (Pixel Art)
    drawPixelCharacter({
      ctx,
      x: bx,
      y: by - 12,
      type: 'takeshi',
      action: 'idle',
      animTick: t,
      dir: 'left',
      label: isPunctured ? 'Takeshi (Flat Tyre!)' : 'Takeshi (Speeding)',
    });

    if (isPunctured) {
      ctx.fillStyle = '#ef4444';
      ctx.font = 'bold 12px monospace';
      ctx.fillText('💥 PSSSSSHHH!', bx - 30, by - 24);
    }
  };

  // 3. GUM IN HAIR SCENE (BRENDA IN PIXEL ART)
  const drawGumInHairScene = (ctx: CanvasRenderingContext2D, s: any, t: number) => {
    // Classroom Floor
    ctx.fillStyle = '#b45309';
    ctx.fillRect(0, 180, 600, 140);
    // Desks
    ctx.fillStyle = '#78350f';
    ctx.fillRect(360, 220, 60, 45);

    // Target interaction area behind Brenda
    ctx.strokeStyle = s.gumAttached ? '#10b981' : '#ec4899';
    ctx.setLineDash([3, 3]);
    ctx.strokeRect(305, 215, 45, 55);
    ctx.setLineDash([]);
    ctx.fillStyle = '#ec4899';
    ctx.font = '8px monospace';
    ctx.fillText('🍬 STICK GUM [E]', 290, 205);

    // Draw Brenda in Pixel Art
    drawPixelCharacter({
      ctx,
      x: 350,
      y: 200,
      type: 'brenda',
      action: 'idle',
      animTick: t,
      dir: 'right',
      label: 'Brenda (Tattletale)',
      hasGum: s.gumAttached,
    });

    // Draw Ren in Pixel Art
    drawPixelCharacter({
      ctx,
      x: s.renX,
      y: s.renY,
      type: 'ren',
      action: s.renAction,
      animTick: t,
      dir: s.renDir,
      label: 'Ren',
      badge: '★ YOU',
    });
  };

  // 4. STEAL SCIENCE PROJECT SCENE
  const drawStealProjectScene = (ctx: CanvasRenderingContext2D, s: any, t: number) => {
    // Locker Hallway
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(0, 180, 600, 140);

    // Metal Lockers
    for (let lx = 40; lx < 560; lx += 60) {
      const isTarget = lx === 340;
      ctx.fillStyle = isTarget ? '#0284c7' : '#334155';
      ctx.fillRect(lx, 140, 50, 120);
      ctx.strokeStyle = '#0f172a';
      ctx.strokeRect(lx, 140, 50, 120);
      ctx.fillStyle = '#ffffff';
      ctx.font = '8px monospace';
      ctx.fillText(isTarget ? '#42 (SOLAR)' : `#${Math.floor(lx / 10)}`, lx + 6, 160);
    }

    // 3D Solar System Diorama
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.arc(365, 195, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#38bdf8';
    ctx.strokeRect(350, 180, 30, 25);

    // Draw Ren
    drawPixelCharacter({
      ctx,
      x: s.renX,
      y: s.renY,
      type: 'ren',
      action: s.renAction,
      animTick: t,
      dir: s.renDir,
      label: 'Ren',
      badge: s.projectSwapped ? 'SWAPPED 🪐' : '★ YOU',
    });
  };

  // 5. FAKE SICKNESS SCENE
  const drawFakeSicknessScene = (ctx: CanvasRenderingContext2D, s: any, t: number) => {
    // Clinic Infirmary
    ctx.fillStyle = '#0f766e';
    ctx.fillRect(0, 180, 600, 140);

    // Bed on left
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(80, 210, 100, 45);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(100, 220, 80, 35); // blanket

    // Table with hot herbal tea cup
    ctx.fillStyle = '#78350f';
    ctx.fillRect(270, 225, 55, 45);
    ctx.fillStyle = '#f97316';
    ctx.fillRect(285, 212, 18, 14); // cup
    // Steam
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.6)';
    ctx.beginPath();
    ctx.moveTo(290, 205);
    ctx.lineTo(292, 192);
    ctx.moveTo(298, 205);
    ctx.lineTo(300, 192);
    ctx.stroke();

    // Thermometer Readout UI
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(250, 150, 120, 28);
    ctx.strokeStyle = s.thermometerTemp >= 102.0 ? '#ef4444' : '#10b981';
    ctx.lineWidth = 2;
    ctx.strokeRect(250, 150, 120, 28);
    ctx.fillStyle = s.thermometerTemp >= 102.0 ? '#ef4444' : '#10b981';
    ctx.font = 'bold 12px monospace';
    ctx.fillText(`🌡️ ${s.thermometerTemp.toFixed(1)}°F`, 262, 168);

    // Draw Ren
    drawPixelCharacter({
      ctx,
      x: s.renX,
      y: s.renY,
      type: 'ren',
      action: s.renAction,
      animTick: t,
      dir: s.renDir,
      label: 'Ren',
      badge: '★ YOU',
    });
  };

  // 6. TUITION CONFESSION SCENE (MAYA & REN IN PIXEL ART)
  const drawTuitionConfessionScene = (ctx: CanvasRenderingContext2D, s: any, t: number) => {
    // Twilight Evening Road
    ctx.fillStyle = '#1e1b4b';
    ctx.fillRect(0, 0, 600, 180);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 180, 600, 140);

    // Glowing Streetlamp
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(380, 240);
    ctx.lineTo(380, 100);
    ctx.lineTo(355, 100);
    ctx.stroke();
    const lampGrad = ctx.createRadialGradient(355, 105, 5, 355, 105, 80);
    lampGrad.addColorStop(0, 'rgba(253, 224, 71, 0.6)');
    lampGrad.addColorStop(1, 'rgba(253, 224, 71, 0)');
    ctx.fillStyle = lampGrad;
    ctx.beginPath();
    ctx.arc(355, 105, 80, 0, Math.PI * 2);
    ctx.fill();

    // Draw Maya in Pixel Art with cute twintails and popsicle
    drawPixelCharacter({
      ctx,
      x: s.actorX,
      y: s.actorY,
      type: 'maya',
      action: 'idle',
      animTick: t,
      dir: 'left',
      label: 'Maya 🍧',
      hasPopsicle: true,
    });

    // Draw Ren in Pixel Art
    drawPixelCharacter({
      ctx,
      x: s.renX,
      y: s.renY,
      type: 'ren',
      action: s.renAction,
      animTick: t,
      dir: s.renDir,
      label: 'Ren 🍦',
      badge: '★ YOU',
      hasPopsicle: true,
    });
  };

  // 7. STEAL LUNCH SCENE
  const drawStealLunchScene = (ctx: CanvasRenderingContext2D, s: any, t: number) => {
    // Canteen
    ctx.fillStyle = '#d97706';
    ctx.fillRect(0, 180, 600, 140);

    // Bench Table
    ctx.fillStyle = '#92400e';
    ctx.fillRect(270, 220, 140, 45);

    // Wagyu Bento Box
    ctx.fillStyle = s.bentoSwapped ? '#475569' : '#dc2626';
    ctx.fillRect(320, 205, 36, 18);
    ctx.fillStyle = '#ffffff';
    ctx.font = '8px monospace';
    ctx.fillText(s.bentoSwapped ? 'EMPTY' : '🍱 WAGYU', 315, 200);

    // Draw Takeshi
    drawPixelCharacter({
      ctx,
      x: 430,
      y: 210,
      type: 'takeshi',
      action: 'idle',
      animTick: t,
      dir: 'left',
      label: 'Takeshi',
    });

    // Draw Ren
    drawPixelCharacter({
      ctx,
      x: s.renX,
      y: s.renY,
      type: 'ren',
      action: s.renAction,
      animTick: t,
      dir: s.renDir,
      label: 'Ren',
      badge: s.bentoSwapped ? 'WAGYU CLAIMED 🥩' : '★ YOU',
    });
  };

  // 8. TEACHER PROPOSAL SCENE
  const drawTeacherProposalScene = (ctx: CanvasRenderingContext2D, s: any, t: number) => {
    // Faculty Office
    ctx.fillStyle = '#3f1d10';
    ctx.fillRect(0, 180, 600, 140);

    // Podium
    ctx.fillStyle = '#78350f';
    ctx.fillRect(330, 200, 60, 55);

    // Love Poem
    if (s.poemPlaced) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(348, 192, 22, 14);
      ctx.fillStyle = '#ef4444';
      ctx.font = '8px monospace';
      ctx.fillText('💌', 352, 202);
    }

    // Draw Mrs. Vance in Pixel Art
    drawPixelCharacter({
      ctx,
      x: 440,
      y: 200,
      type: 'teacher',
      action: 'idle',
      animTick: t,
      dir: 'left',
      label: 'Mrs. Vance',
    });

    // Draw Ren
    drawPixelCharacter({
      ctx,
      x: s.renX,
      y: s.renY,
      type: 'ren',
      action: s.renAction,
      animTick: t,
      dir: s.renDir,
      label: 'Ren',
      badge: '★ YOU',
    });
  };

  // Dialogue choice handler for each event
  const handleSelectDialogueOption = (choiceIdx: number) => {
    sounds.playSelect();
    setEventStage('OUTCOME');

    if (selectedEvent === 'WET_SHOES') {
      setOutcomeMessage('💦 SNEAKER SABOTAGE: Takeshi put on his squelching wet sneakers and slipped flat on the gym floor every sprint! (+20 Rep, Rival Speed Slashed)');
      onUpdateStats({ reputation: Math.min(100, playerStats.reputation + 20), suspicion: Math.min(100, playerStats.suspicion + 8) });
    } else if (selectedEvent === 'HIDE_JERSEY') {
      setOutcomeMessage('🎽 VENT HEIST COMPLETE: Without his #10 Captain Jersey, Takeshi\'s team panicked before kickoff! (+25 Rep, Rival Defense Slashed)');
      onUpdateStats({ reputation: Math.min(100, playerStats.reputation + 25), suspicion: Math.min(100, playerStats.suspicion + 10) });
    } else if (selectedEvent === 'JUMP_WALL') {
      setOutcomeMessage('🏃 PARKOUR ESCAPE LEGEND: You cleanly slid under the security sensor and vaulted the 8-foot wall before guards even blinked! (+25 Agility & Rep)');
      onUpdateStats({ reputation: Math.min(100, playerStats.reputation + 25) });
    } else if (selectedEvent === 'PUNCTURE_CYCLE') {
      if (choiceIdx === 1) {
        setOutcomeMessage('🚴‍♂️ HILARIOUS OUTCOME: Takeshi pushed his flat racing cycle for 4 kilometers along the highway while everyone on the bus laughed! (+15 Rep, +10 Cunning)');
        onUpdateStats({ reputation: Math.min(100, playerStats.reputation + 15), suspicion: Math.min(100, playerStats.suspicion + 8) });
      } else {
        setOutcomeMessage('Takeshi took the local tram instead. He was annoyed, but you escaped without any suspicion.');
      }
    } else if (selectedEvent === 'GUM_HAIR') {
      if (choiceIdx === 1) {
        setOutcomeMessage('🍬 CHAOTIC OUTCOME: Brenda spent 30 minutes in the nurse office with ice cubes in her hair! She stopped tattling on everyone! (+20 Street Rep)');
        onUpdateStats({ reputation: Math.min(100, playerStats.reputation + 20), suspicion: Math.min(100, playerStats.suspicion + 15) });
      } else {
        setOutcomeMessage('You secretly cleaned up the wrapper. Brenda suspected the person behind her!');
      }
    } else if (selectedEvent === 'STEAL_PROJECT') {
      if (choiceIdx === 1) {
        setOutcomeMessage('🪐 ACADEMIC TRIUMPH: The Science Fair judges awarded you 1st Prize for the 3D Solar System diorama! (+25 Knowledge, +20 Academic Score)');
        onUpdateStats({ knowledge: Math.min(100, playerStats.knowledge + 25), academicScore: Math.min(100, playerStats.academicScore + 20) });
      } else {
        setOutcomeMessage('You returned the project after taking photos of the circuit board for your own exam notes.');
      }
    } else if (selectedEvent === 'FAKE_SICKNESS') {
      setOutcomeMessage('🏥 MEDICAL LEAVE GRANTED: Nurse stamped a 2-day home rest permit! Full HP & SP restored!');
      onUpdateStats({ hp: playerStats.maxHp, sp: playerStats.maxSp, stress: 0 });
    } else if (selectedEvent === 'TUITION_CONFESSION') {
      if (choiceIdx === 1) {
        setOutcomeMessage('💕 SWEET HEARTWARMING OUTCOME: Maya blushed, held your hand, and promised to study together every evening! (+30 Vibe Match, +20 Morale)');
        onUpdateStats({ reputation: Math.min(100, playerStats.reputation + 20), stress: 0 });
      } else {
        setOutcomeMessage('Maya laughed happily and shared her strawberry popsicle: "Best friends forever, Ren!"');
      }
    } else if (selectedEvent === 'STEAL_LUNCH') {
      setOutcomeMessage('🍱 GOURMET FEAST: You ate prime Wagyu beef bento while Takeshi opened an empty box with a growling stomach! (+35 HP, +15 Morale)');
      onUpdateStats({ hp: Math.min(playerStats.maxHp, playerStats.hp + 35) });
    } else if (selectedEvent === 'TEACHER_PROPOSAL') {
      setOutcomeMessage('💌 LEGENDARY TROUBLEMAKER: Mrs. Vance read the sonnet aloud with blushing cheeks and gave the row extra grammar homework! (+30 Audacious Rep)');
      onUpdateStats({ reputation: Math.min(100, playerStats.reputation + 25), suspicion: Math.min(100, playerStats.suspicion + 12) });
    }
  };

  return (
    <div className="relative w-full max-w-4xl mx-auto bg-slate-950 border-4 border-amber-500 rounded-xl shadow-[0_0_35px_rgba(245,158,11,0.3)] overflow-hidden font-sans select-none flex flex-col">
      {/* Top Bar */}
      <div className="bg-gradient-to-r from-amber-950 via-slate-900 to-slate-950 px-4 py-2.5 border-b-2 border-amber-500/80 flex items-center justify-between flex-wrap gap-2">
        <div className="flex items-center gap-2.5">
          <span className="bg-amber-600 text-slate-950 font-pixel text-xs px-2.5 py-0.5 rounded font-bold shadow">
            CAMPUS PRANKS & ESCAPES
          </span>
          <span className="text-amber-200 font-pixel text-xs">
            16-Bit Pixel Art • Real Controller & Shortcuts • Manual Jump & Slide
          </span>
        </div>
        <button
          onClick={onClose}
          className="w-7 h-7 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-pixel text-xs cursor-pointer flex items-center justify-center border border-slate-600"
        >
          ✕
        </button>
      </div>

      {/* Events Selector Tabs */}
      <div className="bg-slate-900/90 border-b border-slate-800 p-2 flex overflow-x-auto gap-1.5 scrollbar-thin">
        {EVENTS_LIST.map((ev) => (
          <button
            key={ev.id}
            onClick={() => {
              sounds.playSelect();
              setSelectedEvent(ev.id);
              setEventStage('READY');
              setOutcomeMessage(null);
            }}
            className={`px-3 py-1.5 rounded text-xs font-pixel whitespace-nowrap transition-all flex items-center gap-1.5 cursor-pointer ${
              selectedEvent === ev.id
                ? 'bg-amber-600 text-slate-950 font-bold shadow border border-amber-300'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700 border border-slate-700'
            }`}
          >
            <span>{ev.icon}</span>
            <span>{ev.title.split(' ')[0]}</span>
          </button>
        ))}
      </div>

      {/* Main Animated Event Canvas */}
      <div className="relative w-full h-[320px] bg-slate-950 flex items-center justify-center overflow-hidden">
        <canvas
          ref={canvasRef}
          width={600}
          height={320}
          className="w-full h-full object-contain pixelated"
        />

        {/* Ready Overlay */}
        {eventStage === 'READY' && (
          <div className="absolute inset-0 bg-black/65 backdrop-blur-xs flex flex-col items-center justify-center p-4 text-center">
            <div className="text-4xl mb-2">{eventConfig.icon}</div>
            <div className="font-pixel text-base text-amber-300 mb-1">{eventConfig.title}</div>
            <p className="text-xs font-mono text-slate-200 max-w-md mb-2">{eventConfig.description}</p>
            <div className="bg-slate-900 border border-amber-500/50 px-3 py-1.5 rounded text-[11px] font-mono text-amber-200 mb-4">
              🎮 {eventConfig.controlsTip}
            </div>
            <button
              onClick={handleStartEvent}
              className="px-6 py-2.5 bg-amber-600 hover:bg-amber-500 active:scale-95 text-slate-950 font-pixel text-xs rounded-lg border-2 border-amber-300 shadow-2xl cursor-pointer font-bold animate-pulse"
            >
              ▶ TAKE CONTROL & PLAY
            </button>
          </div>
        )}

        {/* Interactive Dialogue Choice Overlay */}
        {eventStage === 'DIALOGUE' && (
          <div className="absolute inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="w-full max-w-md bg-slate-900 border-3 border-amber-500 rounded-xl p-4 shadow-2xl flex flex-col gap-3 animate-fade-in">
              <div className="font-pixel text-xs text-amber-300 flex items-center gap-2 border-b border-slate-700 pb-2">
                <span>💬</span> PRANK RESOLUTION: {eventConfig.title}
              </div>

              {selectedEvent === 'JUMP_WALL' && (
                <>
                  <p className="text-xs text-slate-200 font-mono">
                    You made it cleanly over the campus wall! Where will you head for freedom?
                  </p>
                  <button
                    onClick={() => handleSelectDialogueOption(1)}
                    className="p-2.5 bg-slate-800 hover:bg-amber-950/80 border border-slate-700 hover:border-amber-400 rounded text-left text-xs font-mono text-amber-200 cursor-pointer"
                  >
                    1. Dash to the corner arcade and eat ramen while skipping the boring lecture!
                  </button>
                  <button
                    onClick={() => handleSelectDialogueOption(2)}
                    className="p-2.5 bg-slate-800 hover:bg-amber-950/80 border border-slate-700 hover:border-amber-400 rounded text-left text-xs font-mono text-slate-300 cursor-pointer"
                  >
                    2. Meet Maya at the library garden for secret exam study notes
                  </button>
                </>
              )}

              {selectedEvent === 'PUNCTURE_CYCLE' && (
                <>
                  <p className="text-xs text-slate-200 font-mono">
                    Takeshi's bicycle hit the tailor needles! The front tyre blew out flat! What is your follow-up move?
                  </p>
                  <button
                    onClick={() => handleSelectDialogueOption(1)}
                    className="p-2.5 bg-slate-800 hover:bg-amber-950/80 border border-slate-700 hover:border-amber-400 rounded text-left text-xs font-mono text-amber-200 cursor-pointer"
                  >
                    1. Snicker and record a video on phone as he pushes it home
                  </button>
                  <button
                    onClick={() => handleSelectDialogueOption(2)}
                    className="p-2.5 bg-slate-800 hover:bg-amber-950/80 border border-slate-700 hover:border-amber-400 rounded text-left text-xs font-mono text-slate-300 cursor-pointer"
                  >
                    2. Slip away into the library quietly without leaving traces
                  </button>
                </>
              )}

              {selectedEvent === 'GUM_HAIR' && (
                <>
                  <p className="text-xs text-slate-200 font-mono">
                    Pink bubblegum is firmly stuck in Brenda's hair! How do you handle the class reaction?
                  </p>
                  <button
                    onClick={() => handleSelectDialogueOption(1)}
                    className="p-2.5 bg-slate-800 hover:bg-amber-950/80 border border-slate-700 hover:border-amber-400 rounded text-left text-xs font-mono text-amber-200 cursor-pointer"
                  >
                    1. Act surprised and point at the window: "Maybe a pigeon dropped it!"
                  </button>
                  <button
                    onClick={() => handleSelectDialogueOption(2)}
                    className="p-2.5 bg-slate-800 hover:bg-amber-950/80 border border-slate-700 hover:border-amber-400 rounded text-left text-xs font-mono text-slate-300 cursor-pointer"
                  >
                    2. Put your head down and solve calculus equations intently
                  </button>
                </>
              )}

              {selectedEvent === 'STEAL_PROJECT' && (
                <>
                  <p className="text-xs text-slate-200 font-mono">
                    You have the 3D Solar System diorama in hand. How do you submit it?
                  </p>
                  <button
                    onClick={() => handleSelectDialogueOption(1)}
                    className="p-2.5 bg-slate-800 hover:bg-amber-950/80 border border-slate-700 hover:border-amber-400 rounded text-left text-xs font-mono text-amber-200 cursor-pointer"
                  >
                    1. Present it to the judges with a grand speech on orbital mechanics
                  </button>
                  <button
                    onClick={() => handleSelectDialogueOption(2)}
                    className="p-2.5 bg-slate-800 hover:bg-amber-950/80 border border-slate-700 hover:border-amber-400 rounded text-left text-xs font-mono text-slate-300 cursor-pointer"
                  >
                    2. Copy the formula notes and return it anonymously
                  </button>
                </>
              )}

              {selectedEvent === 'TUITION_CONFESSION' && (
                <>
                  <p className="text-xs text-slate-200 font-mono">
                    Under the golden streetlamp, Maya smiles holding her popsicle: "What did you want to tell me, Ren?"
                  </p>
                  <button
                    onClick={() => handleSelectDialogueOption(1)}
                    className="p-2.5 bg-slate-800 hover:bg-amber-950/80 border border-slate-700 hover:border-amber-400 rounded text-left text-xs font-mono text-pink-300 cursor-pointer"
                  >
                    1. "I want you by my side through everything... I really like you, Maya."
                  </button>
                  <button
                    onClick={() => handleSelectDialogueOption(2)}
                    className="p-2.5 bg-slate-800 hover:bg-amber-950/80 border border-slate-700 hover:border-amber-400 rounded text-left text-xs font-mono text-slate-300 cursor-pointer"
                  >
                    2. "Thanks for being the best study partner in the world."
                  </button>
                </>
              )}

              {!['JUMP_WALL', 'PUNCTURE_CYCLE', 'GUM_HAIR', 'STEAL_PROJECT', 'TUITION_CONFESSION'].includes(selectedEvent) && (
                <>
                  <p className="text-xs text-slate-200 font-mono">
                    Execute the climax of this daring student event:
                  </p>
                  <button
                    onClick={() => handleSelectDialogueOption(1)}
                    className="p-2.5 bg-slate-800 hover:bg-amber-950/80 border border-slate-700 hover:border-amber-400 rounded text-left text-xs font-mono text-amber-200 cursor-pointer"
                  >
                    1. Commit to the prank with 100% theatrical confidence!
                  </button>
                  <button
                    onClick={() => handleSelectDialogueOption(2)}
                    className="p-2.5 bg-slate-800 hover:bg-amber-950/80 border border-slate-700 hover:border-amber-400 rounded text-left text-xs font-mono text-slate-300 cursor-pointer"
                  >
                    2. Execute subtly to leave no evidence behind
                  </button>
                </>
              )}
            </div>
          </div>
        )}

        {/* Outcome Display */}
        {eventStage === 'OUTCOME' && outcomeMessage && (
          <div className="absolute inset-0 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="w-full max-w-md bg-slate-900 border-4 border-emerald-500 rounded-xl p-5 shadow-2xl flex flex-col gap-3 text-center animate-fade-in">
              <div className="text-4xl">🎉</div>
              <div className="font-pixel text-base text-emerald-300">PRANK ACCOMPLISHED!</div>
              <p className="text-xs font-mono text-slate-200 leading-relaxed bg-slate-950 p-3 rounded border border-emerald-800/60">
                {outcomeMessage}
              </p>
              <button
                onClick={() => setEventStage('READY')}
                className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 active:scale-95 text-white font-pixel text-xs rounded border border-emerald-300 cursor-pointer font-bold"
              >
                RETURN TO PRANKS MENU ▶
              </button>
            </div>
          </div>
        )}
      </div>

      {/* TACTILE ON-SCREEN CONTROLLER BAR (WORKING BUTTONS WITH SHORTCUT KEYS) */}
      <div className="bg-slate-900 px-3 py-2.5 border-t-2 border-slate-800 flex flex-wrap items-center justify-between gap-2">
        {/* Directional Pad */}
        <div className="flex items-center gap-1.5">
          <button
            onMouseDown={() => { stateRef.current.keys.left = true; }}
            onMouseUp={() => { stateRef.current.keys.left = false; }}
            onTouchStart={() => { stateRef.current.keys.left = true; }}
            onTouchEnd={() => { stateRef.current.keys.left = false; }}
            disabled={eventStage !== 'PLAYING'}
            className="px-3 py-2 bg-slate-800 hover:bg-slate-700 active:bg-amber-600 disabled:opacity-40 text-slate-100 font-pixel text-xs rounded border border-slate-600 shadow cursor-pointer flex items-center gap-1"
          >
            <span>◀</span>
            <span className="text-[10px] text-amber-300 font-mono">[A/←]</span>
          </button>
          <button
            onMouseDown={() => { stateRef.current.keys.right = true; }}
            onMouseUp={() => { stateRef.current.keys.right = false; }}
            onTouchStart={() => { stateRef.current.keys.right = true; }}
            onTouchEnd={() => { stateRef.current.keys.right = false; }}
            disabled={eventStage !== 'PLAYING'}
            className="px-3 py-2 bg-slate-800 hover:bg-slate-700 active:bg-amber-600 disabled:opacity-40 text-slate-100 font-pixel text-xs rounded border border-slate-600 shadow cursor-pointer flex items-center gap-1"
          >
            <span>▶</span>
            <span className="text-[10px] text-amber-300 font-mono">[D/→]</span>
          </button>
        </div>

        {/* Action Controls: Jump Option, Slide Option, Prank Action */}
        <div className="flex items-center gap-1.5 flex-wrap">
          {/* Jump Option Button */}
          <button
            onClick={handleTriggerJump}
            disabled={eventStage !== 'PLAYING'}
            className="px-3 py-2 bg-sky-700 hover:bg-sky-600 active:scale-95 disabled:opacity-40 text-white font-pixel text-xs rounded border border-sky-400 shadow cursor-pointer flex items-center gap-1.5"
          >
            <span>⬆ JUMP OPTION</span>
            <span className="text-[9px] bg-sky-950 text-sky-200 px-1.5 py-0.5 rounded font-mono font-bold">[SPACE / W]</span>
          </button>

          {/* Slide Option Button */}
          <button
            onClick={handleTriggerSlide}
            disabled={eventStage !== 'PLAYING'}
            className="px-3 py-2 bg-indigo-700 hover:bg-indigo-600 active:scale-95 disabled:opacity-40 text-white font-pixel text-xs rounded border border-indigo-400 shadow cursor-pointer flex items-center gap-1.5"
          >
            <span>⬇ SLIDE OPTION</span>
            <span className="text-[9px] bg-indigo-950 text-indigo-200 px-1.5 py-0.5 rounded font-mono font-bold">[S / DOWN / C]</span>
          </button>

          {/* Execute Prank Action Button */}
          <button
            onClick={handleTriggerAction}
            disabled={eventStage !== 'PLAYING'}
            className="px-3.5 py-2 bg-amber-600 hover:bg-amber-500 active:scale-95 disabled:opacity-40 text-slate-950 font-pixel text-xs rounded border border-amber-300 shadow font-bold cursor-pointer flex items-center gap-1.5"
          >
            <span>★ PRANK ACTION</span>
            <span className="text-[9px] bg-amber-900 text-amber-100 px-1.5 py-0.5 rounded font-mono">[E / ENTER]</span>
          </button>
        </div>
      </div>

      {/* Status Live Feed */}
      <div className="bg-slate-950 px-4 py-2 border-t border-slate-800 flex items-center justify-between text-xs font-mono">
        <span className="text-amber-300 flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping"></span>
          <span>{statusMessage}</span>
        </span>
        <span className="text-slate-400 text-[10px]">
          {eventConfig.controlsTip}
        </span>
      </div>
    </div>
  );
};
