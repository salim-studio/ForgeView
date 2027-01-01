import JSZip from 'jszip';
import type { ForgeProject } from '../types/forge';
import type {
  GameProductionConfig,
  ProductionGameId,
  StudioConfigMap,
  StudioWeaponOverride,
  StudioWorldOverride,
} from '../types/productionStudio';
import type { WarTheaterSpec, WarWeaponSpec } from '../types/warfront';

const STORAGE_KEY = 'forgeview-production-studio-v1';

function makeWeapons(
  list: Array<[string, string, string, number, number, number, number, string]>
): StudioWeaponOverride[] {
  return list.map(([id, name, category, damage, magSize, fireRateMult, range, color]) => ({
    id,
    name,
    category,
    damage,
    magSize,
    fireRateMult,
    range,
    color,
    enabled: true,
  }));
}

function makeWorlds(
  list: Array<[string, string, number, string]>
): StudioWorldOverride[] {
  return list.map(([id, name, enemyCount, timeLabel]) => ({
    id,
    name,
    enabled: true,
    enemyCount,
    timeLabel,
  }));
}

function baseConfig(
  partial: Partial<GameProductionConfig> &
    Pick<
      GameProductionConfig,
      | 'id'
      | 'workspaceTab'
      | 'category'
      | 'title'
      | 'titleAr'
      | 'subtitle'
      | 'subtitleAr'
      | 'genre'
      | 'genreAr'
      | 'description'
      | 'descriptionAr'
      | 'worldCountLabel'
      | 'worldScaleLabel'
      | 'coverAccent'
      | 'coverSecondary'
      | 'weapons'
      | 'worlds'
    >
): GameProductionConfig {
  return {
    version: '1.0.0',
    author: 'ForgeView Studio',
    targetPlatform: 'web',
    engine: 'threejs',
    buildStatus: 'draft',
    buildNumber: 0,
    lastBuiltAt: null,
    releaseNotes: 'Initial production release ready for tuning and export.',
    difficulty: 'normal',
    playerMaxHp: 100,
    playerSpeedMult: 1,
    damageMult: 1,
    enemyHealthMult: 1,
    enemyDamageMult: 1,
    enemyCountBase: 14,
    gravity: 22,
    jumpForceMult: 1,
    startingMedkits: 3,
    startingGrenades: 3,
    trapsEnabled: true,
    trapDensity: 1,
    skyColor: partial.coverSecondary,
    fogColor: partial.coverSecondary,
    fogDensity: 0.0028,
    sunIntensity: 1.5,
    accentColor: partial.coverAccent,
    weather: 'clear',
    cameraFov: 68,
    shadowQuality: 'high',
    enableHeavyEnemies: true,
    enableSniperEnemies: true,
    enableFlankerEnemies: true,
    bossesEnabled: true,
    customHelmetStyle: 'Era Default',
    customUniformStyle: 'Era Default',
    aiAggression: 1,
    musicVolume: 0.65,
    sfxVolume: 0.85,
    musicBpm: 118,
    showMinimap: true,
    showKillFeed: true,
    showCrosshair: true,
    showCompass: true,
    showTouchControls: false,
    buildHistory: [],
    ...partial,
  };
}

