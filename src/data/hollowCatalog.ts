import {
  HollowBiome,
  HollowBossAttack,
  HollowBossShape,
  HollowCharmId,
  HollowCourseSpec,
  HollowDifficulty,
  HollowEnemyKind,
  HollowGameEdition,
  HollowKnightSkin,
  HollowLevelConfig,
  HollowNailStyle,
  HollowPalette,
  HollowPuzzle,
  HollowPuzzleKind,
  HollowPuzzleNode,
  HollowSpellId,
  HollowStoryBeat,
  HollowStoryScenario,
  HollowWeather,
} from '../types/hollow';

export interface HollowHeroRivalryProfile {
  skin: HollowKnightSkin;
  propKind: 'vessel_snare' | 'thread_cutter' | 'lantern_flare' | 'prism_breaker' | 'void_shackle';
  accentColor: string;
  tauntsEn: string[];
  tauntsAr: string[];
}

export function getHollowHeroRivalry(
  skin: HollowKnightSkin,
  bossTitle = 'Guardian'
): HollowHeroRivalryProfile {
  switch (skin) {
    case 'hornet_crimson':
      return {
        skin,
        propKind: 'thread_cutter',
        accentColor: '#FB7185',
        tauntsEn: [
          'YOUR NEEDLE SNAPS HERE, WEAVER!',
          'CRIMSON SILK BURNS IN MY REALM!',
          `NO THREAD SHALL BIND ${bossTitle.toUpperCase()}!`,
        ],
        tauntsAr: [
          'إبرتك القرمزية ستنكسر هنا أيتها النسّاجة!',
          'خيوط الحرير تحترق في مملكتي!',
          'لن يقيّدني أي خيط مهما بلغت سرعتك!',
        ],
      };
    case 'shadow_lord':
      return {
        skin,
        propKind: 'lantern_flare',
        accentColor: '#FDE047',
        tauntsEn: [
          'THE ABYSS DARES NOT CHALLENGE THIS LIGHT!',
          'SHADOW MELTS BEFORE MY SEAL!',
          `VANISH BACK TO DARKNESS, SHADE LORD!`,
        ],
        tauntsAr: [
          'تتبدد الظلال أمام ضوء هذا الختم!',
          'لا مكان لسيد الهاوية داخل حلمي!',
          'ارجع إلى العدم قبل أن تبتلعك الشعلة!',
        ],
      };
    case 'crystal_knight':
      return {
        skin,
        propKind: 'prism_breaker',
        accentColor: '#E879F9',
        tauntsEn: [
          'FRACTURED CRYSTAL, BROKEN GUARD!',
          'YOUR PRISM SHELL SHATTERS ON IMPACT!',
          `NO AMETHYST WARD SURVIVES ${bossTitle.toUpperCase()}!`,
        ],
        tauntsAr: [
          'درعك الكريستالي سيتشظى من الضربة الأولى!',
          'مناشير البلور لا تصمد أمام غضبي!',
          'سأسحق حجارتك المتوهجة قطعةً قطعة!',
        ],
      };
    case 'pure_vessel':
      return {
        skin,
        propKind: 'void_shackle',
        accentColor: '#F97316',
        tauntsEn: [
          'NO PURE VESSEL SHALL ENDURE!',
          'EVEN PALE CHAINS BREAK BENEATH INFECTION!',
          `YOUR SILENT OATH ENDS WITH ME!`,
        ],
        tauntsAr: [
          'حتى الوعاء النقي سينكسر أمام العدوى!',
          'الأصفاد الشاحبة لن تحبس قوتي بعد الآن!',
          'عهدك الصامت ينتهي في هذه الساحة!',
        ],
      };
    case 'vessel_pale':
    default:
      return {
        skin: 'vessel_pale',
        propKind: 'vessel_snare',
        accentColor: '#BAE6FD',
        tauntsEn: [
          'AN EMPTY VESSEL CANNOT SEAL THIS REALM!',
          'CRACK YOUR PALE MASK AND FADE!',
          `SMALL WANDERER, FACE ${bossTitle.toUpperCase()}!`,
        ],
        tauntsAr: [
          'وعاء فارغ مثلك لن يختم هذه المملكة!',
          'سيتصدع قناعك الشاحب وتعود إلى الظل!',
          'تقدّم أيها المسافر الصغير وواجه مصيرك!',
        ],
      };
  }
}

export function getHollowLevelLoadout(
  levelNumber: number,
  biome: HollowBiome,
  skin: HollowKnightSkin
): { nail: HollowNailStyle; spell: HollowSpellId; charms: HollowCharmId[] } {
  // Nail evolves smoothly across the 20 subterranean realms and reflects shell specialty
  let nail: HollowNailStyle =
    levelNumber <= 3
      ? 'old_nail'
      : levelNumber <= 7
        ? 'channeled_nail'
        : levelNumber <= 12
          ? 'coiled_nail'
          : levelNumber <= 16
            ? 'dream_nail'
            : 'pure_nail';

  if (levelNumber <= 2) {
    if (skin === 'hornet_crimson') nail = 'coiled_nail';
    else if (skin === 'shadow_lord') nail = 'dream_nail';
    else if (skin === 'crystal_knight') nail = 'channeled_nail';
    else if (skin === 'pure_vessel') nail = 'pure_nail';
  }

  // Spell rotates naturally by biome combat shape and Hero Shell affinity
  let spell: HollowSpellId =
    biome === 'city_of_tears' || biome === 'deepnest' || biome === 'ancient_basin'
      ? 'desolate_dive'
      : biome === 'crystal_peak' || biome === 'kingdoms_edge' || biome === 'white_palace'
        ? 'howling_wraiths'
        : 'vengeful_spirit';

  if (levelNumber === 1) {
    if (skin === 'hornet_crimson' || skin === 'pure_vessel') spell = 'howling_wraiths';
    else if (skin === 'shadow_lord') spell = 'desolate_dive';
    else spell = 'vengeful_spirit';
  }

  // 2 synergistic Charms (total <= 6 notches) per realm tier & shell
  let charms: HollowCharmId[];
  if (skin === 'hornet_crimson') {
    charms = levelNumber >= 10 ? ['quick_slash', 'dashmaster', 'steady_body'] : ['dashmaster', 'longnail'];
  } else if (skin === 'shadow_lord') {
    charms = levelNumber >= 10 ? ['shaman_stone', 'soul_catcher', 'thorns_of_agony'] : ['shaman_stone', 'soul_catcher'];
  } else if (skin === 'crystal_knight') {
    charms = levelNumber >= 10 ? ['longnail', 'shaman_stone', 'steady_body'] : ['longnail', 'unbreakable_heart'];
  } else if (skin === 'pure_vessel') {
    charms = levelNumber >= 10 ? ['quick_slash', 'unbreakable_heart', 'steady_body'] : ['quick_slash', 'longnail'];
  } else {
    charms =
      levelNumber <= 5
        ? ['quick_slash', 'soul_catcher']
        : levelNumber <= 12
          ? ['longnail', 'shaman_stone']
          : ['quick_slash', 'unbreakable_heart', 'thorns_of_agony'];
  }

  return { nail, spell, charms };
}

