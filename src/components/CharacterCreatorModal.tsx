import React, { useEffect, useRef, useState } from 'react';
import {
  AccessoryType,
  AvatarCustomization,
  BodyBuildType,
  HairStyleType,
  TrainerGender,
} from '../types/arena';
import {
  loadSavedAvatarCustomization,
  PLAYABLE_FIGHTERS,
  saveAvatarCustomization,
} from '../data/arenaRoster';
import { getCharacterPortrait } from '../assets/gameAssets';
import { sounds } from '../utils/audio';
import { WebcamMotionTracker } from '../utils/webcamVision';

interface CharacterCreatorModalProps {
  is3DMode?: boolean;
  onSave: (style: AvatarCustomization) => void;
  onClose: () => void;
}

const HAIR_OPTIONS: { id: HairStyleType; label: string }[] = [
  { id: 'spiky', label: 'Spiky Anime' },
  { id: 'twintail', label: 'Twin Tails' },
  { id: 'hood', label: 'Shadow Hood' },
  { id: 'slick', label: 'Slick Back' },
  { id: 'headband', label: 'Dojo Headband' },
];

const ACCESSORY_OPTIONS: { id: AccessoryType; label: string }[] = [
  { id: 'none', label: 'None' },
  { id: 'visor', label: 'Laser Visor' },
  { id: 'scarf', label: 'Ninja Scarf' },
  { id: 'halo', label: 'Ki Halo' },
];

const BUILD_OPTIONS: { id: BodyBuildType; label: string; scale: number; perk: string }[] = [
  { id: 'slim', label: 'Slim', scale: 0.86, perk: 'Agile & Compact Frame' },
  { id: 'athletic', label: 'Athletic', scale: 1.0, perk: 'Balanced All-Rounder' },
  { id: 'heavy', label: 'Heavy / Power', scale: 1.38, perk: '+30 HP & +35% Body Slam/Rollout/Seismic Toss' },
];

const QUICK_COLORS = [
  '#2563eb',
  '#dc2626',
  '#db2777',
  '#7c3aed',
  '#059669',
  '#ea580c',
  '#facc15',
  '#0f172a',
  '#f8fafc',
];

