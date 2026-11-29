import React, { useState, useEffect } from 'react';
import { sounds } from '../utils/audio';
import { GAME_ASSETS } from '../assets/gameAssets';

interface HospitalCutsceneProps {
  onComplete: () => void;
}

export const HospitalCutscene: React.FC<HospitalCutsceneProps> = ({ onComplete }) => {
  const [phase, setPhase] = useState<1 | 2 | 3>(1);

  useEffect(() => {
    // Cinematic timing
    const t1 = setTimeout(() => {
      setPhase(2); // Fade to black
    }, 3200);

    const t2 = setTimeout(() => {
      setPhase(3); // Hospital ward awakening
      sounds.playSuccess();
    }, 6000);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, []);

  return (
    <div className="relative w-full max-w-4xl mx-auto h-[480px] bg-slate-950 border-4 border-slate-700 rounded-lg shadow-2xl overflow-hidden font-sans select-none flex flex-col justify-between">
      {/* Top Banner */}
      <div className="bg-slate-900 px-4 py-2 border-b-2 border-slate-700 flex items-center justify-between">
        <span className="font-pixel text-xs text-red-400">STORY EVENT</span>
        <span className="font-mono text-xs text-slate-400">Bicycle Incident</span>
      </div>

      {/* Main Visual Arena */}
      <div className="relative flex-1 bg-black flex items-center justify-center overflow-hidden">
        {/* Phase 1: Road Collision */}
        {phase === 1 && (
          <div className="relative w-full h-full bg-slate-900 flex flex-col items-center justify-center p-8 transition-opacity duration-1000">
            {/* Dark suburban road */}
            <div className="absolute inset-0 bg-gradient-to-b from-slate-900 via-slate-800 to-slate-950 opacity-90"></div>
            {/* Street lamps */}
            <div className="absolute top-10 left-12 w-2 h-32 bg-slate-600 rounded-t">
              <div className="w-12 h-6 -ml-5 bg-amber-200/40 rounded-full blur-md"></div>
            </div>
            {/* Fallen bicycle silhouette */}
            <div className="relative z-10 flex flex-col items-center">
              <div className="text-5xl mb-4">🚲💥</div>
              <div className="bg-slate-950/80 border border-slate-700 px-4 py-2 rounded text-slate-200 font-mono text-sm max-w-md text-center shadow-lg">
                The speeding sedan sped away into the darkness... The person responsible left the scene without looking back.
              </div>
            </div>
          </div>
        )}

        {/* Phase 2: Fade to Darkness */}
        {phase === 2 && (
          <div className="relative w-full h-full bg-black flex items-center justify-center p-8 transition-opacity duration-1000">
            <div className="font-pixel text-slate-400 text-sm tracking-widest animate-pulse text-center">
              ...and your vision slowly faded...
            </div>
          </div>
        )}

        {/* Phase 3: Hospital Awakening */}
        {phase === 3 && (
          <div className="relative w-full h-full bg-slate-950 flex flex-col items-center justify-center p-6 animate-fade-in overflow-hidden">
            {/* High-Fidelity Hospital Ward Backdrop */}
            <img
              src={GAME_ASSETS.hospitalWard}
              alt="Hospital Room"
              className="absolute inset-0 w-full h-full object-cover opacity-75 pointer-events-none"
            />
            <div className="absolute inset-0 bg-slate-950/40 backdrop-blur-[1px]"></div>

            {/* Hospital Room Overlay Card */}
            <div className="relative z-10 w-full max-w-lg bg-slate-950/85 border-2 border-slate-500 rounded-xl p-5 flex flex-col justify-between shadow-2xl backdrop-blur-md">
              {/* Cardiac Monitor & Hospital Badge */}
              <div className="flex justify-between items-start mb-4">
                <div className="w-28 h-16 bg-slate-950 border border-emerald-500/80 rounded-lg p-2 flex flex-col justify-between shadow">
                  <div className="text-[9px] font-mono text-emerald-400 font-bold flex items-center justify-between">
                    <span>BPM 72</span>
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping"></span>
                  </div>
                  <div className="w-full text-emerald-400 font-mono text-xs tracking-wider">
                    /\_/\_/\_
                  </div>
                </div>
                
                <div className="text-right">
                  <span className="bg-blue-600 text-white font-pixel text-[9px] px-2 py-0.5 rounded shadow">
                    WARD 304 · ICU
                  </span>
                  <div className="text-[10px] font-mono text-slate-300 mt-1">Status: Stable</div>
                </div>
              </div>

              {/* Patient Bed Visual */}
              <div className="w-full bg-slate-900/90 border border-slate-600 rounded-lg p-3.5 flex items-center gap-4 shadow-inner mb-3">
                <div className="relative w-16 h-16 rounded-full overflow-hidden border-2 border-slate-400 bg-slate-950 shrink-0 shadow">
                  <img
                    src={GAME_ASSETS.protagonistPortrait}
                    alt="Protagonist in Hospital"
                    className="w-full h-full object-cover filter contrast-125"
                  />
                  <div className="absolute top-1 inset-x-1 h-3 bg-white/90 rounded border border-slate-300 rotate-3 shadow"></div>
                </div>
                <div className="flex-1 text-slate-200 text-xs font-mono">
                  <div className="font-bold text-sky-300">Patient: Ren (Grade 6)</div>
                  <div className="text-slate-400 text-[11px] mt-0.5">
                    Hit-and-run collision near Sunrise High School perimeter road.
                  </div>
                </div>
              </div>

              <div className="text-center text-xs font-mono text-amber-200/90 italic bg-amber-950/40 p-2 rounded border border-amber-500/30">
                You wake up in a hospital bed with stitched wounds and a bandaged head...
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Continue Action */}
      <div className="bg-slate-900 p-3 border-t-2 border-slate-700 flex justify-between items-center">
        <span className="text-xs text-slate-400 font-mono">Chapter 6 Interlude</span>
        <button
          onClick={onComplete}
          className="px-5 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded font-pixel text-xs border border-blue-400 cursor-pointer shadow active:scale-95"
        >
          RETURN TO CLASSROOM [SPACE] ▶
        </button>
      </div>
    </div>
  );
};