export const HOLLOW_SKINS: {
  id: HollowKnightSkin;
  name: string;
  nameAr: string;
  cloak: string;
  cloakShade: string;
  mask: string;
  eye: string;
}[] = [
  {
    id: 'vessel_pale',
    name: 'Pale Vessel',
    nameAr: 'الفارس الشاحب',
    cloak: '#272C3D',
    cloakShade: '#151824',
    mask: '#F4F5F8',
    eye: '#0B0D14',
  },
  {
    id: 'hornet_crimson',
    name: 'Crimson Weaver',
    nameAr: 'حارسة القرمز',
    cloak: '#9F1239',
    cloakShade: '#4C0519',
    mask: '#FAF7F5',
    eye: '#0B0D14',
  },
  {
    id: 'shadow_lord',
    name: 'Shade Lord',
    nameAr: 'سيد الظلال',
    cloak: '#0F172A',
    cloakShade: '#020617',
    mask: '#1E293B',
    eye: '#F8FAFC',
  },
  {
    id: 'crystal_knight',
    name: 'Crystal Sentinel',
    nameAr: 'حارس الكريستال',
    cloak: '#701A75',
    cloakShade: '#3B0764',
    mask: '#FDF4FF',
    eye: '#E879F9',
  },
  {
    id: 'pure_vessel',
    name: 'Pure Vessel',
    nameAr: 'الوعاء النقي',
    cloak: '#E2E8F0',
    cloakShade: '#94A3B8',
    mask: '#FFFFFF',
    eye: '#0F172A',
  },
];

export const HOLLOW_NAILS: {
  id: HollowNailStyle;
  name: string;
  nameAr: string;
  damage: number;
  range: number;
  color: string;
}[] = [
  { id: 'old_nail', name: 'Old Nail', nameAr: 'المسمار القديم', damage: 22, range: 62, color: '#CBD5E1' },
  { id: 'channeled_nail', name: 'Channeled Nail', nameAr: 'المسمار المصقول', damage: 30, range: 68, color: '#E2E8F0' },
  { id: 'coiled_nail', name: 'Coiled Nail', nameAr: 'المسمار الحلزوني', damage: 38, range: 72, color: '#93C5FD' },
  { id: 'pure_nail', name: 'Pure Nail', nameAr: 'المسمار النقي', damage: 48, range: 78, color: '#FEF08A' },
  { id: 'dream_nail', name: 'Dream Nail', nameAr: 'مسمار الأحلام', damage: 42, range: 82, color: '#F5D0FE' },
];

export const HOLLOW_SPELLS: {
  id: HollowSpellId;
  name: string;
  nameAr: string;
  damage: number;
  soulCost: number;
  color: string;
}[] = [
  { id: 'vengeful_spirit', name: 'Vengeful Spirit', nameAr: 'الروح المنتقمة', damage: 72, soulCost: 33, color: '#F8FAFC' },
  { id: 'desolate_dive', name: 'Desolate Dive', nameAr: 'الغوص المدمر', damage: 96, soulCost: 33, color: '#94A3B8' },
  { id: 'howling_wraiths', name: 'Howling Wraiths', nameAr: 'الأطياف الصارخة', damage: 112, soulCost: 33, color: '#E2E8F0' },
];

export const HOLLOW_CHARMS: {
  id: HollowCharmId;
  name: string;
  nameAr: string;
  notches: number;
  desc: string;
  descAr: string;
}[] = [
  { id: 'quick_slash', name: 'Quick Slash', nameAr: 'الضربة السريعة', notches: 2, desc: 'Faster Nail swings', descAr: 'سرعة ضرب أكبر بالمسمار' },
  { id: 'longnail', name: 'Longnail', nameAr: 'المسمار الطويل', notches: 2, desc: '+26% Slash reach', descAr: 'زيادة مدى الضربة ٢٦٪' },
  { id: 'soul_catcher', name: 'Soul Catcher', nameAr: 'لاقط الروح', notches: 2, desc: '+45% Soul per hit', descAr: 'روح إضافية مع كل ضربة' },
  { id: 'shaman_stone', name: 'Shaman Stone', nameAr: 'حجر الشامان', notches: 2, desc: '+38% Spell power', descAr: 'قوة التعاويذ +٣٨٪' },
  { id: 'dashmaster', name: 'Dashmaster', nameAr: 'سيد الاندفاع', notches: 2, desc: 'Shorter dash cooldown', descAr: 'وقت انتظار اندفاع أقل' },
  { id: 'unbreakable_heart', name: 'Unbreakable Heart', nameAr: 'القلب المنيع', notches: 2, desc: '+2 Max Masks', descAr: '+٢ قناع حياة إضافي' },
  { id: 'thorns_of_agony', name: 'Thorns of Agony', nameAr: 'أشواك الألم', notches: 1, desc: 'Burst vines when hurt', descAr: 'انفجار أشواك عند الإصابة' },
  { id: 'steady_body', name: 'Steady Body', nameAr: 'الثبات التام', notches: 1, desc: 'No slash recoil', descAr: 'ثبات دون ارتداد بالضربة' },
];

export const HOLLOW_DIFFICULTIES: {
  id: HollowDifficulty;
  name: string;
  nameAr: string;
  mult: number;
  startMasks: number;
}[] = [
  { id: 'explorer', name: 'Explorer', nameAr: 'مستكشف', mult: 0.78, startMasks: 7 },
  { id: 'knight', name: 'Knight', nameAr: 'فارس', mult: 1.0, startMasks: 5 },
  { id: 'steel_soul', name: 'Steel Soul', nameAr: 'روح الفولاذ', mult: 1.38, startMasks: 4 },
];

const BIOME_PALETTES: Record<HollowBiome, HollowPalette> = {
  dirtmouth: {
    skyTop: '#0B0F1A',
    skyBottom: '#1B2438',
    farLayer: '#111827',
    midLayer: '#1E293B',
    stoneTop: '#334155',
    stoneBottom: '#0F172A',
    accent: '#E2E8F0',
    glow: '#FDE68A',
    bossPrimary: '#64748B',
    bossSecondary: '#1E293B',
    bossEye: '#F97316',
    liquid: '#020617',
  },
  crossroads: {
    skyTop: '#0D1321',
    skyBottom: '#1D2D44',
    farLayer: '#141B2D',
    midLayer: '#243046',
    stoneTop: '#3B4861',
    stoneBottom: '#101622',
    accent: '#F59E0B',
    glow: '#FBBF24',
    bossPrimary: '#475569',
    bossSecondary: '#0F172A',
    bossEye: '#FB923C',
    liquid: '#451A03',
  },
  greenpath: {
    skyTop: '#06201A',
    skyBottom: '#134E3F',
    farLayer: '#0A3128',
    midLayer: '#145341',
    stoneTop: '#2E7D5B',
    stoneBottom: '#0B2B22',
    accent: '#6EE7B7',
    glow: '#A7F3D0',
    bossPrimary: '#BE123C',
    bossSecondary: '#1F2937',
    bossEye: '#FEF08A',
    liquid: '#10B981',
  },
  fungal_wastes: {
    skyTop: '#16160D',
    skyBottom: '#3B3619',
    farLayer: '#211F12',
    midLayer: '#3A351E',
    stoneTop: '#6B5B2A',
    stoneBottom: '#1C1910',
    accent: '#D9F99D',
    glow: '#BEF264',
    bossPrimary: '#7C2D12',
    bossSecondary: '#292524',
    bossEye: '#FDE047',
    liquid: '#4D7C0F',
  },
  city_of_tears: {
    skyTop: '#081229',
    skyBottom: '#172E58',
    farLayer: '#0C1A36',
    midLayer: '#162B4E',
    stoneTop: '#33537D',
    stoneBottom: '#0A162C',
    accent: '#7DD3FC',
    glow: '#38BDF8',
    bossPrimary: '#1E3A8A',
    bossSecondary: '#0F172A',
    bossEye: '#F59E0B',
    liquid: '#0C4A6E',
  },
  crystal_peak: {
    skyTop: '#1D0926',
    skyBottom: '#4A1859',
    farLayer: '#2B0F38',
    midLayer: '#4B1D5E',
    stoneTop: '#7E22CE',
    stoneBottom: '#230C33',
    accent: '#F0ABFC',
    glow: '#E879F9',
    bossPrimary: '#A21CAF',
    bossSecondary: '#1E1B4B',
    bossEye: '#FEF08A',
    liquid: '#86198F',
  },
  deepnest: {
    skyTop: '#070709',
    skyBottom: '#18181D',
    farLayer: '#0E0E12',
    midLayer: '#1F1F27',
    stoneTop: '#32323E',
    stoneBottom: '#09090C',
    accent: '#FCA5A5',
    glow: '#EF4444',
    bossPrimary: '#1C1917',
    bossSecondary: '#450A0A',
    bossEye: '#F97316',
    liquid: '#18181B',
  },
  ancient_basin: {
    skyTop: '#06070B',
    skyBottom: '#1A1C28',
    farLayer: '#0D0E16',
    midLayer: '#222436',
    stoneTop: '#3F435E',
    stoneBottom: '#0A0B12',
    accent: '#C4B5FD',
    glow: '#F97316',
    bossPrimary: '#2E2F44',
    bossSecondary: '#090A0F',
    bossEye: '#FB923C',
    liquid: '#020617',
  },
  kingdoms_edge: {
    skyTop: '#141923',
    skyBottom: '#334155',
    farLayer: '#1F2937',
    midLayer: '#475569',
    stoneTop: '#64748B',
    stoneBottom: '#1E293B',
    accent: '#F1F5F9',
    glow: '#FDE68A',
    bossPrimary: '#9F1239',
    bossSecondary: '#1E293B',
    bossEye: '#FFFFFF',
    liquid: '#0F172A',
  },
  white_palace: {
    skyTop: '#1B1915',
    skyBottom: '#5C4B2A',
    farLayer: '#3A3122',
    midLayer: '#786238',
    stoneTop: '#D6D3D1',
    stoneBottom: '#44403C',
    accent: '#FEF08A',
    glow: '#FDE047',
    bossPrimary: '#F8FAFC',
    bossSecondary: '#CA8A04',
    bossEye: '#F59E0B',
    liquid: '#FEF3C7',
  },
};

