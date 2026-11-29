// High Fidelity Anime & Pixel Art Assets matching the uploaded reference

export const GAME_ASSETS = {
  // Character 2D Anime Portraits
  protagonistPortrait: '/src/assets/images/portrait_protagonist_anime_1791117938408.jpg',
  rivalPortrait: '/src/assets/images/portrait_rival_anime_1791117953834.jpg',
  teacherPortrait: '/src/assets/images/portrait_teacher_anime_1791117971478.jpg',
  trainerPortrait: '/src/assets/images/portrait_trainer_1791746046281.jpg',
  mayaPortrait: '/src/assets/images/portrait_maya_1791745951284.jpg',
  kenjiPortrait: '/src/assets/images/portrait_kenji_1791745971628.jpg',
  leoPortrait: '/src/assets/images/portrait_leo_1791745994539.jpg',
  daikiPortrait: '/src/assets/images/portrait_daiki_1791746016512.jpg',

  // 3D Stylized Volumetric Cinematic Portraits (for Conversations, HUD & Character Cards)
  protagonistPortrait3D: '/src/assets/images/portrait_ren_3d_1791747522347.jpg',
  rivalPortrait3D: '/src/assets/images/portrait_takeshi_3d_1791747560819.jpg',
  teacherPortrait3D: '/src/assets/images/portrait_teacher_3d_1791747597776.jpg',
  trainerPortrait3D: '/src/assets/images/portrait_trainer_3d_1791749589605.jpg',
  mayaPortrait3D: '/src/assets/images/portrait_maya_3d_1791747641928.jpg',
  kenjiPortrait3D: '/src/assets/images/portrait_kenji_3d_1791749426345.jpg',
  leoPortrait3D: '/src/assets/images/portrait_leo_3d_1791749475284.jpg',
  daikiPortrait3D: '/src/assets/images/portrait_daiki_3d_1791749532735.jpg',

  // Location Backdrops
  schoolGate: '/src/assets/images/school_gate_entrance_1791116133198.jpg',
  classroom: '/src/assets/images/classroom_retro_rpg_1791116147070.jpg',
  hallway: '/src/assets/images/hallway_corridor_anime_1791117988394.jpg',
  examHall: '/src/assets/images/exam_hall_anime_1791118001968.jpg',
  sportsField: '/src/assets/images/sports_field_meet_1791116171697.jpg',
  hospitalWard: '/src/assets/images/hospital_story_scene_1791116160045.jpg',
};

export const getCharacterPortrait = (idOrName: string, prefer3D: boolean = false): string => {
  const key = idOrName.toLowerCase();
  if (prefer3D) {
    if (key.includes('ren') || key.includes('protagonist')) return GAME_ASSETS.protagonistPortrait3D;
    if (key.includes('takeshi') || key.includes('rival')) return GAME_ASSETS.rivalPortrait3D;
    if (key.includes('teacher') || key.includes('vance') || key.includes('harrison')) return GAME_ASSETS.teacherPortrait3D;
    if (key.includes('trainer') || key.includes('yamada')) return GAME_ASSETS.trainerPortrait3D;
    if (key.includes('maya') || key.includes('hikari') || key.includes('sora')) return GAME_ASSETS.mayaPortrait3D;
    if (key.includes('kenji')) return GAME_ASSETS.kenjiPortrait3D;
    if (key.includes('leo')) return GAME_ASSETS.leoPortrait3D;
    if (key.includes('daiki')) return GAME_ASSETS.daikiPortrait3D;
  }
  if (key.includes('ren') || key.includes('protagonist')) return GAME_ASSETS.protagonistPortrait;
  if (key.includes('takeshi') || key.includes('rival')) return GAME_ASSETS.rivalPortrait;
  if (key.includes('maya') || key.includes('hikari') || key.includes('sora')) return GAME_ASSETS.mayaPortrait;
  if (key.includes('kenji')) return GAME_ASSETS.kenjiPortrait;
  if (key.includes('leo')) return GAME_ASSETS.leoPortrait;
  if (key.includes('daiki')) return GAME_ASSETS.daikiPortrait;
  if (key.includes('trainer') || key.includes('yamada')) return GAME_ASSETS.trainerPortrait;
  if (key.includes('teacher') || key.includes('vance') || key.includes('harrison')) return GAME_ASSETS.teacherPortrait;
  return prefer3D ? GAME_ASSETS.protagonistPortrait3D : GAME_ASSETS.protagonistPortrait;
};
