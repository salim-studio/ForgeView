import {
  getBossThemeMeta,
  getObstacleSkinMeta,
  getSoundThemeMeta,
  getVillainSkinMeta,
  getWeaponSkinMeta,
  getWorldThemeMeta,
  resolveEventBossTheme,
  resolveEventSoundTheme,
  resolveEventWorldTheme,
} from './cupheadEvents';
import { getCupheadHeroMeta } from './cupheadCatalog';
import {
  CupheadEventBossTheme,
  CupheadEventObstacleSkin,
  CupheadEventSoundTheme,
  CupheadEventSpec,
  CupheadEventVillainSkin,
  CupheadEventWeaponSkin,
  CupheadEventWorldTheme,
  CupheadHeroStyle,
} from '../types/cuphead';
import {
  HollowBiome,
  HollowBossAttack,
  HollowBossShape,
  HollowKnightSkin,
  HollowLevelConfig,
  HollowMusicSpec,
  HollowPalette,
  HollowWeather,
} from '../types/hollow';

export interface ResolvedHollowTopicTheme {
  isEventActive: boolean;
  topicHeadline: string;
  topicHeadlineAr: string;
  heroStyle: CupheadHeroStyle | null;
  heroSkin: HollowKnightSkin;
  heroLabel: string;
  heroLabelAr: string;
  heroAccent: string;
  biome: HollowBiome;
  weather: HollowWeather;
  music: HollowMusicSpec;
  atmosphereLabel: string;
  atmosphereLabelAr: string;
  ambientTint: string;
  palette: HollowPalette;
  worldTheme: CupheadEventWorldTheme;
  worldLabel: string;
  worldLabelAr: string;
  weaponSkin: CupheadEventWeaponSkin;
  weaponLabel: string;
  weaponLabelAr: string;
  weaponColor: string;
  villainSkin: CupheadEventVillainSkin;
  villainLabel: string;
  villainLabelAr: string;
  obstacleSkin: CupheadEventObstacleSkin;
  obstacleLabel: string;
  obstacleLabelAr: string;
  bossTheme: CupheadEventBossTheme;
  bossShape: HollowBossShape;
  bossName: string;
  bossNameAr: string;
  bossAttacks: HollowBossAttack[];
}

export function mapEventHeroToHollowSkin(
  ev: Pick<CupheadEventSpec, 'heroStyle' | 'weaponSkin' | 'eventCategory'>
): HollowKnightSkin {
  const cat = ev.eventCategory || getCupheadHeroMeta(ev.heroStyle).category;
  if (ev.heroStyle === 'donald_trump' || cat === 'politicians') return 'pure_vessel';
  if (cat === 'sports' || ev.weaponSkin === 'soccer_ball' || ev.weaponSkin === 'basketball') {
    return 'hornet_crimson';
  }
  if (
    cat === 'science' ||
    ev.weaponSkin === 'ai_chip' ||
    ev.weaponSkin === 'formula_e' ||
    ev.weaponSkin === 'radium_orb'
  ) {
    return 'shadow_lord';
  }
  if (cat === 'music' || ev.weaponSkin === 'music_note' || ev.weaponSkin === 'golden_star') {
    return 'crystal_knight';
  }
  return 'vessel_pale';
}

