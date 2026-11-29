import { BodyBuildType } from '../types/arena';

export interface WebcamVisionSnapshot {
  dx: number; // -1 .. 1 horizontal lean/step
  jump: boolean;
  crouchBlock: boolean;
  punch: boolean;
  kick: boolean;
  chargeAura: boolean;
  laserVision: boolean;
  detectedAction: string;
  bodyBuild: BodyBuildType;
  bodyScale: number;
  shirtHex: string;
  hairHex: string;
}

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((x) => x.toString(16).padStart(2, '0'))
      .join('')
  );
}

export class WebcamMotionTracker {
  private stream: MediaStream | null = null;
  private video: HTMLVideoElement | null = null;
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private prevFrame: Uint8ClampedArray | null = null;
  private actionCooldown = 0;
  private jumpCooldown = 0;
  private running = false;

  private readonly width = 160;
  private readonly height = 120;

  constructor() {
    this.canvas = document.createElement('canvas');
    this.canvas.width = this.width;
    this.canvas.height = this.height;
    const context = this.canvas.getContext('2d', { willReadFrequently: true });
    if (!context) {
      throw new Error('Canvas 2D context unavailable');
    }
    this.ctx = context;
  }

  public async start(previewVideoEl?: HTMLVideoElement | null): Promise<void> {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      throw new Error('Webcam API is not supported in this browser.');
    }

    this.stream = await navigator.mediaDevices.getUserMedia({
      video: { width: { ideal: 320 }, height: { ideal: 240 }, facingMode: 'user' },
      audio: false,
    });

    const vid = previewVideoEl || document.createElement('video');
    vid.srcObject = this.stream;
    vid.muted = true;
    vid.playsInline = true;
    await vid.play();