export const DEFAULT_PRODUCTION_CATALOG: StudioConfigMap = {
  warfront3d: baseConfig({
    id: 'warfront3d',
    workspaceTab: 'warfront3d',
    category: '3d_action',
    title: 'Warfront 3D',
    titleAr: 'حروب العالم 3D',
    subtitle: '50 Historical Battlefields · 1.04 km²',
    subtitleAr: '50 ساحة حرب عبر التاريخ · 1.04 كم²',
    genre: 'Historical Tactical FPS / TPS',
    genreAr: 'تصويب تكتيكي تاريخي ثلاثي الأبعاد',
    description:
      '50 worlds from 480 BCE to 2024 with 17 sculpted helmets, multi-part uniforms, 5 tactical traps, and 40× expanded districts.',
    descriptionAr:
      '50 عالماً من 480 ق.م حتى 2024 مع 17 خوذة تاريخية، أزياء مفصلة، 5 أنواع فخاخ، وخريطة موسّعة 40 مرة.',
    worldCountLabel: '50 Worlds',
    worldScaleLabel: '1.04 km² (40×)',
    coverAccent: '#D97706',
    coverSecondary: '#1E293B',
    bannerKey: 'france_ww2',
    enemyCountBase: 14,
    fogDensity: 0.0024,
    sunIntensity: 1.75,
    weather: 'ash',
    cameraFov: 68,
    musicBpm: 122,
    customHelmetStyle: 'Stahlhelm / M1 / Corinthian / FAST',
    customUniformStyle: 'WW2 / Legionary / Modern Spec',
    weapons: makeWeapons([
      ['wf_smg', 'MP40 / Era SMG', 'smg', 28, 32, 1, 68, '#F59E0B'],
      ['wf_ar', 'StG 44 / Assault Rifle', 'ar', 36, 30, 1, 95, '#38BDF8'],
      ['wf_rifle', 'Kar98k / Battle Rifle', 'rifle', 74, 8, 1, 145, '#E2E8F0'],
      ['wf_lmg', 'MG42 / Support LMG', 'lmg', 32, 75, 1, 110, '#FB923C'],
      ['wf_sniper', 'Scoped Marksman Rifle', 'sniper', 105, 6, 1, 185, '#A855F7'],
      ['wf_pistol', 'Sidearm Pistol', 'pistol', 30, 12, 1, 52, '#94A3B8'],
    ]),
    worlds: makeWorlds([
      ['france_carentan', 'Carentan Alleys, France', 16, '1944 CE'],
      ['russia_stalingrad', 'Stalingrad Ruins, Russia', 18, '1942 CE'],
      ['vietnam_hue', 'Hue Citadel, Vietnam', 16, '1968 CE'],
      ['iraq_fallujah', 'Fallujah Sector, Iraq', 16, '2004 CE'],
      ['ukraine_bakhmut', 'Eastern Ridge, Ukraine', 18, '2023 CE'],
      ['thermopylae_480', 'Thermopylae Pass, Greece', 14, '480 BCE'],
      ['constantinople_1453', 'Walls of Constantinople', 18, '1453 CE'],
      ['waterloo_1815', 'Waterloo Ridge, Belgium', 18, '1815 CE'],
      ['verdun_1916', 'Verdun Trenches, France', 18, '1916 CE'],
      ['normandy_1944', 'Normandy Beachhead', 18, '1944 CE'],
    ]),
  }),

  battleroyale: baseConfig({
    id: 'battleroyale',
    workspaceTab: 'battleroyale',
    category: '3d_action',
    title: 'Apex Drop Battle Royale',
    titleAr: 'باتل رويال أونلاين',
    subtitle: 'Squads · 9 Starter Weapons · Online',
    subtitleAr: 'فرق وأونلاين · 9 أسلحة جاهزة',
    genre: '3D Battle Royale Shooter',
    genreAr: 'باتل رويال ثلاثي الأبعاد',
    description:
      'Fast Free Fire–style island drop with shrinking safe zone, squad combat, full weapon arsenal unlocked from the start, and online rooms.',
    descriptionAr:
      'معركة جزيرة سريعة على طراز فري فاير مع منطقة آمنة متقلصة وقتال فرق وترسانة كاملة من البداية.',
    worldCountLabel: '6 Drop Zones',
    worldScaleLabel: '420m Island',
    coverAccent: '#EA580C',
    coverSecondary: '#0F172A',
    enemyCountBase: 24,
    playerMaxHp: 200,
    cameraFov: 70,
    musicBpm: 132,
    weapons: makeWeapons([
      ['br_m4', 'M4A1 Tactical', 'ar', 28, 30, 1, 115, '#38BDF8'],
      ['br_ak', 'AK-47 Dragoon', 'ar', 35, 30, 1, 105, '#F97316'],
      ['br_mp40', 'MP40 Rush SMG', 'smg', 22, 28, 1.15, 58, '#FACC15'],
      ['br_awm', 'AWM Apex Sniper', 'sniper', 120, 5, 1, 210, '#A855F7'],
      ['br_m1887', 'M1887 Twin Shotgun', 'shotgun', 92, 6, 1, 32, '#EF4444'],
      ['br_groza', 'Groza Elite', 'ar', 34, 30, 1.05, 100, '#10B981'],
      ['br_scar', 'SCAR-L Titan', 'ar', 30, 32, 1, 110, '#60A5FA'],
      ['br_m249', 'M249 Heavy LMG', 'lmg', 29, 80, 1, 120, '#FB923C'],
      ['br_deagle', 'Desert Eagle .50', 'pistol', 48, 7, 1, 60, '#E2E8F0'],
    ]),
    worlds: makeWorlds([
      ['br_peak', 'Central Peak Compound', 24, 'Day'],
      ['br_factory', 'Harbor Foundry Zone', 24, 'Dusk'],
      ['br_clock', 'Clock Tower Crossing', 20, 'Day'],
      ['br_mill', 'Timber Ridge Mill', 18, 'Sunset'],
      ['br_bimasakti', 'Solar Strip', 24, 'Day'],
      ['br_shipyard', 'Cargo Shipyard', 22, 'Overcast'],
    ]),
  }),

  sniper3d: baseConfig({
    id: 'sniper3d',
    workspaceTab: 'sniper3d',
    category: '3d_action',
    title: 'Sniper Stalingrad 3D',
    titleAr: 'قناص ستالينغراد 3D',
    subtitle: '41 True Heroic Worlds · Precision Optics',
    subtitleAr: '41 عالماً بطولياً حقيقياً · قنص دقيق',
    genre: '3D Open-World Sniper',
    genreAr: 'قنص عالم مفتوح ثلاثي الأبعاد',
    description:
      '41 real historical heroic missions set across ruined cities, mountains, and snowy frontlines with ballistics and modern sniper rifles.',
    descriptionAr:
      '41 مهمة بطولية حقيقية عبر المدن المدمرة والجبال والجبهات الثلجية مع بنادق قنص حديثة وتاريخية.',
    worldCountLabel: '41 Worlds',
    worldScaleLabel: '360m Sectors',
    coverAccent: '#475569',
    coverSecondary: '#1E293B',
    bannerKey: 'russia_1942',
    enemyCountBase: 12,
    weather: 'snow',
    cameraFov: 60,
    musicBpm: 94,
    weapons: makeWeapons([
      ['sn_mosin', 'Mosin-Nagant PU', 'sniper', 110, 5, 1, 220, '#94A3B8'],
      ['sn_kar', 'Kar98k ZF39', 'sniper', 105, 5, 1, 210, '#CBD5E1'],
      ['sn_barrett', 'Barrett M82 .50', 'sniper', 160, 10, 1, 280, '#F59E0B'],
      ['sn_svd', 'SVD Dragunov', 'sniper', 92, 10, 1.2, 195, '#38BDF8'],
      ['sn_intervention', 'CheyTac M200', 'sniper', 145, 7, 1, 260, '#A855F7'],
    ]),
    worlds: makeWorlds([
      ['sn_stalingrad', 'Stalingrad Tractor Square', 12, '1942'],
      ['sn_leningrad', 'Leningrad Frozen Canal', 12, '1943'],
      ['sn_normandy', 'Normandy Ruined Belfry', 14, '1944'],
      ['sn_monte_cassino', 'Monte Cassino Abbey', 14, '1944'],
      ['sn_berlin', 'Berlin Chancellery', 16, '1945'],
      ['sn_kursk', 'Kursk Steppe Ridge', 15, '1943'],
    ]),
  }),

  tankwar3d: baseConfig({
    id: 'tankwar3d',
    workspaceTab: 'tankwar3d',
    category: '3d_action',
    title: 'Tank War 3D',
    titleAr: 'حرب الدبابات 3D',
    subtitle: 'Armored Divisions · Hangar Preview',
    subtitleAr: 'معارك دبابات مدرعة · حظيرة استعراض',
    genre: '3D Armored Vehicle Combat',
    genreAr: 'قتال دبابات مدرعة ثلاثي الأبعاد',
    description:
      'Command heavy tanks across open warfields with destructible cover, turret ballistics, armor angling, and live 3D hangar inspection.',
    descriptionAr:
      'قُد الدبابات الثقيلة عبر ساحات مفتوحة مع تحطيم السواتر وحساب الدروع وحظيرة عرض ثلاثية الأبعاد.',
    worldCountLabel: '12 Fronts',
    worldScaleLabel: '300m Fields',
    coverAccent: '#15803D',
    coverSecondary: '#14532D',
    playerMaxHp: 250,
    enemyCountBase: 8,
    trapsEnabled: true,
    weather: 'dust',
    musicBpm: 112,
    weapons: makeWeapons([
      ['tk_ap', '120mm AP Shell', 'rifle', 135, 20, 1, 190, '#FACC15'],
      ['tk_he', 'High-Explosive HE', 'shotgun', 110, 15, 0.9, 175, '#FB923C'],
      ['tk_mg', 'Coaxial 7.62mm MG', 'lmg', 18, 120, 1.3, 120, '#94A3B8'],
    ]),
    worlds: makeWorlds([
      ['tk_kursk', 'Kursk Proving Plains', 8, '1943'],
      ['tk_elalamein', 'El Alamein Dunes', 8, '1942'],
      ['tk_ardennes', 'Ardennes Snow Road', 10, '1944'],
      ['tk_sinai', 'Sinai Ridge Crossing', 9, '1973'],
    ]),
  }),

  arena: baseConfig({
    id: 'arena',
    workspaceTab: 'arena',
    category: '3d_action',
    title: 'Derby Arena 3D',
    titleAr: 'حلبة التصادم 3D',
    subtitle: 'Vehicular Demolition · Boost Arena',
    subtitleAr: 'تصادم سيارات · حلبة تدمير',
    genre: '3D Demolition Derby',
    genreAr: 'حلبة تصادم ثلاثية الأبعاد',
    description:
      'High-speed 3D demolition derby arena with ramming physics, turbo boosts, collectible repair cores, and customizable arena props.',
    descriptionAr:
      'حلبة تصادم سريعة ثلاثية الأبعاد مع فيزياء الصدمات وتعزيزات التيربو وجمع الأجزاء.',
    worldCountLabel: '6 Arenas',
    worldScaleLabel: '120m Bowl',
    coverAccent: '#2563EB',
    coverSecondary: '#1E3A8A',
    enemyCountBase: 6,
    trapsEnabled: false,
    musicBpm: 138,
    weapons: makeWeapons([
      ['ar_ram', 'Heavy Front Bumper', 'rifle', 65, 99, 1, 6, '#38BDF8'],
      ['ar_nitro', 'Nitro Ram Burst', 'lmg', 95, 3, 1, 10, '#F59E0B'],
    ]),
    worlds: makeWorlds([
      ['ar_stadium', 'Central Steel Bowl', 6, 'Night'],
      ['ar_scrap', 'Foundry Scrap Yard', 7, 'Dusk'],
      ['ar_rooftop', 'Skyline Deck', 5, 'Day'],
    ]),
  }),

  relicshift: baseConfig({
    id: 'relicshift',
    workspaceTab: 'relicshift',
    category: 'fighting_25d',
    title: 'Relic Shift 2.5D',
    titleAr: 'أطلال الأبعاد 2.5D',
    subtitle: 'Dimensional Platformer · Phase Shift',
    subtitleAr: 'منصات وتبديل أبعاد 2.5D',
    genre: '2.5D Action Platformer',
    genreAr: 'أكشن ومنصات 2.5D',
    description:
      'Swap between twin dimensional realms in real time to bypass walls, unlock ancient relics, and defeat temple guardians.',
    descriptionAr:
      'بدّل بين بُعدين متوازيين في الوقت الفعلي لتجاوز الجدران وفتح الآثار وهزيمة حراس المعبد.',
    worldCountLabel: '10 Ruins',
    worldScaleLabel: '2.5D Stages',
    coverAccent: '#0D9488',
    coverSecondary: '#115E59',
    enemyCountBase: 10,
    gravity: 24,
    jumpForceMult: 1.1,
    musicBpm: 114,
    weapons: makeWeapons([
      ['rs_blade', 'Chrono Blade', 'smg', 42, 99, 1.1, 10, '#14B8A6'],
      ['rs_orb', 'Phase Bolt', 'ar', 35, 16, 1, 45, '#38BDF8'],
    ]),
    worlds: makeWorlds([
      ['rs_gate', 'Sunken Sundial Gate', 8, 'Amber'],
      ['rs_vault', 'Mirror Reliquary', 10, 'Jade'],
      ['rs_citadel', 'Obsidian Spire', 12, 'Void'],
    ]),
  }),

  dragonball25d: baseConfig({
    id: 'dragonball25d',
    workspaceTab: 'dragonball25d',
    category: 'fighting_25d',
    title: 'Dragon Ball 2.5D',
    titleAr: 'دراغون بول 2.5D',
    subtitle: 'Ki Energy Fighter · Aerial Combos',
    subtitleAr: 'قتال طاقة 2.5D · ضربات جوية',
    genre: '2.5D Energy Fighter',
    genreAr: 'لعبة قتال طاقة 2.5D',
    description:
      'Explosive anime-inspired 2.5D arena battles featuring aura charging, rapid Ki blasts, beam clashes, and transformations.',
    descriptionAr:
      'معارك 2.5D حماسية مع شحن الطاقة وإطلاق أشعة الكي والتحولات القتالية.',
    worldCountLabel: '8 Stages',
    worldScaleLabel: '2.5D Air Arena',
    coverAccent: '#F59E0B',
    coverSecondary: '#B45309',
    enemyCountBase: 4,
    playerMaxHp: 150,
    trapsEnabled: false,
    musicBpm: 146,
    weapons: makeWeapons([
      ['db_combo', 'Rush Melee Combo', 'smg', 28, 99, 1.3, 6, '#F59E0B'],
      ['db_ki', 'Ki Energy Blast', 'ar', 40, 20, 1.2, 50, '#38BDF8'],
      ['db_beam', 'Final Energy Beam', 'sniper', 125, 3, 1, 90, '#FACC15'],
    ]),
    worlds: makeWorlds([
      ['db_namek', 'Emerald Cliffs', 4, 'Day'],
      ['db_wasteland', 'Canyon Wasteland', 4, 'Sunset'],
      ['db_tournament', 'Grand Martial Ring', 4, 'Noon'],
    ]),
  }),

  streetfighter: baseConfig({
    id: 'streetfighter',
    workspaceTab: 'streetfighter',
    category: 'fighting_25d',
    title: 'Street Fighter × MK',
    titleAr: 'ستريت × مورتال',
    subtitle: 'Arcade Versus Fighter · Fatal Moves',
    subtitleAr: 'قتال آركيد · ضربات قاضية',
    genre: '2D/2.5D Versus Fighter',
    genreAr: 'قتال آركيد ثنائي الأبعاد',
    description:
      'Classic side-view crossover tournament with round combos, special projectiles, block mechanics, and finisher moves.',
    descriptionAr:
      'بطولة قتال كلاسيكية مع كومبوهات سريعة وضربات خاصة وصد الهجمات وحركات قاضية.',
    worldCountLabel: '10 Arenas',
    worldScaleLabel: 'Versus Ring',
    coverAccent: '#DC2626',
    coverSecondary: '#7F1D1D',
    enemyCountBase: 1,
    playerMaxHp: 120,
    trapsEnabled: false,
    musicBpm: 140,
    weapons: makeWeapons([
      ['sf_strike', 'Heavy Strike', 'smg', 22, 99, 1.2, 5, '#EF4444'],
      ['sf_fireball', 'Hadou / Spear Cast', 'ar', 38, 12, 1, 40, '#38BDF8'],
      ['sf_super', 'Ultra Finisher', 'sniper', 85, 2, 1, 20, '#FACC15'],
    ]),
    worlds: makeWorlds([
      ['sf_dojo', 'Suzaku Castle Courtyard', 1, 'Dusk'],
      ['sf_pit', 'Obsidian Bridge Pit', 1, 'Night'],
      ['sf_harbor', 'Neon Harbor Pier', 1, 'Night'],
    ]),
  }),

  hollow: baseConfig({
    id: 'hollow',
    workspaceTab: 'hollow',
    category: '2d_strategy',
    title: 'Hollow Knight 20',
    titleAr: 'هولو نايت 20',
    subtitle: '20 Gothic Subterranean Worlds',
    subtitleAr: '20 عالماً قوطياً تحت الأرض',
    genre: '2D Atmospheric Metroidvania',
    genreAr: 'مغامرة مترويدفينيا ثنائية الأبعاد',
    description:
      '20 interconnected hand-tuned gothic caverns with nail combat, soul healing, pogo dashes, and cavern bosses.',
    descriptionAr:
      '20 كهفاً قوطياً متصلاً مع قتال السيف وشحن الروح والقفزات المزدوجة وزعماء الكهوف.',
    worldCountLabel: '20 Worlds',
    worldScaleLabel: '2D Caverns',
    coverAccent: '#6366F1',
    coverSecondary: '#1E1B4B',
    enemyCountBase: 14,
    weather: 'mist',
    musicBpm: 88,
    weapons: makeWeapons([
      ['hk_nail', 'Pure Nail', 'smg', 32, 99, 1.1, 6, '#E2E8F0'],
      ['hk_spirit', 'Vengeful Spirit', 'ar', 58, 10, 1, 35, '#818CF8'],
    ]),
    worlds: makeWorlds([
      ['hk_crossroads', 'Forgotten Crossroads', 10, 'Mist'],
      ['hk_greenpath', 'Overgrown Greenpath', 12, 'Moss'],
      ['hk_city', 'City of Tears', 15, 'Rain'],
      ['hk_basin', 'Ancient Basin', 14, 'Dark'],
    ]),
  }),

  cuphead: baseConfig({
    id: 'cuphead',
    workspaceTab: 'cuphead',
    category: '2d_strategy',
    title: 'Cuphead 40',
    titleAr: 'كاب هيد 40',
    subtitle: '40 Rubber-Hose Boss Rush Worlds',
    subtitleAr: '40 عالم زعماء كلاسيكي',
    genre: '2D Run-and-Gun Boss Rush',
    genreAr: 'قتال زعماء كلاسيكي 2D',
    description:
      '40 energetic run-and-gun stages with parryable projectiles, multi-phase bosses, and switchable finger-blast weapons.',
    descriptionAr:
      '40 مرحلة سريعة مع تصدي للطلقات وزعماء متعددة المراحل وأسلحة متنوعة.',
    worldCountLabel: '40 Worlds',
    worldScaleLabel: '2D Stages',
    coverAccent: '#E11D48',
    coverSecondary: '#881337',
    playerMaxHp: 60,
    enemyCountBase: 12,
    bossesEnabled: true,
    musicBpm: 148,
    weapons: makeWeapons([
      ['ch_pea', 'Peashooter', 'smg', 14, 99, 1.5, 40, '#38BDF8'],
      ['ch_spread', 'Spread Shot', 'shotgun', 26, 99, 1.2, 22, '#F43F5E'],
      ['ch_lobber', 'Lobber Arc', 'rifle', 38, 99, 0.9, 32, '#A855F7'],
    ]),
    worlds: makeWorlds([
      ['ch_botanic', 'Botanic Panic', 6, 'Day'],
      ['ch_threat', 'Threatin Zeppelin', 8, 'Sunset'],
      ['ch_carnival', 'Carnival Chaos', 10, 'Night'],
      ['ch_casino', 'King Dice Floor', 12, 'Neon'],
    ]),
  }),

  strategy: baseConfig({
    id: 'strategy',
    workspaceTab: 'strategy',
    category: '2d_strategy',
    title: 'Strategy Studio',
    titleAr: 'ستوديو الاستراتيجيات',
    subtitle: 'Siege · Tactics · Tower Defense · Raid',
    subtitleAr: 'حصار · تكتيك · دفاع أبراج · غارات',
    genre: 'Strategy & Tactics Builder',
    genreAr: 'بناء وتكتيك واستراتيجية',
    description:
      'Multi-mode strategy workshop supporting empire sieges, turn-based grid tactics, tower defense waves, and clan raids.',
    descriptionAr:
      'ورشة ألعاب استراتيجية تدعم حصار الإمبراطوريات وتكتيكات الشبكة ودفاع الأبراج وغارات العشائر.',
    worldCountLabel: '4 Modes',
    worldScaleLabel: 'Tactical Grid',
    coverAccent: '#0284C7',
    coverSecondary: '#0C4A6E',
    enemyCountBase: 20,
    trapsEnabled: true,
    musicBpm: 106,
    weapons: makeWeapons([
      ['st_archer', 'Longbow Volley', 'ar', 24, 99, 1, 50, '#38BDF8'],
      ['st_cannon', 'Siege Mortar', 'sniper', 95, 20, 0.8, 70, '#F59E0B'],
      ['st_tower', 'Arcane Turret', 'lmg', 34, 99, 1.2, 42, '#818CF8'],
    ]),
    worlds: makeWorlds([
      ['st_siege', 'Empire Siege Map', 20, 'Day'],
      ['st_grid', 'Hex Tactics Valley', 16, 'Dawn'],
      ['st_td', 'Tower Defense Pass', 28, 'Dusk'],
      ['st_raid', 'Clan Citadel Raid', 22, 'Night'],
    ]),
  }),

  platformer2d: baseConfig({
    id: 'platformer2d',
    workspaceTab: 'platformer2d',
    category: '2d_strategy',
    title: '2D Platformer Studio',
    titleAr: 'ستوديو منصات 2D',
    subtitle: 'Tile Builder · Physics · Playtest',
    subtitleAr: 'محرر مراحل 2D · فيزياء · تجربة حية',
    genre: '2D Level Editor & Platformer',
    genreAr: 'محرر ومستويات منصات 2D',
    description:
      'Paint platforms, place coins, spikes, and patrol enemies, tune jump physics, and test your 2D game instantly.',
    descriptionAr:
      'ارسم المنصات وضع العملات والفخاخ والأعداء وعدّل فيزياء القفز واختبر لعبتك مباشرة.',
    worldCountLabel: 'Custom Levels',
    worldScaleLabel: '2D Tilemap',
    coverAccent: '#059669',
    coverSecondary: '#064E3B',
    enemyCountBase: 8,
    trapsEnabled: true,
    musicBpm: 124,
    weapons: makeWeapons([
      ['p2_stomp', 'Jump Stomp', 'smg', 45, 99, 1, 4, '#10B981'],
      ['p2_bolt', 'Energy Pebble', 'ar', 22, 12, 1, 28, '#38BDF8'],
    ]),
    worlds: makeWorlds([
      ['p2_emerald', 'Emerald Meadow Stage', 8, 'Day'],
      ['p2_cavern', 'Crystal Mine Stage', 10, 'Dark'],
      ['p2_sky', 'Cloud Bridge Stage', 9, 'Sunset'],
    ]),
  }),

  editor: baseConfig({
    id: 'editor',
    workspaceTab: 'editor',
    category: 'editor',
    title: 'ForgeView 3D Scene Editor',
    titleAr: 'محرر المشاهد ثلاثي الأبعاد',
    subtitle: 'Hierarchy · PBR Materials · Rust/Unity/Unreal',
    subtitleAr: 'هرمية · خامات PBR · تصدير لمحركات الألعاب',
    genre: '3D Game Engine Workspace',
    genreAr: 'بيئة تطوير ألعاب ثلاثية الأبعاد',
    description:
      'Full 3D scene editor with transform gizmos, PBR materials, visual logic rules, Mecanim rigs, and Rust/Unity/Unreal export.',
    descriptionAr:
      'محرر مشاهد ثلاثي الأبعاد متكامل مع أدوات التحريك وخامات PBR وقواعد المنطق وتصدير Rust/Unity/Unreal.',
    worldCountLabel: 'Custom Scenes',
    worldScaleLabel: 'Unlimited 3D',
    coverAccent: '#334155',
    coverSecondary: '#0F172A',
    enemyCountBase: 6,
    trapsEnabled: false,
    musicBpm: 100,
    weapons: makeWeapons([
      ['ed_ray', 'Interaction Ray', 'rifle', 50, 99, 1, 100, '#64748B'],
    ]),
    worlds: makeWorlds([
      ['ed_main', 'Active Scene Preset', 6, 'Studio'],
      ['ed_demo', 'Physics Sandbox', 8, 'Day'],
    ]),
  }),
};