interface LevelSeed {
  biome: HollowBiome;
  regionNumber: number;
  regionName: string;
  regionNameAr: string;
  title: string;
  titleAr: string;
  subtitle: string;
  subtitleAr: string;
  weather: HollowWeather;
  bossName: string;
  bossNameAr: string;
  bossTitle: string;
  bossTitleAr: string;
  bossShape: HollowBossShape;
  attacks: HollowBossAttack[];
  speaker: string;
  speakerAr: string;
  dialogue: string;
  dialogueAr: string;
}

const TWENTY_HOLLOW_SEEDS: LevelSeed[] = [
  {
    biome: 'dirtmouth',
    regionNumber: 1,
    regionName: 'The Fading Town',
    regionNameAr: 'البلدة الخافتة',
    title: 'Dirtmouth Descent',
    titleAr: 'هبوط ديرتموث',
    subtitle: 'Lanterns shiver beside the old well into Hallownest.',
    subtitleAr: 'فوانيس خافتة عند البئر القديمة نحو مملكة هالونست.',
    weather: 'dust_motes',
    bossName: 'Hollow Husk',
    bossNameAr: 'الحارس الأجوف',
    bossTitle: 'Gatekeeper of the Well',
    bossTitleAr: 'حارس بئر الهبوط',
    bossShape: 'false_knight',
    attacks: ['slam_wave', 'leap_crush'],
    speaker: 'Elderbug',
    speakerAr: 'شيخ البلدة',
    dialogue: 'You come seeking the kingdom below? Mind the well—none return unchanged.',
    dialogueAr: 'أجئت باحثاً عن المملكة تحت الأرض؟ احذر البئر، فمن ينزل لا يعود كما كان.',
  },
  {
    biome: 'crossroads',
    regionNumber: 1,
    regionName: 'Forgotten Crossroads',
    regionNameAr: 'مفترق الطرق المنسي',
    title: 'Forgotten Crossroads',
    titleAr: 'المفترق المنسي',
    subtitle: 'Echoing stone highways where infected pilgrims still march.',
    subtitleAr: 'طرق حجرية صامتة لا يزال يجوبها الحجاج المصابون.',
    weather: 'dust_motes',
    bossName: 'False Knight',
    bossNameAr: 'الفارس الزائف',
    bossTitle: 'Bearer of Stolen Armor',
    bossTitleAr: 'سارق درع الحارس العظيم',
    bossShape: 'false_knight',
    attacks: ['slam_wave', 'leap_crush', 'orb_barrage'],
    speaker: 'Cornifer',
    speakerAr: 'كورنيفر الخرائطي',
    dialogue: 'Hear that heavy iron clang? A giant brute guards the shrine ahead.',
    dialogueAr: 'أتسمع صليل الحديد الثقيل؟ عملاق مدرع يحرس المزار أمامك.',
  },
  {
    biome: 'crossroads',
    regionNumber: 1,
    regionName: 'Forgotten Crossroads',
    regionNameAr: 'مفترق الطرق المنسي',
    title: 'Ancestral Mound',
    titleAr: 'تلة الأجداد',
    subtitle: 'Whispering skull arches lit by pale Soul totems.',
    subtitleAr: 'أقواس جماجم هامسة مضاءة بتماثيل الروح الشاحبة.',
    weather: 'void_wisps',
    bossName: 'Brooding Vessel',
    bossNameAr: 'الوعاء المنسي',
    bossTitle: 'Keeper of the Mound',
    bossTitleAr: 'حارس تعويذة الروح',
    bossShape: 'broken_vessel',
    attacks: ['orb_barrage', 'dash_spear', 'slam_wave'],
    speaker: 'Snail Shaman',
    speakerAr: 'شامان القواقع',
    dialogue: 'Strike your foes to draw forth Soul, then release it as vengeance.',
    dialogueAr: 'اضرب أعداءك لتستمد الروح، ثم أطلقها طاقة مدمرة!',
  },
  {
    biome: 'greenpath',
    regionNumber: 1,
    regionName: 'Greenpath Canopy',
    regionNameAr: 'أدغال المسار الأخضر',
    title: 'Greenpath Canopy',
    titleAr: 'أغصان المسار الأخضر',
    subtitle: 'Overgrown emerald caverns drifting with luminous spores.',
    subtitleAr: 'كهوف زمردية متشابكة تسبح فيها الجراثيم المضيئة.',
    weather: 'spores',
    bossName: 'Hornet Sentinel',
    bossNameAr: 'هورنت الحارسة',
    bossTitle: 'Protector of Hallownest',
    bossTitleAr: 'حامية أطلال هالونست',
    bossShape: 'hornet',
    attacks: ['dash_spear', 'leap_crush', 'orb_barrage'],
    speaker: 'Hornet',
    speakerAr: 'هورنت',
    dialogue: 'Come no closer, ghost. This kingdom hides a burden too heavy for one so small.',
    dialogueAr: 'لا تقترب أكثر أيها الشبح. هذه المملكة تحمل سراً أثقل منك.',
  },
  {
    biome: 'greenpath',
    regionNumber: 2,
    regionName: 'Greenpath Canopy',
    regionNameAr: 'أدغال المسار الأخضر',
    title: 'Lake of Unn',
    titleAr: 'بحيرة أون',
    subtitle: 'Acid mists drift over ancient submerged mossy temples.',
    subtitleAr: 'ضباب حمضي يطفو فوق معابد مغمورة بالطحالب القديمة.',
    weather: 'spores',
    bossName: 'Moss Charger',
    bossNameAr: 'عملاق الطحالب',
    bossTitle: 'Tangle of Greenpath',
    bossTitleAr: 'حارس البحيرة الخضراء',
    bossShape: 'dung_defender',
    attacks: ['leap_crush', 'slam_wave', 'orb_barrage'],
    speaker: 'Quirrel',
    speakerAr: 'كويريل',
    dialogue: 'The moss breathes here. Watch the shimmering pools—they bite deeper than stone.',
    dialogueAr: 'الطحالب تتنفس هنا. احذر البرك اللامعة فهي أخطر من السيوف.',
  },
  {
    biome: 'fungal_wastes',
    regionNumber: 2,
    regionName: 'Fungal Wastes',
    regionNameAr: 'براري الفطريات',
    title: 'Fungal Wastes',
    titleAr: 'براري الفطريات',
    subtitle: 'Springing spore caps tower above amber fungal pools.',
    subtitleAr: 'قبعات فطرية مرتفعة تتدلى فوق برك الكهرمان الحمضي.',
    weather: 'spores',
    bossName: 'Shroom Warlord',
    bossNameAr: 'سيد الفطر',
    bossTitle: 'Champion of the Wastes',
    bossTitleAr: 'بطل براري الفطريات',
    bossShape: 'dung_defender',
    attacks: ['orb_barrage', 'slam_wave', 'leap_crush'],
    speaker: 'Cloth',
    speakerAr: 'كلوث',
    dialogue: 'My club is itching for a grand duel! Stand firm beside me, friend.',
    dialogueAr: 'سلاحي متعطش لنزال عظيم! اثبت إلى جانبي أيها الصديق.',
  },
  {
    biome: 'fungal_wastes',
    regionNumber: 2,
    regionName: 'Fungal Wastes',
    regionNameAr: 'براري الفطريات',
    title: 'Mantis Village',
    titleAr: 'قرية السرعوف',
    subtitle: 'A proud warrior tribe that yields only to honor in combat.',
    subtitleAr: 'قبيلة محاربين فخورة لا تخضع إلا لقوة المبارزة.',
    weather: 'dust_motes',
    bossName: 'Mantis Lords',
    bossNameAr: 'أسياد السرعوف',
    bossTitle: 'Sovereigns of the Village',
    bossTitleAr: 'حكام قرية المحاربين',
    bossShape: 'mantis_lords',
    attacks: ['dash_spear', 'orb_barrage', 'sky_pillars'],
    speaker: 'Quirrel',
    speakerAr: 'كويريل',
    dialogue: 'They strike with discipline and speed. Parry their rhythm with your Nail.',
    dialogueAr: 'هجماتهم سريعة ودقيقة. واجه إيقاعهم بضربات مسمارك.',
  },
  {
    biome: 'city_of_tears',
    regionNumber: 2,
    regionName: 'City of Tears',
    regionNameAr: 'مدينة الدموع',
    title: 'City of Tears',
    titleAr: 'مدينة الدموع',
    subtitle: 'Eternal rain falls down blue gothic spires and lamp-lit bridges.',
    subtitleAr: 'أمطار أبدية تتساقط على الأبراج القوطية الزرقاء والجسور المضيئة.',
    weather: 'rain',
    bossName: 'Watcher Knight',
    bossNameAr: 'فارس الحراسة',
    bossTitle: 'Shell of the Spire',
    bossTitleAr: 'درع البرج الممطر',
    bossShape: 'watcher_knight',
    attacks: ['dash_spear', 'leap_crush', 'slam_wave'],
    speaker: 'Relic Seeker',
    speakerAr: 'باحث الآثار',
    dialogue: 'Blue rain from the lake above never stops. Even the stone weeps for Hallownest.',
    dialogueAr: 'المطر الأزرق لا يتوقف أبداً... حتى الحجر يبكي على مجد هالونست.',
  },
  {
    biome: 'city_of_tears',
    regionNumber: 3,
    regionName: 'City of Tears',
    regionNameAr: 'مدينة الدموع',
    title: 'Soul Sanctum',
    titleAr: 'مزار الأرواح',
    subtitle: 'Forbidden stained-glass chambers humming with harvested Soul.',
    subtitleAr: 'قاعات زجاجية محرمة تضج بطاقة الأرواح المسروقة.',
    weather: 'rain',
    bossName: 'Soul Master',
    bossNameAr: 'سيد الأرواح',
    bossTitle: 'Arch-Scholar of Sanctum',
    bossTitleAr: 'رئيس سحرة المزار',
    bossShape: 'soul_master',
    attacks: ['orb_barrage', 'sky_pillars', 'dash_spear'],
    speaker: 'Nailsmith',
    speakerAr: 'حدّاد المسامير',
    dialogue: 'Those scholars chased immortality inside glass vessels and lost their minds.',
    dialogueAr: 'طارد أولئك السحرة الخلود داخل قوارير الروح حتى فقدوا عقولهم.',
  },
  {
    biome: 'city_of_tears',
    regionNumber: 3,
    regionName: 'City of Tears',
    regionNameAr: 'مدينة الدموع',
    title: 'Royal Waterways',
    titleAr: 'الممرات الملكية',
    subtitle: 'Flooded brass aqueducts guarded by a booming loyal knight.',
    subtitleAr: 'قنوات نحاسية مغمورة يحرسها فارس مخلص صاخب.',
    weather: 'rain',
    bossName: 'Dung Defender',
    bossNameAr: 'المدافع الملكي',
    bossTitle: 'Ogrim of the Five Knights',
    bossTitleAr: 'أحد الفرسان الخمسة العظام',
    bossShape: 'dung_defender',
    attacks: ['leap_crush', 'orb_barrage', 'slam_wave'],
    speaker: 'Ogrim',
    speakerAr: 'أوغريم',
    dialogue: 'DOMA DOMA! Prove your courage to the court of old!',
    dialogueAr: 'دوما دوما! أثبت شجاعتك أمام حرس المملكة القديمة!',
  },
  {
    biome: 'crystal_peak',
    regionNumber: 3,
    regionName: 'Crystal Peak',
    regionNameAr: 'قمة الكريستال',
    title: 'Crystal Peak',
    titleAr: 'قمة الكريستال',
    subtitle: 'Singing violet prisms slice dazzling beams across deep shafts.',
    subtitleAr: 'منشورات بنفسجية لامعة تطلق أشعة قاطعة عبر المناجم العميقة.',
    weather: 'crystal_shards',
    bossName: 'Crystal Guardian',
    bossNameAr: 'حارس الكريستال',
    bossTitle: 'Prism Sentinel of the Peak',
    bossTitleAr: 'حارس المناجم المضيئة',
    bossShape: 'crystal_guardian',
    attacks: ['sky_pillars', 'orb_barrage', 'slam_wave'],
    speaker: 'Myla',
    speakerAr: 'مايلا',
    dialogue: 'Can you hear the crystals humming? They sparkle brighter every night.',
    dialogueAr: 'أتسمع غناء البلورات؟ بريقها يزداد شدة مع كل لحظة.',
  },
  {
    biome: 'crystal_peak',
    regionNumber: 3,
    regionName: 'Crystal Peak',
    regionNameAr: 'قمة الكريستال',
    title: "Hallownest's Crown",
    titleAr: 'تاج هالونست',
    subtitle: 'The highest radiant spire overlooking the shadowed depths.',
    subtitleAr: 'أعلى قمة متوهجة تطل على أعماق المملكة المظلمة.',
    weather: 'crystal_shards',
    bossName: 'Enraged Guardian',
    bossNameAr: 'الحارس الهائج',
    bossTitle: 'Crowned Prism Tyrant',
    bossTitleAr: 'طاغية البلورات المشتعلة',
    bossShape: 'crystal_guardian',
    attacks: ['sky_pillars', 'dash_spear', 'orb_barrage'],
    speaker: 'Seer',
    speakerAr: 'العرافة',
    dialogue: 'Above the peak shines a forgotten star. Remember who stood against its glare.',
    dialogueAr: 'فوق القمة يلمع نجم منسي. تذكّر من وقف أمام سطوعه الحارق.',
  },
  {
    biome: 'deepnest',
    regionNumber: 4,
    regionName: 'Deepnest',
    regionNameAr: 'الأعماق المظلمة',
    title: 'Resting Grounds',
    titleAr: 'مراقد الأطياف',
    subtitle: 'Lantern-lit tombs echoing with lingering warrior dreams.',
    subtitleAr: 'أضرحة مضاءة بالفوانيس تصدح بأحلام المحاربين الراحلين.',
    weather: 'void_wisps',
    bossName: 'Xero the Dreamer',
    bossNameAr: 'زيرو الحالم',
    bossTitle: 'Spirit of Betrayal',
    bossTitleAr: 'طيف الرماح الطائرة',
    bossShape: 'soul_master',
    attacks: ['orb_barrage', 'dash_spear', 'void_arc'],
    speaker: 'Seer',
    speakerAr: 'العرافة',
    dialogue: 'Quietly they linger between dusk and dawn, guarding vows long broken.',
    dialogueAr: 'تبقى الأرواح معلقة بين الغسق والفجر تحرس عهوداً قديمة.',
  },
  {
    biome: 'deepnest',
    regionNumber: 4,
    regionName: 'Deepnest',
    regionNameAr: 'الأعماق المظلمة',
    title: 'Deepnest Tunnels',
    titleAr: 'أنفاق الأعماق',
    subtitle: 'Pitch-black spider corridors lined with skittering chitin.',
    subtitleAr: 'أنفاق حالكة السواد تعج بالعناكب والهمسات المخيفة.',
    weather: 'dust_motes',
    bossName: 'Nosk the Mimic',
    bossNameAr: 'نوسك المقلد',
    bossTitle: 'Shape-Stealer of the Dark',
    bossTitleAr: 'صياد الظلال الخادع',
    bossShape: 'nosk',
    attacks: ['leap_crush', 'orb_barrage', 'dash_spear'],
    speaker: 'Tiso',
    speakerAr: 'تيسو',
    dialogue: 'Don’t trust your own reflection down here. Something wears our masks.',
    dialogueAr: 'لا تثق بانعكاسك في هذا الظلام... هناك وحش يرتدي أقنعتنا.',
  },
  {
    biome: 'deepnest',
    regionNumber: 4,
    regionName: 'Deepnest',
    regionNameAr: 'الأعماق المظلمة',
    title: "Beast's Den",
    titleAr: 'عرين الوحش',
    subtitle: 'Tangled silken vaults hanging above abyssal drop-offs.',
    subtitleAr: 'أقبية حريرية متشابكة معلّقة فوق هوة لا قاع لها.',
    weather: 'void_wisps',
    bossName: 'Weaver Matriarch',
    bossNameAr: 'ملكة النسيج',
    bossTitle: 'Sovereign of Deepnest',
    bossTitleAr: 'حاكمة شباك الأعماق',
    bossShape: 'nosk',
    attacks: ['dash_spear', 'sky_pillars', 'orb_barrage'],
    speaker: 'Hornet',
    speakerAr: 'هورنت',
    dialogue: 'Here rests the pact my kin sealed in shadow. Cut the silk and press forward.',
    dialogueAr: 'هنا يرقد العهد الذي ختمته عشيرتي. اقطع الخيوط وتقدّم.',
  },
  {
    biome: 'ancient_basin',
    regionNumber: 4,
    regionName: 'Ancient Basin',
    regionNameAr: 'الحوض القديم',
    title: 'Ancient Basin',
    titleAr: 'الحوض القديم',
    subtitle: 'Silent black stone buried deep beneath the dead palace.',
    subtitleAr: 'صخور سوداء صامتة مدفونة تحت أطلال القصر المهجور.',
    weather: 'void_wisps',
    bossName: 'Broken Vessel',
    bossNameAr: 'الوعاء المحطم',
    bossTitle: 'Lost Kin of the Void',
    bossTitleAr: 'الشقيق الساقط بالعدوى',
    bossShape: 'broken_vessel',
    attacks: ['dash_spear', 'orb_barrage', 'slam_wave'],
    speaker: 'White Lady',
    speakerAr: 'السيدة البيضاء',
    dialogue: 'Another shell forged of dark and pale. Free it from the orange dream.',
    dialogueAr: 'قشرة أخرى من الظلام والنور. حرّرها من الكابوس المتوهج.',
  },
  {
    biome: 'ancient_basin',
    regionNumber: 5,
    regionName: 'The Abyss',
    regionNameAr: 'الهاوية السحيقة',
    title: 'The Abyss',
    titleAr: 'الهاوية',
    subtitle: 'Where void tendrils rise from an ocean of blackened memory.',
    subtitleAr: 'حيث ترتفع أذرع الفراغ من محيط الذكريات المظلمة.',
    weather: 'void_wisps',
    bossName: 'Shade Lord Echo',
    bossNameAr: 'صدى سيد الظلال',
    bossTitle: 'Avatar of the Abyss',
    bossTitleAr: 'تجسيد الفراغ الأبدي',
    bossShape: 'hollow_vessel',
    attacks: ['void_arc', 'sky_pillars', 'dash_spear'],
    speaker: 'Abyss Whisper',
    speakerAr: 'همس الهاوية',
    dialogue: 'No cost too great. Unite the darkness within your shell.',
    dialogueAr: 'لا ثمن عظيم أكثر من اللازم... وحّد الظلام داخل قشرتك.',
  },
  {
    biome: 'kingdoms_edge',
    regionNumber: 5,
    regionName: "Kingdom's Edge",
    regionNameAr: 'حافة المملكة',
    title: "Kingdom's Edge",
    titleAr: 'حافة المملكة',
    subtitle: 'Pale ash falls ceaselessly over jagged wind-carved cliffs.',
    subtitleAr: 'رماد أبيض يتساقط بلا توقف فوق الجروف الصخرية الحادة.',
    weather: 'ash',
    bossName: 'Hornet Protector',
    bossNameAr: 'هورنت المحترفة',
    bossTitle: 'Blade of the Ashlands',
    bossTitleAr: 'نصل أراضي الرماد',
    bossShape: 'hornet',
    attacks: ['dash_spear', 'sky_pillars', 'leap_crush'],
    speaker: 'Hornet',
    speakerAr: 'هورنت',
    dialogue: 'Show me you can face the true heart of this ruin, little shadow!',
    dialogueAr: 'أرني أنك قادر على مواجهة قلب هذا الخراب أيها الظل الصغير!',
  },
  {
    biome: 'white_palace',
    regionNumber: 5,
    regionName: 'White Palace',
    regionNameAr: 'القصر الأبيض',
    title: 'White Palace',
    titleAr: 'القصر الأبيض',
    subtitle: 'Gleaming gilded arches and spinning silver saws guard the throne.',
    subtitleAr: 'أقواس مذهبة ومناشير فضية دوّارة تحرس العرش الأخير.',
    weather: 'sunbeams',
    bossName: 'Pure Vessel',
    bossNameAr: 'الوعاء النقي',
    bossTitle: 'Prime Knight of Pale Light',
    bossTitleAr: 'الفارس الأسمى للنور الشاحب',
    bossShape: 'hollow_vessel',
    attacks: ['dash_spear', 'sky_pillars', 'void_arc', 'slam_wave'],
    speaker: 'Pale Echo',
    speakerAr: 'صدى الملك الشاحب',
    dialogue: 'No mind to think. No will to break. Prove your silence against the Pure.',
    dialogueAr: 'بلا عقل يفكر... وبلا إرادة تنكسر. أثبت قوتك أمام النقاء المطلق.',
  },
  {
    biome: 'white_palace',
    regionNumber: 5,
    regionName: 'Temple of the Sun',
    regionNameAr: 'معبد الشمس',
    title: 'Temple of the Sun',
    titleAr: 'معبد الشمس',
    subtitle: 'Blinding golden radiance crowns the final ascent of Hallownest.',
    subtitleAr: 'إشعاع ذهبي ساطع يكلّل الصعود الأخير في مملكة هالونست.',
    weather: 'sunbeams',
    bossName: 'The Radiance',
    bossNameAr: 'الإشعاع المطلق',
    bossTitle: 'Forgotten Light of Dreams',
    bossTitleAr: 'النور المنسي للأحلام',
    bossShape: 'radiance',
    attacks: ['sky_pillars', 'orb_barrage', 'void_arc', 'dash_spear'],
    speaker: 'Seer',
    speakerAr: 'العرافة',
    dialogue: 'Ascend into the blazing dream and extinguish the light that broke the world!',
    dialogueAr: 'اصعد إلى قلب الحلم المشتعل وأطفئ النور الذي حطّم المملكة!',
  },
];