function getWorldVisualSpec(worldTheme: CupheadEventWorldTheme): {
  biome: HollowBiome;
  weather: HollowWeather;
  ambientTint: string;
  palette: HollowPalette;
} {
  switch (worldTheme) {
    case 'usa_china_split':
      return {
        biome: 'deepnest',
        weather: 'crystal_shards',
        ambientTint: 'rgba(6, 182, 212, 0.10)',
        palette: {
          skyTop: '#081226',
          skyBottom: '#2A0B1D',
          farLayer: '#161F38',
          midLayer: '#0E1529',
          stoneTop: '#1E293B',
          stoneBottom: '#090D16',
          accent: '#38BDF8',
          glow: '#FB7185',
          liquid: '#0284C7',
          bossPrimary: '#BE123C',
          bossSecondary: '#0E7490',
          bossEye: '#22D3EE',
        },
      };
    case 'stadium_arena':
    case 'olympic_track':
      return {
        biome: 'greenpath',
        weather: 'sunbeams',
        ambientTint: 'rgba(34, 197, 94, 0.08)',
        palette: {
          skyTop: '#07221B',
          skyBottom: '#134E4A',
          farLayer: '#0F3830',
          midLayer: '#0A2722',
          stoneTop: '#166534',
          stoneBottom: '#052E16',
          accent: '#4ADE80',
          glow: '#FEF08A',
          liquid: '#15803D',
          bossPrimary: '#334155',
          bossSecondary: '#16A34A',
          bossEye: '#FEF08A',
        },
      };
    case 'basketball_court':
      return {
        biome: 'kingdoms_edge',
        weather: 'ash',
        ambientTint: 'rgba(249, 115, 22, 0.09)',
        palette: {
          skyTop: '#1F1009',
          skyBottom: '#431407',
          farLayer: '#30140A',
          midLayer: '#200D06',
          stoneTop: '#7C2D12',
          stoneBottom: '#270E06',
          accent: '#FB923C',
          glow: '#FDE047',
          liquid: '#EA580C',
          bossPrimary: '#EA580C',
          bossSecondary: '#7C2D12',
          bossEye: '#FEF08A',
        },
      };
    case 'concert_stage':
      return {
        biome: 'crystal_peak',
        weather: 'crystal_shards',
        ambientTint: 'rgba(192, 132, 252, 0.11)',
        palette: {
          skyTop: '#190A2E',
          skyBottom: '#3B0764',
          farLayer: '#2A0E4C',
          midLayer: '#1C0933',
          stoneTop: '#4C1D95',
          stoneBottom: '#1E0836',
          accent: '#E879F9',
          glow: '#F0ABFC',
          liquid: '#9333EA',
          bossPrimary: '#C026D3',
          bossSecondary: '#4C1D95',
          bossEye: '#FDE047',
        },
      };
    case 'science_lab':
      return {
        biome: 'fungal_wastes',
        weather: 'crystal_shards',
        ambientTint: 'rgba(16, 185, 129, 0.10)',
        palette: {
          skyTop: '#041E22',
          skyBottom: '#0F3D3E',
          farLayer: '#0A2E30',
          midLayer: '#061F21',
          stoneTop: '#115E59',
          stoneBottom: '#042F2E',
          accent: '#2DD4BF',
          glow: '#A7F3D0',
          liquid: '#10B981',
          bossPrimary: '#0D9488',
          bossSecondary: '#134E4A',
          bossEye: '#FEF08A',
        },
      };
    case 'space_cosmos':
      return {
        biome: 'ancient_basin',
        weather: 'void_wisps',
        ambientTint: 'rgba(99, 102, 241, 0.12)',
        palette: {
          skyTop: '#030514',
          skyBottom: '#1E1B4B',
          farLayer: '#141336',
          midLayer: '#0B0B24',
          stoneTop: '#312E81',
          stoneBottom: '#09091F',
          accent: '#A78BFA',
          glow: '#FDBA74',
          liquid: '#4F46E5',
          bossPrimary: '#991B1B',
          bossSecondary: '#312E81',
          bossEye: '#FDE047',
        },
      };
    case 'banana_boulevard':
    case 'comedy_street':
      return {
        biome: 'white_palace',
        weather: 'spores',
        ambientTint: 'rgba(234, 179, 8, 0.09)',
        palette: {
          skyTop: '#241B05',
          skyBottom: '#422006',
          farLayer: '#321D07',
          midLayer: '#231405',
          stoneTop: '#854D0E',
          stoneBottom: '#291504',
          accent: '#FACC15',
          glow: '#FEF08A',
          liquid: '#CA8A04',
          bossPrimary: '#EAB308',
          bossSecondary: '#713F12',
          bossEye: '#DC2626',
        },
      };
    case 'gotham_night':
      return {
        biome: 'city_of_tears',
        weather: 'rain',
        ambientTint: 'rgba(56, 189, 248, 0.08)',
        palette: {
          skyTop: '#050814',
          skyBottom: '#0F172A',
          farLayer: '#0D1324',
          midLayer: '#070B16',
          stoneTop: '#1E293B',
          stoneBottom: '#090D16',
          accent: '#60A5FA',
          glow: '#FACC15',
          liquid: '#1D4ED8',
          bossPrimary: '#334155',
          bossSecondary: '#0F172A',
          bossEye: '#FACC15',
        },
      };
    case 'island_harbor_clash':
    default:
      return {
        biome: 'city_of_tears',
        weather: 'rain',
        ambientTint: 'rgba(14, 165, 233, 0.09)',
        palette: {
          skyTop: '#071529',
          skyBottom: '#16365A',
          farLayer: '#102744',
          midLayer: '#0B1B30',
          stoneTop: '#1E3A5F',
          stoneBottom: '#081424',
          accent: '#38BDF8',
          glow: '#FDE047',
          liquid: '#0284C7',
          bossPrimary: '#1D4ED8',
          bossSecondary: '#0F172A',
          bossEye: '#FB7185',
        },
      };
  }
}

