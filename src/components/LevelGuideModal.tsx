import React, { useState } from 'react';
import { sounds } from '../utils/audio';

interface LevelGuideModalProps {
  onClose: () => void;
  onOpenGradeSelect?: () => void;
  onOpenSquad?: () => void;
}

export const LevelGuideModal: React.FC<LevelGuideModalProps> = ({
  onClose,
  onOpenGradeSelect,
  onOpenSquad,
}) => {
  const [activeTab, setActiveTab] = useState<'CONTROLS' | 'EXPLORE' | 'HOW_TO_WIN'>('CONTROLS');

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 select-none font-sans overflow-hidden animate-fade-in">
      <div className="bg-slate-900 border-2 border-amber-500/80 rounded-xl w-full max-w-4xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="bg-slate-950 border-b border-slate-800 p-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="text-2xl">📖</span>
            <div>
              <h2 className="font-pixel text-sm text-amber-300 tracking-wider">
                SCHOOL LIFE · SURVIVAL & LEVEL GUIDE
              </h2>
              <p className="text-xs text-slate-400 font-mono">
                Full Controls Manual, Zone Exploration Checklist & Grade Completion Roadmap
              </p>
            </div>
          </div>

          <button
            onClick={() => {
              sounds.playSelect();
              onClose();
            }}
            className="w-8 h-8 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white font-bold text-sm flex items-center justify-center border border-slate-700 cursor-pointer"
          >
            ✕
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-slate-800 bg-slate-950/60 font-pixel text-xs">
          <button
            onClick={() => {
              sounds.playSelect();
              setActiveTab('CONTROLS');
            }}
            className={`flex-1 py-3 px-4 text-center cursor-pointer transition-all border-b-2 ${
              activeTab === 'CONTROLS'
                ? 'border-amber-400 text-amber-300 bg-slate-900'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            🎮 ALL CONTROLS
          </button>

          <button
            onClick={() => {
              sounds.playSelect();
              setActiveTab('EXPLORE');
            }}
            className={`flex-1 py-3 px-4 text-center cursor-pointer transition-all border-b-2 ${
              activeTab === 'EXPLORE'
                ? 'border-sky-400 text-sky-300 bg-slate-900'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            🗺️ WHAT TO EXPLORE (G1 - G10)
          </button>

          <button
            onClick={() => {
              sounds.playSelect();
              setActiveTab('HOW_TO_WIN');
            }}
            className={`flex-1 py-3 px-4 text-center cursor-pointer transition-all border-b-2 ${
              activeTab === 'HOW_TO_WIN'
                ? 'border-emerald-400 text-emerald-300 bg-slate-900'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            🏆 HOW TO COMPLETE EACH LEVEL
          </button>
        </div>

        {/* Tab Content (Scrollable) */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6 text-slate-200 text-sm">
          {/* TAB 1: ALL CONTROLS */}
          {activeTab === 'CONTROLS' && (
            <div className="space-y-6">
              {/* Movement & World */}
              <div className="bg-slate-950/80 border border-slate-800 rounded-lg p-4">
                <h3 className="font-pixel text-xs text-sky-400 mb-3 flex items-center gap-2">
                  <span>🏃</span>
                  <span>1. MOVEMENT & INTERACTION CONTROLS</span>
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="p-2.5 bg-slate-900 rounded border border-slate-800 flex justify-between items-center">
                    <span className="text-slate-400">Walk / Navigate</span>
                    <kbd className="px-2 py-1 bg-slate-800 border border-slate-700 rounded text-amber-300 font-mono font-bold">
                      WASD or Arrow Keys
                    </kbd>
                  </div>
                  <div className="p-2.5 bg-slate-900 rounded border border-slate-800 flex justify-between items-center">
                    <span className="text-slate-400">Sprint / Run</span>
                    <kbd className="px-2 py-1 bg-slate-800 border border-slate-700 rounded text-amber-300 font-mono font-bold">
                      Hold SHIFT + Move
                    </kbd>
                  </div>
                  <div className="p-2.5 bg-slate-900 rounded border border-slate-800 flex justify-between items-center">
                    <span className="text-slate-400">Interact / Talk / Examine</span>
                    <kbd className="px-2 py-1 bg-slate-800 border border-slate-700 rounded text-amber-300 font-mono font-bold">
                      E or SPACEBAR or Action Button
                    </kbd>
                  </div>
                  <div className="p-2.5 bg-slate-900 rounded border border-slate-800 flex justify-between items-center">
                    <span className="text-slate-400">Sit Down at Desk & Study</span>
                    <kbd className="px-2 py-1 bg-slate-800 border border-slate-700 rounded text-amber-300 font-mono font-bold">
                      Stand near Desk (3,4) + E
                    </kbd>
                  </div>
                  <div className="p-2.5 bg-slate-900 rounded border border-slate-800 flex justify-between items-center">
                    <span className="text-slate-400">Taunt / Emote</span>
                    <kbd className="px-2 py-1 bg-slate-800 border border-slate-700 rounded text-amber-300 font-mono font-bold">
                      T key
                    </kbd>
                  </div>
                  <div className="p-2.5 bg-slate-900 rounded border border-slate-800 flex justify-between items-center">
                    <span className="text-slate-400">Virtual On-screen D-Pad</span>
                    <span className="text-emerald-400 font-mono">Mobile / Touch Support</span>
                  </div>
                  <div className="p-2.5 bg-slate-900 rounded border border-indigo-500/80 flex justify-between items-center sm:col-span-2">
                    <span className="text-indigo-300 font-bold flex items-center gap-1.5">
                      <span>🎥</span>
                      <span>Switch 3D / 2D Character Animation Mode</span>
                    </span>
                    <kbd className="px-2.5 py-1 bg-indigo-900 border border-indigo-400 rounded text-indigo-100 font-mono font-bold shadow">
                      Press [V] Key or Click 🎥 3D Button
                    </kbd>
                  </div>
                </div>
              </div>

              {/* Exam Hall Mechanics */}
              <div className="bg-slate-950/80 border border-slate-800 rounded-lg p-4">
                <h3 className="font-pixel text-xs text-amber-400 mb-3 flex items-center gap-2">
                  <span>📝</span>
                  <span>2. EXAM HALL STEALTH & CHIT CHEATING CONTROLS</span>
                </h3>
                <div className="space-y-2 text-xs">
                  <div className="p-2.5 bg-slate-900 rounded border border-slate-800">
                    <div className="flex items-center justify-between text-amber-300 font-bold mb-1">
                      <span>Peek at Maya's Paper (A)</span>
                      <span className="text-[10px] text-emerald-400">+Knowledge / +15 Suspicion</span>
                    </div>
                    <p className="text-slate-400">
                      Discreetly glance across the aisle to reveal the correct multiple-choice option. Use only when the invigilator is looking the other way.
                    </p>
                  </div>

                  <div className="p-2.5 bg-slate-900 rounded border border-slate-800">
                    <div className="flex items-center justify-between text-sky-300 font-bold mb-1">
                      <span>Duck & Hide under Desk (S)</span>
                      <span className="text-[10px] text-sky-400">-30 Suspicion</span>
                    </div>
                    <p className="text-slate-400">
                      Duck beneath the wooden desktop when the CCTV camera beam sweeps your seat or the teacher turns to inspect the room.
                    </p>
                  </div>

                  <div className="p-2.5 bg-slate-900 rounded border border-slate-800">
                    <div className="flex items-center justify-between text-purple-300 font-bold mb-1">
                      <span>Chit Drawer: Throw, Stick & Swallow</span>
                      <span className="text-[10px] text-purple-400">Animated Projectiles</span>
                    </div>
                    <p className="text-slate-400">
                      Click <strong className="text-purple-300">"CHIT ACTIONS"</strong> to open the stealth drawer:
                      <br />• <strong>Throw Chit to Friend:</strong> Launch paper projectile to Maya or Takeshi.
                      <br />• <strong>Stick Chit on Invigilator:</strong> Sneak behind teacher to stick note on their back!
                      <br />• <strong>Swallow Chit:</strong> Instantly digest evidence when suspicion reaches dangerous levels.
                    </p>
                  </div>
                </div>
              </div>

              {/* Combat Controls */}
              <div className="bg-slate-950/80 border border-slate-800 rounded-lg p-4">
                <h3 className="font-pixel text-xs text-red-400 mb-3 flex items-center gap-2">
                  <span>🥊</span>
                  <span>3. BATTLE CONTROLS (THE 6 EXPLICIT COMMANDS)</span>
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs">
                  <div className="p-2.5 bg-slate-900 rounded border border-slate-800">
                    <div className="flex items-center justify-between text-red-400 font-bold mb-1">
                      <span>1. PUNCH</span>
                      <kbd className="px-1.5 py-0.5 bg-slate-800 text-[10px] text-amber-300 rounded font-mono">Key: 1</kbd>
                    </div>
                    <p className="text-slate-400">Direct cross strike with speed lines. Deals 26-38 DMG and charges +15 SP on hit.</p>
                  </div>

                  <div className="p-2.5 bg-slate-900 rounded border border-slate-800">
                    <div className="flex items-center justify-between text-amber-400 font-bold mb-1">
                      <span>2. KICK</span>
                      <kbd className="px-1.5 py-0.5 bg-slate-800 text-[10px] text-amber-300 rounded font-mono">Key: 2</kbd>
                    </div>
                    <p className="text-slate-400">Spinning crescent high kick. Deals 42-58 DMG and lethal crack impact (costs 15 SP).</p>
                  </div>

                  <div className="p-2.5 bg-slate-900 rounded border border-slate-800">
                    <div className="flex items-center justify-between text-indigo-400 font-bold mb-1">
                      <span>3. JUMP</span>
                      <kbd className="px-1.5 py-0.5 bg-slate-800 text-[10px] text-amber-300 rounded font-mono">Key: 3</kbd>
                    </div>
                    <p className="text-slate-400">Airborne leap evasion into a diving ground meteor slam! Deals 34-48 DMG with shockwave feedback.</p>
                  </div>

                  <div className="p-2.5 bg-slate-900 rounded border border-slate-800">
                    <div className="flex items-center justify-between text-sky-400 font-bold mb-1">
                      <span>4. DODGE</span>
                      <kbd className="px-1.5 py-0.5 bg-slate-800 text-[10px] text-amber-300 rounded font-mono">Key: 4</kbd>
                    </div>
                    <p className="text-slate-400">Agile weave & roll. Causes enemy attacks to miss completely (0 DMG) and restores +20 SP!</p>
                  </div>

                  <div className="p-2.5 bg-slate-900 rounded border border-slate-800">
                    <div className="flex items-center justify-between text-emerald-400 font-bold mb-1">
                      <span>5. PICK UP</span>
                      <kbd className="px-1.5 py-0.5 bg-slate-800 text-[10px] text-amber-300 rounded font-mono">Key: 5</kbd>
                    </div>
                    <p className="text-slate-400">Hoist an item: Wooden Desk, Chalk Eraser, Wet Sneakers, Basketball, or Concrete Bench!</p>
                  </div>

                  <div className="p-2.5 bg-slate-900 rounded border border-slate-800">
                    <div className="flex items-center justify-between text-fuchsia-400 font-bold mb-1">
                      <span>6. THROW</span>
                      <kbd className="px-1.5 py-0.5 bg-slate-800 text-[10px] text-amber-300 rounded font-mono">Key: 6</kbd>
                    </div>
                    <p className="text-slate-400">Hurls the hoisted object across the arena! Triggers explosive KABOOM impact for 35-55 DMG!</p>
                  </div>
                </div>
              </div>

              {/* Exam Cheating Controls & Stealth Mechanics */}
              <div className="bg-slate-950/80 border border-purple-800/70 rounded-lg p-4">
                <h3 className="font-pixel text-xs text-purple-300 mb-3 flex items-center gap-2">
                  <span>📜</span>
                  <span>3. EXAM CHEATING & STEALTH MECHANICS</span>
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="p-2.5 bg-slate-900 rounded border border-slate-800">
                    <div className="font-bold text-sky-400 font-pixel text-[10px]">🙇 [H] Duck Under Desk</div>
                    <p className="text-slate-400 mt-1">Press <strong>[H]</strong> or click Duck. When the sweeping red CCTV camera sweeps over your desk, being ducked prevents +12% suspicion penalties!</p>
                  </div>
                  <div className="p-2.5 bg-slate-900 rounded border border-slate-800">
                    <div className="font-bold text-amber-400 font-pixel text-[10px]">👀 Peek at Sleeve</div>
                    <p className="text-slate-400 mt-1">Only use when the patrolling invigilator is facing away (<span className="text-emerald-400">TURNING</span>). Illuminates the correct answer. If caught facing you, suspicion spikes +35%!</p>
                  </div>
                  <div className="p-2.5 bg-slate-900 rounded border border-slate-800">
                    <div className="font-bold text-purple-400 font-pixel text-[10px]">🚀 Throw Chit to Friend</div>
                    <p className="text-slate-400 mt-1">Hurls an origami cheat paper across the aisle. Friend catches and gives the answer. Watch invigilator before throwing!</p>
                  </div>
                  <div className="p-2.5 bg-slate-900 rounded border border-slate-800">
                    <div className="font-bold text-emerald-400 font-pixel text-[10px]">📌 Stick Chit on Invigilator</div>
                    <p className="text-slate-400 mt-1">Sticks formula on the patrolling invigilator's back! Drops suspicion by -25% and reveals answers to all desks!</p>
                  </div>
                  <div className="p-2.5 bg-slate-900 rounded border border-slate-800 sm:col-span-2">
                    <div className="font-bold text-red-400 font-pixel text-[10px]">🤤 Swallow Chit & 🧼 Eraser Stash</div>
                    <p className="text-slate-400 mt-1">Swallow paper (-40% suspicion) or stash under rubber eraser (-20% suspicion) to eradicate all evidence when suspicion is high!</p>
                  </div>
                </div>
              </div>

              {/* Sports Period & Cheating Deck */}
              <div className="bg-slate-950/80 border border-emerald-800/70 rounded-lg p-4">
                <h3 className="font-pixel text-xs text-emerald-300 mb-3 flex items-center gap-2">
                  <span>⚽</span>
                  <span>4. SPORTS PERIOD CONTROLS & CHEAT OPTIONS</span>
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="p-2.5 bg-slate-900 rounded border border-slate-800">
                    <div className="font-bold text-emerald-400 font-pixel text-[10px]">▶ START MATCH Button</div>
                    <p className="text-slate-400 mt-1">Every game requires pressing Start Match before opponents begin active play, bowling, tackling, or pulling!</p>
                  </div>
                  <div className="p-2.5 bg-slate-900 rounded border border-slate-800">
                    <div className="font-bold text-sky-400 font-pixel text-[10px]">⚽ Football Role Selection</div>
                    <p className="text-slate-400 mt-1">Choose <strong>Striker</strong>, <strong>Defender</strong>, or <strong>Goalkeeper</strong> before kickoff! Multi-player 3v3 team battle on field.</p>
                  </div>
                  <div className="p-2.5 bg-slate-900 rounded border border-slate-800">
                    <div className="font-bold text-amber-400 font-pixel text-[10px]">🏏 Cricket Batting & Bowling</div>
                    <p className="text-slate-400 mt-1">Batting has range drag timing (miss = clean bowled!). Bowling allows targeting Yorker, Length, or Bouncer spot on pitch!</p>
                  </div>
                  <div className="p-2.5 bg-slate-900 rounded border border-slate-800">
                    <div className="font-bold text-purple-400 font-pixel text-[10px]">♟️ Chess Sneak Piece Swap</div>
                    <p className="text-slate-400 mt-1">Watch Takeshi's gaze banner. When he is <span className="text-emerald-400">LOOKING AWAY</span>, swap a piece for an instant checkmate! Don't swap when he is observing.</p>
                  </div>
                  <div className="p-2.5 bg-slate-900 rounded border border-slate-800 sm:col-span-2">
                    <div className="font-bold text-red-400 font-pixel text-[10px]">🎭 Fake Cramp & Distraction Cheats</div>
                    <p className="text-slate-400 mt-1">Use Fake Cramp dive to freeze referees and opponents for an easy goal, or Distract to make opponents turn around!</p>
                  </div>
                </div>
              </div>

              {/* Security Guard Chase Mechanics */}
              <div className="bg-slate-950/80 border border-red-800/70 rounded-lg p-4">
                <h3 className="font-pixel text-xs text-red-300 mb-3 flex items-center gap-2">
                  <span>👮</span>
                  <span>5. SECURITY GUARD CHASE & WALL ESCAPE</span>
                </h3>
                <p className="text-xs text-slate-300">
                  Officer Bruce patrols the school gate with a flashlight cone. If spotted, he enters <strong>CHASE MODE</strong> and runs behind you! Hold <strong>[SHIFT]</strong> to sprint at double speed toward the low stone wall breach at (14, 12) to leap over. If caught, you can retry or distract him with a canteen donut!
                </p>
              </div>

              {/* Squad Recruitment Guide */}
              <div className="bg-slate-950/80 border border-blue-800/70 rounded-lg p-4">
                <h3 className="font-pixel text-xs text-sky-300 mb-3 flex items-center gap-2">
                  <span>👥</span>
                  <span>6. SQUAD RECRUITMENT & VIBE MATCHING</span>
                </h3>
                <p className="text-xs text-slate-300 mb-2">
                  You start alone as Ren. Approach classmates in the classroom and hallway to recruit them:
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  <div className="p-2 bg-slate-900 rounded border border-slate-800 text-slate-300">
                    <strong className="text-pink-300">Maya (Medic):</strong> Front desk (4,3). Answer with dedication to your allies.
                  </div>
                  <div className="p-2 bg-slate-900 rounded border border-slate-800 text-slate-300">
                    <strong className="text-amber-300">Kenji (Tank):</strong> Row 1 desk (6,3). Answer that you stand and fight.
                  </div>
                  <div className="p-2 bg-slate-900 rounded border border-slate-800 text-slate-300">
                    <strong className="text-sky-300">Leo (Saboteur):</strong> Center desk (8,7). Answer with brains and chaos.
                  </div>
                  <div className="p-2 bg-slate-900 rounded border border-slate-800 text-slate-300">
                    <strong className="text-purple-300">Daiki (Shield):</strong> Row 2 desk (6,5). Forgive the past and welcome him.
                  </div>
                  <div className="p-2 bg-slate-900 rounded border border-slate-800 text-slate-300 sm:col-span-2">
                    <strong className="text-emerald-300">Sora (Striker):</strong> Back row desk (6,9). Affirm that intellect is proven through action.
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: WHAT TO EXPLORE IN EVERY LEVEL */}
          {activeTab === 'EXPLORE' && (
            <div className="space-y-4">
              <div className="bg-sky-950/40 border border-sky-800/60 p-3 rounded text-xs text-sky-200">
                <strong>🗺️ COMPLETE CAMPUS EXPLORATION DIRECTORY (9 ZONES):</strong>
                <p className="mt-1 text-slate-300">
                  Every grade unlocks distinctive campus areas, secret interactables, hidden lore ciphers, and squad allies. Explore each of these 9 primary school zones:
                </p>
              </div>

              {/* 9 Campus Exploration Zones */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="p-3 bg-slate-950 rounded-lg border border-slate-800">
                  <div className="flex items-center gap-2 font-pixel text-amber-300 mb-1">
                    <span>🏫</span> 1. CLASSROOM 1-1
                  </div>
                  <p className="text-slate-400">
                    • <strong>Study Desk (3,4):</strong> Sit down to study and earn knowledge.<br />
                    • <strong>Blackboard:</strong> Precision chalk throw minigame.<br />
                    • <strong>Squad Desks:</strong> Recruit Maya (Medic), Kenji (Tank), Leo (Saboteur), Daiki (Shield), Sora (Striker).
                  </p>
                </div>

                <div className="p-3 bg-slate-950 rounded-lg border border-slate-800">
                  <div className="flex items-center gap-2 font-pixel text-sky-300 mb-1">
                    <span>🚪</span> 2. HALLWAY & LOCKER CORRIDOR
                  </div>
                  <p className="text-slate-400">
                    • <strong>Locker #42:</strong> Inspect muddy shoe prints in Grade 2!<br />
                    • <strong>Library Double Door:</strong> Access the restricted archive.<br />
                    • <strong>Science Lab Door:</strong> Enter the chemical wing for Grade 5 safe cracking.
                  </p>
                </div>

                <div className="p-3 bg-slate-950 rounded-lg border border-slate-800">
                  <div className="flex items-center gap-2 font-pixel text-emerald-300 mb-1">
                    <span>📚</span> 3. LIBRARY ARCHIVE & CIPHERS
                  </div>
                  <p className="text-slate-400">
                    • <strong>Bookshelf #7:</strong> Inspect the glowing gold archive in Grade 4 to decipher the 1984 underground tunnel blueprints!<br />
                    • <strong>Study Desks:</strong> Read ancient exam papers for permanent +Knowledge.
                  </p>
                </div>

                <div className="p-3 bg-slate-950 rounded-lg border border-slate-800">
                  <div className="flex items-center gap-2 font-pixel text-purple-300 mb-1">
                    <span>🧪</span> 4. SCIENCE WING & LAB
                  </div>
                  <p className="text-slate-400">
                    • <strong>Chemical Cabinet:</strong> Mix the luminescent beaker formula in Grade 5.<br />
                    • <strong>Encrypted Safe:</strong> Reveal the UV ultraviolet fingerprints to crack the 4-digit code [4-2-7-9] and recover test rubrics!
                  </p>
                </div>

                <div className="p-3 bg-slate-950 rounded-lg border border-slate-800">
                  <div className="flex items-center gap-2 font-pixel text-amber-300 mb-1">
                    <span>🍱</span> 5. CANTEEN & CAFETERIA
                  </div>
                  <p className="text-slate-400">
                    • <strong>Canteen Tables:</strong> Recover Wagyu bento boxes to restore 35 HP.<br />
                    • <strong>Freshman Voucher Depot:</strong> In Grade 7, ignite a cafeteria food fight to liberate lunch vouchers stolen by the 26-Gang!
                  </p>
                </div>

                <div className="p-3 bg-slate-950 rounded-lg border border-slate-800">
                  <div className="flex items-center gap-2 font-pixel text-rose-300 mb-1">
                    <span>🏃</span> 6. SPORTS COMPLEX & ARENA
                  </div>
                  <p className="text-slate-400">
                    • <strong>100m Track Dash:</strong> Controller-driven sprint with cadence striding!<br />
                    • <strong>BMX Grand Prix:</strong> Pedal cadence, dodge mud, hit speed pads!<br />
                    • <strong>Hoops & Golf:</strong> Parabolic trajectory arcs with net swishes & birdies!
                  </p>
                </div>

                <div className="p-3 bg-slate-950 rounded-lg border border-slate-800">
                  <div className="flex items-center gap-2 font-pixel text-sky-300 mb-1">
                    <span>🚲</span> 7. BICYCLE SHED & PATH
                  </div>
                  <p className="text-slate-400">
                    • <strong>Cycle Rack:</strong> Drop tailor needles along Takeshi's path to deflate his racing tires in the Pranks menu.
                  </p>
                </div>

                <div className="p-3 bg-slate-950 rounded-lg border border-slate-800">
                  <div className="flex items-center gap-2 font-pixel text-indigo-300 mb-1">
                    <span>📡</span> 8. ROOFTOP SUMMIT & BROADCAST
                  </div>
                  <p className="text-slate-400">
                    • <strong>Stormy Rooftop:</strong> In Grade 9, confront Takeshi's extortion syndicate and hack the campus PA broadcast system to clear your name!
                  </p>
                </div>

                <div className="p-3 bg-slate-950 rounded-lg border border-slate-800 sm:col-span-2">
                  <div className="flex items-center gap-2 font-pixel text-emerald-300 mb-1">
                    <span>🌸</span> 9. SCHOOL PERIMETER WALL & CHERRY BLOSSOM GATE
                  </div>
                  <p className="text-slate-400">
                    • <strong>Stone Perimeter Wall:</strong> Vault over the 8-foot breach at (14, 12) during security chases.<br />
                    • <strong>Officer Bruce:</strong> Evade the flashlight beam or distract him with canteen donuts.<br />
                    • <strong>Cherry Blossom Gate:</strong> The ceremonial graduation gate where the final Grade 10 showdown takes place!
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: HOW TO COMPLETE EACH LEVEL */}
          {activeTab === 'HOW_TO_WIN' && (
            <div className="space-y-4">
              <div className="bg-emerald-950/40 border border-emerald-800/60 p-3 rounded text-xs text-emerald-200">
                <strong>🏆 HOW TO COMPLETE EVERY TASK & LEVEL (GRADES 1 TO 10):</strong>
                <p className="mt-1 text-slate-300">
                  Follow this exact step-by-step walkthrough to master every task, defeat Takeshi, and graduate with highest academic honors:
                </p>
              </div>

              {/* Step-by-Step Grade Checklist */}
              <div className="space-y-3 text-xs">
                <div className="p-3 bg-slate-950 rounded-lg border border-slate-800">
                  <div className="flex items-center justify-between font-pixel text-amber-300 text-xs mb-1">
                    <span>GRADE 1: THE INNOCENT CLASSROOM</span>
                    <span className="text-emerald-400 text-[10px]">TASK: DESK TAPPING & INTRO QUIZ</span>
                  </div>
                  <p className="text-slate-300">
                    1. Sit at your wooden desk at coordinates (3,4) by pressing [E].<br />
                    2. Listen to Mrs. Vance's introduction and answer the chlorophyll science question correctly.<br />
                    3. Launch chalk at the chalkboard bullseye to prove your precision and advance to Grade 2!
                  </p>
                </div>

                <div className="p-3 bg-slate-950 rounded-lg border border-slate-800">
                  <div className="flex items-center justify-between font-pixel text-amber-300 text-xs mb-1">
                    <span>GRADE 2: THE FALSE ACCUSATION</span>
                    <span className="text-emerald-400 text-[10px]">TASK: LOCKER #42 FOOTPRINTS</span>
                  </div>
                  <p className="text-slate-300">
                    1. Walk Ren out of Classroom into the Hallway.<br />
                    2. Approach Locker #42 and press [E] to discover muddy footprints and discarded paint cans planted by Takeshi.<br />
                    3. Present the shoe print evidence calmly to Mrs. Vance in the faculty dialogue to clear your name and advance!
                  </p>
                </div>

                <div className="p-3 bg-slate-950 rounded-lg border border-slate-800">
                  <div className="flex items-center justify-between font-pixel text-amber-300 text-xs mb-1">
                    <span>GRADE 3: THE FIRST EXAM HALL</span>
                    <span className="text-emerald-400 text-[10px]">TASK: STEALTH EXAM PASS</span>
                  </div>
                  <p className="text-slate-300">
                    1. Answer academic math & science multiple-choice questions correctly.<br />
                    2. Watch the rotating CCTV camera cone and invigilator; press [H] to duck under your desk whenever suspicion rises.<br />
                    3. Score 80%+ to unlock Grade 4!
                  </p>
                </div>

                <div className="p-3 bg-slate-950 rounded-lg border border-slate-800">
                  <div className="flex items-center justify-between font-pixel text-amber-300 text-xs mb-1">
                    <span>GRADE 4: SECRET BLUEPRINTS ARCHIVE</span>
                    <span className="text-emerald-400 text-[10px]">TASK: LIBRARY BOOKSHELF #7 CIPHER</span>
                  </div>
                  <p className="text-slate-300">
                    1. Travel to the Library Archive zone.<br />
                    2. Walk Ren to the golden Bookshelf #7 in row 2 and press [E].<br />
                    3. Solve the 1984 underground tunnel cipher: select "Decipher the Roman numeral coordinates [XIV-VII-II]" to expose Takeshi's blueprint stash and unlock Grade 5!
                  </p>
                </div>

                <div className="p-3 bg-slate-950 rounded-lg border border-slate-800">
                  <div className="flex items-center justify-between font-pixel text-amber-300 text-xs mb-1">
                    <span>GRADE 5: THE SCIENCE WING SAFE</span>
                    <span className="text-emerald-400 text-[10px]">TASK: CRACK SAFE WITH REAGENT</span>
                  </div>
                  <p className="text-slate-300">
                    1. In the Hallway Science Wing, walk to the Chemical Reagent Cabinet and press [E].<br />
                    2. Choose to mix Luminol + Hydrogen Peroxide solution.<br />
                    3. Shine the UV beam across the keypad to detect glowing fingerprints and enter code [4-2-7-9] to reclaim the test rubric and unlock Grade 6!
                  </p>
                </div>

                <div className="p-3 bg-slate-950 rounded-lg border border-slate-800">
                  <div className="flex items-center justify-between font-pixel text-amber-300 text-xs mb-1">
                    <span>GRADE 6: BICYCLE STAND & MISCHIEF</span>
                    <span className="text-emerald-400 text-[10px]">TASK: PRECISION CHALK & PRANKS</span>
                  </div>
                  <p className="text-slate-300">
                    1. Master the blackboard chalk minigame with high accuracy.<br />
                    2. Open the Pranks menu to drop tailor needles along Takeshi's bicycle shed path.<br />
                    3. Watch Takeshi pedal into the flat-tire trap to clear Grade 6!
                  </p>
                </div>

                <div className="p-3 bg-slate-950 rounded-lg border border-slate-800">
                  <div className="flex items-center justify-between font-pixel text-amber-300 text-xs mb-1">
                    <span>GRADE 7: THE CAFETERIA RIOT</span>
                    <span className="text-emerald-400 text-[10px]">TASK: LIBERATE LUNCH VOUCHERS</span>
                  </div>
                  <p className="text-slate-300">
                    1. Head to the Playground/Cafeteria zone and interact with the Dining Tables.<br />
                    2. Choose to launch the chocolate pudding projectile into Takeshi's crew to ignite a food fight diversion.<br />
                    3. Slip behind the counter to snatch the metal lockbox containing all confiscated freshmen meal vouchers to advance to Grade 8!
                  </p>
                </div>

                <div className="p-3 bg-slate-950 rounded-lg border border-slate-800">
                  <div className="flex items-center justify-between font-pixel text-amber-300 text-xs mb-1">
                    <span>GRADE 8: SPORTS PERIOD SHOWDOWN</span>
                    <span className="text-emerald-400 text-[10px]">TASK: WIN SPORTS & USE SABOTAGE</span>
                  </div>
                  <p className="text-slate-300">
                    1. Open Sports Period and select Basketball, Track Sprint, Golf, or Soccer.<br />
                    2. Activate the "💦 Wet Rival Shoes" or "🎽 Hide Rival Jersey" sabotages in the controller deck to make Takeshi slip and reduce enemy count!<br />
                    3. Win your match to conquer Grade 8!
                  </p>
                </div>

                <div className="p-3 bg-slate-950 rounded-lg border border-slate-800">
                  <div className="flex items-center justify-between font-pixel text-amber-300 text-xs mb-1">
                    <span>GRADE 9: STORMY ROOFTOP SUMMIT</span>
                    <span className="text-emerald-400 text-[10px]">TASK: HACK CAMPUS PA BROADCAST</span>
                  </div>
                  <p className="text-slate-300">
                    1. At the School Gate, climb the rooftop staircase to confront Takeshi's 26-Gang on the stormy roof.<br />
                    2. When cornered with forged cheat sheets, choose: "Connect the auxiliary microphone wire and broadcast Takeshi's extortion live over the school PA system!"<br />
                    3. The entire campus hears their confession, neutralizing the threat and advancing you to Grade 10!
                  </p>
                </div>

                <div className="p-3 bg-slate-950 rounded-lg border border-slate-800 border-l-4 border-l-emerald-500">
                  <div className="flex items-center justify-between font-pixel text-emerald-300 text-xs mb-1">
                    <span>GRADE 10: THE SENIOR BOARD FINALE</span>
                    <span className="text-emerald-400 font-bold text-[10px]">STATUS: FINAL LEVEL</span>
                  </div>
                  <p className="text-slate-300">
                    1. Complete the senior Board Examination paper with flying colors.<br />
                    2. Walk to the School Gate under the blooming cherry blossoms for the ultimate showdown against rival Takeshi.<br />
                    3. Select choice #1: <em>"My knowledge speaks through my results, Takeshi. Your perception was always your own cage."</em><br />
                    4. The graduation ceremony triggers, and the game celebrates with:<br />
                    <strong className="text-emerald-400 font-mono">"GRADE 10 LAST LEVEL: COMPLETED! ALL TASKS ACROSS ALL 10 GRADES 100% COMPLETE!"</strong>
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="bg-slate-950 border-t border-slate-800 p-3 sm:px-6 flex items-center justify-between">
          <div className="flex items-center gap-2">
            {onOpenSquad && (
              <button
                onClick={() => {
                  sounds.playSelect();
                  onClose();
                  onOpenSquad();
                }}
                className="px-3 py-1.5 bg-purple-900/80 hover:bg-purple-800 text-purple-200 border border-purple-500 rounded font-pixel text-xs cursor-pointer active:scale-95"
              >
                👥 VIEW 6-MEMBER SQUAD
              </button>
            )}

            {onOpenGradeSelect && (
              <button
                onClick={() => {
                  sounds.playSelect();
                  onClose();
                  onOpenGradeSelect();
                }}
                className="px-3 py-1.5 bg-amber-600 hover:bg-amber-500 text-slate-950 font-bold rounded font-pixel text-xs border border-amber-300 cursor-pointer active:scale-95"
              >
                🎓 SELECT GRADE
              </button>
            )}
          </div>

          <button
            onClick={() => {
              sounds.playSuccess();
              onClose();
            }}
            className="px-6 py-2 bg-sky-600 hover:bg-sky-500 text-white rounded font-pixel text-xs border border-sky-400 cursor-pointer active:scale-95 shadow font-bold"
          >
            LET'S PLAY! ▶
          </button>
        </div>
      </div>
    </div>
  );
};