export function buildTwentyHollowLevels(
  difficultyMult = 1.0,
  paletteShift?: Partial<HollowPalette>
): HollowLevelConfig[] {
  return TWENTY_HOLLOW_SEEDS.map((seed, idx) => {
    const lv = idx + 1;
    const basePal = BIOME_PALETTES[seed.biome];
    const bossScale = Number(Math.min(2.3, 0.96 + idx * 0.068).toFixed(2));
    // Smooth escalating boss HP that scales dramatically across the 20 subterranean stages
    const bossHp = Math.round(380 * Math.pow(1.24, idx) * difficultyMult);
    const bossAttackRateMs = Math.max(580, Math.round((1480 - idx * 34) / Math.sqrt(difficultyMult)));
    const courseLengthPx = Math.round(6200 + idx * 980);
    const diffLabel =
      lv <= 5 ? 'Pilgrim' : lv <= 10 ? 'Sentinel' : lv <= 15 ? 'Abyssal' : 'Radiant';
    const diffLabelAr =
      lv <= 5 ? 'استكشاف' : lv <= 10 ? 'صعب' : lv <= 15 ? 'هاوية' : 'إشعاعي';

    return {
      levelNumber: lv,
      regionNumber: seed.regionNumber,
      biome: seed.biome,
      regionName: seed.regionName,
      regionNameAr: seed.regionNameAr,
      title: seed.title,
      titleAr: seed.titleAr,
      subtitle: seed.subtitle,
      subtitleAr: seed.subtitleAr,
      weather: seed.weather,
      bossName: seed.bossName,
      bossNameAr: seed.bossNameAr,
      bossTitle: seed.bossTitle,
      bossTitleAr: seed.bossTitleAr,
      bossShape: seed.bossShape,
      bossHp,
      bossScale,
      bossSpeed: Number((1 + idx * 0.055 * Math.sqrt(difficultyMult)).toFixed(2)),
      bossAttackRateMs,
      bossAttacks: seed.attacks,
      courseLengthPx,
      geoReward: 40 + lv * 20,
      palette: { ...basePal, ...(paletteShift ?? {}) },
      music: {
        title: seed.title,
        bpm: 94 + (idx % 6) * 6,
        scale: lv >= 16 ? 'boss' : lv >= 10 ? 'cyber' : 'heroic',
        wave: lv % 2 === 0 ? 'sine' : 'triangle',
        baseHz: 146.8 + (idx % 5) * 18,
      },
      difficultyLabel: diffLabel,
      difficultyLabelAr: diffLabelAr,
    };
  });
}

