import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  ArenaStageTheme,
  ArenaVfxEvent,
  FighterRuntimeState,
} from '../types/arena';
import { getFighterById } from '../data/arenaRoster';

interface Projectile3D {
  id: string;
  x: number;
  y: number;
  icon: string;
}

interface BattleScene3DProps {
  fightersRef: React.MutableRefObject<FighterRuntimeState[]>;
  vfxRef: React.MutableRefObject<ArenaVfxEvent[]>;
  projectilesRef?: React.MutableRefObject<Projectile3D[]>;
  shakeRef: React.MutableRefObject<number>;
  stageTheme: ArenaStageTheme;
}

interface FighterRig3D {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  torso: THREE.Mesh;
  headGroup: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  auraCone: THREE.Mesh;
  shieldDome: THREE.Mesh;
  stealthEyes: THREE.Mesh;
  stealthShadowPool: THREE.Mesh;
  psychicHalo: THREE.Mesh;
  bodyMaterials: THREE.MeshStandardMaterial[];
  rigKey: string;
}

function detectSoftwareWebGL(renderer: THREE.WebGLRenderer): boolean {
  try {
    const gl = renderer.getContext();
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    if (!ext) return false;
    const rendererName = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '');
    return /SwiftShader|llvmpipe|Software Rasterizer|Microsoft Basic Render/i.test(rendererName);
  } catch {
    return false;
  }
}

function createArenaGridTexture(primary: string, line: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = primary;
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = line;
  ctx.lineWidth = 3;
  ctx.strokeRect(2, 2, 252, 252);
  ctx.beginPath();
  ctx.moveTo(128, 0);
  ctx.lineTo(128, 256);
  ctx.moveTo(0, 128);
  ctx.lineTo(256, 128);
  ctx.stroke();
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(14, 14);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function disposeObject3D(obj: THREE.Object3D) {
  obj.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (mesh.geometry) mesh.geometry.dispose();
    if (mesh.material) {
      if (Array.isArray(mesh.material)) mesh.material.forEach((m) => m.dispose());
      else mesh.material.dispose();
    }
  });
}

function getRigKey(f: FighterRuntimeState): string {
  const c = f.customStyle;
  return [
    f.fighterId,
    (f.bodyScale || 1).toFixed(2),
    c?.hairStyle || '',
    c?.primaryColor || '',
    c?.secondaryColor || '',
    c?.hairColor || '',
    c?.auraColor || '',
    c?.accessory || '',
  ].join('|');
}