function mapSoundToHollowMusic(soundTheme: CupheadEventSoundTheme): HollowMusicSpec {
  switch (soundTheme) {
    case 'stadium_crowd':
      return { title: 'Stadium Roar', bpm: 138, scale: 'heroic', wave: 'triangle', baseHz: 246 };
    case 'music_concert':
      return { title: 'Stage Anthem', bpm: 132, scale: 'heroic', wave: 'sine', baseHz: 293 };
    case 'tech_chip':
      return { title: 'Silicon Matrix', bpm: 142, scale: 'cyber', wave: 'square', baseHz: 220 };
    case 'space_epic':
      return { title: 'Starlight Void', bpm: 124, scale: 'boss', wave: 'sine', baseHz: 261 };
    case 'action_radar':
      return { title: 'Midnight Sonar', bpm: 136, scale: 'cyber', wave: 'triangle', baseHz: 196 };
    case 'law_gavel':
      return { title: 'Harbor Siege', bpm: 128, scale: 'boss', wave: 'triangle', baseHz: 207 };
    case 'science_lab':
      return { title: 'Quantum Pulse', bpm: 134, scale: 'cyber', wave: 'sine', baseHz: 233 };
    case 'comedy_slapstick':
    default:
      return { title: 'Carnival Chase', bpm: 126, scale: 'heroic', wave: 'triangle', baseHz: 277 };
  }
}

function mapBossThemeToShape(bossTheme: CupheadEventBossTheme): {
  shape: HollowBossShape;
  attacks: HollowBossAttack[];
} {
  switch (bossTheme) {
    case 'china_chip_titan':
      return { shape: 'soul_master', attacks: ['orb_barrage', 'sky_pillars', 'void_arc'] };
    case 'goalkeeper_titan':
      return { shape: 'false_knight', attacks: ['leap_crush', 'slam_wave', 'orb_barrage'] };
    case 'hoop_titan_boss':
      return { shape: 'watcher_knight', attacks: ['dash_spear', 'leap_crush', 'slam_wave'] };
    case 'banana_king_boss':
      return { shape: 'dung_defender', attacks: ['void_arc', 'leap_crush', 'orb_barrage'] };
    case 'concert_amp_boss':
      return { shape: 'radiance', attacks: ['sky_pillars', 'orb_barrage', 'slam_wave'] };
    case 'asteroid_overlord':
      return { shape: 'broken_vessel', attacks: ['sky_pillars', 'void_arc', 'dash_spear'] };
    case 'quantum_sphinx_boss':
      return { shape: 'crystal_guardian', attacks: ['orb_barrage', 'sky_pillars', 'void_arc'] };
    case 'iron_fortress_boss':
      return { shape: 'hollow_vessel', attacks: ['dash_spear', 'slam_wave', 'orb_barrage'] };
    case 'gotham_drone_boss':
      return { shape: 'hornet', attacks: ['dash_spear', 'orb_barrage', 'void_arc'] };
    case 'traffic_cone_king':
    default:
      return { shape: 'mantis_lords', attacks: ['dash_spear', 'slam_wave', 'leap_crush'] };
  }
}