export const PRODUCTION_GAME_IDS = Object.keys(DEFAULT_PRODUCTION_CATALOG) as ProductionGameId[];

function cloneConfig(cfg: GameProductionConfig): GameProductionConfig {
  return {
    ...cfg,
    weapons: cfg.weapons.map((w) => ({ ...w })),
    worlds: cfg.worlds.map((w) => ({ ...w })),
    buildHistory: cfg.buildHistory.map((b) => ({ ...b })),
  };
}

export function getDefaultStudioConfigs(): StudioConfigMap {
  const out = {} as StudioConfigMap;
  for (const id of PRODUCTION_GAME_IDS) {
    out[id] = cloneConfig(DEFAULT_PRODUCTION_CATALOG[id]);
  }
  return out;
}

export function loadStudioConfigs(): StudioConfigMap {
  const defaults = getDefaultStudioConfigs();
  if (typeof window === 'undefined') return defaults;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<StudioConfigMap>;
    for (const id of PRODUCTION_GAME_IDS) {
      const saved = parsed[id];
      if (saved && typeof saved === 'object') {
        defaults[id] = {
          ...defaults[id],
          ...saved,
          id,
          workspaceTab: DEFAULT_PRODUCTION_CATALOG[id].workspaceTab,
          category: DEFAULT_PRODUCTION_CATALOG[id].category,
          weapons:
            Array.isArray(saved.weapons) && saved.weapons.length > 0
              ? saved.weapons
              : defaults[id].weapons,
          worlds:
            Array.isArray(saved.worlds) && saved.worlds.length > 0
              ? saved.worlds
              : defaults[id].worlds,
          buildHistory: Array.isArray(saved.buildHistory) ? saved.buildHistory : [],
        };
      }
    }
  } catch {
    // Ignore malformed localStorage
  }
  return defaults;
}