export function buildDefaultHollowStory(title: string): HollowStoryScenario {
  const beats: HollowStoryBeat[] = TWENTY_HOLLOW_SEEDS.map((s, idx) => {
    const lv = idx + 1;
    return {
      id: `hk-beat-${lv}`,
      levelNumber: lv,
      title: `${lv}. ${s.title}`,
      titleAr: `${lv}. ${s.titleAr}`,
      speaker: s.speaker,
      speakerAr: s.speakerAr,
      dialogue: s.dialogue,
      dialogueAr: s.dialogueAr,
      objective: `Cross ${s.title} and defeat ${s.bossName}.`,
      objectiveAr: `اجتز ${s.titleAr} واهزم ${s.bossNameAr}.`,
    };
  });

  return {
    storyTitle: `${title} · Chronicles of Hallownest`,
    storyTitleAr: `${title} · سجلات مملكة هالونست`,
    premise:
      'A silent wanderer descends beneath the fading town of Dirtmouth into 20 ruined subterranean realms gripped by an ancient blinding dream.',
    premiseAr:
      'يهبط محارب صامت من بلدة ديرتموث عبر 20 عالماً سفلياً مدمّراً تسيطر عليها لعنة حلم مضيء قديم.',
    sealWarning: 'Break every guardian seal across the five depths or fade into the Abyss.',
    sealWarningAr: 'اكسر أختام الحرّاس العشرين في الأعماق الخمسة قبل أن يبتلع الفراغ المملكة.',
    epilogue:
      'With the Radiance extinguished beneath the final crown, the underground lanterns softly dim in peace.',
    epilogueAr:
      'بعد إطفاء الإشعاع في معبد الشمس، يعمّ السكون جميع كهوف هالونست وتستريح الأرواح بسلام.',
    beats,
  };
}