export function resolveHollowTopicTheme(
  activeEvent: CupheadEventSpec | null,
  baseLevel: HollowLevelConfig,
  overrideHeroStyle?: CupheadHeroStyle | null
): ResolvedHollowTopicTheme {
  if (!activeEvent && !overrideHeroStyle) {
    return {
      isEventActive: false,
      topicHeadline: baseLevel.title,
      topicHeadlineAr: baseLevel.titleAr,
      heroStyle: null,
      heroSkin: 'vessel_pale',
      heroLabel: 'Hollow Knight',
      heroLabelAr: 'الفارس الأجوف',
      heroAccent: baseLevel.palette.glow,
      biome: baseLevel.biome,
      weather: baseLevel.weather,
      music: baseLevel.music,
      atmosphereLabel: baseLevel.regionName,
      atmosphereLabelAr: baseLevel.regionNameAr,
      ambientTint: 'rgba(0,0,0,0)',
      palette: baseLevel.palette,
      worldTheme: 'comedy_street',
      worldLabel: baseLevel.regionName,
      worldLabelAr: baseLevel.regionNameAr,
      weaponSkin: 'golden_star',
      weaponLabel: 'Pure Nail',
      weaponLabelAr: 'المسمار الصافي',
      weaponColor: baseLevel.palette.glow,
      villainSkin: 'rival_players',
      villainLabel: 'Cavern Wardens',
      villainLabelAr: 'حراس الكهف',
      obstacleSkin: 'comic_barriers',
      obstacleLabel: 'Cavern Traps',
      obstacleLabelAr: 'فخاخ الكهوف',
      bossTheme: 'iron_fortress_boss',
      bossShape: baseLevel.bossShape,
      bossName: baseLevel.bossName,
      bossNameAr: baseLevel.bossNameAr,
      bossAttacks: baseLevel.bossAttacks,
    };
  }

  // Synthesize full character-based theme when a character is added without an activeEvent
  const heroSuggested = !activeEvent && overrideHeroStyle
    ? suggestThemeForCharacterAndTopic(overrideHeroStyle)
    : null;

  const effectiveHeroStyle = activeEvent?.heroStyle ?? overrideHeroStyle!;
  const heroMeta = getCupheadHeroMeta(effectiveHeroStyle);
  const effectiveWeapon = activeEvent?.weaponSkin ?? heroSuggested!.weaponSkin;
  const effectiveVillain = activeEvent?.villainSkin ?? heroSuggested!.villainSkin;
  const effectiveObstacle = activeEvent?.obstacleSkin ?? heroSuggested!.obstacleSkin;
  const worldTheme = activeEvent ? resolveEventWorldTheme(activeEvent) : heroSuggested!.worldTheme;
  const bossTheme = activeEvent ? resolveEventBossTheme(activeEvent) : heroSuggested!.bossTheme;
  const soundTheme = activeEvent ? resolveEventSoundTheme(activeEvent) : heroSuggested!.soundTheme;
  const worldVisual = getWorldVisualSpec(worldTheme);
  const bossSpec = mapBossThemeToShape(bossTheme);
  const weaponMeta = getWeaponSkinMeta(effectiveWeapon);
  const villainMeta = getVillainSkinMeta(effectiveVillain);
  const obstacleMeta = getObstacleSkinMeta(effectiveObstacle);
  const worldMeta = getWorldThemeMeta(worldTheme);
  const bossMeta = getBossThemeMeta(bossTheme);
  const soundMeta = getSoundThemeMeta(soundTheme);

  return {
    isEventActive: true,
    topicHeadline: activeEvent?.headline || `${heroMeta.name} Realm`,
    topicHeadlineAr: activeEvent?.headlineAr || `مغامرة ${heroMeta.nameAr}`,
    heroStyle: effectiveHeroStyle,
    heroSkin: mapEventHeroToHollowSkin({
      heroStyle: effectiveHeroStyle,
      weaponSkin: effectiveWeapon,
      eventCategory: activeEvent?.eventCategory,
    }),
    heroLabel: heroMeta.name,
    heroLabelAr: heroMeta.nameAr,
    heroAccent: activeEvent?.accentColor || heroMeta.color,
    biome: worldVisual.biome,
    weather: worldVisual.weather,
    music: mapSoundToHollowMusic(soundTheme),
    atmosphereLabel: activeEvent?.soundLabel || soundMeta.label,
    atmosphereLabelAr: activeEvent?.soundLabelAr || soundMeta.labelAr,
    ambientTint: worldVisual.ambientTint,
    palette: worldVisual.palette,
    worldTheme,
    worldLabel: activeEvent?.worldLabel || worldMeta.label,
    worldLabelAr: activeEvent?.worldLabelAr || worldMeta.labelAr,
    weaponSkin: effectiveWeapon,
    weaponLabel: activeEvent?.weaponLabel || weaponMeta.label,
    weaponLabelAr: activeEvent?.weaponLabelAr || weaponMeta.labelAr,
    weaponColor: weaponMeta.accent || activeEvent?.accentColor || '#FDE047',
    villainSkin: effectiveVillain,
    villainLabel: activeEvent?.villainLabel || villainMeta.label,
    villainLabelAr: activeEvent?.villainLabelAr || villainMeta.labelAr,
    obstacleSkin: effectiveObstacle,
    obstacleLabel: activeEvent?.obstacleLabel || obstacleMeta.label,
    obstacleLabelAr: activeEvent?.obstacleLabelAr || obstacleMeta.labelAr,
    bossTheme,
    bossShape: bossSpec.shape,
    bossName: activeEvent?.bossName || bossMeta.label,
    bossNameAr: activeEvent?.bossNameAr || bossMeta.labelAr,
    bossAttacks: bossSpec.attacks,
  };
}