export function loadStudioConfig(id: ProductionGameId): GameProductionConfig {
  return loadStudioConfigs()[id];
}

export function saveStudioConfigs(map: StudioConfigMap): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota issues
  }
}

export function resetStudioConfig(id: ProductionGameId): GameProductionConfig {
  return cloneConfig(DEFAULT_PRODUCTION_CATALOG[id]);
}

export function computeReadinessPct(cfg: GameProductionConfig): number {
  let score = 40;
  if (cfg.title.trim().length > 0) score += 8;
  if (cfg.version.trim().length > 0) score += 6;
  if (cfg.author.trim().length > 0) score += 6;
  if (cfg.description.trim().length > 10) score += 8;
  if (cfg.weapons.some((w) => w.enabled)) score += 12;
  if (cfg.worlds.some((w) => w.enabled)) score += 12;
  if (cfg.releaseNotes.trim().length > 4) score += 8;
  return Math.min(100, score);
}

/**
 * Applies Production Studio overrides to a live Warfront 3D theater spec
 * so edits in the studio visibly affect gameplay immediately.
 */
export function applyStudioOverrideToWarfrontTheater(
  theater: WarTheaterSpec,
  cfg?: GameProductionConfig | null
): WarTheaterSpec {
  if (!cfg) return theater;

  const scaleDiff =
    cfg.difficulty === 'easy'
      ? 0.78
      : cfg.difficulty === 'hard'
        ? 1.28
        : cfg.difficulty === 'brutal'
          ? 1.55
          : 1;

  const weatherOverride =
    cfg.weather === 'clear' ? theater.weather : cfg.weather;

  const enemyCountBase = Math.max(
    4,
    Math.min(40, Math.round(cfg.enemyCountBase * (scaleDiff > 1.2 ? 1.15 : 1)))
  );

  // Apply weapon overrides by category match or index fallback
  const weapons: WarWeaponSpec[] = theater.weapons.map((w, idx) => {
    const byCat = cfg.weapons.find((cw) => cw.category === w.category);
    const ov = byCat ?? cfg.weapons[idx];
    if (!ov) {
      return {
        ...w,
        damage: Math.max(1, Math.round(w.damage * cfg.damageMult)),
      };
    }
    const baseFire = w.fireDelay / Math.max(0.4, Math.min(2.5, ov.fireRateMult || 1));
    return {
      ...w,
      name: ov.enabled && ov.name.trim() ? w.name : w.name,
      damage: Math.max(1, Math.round((w.damage * (ov.damage / Math.max(1, w.damage)) * 0.65 + w.damage * 0.35) * cfg.damageMult)),
      magSize: Math.max(1, Math.min(200, Math.round(ov.magSize > 0 ? ov.magSize : w.magSize))),
      fireDelay: Math.max(0.04, Math.min(2.4, baseFire)),
      range: Math.max(20, Math.min(350, ov.range > 0 ? ov.range : w.range)),
      color: ov.color || w.color,
    };
  });

  // Only override fog/sun if user actively customized from default placeholder
  const defaultWf = DEFAULT_PRODUCTION_CATALOG.warfront3d;
  const customizedFog = cfg.fogDensity !== defaultWf.fogDensity;
  const customizedSun = cfg.sunIntensity !== defaultWf.sunIntensity;
  const customizedFogColor = cfg.fogColor !== defaultWf.fogColor;
  const customizedAccent = cfg.accentColor !== defaultWf.accentColor;

  return {
    ...theater,
    weather: weatherOverride,
    enemyCountBase,
    musicBpm: cfg.musicBpm || theater.musicBpm,
    palette: {
      ...theater.palette,
      fogColor: customizedFogColor ? cfg.fogColor : theater.palette.fogColor,
      fogDensity: customizedFog ? cfg.fogDensity : theater.palette.fogDensity,
      sunIntensity: customizedSun ? cfg.sunIntensity : theater.palette.sunIntensity,
      accentColor: customizedAccent ? cfg.accentColor : theater.palette.accentColor,
    },
    weapons,
  };
}