export const CharacterCreatorModal: React.FC<CharacterCreatorModalProps> = ({
  is3DMode = true,
  onSave,
  onClose,
}) => {
  const [style, setStyle] = useState<AvatarCustomization>(() => loadSavedAvatarCustomization());
  const [scanningCam, setScanningCam] = useState(false);
  const [camMessage, setCamMessage] = useState<string | null>(null);
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const camVideoRef = useRef<HTMLVideoElement | null>(null);
  const camTrackerRef = useRef<WebcamMotionTracker | null>(null);

  const filteredStarters = PLAYABLE_FIGHTERS.filter((f) => f.gender === style.gender);

  const handleSelectGender = (gender: TrainerGender) => {
    sounds.playSelect();
    const firstMatch = PLAYABLE_FIGHTERS.find((f) => f.gender === gender) || PLAYABLE_FIGHTERS[0];
    setStyle((prev) => ({
      ...prev,
      gender,
      starterId: firstMatch.id,
      displayName: firstMatch.name,
      hairStyle: firstMatch.hairStyle,
      hairColor: firstMatch.hairColor,
      primaryColor: firstMatch.primaryColor,
      secondaryColor: firstMatch.secondaryColor,
      skinColor: firstMatch.skinColor,
      auraColor: firstMatch.auraColor,
      bodyScale: firstMatch.bodyScale,
      bodyBuild:
        firstMatch.bodyScale >= 1.2 ? 'heavy' : firstMatch.bodyScale <= 0.9 ? 'slim' : 'athletic',
    }));
  };

  const handleSelectStarter = (id: string) => {
    sounds.playSelect();
    const f = PLAYABLE_FIGHTERS.find((p) => p.id === id);
    if (!f) return;
    setStyle((prev) => ({
      ...prev,
      starterId: f.id,
      displayName: f.name,
      hairStyle: f.hairStyle,
      hairColor: f.hairColor,
      primaryColor: f.primaryColor,
      secondaryColor: f.secondaryColor,
      skinColor: f.skinColor,
      auraColor: f.auraColor,
      bodyScale: f.bodyScale,
      bodyBuild: f.bodyScale >= 1.2 ? 'heavy' : f.bodyScale <= 0.9 ? 'slim' : 'athletic',
    }));
  };

  const handleScanFromWebcam = async () => {
    if (scanningCam) {
      camTrackerRef.current?.stop();
      setScanningCam(false);
      return;
    }
    try {
      setCamMessage('Starting camera to detect your build & outfit colors...');
      setScanningCam(true);
      if (!camTrackerRef.current) camTrackerRef.current = new WebcamMotionTracker();
      requestAnimationFrame(async () => {
        try {
          await camTrackerRef.current?.start(camVideoRef.current);
          setTimeout(() => {
            const snap = camTrackerRef.current?.analyzeFrame(0.05);
            if (snap) {
              sounds.playSuccess();
              setStyle((prev) => ({
                ...prev,
                bodyBuild: snap.bodyBuild,
                bodyScale: snap.bodyScale,
                primaryColor: snap.shirtHex,
                hairColor: snap.hairHex,
              }));
              setCamMessage(
                `Detected ${snap.bodyBuild.toUpperCase()} build (${snap.bodyScale.toFixed(2)}x) + outfit & hair colors!`
              );
            } else {
              setCamMessage('Camera ready — step back slightly and click Scan again.');
            }
            camTrackerRef.current?.stop();
            setScanningCam(false);
          }, 900);
        } catch (err) {
          setScanningCam(false);
          setCamMessage(err instanceof Error ? err.message : 'Camera access denied.');
        }
      });
    } catch (err) {
      setScanningCam(false);
      setCamMessage(err instanceof Error ? err.message : 'Camera unavailable.');
    }
  };

  useEffect(() => {
    return () => {
      camTrackerRef.current?.stop();
    };
  }, []);

  // Live Animated Character Preview Canvas
  useEffect(() => {
    const canvas = previewCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let t = 0;

    const draw = () => {
      t += 0.03;
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      // Arena spotlight backdrop
      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, '#0f172a');
      bg.addColorStop(1, '#1e1b4b');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      const cx = w / 2;
      const floorY = h - 32 + Math.sin(t * 2) * 2;
      const scaleW = style.bodyScale;
      const torsoHalfW = 20 * scaleW;

      // Aura glow behind character
      const grad = ctx.createRadialGradient(cx, floorY - 72, 10, cx, floorY - 72, 85 * scaleW);
      grad.addColorStop(0, style.auraColor + '88');
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, floorY - 72, 85 * scaleW, 0, Math.PI * 2);
      ctx.fill();

      // Ground ring
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.beginPath();
      ctx.ellipse(cx, h - 22, 42 * scaleW, 10, 0, 0, Math.PI * 2);
      ctx.fill();

      // Legs
      ctx.strokeStyle = style.secondaryColor;
      ctx.lineWidth = 13 * Math.min(1.3, scaleW);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx - 10 * scaleW, floorY - 46);
      ctx.lineTo(cx - 16 * scaleW, floorY - 6);
      ctx.moveTo(cx + 10 * scaleW, floorY - 46);
      ctx.lineTo(cx + 16 * scaleW, floorY - 6);
      ctx.stroke();

      // Torso
      ctx.fillStyle = style.primaryColor;
      ctx.beginPath();
      ctx.roundRect(cx - torsoHalfW, floorY - 96, torsoHalfW * 2, 52, 10 * scaleW);
      ctx.fill();

      if (scaleW >= 1.2) {
        ctx.fillStyle = 'rgba(255,255,255,0.16)';
        ctx.beginPath();
        ctx.ellipse(cx, floorY - 70, torsoHalfW * 0.72, 16, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Belt
      ctx.fillStyle = style.auraColor;
      ctx.fillRect(cx - torsoHalfW, floorY - 56, torsoHalfW * 2, 7);

      // Scarf accessory
      if (style.accessory === 'scarf') {
        ctx.fillStyle = '#f43f5e';
        ctx.fillRect(cx - torsoHalfW - 4, floorY - 98, torsoHalfW * 2 + 8, 8);
      }

      // Arms
      ctx.strokeStyle = style.skinColor;
      ctx.lineWidth = 11 * Math.min(1.25, scaleW);
      ctx.beginPath();
      ctx.moveTo(cx - torsoHalfW, floorY - 86);
      ctx.lineTo(cx - torsoHalfW - 14, floorY - 54);
      ctx.moveTo(cx + torsoHalfW, floorY - 86);
      ctx.lineTo(cx + torsoHalfW + 14, floorY - 54);
      ctx.stroke();

      // Head
      ctx.fillStyle = style.skinColor;
      ctx.beginPath();
      ctx.arc(cx, floorY - 115, 19, 0, Math.PI * 2);
      ctx.fill();

      // Hair
      ctx.fillStyle = style.hairColor;
      if (style.hairStyle === 'twintail') {
        ctx.beginPath();
        ctx.arc(cx, floorY - 120, 20, Math.PI, 0);
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(cx - 22, floorY - 108, 7, 18, 0.2, 0, Math.PI * 2);
        ctx.ellipse(cx + 22, floorY - 108, 7, 18, -0.2, 0, Math.PI * 2);
        ctx.fill();
      } else if (style.hairStyle === 'hood') {
        ctx.beginPath();
        ctx.arc(cx, floorY - 116, 24, Math.PI * 0.78, Math.PI * 2.22);
        ctx.closePath();
        ctx.fill();
      } else if (style.hairStyle === 'headband') {
        ctx.beginPath();
        ctx.arc(cx, floorY - 120, 20, Math.PI, 0);
        ctx.fill();
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(cx - 20, floorY - 125, 40, 6);
      } else if (style.hairStyle === 'slick') {
        ctx.beginPath();
        ctx.ellipse(cx, floorY - 130, 21, 9, 0, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.moveTo(cx - 20, floorY - 119);
        ctx.lineTo(cx - 25, floorY - 140);
        ctx.lineTo(cx - 10, floorY - 132);
        ctx.lineTo(cx, floorY - 148);
        ctx.lineTo(cx + 10, floorY - 132);
        ctx.lineTo(cx + 25, floorY - 140);
        ctx.lineTo(cx + 20, floorY - 119);
        ctx.closePath();
        ctx.fill();
      }

      // Eyes or Visor
      if (style.accessory === 'visor') {
        ctx.fillStyle = style.laserColor;
        ctx.fillRect(cx - 12, floorY - 120, 24, 6);
      } else {
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(cx - 9, floorY - 118, 5, 4);
        ctx.fillRect(cx + 4, floorY - 118, 5, 4);
      }

      if (style.accessory === 'halo') {
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(cx, floorY - 152, 16, 5, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [style]);

  const handleSave = () => {
    sounds.playSuccess();
    saveAvatarCustomization(style);
    onSave(style);
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/85 z-50 flex items-center justify-center p-3 overflow-y-auto">
      <div className="w-full max-w-4xl bg-slate-900 border-4 border-amber-400 rounded-xl shadow-2xl p-4 flex flex-col gap-4 max-h-[94vh] overflow-y-auto">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-700 pb-3">
          <div>
            <h2 className="font-pixel text-base text-amber-300">
              🎭 POKEMON TRAINER PICKER & CHARACTER STYLING STUDIO
            </h2>
            <p className="text-xs font-mono text-slate-300 mt-1">
              Choose Boy or Girl, pick your Starter, customize Body Build (Slim / Athletic / Heavy) or scan via Webcam!
            </p>
          </div>
          <button
            onClick={onClose}
            className="px-3 py-1.5 rounded bg-red-900 hover:bg-red-800 border border-red-500 text-xs font-pixel text-white cursor-pointer"
          >
            ✕ Close
          </button>
        </div>

        {/* Step 1: Pokemon-Style Boy or Girl Selector */}
        <div className="bg-slate-950 border border-slate-800 rounded-lg p-3 flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-pixel text-xs text-sky-300">
              1. ARE YOU A BOY OR A GIRL?
            </span>
            <div className="flex gap-2">
              <button
                onClick={() => handleSelectGender('boy')}
                className={`px-4 py-1.5 rounded-lg font-pixel text-xs border-2 cursor-pointer ${
                  style.gender === 'boy'
                    ? 'bg-sky-600 border-sky-300 text-white font-bold shadow'
                    : 'bg-slate-900 border-slate-700 text-slate-300'
                }`}
              >
                👦 BOY TRAINER
              </button>
              <button
                onClick={() => handleSelectGender('girl')}
                className={`px-4 py-1.5 rounded-lg font-pixel text-xs border-2 cursor-pointer ${
                  style.gender === 'girl'
                    ? 'bg-pink-600 border-pink-300 text-white font-bold shadow'
                    : 'bg-slate-900 border-slate-700 text-slate-300'
                }`}
              >
                👧 GIRL TRAINER
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2">
            {filteredStarters.map((f) => (
              <button
                key={f.id}
                onClick={() => handleSelectStarter(f.id)}
                className={`p-2 rounded-lg border text-left flex items-center gap-2 cursor-pointer transition-all ${
                  style.starterId === f.id
                    ? 'bg-amber-950/70 border-amber-400 ring-2 ring-amber-400/50'
                    : 'bg-slate-900 hover:bg-slate-800 border-slate-700'
                }`}
              >
                <img
                  src={getCharacterPortrait(f.id, is3DMode)}
                  alt={f.name}
                  className="w-9 h-9 rounded-full object-cover border border-slate-600 shrink-0"
                />
                <div className="min-w-0">
                  <div className="font-pixel text-[10px] text-white truncate">{f.name}</div>
                  <div className="text-[8px] font-mono text-amber-300 truncate">{f.title}</div>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Step 2: Live Preview + Body Build / Webcam + Styling Controls */}
        <div className="grid grid-cols-1 md:grid-cols-[230px_1fr] gap-4">
          {/* Live Character Canvas + Camera Scan */}
          <div className="bg-slate-950 border border-slate-800 rounded-lg p-3 flex flex-col items-center gap-2.5">
            <canvas
              ref={previewCanvasRef}
              width={200}
              height={210}
              className="rounded-lg border border-slate-700 w-full"
            />
            <input
              type="text"
              value={style.displayName}
              onChange={(e) => setStyle((p) => ({ ...p, displayName: e.target.value.slice(0, 16) }))}
              placeholder="Fighter Name"
              className="w-full bg-slate-900 border border-slate-700 rounded px-2.5 py-1 text-xs font-pixel text-center text-white"
            />
            <button
              onClick={handleScanFromWebcam}
              className="w-full py-2 px-2 rounded-lg bg-emerald-700 hover:bg-emerald-600 border border-emerald-400 text-white font-pixel text-[9px] cursor-pointer"
            >
              {scanningCam ? '⏳ SCANNING CAMERA...' : '📷 DETECT MY LOOK VIA WEBCAM'}
            </button>
            {scanningCam && (
              <video
                ref={camVideoRef}
                muted
                playsInline
                className="w-full h-24 object-cover rounded scale-x-[-1] border border-emerald-400"
              />
            )}
            {camMessage && (
              <div className="text-[10px] font-mono text-emerald-300 text-center leading-tight">
                {camMessage}
              </div>
            )}
          </div>

          {/* Styling Options */}
          <div className="bg-slate-950 border border-slate-800 rounded-lg p-3 flex flex-col gap-3">
            {/* Body Build */}
            <div>
              <div className="text-[10px] font-pixel text-amber-300 mb-1.5">
                2. BODY BUILD (ADAPTS HITBOX, BODY SLAM & ROLLOUT POWER):
              </div>
              <div className="grid grid-cols-3 gap-2">
                {BUILD_OPTIONS.map((b) => (
                  <button
                    key={b.id}
                    onClick={() => {
                      sounds.playSelect();
                      setStyle((p) => ({ ...p, bodyBuild: b.id, bodyScale: b.scale }));
                    }}
                    className={`p-2 rounded-lg border text-left cursor-pointer ${
                      style.bodyBuild === b.id
                        ? 'bg-emerald-900/60 border-emerald-400 text-white'
                        : 'bg-slate-900 border-slate-700 text-slate-300'
                    }`}
                  >
                    <div className="font-pixel text-[10px]">{b.label}</div>
                    <div className="text-[9px] font-mono text-emerald-300 mt-0.5 leading-tight">
                      {b.perk}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Hair Style */}
            <div>
              <div className="text-[10px] font-pixel text-sky-300 mb-1.5">3. HAIRSTYLE:</div>
              <div className="flex flex-wrap gap-1.5">
                {HAIR_OPTIONS.map((h) => (
                  <button
                    key={h.id}
                    onClick={() => {
                      sounds.playSelect();
                      setStyle((p) => ({ ...p, hairStyle: h.id }));
                    }}
                    className={`px-2.5 py-1 rounded text-[10px] font-pixel border cursor-pointer ${
                      style.hairStyle === h.id
                        ? 'bg-sky-600 border-sky-300 text-white font-bold'
                        : 'bg-slate-900 border-slate-700 text-slate-300'
                    }`}
                  >
                    {h.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Accessory */}
            <div>
              <div className="text-[10px] font-pixel text-purple-300 mb-1.5">4. GEAR & ACCESSORY:</div>
              <div className="flex flex-wrap gap-1.5">
                {ACCESSORY_OPTIONS.map((a) => (
                  <button
                    key={a.id}
                    onClick={() => {
                      sounds.playSelect();
                      setStyle((p) => ({ ...p, accessory: a.id }));
                    }}
                    className={`px-2.5 py-1 rounded text-[10px] font-pixel border cursor-pointer ${
                      style.accessory === a.id
                        ? 'bg-purple-600 border-purple-300 text-white font-bold'
                        : 'bg-slate-900 border-slate-700 text-slate-300'
                    }`}
                  >
                    {a.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Color Pickers */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-1">
              {[
                { key: 'primaryColor' as const, label: 'Outfit / Gi Color' },
                { key: 'hairColor' as const, label: 'Hair Color' },
                { key: 'auraColor' as const, label: 'Ki Aura Color' },
                { key: 'laserColor' as const, label: 'Laser Vision Beam' },
                { key: 'secondaryColor' as const, label: 'Pants / Boots' },
              ].map((field) => (
                <div key={field.key} className="bg-slate-900 border border-slate-800 rounded p-2">
                  <div className="flex items-center justify-between text-[9px] font-pixel text-slate-300 mb-1">
                    <span>{field.label}</span>
                    <input
                      type="color"
                      value={style[field.key]}
                      onChange={(e) => setStyle((p) => ({ ...p, [field.key]: e.target.value }))}
                      className="w-5 h-5 rounded cursor-pointer bg-transparent border-0"
                    />
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {QUICK_COLORS.slice(0, 6).map((c) => (
                      <button
                        key={c}
                        onClick={() => setStyle((p) => ({ ...p, [field.key]: c }))}
                        className="w-4 h-4 rounded-full border border-white/40 cursor-pointer"
                        style={{ backgroundColor: c }}
                        title={c}
                      />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Footer Save */}
        <div className="flex justify-end gap-3 border-t border-slate-800 pt-3">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-pixel text-xs cursor-pointer"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            className="px-5 py-2 rounded-lg bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 font-pixel text-xs font-bold cursor-pointer shadow-lg"
          >
            ✓ SAVE TRAINER & ENTER ARENA
          </button>
        </div>
      </div>
    </div>
  );
};
