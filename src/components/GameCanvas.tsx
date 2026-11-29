import React, { useRef, useEffect, useState } from 'react';
import { LocationId, NPC, PlayerStats } from '../types/game';
import { INITIAL_STUDENT_NPCS } from '../data/storyData';
import { sounds } from '../utils/audio';

interface GameCanvasProps {
  location: LocationId;
  playerStats: PlayerStats;
  onInteractNPC: (npc: NPC) => void;
  onInteractObject: (objectId: string) => void;
  onTriggerChalkTask?: () => void;
  onTriggerExam?: () => void;
  onTriggerBattle?: () => void;
  onEscapeWallJump?: () => void;
  onLocationChange?: (newLoc: LocationId) => void;
}

const TILE_SIZE = 40;
const MAP_COLS = 20;
const MAP_ROWS = 15;

type TeacherState = 'WRITING_BOARD' | 'TURNING' | 'SURVEYING' | 'PACING' | 'POINTING';

export const GameCanvas: React.FC<GameCanvasProps> = ({
  location,
  playerStats,
  onInteractNPC,
  onInteractObject,
  onTriggerChalkTask,
  onTriggerExam,
  onTriggerBattle,
  onEscapeWallJump,
  onLocationChange,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Player state
  const [playerX, setPlayerX] = useState(location === 'CLASSROOM' ? 6 : 9);
  const [playerY, setPlayerY] = useState(location === 'CLASSROOM' ? 7 : 7);
  const [direction, setDirection] = useState<'up' | 'down' | 'left' | 'right'>('down');
  const [isWalking, setIsWalking] = useState(false);
  const [isRunning, setIsRunning] = useState(false);
  const [isSeated, setIsSeated] = useState(false);
  const [walkFrame, setWalkFrame] = useState(0);
  const [playerEmote, setPlayerEmote] = useState<'surprised' | 'nervous' | 'idea' | null>(null);

  // Teacher AI Animation State
  const [teacherState, setTeacherState] = useState<TeacherState>('WRITING_BOARD');
  const [teacherX, setTeacherX] = useState(7);
  const [teacherDir, setTeacherDir] = useState<'left' | 'right'>('right');
  const [teacherAlert, setTeacherAlert] = useState(false);

  // Guard patrol state (for GATE / COURTYARD)
  const [guardPos, setGuardPos] = useState({ x: 3, y: 11, dir: 'right' as 'left' | 'right' });
  const [guardState, setGuardState] = useState<'PATROL' | 'CHASE'>('PATROL');
  const [guardAlert, setGuardAlert] = useState(false);
  const [isCaughtByGuard, setIsCaughtByGuard] = useState(false);
  const [guardChitDistracted, setGuardChitDistracted] = useState(false);

  // Nearby prompt message
  const [nearbyPrompt, setNearbyPrompt] = useState<string | null>(null);
  const [activeNearbyAction, setActiveNearbyAction] = useState<(() => void) | null>(null);

  // Animation ticks
  const animTickRef = useRef(0);
  const keysPressed = useRef<{ [key: string]: boolean }>({});

  // Reset player position when location changes
  useEffect(() => {
    setIsSeated(false);
    if (location === 'CLASSROOM') {
      setPlayerX(6);
      setPlayerY(7);
      setDirection('up');
    } else if (location === 'HALLWAY') {
      setPlayerX(4);
      setPlayerY(7);
      setDirection('right');
    } else if (location === 'PLAYGROUND') {
      setPlayerX(5);
      setPlayerY(8);
      setDirection('right');
    } else if (location === 'GATE') {
      setPlayerX(3);
      setPlayerY(5);
      setDirection('down');
    } else {
      setPlayerX(8);
      setPlayerY(8);
      setDirection('down');
    }
  }, [location]);

  // Teacher dynamic classroom behavior loop
  useEffect(() => {
    if (location !== 'CLASSROOM') return;

    const teacherTimer = setInterval(() => {
      setTeacherState((current) => {
        if (current === 'WRITING_BOARD') {
          // Finish writing and turn around to inspect
          return Math.random() > 0.4 ? 'TURNING' : 'WRITING_BOARD';
        } else if (current === 'TURNING') {
          return 'SURVEYING';
        } else if (current === 'SURVEYING') {
          return Math.random() > 0.5 ? 'PACING' : 'WRITING_BOARD';
        } else if (current === 'PACING') {
          return 'WRITING_BOARD';
        } else {
          return 'WRITING_BOARD';
        }
      });
    }, 3200);

    return () => clearInterval(teacherTimer);
  }, [location]);

  // Teacher pacing movement
  useEffect(() => {
    if (location !== 'CLASSROOM' || teacherState !== 'PACING') return;

    const paceTimer = setInterval(() => {
      setTeacherX((prev) => {
        if (teacherDir === 'right') {
          if (prev >= 9) {
            setTeacherDir('left');
            return 8;
          }
          return prev + 1;
        } else {
          if (prev <= 5) {
            setTeacherDir('right');
            return 6;
          }
          return prev - 1;
        }
      });
    }, 600);

    return () => clearInterval(paceTimer);
  }, [location, teacherState, teacherDir]);

  // Teacher alert check: if player moves around freely while teacher is surveying
  useEffect(() => {
    if (location !== 'CLASSROOM') return;

    if (teacherState === 'SURVEYING' && isWalking && (playerX !== 6 || playerY !== 7)) {
      setTeacherAlert(true);
      setTeacherState('POINTING');
      sounds.playAlert();
      setPlayerEmote('nervous');
      setNearbyPrompt('Mrs. Vance is watching you closely! Return to your seat or freeze!');

      const timeout = setTimeout(() => {
        setTeacherAlert(false);
        setPlayerEmote(null);
      }, 2500);
      return () => clearTimeout(timeout);
    }
  }, [teacherState, isWalking, playerX, playerY, location]);

  // Guard patrol and active chase loop in GATE location
  useEffect(() => {
    if (location !== 'GATE' || isCaughtByGuard) return;

    if (guardState === 'PATROL') {
      const patrolTimer = setInterval(() => {
        setGuardPos((prev) => {
          let newX = prev.x + (prev.dir === 'right' ? 1 : -1);
          let newDir = prev.dir;
          if (newX >= 15) {
            newX = 15;
            newDir = 'left';
          } else if (newX <= 3) {
            newX = 3;
            newDir = 'right';
          }
          return { x: newX, y: 11, dir: newDir };
        });
      }, 750);
      return () => clearInterval(patrolTimer);
    } else if (guardState === 'CHASE' && !guardChitDistracted) {
      // Active chase loop: Officer Bruce runs behind the player!
      const chaseTimer = setInterval(() => {
        setGuardPos((prev) => {
          const dx = Math.sign(playerX - prev.x);
          const dy = Math.sign(playerY - prev.y);
          const nextX = prev.x + dx;
          const nextY = prev.y + dy;
          const nextDir = dx >= 0 ? 'right' : 'left';

          // Check if guard caught player
          if (Math.hypot(nextX - playerX, nextY - playerY) <= 1.2) {
            sounds.playBuzzer();
            sounds.playHit();
            setIsCaughtByGuard(true);
          }

          return { x: nextX, y: nextY, dir: nextDir };
        });
      }, 420);

      return () => clearInterval(chaseTimer);
    }
  }, [location, guardState, isCaughtByGuard, guardChitDistracted, playerX, playerY]);

  // Check guard vision detection in GATE
  useEffect(() => {
    if (location !== 'GATE' || isCaughtByGuard || guardChitDistracted) return;

    const inGuardLine =
      playerY >= 8 &&
      playerY <= 13 &&
      ((guardPos.dir === 'right' && playerX >= guardPos.x && playerX <= guardPos.x + 6) ||
        (guardPos.dir === 'left' && playerX <= guardPos.x && playerX >= guardPos.x - 6));

    if (inGuardLine && guardState === 'PATROL') {
      sounds.playAlert();
      setGuardAlert(true);
      setGuardState('CHASE');
      setPlayerEmote('surprised');
      setNearbyPrompt('⚠️ OFFICER BRUCE SPOTTED YOU! HE IS RUNNING BEHIND YOU! SPRINT [HOLD SHIFT]!');
    }
  }, [playerX, playerY, guardPos, location, guardState, isCaughtByGuard, guardChitDistracted]);

  // Keyboard controls
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (['INPUT', 'TEXTAREA'].includes((e.target as HTMLElement).tagName)) return;
      keysPressed.current[e.key.toLowerCase()] = true;
      keysPressed.current[e.code] = true;

      // Sprint toggle with Shift
      if (e.shiftKey) {
        setIsRunning(true);
      }

      // Interaction key [E] or [Space] or [Enter]
      if (e.key === 'e' || e.key === 'E' || e.code === 'Space' || e.key === 'Enter') {
        if (activeNearbyAction) {
          e.preventDefault();
          sounds.playSelect();
          activeNearbyAction();
        } else if (location === 'CLASSROOM' && playerX === 6 && playerY === 7) {
          // Toggle sit/stand at player's desk
          e.preventDefault();
          setIsSeated((s) => !s);
          sounds.playSelect();
        }
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      keysPressed.current[e.key.toLowerCase()] = false;
      keysPressed.current[e.code] = false;
      if (!e.shiftKey) {
        setIsRunning(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [activeNearbyAction, location, playerX, playerY]);

  // Collision map checker
  const isSolidTile = (gx: number, gy: number): boolean => {
    if (gx < 1 || gx >= MAP_COLS - 1 || gy < 1 || gy >= MAP_ROWS - 1) return true;

    if (location === 'CLASSROOM') {
      // Teacher podium area at top
      if (gy <= 2 && gx >= 4 && gx <= 10) return true;
      // Other student desks grid (columns 4, 8, 10 at rows 3, 5, 7, 9; desk at 6,3 and 6,5)
      if ([4, 8, 10].includes(gx) && [3, 5, 7, 9].includes(gy)) return true;
      if (gx === 6 && [3, 5, 9].includes(gy)) return true;
      // Allow standing at (6, 7) which is player's own assigned desk
    } else if (location === 'HALLWAY') {
      if (gy <= 2) return true; // Locker wall
    } else if (location === 'LIBRARY') {
      if (gy <= 2 && gx >= 3 && gx <= 16) return true; // Bookshelf wall
      if (gy >= 6 && gy <= 7 && gx >= 5 && gx <= 14) return true; // Central reading tables
    } else if (location === 'GATE') {
      // Stone perimeter wall at row 13 except breach at x=14
      if (gy === 13 && gx !== 14) return true;
    }
    return false;
  };

  // Main game loop
  useEffect(() => {
    let animId: number;
    let stepCooldown = 0;

    const gameLoop = () => {
      animTickRef.current++;
      stepCooldown++;
      const keys = keysPressed.current;

      let dx = 0;
      let dy = 0;
      let newDir = direction;

      if (!isSeated) {
        if (keys['w'] || keys['arrowup']) {
          dy = -1;
          newDir = 'up';
        } else if (keys['s'] || keys['arrowdown']) {
          dy = 1;
          newDir = 'down';
        } else if (keys['a'] || keys['arrowleft']) {
          dx = -1;
          newDir = 'left';
        } else if (keys['d'] || keys['arrowright']) {
          dx = 1;
          newDir = 'right';
        }
      }

      const speedThreshold = isRunning ? 4 : 6;

      if (dx !== 0 || dy !== 0) {
        setDirection(newDir);
        setIsWalking(true);

        if (stepCooldown % speedThreshold === 0) {
          setWalkFrame((f) => (f + 1) % 4);
          const targetX = playerX + dx;
          const targetY = playerY + dy;

          if (!isSolidTile(targetX, targetY)) {
            setPlayerX(targetX);
            setPlayerY(targetY);
          }
        }
      } else {
        setIsWalking(false);
      }

      checkProximity();
      drawCanvas();

      animId = requestAnimationFrame(gameLoop);
    };

    animId = requestAnimationFrame(gameLoop);
    return () => cancelAnimationFrame(animId);
  }, [
    playerX,
    playerY,
    direction,
    isWalking,
    isRunning,
    isSeated,
    walkFrame,
    location,
    teacherState,
    teacherX,
    guardPos,
    guardAlert,
    playerEmote,
  ]);

  const checkProximity = () => {
    if (location === 'CLASSROOM') {
      // Near teacher podium
      if (playerY <= 3 && Math.abs(playerX - teacherX) <= 1) {
        setNearbyPrompt('[E] Talk to Mrs. Vance');
        setActiveNearbyAction(() => () => {
          const teacher = INITIAL_STUDENT_NPCS.find((n) => n.role === 'teacher');
          if (teacher) onInteractNPC(teacher);
        });
        return;
      }
      // Near front blackboard
      if (playerY <= 3 && playerX >= 4 && playerX <= 10) {
        setNearbyPrompt('[E] Aim & Throw Chalk at Blackboard!');
        setActiveNearbyAction(() => () => {
          if (onTriggerChalkTask) onTriggerChalkTask();
        });
        return;
      }
      // Near classroom exit door (bottom right)
      if (playerX >= 17 && playerY >= 12) {
        setNearbyPrompt('[E] Slip out to Hallway');
        setActiveNearbyAction(() => () => {
          if (onLocationChange) onLocationChange('HALLWAY');
        });
        return;
      }
      // At player's desk (6, 7)
      if (playerX === 6 && playerY === 7) {
        setNearbyPrompt(isSeated ? '[E] Stand Up' : '[E] Sit at Desk (Study)');
        setActiveNearbyAction(() => () => {
          setIsSeated((s) => !s);
        });
        return;
      }
      // Near classmate Maya (4, 3)
      if (Math.hypot(playerX - 4, playerY - 3) <= 1.5) {
        setNearbyPrompt('[E] Talk to Maya (Recruit)');
        setActiveNearbyAction(() => () => {
          const maya = INITIAL_STUDENT_NPCS.find((n) => n.name === 'Maya');
          if (maya) onInteractNPC(maya);
        });
        return;
      }
      // Near classmate Kenji (6, 3)
      if (Math.hypot(playerX - 6, playerY - 3) <= 1.5) {
        setNearbyPrompt('[E] Talk to Kenji (Recruit)');
        setActiveNearbyAction(() => () => {
          const kenji = INITIAL_STUDENT_NPCS.find((n) => n.name === 'Kenji');
          if (kenji) onInteractNPC(kenji);
        });
        return;
      }
      // Near rival Takeshi (4, 5)
      if (Math.hypot(playerX - 4, playerY - 5) <= 1.5) {
        setNearbyPrompt('[E] Confront Takeshi');
        setActiveNearbyAction(() => () => {
          const takeshi = INITIAL_STUDENT_NPCS.find((n) => n.name === 'Takeshi');
          if (takeshi) onInteractNPC(takeshi);
        });
        return;
      }
      // Near Daiki (6, 5)
      if (Math.hypot(playerX - 6, playerY - 5) <= 1.5) {
        setNearbyPrompt('[E] Talk to Daiki (Recruit)');
        setActiveNearbyAction(() => () => {
          const daiki = INITIAL_STUDENT_NPCS.find((n) => n.name === 'Daiki');
          if (daiki) onInteractNPC(daiki);
        });
        return;
      }
      // Near Leo (8, 7)
      if (Math.hypot(playerX - 8, playerY - 7) <= 1.5) {
        setNearbyPrompt('[E] Talk to Leo (Recruit)');
        setActiveNearbyAction(() => () => {
          const leo = INITIAL_STUDENT_NPCS.find((n) => n.name === 'Leo');
          if (leo) onInteractNPC(leo);
        });
        return;
      }
      // Near Sora (6, 9)
      if (Math.hypot(playerX - 6, playerY - 9) <= 1.5) {
        setNearbyPrompt('[E] Talk to Sora (Recruit)');
        setActiveNearbyAction(() => () => {
          const sora = INITIAL_STUDENT_NPCS.find((n) => n.name === 'Sora');
          if (sora) onInteractNPC(sora);
        });
        return;
      }
    } else if (location === 'HALLWAY') {
      // Locker #42
      if (playerY <= 3 && Math.abs(playerX - 7) <= 1) {
        setNearbyPrompt('[E] Inspect Locker #42 (Muddy Prints!)');
        setActiveNearbyAction(() => () => {
          onInteractObject('locker_42');
        });
        return;
      }
      // Door to Library Archive (x=10, y<=3)
      if (playerY <= 3 && Math.abs(playerX - 10) <= 1) {
        setNearbyPrompt('[E] Enter Library Archive (Bookshelf Cipher)');
        setActiveNearbyAction(() => () => {
          if (onLocationChange) onLocationChange('LIBRARY');
        });
        return;
      }
      // Science Wing Chemical Cabinet (Grade 5 Task) (x=14, y<=3)
      if (playerY <= 3 && Math.abs(playerX - 14) <= 1) {
        setNearbyPrompt('[E] Infiltrate Chemistry Cabinet (Grade 5 Story Task)');
        setActiveNearbyAction(() => () => {
          onInteractObject('science_chem_cabinet');
        });
        return;
      }
      // Door to Classroom
      if (playerY <= 3 && playerX <= 3) {
        setNearbyPrompt('[E] Return to Classroom 1-1');
        setActiveNearbyAction(() => () => {
          if (onLocationChange) onLocationChange('CLASSROOM');
        });
        return;
      }
      // Door to Playground
      if (playerX >= 17) {
        setNearbyPrompt('[E] Exit to Playground');
        setActiveNearbyAction(() => () => {
          if (onLocationChange) onLocationChange('PLAYGROUND');
        });
        return;
      }
      // Door to Gate
      if (playerX <= 2 && playerY >= 10) {
        setNearbyPrompt('[E] Head to School Gate');
        setActiveNearbyAction(() => () => {
          if (onLocationChange) onLocationChange('GATE');
        });
        return;
      }
    } else if (location === 'LIBRARY') {
      // Bookshelf #7 (Grade 4 Task: Blueprint Cipher) at x=10, y<=4
      if (playerY <= 4 && Math.abs(playerX - 10) <= 1) {
        setNearbyPrompt('[E] Decipher Bookshelf #7 (Grade 4 Story Task: Blueprint)');
        setActiveNearbyAction(() => () => {
          onInteractObject('library_shelf_7');
        });
        return;
      }
      // Return to Hallway
      if (playerX <= 3 && playerY >= 11) {
        setNearbyPrompt('[E] Return to Hallway');
        setActiveNearbyAction(() => () => {
          if (onLocationChange) onLocationChange('HALLWAY');
        });
        return;
      }
    } else if (location === 'PLAYGROUND') {
      // Bleachers
      if (playerX >= 13 && playerY >= 8) {
        setNearbyPrompt('[E] Challenge Rival Squad behind Bleachers!');
        setActiveNearbyAction(() => () => {
          if (onTriggerBattle) onTriggerBattle();
        });
        return;
      }
      // Cafeteria Picnic Tables (Grade 7 Task: Food Fight Riot) at x=6 to 9, y>=10
      if (playerX >= 6 && playerX <= 10 && playerY >= 9) {
        setNearbyPrompt('[E] Confront Takeshi at Cafeteria Tables (Grade 7 Story Task)');
        setActiveNearbyAction(() => () => {
          onInteractObject('cafeteria_tables');
        });
        return;
      }
      // Return to Hallway
      if (playerX <= 2) {
        setNearbyPrompt('[E] Return to Hallway');
        setActiveNearbyAction(() => () => {
          if (onLocationChange) onLocationChange('HALLWAY');
        });
        return;
      }
    } else if (location === 'GATE') {
      // Wall breach
      if (playerX >= 13 && playerX <= 15 && playerY >= 12) {
        setNearbyPrompt('[E] JUMP OVER THE WALL TO ESCAPE!');
        setActiveNearbyAction(() => () => {
          if (onEscapeWallJump) onEscapeWallJump();
        });
        return;
      }
      // Stormy Rooftop Staircase (Grade 9 Task: Rooftop Summit) at x=5 to 7, y<=4
      if (playerY <= 4 && playerX >= 5 && playerX <= 8) {
        setNearbyPrompt('[E] Climb Staircase to Stormy Rooftop (Grade 9 Story Task)');
        setActiveNearbyAction(() => () => {
          onInteractObject('rooftop_staircase');
        });
        return;
      }
      // Return to Hallway
      if (playerY <= 2) {
        setNearbyPrompt('[E] Return to Hallway');
        setActiveNearbyAction(() => () => {
          if (onLocationChange) onLocationChange('HALLWAY');
        });
        return;
      }
    }

    setNearbyPrompt(null);
    setActiveNearbyAction(null);
  };

  // Canvas Drawing
  const drawCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.imageSmoothingEnabled = false;

    // Clear canvas
    ctx.fillStyle = '#0a0f1d';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    if (location === 'CLASSROOM') {
      drawClassroom(ctx);
    } else if (location === 'HALLWAY') {
      drawHallway(ctx);
    } else if (location === 'LIBRARY') {
      drawLibrary(ctx);
    } else if (location === 'PLAYGROUND') {
      drawPlayground(ctx);
    } else if (location === 'GATE') {
      drawGate(ctx);
    }

    // Draw Player Sprite
    drawPlayerSprite(
      ctx,
      playerX * TILE_SIZE,
      playerY * TILE_SIZE,
      direction,
      isWalking,
      isRunning,
      isSeated,
      walkFrame,
      playerEmote
    );
  };

  // 1. Draw Classroom
  const drawClassroom = (ctx: CanvasRenderingContext2D) => {
    const t = animTickRef.current;

    // Hardwood Floor with planks and grain
    ctx.fillStyle = '#b45309';
    ctx.fillRect(0, 0, 800, 600);
    ctx.fillStyle = '#92400e';
    for (let y = 0; y < 600; y += 40) {
      ctx.fillRect(0, y, 800, 1);
    }
    for (let x = 0; x < 800; x += 120) {
      for (let y = 0; y < 600; y += 80) {
        ctx.fillRect(x + ((y / 40) % 2 === 0 ? 0 : 60), y, 1, 40);
      }
    }

    // Sunlight ray streaming through left windows
    const gradient = ctx.createLinearGradient(0, 100, 450, 500);
    gradient.addColorStop(0, 'rgba(254, 240, 138, 0.22)');
    gradient.addColorStop(0.7, 'rgba(254, 240, 138, 0.08)');
    gradient.addColorStop(1, 'rgba(254, 240, 138, 0)');
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.moveTo(30, 100);
    ctx.lineTo(500, 550);
    ctx.lineTo(380, 600);
    ctx.lineTo(30, 450);
    ctx.closePath();
    ctx.fill();

    // Floating classroom dust particles
    for (let i = 0; i < 12; i++) {
      const px = ((i * 65 + t * 0.4) % 400) + 40;
      const py = ((i * 45 + Math.sin(t * 0.05 + i) * 20 + t * 0.2) % 450) + 120;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
      ctx.fillRect(px, py, 2, 2);
    }

    // Front Wall with wood trim
    ctx.fillStyle = '#3f1d10';
    ctx.fillRect(0, 0, 800, 105);
    ctx.fillStyle = '#5c2b18';
    ctx.fillRect(0, 95, 800, 10);

    // Large Chalkboard with wooden frame
    ctx.fillStyle = '#064e3b';
    ctx.fillRect(140, 15, 520, 75);
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#78350f';
    ctx.strokeRect(140, 15, 520, 75);

    // Chalk tray
    ctx.fillStyle = '#b45309';
    ctx.fillRect(150, 86, 500, 6);
    // Pieces of chalk in tray
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(200, 84, 8, 4);
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(215, 84, 8, 4);

    // Blackboard Chalk Writing
    ctx.fillStyle = '#a7f3d0';
    ctx.font = 'bold 11px monospace';
    ctx.fillText("TODAY'S LESSON: SCIENCE · PHOTOSYNTHESIS", 160, 40);
    ctx.font = '10px monospace';
    ctx.fillText("6CO₂ + 6H₂O + Sunlight -> C₆H₁₂O₆ + 6O₂", 160, 60);

    // Animated clock on wall
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.arc(710, 45, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 2;
    ctx.stroke();
    // Clock hands
    ctx.beginPath();
    ctx.moveTo(710, 45);
    ctx.lineTo(710, 34);
    ctx.moveTo(710, 45);
    const clockAngle = (t * 0.05) % (Math.PI * 2);
    ctx.lineTo(710 + Math.cos(clockAngle) * 12, 45 + Math.sin(clockAngle) * 12);
    ctx.stroke();

    // Windows on left wall
    for (let wy = 120; wy <= 380; wy += 120) {
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(6, wy, 16, 75);
      ctx.fillStyle = '#bae6fd';
      ctx.fillRect(10, wy + 5, 8, 30);
      ctx.strokeStyle = '#0284c7';
      ctx.lineWidth = 2;
      ctx.strokeRect(6, wy, 16, 75);
    }

    // Exit Door bottom right
    ctx.fillStyle = '#991b1b';
    ctx.fillRect(690, 490, 65, 80);
    ctx.strokeStyle = '#450a0a';
    ctx.lineWidth = 3;
    ctx.strokeRect(690, 490, 65, 80);
    ctx.fillStyle = '#fef08a';
    ctx.font = '9px monospace';
    ctx.fillText('HALLWAY >', 695, 530);

    // Teacher's Wooden Podium
    const podX = teacherX * TILE_SIZE - 20;
    ctx.fillStyle = '#78350f';
    ctx.fillRect(podX, 80, 80, 28);
    ctx.strokeStyle = '#451a03';
    ctx.lineWidth = 2;
    ctx.strokeRect(podX, 80, 80, 28);

    // Draw Teacher with active state animation
    drawTeacherAnimated(ctx, teacherX * TILE_SIZE, 60, teacherState, teacherAlert, t);

    // Draw Classmates at their desks
    INITIAL_STUDENT_NPCS.forEach((npc, index) => {
      if (npc.role === 'teacher') return;
      const dx = npc.x * TILE_SIZE;
      const dy = npc.y * TILE_SIZE;

      // Wooden Desk with legs & shadow
      ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
      ctx.fillRect(dx - 18, dy + 24, 56, 12);

      ctx.fillStyle = '#d97706';
      ctx.fillRect(dx - 16, dy, 52, 28);
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 2;
      ctx.strokeRect(dx - 16, dy, 52, 28);

      // Student Notebook & Pencil
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(dx - 8, dy + 6, 18, 14);
      ctx.fillStyle = '#3b82f6';
      ctx.fillRect(dx - 8, dy + 6, 4, 14);

      // Unique student behaviors
      drawStudentAnimated(ctx, dx, dy - 20, npc, index, teacherState, playerX, playerY, t);
    });

    // Player's assigned desk at (6, 7)
    const pxDesk = 6 * TILE_SIZE;
    const pyDesk = 7 * TILE_SIZE;
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(pxDesk - 16, pyDesk, 52, 28);
    ctx.strokeStyle = '#b45309';
    ctx.lineWidth = 2;
    ctx.strokeRect(pxDesk - 16, pyDesk, 52, 28);
    ctx.fillStyle = '#ffffff';
    ctx.font = '8px monospace';
    ctx.fillText('REN', pxDesk + 2, pyDesk + 16);
  };

  // Animated Teacher
  const drawTeacherAnimated = (
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    state: TeacherState,
    alert: boolean,
    t: number
  ) => {
    // Hair
    ctx.fillStyle = '#7e22ce';
    ctx.fillRect(x + 2, y, 20, 16);

    // Face & Eyes
    if (state === 'WRITING_BOARD') {
      // Facing blackboard (back of head)
      ctx.fillStyle = '#6b21a8';
      ctx.fillRect(x + 4, y + 4, 16, 12);
      // Arm moving up and down writing
      const armY = y + 2 + Math.sin(t * 0.2) * 5;
      ctx.fillStyle = '#334155';
      ctx.fillRect(x + 18, armY, 6, 10);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(x + 22, armY, 3, 3); // Chalk in hand
    } else {
      // Facing class
      ctx.fillStyle = '#fed7aa';
      ctx.fillRect(x + 4, y + 6, 16, 12);

      // Eyes
      ctx.fillStyle = '#0f172a';
      if (state === 'PACING') {
        const eyeOffset = teacherDir === 'right' ? 2 : -2;
        ctx.fillRect(x + 7 + eyeOffset, y + 10, 3, 3);
        ctx.fillRect(x + 14 + eyeOffset, y + 10, 3, 3);
      } else {
        ctx.fillRect(x + 7, y + 10, 3, 3);
        ctx.fillRect(x + 14, y + 10, 3, 3);
      }

      // Pointing arm if surveying/pointing
      if (state === 'POINTING' || alert) {
        ctx.fillStyle = '#334155';
        ctx.fillRect(x - 8, y + 18, 12, 5); // Arm pointed forward
        ctx.fillStyle = '#fed7aa';
        ctx.fillRect(x - 12, y + 18, 5, 5); // Hand
      }
    }

    // Purple Suit / Blazer
    ctx.fillStyle = '#334155';
    ctx.fillRect(x + 2, y + 18, 20, 16);

    // Name tag & Status
    ctx.fillStyle = '#ffffff';
    ctx.font = '8px monospace';
    ctx.fillText('Mrs. Vance', x - 8, y - 6);

    // Emote / Status bubble above teacher
    if (alert) {
      ctx.fillStyle = '#ef4444';
      ctx.font = 'bold 16px monospace';
      ctx.fillText('❗', x + 6, y - 16);
    } else if (state === 'SURVEYING') {
      ctx.fillStyle = '#38bdf8';
      ctx.font = '10px monospace';
      ctx.fillText('👀', x + 6, y - 14);
    }
  };

  // Animated Student NPC
  const drawStudentAnimated = (
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    npc: NPC,
    index: number,
    teacherState: TeacherState,
    playerX: number,
    playerY: number,
    t: number
  ) => {
    const isMaya = npc.name === 'Maya';
    const isTakeshi = npc.name === 'Takeshi';
    const isNearPlayer = Math.hypot(x / TILE_SIZE - playerX, (y + 20) / TILE_SIZE - playerY) <= 1.8;

    // Hair
    ctx.fillStyle = npc.hairColor;
    ctx.fillRect(x + 2, y, 20, 16);

    // Face
    ctx.fillStyle = '#fed7aa';
    ctx.fillRect(x + 4, y + 6, 16, 12);

    // Eyes animation
    ctx.fillStyle = '#0f172a';
    if (isMaya && isNearPlayer) {
      // Maya looks at Ren happily
      ctx.fillStyle = '#ec4899';
      ctx.fillRect(x + 8, y + 10, 3, 3);
      ctx.fillRect(x + 15, y + 10, 3, 3);
      // Heart emote
      ctx.fillStyle = '#f43f5e';
      ctx.font = '10px monospace';
      ctx.fillText('♥', x + 8, y - 12);
    } else if (isTakeshi) {
      // Takeshi slouches / smirks
      ctx.fillRect(x + 6, y + 11, 4, 2);
      ctx.fillRect(x + 14, y + 11, 4, 2);
      if (Math.sin(t * 0.05) > 0.5) {
        ctx.fillStyle = '#eab308';
        ctx.font = '8px monospace';
        ctx.fillText('...', x + 6, y - 10);
      }
    } else if (teacherState === 'SURVEYING' && index % 2 === 0) {
      // Nervous sweat drop when teacher watches
      ctx.fillRect(x + 7, y + 9, 3, 4);
      ctx.fillRect(x + 14, y + 9, 3, 4);
      ctx.fillStyle = '#38bdf8';
      ctx.fillText('💧', x + 20, y);
    } else {
      // Normal reading / writing eyes
      const eyeTilt = Math.sin(t * 0.04 + index) > 0 ? 1 : 0;
      ctx.fillRect(x + 7, y + 10 + eyeTilt, 3, 3);
      ctx.fillRect(x + 14, y + 10 + eyeTilt, 3, 3);
    }

    // Uniform / Torso
    ctx.fillStyle = npc.uniformColor;
    ctx.fillRect(x + 2, y + 18, 20, 16);

    // Moving writing pencil arm
    if (index % 3 === 0 || isMaya) {
      const pencilArm = Math.sin(t * 0.3 + index) * 2;
      ctx.fillStyle = '#fed7aa';
      ctx.fillRect(x + 16, y + 22 + pencilArm, 5, 8);
    }

    // Name tag
    ctx.fillStyle = '#ffffff';
    ctx.font = '8px monospace';
    ctx.fillText(npc.name, x - 4, y - 4);
  };

  // 2. Draw Hallway
  const drawHallway = (ctx: CanvasRenderingContext2D) => {
    // Hallway tile floor
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(0, 0, 800, 600);
    ctx.fillStyle = '#94a3b8';
    for (let x = 0; x < 800; x += 40) ctx.fillRect(x, 0, 1, 600);
    for (let y = 0; y < 600; y += 40) ctx.fillRect(0, y, 800, 1);

    // Wall with blue lockers
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(0, 0, 800, 110);

    for (let i = 0; i < 16; i++) {
      const lx = 40 + i * 44;
      ctx.fillStyle = i === 6 ? '#0284c7' : '#1d4ed8'; // Locker 42 highlight
      ctx.fillRect(lx, 25, 36, 75);
      ctx.strokeStyle = '#0f172a';
      ctx.strokeRect(lx, 25, 36, 75);

      ctx.fillStyle = '#f1f5f9';
      ctx.font = '8px monospace';
      ctx.fillText(`#${36 + i}`, lx + 8, 45);

      if (i === 6) {
        ctx.fillStyle = '#78350f';
        ctx.fillText('🐾 MUD', lx + 4, 85);
      }
    }

    // Door to Library Archive (x=10 -> 400px)
    ctx.fillStyle = '#78350f';
    ctx.fillRect(390, 20, 65, 85);
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 2;
    ctx.strokeRect(390, 20, 65, 85);
    ctx.fillStyle = '#fef08a';
    ctx.font = 'bold 8px monospace';
    ctx.fillText('📖 LIBRARY', 396, 55);
    ctx.fillText('ARCHIVE', 402, 70);

    // Science Wing Lab Cabinet (Grade 5 Task) (x=14 -> 560px)
    ctx.fillStyle = '#065f46';
    ctx.fillRect(550, 20, 70, 85);
    ctx.strokeStyle = '#34d399';
    ctx.lineWidth = 2;
    ctx.strokeRect(550, 20, 70, 85);
    ctx.fillStyle = '#a7f3d0';
    ctx.font = 'bold 8px monospace';
    ctx.fillText('🔬 SCIENCE', 556, 50);
    ctx.fillText('CHEM LAB', 558, 65);
    ctx.fillStyle = '#fef08a';
    ctx.fillText('⚠️ TRIPWIRES', 554, 85);

    // Exit doors
    ctx.fillStyle = '#047857';
    ctx.fillRect(720, 240, 70, 90);
    ctx.fillStyle = '#ffffff';
    ctx.font = '9px monospace';
    ctx.fillText('PLAYGROUND >', 700, 285);
  };

  // 2.5 Draw Library Archive (Grade 4 Story Event: Blueprint Cipher)
  const drawLibrary = (ctx: CanvasRenderingContext2D) => {
    // Parquet polished wood floor
    ctx.fillStyle = '#78350f';
    ctx.fillRect(0, 0, 800, 600);
    ctx.fillStyle = '#5c2b18';
    for (let x = 0; x < 800; x += 40) ctx.fillRect(x, 0, 1, 600);
    for (let y = 0; y < 600; y += 40) ctx.fillRect(0, y, 800, 1);

    // Back wall
    ctx.fillStyle = '#291408';
    ctx.fillRect(0, 0, 800, 110);

    // Tall Mahogany Bookshelves #1 to #8
    for (let i = 1; i <= 8; i++) {
      const sx = 60 + (i - 1) * 85;
      const isShelf7 = i === 7;
      ctx.fillStyle = isShelf7 ? '#b45309' : '#451a03';
      ctx.fillRect(sx, 20, 70, 85);
      ctx.strokeStyle = isShelf7 ? '#fbbf24' : '#291408';
      ctx.lineWidth = isShelf7 ? 3 : 2;
      ctx.strokeRect(sx, 20, 70, 85);

      // Book bindings on shelves
      const bookColors = ['#dc2626', '#2563eb', '#16a34a', '#d97706', '#9333ea', '#0d9488'];
      for (let row = 0; row < 3; row++) {
        for (let b = 0; b < 6; b++) {
          ctx.fillStyle = bookColors[(i + row + b) % bookColors.length];
          ctx.fillRect(sx + 5 + b * 10, 28 + row * 24, 7, 18);
        }
      }

      ctx.fillStyle = isShelf7 ? '#fef08a' : '#f8fafc';
      ctx.font = 'bold 8px monospace';
      ctx.fillText(`SHELF #${i}`, sx + 10, 18);

      if (isShelf7) {
        ctx.fillStyle = '#38bdf8';
        ctx.fillText('🔑 CIPHER', sx + 12, 100);
      }
    }

    // Central Study Reading Desks with Brass Lamps
    ctx.fillStyle = '#92400e';
    ctx.fillRect(200, 240, 400, 70);
    ctx.strokeStyle = '#451a03';
    ctx.lineWidth = 3;
    ctx.strokeRect(200, 240, 400, 70);

    // Green Banker Lamps
    for (let lx = 260; lx <= 540; lx += 140) {
      ctx.fillStyle = '#15803d';
      ctx.beginPath();
      ctx.ellipse(lx, 245, 14, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(254, 240, 138, 0.25)';
      ctx.beginPath();
      ctx.arc(lx, 255, 30, 0, Math.PI);
      ctx.fill();
    }

    // Door back to Hallway
    ctx.fillStyle = '#991b1b';
    ctx.fillRect(40, 480, 75, 80);
    ctx.strokeStyle = '#450a0a';
    ctx.lineWidth = 3;
    ctx.strokeRect(40, 480, 75, 80);
    ctx.fillStyle = '#fef08a';
    ctx.font = '9px monospace';
    ctx.fillText('< HALLWAY', 48, 525);
  };

  // 3. Draw Playground
  const drawPlayground = (ctx: CanvasRenderingContext2D) => {
    // Green Turf
    ctx.fillStyle = '#15803d';
    ctx.fillRect(0, 0, 800, 600);

    // Running Track Oval
    ctx.strokeStyle = '#b91c1c';
    ctx.lineWidth = 14;
    ctx.strokeRect(80, 80, 640, 440);

    // Bleachers where rivals hang out
    ctx.fillStyle = '#334155';
    ctx.fillRect(600, 320, 140, 160);
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 3;
    ctx.strokeRect(600, 320, 140, 160);

    ctx.fillStyle = '#facc15';
    ctx.font = '10px monospace';
    ctx.fillText('BLEACHERS (RIVALS)', 610, 350);

    // Stolen track shoes
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(580, 400, 16, 12);
    ctx.fillStyle = '#ffffff';
    ctx.font = '8px monospace';
    ctx.fillText('👟 SPIKES', 560, 395);

    // Cafeteria Picnic Tables (Grade 7 Task: Food Fight Riot) at x=300, y=400
    ctx.fillStyle = '#78350f';
    ctx.fillRect(240, 380, 170, 65);
    ctx.strokeStyle = '#451a03';
    ctx.lineWidth = 2;
    ctx.strokeRect(240, 380, 170, 65);
    ctx.fillStyle = '#ea580c';
    ctx.font = 'bold 9px monospace';
    ctx.fillText('🍱 CAFETERIA RIOT TABLE', 246, 405);
    ctx.fillStyle = '#fef08a';
    ctx.font = '8px monospace';
    ctx.fillText('SYNDICATE VOUCHER SAFE', 246, 425);
  };

  // 4. Draw Gate
  const drawGate = (ctx: CanvasRenderingContext2D) => {
    // Cobblestone ground
    ctx.fillStyle = '#64748b';
    ctx.fillRect(0, 0, 800, 600);
    ctx.fillStyle = '#475569';
    for (let x = 0; x < 800; x += 30) ctx.fillRect(x, 0, 1, 600);

    // Brick Gate Posts
    ctx.fillStyle = '#7c2d12';
    ctx.fillRect(60, 40, 120, 180);
    ctx.fillRect(620, 40, 120, 180);

    // Iron gate bars
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 6;
    ctx.strokeRect(180, 80, 440, 140);
    for (let bx = 200; bx < 620; bx += 25) {
      ctx.beginPath();
      ctx.moveTo(bx, 80);
      ctx.lineTo(bx, 220);
      ctx.stroke();
    }

    // Stormy Rooftop Access Staircase (Grade 9 Task: Rooftop Summit) at x=230, y=30
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(220, 20, 110, 55);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2;
    ctx.strokeRect(220, 20, 110, 55);
    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 9px monospace';
    ctx.fillText('⚡ ROOFTOP SUMMIT', 224, 42);
    ctx.fillStyle = '#fde047';
    ctx.font = '8px monospace';
    ctx.fillText('PA BROADCAST SYSTEM', 224, 60);

    // Escape Wall breach (x=14 -> 560px)
    ctx.fillStyle = '#334155';
    ctx.fillRect(0, 520, 800, 50);
    ctx.fillStyle = '#10b981';
    ctx.fillRect(540, 515, 60, 60);
    ctx.fillStyle = '#ffffff';
    ctx.font = '9px monospace';
    ctx.fillText('LOW WALL JUMP >', 520, 505);

    // Security Guard Officer Bruce
    const gx = guardPos.x * TILE_SIZE;
    const gy = guardPos.y * TILE_SIZE;

    // Flashlight Vision Cone
    ctx.fillStyle = guardAlert ? 'rgba(239, 68, 68, 0.35)' : 'rgba(234, 179, 8, 0.25)';
    ctx.beginPath();
    ctx.moveTo(gx + 12, gy + 16);
    if (guardPos.dir === 'right') {
      ctx.lineTo(gx + 220, gy - 40);
      ctx.lineTo(gx + 220, gy + 80);
    } else {
      ctx.lineTo(gx - 220, gy - 40);
      ctx.lineTo(gx - 220, gy + 80);
    }
    ctx.closePath();
    ctx.fill();

    // Guard Sprite
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(gx + 2, gy, 20, 16);
    ctx.fillStyle = '#fed7aa';
    ctx.fillRect(gx + 4, gy + 6, 16, 12);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(gx + 2, gy + 18, 20, 16);
    ctx.fillStyle = '#ffffff';
    ctx.font = '8px monospace';
    ctx.fillText('Officer Bruce', gx - 8, gy - 6);

    if (guardAlert) {
      ctx.fillStyle = '#ef4444';
      ctx.font = 'bold 20px monospace';
      ctx.fillText('!', gx + 8, gy - 16);
    }
  };

  // Player Sprite with directional walk frames and emotes
  const drawPlayerSprite = (
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    dir: 'up' | 'down' | 'left' | 'right',
    walking: boolean,
    running: boolean,
    seated: boolean,
    frame: number,
    emote: 'surprised' | 'nervous' | 'idea' | null
  ) => {
    const legOffset = walking ? (frame % 2 === 0 ? (running ? 5 : 3) : running ? -5 : -3) : 0;
    const armOffset = walking ? (frame % 2 === 0 ? -2 : 2) : 0;

    // If seated at desk, draw seated pose
    if (seated) {
      // Hair
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(x + 2, y + 4, 20, 16);
      // Face
      ctx.fillStyle = '#fde68a';
      ctx.fillRect(x + 4, y + 8, 16, 10);
      // Eyes looking up at board
      ctx.fillStyle = '#1e3a8a';
      ctx.fillRect(x + 7, y + 10, 3, 3);
      ctx.fillRect(x + 14, y + 10, 3, 3);
      // Blue Blazer
      ctx.fillStyle = '#1d4ed8';
      ctx.fillRect(x + 2, y + 18, 20, 12);
      // Red Tie
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(x + 10, y + 18, 4, 6);
      // Seated bubble
      ctx.fillStyle = '#10b981';
      ctx.font = '8px monospace';
      ctx.fillText('📖 STUDYING', x - 8, y - 8);
      return;
    }

    // Running dust puff
    if (running && walking) {
      ctx.fillStyle = 'rgba(203, 213, 225, 0.6)';
      ctx.beginPath();
      ctx.arc(x + 12 - (dir === 'right' ? 12 : dir === 'left' ? -12 : 0), y + 40, 5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Hair
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(x + 2, y, 20, 16);

    // Face
    if (dir !== 'up') {
      ctx.fillStyle = '#fde68a';
      ctx.fillRect(x + 4, y + 6, 16, 12);

      // Eyes based on direction
      ctx.fillStyle = '#1e3a8a';
      if (dir === 'down') {
        ctx.fillRect(x + 7, y + 10, 3, 3);
        ctx.fillRect(x + 14, y + 10, 3, 3);
      } else if (dir === 'left') {
        ctx.fillRect(x + 5, y + 10, 3, 3);
      } else if (dir === 'right') {
        ctx.fillRect(x + 16, y + 10, 3, 3);
      }
    }

    // Blue School Blazer
    ctx.fillStyle = '#1d4ed8';
    ctx.fillRect(x + 2, y + 18, 20, 16);

    // Red Necktie
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(x + 10, y + 18, 4, 8);

    // Arms
    ctx.fillStyle = '#1e40af';
    ctx.fillRect(x - 2, y + 18 + armOffset, 4, 12);
    ctx.fillRect(x + 22, y + 18 - armOffset, 4, 12);

    // Legs with walk cycle
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(x + 5, y + 34 + legOffset, 5, 8);
    ctx.fillRect(x + 14, y + 34 - legOffset, 5, 8);

    // Protagonist overhead marker
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.moveTo(x + 12, y - 6);
    ctx.lineTo(x + 7, y - 14);
    ctx.lineTo(x + 17, y - 14);
    ctx.closePath();
    ctx.fill();

    // Emote balloons
    if (emote === 'surprised') {
      ctx.fillStyle = '#ef4444';
      ctx.font = 'bold 16px monospace';
      ctx.fillText('❗', x + 6, y - 16);
    } else if (emote === 'nervous') {
      ctx.fillStyle = '#0284c7';
      ctx.font = '12px monospace';
      ctx.fillText('💧', x + 18, y - 14);
    }
  };

  return (
    <div className="relative w-full max-w-4xl mx-auto rounded-lg overflow-hidden border-4 border-slate-700 shadow-2xl bg-black select-none">
      {/* Location Bar */}
      <div className="bg-slate-900 px-4 py-2 border-b-2 border-slate-700 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-500 text-white text-xs px-2.5 py-1 rounded font-pixel shadow-[0_0_12px_rgba(16,185,129,0.6)] border border-emerald-300 tracking-wider flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-white animate-ping"></span>
            {location}
          </span>
          <span className="text-xs font-mono text-slate-300">
            WASD / Arrow Keys · [Shift] Run · [Space/E] Action & Sit
          </span>
        </div>
        <div className="text-xs font-pixel text-amber-400">
          Grade {playerStats.grade}
        </div>
      </div>

      {/* Main Canvas Viewport with CRT Scanline Shader */}
      <div className="relative w-full h-[520px] bg-slate-950 flex items-center justify-center overflow-hidden">
        <canvas
          ref={canvasRef}
          width={800}
          height={600}
          className="w-full h-full object-contain pixelated"
          style={{
            imageRendering: 'pixelated',
          }}
        />

        {/* CRT Scanline Shader Overlay */}
        <div className="absolute inset-0 pointer-events-none opacity-20 scanlines" />

        {/* Subtle Vignette */}
        <div className="absolute inset-0 pointer-events-none shadow-[inset_0_0_60px_rgba(0,0,0,0.6)]" />

        {/* Nearby Interaction Popup (Matches GBA Style) */}
        {nearbyPrompt && !isCaughtByGuard && (
          <div className="absolute bottom-6 left-1/2 -translate-x-1/2 bg-blue-950/95 border-2 border-sky-400 text-white px-5 py-2.5 rounded-lg shadow-2xl font-pixel text-xs flex items-center gap-3 animate-bounce z-20">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping"></span>
            <span>{nearbyPrompt}</span>
          </div>
        )}

        {/* CAUGHT BY OFFICER BRUCE MODAL */}
        {isCaughtByGuard && (
          <div className="absolute inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4 select-none">
            <div className="w-full max-w-md bg-slate-900 border-4 border-red-500 rounded-xl p-5 shadow-2xl flex flex-col gap-3 text-center animate-fade-in">
              <div className="text-4xl">🚨</div>
              <div className="font-pixel text-base text-red-400">CAUGHT BY OFFICER BRUCE!</div>
              <p className="text-xs font-mono text-slate-300">
                Officer Bruce chased you down and grabbed you by the collar: <br />
                <span className="text-amber-300 italic">“Not so fast, track runner! You can't outrun campus security without stamina!”</span>
              </p>
              <div className="bg-slate-950 p-2.5 rounded border border-red-700/60 text-xs font-mono text-slate-400">
                💡 <strong className="text-sky-300">Tactical Tip:</strong> Hold <strong>[SHIFT]</strong> while moving to SPRINT at double speed toward the low stone wall jump breach at the bottom right (14, 12)!
              </div>
              <div className="flex flex-col gap-2 mt-1">
                <button
                  onClick={() => {
                    sounds.playSelect();
                    setPlayerX(3);
                    setPlayerY(5);
                    setDirection('down');
                    setGuardPos({ x: 3, y: 11, dir: 'right' });
                    setGuardState('PATROL');
                    setGuardAlert(false);
                    setIsCaughtByGuard(false);
                  }}
                  className="w-full py-2.5 bg-red-700 hover:bg-red-600 active:scale-95 text-white font-pixel text-xs rounded border border-red-300 shadow cursor-pointer font-bold"
                >
                  RETRY ESCAPE (SPRINT WITH [SHIFT]!) ▶
                </button>
                <button
                  onClick={() => {
                    sounds.playSuccess();
                    setGuardChitDistracted(true);
                    setGuardAlert(false);
                    setGuardState('PATROL');
                    setIsCaughtByGuard(false);
                    setNearbyPrompt('🍩 Officer Bruce is eating the canteen donut! Sprint to the wall now!');
                    setTimeout(() => setGuardChitDistracted(false), 5000);
                  }}
                  className="w-full py-2 bg-slate-800 hover:bg-slate-700 text-amber-300 font-pixel text-xs rounded border border-slate-600 cursor-pointer"
                >
                  🍩 Distract with Canteen Donut (5s Headstart)
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