function buildCompositeFighterRig(f: FighterRuntimeState): FighterRig3D {
  const palette = getFighterById(f.fighterId);
  const c = f.customStyle;
  const scaleW = Math.max(0.8, Math.min(1.5, f.bodyScale || palette.bodyScale || 1.0));
  const hairStyle = c?.hairStyle || palette.hairStyle || 'spiky';
  const primaryColor = c?.primaryColor || palette.primaryColor;
  const secondaryColor = c?.secondaryColor || palette.secondaryColor;
  const hairColor = c?.hairColor || palette.hairColor;
  const skinColor = c?.skinColor || palette.skinColor;
  const auraColor = c?.auraColor || palette.auraColor;
  const accessory = c?.accessory || 'none';

  const root = new THREE.Group(); // Pivot at feet (y = 0)
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const giMat = new THREE.MeshStandardMaterial({
    color: primaryColor,
    roughness: 0.45,
    metalness: 0.1,
  });
  const pantMat = new THREE.MeshStandardMaterial({
    color: secondaryColor,
    roughness: 0.58,
    metalness: 0.08,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: skinColor,
    roughness: 0.62,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: hairColor,
    roughness: 0.52,
  });
  const beltMat = new THREE.MeshStandardMaterial({
    color: auraColor,
    emissive: auraColor,
    emissiveIntensity: 0.3,
    roughness: 0.35,
  });
  const bodyMaterials = [giMat, pantMat, skinMat, hairMat, beltMat];

  // Left & Right Legs (wider stance for heavy build)
  const limbScale = Math.min(1.3, Math.max(0.85, scaleW));
  const makeLeg = (zOffset: number) => {
    const legGroup = new THREE.Group();
    legGroup.position.set(0, 0.72, zOffset * scaleW);
    const thigh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11 * limbScale, 0.095 * limbScale, 0.64, 10),
      pantMat
    );
    thigh.position.y = -0.32;
    thigh.castShadow = true;
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.14, 0.18 * limbScale), beltMat);
    shoe.position.set(0.05, -0.65, 0);
    shoe.castShadow = true;
    legGroup.add(thigh, shoe);
    return legGroup;
  };
  const leftLeg = makeLeg(-0.16);
  const rightLeg = makeLeg(0.16);
  bodyGroup.add(leftLeg, rightLeg);

  // Torso & Belt (Visibly thicker / heavy build when scaleW >= 1.2)
  const torso = new THREE.Mesh(
    new THREE.BoxGeometry(0.42 * scaleW, 0.76, 0.56 * scaleW),
    giMat
  );
  torso.position.y = 1.12;
  torso.castShadow = true;
  bodyGroup.add(torso);

  if (scaleW >= 1.18) {
    const belly = new THREE.Mesh(
      new THREE.SphereGeometry(0.32 * scaleW, 14, 12),
      giMat
    );
    belly.scale.set(1.0, 0.92, 1.05);
    belly.position.set(0.08 * scaleW, 1.02, 0);
    belly.castShadow = true;
    bodyGroup.add(belly);
  }

  const belt = new THREE.Mesh(
    new THREE.BoxGeometry(0.46 * scaleW, 0.12, 0.6 * scaleW),
    beltMat
  );
  belt.position.y = 0.8;
  bodyGroup.add(belt);

  if (accessory === 'scarf') {
    const scarfMat = new THREE.MeshStandardMaterial({ color: 0xf43f5e, roughness: 0.5 });
    bodyMaterials.push(scarfMat);
    const scarfRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.24 * scaleW, 0.06, 8, 16),
      scarfMat
    );
    scarfRing.rotation.x = Math.PI / 2;
    scarfRing.position.y = 1.48;
    bodyGroup.add(scarfRing);
  }

  // Head + Hairstyles
  const headGroup = new THREE.Group();
  headGroup.position.y = 1.72;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 14), skinMat);
  head.castShadow = true;
  headGroup.add(head);

  if (hairStyle === 'twintail') {
    const cap = new THREE.Mesh(
      new THREE.SphereGeometry(0.25, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.55),
      hairMat
    );
    headGroup.add(cap);
    for (const side of [-1, 1]) {
      const tail = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.38, 8), hairMat);
      tail.position.set(-0.16, 0.02, side * 0.24);
      tail.rotation.z = 2.6;
      tail.rotation.x = side * 0.3;
      headGroup.add(tail);
    }
  } else if (hairStyle === 'hood') {
    const hood = new THREE.Mesh(new THREE.SphereGeometry(0.285, 12, 12), hairMat);
    hood.position.set(-0.04, 0.02, 0);
    headGroup.add(hood);
  } else if (hairStyle === 'headband') {
    const cap = new THREE.Mesh(
      new THREE.SphereGeometry(0.25, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.52),
      hairMat
    );
    const bandMat = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0x991b1b });
    bodyMaterials.push(bandMat);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.255, 0.255, 0.07, 14), bandMat);
    band.position.y = 0.07;
    headGroup.add(cap, band);
  } else if (hairStyle === 'slick') {
    const slick = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 0.36), hairMat);
    slick.position.set(-0.04, 0.2, 0);
    headGroup.add(slick);
  } else {
    for (let i = 0; i < 5; i++) {
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.28, 6), hairMat);
      spike.position.set(-0.08 + i * 0.04, 0.24, (i - 2) * 0.08);
      spike.rotation.z = -0.25 + i * 0.12;
      headGroup.add(spike);
    }
  }

  if (accessory === 'visor') {
    const visorMat = new THREE.MeshStandardMaterial({
      color: c?.laserColor || 0xef4444,
      emissive: c?.laserColor || 0xef4444,
      emissiveIntensity: 0.75,
    });
    bodyMaterials.push(visorMat);
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.08, 0.34), visorMat);
    visor.position.set(0.21, 0.02, 0);
    headGroup.add(visor);
  }

  if (accessory === 'halo') {
    const haloMat = new THREE.MeshBasicMaterial({ color: 0xfde047 });
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.028, 8, 20), haloMat);
    halo.rotation.x = Math.PI / 2;
    halo.position.y = 0.44;
    headGroup.add(halo);
  }

  // Glowing Gengar/Lynx Stealth Eyes (hidden until stealthTimer > 0)
  const stealthEyes = new THREE.Mesh(
    new THREE.BoxGeometry(0.1, 0.06, 0.26),
    new THREE.MeshBasicMaterial({ color: 0xe879f9 })
  );
  stealthEyes.position.set(0.22, 0.03, 0);
  stealthEyes.visible = false;
  headGroup.add(stealthEyes);

  bodyGroup.add(headGroup);

  // Articulated Arms
  const makeArm = (zOffset: number) => {
    const armGroup = new THREE.Group();
    armGroup.position.set(0, 1.42, zOffset * scaleW);
    const armMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08 * limbScale, 0.07 * limbScale, 0.58, 8),
      skinMat
    );
    armMesh.position.y = -0.26;
    armMesh.castShadow = true;
    const fist = new THREE.Mesh(new THREE.SphereGeometry(0.11 * limbScale, 10, 10), beltMat);
    fist.position.y = -0.56;
    armGroup.add(armMesh, fist);
    return armGroup;
  };
  const leftArm = makeArm(-0.36);
  const rightArm = makeArm(0.36);
  bodyGroup.add(leftArm, rightArm);

  // Ground Shadow Sneak Pool (visible during first 30s when fighter body is hidden!)
  const stealthShadowPool = new THREE.Mesh(
    new THREE.CircleGeometry(0.75 * scaleW, 24),
    new THREE.MeshBasicMaterial({
      color: 0x6b21a8,
      transparent: true,
      opacity: 0.75,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  stealthShadowPool.rotation.x = -Math.PI / 2;
  stealthShadowPool.position.y = 0.04;
  stealthShadowPool.visible = false;
  root.add(stealthShadowPool);

  // Psychic Levitation Halo
  const psychicHalo = new THREE.Mesh(
    new THREE.TorusGeometry(0.72 * scaleW, 0.06, 8, 24),
    new THREE.MeshBasicMaterial({
      color: 0xe879f9,
      transparent: true,
      opacity: 0.85,
    })
  );
  psychicHalo.rotation.x = Math.PI / 2;
  psychicHalo.position.y = 1.1;
  psychicHalo.visible = false;
  root.add(psychicHalo);

  // DBZ Ki Flame Aura Cone
  const auraMat = new THREE.MeshBasicMaterial({
    color: auraColor,
    transparent: true,
    opacity: 0.35,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const auraCone = new THREE.Mesh(new THREE.ConeGeometry(0.85 * scaleW, 2.3, 12, 1, true), auraMat);
  auraCone.position.y = 1.15;
  auraCone.visible = false;
  root.add(auraCone);

  // Guard Shield Dome
  const shieldMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.28,
    wireframe: true,
  });
  const shieldDome = new THREE.Mesh(new THREE.SphereGeometry(0.95 * scaleW, 14, 12), shieldMat);
  shieldDome.position.set(0.35, 1.05, 0);
  shieldDome.visible = false;
  root.add(shieldDome);

  return {
    root,
    bodyGroup,
    torso,
    headGroup,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    auraCone,
    shieldDome,
    stealthEyes,
    stealthShadowPool,
    psychicHalo,
    bodyMaterials,
    rigKey: getRigKey(f),
  };
}

export const BattleScene3D: React.FC<BattleScene3DProps> = ({
  fightersRef,
  vfxRef,
  projectilesRef,
  shakeRef,
  stageTheme,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [webglFallback, setWebglFallback] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    } catch {
      setWebglFallback(true);
      return;
    }

    const isSoftwareGl = detectSoftwareWebGL(renderer);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(container.clientWidth || 860, container.clientHeight || 390);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;

    const skyColor =
      stageTheme === 'NAMEK_CLIFF' ? 0x10b981 : stageTheme === 'SHADOW_DOJO' ? 0x7c2d12 : 0x0f172a;
    scene.background = new THREE.Color(skyColor);
    scene.fog = new THREE.FogExp2(skyColor, 0.011);

    const camera = new THREE.PerspectiveCamera(
      46,
      (container.clientWidth || 860) / (container.clientHeight || 390),
      0.1,
      180
    );
    camera.position.set(0, 3.6, 11.2);

    // Bright dual-light rig so fighters are NEVER lost in shadows
    const hemi = new THREE.HemisphereLight(
      stageTheme === 'NAMEK_CLIFF' ? 0xa7f3d0 : 0xbae6fd,
      0x334155,
      1.05
    );
    scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xffffff, 1.55);
    sun.position.set(6, 14, 9);
    sun.castShadow = !isSoftwareGl;
    sun.shadow.mapSize.set(1024, 1024);
    scene.add(sun);

    const floorTex = createArenaGridTexture(
      stageTheme === 'NAMEK_CLIFF' ? '#047857' : stageTheme === 'SHADOW_DOJO' ? '#292524' : '#15803d',
      stageTheme === 'NAMEK_CLIFF' ? '#34d399' : stageTheme === 'SHADOW_DOJO' ? '#f97316' : '#86efac'
    );
    const floorGeo = new THREE.PlaneGeometry(140, 140);
    const floorMat = new THREE.MeshStandardMaterial({
      map: floorTex,
      roughness: 0.78,
      metalness: 0.08,
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    const ringGeo = new THREE.RingGeometry(5.5, 5.8, 48);
    const ringMat = new THREE.MeshBasicMaterial({
      color: stageTheme === 'NAMEK_CLIFF' ? 0xfacc15 : 0x38bdf8,
      side: THREE.DoubleSide,
    });
    const centerRing = new THREE.Mesh(ringGeo, ringMat);
    centerRing.rotation.x = -Math.PI / 2;
    centerRing.position.y = 0.02;
    scene.add(centerRing);

    const propGeo = new THREE.CylinderGeometry(0.55, 0.95, 6.5, 8);
    const propMat = new THREE.MeshStandardMaterial({
      color: stageTheme === 'NAMEK_CLIFF' ? 0x065f46 : 0x1e293b,
      roughness: 0.85,
    });
    for (let i = -3; i <= 3; i++) {
      if (i === 0) continue;
      const pillar = new THREE.Mesh(propGeo, propMat);
      pillar.position.set(i * 6.5, 3.2, -14 - Math.abs(i) * 2);
      scene.add(pillar);
    }

    const rigs = new Map<string, FighterRig3D>();
    const vfxGroup = new THREE.Group();
    const projectileGroup = new THREE.Group();
    scene.add(vfxGroup, projectileGroup);

    const _camTarget = new THREE.Vector3();
    const _desiredCamPos = new THREE.Vector3();
    let rafId = 0;
    let timerId = 0;
    let disposed = false;
    let elapsed = 0;

    const handleResize = () => {
      if (!container || disposed) return;
      const w = container.clientWidth || 860;
      const h = container.clientHeight || 390;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    const onContextLost = (e: Event) => {
      e.preventDefault();
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);

    const arenaXToWorld = (x: number) => (Math.max(40, Math.min(820, x)) - 430) / 52;
    const arenaYToWorld = (y: number) => Math.max(0, y) / 52;

    const rebuildVfxMeshes = () => {
      while (vfxGroup.children.length > 0) {
        const child = vfxGroup.children[0] as THREE.Mesh;
        vfxGroup.remove(child);
        if (child.geometry) child.geometry.dispose();
        if (child.material && !Array.isArray(child.material)) child.material.dispose();
      }

      for (const v of vfxRef.current) {
        const p = Math.min(1, v.elapsed / v.duration);
        const wx = arenaXToWorld(v.startX);
        const tx = arenaXToWorld(v.targetX);
        const wy = arenaYToWorld(v.startY) + 1.05;

        if (v.moveId === 'earth_power') {
          const spikeMat = new THREE.MeshStandardMaterial({
            color: 0xf97316,
            emissive: 0xef4444,
            emissiveIntensity: 0.9,
          });
          for (let i = -2; i <= 2; i++) {
            const h = Math.sin(p * Math.PI) * (2.6 - Math.abs(i) * 0.4);
            const spike = new THREE.Mesh(
              new THREE.ConeGeometry(0.32, Math.max(0.2, h), 6),
              spikeMat.clone()
            );
            spike.position.set(tx + i * 0.52, h * 0.5, 0);
            vfxGroup.add(spike);
          }
          spikeMat.dispose();
        } else if (v.moveId === 'thunder') {
          const bolt = new THREE.Mesh(
            new THREE.CylinderGeometry(0.14, 0.28, 7.5, 8),
            new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 1 - p * 0.5 })
          );
          bolt.position.set(tx, 3.75, 0);
          vfxGroup.add(bolt);
          const ring = new THREE.Mesh(
            new THREE.TorusGeometry(0.4 + p * 1.8, 0.08, 8, 24),
            new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
          );
          ring.rotation.x = Math.PI / 2;
          ring.position.set(tx, 0.12, 0);
          vfxGroup.add(ring);
        } else if (v.moveId === 'kamehameha') {
          const beamLen = Math.max(0.5, Math.min(11, p * 20));
          const sphere = new THREE.Mesh(
            new THREE.SphereGeometry(0.52, 12, 12),
            new THREE.MeshBasicMaterial({ color: 0xe0f2fe })
          );
          sphere.position.set(wx + v.facing * 0.65, wy, 0);
          vfxGroup.add(sphere);

          const beam = new THREE.Mesh(
            new THREE.CylinderGeometry(0.34, 0.34, beamLen, 12),
            new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.78 })
          );
          beam.rotation.z = Math.PI / 2;
          beam.position.set(wx + v.facing * (0.65 + beamLen / 2), wy, 0);
          vfxGroup.add(beam);

          const core = new THREE.Mesh(
            new THREE.CylinderGeometry(0.16, 0.16, beamLen, 10),
            new THREE.MeshBasicMaterial({ color: 0xffffff })
          );
          core.rotation.z = Math.PI / 2;
          core.position.set(wx + v.facing * (0.65 + beamLen / 2), wy, 0);
          vfxGroup.add(core);

          const endOrb = new THREE.Mesh(
            new THREE.SphereGeometry(0.46 + Math.sin(p * 18) * 0.12, 12, 12),
            new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.85 })
          );
          endOrb.position.set(wx + v.facing * (0.65 + beamLen), wy, 0);
          vfxGroup.add(endOrb);
        } else if (v.moveId === 'aura_spear') {
          if (p < 0.24) {
            // Phase 1: Charge swirling bluish-white ki orb cupped at hip
            const chargeX = wx - v.facing * 0.32;
            const chargeY = arenaYToWorld(v.startY) + 0.94;
            const pulseR = 0.24 + Math.sin(p * 36) * 0.04;

            const innerOrb = new THREE.Mesh(
              new THREE.SphereGeometry(pulseR, 14, 14),
              new THREE.MeshBasicMaterial({ color: 0xffffff })
            );
            innerOrb.position.set(chargeX, chargeY, 0);
            vfxGroup.add(innerOrb);

            const outerAura = new THREE.Mesh(
              new THREE.SphereGeometry(pulseR * 1.9, 14, 14),
              new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.55 })
            );
            outerAura.position.set(chargeX, chargeY, 0);
            vfxGroup.add(outerAura);

            const chargeRing = new THREE.Mesh(
              new THREE.TorusGeometry(pulseR * 2.1, 0.05, 8, 20),
              new THREE.MeshBasicMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.8 })
            );
            chargeRing.position.set(chargeX, chargeY, 0);
            chargeRing.rotation.set(p * 10, p * 8, 0);
            vfxGroup.add(chargeRing);
          } else {
            // Phase 2: Massive bluish-white beam passing directly through her cupped palms
            const bp = Math.min(1, (p - 0.24) / 0.32);
            const fade = p > 0.84 ? Math.max(0.12, 1 - (p - 0.84) / 0.16) : 1;
            const handX = wx + v.facing * 0.56;
            const handY = arenaYToWorld(v.startY) + 1.38;
            const beamLen = Math.max(0.8, bp * 12.5);

            // Inner pure-white sphere + sky-blue outer halo right inside cupped hands
            const handCore = new THREE.Mesh(
              new THREE.SphereGeometry(0.32 * fade, 14, 14),
              new THREE.MeshBasicMaterial({ color: 0xffffff })
            );
            handCore.position.set(handX, handY, 0);
            vfxGroup.add(handCore);

            const handHalo = new THREE.Mesh(
              new THREE.SphereGeometry(0.62 * fade, 14, 14),
              new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.52 * fade })
            );
            handHalo.position.set(handX, handY, 0);
            vfxGroup.add(handHalo);

            // Outer sky-blue energy beam overlapping into cupped hands
            const beamCenterX = handX + v.facing * (beamLen / 2 - 0.12);
            const outerBeam = new THREE.Mesh(
              new THREE.CylinderGeometry(0.46 * fade, 0.46 * fade, beamLen, 16),
              new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.55 * fade })
            );
            outerBeam.rotation.z = Math.PI / 2;
            outerBeam.position.set(beamCenterX, handY, 0);
            vfxGroup.add(outerBeam);

            // Blazing pure-white core beam
            const coreBeam = new THREE.Mesh(
              new THREE.CylinderGeometry(0.20 * fade, 0.20 * fade, beamLen, 12),
              new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.98 * fade })
            );
            coreBeam.rotation.z = Math.PI / 2;
            coreBeam.position.set(beamCenterX, handY, 0);
            vfxGroup.add(coreBeam);

            // 3 traveling shockwave rings along the beam
            for (let i = 0; i < 3; i++) {
              const frac = (p * 2.2 + i * 0.33) % 1;
              const ring = new THREE.Mesh(
                new THREE.TorusGeometry(0.58 * fade, 0.075, 8, 24),
                new THREE.MeshBasicMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.82 * fade })
              );
              ring.rotation.y = Math.PI / 2;
              ring.position.set(handX + v.facing * (beamLen * frac), handY, 0);
              vfxGroup.add(ring);
            }

            // Far-end impact flare
            const endX = handX + v.facing * beamLen;
            const endFlare = new THREE.Mesh(
              new THREE.SphereGeometry(0.68 * fade, 12, 12),
              new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.58 * fade })
            );
            endFlare.position.set(endX, handY, 0);
            vfxGroup.add(endFlare);

            const endCore = new THREE.Mesh(
              new THREE.SphereGeometry(0.36 * fade, 12, 12),
              new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.92 * fade })
            );
            endCore.position.set(endX, handY, 0);
            vfxGroup.add(endCore);
          }
        } else if (v.moveId === 'laser_vision') {
          const beamLen = Math.max(0.8, Math.min(11.5, p * 24));
          const eyeY = arenaYToWorld(v.startY) + 1.74;
          for (const zOff of [-0.08, 0.08]) {
            const beam = new THREE.Mesh(
              new THREE.CylinderGeometry(0.065, 0.065, beamLen, 8),
              new THREE.MeshBasicMaterial({
                color: new THREE.Color(v.color || '#ef4444'),
                transparent: true,
                opacity: 0.92,
              })
            );
            beam.rotation.z = Math.PI / 2;
            beam.position.set(wx + v.facing * (0.28 + beamLen / 2), eyeY, zOff);
            vfxGroup.add(beam);
          }
          const eyeFlash = new THREE.Mesh(
            new THREE.SphereGeometry(0.22, 10, 10),
            new THREE.MeshBasicMaterial({ color: 0xfef08a })
          );
          eyeFlash.position.set(wx + v.facing * 0.25, eyeY, 0);
          vfxGroup.add(eyeFlash);
        } else if (v.moveId === 'body_slam' || v.moveId === 'seismic_toss') {
          const wave = new THREE.Mesh(
            new THREE.TorusGeometry(0.5 + p * 2.5, 0.14, 10, 28),
            new THREE.MeshBasicMaterial({
              color: v.moveId === 'seismic_toss' ? 0x38bdf8 : 0xf97316,
              transparent: true,
              opacity: 1 - p * 0.8,
            })
          );
          wave.rotation.x = Math.PI / 2;
          wave.position.set(tx, 0.14, 0);
          vfxGroup.add(wave);
        } else if (v.moveId === 'rollout') {
          const rockRing = new THREE.Mesh(
            new THREE.TorusGeometry(0.65, 0.18, 8, 16),
            new THREE.MeshStandardMaterial({ color: 0xd97706, emissive: 0xfbbf24, emissiveIntensity: 0.45 })
          );
          rockRing.position.set(wx, 0.72, 0);
          rockRing.rotation.z = p * Math.PI * 6;
          vfxGroup.add(rockRing);
        } else if (v.moveId === 'shadow_sneak') {
          const cloakRing = new THREE.Mesh(
            new THREE.TorusGeometry(0.55 + p * 1.4, 0.12, 8, 22),
            new THREE.MeshBasicMaterial({ color: 0xc084fc, transparent: true, opacity: 0.9 - p * 0.6 })
          );
          cloakRing.rotation.x = Math.PI / 2;
          cloakRing.position.set(wx, 0.2, 0);
          vfxGroup.add(cloakRing);
        } else if (v.moveId === 'teleport') {
          for (const px of [wx, tx]) {
            const warpRing = new THREE.Mesh(
              new THREE.TorusGeometry(0.55 + p * 0.85, 0.09, 8, 22),
              new THREE.MeshBasicMaterial({ color: 0xa855f7, transparent: true, opacity: 1 - p * 0.7 })
            );
            warpRing.rotation.y = Math.PI / 2;
            warpRing.position.set(px, 1.1, 0);
            vfxGroup.add(warpRing);
          }
        } else if (v.moveId === 'psychic') {
          for (let i = 0; i < 3; i++) {
            const wave = new THREE.Mesh(
              new THREE.TorusGeometry(0.65 + ((p * 2 + i * 0.35) % 1) * 1.4, 0.09, 8, 24),
              new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0xd946ef : 0xf0abfc, transparent: true, opacity: 0.85 })
            );
            wave.rotation.x = Math.PI / 2;
            wave.position.set(tx, 0.45 + i * 0.65, 0);
            vfxGroup.add(wave);
          }
          const slamDisc = new THREE.Mesh(
            new THREE.TorusGeometry(0.5 + Math.abs(Math.sin(p * Math.PI * 3)) * 2.2, 0.14, 8, 26),
            new THREE.MeshBasicMaterial({ color: 0xe879f9, transparent: true, opacity: 0.78 })
          );
          slamDisc.rotation.x = Math.PI / 2;
          slamDisc.position.set(tx, 0.12, 0);
          vfxGroup.add(slamDisc);
        } else if (v.moveId === 'void_rift' || v.moveId === 'gravity_crush') {
          const core = new THREE.Mesh(
            new THREE.SphereGeometry(0.45 * Math.sin(p * Math.PI) + 0.12, 12, 12),
            new THREE.MeshBasicMaterial({ color: 0x09090b })
          );
          core.position.set(tx, 1.05, 0);
          vfxGroup.add(core);
          const ring = new THREE.Mesh(
            new THREE.TorusGeometry(0.85, 0.1, 8, 24),
            new THREE.MeshBasicMaterial({ color: new THREE.Color(v.color), transparent: true, opacity: 0.85 })
          );
          ring.position.set(tx, 1.05, 0);
          ring.rotation.set(p * 5, p * 4, 0);
          vfxGroup.add(ring);
        } else if (
          v.moveId === 'eclipse_beam' ||
          v.moveId === 'aurora_ray' ||
          v.moveId === 'plasma_railgun' ||
          v.moveId === 'spirit_dragon'
        ) {
          const beamLen = Math.max(0.6, Math.min(11.5, p * 22));
          const beam = new THREE.Mesh(
            new THREE.CylinderGeometry(0.32, 0.32, beamLen, 12),
            new THREE.MeshBasicMaterial({ color: new THREE.Color(v.color), transparent: true, opacity: 0.88 })
          );
          beam.rotation.z = Math.PI / 2;
          beam.position.set(wx + v.facing * (0.65 + beamLen / 2), wy, 0);
          vfxGroup.add(beam);
          const orb = new THREE.Mesh(
            new THREE.SphereGeometry(0.46, 12, 12),
            new THREE.MeshBasicMaterial({ color: new THREE.Color(v.accentColor) })
          );
          orb.position.set(wx + v.facing * 0.65, wy, 0);
          vfxGroup.add(orb);
        } else if (v.moveId === 'prism_heal' || v.moveId === 'cyber_emp') {
          const dome = new THREE.Mesh(
            new THREE.SphereGeometry(0.6 + p * 2.4, 14, 12),
            new THREE.MeshBasicMaterial({
              color: new THREE.Color(v.color),
              wireframe: true,
              transparent: true,
              opacity: 1 - p * 0.7,
            })
          );
          dome.position.set(wx, 1.0, 0);
          vfxGroup.add(dome);
        } else if (v.moveId === 'frost_nova' || v.moveId === 'crystal_aegis') {
          for (let i = -2; i <= 2; i++) {
            const shard = new THREE.Mesh(
              new THREE.OctahedronGeometry(0.34 * Math.sin(p * Math.PI) + 0.1, 0),
              new THREE.MeshStandardMaterial({
                color: new THREE.Color(v.color),
                emissive: new THREE.Color(v.accentColor),
                emissiveIntensity: 0.6,
              })
            );
            shard.position.set(tx + i * 0.55, 0.7, 0);
            vfxGroup.add(shard);
          }
        } else if (v.moveId === 'starfall_rain' || v.moveId === 'meteor_quaker') {
          const dropY = 6.2 - p * 5.6;
          for (let i = -1; i <= 1; i++) {
            const meteor = new THREE.Mesh(
              new THREE.DodecahedronGeometry(v.moveId === 'meteor_quaker' ? 0.55 : 0.3, 0),
              new THREE.MeshStandardMaterial({
                color: new THREE.Color(v.color),
                emissive: new THREE.Color(v.accentColor),
                emissiveIntensity: 0.8,
              })
            );
            meteor.position.set(tx + i * 0.75, Math.max(0.3, dropY + i * 0.4), 0);
            vfxGroup.add(meteor);
          }
        } else if (v.moveId === 'magma_geyser') {
          for (let i = -1; i <= 1; i++) {
            const h = Math.max(0.2, Math.sin(p * Math.PI) * 3.4);
            const geyser = new THREE.Mesh(
              new THREE.CylinderGeometry(0.28, 0.38, h, 8),
              new THREE.MeshStandardMaterial({ color: 0xea580c, emissive: 0xfde047, emissiveIntensity: 0.85 })
            );
            geyser.position.set(tx + i * 0.72, h * 0.5, 0);
            vfxGroup.add(geyser);
          }
        } else if (v.moveId === 'crimson_spirit_bomb') {
          const orbX = wx + (tx - wx) * Math.min(1, p * 1.35);
          const bomb = new THREE.Mesh(
            new THREE.SphereGeometry(0.75, 14, 14),
            new THREE.MeshStandardMaterial({ color: 0xdc2626, emissive: 0xfb923c, emissiveIntensity: 0.9 })
          );
          bomb.position.set(orbX, 2.4 - p * 1.5, 0);
          vfxGroup.add(bomb);
        } else if (v.moveId === 'flame_cyclone' || v.moveId === 'tempest_gale') {
          const cx = v.moveId === 'tempest_gale' ? wx + (tx - wx) * p : wx;
          const cone = new THREE.Mesh(
            new THREE.ConeGeometry(0.95, 3.2, 12, 1, true),
            new THREE.MeshBasicMaterial({
              color: new THREE.Color(v.color),
              wireframe: true,
              transparent: true,
              opacity: 0.85,
            })
          );
          cone.rotation.x = Math.PI;
          cone.rotation.y = p * 12;
          cone.position.set(cx, 1.6, 0);
          vfxGroup.add(cone);
        } else {
          const ring = new THREE.Mesh(
            new THREE.TorusGeometry(0.45 + p * 1.3, 0.09, 8, 20),
            new THREE.MeshBasicMaterial({
              color: new THREE.Color(v.color || '#fb7185'),
              transparent: true,
              opacity: 1 - p,
            })
          );
          ring.position.set(tx, 1.05, 0.2);
          vfxGroup.add(ring);
        }
      }

      // Render 3D thrown projectiles (Heavy Rock, School Desk, Energy Bomb)
      while (projectileGroup.children.length > 0) {
        const ch = projectileGroup.children[0] as THREE.Mesh;
        projectileGroup.remove(ch);
        if (ch.geometry) ch.geometry.dispose();
        if (ch.material && !Array.isArray(ch.material)) ch.material.dispose();
      }
      if (projectilesRef?.current) {
        for (const proj of projectilesRef.current) {
          const px = arenaXToWorld(proj.x);
          const py = arenaYToWorld(proj.y) + 0.35;
          let mesh: THREE.Mesh;
          if (proj.icon === '🪨') {
            mesh = new THREE.Mesh(
              new THREE.DodecahedronGeometry(0.44, 0),
              new THREE.MeshStandardMaterial({ color: 0x78716c, roughness: 0.9 })
            );
          } else if (proj.icon === '💣') {
            mesh = new THREE.Mesh(
              new THREE.SphereGeometry(0.38, 14, 14),
              new THREE.MeshStandardMaterial({ color: 0xdc2626, emissive: 0xf97316, emissiveIntensity: 0.7 })
            );
          } else {
            mesh = new THREE.Mesh(
              new THREE.BoxGeometry(0.62, 0.42, 0.52),
              new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.65 })
            );
          }
          mesh.position.set(px, py, 0);
          mesh.rotation.set(elapsed * 8, elapsed * 5, elapsed * 10);
          projectileGroup.add(mesh);
        }
      }
    };

    const tick = () => {
      if (disposed) return;
      elapsed += isSoftwareGl ? 0.032 : 0.016;

      const activeIds = new Set<string>();
      let minX = 0;
      let maxX = 0;

      fightersRef.current.forEach((f, idx) => {
        activeIds.add(f.id);
        const key = getRigKey(f);
        let rig = rigs.get(f.id);
        if (!rig || rig.rigKey !== key) {
          if (rig) {
            scene.remove(rig.root);
            disposeObject3D(rig.root);
          }
          rig = buildCompositeFighterRig(f);
          rigs.set(f.id, rig);
          scene.add(rig.root);
        }

        const wx = arenaXToWorld(f.x);
        const wy = arenaYToWorld(f.y);
        if (idx === 0) {
          minX = wx;
          maxX = wx;
        } else {
          minX = Math.min(minX, wx);
          maxX = Math.max(maxX, wx);
        }

        rig.root.position.set(wx, wy, 0);
        rig.root.rotation.y = f.facing === 1 ? 0 : Math.PI;

        // Reset base transforms cleanly before applying active animation pose
        const walkSwing = f.action === 'walk' ? Math.sin(elapsed * 14) * 0.55 : 0;
        rig.leftLeg.rotation.z = walkSwing;
        rig.rightLeg.rotation.z = -walkSwing;
        rig.leftArm.rotation.x = 0;
        rig.rightArm.rotation.x = 0;
        rig.leftArm.rotation.z = -walkSwing * 0.7;
        rig.rightArm.rotation.z = walkSwing * 0.7;
        rig.torso.rotation.set(0, 0, 0);
        rig.headGroup.rotation.z = 0;
        rig.root.rotation.z = 0;

        if (f.action === 'rollout') {
          rig.root.position.y = wy + 0.75;
          rig.root.rotation.z = -elapsed * 16;
        } else if (f.action === 'punch') {
          rig.rightArm.rotation.z = Math.PI * 0.52;
          rig.leftArm.rotation.z = -0.55;
          rig.torso.rotation.z = -0.2;
          rig.torso.rotation.y = 0.28;
        } else if (f.action === 'kick') {
          rig.rightLeg.rotation.z = Math.PI * 0.54;
          rig.leftArm.rotation.z = 0.45;
          rig.rightArm.rotation.z = -0.4;
          rig.torso.rotation.z = 0.24;
        } else if (f.action === 'dash') {
          rig.torso.rotation.z = -0.36;
          rig.headGroup.rotation.z = 0.22;
          rig.leftArm.rotation.z = -0.85;
          rig.rightArm.rotation.z = -0.75;
          rig.leftLeg.rotation.z = 0.65;
          rig.rightLeg.rotation.z = -0.65;
        } else if (f.action === 'throw') {
          rig.leftArm.rotation.z = Math.PI * 0.68;
          rig.rightArm.rotation.z = Math.PI * 0.68;
          rig.torso.rotation.z = -0.24;
        } else if (f.action === 'psychic') {
          rig.leftArm.rotation.z = Math.PI * 0.44;
          rig.rightArm.rotation.z = Math.PI * 0.44;
          rig.torso.rotation.z = 0.08;
        } else if (f.action === 'special') {
          if (f.activeMove === 'aura_spear') {
            if (f.movePhase < 0.25) {
              // Goku hip-cupped Kamehameha charge stance
              rig.leftArm.rotation.z = -0.45;
              rig.rightArm.rotation.z = -0.45;
              rig.leftArm.rotation.x = 0.28;
              rig.rightArm.rotation.x = -0.28;
              rig.torso.rotation.y = -0.35;
              rig.torso.rotation.z = 0.12;
            } else {
              // Goku twin-palm forward Kamehameha thrust
              rig.leftArm.rotation.z = Math.PI * 0.5;
              rig.rightArm.rotation.z = Math.PI * 0.5;
              rig.leftArm.rotation.x = 0.32;
              rig.rightArm.rotation.x = -0.32;
              rig.torso.rotation.z = -0.18;
            }
          } else {
            rig.rightArm.rotation.z = Math.PI * 0.48;
            rig.leftArm.rotation.z = Math.PI * 0.36;
            rig.torso.rotation.z = -0.18;
          }
        } else if (f.action === 'charge') {
          rig.leftArm.rotation.z = -0.82;
          rig.rightArm.rotation.z = 0.85;
          rig.leftLeg.rotation.z = 0.26;
          rig.rightLeg.rotation.z = -0.26;
        } else if (f.blocking) {
          rig.leftArm.rotation.z = 0.92;
          rig.rightArm.rotation.z = 0.92;
        } else if (wy > 0.2) {
          rig.leftLeg.rotation.z = 0.45;
          rig.rightLeg.rotation.z = -0.38;
          rig.leftArm.rotation.z = 0.65;
          rig.rightArm.rotation.z = 0.55;
        } else if (f.action === 'ko') {
          rig.root.rotation.z = Math.PI / 2;
        } else if (f.action === 'hurt') {
          rig.torso.rotation.z = 0.34;
        }

        // Shadow Sneak: First 30s (stealthTimer > 15) = invisible under shadow pool; after 30s = translucent cloak
        const isStealth = f.stealthTimer > 0;
        const isHiddenUnderShadow = f.stealthTimer > 15;
        rig.bodyGroup.visible = !isHiddenUnderShadow;
        rig.stealthShadowPool.visible = isStealth;
        if (isStealth) {
          const poolScale = 1 + Math.sin(elapsed * 8) * 0.14;
          rig.stealthShadowPool.scale.set(poolScale, poolScale, 1);
          rig.stealthShadowPool.position.y = -wy + 0.04;
        }
        rig.stealthEyes.visible = isStealth && !isHiddenUnderShadow;
        for (const mat of rig.bodyMaterials) {
          mat.transparent = isStealth && !isHiddenUnderShadow;
          mat.opacity = isStealth && !isHiddenUnderShadow ? 0.38 : 1.0;
        }

        rig.psychicHalo.visible = f.action === 'psychic';
        if (rig.psychicHalo.visible) {
          rig.psychicHalo.rotation.z = elapsed * 6;
        }

        rig.auraCone.visible = !isHiddenUnderShadow && (f.charging || f.attackBuff > 1.05 || f.action === 'psychic');
        if (rig.auraCone.visible) {
          const pulse = 1 + Math.sin(elapsed * 20) * 0.12;
          rig.auraCone.scale.set(pulse, 1 + Math.cos(elapsed * 18) * 0.08, pulse);
        }
        rig.shieldDome.visible = f.blocking && !isHiddenUnderShadow;
      });

      for (const [id, rig] of rigs.entries()) {
        if (!activeIds.has(id)) {
          scene.remove(rig.root);
          disposeObject3D(rig.root);
          rigs.delete(id);
        }
      }

      rebuildVfxMeshes();

      // Dynamic camera tracking both fighters + shake
      const midX = (minX + maxX) * 0.5;
      const spread = Math.max(4.5, Math.abs(maxX - minX) + 4.5);
      const sx = shakeRef.current > 0.2 ? (Math.random() - 0.5) * (shakeRef.current * 0.03) : 0;
      const sy = shakeRef.current > 0.2 ? (Math.random() - 0.5) * (shakeRef.current * 0.03) : 0;

      _camTarget.set(midX, 1.35, 0);
      _desiredCamPos.set(midX + sx, 2.8 + sy, Math.min(14.5, 6.2 + spread * 0.58));
      camera.position.lerp(_desiredCamPos, 0.12);
      camera.lookAt(_camTarget);

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        timerId = window.setTimeout(() => {
          if (!disposed) rafId = requestAnimationFrame(tick);
        }, 30);
      } else {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      clearTimeout(timerId);
      window.removeEventListener('resize', handleResize);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      envTarget.dispose();
      pmrem.dispose();
      floorTex.dispose();
      floorGeo.dispose();
      floorMat.dispose();
      ringGeo.dispose();
      ringMat.dispose();
      propGeo.dispose();
      propMat.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [fightersRef, vfxRef, projectilesRef, shakeRef, stageTheme]);

  if (webglFallback) {
    return (
      <div className="w-full h-[360px] md:h-[390px] bg-slate-900 flex items-center justify-center text-xs font-pixel text-amber-300">
        3D WebGL unavailable on this browser context — switch to 2D Arena above.
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className="w-full h-[360px] md:h-[390px] bg-slate-950 relative overflow-hidden"
    />
  );
};