/** Synthesizes all 7 game elements from a chosen character AND optional topic text */
export function suggestThemeForCharacterAndTopic(
  heroStyle: CupheadHeroStyle,
  topicText = ''
): {
  heroStyle: CupheadHeroStyle;
  weaponSkin: CupheadEventWeaponSkin;
  villainSkin: CupheadEventVillainSkin;
  obstacleSkin: CupheadEventObstacleSkin;
  worldTheme: CupheadEventWorldTheme;
  bossTheme: CupheadEventBossTheme;
  soundTheme: CupheadEventSoundTheme;
} {
  let base: {
    weaponSkin: CupheadEventWeaponSkin;
    villainSkin: CupheadEventVillainSkin;
    obstacleSkin: CupheadEventObstacleSkin;
    worldTheme: CupheadEventWorldTheme;
    bossTheme: CupheadEventBossTheme;
    soundTheme: CupheadEventSoundTheme;
  };

  switch (heroStyle) {
    case 'donald_trump':
      base = {
        weaponSkin: 'tariff_stamp',
        villainSkin: 'tariff_stamps',
        obstacleSkin: 'sanction_walls',
        worldTheme: 'island_harbor_clash',
        bossTheme: 'iron_fortress_boss',
        soundTheme: 'law_gavel',
      };
      break;
    case 'barack_obama':
    case 'emmanuel_macron':
      base = {
        weaponSkin: 'law_scroll',
        villainSkin: 'debate_mics',
        obstacleSkin: 'sanction_walls',
        worldTheme: 'island_harbor_clash',
        bossTheme: 'iron_fortress_boss',
        soundTheme: 'law_gavel',
      };
      break;
    case 'cristiano_ronaldo':
    case 'lionel_messi':
      base = {
        weaponSkin: 'soccer_ball',
        villainSkin: 'rival_players',
        obstacleSkin: 'goal_nets',
        worldTheme: 'stadium_arena',
        bossTheme: 'goalkeeper_titan',
        soundTheme: 'stadium_crowd',
      };
      break;
    case 'michael_jordan':
      base = {
        weaponSkin: 'basketball',
        villainSkin: 'hurdle_bots',
        obstacleSkin: 'basketball_hoops',
        worldTheme: 'basketball_court',
        bossTheme: 'hoop_titan_boss',
        soundTheme: 'stadium_crowd',
      };
      break;
    case 'albert_einstein':
      base = {
        weaponSkin: 'ai_chip',
        villainSkin: 'equation_gremlins',
        obstacleSkin: 'chip_wafers',
        worldTheme: 'usa_china_split',
        bossTheme: 'quantum_sphinx_boss',
        soundTheme: 'science_lab',
      };
      break;
    case 'nikola_tesla':
      base = {
        weaponSkin: 'lightning_bolt',
        villainSkin: 'ai_chip_bots',
        obstacleSkin: 'lab_coils',
        worldTheme: 'science_lab',
        bossTheme: 'china_chip_titan',
        soundTheme: 'tech_chip',
      };
      break;
    case 'marie_curie':
      base = {
        weaponSkin: 'radium_orb',
        villainSkin: 'equation_gremlins',
        obstacleSkin: 'lab_coils',
        worldTheme: 'science_lab',
        bossTheme: 'quantum_sphinx_boss',
        soundTheme: 'science_lab',
      };
      break;
    case 'michael_jackson':
    case 'elvis_presley':
    case 'madonna':
    case 'cheb_khaled':
    case 'cheb_mami':
    case 'cheb_hasni':
      base = {
        weaponSkin: 'music_note',
        villainSkin: 'vinyl_critics',
        obstacleSkin: 'stage_monitors',
        worldTheme: 'concert_stage',
        bossTheme: 'concert_amp_boss',
        soundTheme: 'music_concert',
      };
      break;
    case 'batman':
      base = {
        weaponSkin: 'batarang',
        villainSkin: 'paparazzi_drones',
        obstacleSkin: 'radar_barriers',
        worldTheme: 'gotham_night',
        bossTheme: 'gotham_drone_boss',
        soundTheme: 'action_radar',
      };
      break;
    case 'superman':
      base = {
        weaponSkin: 'heat_vision',
        villainSkin: 'meteor_rocks',
        obstacleSkin: 'meteor_spikes',
        worldTheme: 'space_cosmos',
        bossTheme: 'asteroid_overlord',
        soundTheme: 'space_epic',
      };
      break;
    case 'mr_bean':
      base = {
        weaponSkin: 'teddy_toss',
        villainSkin: 'banana_army',
        obstacleSkin: 'banana_peels',
        worldTheme: 'banana_boulevard',
        bossTheme: 'banana_king_boss',
        soundTheme: 'comedy_slapstick',
      };
      break;
    case 'cyber_cup':
      base = {
        weaponSkin: 'ai_chip',
        villainSkin: 'ai_chip_bots',
        obstacleSkin: 'chip_wafers',
        worldTheme: 'usa_china_split',
        bossTheme: 'china_chip_titan',
        soundTheme: 'tech_chip',
      };
      break;
    case 'shadow_cup':
      base = {
        weaponSkin: 'batarang',
        villainSkin: 'paparazzi_drones',
        obstacleSkin: 'radar_barriers',
        worldTheme: 'gotham_night',
        bossTheme: 'gotham_drone_boss',
        soundTheme: 'action_radar',
      };
      break;
    default:
      base = {
        weaponSkin: 'golden_star',
        villainSkin: 'traffic_cones',
        obstacleSkin: 'comic_barriers',
        worldTheme: 'comedy_street',
        bossTheme: 'traffic_cone_king',
        soundTheme: 'comedy_slapstick',
      };
      break;
  }

  // If user added a specific topic headline with domain keywords, blend the 6 world/combat elements to match the topic while keeping the character!
  const trimmedTopic = topicText.trim();
  if (trimmedTopic) {
    const topicMatch = suggestThemeFromTopicText(trimmedTopic);
    const hasSpecificTopic =
      /كرة|قدم|رونالدو|ميسي|هدف|ملعب|كأس|دوري|sport|soccer|football|goal|fifa|سلة|nba|basket|hoop|ذكاء|رقاق|صين|تقنية|برمج|روبوت|chip|ai|tech|cyber|حفل|موسيق|أغني|راي|music|concert|song|فضاء|قمر|مريخ|صاروخ|نيزك|space|mars|nasa|moon|كهرباء|علم|مختبر|كيمياء|فيزياء|تيسلا|science|tesla|physics|quantum|lab|موز|مضحك|كوميد|قشرة|banana|comedy|قانون|انتخاب|رئيس|سياس|حرب|عقوب|برلمان|ترامب|trump|macron|president|law|election|tariff|ليل|خفاش|مدينة|شرطة|batman|gotham/i.test(
        trimmedTopic
      );
    if (hasSpecificTopic) {
      return {
        heroStyle,
        weaponSkin: topicMatch.weaponSkin,
        villainSkin: topicMatch.villainSkin,
        obstacleSkin: topicMatch.obstacleSkin,
        worldTheme: topicMatch.worldTheme,
        bossTheme: topicMatch.bossTheme,
        soundTheme: topicMatch.soundTheme,
      };
    }
  }

  return {
    heroStyle,
    ...base,
  };
}