function escapeHtml(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function buildStandaloneLauncherHtml(configs: GameProductionConfig[], suiteTitle: string): string {
  const cards = configs
    .map(
      (c) => `
    <article class="card">
      <div class="bar" style="background:${escapeHtml(c.coverAccent)}"></div>
      <div class="body">
        <div class="meta">${escapeHtml(c.genre)} · v${escapeHtml(c.version)} · ${escapeHtml(c.targetPlatform.toUpperCase())}</div>
        <h2>${escapeHtml(c.title)}</h2>
        <p>${escapeHtml(c.description)}</p>
        <div class="stats">
          <span>HP ${c.playerMaxHp}</span>
          <span>Enemies ${c.enemyCountBase}</span>
          <span>Weapons ${c.weapons.filter((w) => w.enabled).length}</span>
          <span>Worlds ${c.worlds.filter((w) => w.enabled).length}</span>
          <span>Traps ${c.trapsEnabled ? 'ON' : 'OFF'}</span>
        </div>
      </div>
    </article>`
    )
    .join('\n');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(suiteTitle)} — Produced Build Manifest</title>
  <style>
    body{margin:0;font-family:system-ui,-apple-system,sans-serif;background:#0F172A;color:#F8FAFC;padding:32px}
    .wrap{max-width:1180px;margin:0 auto}
    h1{margin:0 0 8px;font-size:28px}
    .sub{color:#94A3B8;margin:0 0 28px;font-size:14px}
    .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:18px}
    .card{background:#1E293B;border:1px solid #334155;border-radius:12px;overflow:hidden}
    .bar{height:6px;width:100%}
    .body{padding:18px}
    .meta{font-size:11px;color:#94A3B8;margin-bottom:6px;text-transform:uppercase;letter-spacing:.04em}
    h2{margin:0 0 8px;font-size:18px}
    p{margin:0 0 14px;color:#CBD5E1;font-size:13px;line-height:1.5}
    .stats{display:flex;flex-wrap:wrap;gap:10px;font-size:12px;color:#FDE68A;font-variant-numeric:tabular-nums}
  </style>
</head>
<body>
  <div class="wrap">
    <h1>${escapeHtml(suiteTitle)}</h1>
    <p class="sub">Produced with ForgeView Production Studio · ${new Date().toISOString()} · ${configs.length} game package(s)</p>
    <div class="grid">${cards}</div>
  </div>
</body>
</html>`;
}

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1200);
}

export async function downloadSingleProductionBundle(
  cfg: GameProductionConfig,
  forgeProject?: ForgeProject
): Promise<string> {
  const zip = new JSZip();
  const safeId = cfg.id.replace(/[^a-z0-9_-]/gi, '_');
  const manifest = {
    studio: 'ForgeView Edit & Production Studio',
    producedAt: new Date().toISOString(),
    gameId: cfg.id,
    title: cfg.title,
    titleAr: cfg.titleAr,
    version: cfg.version,
    buildNumber: cfg.buildNumber,
    author: cfg.author,
    targetPlatform: cfg.targetPlatform,
    engine: cfg.engine,
    readinessPct: computeReadinessPct(cfg),
    releaseNotes: cfg.releaseNotes,
  };

  zip.file('production-manifest.json', JSON.stringify(manifest, null, 2));
  zip.file('game-config.json', JSON.stringify(cfg, null, 2));
  zip.file('index.html', buildStandaloneLauncherHtml([cfg], `${cfg.title} v${cfg.version}`));
  zip.file(
    'README.md',
    `# ${cfg.title} (v${cfg.version})\n\n` +
      `- Genre: ${cfg.genre}\n` +
      `- Author: ${cfg.author}\n` +
      `- Target Platform: ${cfg.targetPlatform}\n` +
      `- Engine: ${cfg.engine}\n` +
      `- Worlds: ${cfg.worlds.filter((w) => w.enabled).length} enabled\n` +
      `- Weapons: ${cfg.weapons.filter((w) => w.enabled).length} enabled\n` +
      `- Traps: ${cfg.trapsEnabled ? `Enabled (${cfg.trapDensity.toFixed(1)}x density)` : 'Disabled'}\n\n` +
      `## Release Notes\n${cfg.releaseNotes}\n`
  );

  if (cfg.id === 'editor' && forgeProject) {
    zip.file('scene-project.json', JSON.stringify(forgeProject, null, 2));
  }

  const filename = `${safeId}-v${cfg.version.replace(/[^a-z0-9._-]/gi, '_')}-production.zip`;
  const blob = await zip.generateAsync({ type: 'blob' });
  triggerDownload(blob, filename);
  return filename;
}

export async function downloadAllGamesSuiteBundle(
  allConfigs: StudioConfigMap,
  forgeProject?: ForgeProject
): Promise<string> {
  const list = PRODUCTION_GAME_IDS.map((id) => allConfigs[id]);
  const zip = new JSZip();
  zip.file(
    'suite-manifest.json',
    JSON.stringify(
      {
        studio: 'ForgeView Edit & Production Studio',
        producedAt: new Date().toISOString(),
        totalGames: list.length,
        producedCount: list.filter((c) => c.buildStatus === 'produced').length,
        games: list.map((c) => ({
          id: c.id,
          title: c.title,
          version: c.version,
          platform: c.targetPlatform,
          engine: c.engine,
          status: c.buildStatus,
          buildNumber: c.buildNumber,
        })),
      },
      null,
      2
    )
  );
  for (const cfg of list) {
    zip.file(`games/${cfg.id}/game-config.json`, JSON.stringify(cfg, null, 2));
  }
  if (forgeProject) {
    zip.file('editor/scene-project.json', JSON.stringify(forgeProject, null, 2));
  }
  zip.file('index.html', buildStandaloneLauncherHtml(list, 'ForgeView Complete 13-Game Suite'));

  const filename = 'forgeview-all-13-games-production-suite.zip';
  const blob = await zip.generateAsync({ type: 'blob' });
  triggerDownload(blob, filename);
  return filename;
}