export const HOLLOW_EDITIONS_CATALOG: HollowGameEdition[] = [
  {
    id: 'hallownest-classic-20',
    title: 'Hallownest Descent · 20 Realms',
    titleAr: 'هبوط هالونست · 20 مستوى',
    subtitle: 'Full gothic underground expedition from Dirtmouth to the Temple of the Sun.',
    subtitleAr: 'مغامرة مترويدفينيا كاملة من ديرتموث حتى معبد الشمس بـ 20 زعيماً.',
    defaultSkin: 'vessel_pale',
    difficultyMult: 1.0,
    levels: buildTwentyHollowLevels(1.0),
    story: buildDefaultHollowStory('Hallownest Descent'),
    version: 1,
  },
  {
    id: 'silksong-crimson-20',
    title: 'Crimson Thread · 20 Realms',
    titleAr: 'خيط القرمز · 20 مستوى',
    subtitle: 'Swift silk-clad campaign with crimson twilight caverns and brisker bosses.',
    subtitleAr: 'حملة سريعة برداء القرمز مع إضاءة قوطية حمراء وزعماء أسرع.',
    defaultSkin: 'hornet_crimson',
    difficultyMult: 1.15,
    levels: buildTwentyHollowLevels(1.15, {
      skyTop: '#1A070D',
      skyBottom: '#420F1F',
      accent: '#FDA4AF',
      glow: '#FB7185',
    }),
    story: buildDefaultHollowStory('Crimson Thread'),
    version: 1,
  },
  {
    id: 'steel-abyss-20',
    title: 'Abyssal Eclipse · 20 Realms',
    titleAr: 'كسوف الهاوية · 20 مستوى',
    subtitle: 'Dark high-stakes edition forged in shadow and pale void energy.',
    subtitleAr: 'نسخة داكنة عالية التحدي بطاقة الفراغ الشاحبة وأعداء أشد صلابة.',
    defaultSkin: 'shadow_lord',
    difficultyMult: 1.32,
    levels: buildTwentyHollowLevels(1.32, {
      skyTop: '#040509',
      skyBottom: '#131626',
      accent: '#C4B5FD',
      glow: '#A78BFA',
    }),
    story: buildDefaultHollowStory('Abyssal Eclipse'),
    version: 1,
  },
];

export interface HollowStoryPreset {
  id: 'hallownest_classic' | 'crimson_silk' | 'abyss_reborn';
  label: string;
  labelAr: string;
  desc: string;
  descAr: string;
  build: (title: string) => HollowStoryScenario;
}