/** Auto-synthesizes all 7 game elements from any typed topic title (Arabic or English) */
export function suggestThemeFromTopicText(topicText: string): {
  heroStyle: CupheadHeroStyle;
  weaponSkin: CupheadEventWeaponSkin;
  villainSkin: CupheadEventVillainSkin;
  obstacleSkin: CupheadEventObstacleSkin;
  worldTheme: CupheadEventWorldTheme;
  bossTheme: CupheadEventBossTheme;
  soundTheme: CupheadEventSoundTheme;
} {
  const t = topicText.toLowerCase();
  if (/كرة|قدم|رونالدو|ميسي|هدف|ملعب|كأس|دوري|sport|soccer|football|goal|fifa|ronaldo|messi|mbappe/.test(t)) {
    return {
      heroStyle: /ميسي|messi/.test(t) ? 'lionel_messi' : 'cristiano_ronaldo',
      weaponSkin: 'soccer_ball',
      villainSkin: 'rival_players',
      obstacleSkin: 'goal_nets',
      worldTheme: 'stadium_arena',
      bossTheme: 'goalkeeper_titan',
      soundTheme: 'stadium_crowd',
    };
  }
  if (/سلة|دوري السلة|lebron|nba|basket|hoop|dunk/.test(t)) {
    return {
      heroStyle: 'michael_jordan',
      weaponSkin: 'basketball',
      villainSkin: 'hurdle_bots',
      obstacleSkin: 'basketball_hoops',
      worldTheme: 'basketball_court',
      bossTheme: 'hoop_titan_boss',
      soundTheme: 'stadium_crowd',
    };
  }
  if (/ذكاء|رقاق|صين|تقنية|برمج|روبوت|حاسوب|chip|ai|tech|cyber|china|robot|nvidia|open/.test(t)) {
    return {
      heroStyle: 'albert_einstein',
      weaponSkin: 'ai_chip',
      villainSkin: 'ai_chip_bots',
      obstacleSkin: 'chip_wafers',
      worldTheme: 'usa_china_split',
      bossTheme: 'china_chip_titan',
      soundTheme: 'tech_chip',
    };
  }
  if (/حفل|موسيق|أغني|فنان|راي|مغني|راب|music|concert|song|album|festival|taylor|rap|rai/.test(t)) {
    return {
      heroStyle: /شاب|خال|ra[iï]|khaled|bilal|hasni/.test(t) ? 'cheb_khaled' : 'michael_jackson',
      weaponSkin: 'music_note',
      villainSkin: 'vinyl_critics',
      obstacleSkin: 'stage_monitors',
      worldTheme: 'concert_stage',
      bossTheme: 'concert_amp_boss',
      soundTheme: 'music_concert',
    };
  }
  if (/فضاء|قمر|مريخ|صاروخ|نيزك|فلك|space|mars|nasa|moon|rocket|meteor|cosmos|star/.test(t)) {
    return {
      heroStyle: 'superman',
      weaponSkin: 'heat_vision',
      villainSkin: 'meteor_rocks',
      obstacleSkin: 'meteor_spikes',
      worldTheme: 'space_cosmos',
      bossTheme: 'asteroid_overlord',
      soundTheme: 'space_epic',
    };
  }
  if (/كهرباء|علم|مختبر|كيمياء|فيزياء|تيسلا|science|tesla|physics|quantum|lab|curie/.test(t)) {
    return {
      heroStyle: 'nikola_tesla',
      weaponSkin: 'lightning_bolt',
      villainSkin: 'equation_gremlins',
      obstacleSkin: 'lab_coils',
      worldTheme: 'science_lab',
      bossTheme: 'quantum_sphinx_boss',
      soundTheme: 'science_lab',
    };
  }
  if (/موز|مضحك|كوميد|قشرة|banana|comedy|funny|mr bean|cartoon/.test(t)) {
    return {
      heroStyle: 'mr_bean',
      weaponSkin: 'banana_zap',
      villainSkin: 'banana_army',
      obstacleSkin: 'banana_peels',
      worldTheme: 'banana_boulevard',
      bossTheme: 'banana_king_boss',
      soundTheme: 'comedy_slapstick',
    };
  }
  if (/قانون|انتخاب|رئيس|سياس|حرب|عقوب|برلمان|ترامب|trump|macron|president|law|election|tariff|g20/.test(t)) {
    return {
      heroStyle: /ماكرون|macron/.test(t) ? 'emmanuel_macron' : /أوباما|obama/.test(t) ? 'barack_obama' : 'donald_trump',
      weaponSkin: 'tariff_stamp',
      villainSkin: 'tariff_stamps',
      obstacleSkin: 'sanction_walls',
      worldTheme: 'island_harbor_clash',
      bossTheme: 'iron_fortress_boss',
      soundTheme: 'law_gavel',
    };
  }
  if (/ليل|خفاش|مدينة|شرطة|batman|gotham|night|city|detective/.test(t)) {
    return {
      heroStyle: 'batman',
      weaponSkin: 'batarang',
      villainSkin: 'paparazzi_drones',
      obstacleSkin: 'radar_barriers',
      worldTheme: 'gotham_night',
      bossTheme: 'gotham_drone_boss',
      soundTheme: 'action_radar',
    };
  }
  return {
    heroStyle: 'cup_red',
    weaponSkin: 'golden_star',
    villainSkin: 'traffic_cones',
    obstacleSkin: 'comic_barriers',
    worldTheme: 'comedy_street',
    bossTheme: 'traffic_cone_king',
    soundTheme: 'comedy_slapstick',
  };
}