    this.video = vid;
    this.prevFrame = null;
    this.running = true;
  }

  public stop(): void {
    this.running = false;
    if (this.stream) {
      this.stream.getTracks().forEach((t) => t.stop());
      this.stream = null;
    }
    if (this.video) {
      this.video.srcObject = null;
      this.video = null;
    }
    this.prevFrame = null;
  }

  public isRunning(): boolean {
    return this.running && Boolean(this.video && this.video.readyState >= 2);
  }

  /**
   * Analyzes mirrored webcam frame for VR-style motion mirroring + player silhouette build & colors.
   */
  public analyzeFrame(dt: number): WebcamVisionSnapshot | null {
    if (!this.isRunning() || !this.video) return null;

    this.actionCooldown = Math.max(0, this.actionCooldown - dt);
    this.jumpCooldown = Math.max(0, this.jumpCooldown - dt);

    // Draw mirrored so moving left on screen maps to character moving left
    this.ctx.save();
    this.ctx.translate(this.width, 0);
    this.ctx.scale(-1, 1);
    this.ctx.drawImage(this.video, 0, 0, this.width, this.height);
    this.ctx.restore();

    const frame = this.ctx.getImageData(0, 0, this.width, this.height).data;
    const w = this.width;
    const h = this.height;

    // 1. Estimate background brightness from outer corners for silhouette width ratio
    let bgR = 0;
    let bgG = 0;
    let bgB = 0;
    let bgSamples = 0;
    for (let y = 8; y < 44; y += 4) {
      for (const x of [6, 12, w - 12, w - 6]) {
        const idx = (y * w + x) * 4;
        bgR += frame[idx];
        bgG += frame[idx + 1];
        bgB += frame[idx + 2];
        bgSamples++;
      }
    }
    bgR /= Math.max(1, bgSamples);
    bgG /= Math.max(1, bgSamples);
    bgB /= Math.max(1, bgSamples);

    let fgTorsoCount = 0;
    let torsoSampleTotal = 0;
    let fgCenterSumX = 0;
    let fgCenterCount = 0;

    // Sample torso band (y = 58..112) to estimate body width & shirt color
    let shirtR = 0;
    let shirtG = 0;
    let shirtB = 0;
    let shirtCount = 0;

    for (let y = 58; y < 112; y += 3) {
      for (let x = 16; x < w - 16; x += 3) {
        const idx = (y * w + x) * 4;
        const r = frame[idx];
        const g = frame[idx + 1];
        const b = frame[idx + 2];
        const diffFromBg = Math.abs(r - bgR) + Math.abs(g - bgG) + Math.abs(b - bgB);
        torsoSampleTotal++;
        if (diffFromBg > 58) {
          fgTorsoCount++;
          fgCenterSumX += x;
          fgCenterCount++;
        }
        if (x >= 56 && x <= 104 && y >= 72 && y <= 108) {
          shirtR += r;
          shirtG += g;
          shirtB += b;
          shirtCount++;
        }
      }
    }

    // Sample upper-center hair color (y = 14..34, x = 66..94)
    let hairR = 0;
    let hairG = 0;
    let hairB = 0;
    let hairCount = 0;
    for (let y = 14; y < 34; y += 3) {
      for (let x = 66; x < 94; x += 3) {
        const idx = (y * w + x) * 4;
        hairR += frame[idx];
        hairG += frame[idx + 1];
        hairB += frame[idx + 2];
        hairCount++;
      }
    }

    const fillRatio = fgTorsoCount / Math.max(1, torsoSampleTotal);
    let bodyBuild: BodyBuildType = 'athletic';
    let bodyScale = 1.0;
    if (fillRatio >= 0.52) {
      bodyBuild = 'heavy';
      bodyScale = 1.38;
    } else if (fillRatio <= 0.27) {
      bodyBuild = 'slim';
      bodyScale = 0.86;
    }

    // Horizontal lean/step from foreground center of mass
    let dx = 0;
    if (fgCenterCount > 15) {
      const comNorm = (fgCenterSumX / fgCenterCount - w / 2) / (w * 0.25);
      if (Math.abs(comNorm) > 0.22) {
        dx = Math.max(-1, Math.min(1, comNorm));
      }
    }

    // 2. Optical Frame-Differencing for Motion Gestures (Punch, Kick, Jump, Block, Aura, Laser)
    let upperMotion = 0;
    let leftWingMotion = 0;
    let rightWingMotion = 0;
    let lowerMotion = 0;
    let headMotion = 0;

    if (this.prevFrame) {
      for (let y = 4; y < h - 4; y += 2) {
        for (let x = 4; x < w - 4; x += 2) {
          const idx = (y * w + x) * 4;
          const delta =
            (Math.abs(frame[idx] - this.prevFrame[idx]) +
              Math.abs(frame[idx + 1] - this.prevFrame[idx + 1]) +
              Math.abs(frame[idx + 2] - this.prevFrame[idx + 2])) /
            3;
          if (delta > 28) {
            if (y < 36) upperMotion++;
            if (y >= 16 && y <= 46 && x >= 55 && x <= 105) headMotion++;
            if (x < 48 && y >= 32 && y <= 98) leftWingMotion++;
            if (x > w - 48 && y >= 32 && y <= 98) rightWingMotion++;
            if (y > 88) lowerMotion++;
          }
        }
      }
    }

    this.prevFrame = new Uint8ClampedArray(frame);

    let punch = false;
    let kick = false;
    let jump = false;
    let crouchBlock = false;
    let chargeAura = false;
    let laserVision = false;
    let detectedAction = 'TRACKING READY';

    if (upperMotion > 75 && leftWingMotion > 35 && rightWingMotion > 35) {
      chargeAura = true;
      detectedAction = '⚡ BOTH HANDS UP: CHARGE KI!';
    } else if (upperMotion > 68 && this.jumpCooldown <= 0) {
      jump = true;
      this.jumpCooldown = 0.65;
      detectedAction = '🦘 JUMP DETECTED!';
    } else if (lowerMotion > 70 && upperMotion < 20) {
      crouchBlock = true;
      detectedAction = '🛡️ DUCK / GUARD BLOCK!';
    } else if (this.actionCooldown <= 0) {
      if (rightWingMotion > 52) {
        punch = true;
        this.actionCooldown = 0.34;
        detectedAction = '👊 RIGHT STRIKE -> PUNCH!';
      } else if (leftWingMotion > 52) {
        kick = true;
        this.actionCooldown = 0.38;
        detectedAction = '🥋 LEFT STRIKE -> KICK!';
      } else if (headMotion > 58) {
        laserVision = true;
        this.actionCooldown = 0.9;
        detectedAction = '👁️ HEAD LOCK -> LASER VISION!';
      } else if (dx < -0.25) {
        detectedAction = '◀ STEPPING LEFT';
      } else if (dx > 0.25) {
        detectedAction = '▶ STEPPING RIGHT';
      }
    }

    return {
      dx,
      jump,
      crouchBlock,
      punch,
      kick,
      chargeAura,
      laserVision,
      detectedAction,
      bodyBuild,
      bodyScale,
      shirtHex: rgbToHex(shirtR / Math.max(1, shirtCount), shirtG / Math.max(1, shirtCount), shirtB / Math.max(1, shirtCount)),
      hairHex: rgbToHex(hairR / Math.max(1, hairCount), hairG / Math.max(1, hairCount), hairB / Math.max(1, hairCount)),
    };
  }
}