export const HOLLOW_STORY_PRESETS: HollowStoryPreset[] = [
  {
    id: 'hallownest_classic',
    label: 'Chronicles of Hallownest',
    labelAr: 'سجلات مملكة هالونست',
    desc: 'Classic sealed-dream gothic expedition across all 20 ruined realms.',
    descAr: 'رحلة قوطية كلاسيكية لكسر أختام الحلم القديم عبر 20 مملكة مهجورة.',
    build: (title) => buildDefaultHollowStory(title),
  },
  {
    id: 'crimson_silk',
    label: 'Vow of the Crimson Thread',
    labelAr: 'عهد خيط القرمز',
    desc: 'Fast revenge saga driven by silk weavers hunting a stolen royal oath.',
    descAr: 'ملحمة انتقام سريعة تقودها نسّاجات القرمز لاستعادة العهد الملكي المسروق.',
    build: (title) => {
      const base = buildDefaultHollowStory(title);
      return {
        ...base,
        storyTitle: `${title} · Vow of the Crimson Thread`,
        storyTitleAr: `${title} · عهد خيط القرمز`,
        premise:
          'When the Crimson Loom snapped beneath the cathedral, twenty armored wardens claimed the severed threads. Armed with a singing needle, you descend to stitch the fallen kingdom back together.',
        premiseAr:
          'عندما انقطع نول القرمز أسفل الكاتدرائية، استولى عشرون حارساً مدرّعاً على الخيوط المقدسة. تهبط بإبرتك الرنانة لاستعادة الخيوط وإعادة إحياء المملكة الساقطة.',
        sealWarning: 'Every thread torn awakens a faster guardian beneath the lantern arches.',
        sealWarningAr: 'كل خيط يُقطع يوقظ حارساً أسرع وأشد ضراوة تحت أقواس الفوانيس.',
        epilogue:
          'The final thread settles in silence upon the White Throne as crimson embers fade into dawn.',
        epilogueAr:
          'يستقر الخيط الأخير بصمت فوق العرش الأبيض بينما تتلاشى جمرات القرمز مع بزوغ الفجر.',
      };
    },
  },
  {
    id: 'abyss_reborn',
    label: 'Echoes of the Abyss',
    labelAr: 'أصداء الهاوية',
    desc: 'Dark void uprising where a forgotten vessel confronts the blinding sun crown.',
    descAr: 'انتفاضة الفراغ المظلم حيث يواجه وعاء منسي تاج الشمس الحارقة.',
    build: (title) => {
      const base = buildDefaultHollowStory(title);
      return {
        ...base,
        storyTitle: `${title} · Echoes of the Abyss`,
        storyTitleAr: `${title} · أصداء الهاوية`,
        premise:
          'Awakened from the deepest black ink basin, an unrecorded vessel ascends through twenty fractured shrines where memory itself burns like molten gold.',
        premiseAr:
          'من أعمق حوض حبر أسود يستيقظ وعاء لم تدوّنه السجلات، ليصعد عبر عشرين معبداً متصدعاً تحترق فيها الذكريات كالذهب المنصهر.',
        sealWarning: 'Hold tight to your Void focus — hesitation breaks your pale mask in two.',
        sealWarningAr: 'تمسّك بتركيز الفراغ، فأي تردد يكسر قناعك الشاحب إلى نصفين.',
        epilogue:
          'Shadow claims the blinding horizon, leaving only cool starlight drifting over calm stone.',
        epilogueAr:
          'يحتضن الظل الأفق الحارق، ولا يبقى سوى ضوء نجوم هادئ ينساب فوق الحجر الساكن.',
      };
    },
  },
];

export function synthesizeCustomHollowEdition(opts: {
  title?: string;
  prompt?: string;
  skin?: HollowKnightSkin;
  difficultyMult?: number;
  version?: number;
  storyPresetId?: HollowStoryPreset['id'];
  customStory?: HollowStoryScenario;
}): HollowGameEdition {
  const diff = opts.difficultyMult ?? 1.0;
  const skin = opts.skin ?? 'vessel_pale';
  const promptTitle = opts.prompt?.trim().slice(0, 36);
  const finalTitle = opts.title?.trim() || promptTitle || 'Custom Hallownest 20';
  const preset = HOLLOW_STORY_PRESETS.find((p) => p.id === opts.storyPresetId) ?? HOLLOW_STORY_PRESETS[0];
  return {
    id: `hk-custom-${Date.now()}-${Math.floor(Math.random() * 999)}`,
    title: finalTitle,
    titleAr: finalTitle,
    subtitle: `Custom 20-level gothic cavern adventure (${Math.round(diff * 100)}% challenge).`,
    subtitleAr: `نسخة هولو نايت مخصصة من 20 مستوى (${Math.round(diff * 100)}% صعوبة).`,
    defaultSkin: skin,
    difficultyMult: diff,
    levels: buildTwentyHollowLevels(diff),
    story: opts.customStory ? JSON.parse(JSON.stringify(opts.customStory)) : preset.build(finalTitle),
    version: opts.version ?? 1,
  };
}

function getBiomeEnemies(biome: HollowBiome, lv = 1): HollowEnemyKind[] {
  const shift = lv % 3;
  const pick = (pool: HollowEnemyKind[]): HollowEnemyKind[] => [
    pool[shift % pool.length],
    pool[(shift + 1) % pool.length],
    pool[(shift + 2) % pool.length],
  ];
  switch (biome) {
    case 'greenpath':
      return pick(['crawlid', 'vengefly', 'husk_guard']);
    case 'fungal_wastes':
      return pick(['mantis_youth', 'vengefly', 'husk_guard']);
    case 'city_of_tears':
      return pick(['husk_guard', 'vengefly', 'mantis_youth']);
    case 'crystal_peak':
      return pick(['crystal_hunter', 'vengefly', 'husk_guard']);
    case 'deepnest':
      return pick(['stalking_devout', 'crawlid', 'vengefly']);
    case 'ancient_basin':
      return pick(['void_tendril', 'stalking_devout', 'vengefly']);
    case 'kingdoms_edge':
      return pick(['mantis_youth', 'crystal_hunter', 'husk_guard']);
    case 'white_palace':
      return pick(['void_tendril', 'mantis_youth', 'crystal_hunter']);
    default:
      return pick(['crawlid', 'vengefly', 'husk_guard']);
  }
}

function buildHollowPuzzleForSegment(
  lv: number,
  puzzleIdx: number,
  anchorX: number,
  floorY: number
): HollowPuzzle {
  const kinds: HollowPuzzleKind[] = ['soul_seals', 'dream_bells', 'void_totem_chain'];
  const kind = kinds[(lv + puzzleIdx) % kinds.length];
  const nodeCount = lv >= 13 ? 5 : lv >= 6 ? 4 : 3;
  const spacing = 115;
  const gateX = Math.round(anchorX + nodeCount * spacing + 110);

  const nodes: HollowPuzzleNode[] = Array.from({ length: nodeCount }, (_, idx) => {
    const nx = Math.round(anchorX + idx * spacing);
    let ny = floorY - 46;
    if (kind === 'dream_bells') {
      ny = floorY - (108 + (idx % 2) * 34);
    } else if (kind === 'soul_seals') {
      ny = floorY - (66 + (idx % 3) * 28);
    }
    return {
      id: `hk-pz-n-${lv}-${puzzleIdx}-${idx + 1}`,
      x: nx,
      y: ny,
      order: idx + 1,
      activated: false,
    };
  });

  const titles: Record<HollowPuzzleKind, { en: string; ar: string }> = {
    soul_seals: { en: 'Dream Seal Sequence', ar: 'لغز أختام الحلم' },
    dream_bells: { en: 'Resonant Dream Bells', ar: 'أجراس الرنين الحلمي' },
    void_totem_chain: { en: 'Void Totem Chain', ar: 'سلسلة أعمدة الفراغ' },
  };

  return {
    id: `hk-pz-${lv}-${puzzleIdx}`,
    kind,
    title: titles[kind].en,
    titleAr: titles[kind].ar,
    gateX,
    barrierY: floorY,
    nodes,
    solved: false,
  };
}

