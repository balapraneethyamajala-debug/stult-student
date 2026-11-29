export type ArenaSpecialMoveId =
  | 'earth_power'
  | 'thunder'
  | 'close_combat'
  | 'kamehameha'
  | 'aura_spear'
  | 'shadow_strike'
  | 'shadow_sneak'
  | 'laser_vision'
  | 'body_slam'
  | 'rollout'
  | 'seismic_toss'
  | 'teleport'
  | 'psychic'
  | 'void_rift'
  | 'phantom_clone'
  | 'eclipse_beam'
  | 'prism_heal'
  | 'aurora_ray'
  | 'frost_nova'
  | 'starfall_rain'
  | 'magma_geyser'
  | 'crimson_spirit_bomb'
  | 'flame_cyclone'
  | 'cyber_emp'
  | 'plasma_railgun'
  | 'gravity_crush'
  | 'crystal_aegis'
  | 'meteor_quaker'
  | 'tempest_gale'
  | 'spirit_dragon'
  | 'aura_charge';

export type ArenaStageTheme = 'STADIUM_SWSH' | 'NAMEK_CLIFF' | 'SHADOW_DOJO';

export type ThrowOptionId = 'grab_slam' | 'heavy_rock' | 'desk_chair' | 'energy_barrel';

export type FighterAction =
  | 'idle'
  | 'walk'
  | 'dash'
  | 'jump'
  | 'crouch'
  | 'block'
  | 'charge'
  | 'punch'
  | 'kick'
  | 'throw'
  | 'special'
  | 'rollout'
  | 'psychic'
  | 'hurt'
  | 'ko'
  | 'victory';

export type TrainerGender = 'boy' | 'girl';
export type BodyBuildType = 'slim' | 'athletic' | 'heavy';
export type HairStyleType = 'spiky' | 'twintail' | 'hood' | 'slick' | 'headband';
export type AccessoryType = 'none' | 'visor' | 'scarf' | 'halo';

export interface AvatarCustomization {
  gender: TrainerGender;
  starterId: string;
  displayName: string;
  bodyBuild: BodyBuildType;
  bodyScale: number; // 0.85 (slim), 1.0 (athletic), 1.38 (heavy/muscular)
  hairStyle: HairStyleType;
  hairColor: string;
  primaryColor: string;
  secondaryColor: string;
  skinColor: string;
  auraColor: string;
  laserColor: string;
  accessory: AccessoryType;
}

export interface ArenaSpecialMove {
  id: ArenaSpecialMoveId;
  name: string;
  franchiseTag: 'Pokemon' | 'DBZ' | 'Shadow' | 'Optic';
  element:
    | 'Ground'
    | 'Electric'
    | 'Fighting'
    | 'Ki'
    | 'Shadow'
    | 'Aura'
    | 'Laser'
    | 'Normal'
    | 'Rock'
    | 'Psychic'
    | 'Fire'
    | 'Ice'
    | 'Light'
    | 'Wind';
  kiCost: number;
  baseDamage: number;
  range: number;
  color: string;
  accentColor: string;
  description: string;
  keyHint: string;
}

export interface PlayableFighter {
  id: string;
  name: string;
  gender: TrainerGender;
  title: string;
  avatar: string;
  hp: number;
  maxHp: number;
  speed: number;
  attackPower: number;
  defense: number;
  bodyScale: number;
  hairStyle: HairStyleType;
  primaryColor: string;
  secondaryColor: string;
  hairColor: string;
  skinColor: string;
  auraColor: string;
  styleTag: string;
  signatureMoves: ArenaSpecialMoveId[];
}

export interface FighterRuntimeState {
  id: string;
  fighterId: string;
  name: string;
  team: 'A' | 'B';
  x: number; // 0..860 arena space
  y: number; // 0 = ground, >0 = airborne height
  vx: number;
  vy: number;
  facing: 1 | -1;
  hp: number;
  maxHp: number;
  ki: number; // 0..100
  maxKi: number;
  action: FighterAction;
  actionTimer: number;
  activeMove: ArenaSpecialMoveId | null;
  movePhase: number; // 0..1 normalized progress
  blocking: boolean;
  charging: boolean;
  stealthTimer: number; // >15s = unseen under opponent's shadow (first 30s); 0..15s = shadow cloak
  bodyScale: number; // 0.85 .. 1.45
  customStyle?: Partial<AvatarCustomization>;
  comboCount: number;
  hitFlash: number;
  attackBuff: number; // multiplier e.g. 1.0 or 1.35 after Aura Charge
  isHuman: boolean;
  ownerClientId?: string;
}

export interface ArenaVfxEvent {
  id: string;
  moveId: ArenaSpecialMoveId;
  casterId: string;
  casterTeam: 'A' | 'B';
  startX: number;
  startY: number;
  targetX: number;
  targetY: number;
  facing: 1 | -1;
  elapsed: number;
  duration: number;
  color: string;
  accentColor: string;
}

export interface FloatingCombatText {
  id: string;
  x: number;
  y: number;
  text: string;
  color: string;
  isCrit?: boolean;
  life: number;
}

export type PartyActivityType = 'BATTLE' | 'TOURNAMENT' | 'DRAWING' | 'IMPOSTOR';

export interface OnlinePlayerSlot {
  clientId: string;
  nickname: string;
  characterId: string;
  team: 'A' | 'B';
  ready: boolean;
  isHost: boolean;
}

export interface RoomSummary {
  code: string;
  name: string;
  activity: PartyActivityType;
  playerCount: number;
  maxPlayers: number;
  status: 'LOBBY' | 'IN_PROGRESS';
}

export interface TournamentMatch {
  id: string;
  round: 1 | 2 | 3; // 1 = QF, 2 = SF, 3 = Final
  slotA: string | null;
  slotB: string | null;
  labelA: string;
  labelB: string;
  ownerA?: string;
  ownerB?: string;
  winner: 'A' | 'B' | null;
}

export interface DrawStroke {
  id: string;
  color: string;
  size: number;
  brush: 'pen' | 'marker' | 'spray' | 'eraser';
  points: { x: number; y: number }[];
}

export interface ImpostorPlayerState {
  id: string;
  name: string;
  characterId: string;
  x: number;
  y: number;
  zone: string;
  alive: boolean;
  isBot: boolean;
  tasksDone: number;
  votedFor: string | null;
}