export function buildHollowCourse(level: HollowLevelConfig, difficultyMult = 1.0): HollowCourseSpec {
  const FLOOR_Y = 446;
  const lv = level.levelNumber;
  const worldLength = level.courseLengthPx;
  const arenaLeftX = worldLength - 980;
  const bossGateX = arenaLeftX + 115;
  const benchX = Math.round(arenaLeftX * 0.5);

  const hazardType =
    level.biome === 'greenpath' || level.biome === 'fungal_wastes'
      ? 'acid'
      : level.biome === 'ancient_basin' || level.biome === 'deepnest'
        ? 'void'
        : 'spikes';

  let seed = lv * 7919 + level.regionNumber * 521;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };

  const platforms: HollowCourseSpec['platforms'] = [];
  const pits: HollowCourseSpec['pits'] = [];
  const enemies: HollowCourseSpec['enemies'] = [];
  const pickups: HollowCourseSpec['pickups'] = [];
  const totems: HollowCourseSpec['totems'] = [];
  const puzzles: HollowPuzzle[] = [];

  const biomePool = getBiomeEnemies(level.biome, lv);
  const segCount = Math.max(10, Math.round((arenaLeftX - 420) / 480));
  const segW = (arenaLeftX - 460) / segCount;

  // +200% monster & elite toughness multiplier across all 20 realms
  const MONSTER_STRENGTH_MULT = 3.0;

  // Warm-up totem & geo near start
  totems.push({ id: `hk-tot-start-${lv}`, kind: 'geo_deposit', x: 260, y: FLOOR_Y, hp: 36, maxHp: 36 });
  pickups.push(
    { id: `hk-geo-s1-${lv}`, kind: 'geo', x: 205, y: FLOOR_Y - 30, value: 12 + lv },
    { id: `hk-soul-s1-${lv}`, kind: 'soul_orb', x: 335, y: FLOOR_Y - 58 }
  );

  // Add Hallownest Seal Puzzle(s) between start -> bench and bench -> boss gate
  const p1Anchor = Math.max(540, Math.round(benchX * 0.44));
  puzzles.push(buildHollowPuzzleForSegment(lv, 1, p1Anchor, FLOOR_Y));
  if (lv >= 5 && arenaLeftX - benchX > 1400) {
    const p2Anchor = Math.round(benchX + (arenaLeftX - benchX) * 0.36);
    puzzles.push(buildHollowPuzzleForSegment(lv, 2, p2Anchor, FLOOR_Y));
  }

  for (let s = 0; s < segCount; s++) {
    const sx = Math.round(360 + s * segW);
    const midX = Math.round(sx + segW * 0.5);
    const nearBench = Math.abs(midX - benchX) < 175 || Math.abs(sx - benchX) < 140;

    // Pits with pogo-able spikes / acid / void
    if (!nearBench && (s % 2 === 0 || lv >= 6)) {
      const pitW = Math.round(126 + (lv % 4) * 14);
      const pitX = Math.round(sx + 90);
      if (Math.abs(pitX + pitW * 0.5 - benchX) > 145) {
        pits.push({ id: `hk-pit-${lv}-${s}`, x: pitX, w: pitW, hazard: hazardType });
        // Floating platform over wider pits so every gap is cleanly traversable
        platforms.push({
          id: `hk-p-gap-${lv}-${s}`,
          x: pitX + 18,
          y: FLOOR_Y - 82,
          w: Math.max(76, pitW - 36),
          kind: s % 4 === 0 && lv >= 5 ? 'moving' : level.biome === 'greenpath' ? 'moss' : 'stone',
          moveRangeX: s % 4 === 0 && lv >= 5 ? 36 : 0,
          moveSpeed: 1.3 + lv * 0.04,
        });
        pickups.push({
          id: `hk-geo-gap-${lv}-${s}`,
          kind: 'geo',
          x: Math.round(pitX + pitW * 0.5),
          y: FLOOR_Y - 122,
          value: 15 + lv,
        });
      }
    }

    // Stepped gothic ledges + collectibles
    const py = FLOOR_Y - (102 + ((s + lv) % 3) * 32);
    const px = Math.round(sx + segW * 0.44);
    platforms.push({
      id: `hk-p-hi-${lv}-${s}`,
      x: px,
      y: py,
      w: 118,
      kind: level.biome === 'greenpath' ? 'moss' : 'stone',
    });

    pickups.push({
      id: `hk-pk-${lv}-${s}`,
      kind:
        s % 7 === 3
          ? 'mask_shard'
          : s % 5 === 2
            ? 'vessel_frag'
            : s % 3 === 0
              ? 'soul_orb'
              : 'geo',
      x: px + 59,
      y: py - 34,
      value: 15 + lv * 2,
    });

    // Geo deposits & Soul Totems
    if (s % 2 === 1) {
      totems.push({
        id: `hk-tot-${lv}-${s}`,
        kind: s % 4 === 1 ? 'soul_totem' : 'geo_deposit',
        x: Math.round(sx + segW * 0.24),
        y: FLOOR_Y,
        hp: 40,
        maxHp: 40,
      });
    }

    // Enemies scaled progressively (+200% strength)
    if (!nearBench) {
      const groundKind = biomePool[s % biomePool.length];
      const isFlyer = groundKind === 'vengefly' || groundKind === 'crystal_hunter';
      const ex = Math.round(sx + segW * 0.62);
      const ey = isFlyer ? 225 + Math.round(rand() * 60) : FLOOR_Y;
      const baseHp =
        groundKind === 'husk_guard' || groundKind === 'stalking_devout'
          ? 78
          : groundKind === 'mantis_youth' || groundKind === 'void_tendril'
            ? 56
            : 38;
      const isElite = s > 0 && s % 5 === 4;
      const eHp = Math.round((baseHp + lv * 6) * difficultyMult * MONSTER_STRENGTH_MULT * (isElite ? 1.25 : 1));
      enemies.push({
        id: `hk-e-${lv}-${s}`,
        kind: groundKind,
        x: ex,
        y: ey,
        minX: Math.max(sx + 20, ex - 125),
        maxX: Math.min(arenaLeftX - 85, ex + 125),
        hp: eHp,
        maxHp: eHp,
        speed: ((isFlyer ? 96 : 74) + lv * 2.6) * 1.22,
        elite: isElite,
        shootCooldown: Math.max(1.2, 2.5 - lv * 0.05),
      });
    }
  }

  // Apex Elite Gatekeeper Warden guarding the approach to the Boss Arena
  const apexKind = biomePool[0];
  const apexHp = Math.round((130 + lv * 14) * difficultyMult * MONSTER_STRENGTH_MULT);
  enemies.push({
    id: `hk-apex-${lv}`,
    kind: apexKind,
    x: Math.round(arenaLeftX - 165),
    y: apexKind === 'vengefly' || apexKind === 'crystal_hunter' ? 245 : FLOOR_Y,
    minX: Math.max(benchX + 120, arenaLeftX - 280),
    maxX: arenaLeftX - 65,
    hp: apexHp,
    maxHp: apexHp,
    speed: (88 + lv * 2.8) * 1.28,
    elite: true,
    shootCooldown: Math.max(0.95, 1.85 - lv * 0.04),
  });

  // Dreamshield Orbs (early course, late course, and Boss Arena)
  pickups.push(
    { id: `hk-shield-early-${lv}`, kind: 'shield_orb', x: Math.round(benchX * 0.62), y: FLOOR_Y - 54 },
    { id: `hk-shield-late-${lv}`, kind: 'shield_orb', x: Math.round(benchX + (arenaLeftX - benchX) * 0.58), y: FLOOR_Y - 54 },
    { id: `hk-shield-arena-${lv}`, kind: 'shield_orb', x: arenaLeftX + 215, y: FLOOR_Y - 54 }
  );

  // Boss arena ledges for vertical dodging & pogo mastery
  platforms.push(
    { id: `hk-bp-l-${lv}`, x: arenaLeftX + 145, y: 336, w: 132, kind: 'stone' },
    { id: `hk-bp-m-${lv}`, x: arenaLeftX + 380, y: 274, w: 138, kind: 'stone' },
    { id: `hk-bp-r-${lv}`, x: arenaLeftX + 615, y: 336, w: 120, kind: 'stone' }
  );

  return {
    worldLength,
    benchX,
    arenaLeftX,
    bossGateX,
    platforms,
    pits,
    enemies,
    pickups,
    totems,
    puzzles,
  };
}
