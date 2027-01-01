import {
  CupheadAttackPattern,
  CupheadBiomeTheme,
  CupheadBossShape,
  CupheadCharmType,
  CupheadCourseCrate,
  CupheadCourseHazard,
  CupheadCoursePickup,
  CupheadCoursePit,
  CupheadCoursePlatform,
  CupheadCoursePuzzle,
  CupheadCourseSpec,
  CupheadDifficultyTier,
  CupheadGameTemplate,
  CupheadHeroCategory,
  CupheadHeroStyle,
  CupheadLevelConfig,
  CupheadMonsterPack,
  CupheadPalette,
  CupheadPathMonster,
  CupheadPathMonsterKind,
  CupheadPuzzleKind,
  CupheadShotType,
  CupheadStoryBeat,
  CupheadStoryScenario,
  CupheadWeatherFx,
  CupheadWorldLandmark,
} from '../types/cuphead';

export const CUPHEAD_WEAPONS: {
  id: CupheadShotType;
  name: string;
  nameAr: string;
  desc: string;
  descAr: string;
  color: string;
  damage: number;
  fireRateMs: number;
}[] = [
  {
    id: 'peashooter',
    name: 'Peashooter',
    nameAr: 'مدفع البازلاء الكلاسيكي',
    desc: 'Long range, steady blue ink bolts.',
    descAr: 'مدى طويل وطلقات زرقاء متوازنة.',
    color: '#38BDF8',
    damage: 14,
    fireRateMs: 135,
  },
  {
    id: 'spread',
    name: 'Spread Shot',
    nameAr: 'الطلقات المتشعبة',
    desc: '5-way wide crimson burst with huge close DPS.',
    descAr: '5 طلقات متشعبة قوية جداً عن قرب.',
    color: '#EF4444',
    damage: 9,
    fireRateMs: 175,
  },
  {
    id: 'chaser',
    name: 'Chaser',
    nameAr: 'الرصاص المتتبع',
    desc: 'Auto-homing emerald stars for frantic dodging.',
    descAr: 'نجوم خضراء تتتبع الزعيم تلقائياً.',
    color: '#10B981',
    damage: 10,
    fireRateMs: 155,
  },
  {
    id: 'lobber',
    name: 'Lobber',
    nameAr: 'القذائف القافزة',
    desc: 'Heavy bouncing purple mortar orbs.',
    descAr: 'كرات ثقيلة تقفز على الأرض بضرر مضاعف.',
    color: '#A855F7',
    damage: 24,
    fireRateMs: 260,
  },
  {
    id: 'roundabout',
    name: 'Roundabout',
    nameAr: 'القرص المرتد',
    desc: 'Boomerang blades that sweep backward across the stage.',
    descAr: 'شفرات بوميرانغ ترتد عبر الشاشة.',
    color: '#06B6D4',
    damage: 17,
    fireRateMs: 185,
  },
  {
    id: 'laser_rail',
    name: 'Arcane Railgun',
    nameAr: 'شعاع الليزر الخارق',
    desc: 'High-velocity piercing electric beam cuts through shields.',
    descAr: 'شعاع ليزر خارق يخترق الدروع والوحوش.',
    color: '#FACC15',
    damage: 26,
    fireRateMs: 210,
  },
  {
    id: 'plasma_mortar',
    name: 'Inferno Mortar',
    nameAr: 'هاون البلازما المتفجر',
    desc: 'Explosive heavy plasma shells that deal splash damage.',
    descAr: 'قذائف بلازما ثقيلة تنفجر وتصيب الوحوش القريبة.',
    color: '#F97316',
    damage: 34,
    fireRateMs: 310,
  },
];

export const CUPHEAD_CHARMS: {
  id: CupheadCharmType;
  name: string;
  nameAr: string;
  desc: string;
  descAr: string;
}[] = [
  {
    id: 'smoke_dash',
    name: 'Smoke Bomb',
    nameAr: 'قنبلة الدخان (اختفاء)',
    desc: 'Invisible & invulnerable during dash.',
    descAr: 'تمنحك اختفاءً كاملاً أثناء الاندفاع.',
  },
  {
    id: 'extra_heart',
    name: 'Twin Heart (+1 HP)',
    nameAr: 'القلب الإضافي (+1 حياة)',
    desc: 'Start every stage with 4 HP instead of 3.',
    descAr: 'تبدأ كل مرحلة بـ 4 قلوب بدل 3.',
  },
  {
    id: 'parry_sugar',
    name: 'P. Sugar Auto-Parry',
    nameAr: 'صد وردي تلقائي',
    desc: 'First jump parry triggers automatically near pink shots.',
    descAr: 'تصد الضربات الوردية تلقائياً عند القفز.',
  },
  {
    id: 'twin_shield',
    name: 'Aegis Shield Tool',
    nameAr: 'أداة الدرع الواقي',
    desc: 'Energy barrier absorbs 1 lethal hit and recharges every 18s.',
    descAr: 'درع طاقة يمتص ضربة قاتلة ويتجدد كل 18 ثانية.',
  },
  {
    id: 'turbo_boots',
    name: 'Turbo Rocket Boots',
    nameAr: 'أحذية التوربو النفاثة',
    desc: '+22% sprint speed and boosted jump height.',
    descAr: 'سرعة ركض أعلى وقفز أقوى لتجاوز الفخاخ.',
  },
  {
    id: 'vampiric_orb',
    name: 'Soul Siphon Relic',
    nameAr: 'أداة امتصاص القلوب',
    desc: 'Defeating 5 tough monsters restores +1 HP automatically.',
    descAr: 'تستعيد +1 قلب تلقائياً عند هزيمة 5 وحوش صعبة.',
  },
];

export const CUPHEAD_HERO_CATEGORIES: {
  id: CupheadHeroCategory | 'all';
  label: string;
  labelAr: string;
}[] = [
  { id: 'all', label: 'All (24)', labelAr: 'الكل (24)' },
  { id: 'classic', label: 'Classic', labelAr: 'كلاسيك كاب هيد' },
  { id: 'politicians', label: 'Politicians', labelAr: 'سياسيون' },
  { id: 'music', label: 'Music & Raï', labelAr: 'فنانون وراي' },
  { id: 'sports', label: 'Sports', labelAr: 'رياضيون' },
  { id: 'science', label: 'Science', labelAr: 'علماء' },
  { id: 'cartoon', label: 'Cartoon & Heroes', labelAr: 'كارتون وأبطال' },
];

export interface CupheadHeroMeta {
  id: CupheadHeroStyle;
  name: string;
  nameAr: string;
  category: CupheadHeroCategory;
  categoryAr: string;
  color: string;
  accent: string;
  tag: string;
  tagAr: string;
}

export const CUPHEAD_HERO_ROSTER: CupheadHeroMeta[] = [
  // Classic Cuphead
  { id: 'cup_red', name: 'Cuppy Red', nameAr: 'كاب الأحمر (Cuppy)', category: 'classic', categoryAr: 'كلاسيك', color: '#DC2626', accent: '#FEF08A', tag: 'Inkwell', tagAr: 'كلاسيك' },
  { id: 'mug_blue', name: 'Mugpal Blue', nameAr: 'ماغ الأزرق (Mugpal)', category: 'classic', categoryAr: 'كلاسيك', color: '#2563EB', accent: '#BFDBFE', tag: 'Inkwell', tagAr: 'كلاسيك' },
  { id: 'chalice_gold', name: 'Golden Chalice', nameAr: 'الكأس الذهبية (Chalice)', category: 'classic', categoryAr: 'كلاسيك', color: '#D97706', accent: '#FEF08A', tag: 'Inkwell', tagAr: 'كلاسيك' },
  { id: 'ink_knight', name: 'Inkwell Knight', nameAr: 'فارس الحبر المدرع', category: 'classic', categoryAr: 'كلاسيك', color: '#475569', accent: '#CBD5E1', tag: 'Inkwell', tagAr: 'كلاسيك' },
  { id: 'cyber_cup', name: 'Neon Cyber Cup', nameAr: 'كاب السايبر النيون', category: 'classic', categoryAr: 'كلاسيك', color: '#06B6D4', accent: '#22D3EE', tag: 'Cyber', tagAr: 'نيون' },
  { id: 'shadow_cup', name: 'Shadow Phantom', nameAr: 'شبح الظلام الأسطوري', category: 'classic', categoryAr: 'كلاسيك', color: '#7C3AED', accent: '#C4B5FD', tag: 'Shadow', tagAr: 'ظلام' },
  // Politicians
  { id: 'donald_trump', name: 'Donald Trump', nameAr: 'دونالد ترامب', category: 'politicians', categoryAr: 'سياسيون', color: '#1E3A8A', accent: '#DC2626', tag: 'Leader', tagAr: 'سياسي' },
  { id: 'barack_obama', name: 'Barack Obama', nameAr: 'باراك أوباما', category: 'politicians', categoryAr: 'سياسيون', color: '#0F172A', accent: '#38BDF8', tag: 'Leader', tagAr: 'سياسي' },
  { id: 'emmanuel_macron', name: 'Emmanuel Macron', nameAr: 'إيمانويل ماكرون', category: 'politicians', categoryAr: 'سياسيون', color: '#1E40AF', accent: '#EF4444', tag: 'Leader', tagAr: 'سياسي' },
  // Music & Raï Icons
  { id: 'michael_jackson', name: 'Michael Jackson', nameAr: 'مايكل جاكسون', category: 'music', categoryAr: 'فنانون', color: '#B91C1C', accent: '#FACC15', tag: 'King of Pop', tagAr: 'ملك البوب' },
  { id: 'elvis_presley', name: 'Elvis Presley', nameAr: 'إلفيس بريسلي', category: 'music', categoryAr: 'فنانون', color: '#F8FAFC', accent: '#FACC15', tag: 'Rock King', tagAr: 'ملك الروك' },
  { id: 'madonna', name: 'Madonna', nameAr: 'مادونا', category: 'music', categoryAr: 'فنانون', color: '#DB2777', accent: '#FDE047', tag: 'Pop Icon', tagAr: 'نجمة البوب' },
  { id: 'cheb_khaled', name: 'Cheb Khaled', nameAr: 'الشاب خالد', category: 'music', categoryAr: 'راي جزائري', color: '#047857', accent: '#FACC15', tag: 'King of Raï', tagAr: 'ملك الراي' },
  { id: 'cheb_mami', name: 'Cheb Mami', nameAr: 'الشاب مامي', category: 'music', categoryAr: 'راي جزائري', color: '#334155', accent: '#F59E0B', tag: 'Prince of Raï', tagAr: 'أمير الراي' },
  { id: 'cheb_hasni', name: 'Cheb Hasni', nameAr: 'الشاب حسني', category: 'music', categoryAr: 'راي جزائري', color: '#78350F', accent: '#FEF08A', tag: 'Legend of Raï', tagAr: 'أسطورة الراي' },
  // Sports Legends
  { id: 'cristiano_ronaldo', name: 'Cristiano Ronaldo', nameAr: 'كريستيانو رونالدو', category: 'sports', categoryAr: 'رياضيون', color: '#DC2626', accent: '#FACC15', tag: 'No. 7', tagAr: 'رقم 7' },
  { id: 'lionel_messi', name: 'Lionel Messi', nameAr: 'ليونيل ميسي', category: 'sports', categoryAr: 'رياضيون', color: '#0EA5E9', accent: '#FDE047', tag: 'No. 10', tagAr: 'رقم 10' },
  { id: 'michael_jordan', name: 'Michael Jordan', nameAr: 'مايكل جوردان', category: 'sports', categoryAr: 'رياضيون', color: '#991B1B', accent: '#111827', tag: 'No. 23', tagAr: 'رقم 23' },
  // Science Icons
  { id: 'albert_einstein', name: 'Albert Einstein', nameAr: 'ألبرت أينشتاين', category: 'science', categoryAr: 'علماء', color: '#57534E', accent: '#38BDF8', tag: 'E=mc²', tagAr: 'فيزياء' },
  { id: 'nikola_tesla', name: 'Nikola Tesla', nameAr: 'نيكولا تيسلا', category: 'science', categoryAr: 'علماء', color: '#1E293B', accent: '#22D3EE', tag: 'AC Power', tagAr: 'كهرباء' },
  { id: 'marie_curie', name: 'Marie Curie', nameAr: 'ماري كوري', category: 'science', categoryAr: 'علماء', color: '#0F766E', accent: '#34D399', tag: 'Radium', tagAr: 'كيمياء' },
  // Cartoon & Superheroes
  { id: 'batman', name: 'Batman', nameAr: 'باتمان', category: 'cartoon', categoryAr: 'كارتون وأبطال', color: '#18181B', accent: '#FACC15', tag: 'Dark Knight', tagAr: 'بطل خارق' },
  { id: 'superman', name: 'Superman', nameAr: 'سوبرمان', category: 'cartoon', categoryAr: 'كارتون وأبطال', color: '#1D4ED8', accent: '#DC2626', tag: 'Man of Steel', tagAr: 'بطل خارق' },
  { id: 'mr_bean', name: 'Mr. Bean', nameAr: 'مستر بين', category: 'cartoon', categoryAr: 'كارتون وكوميديا', color: '#78350F', accent: '#DC2626', tag: 'Comedy', tagAr: 'كوميديا' },
];

export function getCupheadHeroMeta(id: CupheadHeroStyle): CupheadHeroMeta {
  return CUPHEAD_HERO_ROSTER.find((h) => h.id === id) ?? CUPHEAD_HERO_ROSTER[0];
}

export const CUPHEAD_DIFFICULTY_TIERS: {
  id: CupheadDifficultyTier;
  name: string;
  nameAr: string;
  mult: number;
}[] = [
  { id: 'simple', name: 'Simple (0.75x)', nameAr: 'سهل (0.75x)', mult: 0.75 },
  { id: 'regular', name: 'Regular (1.0x)', nameAr: 'عادي (1.0x)', mult: 1.0 },
  { id: 'expert', name: 'Expert (1.45x)', nameAr: 'صعب جداً (1.45x)', mult: 1.45 },
  { id: 'nightmare', name: 'Nightmare Overlord (1.95x)', nameAr: 'كابوسي وحشي (1.95x)', mult: 1.95 },
];

export const CUPHEAD_MONSTER_PACKS: {
  id: CupheadMonsterPack;
  name: string;
  nameAr: string;
}[] = [
  { id: 'mixed_legion', name: 'Mixed Elite Legion', nameAr: 'جيش الوحوش المتنوع الصعب' },
  { id: 'shadow_assassins', name: 'Shadow Stalkers', nameAr: 'سرب قتلة الظلام السريع' },
  { id: 'dragon_swarm', name: 'Inferno Wyrms', nameAr: 'عصبة تنانين الجحيم' },
  { id: 'arcane_cult', name: 'Arcane Wizards', nameAr: 'سحرة الظلام والمقذوفات' },
  { id: 'iron_juggernauts', name: 'Iron Juggernauts', nameAr: 'مدرعات الجوغر نوت العملاقة' },
];

export interface WorldBiomeProfile {
  biomeTheme: CupheadBiomeTheme;
  signatureShot: CupheadShotType;
  signatureCharm: CupheadCharmType;
  puzzleKind: CupheadPuzzleKind;
  worldToolName: string;
  worldToolNameAr: string;
  worldMonsterTheme: string;
  worldMonsterThemeAr: string;
  worldTrapTheme: string;
  worldTrapThemeAr: string;
  worldPuzzleTitle: string;
  worldPuzzleTitleAr: string;
  worldVfxLabel: string;
  worldVfxLabelAr: string;
  preferredMonsters: CupheadPathMonsterKind[];
  preferredHazards: CupheadCourseHazard['kind'][];
}

export const WORLD_BIOME_PROFILES: Record<CupheadWorldLandmark, WorldBiomeProfile> = {
  egypt_pyramids: {
    biomeTheme: 'desert_pharaoh',
    signatureShot: 'peashooter',
    signatureCharm: 'twin_shield',
    puzzleKind: 'runic_switches',
    worldToolName: 'Eye of Horus Shield',
    worldToolNameAr: 'تعويذة عين حورس الواقية',
    worldMonsterTheme: 'Anubis Jackals & Scarab Guards',
    worldMonsterThemeAr: 'حراس أنوبيس والجعارين الذهبية',
    worldTrapTheme: 'Sun-Disc Saws & Pharaonic Spears',
    worldTrapThemeAr: 'أقراص الشمس ورماح المعبد',
    worldPuzzleTitle: 'Hieroglyph Obelisk Seal (I → II → III)',
    worldPuzzleTitleAr: 'لغز مسلة الهيروغليفية (١ ← ٢ ← ٣)',
    worldVfxLabel: 'Golden Mirage & Pyramid Dust',
    worldVfxLabelAr: 'سراب الصحراء والغبار الذهبي',
    preferredMonsters: ['shield_brute', 'ember_wyrm', 'arcane_wizard', 'patrol_imp'],
    preferredHazards: ['spikes', 'sawblade', 'flame_jet', 'pendulum'],
  },
  china_great_wall: {
    biomeTheme: 'east_asian',
    signatureShot: 'spread',
    signatureCharm: 'smoke_dash',
    puzzleKind: 'lantern_match',
    worldToolName: 'Jade Smoke Fan',
    worldToolNameAr: 'مروحة الدخان واليشم الصينية',
    worldMonsterTheme: 'Terracotta Warriors & Jade Wyrms',
    worldMonsterThemeAr: 'جنود التيراكوتا وتنانين اليشم',
    worldTrapTheme: 'Shuriken Saws & Dragon Flame Vents',
    worldTrapThemeAr: 'نصال النينجا وأنفاق لهب التنين',
    worldPuzzleTitle: 'Crimson Pagoda Lantern Harmony',
    worldPuzzleTitleAr: 'لغز إضاءة فوانيس معبد اليشم',
    worldVfxLabel: 'Floating Sky Lanterns & Sparks',
    worldVfxLabelAr: 'فوانيس السماء المضيئة والشرر',
    preferredMonsters: ['ember_wyrm', 'shadow_stalker', 'arcane_wizard', 'shield_brute'],
    preferredHazards: ['flame_jet', 'sawblade', 'pendulum', 'spikes'],
  },
  usa_manhattan: {
    biomeTheme: 'americas_metro',
    signatureShot: 'laser_rail',
    signatureCharm: 'turbo_boots',
    puzzleKind: 'cyber_circuit',
    worldToolName: 'Liberty Jet Thruster',
    worldToolNameAr: 'نفاثات شعلة الحرية السريعة',
    worldMonsterTheme: 'Art-Deco Rivet Bots & Sky Drones',
    worldMonsterThemeAr: 'روبوتات مانهاتن والطائرات الكاشفة',
    worldTrapTheme: 'High-Voltage Arcs & Wrecking Balls',
    worldTrapThemeAr: 'أقواس الكهرباء وكرات الهدم الفولاذية',
    worldPuzzleTitle: 'Hudson Power Grid Circuit Lock',
    worldPuzzleTitleAr: 'لغز دائرة كهرباء شبكة نيويورك',
    worldVfxLabel: 'Skyline Searchlights & Brass Sparks',
    worldVfxLabelAr: 'كشافات ناطحات السحاب وشرارات الفولاذ',
    preferredMonsters: ['iron_juggernaut', 'cannon_turret', 'flyer_bat', 'shadow_stalker'],
    preferredHazards: ['laser_gate', 'pendulum', 'sawblade', 'flame_jet'],
  },
  france_paris: {
    biomeTheme: 'euro_royal',
    signatureShot: 'roundabout',
    signatureCharm: 'parry_sugar',
    puzzleKind: 'bell_chime',
    worldToolName: 'Eiffel Velvet Parry',
    worldToolNameAr: 'أداة الصد المخملي الباريسي',
    worldMonsterTheme: 'Twilight Gargoyles & Clockwork Jesters',
    worldMonsterThemeAr: 'تماثيل الشفق وحراس برج إيفل',
    worldTrapTheme: 'Eiffel Pendulums & Ornate Spikes',
    worldTrapThemeAr: 'بندول الساعات وأشواك القصر الحديدية',
    worldPuzzleTitle: 'Champs-Élysées Bell Resonance',
    worldPuzzleTitleAr: 'لغز رنين أجراس برج إيفل',
    worldVfxLabel: 'Rose Twilight Petals & Lamp Glow',
    worldVfxLabelAr: 'بتلات الشفق الوردي وأضواء الشانزليزيه',
    preferredMonsters: ['arcane_wizard', 'flyer_bat', 'shadow_stalker', 'cannon_turret'],
    preferredHazards: ['pendulum', 'sawblade', 'laser_gate', 'spikes'],
  },
  italy_rome: {
    biomeTheme: 'med_roman',
    signatureShot: 'lobber',
    signatureCharm: 'extra_heart',
    puzzleKind: 'runic_switches',
    worldToolName: 'Centurion Laurel Heart',
    worldToolNameAr: 'إكليل القوة الروماني (+1 قلب)',
    worldMonsterTheme: 'Marble Gladiators & Vine Centurions',
    worldMonsterThemeAr: 'مصارعو الرخام وحراس الحلبة',
    worldTrapTheme: 'Chariot Wheel Saws & Arena Pits',
    worldTrapThemeAr: 'عجلات العربات المسننة وفخاخ الحلبة',
    worldPuzzleTitle: 'Roman Marble Arch Seals',
    worldPuzzleTitleAr: 'لغز أختام الأقواس الرخامية في روما',
    worldVfxLabel: 'Colosseum Sun Rays & Golden Motes',
    worldVfxLabelAr: 'أشعة شمس روما وغبار الحلبة الذهبي',
    preferredMonsters: ['shield_brute', 'patrol_imp', 'arcane_wizard', 'iron_juggernaut'],
    preferredHazards: ['sawblade', 'spikes', 'pendulum', 'flame_jet'],
  },
  uk_london: {
    biomeTheme: 'euro_royal',
    signatureShot: 'chaser',
    signatureCharm: 'twin_shield',
    puzzleKind: 'bell_chime',
    worldToolName: 'Westminster Clockwork Aegis',
    worldToolNameAr: 'درع تروس ساعة بيغ بن',
    worldMonsterTheme: 'Thames Fog Knights & Brass Automatons',
    worldMonsterThemeAr: 'فرسان ضباب لندن والآليين النحاسيين',
    worldTrapTheme: 'Big Ben Pendulums & Tesla Gates',
    worldTrapThemeAr: 'بندول بيغ بن وبوابات تيسلا',
    worldPuzzleTitle: 'Big Ben Midnight Chime Lock',
    worldPuzzleTitleAr: 'لغز دقات ساعة بيغ بن في منتصف الليل',
    worldVfxLabel: 'Thames Fog Rain & Lantern Ripples',
    worldVfxLabelAr: 'أمطار نهر التايمز وضباب لندن',
    preferredMonsters: ['iron_juggernaut', 'shadow_stalker', 'cannon_turret', 'flyer_bat'],
    preferredHazards: ['pendulum', 'laser_gate', 'sawblade', 'spikes'],
  },
  algeria_casbah: {
    biomeTheme: 'maghreb_casbah',
    signatureShot: 'spread',
    signatureCharm: 'vampiric_orb',
    puzzleKind: 'runic_switches',
    worldToolName: 'Casbah Crescent Relic',
    worldToolNameAr: 'تعويذة هلال القصبة المضيء',
    worldMonsterTheme: 'Casbah Corsairs & Bay Falcons',
    worldMonsterThemeAr: 'فرسان القصبة وصقور خليج الجزائر',
    worldTrapTheme: 'Anchor Pendulums & Bay Brazier Jets',
    worldTrapThemeAr: 'مراسي السفن ونوافير النار الساحلية',
    worldPuzzleTitle: 'Casbah White Arch & Star Seal',
    worldPuzzleTitleAr: 'لغز بوابة أقواس القصبة ومقام الشهيد',
    worldVfxLabel: 'Mediterranean Sea Mist & Sunbeams',
    worldVfxLabelAr: 'رذاذ البحر المتوسط وأشعة القصبة البيضاء',
    preferredMonsters: ['shield_brute', 'ember_wyrm', 'arcane_wizard', 'shadow_stalker'],
    preferredHazards: ['pendulum', 'flame_jet', 'spikes', 'sawblade'],
  },
  morocco_marrakech: {
    biomeTheme: 'maghreb_casbah',
    signatureShot: 'chaser',
    signatureCharm: 'smoke_dash',
    puzzleKind: 'lantern_match',
    worldToolName: 'Koutoubia Mirage Veil',
    worldToolNameAr: 'وشاح سراب مراكش المخفي',
    worldMonsterTheme: 'Desert Jinns & Lantern Conjurers',
    worldMonsterThemeAr: 'جنيات الصحراء وسحرة الفوانيس النحاسية',
    worldTrapTheme: 'Copper Brazier Jets & Sand Spikes',
    worldTrapThemeAr: 'مجامر النحاس المشتعلة وأشواك الرمال',
    worldPuzzleTitle: 'Medina Brass Lantern Trio',
    worldPuzzleTitleAr: 'لغز إشعال فوانيس مراكش الثلاثة',
    worldVfxLabel: 'Crimson Sandstorm & Ember Glow',
    worldVfxLabelAr: 'عاصفة رمال مراكش الحمراء والوهج',
    preferredMonsters: ['arcane_wizard', 'ember_wyrm', 'shadow_stalker', 'patrol_imp'],
    preferredHazards: ['flame_jet', 'spikes', 'pendulum', 'sawblade'],
  },
  swiss_alps: {
    biomeTheme: 'nordic_frost',
    signatureShot: 'roundabout',
    signatureCharm: 'turbo_boots',
    puzzleKind: 'bell_chime',
    worldToolName: 'Alpine Glacier Cleats',
    worldToolNameAr: 'أحذية تسلق قمم الألب الجليدية',
    worldMonsterTheme: 'Frost Owls & Alpine Stone Golems',
    worldMonsterThemeAr: 'بوم الصقيع وعمالقة جبال الألب',
    worldTrapTheme: 'Icicle Spikes & Cuckoo Pendulums',
    worldTrapThemeAr: 'أشواك الجليد وبندول ساعة الألب',
    worldPuzzleTitle: 'Glacier Cuckoo Bell Harmony',
    worldPuzzleTitleAr: 'لغز أجراس الوقواق الجليدية',
    worldVfxLabel: 'Alpine Snowflakes & Ice Glint',
    worldVfxLabelAr: 'ثلوج الألب المتساقطة وبريق الجليد',
    preferredMonsters: ['flyer_bat', 'shield_brute', 'arcane_wizard', 'iron_juggernaut'],
    preferredHazards: ['pendulum', 'spikes', 'sawblade', 'laser_gate'],
  },
  japan_tokyo: {
    biomeTheme: 'east_asian',
    signatureShot: 'laser_rail',
    signatureCharm: 'parry_sugar',
    puzzleKind: 'lantern_match',
    worldToolName: 'Sakura Katana Focus',
    worldToolNameAr: 'تركيز الساكورا وسيف الساموراي',
    worldMonsterTheme: 'Tengu Spirits & Samurai Automatons',
    worldMonsterThemeAr: 'أرواح التينغو ومحاربي الساموراي',
    worldTrapTheme: 'Shuriken Wheels & Torii Spirit Beams',
    worldTrapThemeAr: 'عجلات الشوريكن وأشعة بوابة التوري',
    worldPuzzleTitle: 'Mt. Fuji Torii Spirit Shrines',
    worldPuzzleTitleAr: 'لغز إضاءة أضرحة جبل فوجي',
    worldVfxLabel: 'Drifting Sakura & Spirit Wisps',
    worldVfxLabelAr: 'بتلات الساكورا وأطياف المعبد',
    preferredMonsters: ['shadow_stalker', 'ember_wyrm', 'arcane_wizard', 'cannon_turret'],
    preferredHazards: ['sawblade', 'laser_gate', 'pendulum', 'flame_jet'],
  },
  turkey_istanbul: {
    biomeTheme: 'med_roman',
    signatureShot: 'lobber',
    signatureCharm: 'extra_heart',
    puzzleKind: 'lantern_match',
    worldToolName: 'Bosphorus Amber Elixir',
    worldToolNameAr: 'إكسير العنبر من البازار الكبير',
    worldMonsterTheme: 'Bazaar Sentinels & Golden Wasps',
    worldMonsterThemeAr: 'حراس البازار والدبابير الذهبية',
    worldTrapTheme: 'Incense Pendulums & Mosaic Saws',
    worldTrapThemeAr: 'مباخر النحاس المتأرجحة ومناشير القصر',
    worldPuzzleTitle: 'Grand Bazaar Mosaic Lamps',
    worldPuzzleTitleAr: 'لغز مصابيح فسيفساء البازار',
    worldVfxLabel: 'Golden Sunset Shimmer & Lanterns',
    worldVfxLabelAr: 'توهج غروب البوسفور والفوانيس الذهبية',
    preferredMonsters: ['ember_wyrm', 'shield_brute', 'arcane_wizard', 'cannon_turret'],
    preferredHazards: ['pendulum', 'flame_jet', 'sawblade', 'spikes'],
  },
  australia_sydney: {
    biomeTheme: 'tropical_carnival',
    signatureShot: 'roundabout',
    signatureCharm: 'turbo_boots',
    puzzleKind: 'cyber_circuit',
    worldToolName: 'Sydney Harbor Boomerang',
    worldToolNameAr: 'بوميرانغ ميناء سيدني السريع',
    worldMonsterTheme: 'Harbor Reef Sirens & Buccaneer Bots',
    worldMonsterThemeAr: 'كائنات المرجان وقراصنة الميناء',
    worldTrapTheme: 'Anchor Chains & Harbor Steam Jets',
    worldTrapThemeAr: 'سلاسل المراسي ونوافير البخار البحري',
    worldPuzzleTitle: 'Opera Harbor Beacon Relay',
    worldPuzzleTitleAr: 'لغز منارات أوبرا سيدني الثلاث',
    worldVfxLabel: 'Pacific Sea Spray & Mist Rain',
    worldVfxLabelAr: 'رذاذ المحيط الهادئ وأمطار الميناء',
    preferredMonsters: ['flyer_bat', 'cannon_turret', 'shield_brute', 'shadow_stalker'],
    preferredHazards: ['pendulum', 'flame_jet', 'laser_gate', 'spikes'],
  },
  greece_acropolis: {
    biomeTheme: 'med_roman',
    signatureShot: 'peashooter',
    signatureCharm: 'twin_shield',
    puzzleKind: 'runic_switches',
    worldToolName: 'Athena Aegis Crest',
    worldToolNameAr: 'درع أثينا الذهبي فوق الأكروبوليس',
    worldMonsterTheme: 'Bronze Hoplites & Aegean Harpies',
    worldMonsterThemeAr: 'محاربو البرونز وحوريات بحر إيجة',
    worldTrapTheme: 'Parthenon Spears & Sun-Beam Gates',
    worldTrapThemeAr: 'رماح البارثينون وبوابات الشمس',
    worldPuzzleTitle: 'Oracle of Athens Pillar Seal',
    worldPuzzleTitleAr: 'لغز أعمدة معبد أوراكل أثينا',
    worldVfxLabel: 'Aegean Sea Light & Marble Dust',
    worldVfxLabelAr: 'ضياء بحر إيجة وبريق الرخام الأبيض',
    preferredMonsters: ['shield_brute', 'arcane_wizard', 'flyer_bat', 'iron_juggernaut'],
    preferredHazards: ['spikes', 'laser_gate', 'sawblade', 'pendulum'],
  },
  italy_venice: {
    biomeTheme: 'med_roman',
    signatureShot: 'chaser',
    signatureCharm: 'parry_sugar',
    puzzleKind: 'bell_chime',
    worldToolName: 'Venetian Masquerade Mask',
    worldToolNameAr: 'قناع البندقية السحري للصد',
    worldMonsterTheme: 'Masquerade Phantoms & Canal Turrets',
    worldMonsterThemeAr: 'أشباح أقنعة فينيسيا وأبراج القنال',
    worldTrapTheme: 'Gondola Pendulums & Theater Spikes',
    worldTrapThemeAr: 'ثريات المسرح المتأرجحة وأشواك الجسر',
    worldPuzzleTitle: 'Grand Canal Bell Masquerade',
    worldPuzzleTitleAr: 'لغز أجراس مسرح البندقية',
    worldVfxLabel: 'Canal Festival Lanterns & Sparks',
    worldVfxLabelAr: 'فوانيس مهرجان القنال الكبير',
    preferredMonsters: ['shadow_stalker', 'arcane_wizard', 'flyer_bat', 'cannon_turret'],
    preferredHazards: ['pendulum', 'sawblade', 'spikes', 'laser_gate'],
  },
  germany_fortress: {
    biomeTheme: 'euro_royal',
    signatureShot: 'plasma_mortar',
    signatureCharm: 'extra_heart',
    puzzleKind: 'cyber_circuit',
    worldToolName: 'Bavarian Iron Siege Core',
    worldToolNameAr: 'نواة الحصن البافاري المدرعة',
    worldMonsterTheme: 'Steam Panzers & Furnace Knights',
    worldMonsterThemeAr: 'مدرعات البخار وفرسان الأفران الحديدية',
    worldTrapTheme: 'Molten Furnace Jets & Spike Grates',
    worldTrapThemeAr: 'أفران اللهب وأشواك القلعة الحديدية',
    worldPuzzleTitle: 'Black Forest Steam Valve Lock',
    worldPuzzleTitleAr: 'لغز صمامات بخار القلعة الألمانية',
    worldVfxLabel: 'Furnace Embers & Iron Sparks',
    worldVfxLabelAr: 'جمر الأفران وشرارات الحديد المتطايرة',
    preferredMonsters: ['iron_juggernaut', 'shield_brute', 'cannon_turret', 'ember_wyrm'],
    preferredHazards: ['flame_jet', 'sawblade', 'spikes', 'pendulum'],
  },
  korea_seoul: {
    biomeTheme: 'east_asian',
    signatureShot: 'laser_rail',
    signatureCharm: 'smoke_dash',
    puzzleKind: 'cyber_circuit',
    worldToolName: 'Seoul Neon Phase Cloak',
    worldToolNameAr: 'عباءة النيون والاختفاء في سيول',
    worldMonsterTheme: 'Cyber Ronin & Hologram Drones',
    worldMonsterThemeAr: 'السايبر رونين وطائرات الهولوغرام',
    worldTrapTheme: 'Plasma Laser Gates & Cyber Saws',
    worldTrapThemeAr: 'بوابات ليزر البلازما ومناشير النيون',
    worldPuzzleTitle: 'N-Tower Hologram Circuit',
    worldPuzzleTitleAr: 'لغز شبكة هولوغرام برج سيول',
    worldVfxLabel: 'Electric Neon Rain & Cyber Glow',
    worldVfxLabelAr: 'مطر النيون الأزرق وتوهج الليزر',
    preferredMonsters: ['iron_juggernaut', 'shadow_stalker', 'arcane_wizard', 'cannon_turret'],
    preferredHazards: ['laser_gate', 'sawblade', 'flame_jet', 'pendulum'],
  },
  russia_kremlin: {
    biomeTheme: 'nordic_frost',
    signatureShot: 'lobber',
    signatureCharm: 'vampiric_orb',
    puzzleKind: 'bell_chime',
    worldToolName: 'Kremlin Midnight Chalice',
    worldToolNameAr: 'كأس الكرملين الشتوي المجدد',
    worldMonsterTheme: 'Frost Steam Guards & Blizzard Wyrms',
    worldMonsterThemeAr: 'حراس الثلج البخاريين وتنانين الصقيع',
    worldTrapTheme: 'Cathedral Bell Pendulums & Ice Saws',
    worldTrapThemeAr: 'نواقيس موسكو ومناشير الجليد',
    worldPuzzleTitle: 'Red Square Midnight Chimes',
    worldPuzzleTitleAr: 'لغز أجراس الساحة الحمراء في موسكو',
    worldVfxLabel: 'Blizzard Snowfall & Frost Halo',
    worldVfxLabelAr: 'ثلوج موسكو الكثيفة وهالة الصقيع',
    preferredMonsters: ['iron_juggernaut', 'ember_wyrm', 'arcane_wizard', 'shield_brute'],
    preferredHazards: ['pendulum', 'sawblade', 'spikes', 'laser_gate'],
  },
  jordan_petra: {
    biomeTheme: 'desert_pharaoh',
    signatureShot: 'peashooter',
    signatureCharm: 'parry_sugar',
    puzzleKind: 'runic_switches',
    worldToolName: 'Rose Treasury Sun Key',
    worldToolNameAr: 'مفتاح شمس خزنة البتراء الوردية',
    worldMonsterTheme: 'Canyon Sentinels & Stone Sphinxes',
    worldMonsterThemeAr: 'حراس السيق الوردي وأسود الصخر',
    worldTrapTheme: 'Canyon Flame Vents & Pendulum Blades',
    worldTrapThemeAr: 'شعلات السيق وبندول الخزنة الزمنية',
    worldPuzzleTitle: 'Treasury Clockwork Sandstone Seals',
    worldPuzzleTitleAr: 'لغز أختام خزنة البتراء الوردية',
    worldVfxLabel: 'Rose Canyon Sand & Torchlight',
    worldVfxLabelAr: 'رمال البتراء الوردية وضوء المشاعل',
    preferredMonsters: ['arcane_wizard', 'shield_brute', 'shadow_stalker', 'ember_wyrm'],
    preferredHazards: ['pendulum', 'flame_jet', 'spikes', 'laser_gate'],
  },
  brazil_rio: {
    biomeTheme: 'tropical_carnival',
    signatureShot: 'spread',
    signatureCharm: 'turbo_boots',
    puzzleKind: 'lantern_match',
    worldToolName: 'Samba Rocket Boots',
    worldToolNameAr: 'أحذية كرنفال ريو الصاروخية',
    worldMonsterTheme: 'Carnival Jesters & Emerald Wyrms',
    worldMonsterThemeAr: 'مهرجو الكرنفال وتنانين الغابة الخضراء',
    worldTrapTheme: 'Firework Flame Vents & Roulette Saws',
    worldTrapThemeAr: 'نوافير الألعاب النارية ومناشير الروليت',
    worldPuzzleTitle: 'Sugarloaf Samba Stage Spotlights',
    worldPuzzleTitleAr: 'لغز إضاءة كرنفال ريو دي جانيرو',
    worldVfxLabel: 'Carnival Fireworks & Festive Lights',
    worldVfxLabelAr: 'ألعاب نارية وأضواء مهرجان السامبا',
    preferredMonsters: ['shadow_stalker', 'ember_wyrm', 'arcane_wizard', 'shield_brute'],
    preferredHazards: ['flame_jet', 'sawblade', 'pendulum', 'laser_gate'],
  },
  iceland_aurora: {
    biomeTheme: 'nordic_frost',
    signatureShot: 'plasma_mortar',
    signatureCharm: 'twin_shield',
    puzzleKind: 'cyber_circuit',
    worldToolName: 'Aurora Obsidian Barrier',
    worldToolNameAr: 'درع الشفق والبركان الآيسلندي',
    worldMonsterTheme: 'Obsidian Overlords & Magma Wyrms',
    worldMonsterThemeAr: 'عمالقة البازلت وتنانين الحمم القطبية',
    worldTrapTheme: 'Volcanic Geysers & Aurora Laser Gates',
    worldTrapThemeAr: 'ينابيع الحمم وبوابات ليزر الشفق',
    worldPuzzleTitle: 'Obsidian Aurora Crystal Matrix',
    worldPuzzleTitleAr: 'لغز بلورات الشفق البركاني الأخير',
    worldVfxLabel: 'Northern Lights & Volcanic Embers',
    worldVfxLabelAr: 'أضواء الشفق القطبي وجمر البراكين',
    preferredMonsters: ['iron_juggernaut', 'ember_wyrm', 'arcane_wizard', 'shadow_stalker'],
    preferredHazards: ['flame_jet', 'laser_gate', 'sawblade', 'pendulum'],
  },
};

export function getWorldBiomeProfile(landmark?: CupheadWorldLandmark): WorldBiomeProfile {
  return WORLD_BIOME_PROFILES[landmark ?? 'egypt_pyramids'] ?? WORLD_BIOME_PROFILES.egypt_pyramids;
}

interface BossSeed {
  bossId: string;
  bossName: string;
  bossNameAr: string;
  titleCard: string;
  titleCardAr: string;
  stageTitle: string;
  stageTitleAr: string;
  country: string;
  countryAr: string;
  city: string;
  cityAr: string;
  landmark: CupheadWorldLandmark;
  weatherFx: CupheadWeatherFx;
  scenarioSummary: string;
  scenarioSummaryAr: string;
  storySpeaker: string;
  storySpeakerAr: string;
  storyDialogue: string;
  storyDialogueAr: string;
  shape: CupheadBossShape;
  actNumber: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
  hasPlatforms: boolean;
  attacks1: CupheadAttackPattern[];
  attacks2: CupheadAttackPattern[];
  attacks3: CupheadAttackPattern[];
  palette: CupheadPalette;
}

const ACT_META: Record<1 | 2 | 3 | 4 | 5 | 6 | 7 | 8, { en: string; ar: string }> = {
  1: { en: 'Act I · Mediterranean & East', ar: 'الفصل 1 · المتوسط والشرق' },
  2: { en: 'Act II · Old World Wonders', ar: 'الفصل 2 · عجائب العالم' },
  3: { en: 'Act III · Global Capitals', ar: 'الفصل 3 · العواصم الكبرى' },
  4: { en: 'Act IV · Legends & Aurora', ar: 'الفصل 4 · الأساطير والشفق' },
  5: { en: 'Act V · Inkwell Classics', ar: 'الفصل 5 · كلاسيكيات الحبر' },
  6: { en: 'Act VI · Carnival & Sky Isles', ar: 'الفصل 6 · الكرنفال وجزر السماء' },
  7: { en: 'Act VII · Foundry & Phantom Rails', ar: 'الفصل 7 · المصنع وقطار الأشباح' },
  8: { en: 'Act VIII · Grand Casino & Finale', ar: 'الفصل 8 · الكازينو والعرش النهائي' },
};

const FORTY_BOSS_SEEDS: BossSeed[] = [
  {
    bossId: 'b01-laurel-hardy',
    bossName: 'Laurel & Hardy',
    bossNameAr: 'لوريل وهاردي الجيزة',
    titleCard: 'Pyramids of Slapstick!',
    titleCardAr: 'أهرامات الجيزة مع لوريل وهاردي!',
    stageTitle: '01 · Egypt — Giza Pyramids',
    stageTitleAr: '01 · مصر — أهرامات الجيزة',
    country: 'Egypt',
    countryAr: 'مصر',
    city: 'Giza',
    cityAr: 'الجيزة',
    landmark: 'egypt_pyramids',
    weatherFx: 'golden_dust',
    scenarioSummary: 'Cross sun-drenched Nile oasis bridges under the Great Pyramids and Sphinx.',
    scenarioSummaryAr: 'شقّ طريقك عبر واحات النيل تحت ظل أهرامات الجيزة لمواجهة الثنائي الكوميدي لوريل وهاردي.',
    storySpeaker: 'Sphinx Oracle',
    storySpeakerAr: 'حارس أبو الهول',
    storyDialogue: 'Under the Great Pyramids, Laurel & Hardy stole the Pharaoh’s Soul Scroll wearing golden bowler crowns!',
    storyDialogueAr: 'تحت أهرامات الجيزة، سرق لوريل وهاردي لفافة الفرعون بقبعاتهما الملكية الذهبية!',
    shape: 'laurel_hardy',
    actNumber: 1,
    hasPlatforms: false,
    attacks1: ['sky_rain', 'aimed_orb'],
    attacks2: ['sky_rain', 'laser_sweep'],
    attacks3: ['sky_rain', 'laser_sweep', 'summon_minion'],
    palette: {
      skyTop: '#7C2D12',
      skyBottom: '#FBBF24',
      hillColor: '#B45309',
      floorTop: '#D97706',
      floorBottom: '#78350F',
      bossPrimary: '#292524',
      bossSecondary: '#D97706',
      bossAccent: '#FEF08A',
      inkColor: '#14110F',
    },
  },
  {
    bossId: 'b02-chaplin',
    bossName: 'Charlie Chaplin',
    bossNameAr: 'تشارلي تشابلن سور الصين',
    titleCard: 'Great Wall Silent Show!',
    titleCardAr: 'عرض تشارلي تشابلن على سور الصين!',
    stageTitle: '02 · China — Great Wall & Lanterns',
    stageTitleAr: '02 · الصين — سور الصين العظيم',
    country: 'China',
    countryAr: 'الصين',
    city: 'Beijing',
    cityAr: 'بكين',
    landmark: 'china_great_wall',
    weatherFx: 'lanterns',
    scenarioSummary: 'Sprint along emerald mountain watchtowers glowing with crimson festival lanterns.',
    scenarioSummaryAr: 'انطلق فوق أبراج سور الصين العظيم المضاءة بالفوانيس الحمراء لمواجهة تشارلي تشابلن.',
    storySpeaker: 'Jade Pagoda Master',
    storySpeakerAr: 'حكيم معبد اليشم',
    storyDialogue: 'Crimson lanterns glow above the Great Wall while Charlie Chaplin twirls a dragon-tipped bamboo cane!',
    storyDialogueAr: 'تتوهج الفوانيس الصينية بينما يتجول تشارلي تشابلن بعصاه الملكية وبدلته المطرزة بالتنين الأحمر!',
    shape: 'charlie_chaplin',
    actNumber: 1,
    hasPlatforms: false,
    attacks1: ['dash_charge', 'aimed_orb'],
    attacks2: ['dash_charge', 'ground_wave'],
    attacks3: ['dash_charge', 'sky_rain', 'ground_wave'],
    palette: {
      skyTop: '#132A2E',
      skyBottom: '#B91C1C',
      hillColor: '#1E4D40',
      floorTop: '#78716C',
      floorBottom: '#44403C',
      bossPrimary: '#1C1917',
      bossSecondary: '#DC2626',
      bossAccent: '#FDE047',
      inkColor: '#101012',
    },
  },
  {
    bossId: 'b03-capone',
    bossName: 'Al Capone',
    bossNameAr: 'آل كابوني مانهاتن',
    titleCard: 'Manhattan Syndicate!',
    titleCardAr: 'مواجهة آل كابوني في نيويورك!',
    stageTitle: '03 · USA — New York Skyline',
    stageTitleAr: '03 · أمريكا — أضواء نيويورك والحرية',
    country: 'USA',
    countryAr: 'الولايات المتحدة',
    city: 'New York',
    cityAr: 'نيويورك',
    landmark: 'usa_manhattan',
    weatherFx: 'golden_dust',
    scenarioSummary: 'Leap between 1930s Manhattan steel piers beneath the Statue of Liberty torchlight.',
    scenarioSummaryAr: 'اقفز بين أرصفة مانهاتن الفولاذية تحت شعلة تمثال الحرية لمواجهة زعيم المافيا آل كابوني.',
    storySpeaker: 'Harbor Announcer',
    storySpeakerAr: 'مذيع ميناء نيويورك',
    storyDialogue: 'Searchlights slice the Hudson mist! Al Capone rules the Liberty pier in a pinstripe suit and Liberty crown.',
    storyDialogueAr: 'كشافات نيويورك تضيء السماء! آل كابوني يسيطر على رصيف مانهاتن بقبعته الفيدورا وسيجاره المشتعل!',
    shape: 'al_capone',
    actNumber: 1,
    hasPlatforms: true,
    attacks1: ['spread_fan', 'ground_wave'],
    attacks2: ['boomerang', 'dash_charge'],
    attacks3: ['spread_fan', 'ground_wave', 'summon_minion'],
    palette: {
      skyTop: '#0F172A',
      skyBottom: '#D97706',
      hillColor: '#1E293B',
      floorTop: '#475569',
      floorBottom: '#1E293B',
      bossPrimary: '#334155',
      bossSecondary: '#DC2626',
      bossAccent: '#FDE047',
      inkColor: '#0E1014',
    },
  },
  {
    bossId: 'b04-jerry',
    bossName: 'Jerry Mouse',
    bossNameAr: 'جيري الباريسي (توم وجيري)',
    titleCard: 'Cheese Over Paris!',
    titleCardAr: 'مطاردة جيري فوق برج إيفل!',
    stageTitle: '04 · France — Paris Eiffel Tower',
    stageTitleAr: '04 · فرنسا — باريس وبرج إيفل',
    country: 'France',
    countryAr: 'فرنسا',
    city: 'Paris',
    cityAr: 'باريس',
    landmark: 'france_paris',
    weatherFx: 'sakura',
    scenarioSummary: 'Dash across Montmartre rooftops overlooking the glowing lattice of the Eiffel Tower.',
    scenarioSummaryAr: 'تسابق فوق أسطح باريس المضاءة لمواجهة الفأر الذكي جيري بقبعته الفرنسية البيريه.',
    storySpeaker: 'Montmartre Painter',
    storySpeakerAr: 'رسام مونمارتر الباريسي',
    storyDialogue: 'Wearing a tilted red beret, mischievous Jerry guards a golden wedge of Parisian cheese beneath the Eiffel Tower!',
    storyDialogueAr: 'يرتدي جيري قبعة البيريه الباريسية ووشاح فرنسا وهو يحرس قطعة الجبن الذهبية قرب برج إيفل!',
    shape: 'jerry_mouse',
    actNumber: 1,
    hasPlatforms: true,
    attacks1: ['aimed_orb', 'summon_minion'],
    attacks2: ['spread_fan', 'laser_sweep'],
    attacks3: ['spread_fan', 'sky_rain', 'boomerang'],
    palette: {
      skyTop: '#2E1065',
      skyBottom: '#EC4899',
      hillColor: '#4C1D95',
      floorTop: '#64748B',
      floorBottom: '#334155',
      bossPrimary: '#B45309',
      bossSecondary: '#FDE68A',
      bossAccent: '#FACC15',
      inkColor: '#151218',
    },
  },
  {
    bossId: 'b05-bugs',
    bossName: 'Bugs Bunny',
    bossNameAr: 'باغز باني الكولوسيوم',
    titleCard: 'Colosseum Carrot Show!',
    titleCardAr: 'ملحمة باغز باني في الكولوسيوم!',
    stageTitle: '05 · Italy — Rome Colosseum',
    stageTitleAr: '05 · إيطاليا — روما والكولوسيوم',
    country: 'Italy',
    countryAr: 'إيطاليا',
    city: 'Rome',
    cityAr: 'روما',
    landmark: 'italy_rome',
    weatherFx: 'golden_dust',
    scenarioSummary: 'Battle through ancient marble arches and cypresses inside the Roman Colosseum.',
    scenarioSummaryAr: 'قاتل في قلب حلبة الكولوسيوم الرومانية ضد باغز باني بإكليل الغار الذهبي والعباءة الحمراء.',
    storySpeaker: 'Centurion Herald',
    storySpeakerAr: 'حارس الكولوسيوم',
    storyDialogue: 'Crowned with Roman laurel and a crimson cape, Bugs Bunny laughs wildly inside the Colosseum: "What’s up, doc?"',
    storyDialogueAr: 'يعتلي باغز باني مدرجات الكولوسيوم بإكليل الغار الروماني وجزرته العملاقة ضاحكاً بمكر!',
    shape: 'bugs_bunny',
    actNumber: 1,
    hasPlatforms: true,
    attacks1: ['boomerang', 'summon_minion'],
    attacks2: ['spread_fan', 'sky_rain'],
    attacks3: ['ground_wave', 'boomerang', 'spread_fan'],
    palette: {
      skyTop: '#7C2D12',
      skyBottom: '#F59E0B',
      hillColor: '#9A3412',
      floorTop: '#D6D3D1',
      floorBottom: '#78716C',
      bossPrimary: '#94A3B8',
      bossSecondary: '#F8FAFC',
      bossAccent: '#F97316',
      inkColor: '#1C1510',
    },
  },
  {
    bossId: 'b06-popeye',
    bossName: 'Popeye the Sailor',
    bossNameAr: 'بوباي البحّار في لندن',
    titleCard: 'Thames Spinach Brawl!',
    titleCardAr: 'نزال بوباي البحّار فوق جسر لندن!',
    stageTitle: '06 · UK — London Big Ben & Thames',
    stageTitleAr: '06 · بريطانيا — لندن وساعة بيغ بن',
    country: 'United Kingdom',
    countryAr: 'بريطانيا',
    city: 'London',
    cityAr: 'لندن',
    landmark: 'uk_london',
    weatherFx: 'rain_mist',
    scenarioSummary: 'Brave swirling Thames river mist beneath Big Ben, Tower Bridge, and the London Eye.',
    scenarioSummaryAr: 'تحدَّ ضباب نهر التايمز لمواجهة أسطورة الثلاثينيات بوباي البحّار بقبعته وغليونه وعلبة السبانخ.',
    storySpeaker: 'Thames Constable',
    storySpeakerAr: 'شرطي جسر لندن',
    storyDialogue: 'Big Ben rings through the fog as 1930s legend Popeye flexes anchor-tattooed arms on Tower Bridge!',
    storyDialogueAr: 'تقرع ساعة بيغ بن وسط الضباب بينما يستعرض بوباي عضلاته وغليونه فوق جسر لندن!',
    shape: 'popeye_sailor',
    actNumber: 2,
    hasPlatforms: true,
    attacks1: ['summon_minion', 'aimed_orb'],
    attacks2: ['boomerang', 'spread_fan'],
    attacks3: ['sky_rain', 'dash_charge', 'summon_minion'],
    palette: {
      skyTop: '#1E293B',
      skyBottom: '#64748B',
      hillColor: '#334155',
      floorTop: '#475569',
      floorBottom: '#1E293B',
      bossPrimary: '#1E3A8A',
      bossSecondary: '#DC2626',
      bossAccent: '#FDE047',
      inkColor: '#101216',
    },
  },
  {
    bossId: 'b07-tom-cat',
    bossName: 'Tom Cat',
    bossNameAr: 'توم القط (توم وجيري) في الجزائر',
    titleCard: 'Casbah Cat Chase!',
    titleCardAr: 'مطاردة توم في قصبة الجزائر!',
    stageTitle: '07 · Algeria — Algiers Casbah Bay',
    stageTitleAr: '07 · الجزائر — القصبة ومقام الشهيد',
    country: 'Algeria',
    countryAr: 'الجزائر',
    city: 'Algiers',
    cityAr: 'الجزائر العاصمة',
    landmark: 'algeria_casbah',
    weatherFx: 'golden_dust',
    scenarioSummary: 'Race past gleaming white Casbah arches, palm promenades, and Maqam Echahid over Algiers bay.',
    scenarioSummaryAr: 'انطلق عبر أقواس القصبة البيضاء ومقام الشهيد لمواجهة توم القط بقبعة الشاشية الجزائرية.',
    storySpeaker: 'Captain of the Casbah',
    storySpeakerAr: 'حامي خليج الجزائر',
    storyDialogue: 'Golden sun bathes Algiers the White! Classic 1940s Tom Cat prowls the Casbah wearing a red Chechia cap!',
    storyDialogueAr: 'تشرق الشمس فوق البهجة البيضاء بينما يحرس توم القط أقواس القصبة بقبعته الحمراء وضحكته الشريرة!',
    shape: 'tom_cat',
    actNumber: 2,
    hasPlatforms: true,
    attacks1: ['dash_charge', 'aimed_orb'],
    attacks2: ['sky_rain', 'summon_minion'],
    attacks3: ['ground_wave', 'spread_fan', 'sky_rain'],
    palette: {
      skyTop: '#0C4A6E',
      skyBottom: '#38BDF8',
      hillColor: '#0284C7',
      floorTop: '#E2E8F0',
      floorBottom: '#94A3B8',
      bossPrimary: '#475569',
      bossSecondary: '#F8FAFC',
      bossAccent: '#DC2626',
      inkColor: '#13161B',
    },
  },
  {
    bossId: 'b08-groucho-marx',
    bossName: 'Groucho Marx',
    bossNameAr: 'غراوتشو ماركس في مراكش',
    titleCard: 'Marrakech Cigar Comedy!',
    titleCardAr: 'كوميديا غراوتشو ماركس في مراكش!',
    stageTitle: '08 · Morocco — Marrakech Medina',
    stageTitleAr: '08 · المغرب — أسوار مراكش والكتبية',
    country: 'Morocco',
    countryAr: 'المغرب',
    city: 'Marrakech',
    cityAr: 'مراكش',
    landmark: 'morocco_marrakech',
    weatherFx: 'sandstorm',
    scenarioSummary: 'Dash across red terracotta rooftops and swaying desert palms under Koutoubia twilight.',
    scenarioSummaryAr: 'تسلّق أسوار مراكش الحمراء لمواجهة أسطورة الثلاثينيات غراوتشو ماركس بنظاراته وسيجاره.',
    storySpeaker: 'Medina Storyteller',
    storySpeakerAr: 'حكواتي ساحة الفنا',
    storyDialogue: 'Crimson sands swirl past Koutoubia while 1930s star Groucho Marx flashes bushy eyebrows and a glowing cigar!',
    storyDialogueAr: 'تهب رمال مراكش الحمراء بينما يسخر غراوتشو ماركس بطربوشه المغربي وسيجاره المشتعل!',
    shape: 'groucho_marx',
    actNumber: 2,
    hasPlatforms: true,
    attacks1: ['spread_fan', 'summon_minion'],
    attacks2: ['laser_sweep', 'boomerang'],
    attacks3: ['aimed_orb', 'laser_sweep', 'sky_rain'],
    palette: {
      skyTop: '#451A03',
      skyBottom: '#EA580C',
      hillColor: '#9A3412',
      floorTop: '#C28E4C',
      floorBottom: '#78350F',
      bossPrimary: '#1C1917',
      bossSecondary: '#FDE6D2',
      bossAccent: '#FACC15',
      inkColor: '#1B140E',
    },
  },
  {
    bossId: 'b09-betty-boop',
    bossName: 'Betty Boop',
    bossNameAr: 'بيتي بوب في جبال الألب',
    titleCard: 'Alpine Boop-Oop-a-Doop!',
    titleCardAr: 'عرض بيتي بوب فوق ثلوج الألب!',
    stageTitle: '09 · Switzerland — Snowy Alps',
    stageTitleAr: '09 · سويسرا — قمم جبال الألب الثلجية',
    country: 'Switzerland',
    countryAr: 'سويسرا',
    city: 'Lucerne',
    cityAr: 'لوسيرن',
    landmark: 'swiss_alps',
    weatherFx: 'snow',
    scenarioSummary: 'Soar between crisp snow-capped Alpine ridges, wooden chalets, and glistening frost spires.',
    scenarioSummaryAr: 'تنقّل بين القمم الثلجية السويسرية لمواجهة أيقونة الثلاثينيات بيتي بوب بتاج الصقيع المتلألئ.',
    storySpeaker: 'Alpine Mountaineer',
    storySpeakerAr: 'متسلق جبال الألب',
    storyDialogue: 'Snowflakes dance across Lucerne as 1930s Fleischer queen Betty Boop laughs from a frosted crystal stage!',
    storyDialogueAr: 'تتساقط الثلوج فوق لوسيرن بينما تقود بيتي بوب العرض السويسري بفستانها الأحمر وتاج الجليد!',
    shape: 'betty_boop',
    actNumber: 2,
    hasPlatforms: true,
    attacks1: ['spread_fan', 'aimed_orb'],
    attacks2: ['sky_rain', 'boomerang'],
    attacks3: ['sky_rain', 'spread_fan', 'summon_minion'],
    palette: {
      skyTop: '#0F172A',
      skyBottom: '#7DD3FC',
      hillColor: '#334155',
      floorTop: '#E2E8F0',
      floorBottom: '#94A3B8',
      bossPrimary: '#DC2626',
      bossSecondary: '#14110F',
      bossAccent: '#FDE047',
      inkColor: '#161412',
    },
  },
  {
    bossId: 'b10-mighty-mouse',
    bossName: 'Mighty Mouse',
    bossNameAr: 'مايتي ماوس فوق جبل فوجي',
    titleCard: 'Sakura Cape Showdown!',
    titleCardAr: 'مايتي ماوس الخارق في طوكيو!',
    stageTitle: '10 · Japan — Tokyo & Mt. Fuji',
    stageTitleAr: '10 · اليابان — طوكيو وجبل فوجي',
    country: 'Japan',
    countryAr: 'اليابان',
    city: 'Tokyo',
    cityAr: 'طوكيو',
    landmark: 'japan_tokyo',
    weatherFx: 'sakura',
    scenarioSummary: 'Leap through drifting cherry blossoms past red Torii gates with snow-crowned Mt. Fuji rising behind.',
    scenarioSummaryAr: 'اقفز وسط أزهار الساكورا وبوابات التوري لمواجهة البطل مايتي ماوس بخوذة الساموراي الذهبية.',
    storySpeaker: 'Torii Shrine Keeper',
    storySpeakerAr: 'حارس بوابة الساكورا',
    storyDialogue: 'Here he comes to steal the show! 1940s Mighty Mouse soars past Mt. Fuji wearing golden kabuto horns!',
    storyDialogueAr: 'تتطاير أزهار الساكورا أمام جبل فوجي بينما يحلق مايتي ماوس بعباءته الحمراء وقرون الساموراي!',
    shape: 'mighty_mouse',
    actNumber: 2,
    hasPlatforms: true,
    attacks1: ['aimed_orb', 'spread_fan'],
    attacks2: ['ground_wave', 'summon_minion'],
    attacks3: ['laser_sweep', 'spread_fan', 'sky_rain'],
    palette: {
      skyTop: '#1E1B4B',
      skyBottom: '#F472B6',
      hillColor: '#312E81',
      floorTop: '#475569',
      floorBottom: '#1E293B',
      bossPrimary: '#FACC15',
      bossSecondary: '#DC2626',
      bossAccent: '#FDE047',
      inkColor: '#141315',
    },
  },
  {
    bossId: 'b11-wc-fields',
    bossName: 'W.C. Fields',
    bossNameAr: 'دبليو سي فيلدز في إسطنبول',
    titleCard: 'Bosphorus Top-Hat Show!',
    titleCardAr: 'عرض دبليو سي فيلدز بالبوسفور!',
    stageTitle: '11 · Turkey — Istanbul Bosphorus',
    stageTitleAr: '11 · تركيا — مضيق البوسفور وإسطنبول',
    country: 'Turkey',
    countryAr: 'تركيا',
    city: 'Istanbul',
    cityAr: 'إسطنبول',
    landmark: 'turkey_istanbul',
    weatherFx: 'golden_dust',
    scenarioSummary: 'Ascend amber-lit domes, minarets, and Bosphorus bridges at golden sunset.',
    scenarioSummaryAr: 'تسلّق قناطر البازار الذهبي وقباب إسطنبول لمواجهة النجم الكوميدي دبليو سي فيلدز.',
    storySpeaker: 'Grand Bazaar Merchant',
    storySpeakerAr: 'تاجر البازار الكبير',
    storyDialogue: 'Golden domes shimmer across the Bosphorus while 1930s showman W.C. Fields laughs behind a gilded fez!',
    storyDialogueAr: 'تتلألأ قباب إسطنبول وقت الغروب بينما يضحك دبليو سي فيلدز بقبعته الطويلة وشاربه العثماني!',
    shape: 'w_c_fields',
    actNumber: 3,
    hasPlatforms: true,
    attacks1: ['summon_minion', 'aimed_orb'],
    attacks2: ['boomerang', 'sky_rain'],
    attacks3: ['laser_sweep', 'spread_fan', 'ground_wave'],
    palette: {
      skyTop: '#451A03',
      skyBottom: '#F59E0B',
      hillColor: '#B45309',
      floorTop: '#D97706',
      floorBottom: '#78350F',
      bossPrimary: '#334155',
      bossSecondary: '#DC2626',
      bossAccent: '#FACC15',
      inkColor: '#1B140C',
    },
  },
  {
    bossId: 'b12-woody-woodpecker',
    bossName: 'Woody Woodpecker',
    bossNameAr: 'وودي نقّار الخشب في سيدني',
    titleCard: 'Harbor Cackle Chaos!',
    titleCardAr: 'ضحكة وودي نقّار الخشب في سيدني!',
    stageTitle: '12 · Australia — Sydney Opera Harbor',
    stageTitleAr: '12 · أستراليا — ميناء أوبرا سيدني',
    country: 'Australia',
    countryAr: 'أستراليا',
    city: 'Sydney',
    cityAr: 'سيدني',
    landmark: 'australia_sydney',
    weatherFx: 'rain_mist',
    scenarioSummary: 'Board rolling harbor docks beneath the white sail shells of the Sydney Opera House.',
    scenarioSummaryAr: 'اقتحم أرصفة ميناء سيدني لمواجهة وودي نقّار الخشب بعُرفه الأحمر وضحكته الشهيرة.',
    storySpeaker: 'Harbor Pilot',
    storySpeakerAr: 'مرشد ميناء سيدني',
    storyDialogue: 'Heh-heh-heh-heh-heh! 1940s Woody Woodpecker swoops across the Sydney Opera House sails laughing wildly!',
    storyDialogueAr: 'تردد صدى ضحكة وودي نقّار الخشب الشهيرة فوق أشرعة أوبرا سيدني وأمواج الميناء!',
    shape: 'woody_woodpecker',
    actNumber: 3,
    hasPlatforms: true,
    attacks1: ['aimed_orb', 'ground_wave'],
    attacks2: ['spread_fan', 'summon_minion'],
    attacks3: ['laser_sweep', 'ground_wave', 'sky_rain'],
    palette: {
      skyTop: '#0F172A',
      skyBottom: '#0284C7',
      hillColor: '#0369A1',
      floorTop: '#854D0E',
      floorBottom: '#422006',
      bossPrimary: '#2563EB',
      bossSecondary: '#DC2626',
      bossAccent: '#FACC15',
      inkColor: '#111315',
    },
  },
  {
    bossId: 'b13-marilyn-monroe',
    bossName: 'Marilyn Monroe',
    bossNameAr: 'مارلين مونرو في الأكروبوليس',
    titleCard: 'Parthenon Starlight!',
    titleCardAr: 'بريق مارلين مونرو فوق أثينا!',
    stageTitle: '13 · Greece — Athens Acropolis',
    stageTitleAr: '13 · اليونان — أثينا ومعبد الأكروبوليس',
    country: 'Greece',
    countryAr: 'اليونان',
    city: 'Athens',
    cityAr: 'أثينا',
    landmark: 'greece_acropolis',
    weatherFx: 'golden_dust',
    scenarioSummary: 'Jump across turquoise Aegean reefs below marble Parthenon columns atop the Acropolis.',
    scenarioSummaryAr: 'تخطَّ أمواج بحر إيجة تحت أعمدة البارثينون لمواجهة نجمة الخمسينيات مارلين مونرو.',
    storySpeaker: 'Athenian Sage',
    storySpeakerAr: 'حكيم أثينا',
    storyDialogue: 'Golden light crowns the marble Parthenon as 1950s icon Marilyn Monroe commands the stage in flowing white!',
    storyDialogueAr: 'يضيء رخام الأكروبوليس خلف نجمة الخمسينيات مارلين مونرو بفستانها الأبيض وهالتها الذهبية!',
    shape: 'marilyn_monroe',
    actNumber: 3,
    hasPlatforms: true,
    attacks1: ['spread_fan', 'summon_minion'],
    attacks2: ['laser_sweep', 'aimed_orb'],
    attacks3: ['laser_sweep', 'boomerang', 'sky_rain'],
    palette: {
      skyTop: '#134E4A',
      skyBottom: '#2DD4BF',
      hillColor: '#0F766E',
      floorTop: '#E7E5E4',
      floorBottom: '#A8A29E',
      bossPrimary: '#FFFDF7',
      bossSecondary: '#FDE047',
      bossAccent: '#E11D48',
      inkColor: '#131618',
    },
  },
  {
    bossId: 'b14-daffy-duck',
    bossName: 'Daffy Duck',
    bossNameAr: 'دافي داك في قنوات فينيسيا',
    titleCard: 'Venice Duck Masquerade!',
    titleCardAr: 'مهرجان دافي داك في البندقية!',
    stageTitle: '14 · Italy — Venice Grand Canal',
    stageTitleAr: '14 · إيطاليا — قنوات البندقية والمسرح',
    country: 'Italy (Venice)',
    countryAr: 'إيطاليا (البندقية)',
    city: 'Venice',
    cityAr: 'فينيسيا',
    landmark: 'italy_venice',
    weatherFx: 'lanterns',
    scenarioSummary: 'Cross Venetian Rialto stone bridges and glowing gondolas beneath crimson opera curtains.',
    scenarioSummaryAr: 'اعبر جسور البندقية المضاءة لمواجهة دافي داك بمنقاره البرتقالي وضحكته الماكرة.',
    storySpeaker: 'Gondola Maestro',
    storySpeakerAr: 'قائد الجندول الفينيسي',
    storyDialogue: 'You’re despicable! Classic 1930s-40s Daffy Duck takes over the Venice Grand Canal masquerade!',
    storyDialogueAr: 'تتلألأ فوانيس البندقية بينما يستعرض دافي داك ضحكته الشهيرة فوق القنال الكبير!',
    shape: 'daffy_duck',
    actNumber: 3,
    hasPlatforms: true,
    attacks1: ['dash_charge', 'boomerang'],
    attacks2: ['sky_rain', 'spread_fan'],
    attacks3: ['laser_sweep', 'sky_rain', 'ground_wave'],
    palette: {
      skyTop: '#3F0D12',
      skyBottom: '#881337',
      hillColor: '#4C0519',
      floorTop: '#92400E',
      floorBottom: '#451A03',
      bossPrimary: '#14110F',
      bossSecondary: '#F97316',
      bossAccent: '#FDE047',
      inkColor: '#171113',
    },
  },
  {
    bossId: 'b15-frankenstein',
    bossName: "Frankenstein's Monster",
    bossNameAr: 'وحش فرانكشتاين في بافاريا',
    titleCard: 'Bavarian Lightning Lab!',
    titleCardAr: 'برق قلعة بافاريا وفرانكشتاين!',
    stageTitle: '15 · Germany — Bavarian Castle',
    stageTitleAr: '15 · ألمانيا — قلعة بافاريا الحديدية',
    country: 'Germany',
    countryAr: 'ألمانيا',
    city: 'Bavaria',
    cityAr: 'بافاريا',
    landmark: 'germany_fortress',
    weatherFx: 'embers',
    scenarioSummary: 'Storm heavy drawbridges of a gothic Alpine fortress crackling with furnace embers.',
    scenarioSummaryAr: 'اقتحم القلعة البافارية لمواجهة أسطورة 1931 وحش فرانكشتاين ومساميره الحديدية.',
    storySpeaker: 'Black Forest Blacksmith',
    storySpeakerAr: 'حداد القلعة البافارية',
    storyDialogue: 'It’s alive! Boris Karloff’s iconic 1931 Monster guards the Bavarian iron keep with roaring thunder!',
    storyDialogueAr: 'تبرق السماء فوق قلعة بافاريا بينما يستيقظ وحش فرانكشتاين الكلاسيكي بضحكة مرعبة!',
    shape: 'frankenstein_monster',
    actNumber: 3,
    hasPlatforms: true,
    attacks1: ['aimed_orb', 'dash_charge'],
    attacks2: ['spread_fan', 'boomerang'],
    attacks3: ['ground_wave', 'summon_minion', 'spread_fan'],
    palette: {
      skyTop: '#292524',
      skyBottom: '#78716C',
      hillColor: '#57534E',
      floorTop: '#44403C',
      floorBottom: '#1C1917',
      bossPrimary: '#4D7C0F',
      bossSecondary: '#1E293B',
      bossAccent: '#FACC15',
      inkColor: '#141312',
    },
  },
  {
    bossId: 'b16-james-dean',
    bossName: 'James Dean',
    bossNameAr: 'جيمس دين في نيون سيول',
    titleCard: 'Seoul Rebel Overload!',
    titleCardAr: 'تمرد جيمس دين في نيون سيول!',
    stageTitle: '16 · South Korea — Seoul Cyber Core',
    stageTitleAr: '16 · كوريا — أبراج النيون في سيول',
    country: 'South Korea',
    countryAr: 'كوريا الجنوبية',
    city: 'Seoul',
    cityAr: 'سيول',
    landmark: 'korea_seoul',
    weatherFx: 'neon_rain',
    scenarioSummary: 'Dash through electric neon rain under futuristic Seoul spires and N-Tower lasers.',
    scenarioSummaryAr: 'تجاوز الأمطار المضيئة في سيول لمواجهة أيقونة الخمسينيات جيمس دين بسترته الحمراء ونظارته السيبرانية.',
    storySpeaker: 'Cyber Grid Engineer',
    storySpeakerAr: 'مهندس شبكة سيول',
    storyDialogue: 'Neon rain slashes N-Tower while 1950s rebel James Dean rocks a crimson jacket and glowing cyber visor!',
    storyDialogueAr: 'يبرق النيون في سيول بينما يتصدر جيمس دين المشهد بسترته الحمراء القتالية ونظارة المستقبل!',
    shape: 'james_dean',
    actNumber: 4,
    hasPlatforms: true,
    attacks1: ['laser_sweep', 'summon_minion'],
    attacks2: ['spread_fan', 'aimed_orb'],
    attacks3: ['laser_sweep', 'spread_fan', 'sky_rain'],
    palette: {
      skyTop: '#050816',
      skyBottom: '#1E1B4B',
      hillColor: '#1E293B',
      floorTop: '#334155',
      floorBottom: '#0F172A',
      bossPrimary: '#DC2626',
      bossSecondary: '#F8FAFC',
      bossAccent: '#22D3EE',
      inkColor: '#0A0D14',
    },
  },
  {
    bossId: 'b17-bela-dracula',
    bossName: 'Count Dracula',
    bossNameAr: 'الكونت دراكولا في الكرملين',
    titleCard: 'Red Square Midnight Fang!',
    titleCardAr: 'دراكولا منتصف الليل في موسكو!',
    stageTitle: '17 · Russia — Moscow Kremlin',
    stageTitleAr: '17 · روسيا — قباب الكرملين وموسكو',
    country: 'Russia',
    countryAr: 'روسيا',
    city: 'Moscow',
    cityAr: 'موسكو',
    landmark: 'russia_kremlin',
    weatherFx: 'snow',
    scenarioSummary: 'Ride frozen iron trestles past colorful onion-dome cathedrals beneath falling snow.',
    scenarioSummaryAr: 'تشبّث بمسار الجليد أمام قباب موسكو لمواجهة الكونت دراكولا بعباءته الحمراء وتاج الصقيع.',
    storySpeaker: 'Trans-Siberian Conductor',
    storySpeakerAr: 'مراقب قطار موسكو',
    storyDialogue: 'Snow blankets the Kremlin domes as 1931 legend Count Dracula opens his crimson-lined opera cape!',
    storyDialogueAr: 'تتساقط الثلوج فوق قباب موسكو بينما يفتح الكونت دراكولا عباءته القرمزية ضاحكاً بأنيابه!',
    shape: 'bela_dracula',
    actNumber: 4,
    hasPlatforms: true,
    attacks1: ['sky_rain', 'aimed_orb'],
    attacks2: ['ground_wave', 'summon_minion'],
    attacks3: ['laser_sweep', 'sky_rain', 'spread_fan'],
    palette: {
      skyTop: '#0F172A',
      skyBottom: '#4C1D95',
      hillColor: '#312E81',
      floorTop: '#CBD5E1',
      floorBottom: '#475569',
      bossPrimary: '#1E1B4B',
      bossSecondary: '#DC2626',
      bossAccent: '#FDE047',
      inkColor: '#12101A',
    },
  },
  {
    bossId: 'b18-humphrey-bogart',
    bossName: 'Humphrey Bogart',
    bossNameAr: 'همفري بوغارت في البتراء',
    titleCard: 'Petra Noir Showdown!',
    titleCardAr: 'لغز همفري بوغارت في البتراء!',
    stageTitle: '18 · Jordan — Petra Rose Canyon',
    stageTitleAr: '18 · الأردن — مدينة البتراء الوردية',
    country: 'Jordan',
    countryAr: 'الأردن',
    city: 'Petra',
    cityAr: 'البتراء',
    landmark: 'jordan_petra',
    weatherFx: 'sandstorm',
    scenarioSummary: 'Traverse narrow sandstone canyons and torchlit facades carved into the rose cliffs of Petra.',
    scenarioSummaryAr: 'اعبر السيق الصخري المضاء بالمشاعل لمواجهة أسطورة الأربعينيات همفري بوغارت بمعطفه وقبعته الفيدورا.',
    storySpeaker: 'Caravan Warden',
    storySpeakerAr: 'حارس السيق الأردني',
    storyDialogue: 'Carved deep in Petra’s rose cliffs, 1940s noir legend Humphrey Bogart tips his fedora in the torchlight!',
    storyDialogueAr: 'في قلب صخور البتراء الوردية يقف همفري بوغارت بمعطف التحريات الكلاسيكي وقبعته المائلة!',
    shape: 'humphrey_bogart',
    actNumber: 4,
    hasPlatforms: true,
    attacks1: ['boomerang', 'spread_fan'],
    attacks2: ['laser_sweep', 'sky_rain'],
    attacks3: ['boomerang', 'laser_sweep', 'ground_wave'],
    palette: {
      skyTop: '#4C0519',
      skyBottom: '#E11D48',
      hillColor: '#881337',
      floorTop: '#F43F5E',
      floorBottom: '#881337',
      bossPrimary: '#D6D3D1',
      bossSecondary: '#44403C',
      bossAccent: '#FEF08A',
      inkColor: '#1C0D12',
    },
  },
  {
    bossId: 'b19-elvis-presley',
    bossName: 'Elvis Presley',
    bossNameAr: 'إلفيس بريسلي في كرنفال ريو',
    titleCard: 'Rio Rock & Roll King!',
    titleCardAr: 'ملك الروك إلفيس في كرنفال ريو!',
    stageTitle: '19 · Brazil — Rio Carnival Peak',
    stageTitleAr: '19 · البرازيل — ريو دي جانيرو والكرنفال',
    country: 'Brazil',
    countryAr: 'البرازيل',
    city: 'Rio de Janeiro',
    cityAr: 'ريو دي جانيرو',
    landmark: 'brazil_rio',
    weatherFx: 'lanterns',
    scenarioSummary: 'Dance through festive neon spotlights and samba decks beneath towering emerald mountains.',
    scenarioSummaryAr: 'شقّ طريقك بين أضواء كرنفال ريو لمواجهة ملك الروك في الخمسينيات إلفيس بريسلي وريش السامبا.',
    storySpeaker: 'Carnival MC',
    storySpeakerAr: 'مقدم كرنفال ريو',
    storyDialogue: 'Fireworks explode above Sugarloaf as 1950s King Elvis Presley shreds his guitar beneath carnival feathers!',
    storyDialogueAr: 'تتلألأ الألعاب النارية فوق ريو بينما يعزف إلفيس بريسلي ببدلته الملكية وتاج ريش الكرنفال!',
    shape: 'elvis_presley',
    actNumber: 4,
    hasPlatforms: true,
    attacks1: ['spread_fan', 'ground_wave'],
    attacks2: ['boomerang', 'summon_minion'],
    attacks3: ['spread_fan', 'laser_sweep', 'dash_charge'],
    palette: {
      skyTop: '#064E3B',
      skyBottom: '#7E22CE',
      hillColor: '#047857',
      floorTop: '#991B1B',
      floorBottom: '#450A0A',
      bossPrimary: '#F8FAFC',
      bossSecondary: '#FACC15',
      bossAccent: '#EC4899',
      inkColor: '#150E1E',
    },
  },
  {
    bossId: 'b20-king-kong',
    bossName: 'King Kong',
    bossNameAr: 'كينغ كونغ تحت شفق آيسلندا',
    titleCard: 'Aurora Titan Finale!',
    titleCardAr: 'عرش كينغ كونغ البركاني الأخير!',
    stageTitle: '20 · Iceland — Aurora Volcano Throne',
    stageTitleAr: '20 · آيسلندا — بركان الشفق والعرش النهائي',
    country: 'Iceland',
    countryAr: 'آيسلندا',
    city: 'Reykjavik',
    cityAr: 'ريكيافيك',
    landmark: 'iceland_aurora',
    weatherFx: 'embers',
    scenarioSummary: 'Cross obsidian basalt pillars over molten fissures beneath dancing Northern Lights.',
    scenarioSummaryAr: 'اجتز أعمدة البازلت فوق الحمم لمواجهة العملاق الأسطوري لعام 1933 كينغ كونغ بتاج الشفق!',
    storySpeaker: 'King Kong',
    storySpeakerAr: 'العملاق كينغ كونغ',
    storyDialogue: 'You conquered 19 classic legends from the 1930s to 1950s—now colossal 1933 King Kong roars beneath the Aurora!',
    storyDialogueAr: 'هزمتَ 19 أسطورة من الثلاثينيات إلى الخمسينيات... حان الآن صراع العرش الأخير ضد كينغ كونغ العملاق!',
    shape: 'king_kong',
    actNumber: 4,
    hasPlatforms: true,
    attacks1: ['spread_fan', 'dash_charge', 'aimed_orb'],
    attacks2: ['laser_sweep', 'sky_rain', 'summon_minion'],
    attacks3: ['laser_sweep', 'spread_fan', 'ground_wave', 'sky_rain'],
    palette: {
      skyTop: '#041E1E',
      skyBottom: '#7F1D1D',
      hillColor: '#1E293B',
      floorTop: '#57534E',
      floorBottom: '#1C1917',
      bossPrimary: '#27272A',
      bossSecondary: '#DC2626',
      bossAccent: '#34D399',
      inkColor: '#0B0909',
    },
  },
  // ——— ACT V (Stages 21–25): Inkwell Classics ———
  {
    bossId: 'b21-root-carrot',
    bossName: 'Chauncey Root Pharaoh',
    bossNameAr: 'فرعون الجذور النفسي (تشاونسي)',
    titleCard: 'Botanic Nile Panic!',
    titleCardAr: 'فوضى الجذور في واحة النيل!',
    stageTitle: '21 · Egypt — Nile Botanic Oasis',
    stageTitleAr: '21 · مصر — واحة النيل والحديقة الملعونة',
    country: 'Egypt',
    countryAr: 'مصر',
    city: 'Luxor',
    cityAr: 'الأقصر',
    landmark: 'egypt_pyramids',
    weatherFx: 'golden_dust',
    scenarioSummary: 'Dash across sun-baked Luxor irrigation terraces to uproot the psychic giant carrot.',
    scenarioSummaryAr: 'تجاوز مصاطب الأقصر الذهبية لمواجهة الجزرة العملاقة ذات العين الثالثة.',
    storySpeaker: 'Nile Gardener',
    storySpeakerAr: 'حارس واحات الأقصر',
    storyDialogue: 'The desert oasis awakens! A colossal psychic carrot bursts from the royal soil firing hypnotic beams!',
    storyDialogueAr: 'تستيقظ الواحة القديمة! جزرة نفسية عملاقة تخرج من رمال الأقصر وتطلق أشعة تنويم ذهنية!',
    shape: 'root_carrot',
    actNumber: 5,
    hasPlatforms: false,
    attacks1: ['sky_rain', 'aimed_orb'],
    attacks2: ['laser_sweep', 'sky_rain'],
    attacks3: ['laser_sweep', 'spread_fan', 'summon_minion'],
    palette: {
      skyTop: '#422006',
      skyBottom: '#F97316',
      hillColor: '#92400E',
      floorTop: '#EAB308',
      floorBottom: '#713F12',
      bossPrimary: '#EA580C',
      bossSecondary: '#16A34A',
      bossAccent: '#FDE047',
      inkColor: '#14110F',
    },
  },
  {
    bossId: 'b22-slime-blob',
    bossName: 'Goopy Slime Baron',
    bossNameAr: 'بارون الهلام الأزرق (غوبي)',
    titleCard: 'Ruse of the Blue Ooze!',
    titleCardAr: 'حيلة البارون الهلامي في الغابة!',
    stageTitle: '22 · Germany — Black Forest Glade',
    stageTitleAr: '22 · ألمانيا — غابة بافاريا السوداء',
    country: 'Germany',
    countryAr: 'ألمانيا',
    city: 'Freiburg',
    cityAr: 'فرايبورغ',
    landmark: 'germany_fortress',
    weatherFx: 'rain_mist',
    scenarioSummary: 'Bounce past mossy pine clearings while dodging a crowned giant blue slime.',
    scenarioSummaryAr: 'اقفز بين أشجار الغابة السوداء وتفادَ قفزات البارون الهلامي الضخم المتوّج.',
    storySpeaker: 'Forest Ranger',
    storySpeakerAr: 'حارس الغابة السوداء',
    storyDialogue: 'Watch the treetops! Goopy swells into a crowned gelatin tyrant and slams the mossy bridge!',
    storyDialogueAr: 'انتبه بين الأشجار! يتضخم الهلام الأزرق ليصبح طاغيةً متوّجاً يسحق الأرض بضرباته!',
    shape: 'slime_blob',
    actNumber: 5,
    hasPlatforms: true,
    attacks1: ['dash_charge', 'ground_wave'],
    attacks2: ['dash_charge', 'spread_fan'],
    attacks3: ['ground_wave', 'dash_charge', 'sky_rain'],
    palette: {
      skyTop: '#0F172A',
      skyBottom: '#0369A1',
      hillColor: '#1E3A8A',
      floorTop: '#475569',
      floorBottom: '#1E293B',
      bossPrimary: '#38BDF8',
      bossSecondary: '#FACC15',
      bossAccent: '#F8FAFC',
      inkColor: '#0D131A',
    },
  },
  {
    bossId: 'b23-frog-boxer',
    bossName: 'Ribby & Croaks',
    bossNameAr: 'الضفادع الملاكمة (ريبي وكروكس)',
    titleCard: 'Hudson Dockside Brawlers!',
    titleCardAr: 'ملاكمو رصيف هدسون!',
    stageTitle: '23 · USA — Hudson River Pier',
    stageTitleAr: '23 · أمريكا — رصيف الملاكمة في نيويورك',
    country: 'USA',
    countryAr: 'الولايات المتحدة',
    city: 'Brooklyn',
    cityAr: 'بروكلين',
    landmark: 'usa_manhattan',
    weatherFx: 'rain_mist',
    scenarioSummary: 'Square off on a rocking Brooklyn riverboat against heavyweight boxing amphibians.',
    scenarioSummaryAr: 'تحدى الضفادع الملاكمة فوق عبّارة بروكلين العائمة وسط أضواء النيويورك الليلية.',
    storySpeaker: 'Dockside Referee',
    storySpeakerAr: 'حكم حلبة الرصيف',
    storyDialogue: 'Ding-ding! Heavyweight frogs Ribby & Croaks wind up fiery uppercuts along the Hudson pier!',
    storyDialogueAr: 'رِنّ الجرس! أبطال الملاكمة البرمائيون يجهزون لكمات نارية على رصيف بروكلين!',
    shape: 'frog_boxer',
    actNumber: 5,
    hasPlatforms: true,
    attacks1: ['dash_charge', 'aimed_orb'],
    attacks2: ['boomerang', 'ground_wave'],
    attacks3: ['spread_fan', 'dash_charge', 'ground_wave'],
    palette: {
      skyTop: '#14532D',
      skyBottom: '#0F766E',
      hillColor: '#166534',
      floorTop: '#78350F',
      floorBottom: '#451A03',
      bossPrimary: '#22C55E',
      bossSecondary: '#DC2626',
      bossAccent: '#FDE047',
      inkColor: '#0E1712',
    },
  },
  {
    bossId: 'b24-blimp-queen',
    bossName: 'Hilda Zeppelin Queen',
    bossNameAr: 'ملكة المنطاد هيلدا في سماء لندن',
    titleCard: 'Threatenin’ Thames Zeppelin!',
    titleCardAr: 'ملكة المنطاد فوق نهر التايمز!',
    stageTitle: '24 · UK — London Observatory Skies',
    stageTitleAr: '24 · بريطانيا — سماء مرصد لندن',
    country: 'United Kingdom',
    countryAr: 'بريطانيا',
    city: 'Greenwich',
    cityAr: 'غرينتش',
    landmark: 'uk_london',
    weatherFx: 'rain_mist',
    scenarioSummary: 'Battle a laughing crescent-moon blimp sorceress soaring high above Greenwich.',
    scenarioSummaryAr: 'قاتل ساحرة المنطاد السماوية فوق غيوم مرصد غرينتش ونجوم الليل.',
    storySpeaker: 'Royal Astronomer',
    storySpeakerAr: 'فلكي المرصد الملكي',
    storyDialogue: 'Through the fog descends Hilda Berg’s astral blimp, shifting into constellations of fury!',
    storyDialogueAr: 'تهبط هيلدا بيرغ من بين غيوم لندن وتتحول إلى منطاد نجمي يمطر الشرارات!',
    shape: 'blimp_queen',
    actNumber: 5,
    hasPlatforms: true,
    attacks1: ['aimed_orb', 'boomerang'],
    attacks2: ['sky_rain', 'spread_fan'],
    attacks3: ['laser_sweep', 'sky_rain', 'summon_minion'],
    palette: {
      skyTop: '#1E1B4B',
      skyBottom: '#4338CA',
      hillColor: '#312E81',
      floorTop: '#64748B',
      floorBottom: '#334155',
      bossPrimary: '#94A3B8',
      bossSecondary: '#F43F5E',
      bossAccent: '#FDE047',
      inkColor: '#101218',
    },
  },
  {
    bossId: 'b25-flower-sun',
    bossName: 'Cagney Sunbloom',
    bossNameAr: 'زهرة الشمس المتوحشة (كاغني)',
    titleCard: 'Sakura Fury Follies!',
    titleCardAr: 'جنون زهرة الشمس في كيوتو!',
    stageTitle: '25 · Japan — Kyoto Blossom Shrine',
    stageTitleAr: '25 · اليابان — معبد أزهار كيوتو',
    country: 'Japan',
    countryAr: 'اليابان',
    city: 'Kyoto',
    cityAr: 'كيوتو',
    landmark: 'japan_tokyo',
    weatherFx: 'sakura',
    scenarioSummary: 'Leap between wooden shrine decks dodging thorny vine strikes and razor seeds.',
    scenarioSummaryAr: 'اقفز فوق منصات كيوتو الخشبية وتفادَ الأشواك والبذور المتفجرة من زهرة الشمس الغاضبة.',
    storySpeaker: 'Botanist Monk',
    storySpeakerAr: 'راهب حدائق كيوتو',
    storyDialogue: 'A grinning golden carnation snaps out of its pot—its thorns lash across the cherry blossoms!',
    storyDialogueAr: 'تضحك زهرة الشمس الذهبية بمكر وتمد جذورها الشائكة بين بتلات الساكورا!',
    shape: 'flower_sun',
    actNumber: 5,
    hasPlatforms: true,
    attacks1: ['spread_fan', 'boomerang'],
    attacks2: ['summon_minion', 'ground_wave'],
    attacks3: ['spread_fan', 'sky_rain', 'ground_wave'],
    palette: {
      skyTop: '#1E3A8A',
      skyBottom: '#F59E0B',
      hillColor: '#15803D',
      floorTop: '#92400E',
      floorBottom: '#451A03',
      bossPrimary: '#FACC15',
      bossSecondary: '#F97316',
      bossAccent: '#22C55E',
      inkColor: '#14120F',
    },
  },
  // ——— ACT VI (Stages 26–30): Carnival & Sky Isles ———
  {
    bossId: 'b26-genie-lamp',
    bossName: 'Djimmi the Great',
    bossNameAr: 'جيمي المارد العظيم في الصحراء',
    titleCard: 'Pyramid of Wishes!',
    titleCardAr: 'مصباح المارد جيمي فوق الكثبان!',
    stageTitle: '26 · Morocco — Sahara Dune Mirage',
    stageTitleAr: '26 · المغرب — سراب كثبان الصحراء الكبرى',
    country: 'Morocco',
    countryAr: 'المغرب',
    city: 'Merzouga',
    cityAr: 'مرزوكة',
    landmark: 'morocco_marrakech',
    weatherFx: 'sandstorm',
    scenarioSummary: 'Surf golden dunes past brass lanterns where a colossal crimson genie conjures swords.',
    scenarioSummaryAr: 'تخطَّ كثبان مرزوكة الذهبية حيث يستدعي المارد الأحمر السيوف والكنوز الطائرة.',
    storySpeaker: 'Caravan Mystic',
    storySpeakerAr: 'حكيم القافلة',
    storyDialogue: 'Out of the enchanted brass lamp rises Djimmi, towering like a crimson sandstorm over the dunes!',
    storyDialogueAr: 'يخرج المارد جيمي من الفانوس المسحور بحجم عملاق ليرسل عواصف من الكنوز والسيوف!',
    shape: 'genie_lamp',
    actNumber: 6,
    hasPlatforms: true,
    attacks1: ['boomerang', 'aimed_orb'],
    attacks2: ['spread_fan', 'laser_sweep'],
    attacks3: ['sky_rain', 'summon_minion', 'laser_sweep'],
    palette: {
      skyTop: '#450A0A',
      skyBottom: '#D97706',
      hillColor: '#B45309',
      floorTop: '#F59E0B',
      floorBottom: '#78350F',
      bossPrimary: '#DC2626',
      bossSecondary: '#FACC15',
      bossAccent: '#38BDF8',
      inkColor: '#190C0C',
    },
  },
  {
    bossId: 'b27-clown-coaster',
    bossName: 'Beppi the Clown',
    bossNameAr: 'المهرج بيبي في قطار الموت',
    titleCard: 'Carnival Kerfuffle!',
    titleCardAr: 'فوضى مهرجان ريو والمهرج بيبي!',
    stageTitle: '27 · Brazil — Rio Bumper Carnival',
    stageTitleAr: '27 · البرازيل — ملاهي كرنفال ريو الليلي',
    country: 'Brazil',
    countryAr: 'البرازيل',
    city: 'Salvador',
    cityAr: 'سلفادور',
    landmark: 'brazil_rio',
    weatherFx: 'lanterns',
    scenarioSummary: 'Outrun roller-coaster bumper cars and pink balloon dogs under carnival fireworks.',
    scenarioSummaryAr: 'تجاوز سيارات التصادم وكلاب البالون الوردية تحت أضواء كرنفال سلفادور الصاخب.',
    storySpeaker: 'Ringmaster',
    storySpeakerAr: 'مدير السيرك الليلي',
    storyDialogue: 'Step right up! Manic Beppi rolls down the carnival track tossing balloon beasts and neon sparks!',
    storyDialogueAr: 'اقترب وشاهد العرض! المهرج بيبي يندفع فوق سكة القطار ضاحكاً وسط الألعاب النارية!',
    shape: 'clown_coaster',
    actNumber: 6,
    hasPlatforms: true,
    attacks1: ['dash_charge', 'spread_fan'],
    attacks2: ['summon_minion', 'boomerang'],
    attacks3: ['sky_rain', 'dash_charge', 'spread_fan'],
    palette: {
      skyTop: '#1E1B4B',
      skyBottom: '#BE185D',
      hillColor: '#6D28D9',
      floorTop: '#0F766E',
      floorBottom: '#134E4A',
      bossPrimary: '#EC4899',
      bossSecondary: '#38BDF8',
      bossAccent: '#FACC15',
      inkColor: '#120C1A',
    },
  },
  {
    bossId: 'b28-dragon-fire',
    bossName: 'Grim Jade Dragon',
    bossNameAr: 'التنين الناري الأخضر (غريم)',
    titleCard: 'Fiery Pagoda Frolic!',
    titleCardAr: 'زئير التنين فوق أبراج السحاب!',
    stageTitle: '28 · China — Cloud Spire Pagoda',
    stageTitleAr: '28 · الصين — أبراج السحاب وتنين النار',
    country: 'China',
    countryAr: 'الصين',
    city: 'Zhangjiajie',
    cityAr: 'تشانغجياجيه',
    landmark: 'china_great_wall',
    weatherFx: 'embers',
    scenarioSummary: 'Hop across drifting stone clouds as a giant three-headed jade dragon breathes fire rings.',
    scenarioSummaryAr: 'اقفز فوق السحب الحجرية العالية لمواجهة تنين اليشم العملاق ونيرانه الملتهبة.',
    storySpeaker: 'Cloud Watchman',
    storySpeakerAr: 'حارس قمم السحاب',
    storyDialogue: 'Above the misty peaks, Grim Matchstick coils around the pagoda spitting blazing rings of fire!',
    storyDialogueAr: 'فوق قمم الضباب الصينية يلتف التنين الأخضر حول البرج نافثاً حلقات اللهب الحمراء!',
    shape: 'dragon_fire',
    actNumber: 6,
    hasPlatforms: true,
    attacks1: ['aimed_orb', 'spread_fan'],
    attacks2: ['sky_rain', 'laser_sweep'],
    attacks3: ['spread_fan', 'laser_sweep', 'ground_wave'],
    palette: {
      skyTop: '#064E3B',
      skyBottom: '#F59E0B',
      hillColor: '#065F46',
      floorTop: '#64748B',
      floorBottom: '#334155',
      bossPrimary: '#10B981',
      bossSecondary: '#EF4444',
      bossAccent: '#FDE047',
      inkColor: '#0A1A14',
    },
  },
  {
    bossId: 'b29-bird-house',
    bossName: 'Wally Alpine Warbler',
    bossNameAr: 'طائر الساعة الجليدية (والي)',
    titleCard: 'Aviary Glacier Action!',
    titleCardAr: 'معركة بيت العصفور فوق جبال الألب!',
    stageTitle: '29 · Switzerland — Zermatt Sky Ridge',
    stageTitleAr: '29 · سويسرا — حافة زيرمات الثلجية',
    country: 'Switzerland',
    countryAr: 'سويسرا',
    city: 'Zermatt',
    cityAr: 'زيرمات',
    landmark: 'swiss_alps',
    weatherFx: 'snow',
    scenarioSummary: 'Brave blizzard gusts against a giant armored cuckoo-clock birdhouse firing sharp feathers.',
    scenarioSummaryAr: 'واجه عاصفة الثلج ضد طائر ساعة الوقواق العملاق الذي يطلق ريشه الحاد كالسيوف.',
    storySpeaker: 'Glacier Keeper',
    storySpeakerAr: 'حارس الممر الجليدي',
    storyDialogue: 'The giant cuckoo clock strikes noon—Wally Warbles bursts out firing whistling eggs and ice feathers!',
    storyDialogueAr: 'تقرع ساعة الألب الجليدية فينطلق والي بيت العصفور بموجات من الريش والبيض المتفجر!',
    shape: 'bird_house',
    actNumber: 6,
    hasPlatforms: true,
    attacks1: ['spread_fan', 'boomerang'],
    attacks2: ['sky_rain', 'aimed_orb'],
    attacks3: ['laser_sweep', 'spread_fan', 'summon_minion'],
    palette: {
      skyTop: '#0C4A6E',
      skyBottom: '#BAE6FD',
      hillColor: '#1E3A8A',
      floorTop: '#F1F5F9',
      floorBottom: '#64748B',
      bossPrimary: '#DC2626',
      bossSecondary: '#78350F',
      bossAccent: '#FDE047',
      inkColor: '#10151C',
    },
  },
  {
    bossId: 'b30-honey-queen',
    bossName: 'Rumor Honeybottoms',
    bossNameAr: 'ملكة خلية العسل (رومور)',
    titleCard: 'Bosphorus Honeycomb!',
    titleCardAr: 'معركة ملكة العسل الذهبية!',
    stageTitle: '30 · Turkey — Cappadocia Golden Hive',
    stageTitleAr: '30 · تركيا — خلايا العسل الذهبية في كابادوكيا',
    country: 'Turkey',
    countryAr: 'تركيا',
    city: 'Cappadocia',
    cityAr: 'كابادوكيا',
    landmark: 'turkey_istanbul',
    weatherFx: 'golden_dust',
    scenarioSummary: 'Ascend amber honeycomb ledges while royal bees fire golden magic triangles.',
    scenarioSummaryAr: 'تسلّق منصات العسل الذهبية في كابادوكيا لمواجهة ملكة النحل وعصاها السحرية.',
    storySpeaker: 'Royal Beekeeper',
    storySpeakerAr: 'حارس الخلية الملكية',
    storyDialogue: 'Golden honey drips across the canyon spires as Queen Rumor summons her buzzing royal armada!',
    storyDialogueAr: 'يفيض العسل الذهبي فوق صخور كابادوكيا بينما تستدعي الملكة رومور سرب النحل الملكي!',
    shape: 'honey_queen',
    actNumber: 6,
    hasPlatforms: true,
    attacks1: ['aimed_orb', 'summon_minion'],
    attacks2: ['spread_fan', 'laser_sweep'],
    attacks3: ['ground_wave', 'sky_rain', 'laser_sweep'],
    palette: {
      skyTop: '#451A03',
      skyBottom: '#FACC15',
      hillColor: '#92400E',
      floorTop: '#F59E0B',
      floorBottom: '#78350F',
      bossPrimary: '#FACC15',
      bossSecondary: '#1C1917',
      bossAccent: '#F97316',
      inkColor: '#1A1308',
    },
  },
  // ——— ACT VII (Stages 31–35): Foundry & Phantom Rails ———
  {
    bossId: 'b31-pirate-ship',
    bossName: 'Capt. Brineybeard',
    bossNameAr: 'القبطان بريني بيرد وسفينة الأشباح',
    titleCard: 'Harbor Broadside Blast!',
    titleCardAr: 'مدافع القبطان في ميناء أستراليا!',
    stageTitle: '31 · Australia — Botany Bay Dreadnought',
    stageTitleAr: '31 · أستراليا — سفينة القبطان في خليج بوتاني',
    country: 'Australia',
    countryAr: 'أستراليا',
    city: 'Melbourne',
    cityAr: 'ملبورن',
    landmark: 'australia_sydney',
    weatherFx: 'rain_mist',
    scenarioSummary: 'Jump rolling waves as a roaring living galleon fires cannonballs and giant laser blasts.',
    scenarioSummaryAr: 'تخطَّ أمواج البحر العاتية بينما تطلق سفينة القراصنة الحية قذائف المدافع وشعاعها البحري.',
    storySpeaker: 'Coastline Lookout',
    storySpeakerAr: 'حارس منارة الميناء',
    storyDialogue: 'Ahoy! The living pirate ship chomps through the bay while Captain Brineybeard whistles sea monsters!',
    storyDialogueAr: 'يا للخطر! سفينة القراصنة الحية تهاجم الخليج وتطلق مدافعها وسط ضباب المحيط!',
    shape: 'pirate_ship',
    actNumber: 7,
    hasPlatforms: true,
    attacks1: ['aimed_orb', 'ground_wave'],
    attacks2: ['laser_sweep', 'summon_minion'],
    attacks3: ['laser_sweep', 'spread_fan', 'ground_wave'],
    palette: {
      skyTop: '#082F49',
      skyBottom: '#0EA5E9',
      hillColor: '#0369A1',
      floorTop: '#78350F',
      floorBottom: '#451A03',
      bossPrimary: '#92400E',
      bossSecondary: '#F8FAFC',
      bossAccent: '#FACC15',
      inkColor: '#0F141A',
    },
  },
  {
    bossId: 'b32-phantom-train',
    bossName: 'Phantom Express',
    bossNameAr: 'قطار الأشباح الجليدي (فانتوم إكسبريس)',
    titleCard: 'Trans-Siberian Ghost Rail!',
    titleCardAr: 'رحلة قطار الأشباح عبر سيبيريا!',
    stageTitle: '32 · Russia — Siberia Ghost Railway',
    stageTitleAr: '32 · روسيا — سكة قطار الأشباح في سيبيريا',
    country: 'Russia',
    countryAr: 'روسيا',
    city: 'Irkutsk',
    cityAr: 'إيركوتسك',
    landmark: 'russia_kremlin',
    weatherFx: 'snow',
    scenarioSummary: 'Ride a speeding haunted flatcar past spectral conductors and blazing furnace wheels.',
    scenarioSummaryAr: 'توازَن فوق عربة القطار المسحورة في قلب جليد سيبيريا لمواجهة قاطرة الأشباح المشتعلة.',
    storySpeaker: 'Midnight Stationmaster',
    storySpeakerAr: 'ناظر محطة منتصف الليل',
    storyDialogue: 'All aboard to nowhere! The howling Phantom Express charges straight through the blizzard!',
    storyDialogueAr: 'اصعد إن تجرأت! قاطرة الأشباح تعبر عاصفة الثلج وتطلق شراراتها وأرواحها الغاضبة!',
    shape: 'phantom_train',
    actNumber: 7,
    hasPlatforms: true,
    attacks1: ['sky_rain', 'dash_charge'],
    attacks2: ['ground_wave', 'aimed_orb'],
    attacks3: ['laser_sweep', 'sky_rain', 'summon_minion'],
    palette: {
      skyTop: '#0F172A',
      skyBottom: '#312E81',
      hillColor: '#1E1B4B',
      floorTop: '#475569',
      floorBottom: '#0F172A',
      bossPrimary: '#334155',
      bossSecondary: '#34D399',
      bossAccent: '#F97316',
      inkColor: '#0A0D14',
    },
  },
  {
    bossId: 'b33-theater-marionette',
    bossName: 'Sally Stageplay',
    bossNameAr: 'سالي سيدة مسرح الدمى (فينيسيا)',
    titleCard: 'Dramatic Opera Fanatic!',
    titleCardAr: 'دراما المسرح الكبير في فينيسيا!',
    stageTitle: '33 · Italy (Venice) — Grand Opera Stage',
    stageTitleAr: '33 · إيطاليا (البندقية) — خشبة الأوبرا الكبرى',
    country: 'Italy (Venice)',
    countryAr: 'إيطاليا (البندقية)',
    city: 'Verona',
    cityAr: 'فيرونا',
    landmark: 'italy_venice',
    weatherFx: 'lanterns',
    scenarioSummary: 'Dodge falling spotlights, velvet curtains, and dramatic parasol dashes on stage.',
    scenarioSummaryAr: 'تجنب أضواء المسرح الساقطة والستائر القرمزية ضد نجمة الأوبرا سالي ستيج بلاي.',
    storySpeaker: 'Stage Prompter',
    storySpeakerAr: 'ملقن مسرح الأوبرا',
    storyDialogue: 'Curtain up! Sally Stageplay twirls across the opera house summoning thunderous applause and falling stars!',
    storyDialogueAr: 'تُرفع الستارة! سالي تتألق فوق خشبة البندقية وتستدعي النجوم الساقطة والأضواء الحارقة!',
    shape: 'theater_marionette',
    actNumber: 7,
    hasPlatforms: true,
    attacks1: ['boomerang', 'spread_fan'],
    attacks2: ['sky_rain', 'dash_charge'],
    attacks3: ['laser_sweep', 'sky_rain', 'spread_fan'],
    palette: {
      skyTop: '#3F0D12',
      skyBottom: '#9D174D',
      hillColor: '#831843',
      floorTop: '#92400E',
      floorBottom: '#451A03',
      bossPrimary: '#F8FAFC',
      bossSecondary: '#EC4899',
      bossAccent: '#FACC15',
      inkColor: '#160B10',
    },
  },
  {
    bossId: 'b34-mermaid-gorgon',
    bossName: 'Cala Maria Gorgon',
    bossNameAr: 'كالا ماريا حورية البحر المرعبة',
    titleCard: 'High Seas Medusa!',
    titleCardAr: 'ميدوسا بحر إيجة العملاقة!',
    stageTitle: '34 · Greece — Santorini Abyssal Reef',
    stageTitleAr: '34 · اليونان — شعاب سانتوريني العميقة',
    country: 'Greece',
    countryAr: 'اليونان',
    city: 'Santorini',
    cityAr: 'سانتوريني',
    landmark: 'greece_acropolis',
    weatherFx: 'rain_mist',
    scenarioSummary: 'Stand firm against petrifying sea-serpent gazes rising from glowing Aegean waters.',
    scenarioSummaryAr: 'تصدَّ لنظرات الغورغون المتحجرة فوق أمواج سانتوريني الزرقاء المتلألئة.',
    storySpeaker: 'Aegean Diver',
    storySpeakerAr: 'غواص بحر إيجة',
    storyDialogue: 'From the sunken marble temple rises Cala Maria—her serpent hair crackles with petrifying light!',
    storyDialogueAr: 'تنهض كالا ماريا من المعبد الغارق بشعرها المتحوّل إلى أفاعٍ تطلق أشعة التحجير!',
    shape: 'mermaid_gorgon',
    actNumber: 7,
    hasPlatforms: true,
    attacks1: ['spread_fan', 'summon_minion'],
    attacks2: ['laser_sweep', 'aimed_orb'],
    attacks3: ['laser_sweep', 'spread_fan', 'sky_rain'],
    palette: {
      skyTop: '#0F766E',
      skyBottom: '#06B6D4',
      hillColor: '#115E59',
      floorTop: '#CBD5E1',
      floorBottom: '#475569',
      bossPrimary: '#2DD4BF',
      bossSecondary: '#7C3AED',
      bossAccent: '#FEF08A',
      inkColor: '#0D171A',
    },
  },
  {
    bossId: 'b35-candy-castle',
    bossName: 'Baroness Von Bon Bon',
    bossNameAr: 'بارونة قلعة الحلوى في باريس',
    titleCard: 'Sugarland Siege!',
    titleCardAr: 'حصار قلعة الحلوى الباريسية!',
    stageTitle: '35 · France — Versailles Patisserie Keep',
    stageTitleAr: '35 · فرنسا — قلعة الحلوى في فرساي',
    country: 'France',
    countryAr: 'فرنسا',
    city: 'Versailles',
    cityAr: 'فرساي',
    landmark: 'france_paris',
    weatherFx: 'sakura',
    scenarioSummary: 'Storm a pastel confectionery fortress defended by peppermint wheels and jawbreakers.',
    scenarioSummaryAr: 'اقتحم قلعة الحلوى الملكية المحروسة بعجلات النعناع وقذائف السكر المتفجرة.',
    storySpeaker: 'Royal Pastry Chef',
    storySpeakerAr: 'طاهي قصر فرساي',
    storyDialogue: 'The candy castle marches! Baroness Von Bon Bon unleashes runaway jawbreakers down the cobblestone lane!',
    storyDialogueAr: 'تتحرك قلعة الحلوى بنفسها! تطلق البارونة كرات السكر القاتلة عبر حدائق فرساي!',
    shape: 'candy_castle',
    actNumber: 7,
    hasPlatforms: true,
    attacks1: ['aimed_orb', 'summon_minion'],
    attacks2: ['boomerang', 'ground_wave'],
    attacks3: ['spread_fan', 'boomerang', 'sky_rain'],
    palette: {
      skyTop: '#831843',
      skyBottom: '#F9A8D4',
      hillColor: '#BE185D',
      floorTop: '#FDE68A',
      floorBottom: '#B45309',
      bossPrimary: '#EC4899',
      bossSecondary: '#FFFFFF',
      bossAccent: '#FACC15',
      inkColor: '#1E0E16',
    },
  },
  // ——— ACT VIII (Stages 36–40): Grand Casino & Devil's Finale ———
  {
    bossId: 'b36-rat-tank',
    bossName: 'Werner Werman',
    bossNameAr: 'دبابة الفأر المدرعة (ويرنر)',
    titleCard: 'Canyon Iron Corps!',
    titleCardAr: 'فيلق الدبابات الحديدية في الوادي!',
    stageTitle: '36 · Jordan — Wadi Rum Tank Outpost',
    stageTitleAr: '36 · الأردن — معسكر دبابات وادي رم',
    country: 'Jordan',
    countryAr: 'الأردن',
    city: 'Wadi Rum',
    cityAr: 'وادي رم',
    landmark: 'jordan_petra',
    weatherFx: 'sandstorm',
    scenarioSummary: 'Shatter a roaring tin-can fortress tank firing cherry bombs and twin flamethrowers.',
    scenarioSummaryAr: 'حطّم دبابة الفأر المدرعة وسط رمال وادي رم وتفادَ قذائف النار والشفرات المسننة.',
    storySpeaker: 'Desert Scout',
    storySpeakerAr: 'كشاف وادي رم',
    storyDialogue: 'From behind the red sandstone dunes rumbles Werner Werman’s armored tin tank at full throttle!',
    storyDialogueAr: 'تقتحم دبابة ويرنر المدرعة كثبان وادي رم الحمراء مطلقةً لهبها وقنابلها الموقوتة!',
    shape: 'rat_tank',
    actNumber: 8,
    hasPlatforms: true,
    attacks1: ['ground_wave', 'aimed_orb'],
    attacks2: ['spread_fan', 'dash_charge'],
    attacks3: ['laser_sweep', 'ground_wave', 'spread_fan'],
    palette: {
      skyTop: '#451A03',
      skyBottom: '#DC2626',
      hillColor: '#991B1B',
      floorTop: '#C2410C',
      floorBottom: '#7C2D12',
      bossPrimary: '#64748B',
      bossSecondary: '#DC2626',
      bossAccent: '#FACC15',
      inkColor: '#161110',
    },
  },
  {
    bossId: 'b37-robot-mech',
    bossName: "Dr. Kahl's Cyber Mech",
    bossNameAr: 'روبوت الدكتور كال العملاق في سيول',
    titleCard: 'Junkyard Laser Overdrive!',
    titleCardAr: 'مواجهة الروبوت النووي فوق أبراج سيول!',
    stageTitle: '37 · South Korea — Busan Cyber Foundry',
    stageTitleAr: '37 · كوريا — مصنع الروبوت العملاق في بوسان',
    country: 'South Korea',
    countryAr: 'كوريا الجنوبية',
    city: 'Busan',
    cityAr: 'بوسان',
    landmark: 'korea_seoul',
    weatherFx: 'neon_rain',
    scenarioSummary: 'Dismantle a towering iron war-mech unleashing sweeping plasma lasers and homing bombs.',
    scenarioSummaryAr: 'واجه الروبوت الحديدي العملاق الذي يطلق أشعة الليزر الخارقة والقنابل المتتبعة وسط أمطار النيون.',
    storySpeaker: 'Foundry AI',
    storySpeakerAr: 'نظام إنذار المصنع',
    storyDialogue: 'WARNING: Dr. Kahl’s mega-automaton is charging its chest laser core—parry the pink vents now!',
    storyDialogueAr: 'تحذير: روبوت الدكتور كال يشحن قلب الليزر المركزي—استعد لصد الشرارات الوردية فوراً!',
    shape: 'robot_mech',
    actNumber: 8,
    hasPlatforms: true,
    attacks1: ['laser_sweep', 'aimed_orb'],
    attacks2: ['spread_fan', 'laser_sweep'],
    attacks3: ['laser_sweep', 'sky_rain', 'spread_fan'],
    palette: {
      skyTop: '#020617',
      skyBottom: '#1E293B',
      hillColor: '#0F172A',
      floorTop: '#475569',
      floorBottom: '#0F172A',
      bossPrimary: '#94A3B8',
      bossSecondary: '#22D3EE',
      bossAccent: '#EF4444',
      inkColor: '#090C12',
    },
  },
  {
    bossId: 'b38-clock-phantom',
    bossName: 'Chronos Bell Phantom',
    bossNameAr: 'شبح ساعة الزمن في القصبة',
    titleCard: 'Midnight Bell Reckoning!',
    titleCardAr: 'دقات منتصف الليل وشبح الزمن!',
    stageTitle: '38 · Algeria — Constantine Sky Bridge',
    stageTitleAr: '38 · الجزائر — جسر قسنطينة المعلق والزمن',
    country: 'Algeria',
    countryAr: 'الجزائر',
    city: 'Constantine',
    cityAr: 'قسنطينة',
    landmark: 'algeria_casbah',
    weatherFx: 'golden_dust',
    scenarioSummary: 'Cross dizzying canyon bridges above Constantine as a spectral clockwork phantom bends time.',
    scenarioSummaryAr: 'اعبر الجسور المعلقة في قسنطينة لمواجهة شبح الساعة الزمنية قبل دقات منتصف الليل.',
    storySpeaker: 'Bellkeeper of Bridges',
    storySpeakerAr: 'حارس جسور قسنطينة',
    storyDialogue: 'Twelve echoes boom across the gorge! The Clockwork Phantom slows the air and unleashes brass gears!',
    storyDialogueAr: 'تدوي اثنتا عشرة دقة فوق الوديان! شبح الزمن يطلق تروس النحاس المشتعلة عبر الجسر المعلق!',
    shape: 'clock_phantom',
    actNumber: 8,
    hasPlatforms: true,
    attacks1: ['boomerang', 'sky_rain'],
    attacks2: ['laser_sweep', 'boomerang'],
    attacks3: ['laser_sweep', 'sky_rain', 'summon_minion'],
    palette: {
      skyTop: '#1E1B4B',
      skyBottom: '#D97706',
      hillColor: '#4338CA',
      floorTop: '#E2E8F0',
      floorBottom: '#64748B',
      bossPrimary: '#F59E0B',
      bossSecondary: '#312E81',
      bossAccent: '#FEF08A',
      inkColor: '#0F0D18',
    },
  },
  {
    bossId: 'b39-dice-king',
    bossName: 'King Dice',
    bossNameAr: 'ملك النرد (كينغ دايس)',
    titleCard: 'All Bets Are Off!',
    titleCardAr: 'سقوط الرهان أمام ملك النرد!',
    stageTitle: '39 · USA — Velvet Inkwell Casino',
    stageTitleAr: '39 · أمريكا — الكازينو المخملي الكبير',
    country: 'USA',
    countryAr: 'الولايات المتحدة',
    city: 'Las Vegas',
    cityAr: 'لاس فيغاس',
    landmark: 'usa_manhattan',
    weatherFx: 'lanterns',
    scenarioSummary: 'Parry marching playing cards and face the Devil’s sly right-hand showman at the grand table.',
    scenarioSummaryAr: 'صدّ أوراق اللعب الوردية لمواجهة الذراع اليمنى للشيطان، ملك النرد المتغطرس.',
    storySpeaker: 'King Dice',
    storySpeakerAr: 'ملك النرد',
    storyDialogue: 'I’m Mr. King Dice, the gamest in the land! Beat my crimson cards if you dare meet the boss!',
    storyDialogueAr: 'أنا ملك النرد! إن نجوت من أوراقي القاتلة فستدخل أخيراً إلى عرش الشيطان النهائي!',
    shape: 'dice_king',
    actNumber: 8,
    hasPlatforms: true,
    attacks1: ['spread_fan', 'boomerang'],
    attacks2: ['laser_sweep', 'spread_fan'],
    attacks3: ['laser_sweep', 'sky_rain', 'ground_wave'],
    palette: {
      skyTop: '#2E1065',
      skyBottom: '#9333EA',
      hillColor: '#581C87',
      floorTop: '#DC2626',
      floorBottom: '#450A0A',
      bossPrimary: '#7E22CE',
      bossSecondary: '#F8FAFC',
      bossAccent: '#FACC15',
      inkColor: '#12081A',
    },
  },
  {
    bossId: 'b40-devil-throne',
    bossName: 'The Devil',
    bossNameAr: 'الشيطان (الزعيم الأسطوري الأربعون)',
    titleCard: 'One Hell of a Time!',
    titleCardAr: 'المواجهة الأربعون والأخيرة: عرش الشيطان!',
    stageTitle: '40 · Iceland — Hellfire Aurora Throne',
    stageTitleAr: '40 · آيسلندا — العرش البركاني الأخير',
    country: 'Iceland',
    countryAr: 'آيسلندا',
    city: 'Hellfire Caldera',
    cityAr: 'فوهة الجحيم القطبية',
    landmark: 'iceland_aurora',
    weatherFx: 'embers',
    scenarioSummary: 'Ascend the crumbling obsidian throne beneath raging northern lights for the 40th and final showdown!',
    scenarioSummaryAr: 'اخترق العرش البركاني الأخير تحت الشفق القطبي لهزيمة الشيطان وتحرير جميع العوالم الأربعين!',
    storySpeaker: 'The Devil',
    storySpeakerAr: 'الشيطان حاكم العوالم',
    storyDialogue: 'You conquered 39 legends and monsters across the globe—now bow before the 40th and final throne!',
    storyDialogueAr: 'هزمتَ 39 أسطورة ووحشاً عبر أرجاء العالم... حانت الآن المعركة الأربعون والأخيرة على عرش الجحيم!',
    shape: 'devil_throne',
    actNumber: 8,
    hasPlatforms: true,
    attacks1: ['spread_fan', 'laser_sweep', 'aimed_orb'],
    attacks2: ['sky_rain', 'boomerang', 'summon_minion'],
    attacks3: ['laser_sweep', 'spread_fan', 'ground_wave', 'sky_rain'],
    palette: {
      skyTop: '#090707',
      skyBottom: '#7F1D1D',
      hillColor: '#450A0A',
      floorTop: '#991B1B',
      floorBottom: '#1C1917',
      bossPrimary: '#18181B',
      bossSecondary: '#EF4444',
      bossAccent: '#FACC15',
      inkColor: '#050404',
    },
  },
];

function buildFortyLevels(
  idPrefix: string,
  difficultyMult: number,
  paletteShift?: Partial<CupheadPalette>
): CupheadLevelConfig[] {
  return FORTY_BOSS_SEEDS.map((seed, idx) => {
    const lv = idx + 1;
    // Exact 2x tougher boss HP for Lv 1-20, then steady +18% per stage for Lv 21-40 (safe, readable & fun!)
    const maxHp =
      idx <= 19
        ? Math.round(420 * Math.pow(2, idx) * difficultyMult)
        : Math.round(420 * Math.pow(2, 19) * Math.pow(1.18, idx - 19) * difficultyMult);
    // Progressive 1.5x difficulty curve per level (clamped sensibly for human playability)
    const stageDiffMult = Number(Math.pow(1.5, Math.min(idx, 7)).toFixed(2));
    const speedFactor = 1 + Math.min(idx, 39) * 0.05;
    const attackRateMs = Math.max(440, Math.round(1560 / (Math.pow(1.12, Math.min(idx, 24)) * Math.sqrt(difficultyMult))));
    // Every boss visibly towers larger over the previous one
    const bossScale = getBossVisualScale(lv);
    // 1.5x longer per level (strictly longer every stage, safe cap for 60 FPS)
    const stageLengthMult =
      idx <= 3
        ? Number(Math.pow(1.5, idx).toFixed(2))
        : Number((Math.pow(1.5, 3) + (idx - 3) * 0.14).toFixed(2));
    const diffLabel =
      lv <= 8
        ? 'Standard'
        : lv <= 16
          ? 'Challenging'
          : lv <= 26
            ? 'Expert'
            : lv <= 34
              ? 'Master'
              : 'Nightmare';
    const diffLabelAr =
      lv <= 8
        ? 'متوسط'
        : lv <= 16
          ? 'صعب'
          : lv <= 26
            ? 'خبير'
            : lv <= 34
              ? 'أسطوري'
              : 'جحيمي';
    const act = ACT_META[seed.actNumber];

    const wp = getWorldBiomeProfile(seed.landmark);

    return {
      levelNumber: lv,
      actNumber: seed.actNumber,
      actName: act.en,
      actNameAr: act.ar,
      country: seed.country,
      countryAr: seed.countryAr,
      city: seed.city,
      cityAr: seed.cityAr,
      landmark: seed.landmark,
      weatherFx: seed.weatherFx,
      biomeTheme: wp.biomeTheme,
      signatureShot: wp.signatureShot,
      signatureCharm: wp.signatureCharm,
      puzzleKind: wp.puzzleKind,
      worldToolName: wp.worldToolName,
      worldToolNameAr: wp.worldToolNameAr,
      worldMonsterTheme: wp.worldMonsterTheme,
      worldMonsterThemeAr: wp.worldMonsterThemeAr,
      worldTrapTheme: wp.worldTrapTheme,
      worldTrapThemeAr: wp.worldTrapThemeAr,
      worldPuzzleTitle: wp.worldPuzzleTitle,
      worldPuzzleTitleAr: wp.worldPuzzleTitleAr,
      worldVfxLabel: wp.worldVfxLabel,
      worldVfxLabelAr: wp.worldVfxLabelAr,
      scenarioSummary: seed.scenarioSummary,
      scenarioSummaryAr: seed.scenarioSummaryAr,
      bossId: `${idPrefix}-${seed.bossId}`,
      bossName: seed.bossName,
      bossNameAr: seed.bossNameAr,
      titleCard: seed.titleCard,
      titleCardAr: seed.titleCardAr,
      stageTitle: seed.stageTitle,
      stageTitleAr: seed.stageTitleAr,
      shape: seed.shape,
      maxHp,
      speed: Number((1.0 * speedFactor * Math.sqrt(difficultyMult)).toFixed(2)),
      attackRateMs,
      parryRatio: Math.max(0.18, Number((0.3 - Math.min(idx, 24) * 0.005).toFixed(3))),
      hasPlatforms: seed.hasPlatforms,
      difficultyLabel: diffLabel,
      difficultyLabelAr: diffLabelAr,
      attacksPhase1: seed.attacks1,
      attacksPhase2: seed.attacks2,
      attacksPhase3: seed.attacks3,
      palette: { ...seed.palette, ...(paletteShift ?? {}) },
      music: {
        title: seed.titleCard,
        bpm: 112 + (idx % 6) * 8,
        scale: idx >= 30 || idx >= 15 ? 'boss' : idx >= 10 ? 'cyber' : 'heroic',
        wave: idx % 2 === 0 ? 'triangle' : 'square',
        baseHz: 196 + (idx % 5) * 24,
      },
      rewardCoins: lv <= 5 ? 3 : lv <= 15 ? 5 : lv <= 30 ? 8 : 12,
      bossScale,
      stageLengthMult,
      stageDiffMult,
    };
  });
}

/** Visual boss size multiplier: colossal bosses right from Lv 1 (1.85x) towering up to massive 3.45x titans at Lv 40! */
export function getBossVisualScale(levelNumber: number): number {
  const idx = Math.max(0, Math.min(39, levelNumber - 1));
  const raw =
    idx <= 5
      ? 1.85 + idx * 0.12
      : idx <= 19
        ? 2.45 + (idx - 5) * 0.05
        : 3.15 + (idx - 19) * 0.015;
  return Number(Math.min(3.45, raw).toFixed(2));
}

export type HeroRivalryPropKind =
  | 'soccer_trap'
  | 'hoop_cage'
  | 'vinyl_shatter'
  | 'veto_stamp'
  | 'atom_breaker'
  | 'kryptonite_shard'
  | 'bat_jammer'
  | 'teddy_snare'
  | 'cup_crusher';

export interface HeroRivalryProfile {
  rivalryTagEn: string;
  rivalryTagAr: string;
  rivalryProp: HeroRivalryPropKind;
  accentColor: string;
  tauntsEn: string[];
  tauntsAr: string[];
  recommendedShotA: CupheadShotType;
  recommendedShotB: CupheadShotType;
  recommendedCharm: CupheadCharmType;
}

export function getHeroRivalryData(
  heroStyle: CupheadHeroStyle = 'cup_red',
  topicLabel?: string
): HeroRivalryProfile {
  const heroMeta = getCupheadHeroMeta(heroStyle);
  const heroEn = heroMeta.name.split(' ')[0];
  const heroAr = heroMeta.nameAr;
  const topicSuffixEn = topicLabel ? ` (${topicLabel})` : '';
  const topicSuffixAr = topicLabel ? ` (${topicLabel})` : '';

  if (heroStyle === 'cristiano_ronaldo' || heroStyle === 'lionel_messi') {
    return {
      rivalryTagEn: `ANTI-${heroEn.toUpperCase()} STADIUM CURSE${topicSuffixEn}`,
      rivalryTagAr: `لعنة الملاعب ضد ${heroAr}${topicSuffixAr}`,
      rivalryProp: 'soccer_trap',
      accentColor: '#22C55E',
      tauntsEn: [
        `NO GOLDEN BOOT FOR ${heroEn.toUpperCase()}!`,
        'RED CARD! YOUR STRIKE IS BLOCKED!',
        `END OF THE MATCH, ${heroEn.toUpperCase()}!`,
      ],
      tauntsAr: [
        `لا حذاء ذهبي لـ ${heroAr}!`,
        'بطاقة حمراء! تسديدتك مرفوضة!',
        `انتهت مباراتك يا ${heroAr}!`,
      ],
      recommendedShotA: 'spread',
      recommendedShotB: 'roundabout',
      recommendedCharm: 'turbo_boots',
    };
  }

  if (heroStyle === 'michael_jordan') {
    return {
      rivalryTagEn: `NO-DUNK IRON RIM${topicSuffixEn}`,
      rivalryTagAr: `الحصار الحديدي ضد ${heroAr}${topicSuffixAr}`,
      rivalryProp: 'hoop_cage',
      accentColor: '#F97316',
      tauntsEn: [
        'NO SLAM DUNKS ON MY COURT!',
        'LOCKED RIM! JORDAN DENIED!',
        'BUZZER BEATER REJECTED!',
      ],
      tauntsAr: [
        'ممنوع السلام دانك في ملعبي!',
        'السلة مغلقة أمام جوردان!',
        'رميتك الحاسمة مرفوضة!',
      ],
      recommendedShotA: 'lobber',
      recommendedShotB: 'spread',
      recommendedCharm: 'turbo_boots',
    };
  }

  if (
    heroStyle === 'michael_jackson' ||
    heroStyle === 'elvis_presley' ||
    heroStyle === 'madonna' ||
    heroStyle === 'cheb_khaled' ||
    heroStyle === 'cheb_mami' ||
    heroStyle === 'cheb_hasni'
  ) {
    return {
      rivalryTagEn: `MUTE-THE-STAGE BREAKER${topicSuffixEn}`,
      rivalryTagAr: `محطّم ألحان ${heroAr}${topicSuffixAr}`,
      rivalryProp: 'vinyl_shatter',
      accentColor: '#EC4899',
      tauntsEn: [
        `SILENCE THAT MIC, ${heroEn.toUpperCase()}!`,
        'SHATTERED VINYL! NO ENCORE!',
        'OUT OF TUNE AND OUT OF TIME!',
      ],
      tauntsAr: [
        `أطفئوا ميكروفون ${heroAr} الآن!`,
        'أسطوانة محطّمة! لا أغنية إضافية!',
        'نشاز تام! مسرحك تحت سيطرتي!',
      ],
      recommendedShotA: 'roundabout',
      recommendedShotB: 'chaser',
      recommendedCharm: 'parry_sugar',
    };
  }

  if (
    heroStyle === 'donald_trump' ||
    heroStyle === 'barack_obama' ||
    heroStyle === 'emmanuel_macron'
  ) {
    return {
      rivalryTagEn: `ABSOLUTE VETO SANCTION${topicSuffixEn}`,
      rivalryTagAr: `الفيتو الحديدي ضد ${heroAr}${topicSuffixAr}`,
      rivalryProp: 'veto_stamp',
      accentColor: '#EF4444',
      tauntsEn: [
        `VETOED! ${heroEn.toUpperCase()} OUT OF OFFICE!`,
        'MAXIMUM TARIFFS ON YOUR SHOTS!',
        'SUMMIT COLLAPSED! BOW NOW!',
      ],
      tauntsAr: [
        `فيتو مطلق! لا مكان لـ ${heroAr}!`,
        'عقوبات ورسوم قصوى على طلقاتك!',
        'انتهت القمة! سلّم التوقيع الآن!',
      ],
      recommendedShotA: 'laser_rail',
      recommendedShotB: 'plasma_mortar',
      recommendedCharm: 'twin_shield',
    };
  }

  if (
    heroStyle === 'albert_einstein' ||
    heroStyle === 'nikola_tesla' ||
    heroStyle === 'marie_curie'
  ) {
    return {
      rivalryTagEn: `ANTI-SCIENCE PARADOX${topicSuffixEn}`,
      rivalryTagAr: `مفارقة الظلام ضد ${heroAr}${topicSuffixAr}`,
      rivalryProp: 'atom_breaker',
      accentColor: '#38BDF8',
      tauntsEn: [
        `BROKEN EQUATION, ${heroEn.toUpperCase()}!`,
        'ZERO VOLTAGE! LAB TERMINATED!',
        'YOUR THEORY BURNS TO ASH!',
      ],
      tauntsAr: [
        `معادلة محطّمة يا ${heroAr}!`,
        'انقطاع التيار! انتهى مختبرك!',
        'نظريتك تتبخر أمام قوتي!',
      ],
      recommendedShotA: 'laser_rail',
      recommendedShotB: 'chaser',
      recommendedCharm: 'extra_heart',
    };
  }

  if (heroStyle === 'superman') {
    return {
      rivalryTagEn: `KRYPTONITE OVERDRIVE${topicSuffixEn}`,
      rivalryTagAr: `شظايا الكريبتونيت ضد سوبرمان${topicSuffixAr}`,
      rivalryProp: 'kryptonite_shard',
      accentColor: '#10B981',
      tauntsEn: [
        'FEEL THE GREEN KRYPTONITE, KAL-EL!',
        'MAN OF STEEL CRUMBLES HERE!',
        'NO FLIGHT CAN SAVE METROPOLIS!',
      ],
      tauntsAr: [
        'تذوّق سم الكريبتونيت الأخضر يا سوبرمان!',
        'الرجل الفولاذي ينهار الآن!',
        'لن ينفعك الطيران في هذه المواجهة!',
      ],
      recommendedShotA: 'laser_rail',
      recommendedShotB: 'spread',
      recommendedCharm: 'twin_shield',
    };
  }

  if (heroStyle === 'batman') {
    return {
      rivalryTagEn: `GOTHAM JAMMER PROTOCOL${topicSuffixEn}`,
      rivalryTagAr: `تشويش غوثام ضد باتمان${topicSuffixAr}`,
      rivalryProp: 'bat_jammer',
      accentColor: '#A855F7',
      tauntsEn: [
        'BAT-SIGNAL SHATTERED IN THE DARK!',
        'NO GADGET WORKS ON MY THRONE!',
        'GOTHAM BELONGS TO ME TONIGHT!',
      ],
      tauntsAr: [
        'حطّمت إشارة الوطواط في الظلام!',
        'كل أدواتك معطّلة أمام عرشي!',
        'غوثام تحت قبضتي الليلة يا باتمان!',
      ],
      recommendedShotA: 'roundabout',
      recommendedShotB: 'plasma_mortar',
      recommendedCharm: 'smoke_dash',
    };
  }

  if (heroStyle === 'mr_bean') {
    return {
      rivalryTagEn: `TEDDY HOSTAGE TRAP${topicSuffixEn}`,
      rivalryTagAr: `فخ الدب تيدي ضد مستر بين${topicSuffixAr}`,
      rivalryProp: 'teddy_snare',
      accentColor: '#F59E0B',
      tauntsEn: [
        'NO TEDDY, NO MINI COOPER, MR. BEAN!',
        'TRIPLE TRAFFIC CONE AMBUSH!',
        'SILLY TRICKS WON’T SAVE YOU!',
      ],
      tauntsAr: [
        'لا تيدي ولا سيارة ميني يا مستر بين!',
        'كمين الأقماع الثلاثي بانتظارك!',
        'حيلك المضحكة لن تنقذك هنا!',
      ],
      recommendedShotA: 'lobber',
      recommendedShotB: 'chaser',
      recommendedCharm: 'parry_sugar',
    };
  }

  return {
    rivalryTagEn: `SOUL CONTRACT COLLECTOR${topicSuffixEn}`,
    rivalryTagAr: `صائد الأرواح ضد ${heroAr}${topicSuffixAr}`,
    rivalryProp: 'cup_crusher',
    accentColor: '#F43F5E',
    tauntsEn: [
      `CRACK THAT PORCELAIN HEAD, ${heroEn.toUpperCase()}!`,
      'YOUR INK CONTRACT IS MINE!',
      'NO PARRY CAN STOP THIS TIDE!',
    ],
    tauntsAr: [
      `سأحطّم كأسك الخزفي يا ${heroAr}!`,
      'عقد روحك مكتوب باسمي الآن!',
      'لا صدّ سينقذك من غضبي!',
    ],
    recommendedShotA: 'peashooter',
    recommendedShotB: 'spread',
    recommendedCharm: 'smoke_dash',
  };
}

const ARSENAL_SHOT_ORDER: CupheadShotType[] = [
  'peashooter',
  'spread',
  'roundabout',
  'chaser',
  'lobber',
  'laser_rail',
  'plasma_mortar',
];

const ARSENAL_CHARM_ORDER: CupheadCharmType[] = [
  'smoke_dash',
  'twin_shield',
  'parry_sugar',
  'turbo_boots',
  'extra_heart',
  'vampiric_orb',
];

/**
 * Computes a complete evolving loadout (distinct Shot A + Shot B + Charm) per level
 * so every victorious stage unlocks noticeably different weapons for the next world.
 */
export function getLevelArsenal(
  levelNumber: number,
  landmark?: CupheadWorldLandmark,
  heroStyle: CupheadHeroStyle = 'cup_red'
): { shotA: CupheadShotType; shotB: CupheadShotType; charm: CupheadCharmType } {
  const lv = Math.max(1, levelNumber);
  const wp = landmark ? getWorldBiomeProfile(landmark) : null;
  const heroRival = getHeroRivalryData(heroStyle);

  if (lv === 1 && heroStyle !== 'cup_red') {
    const baseA = heroRival.recommendedShotA;
    const baseB =
      heroRival.recommendedShotB === baseA
        ? ARSENAL_SHOT_ORDER[(ARSENAL_SHOT_ORDER.indexOf(baseA) + 1) % ARSENAL_SHOT_ORDER.length]
        : heroRival.recommendedShotB;
    return {
      shotA: baseA,
      shotB: baseB,
      charm: heroRival.recommendedCharm,
    };
  }

  let heroShift = 0;
  for (let i = 0; i < heroStyle.length; i++) heroShift += heroStyle.charCodeAt(i);

  const primaryPoolIndex = (lv - 1 + (heroShift % 3)) % ARSENAL_SHOT_ORDER.length;
  const shotA =
    lv === 1 && wp
      ? wp.signatureShot
      : wp && lv % 2 === 1
        ? wp.signatureShot
        : ARSENAL_SHOT_ORDER[primaryPoolIndex];

  const rawIdxA = ARSENAL_SHOT_ORDER.indexOf(shotA);
  const secondaryOffset = 2 + (lv % 3);
  const candidateB = ARSENAL_SHOT_ORDER[(rawIdxA + secondaryOffset) % ARSENAL_SHOT_ORDER.length];
  const shotB =
    candidateB === shotA
      ? ARSENAL_SHOT_ORDER[(rawIdxA + 1) % ARSENAL_SHOT_ORDER.length]
      : candidateB;

  const charm =
    wp && lv % 2 === 1
      ? wp.signatureCharm
      : ARSENAL_CHARM_ORDER[(lv - 1 + (heroShift % 2)) % ARSENAL_CHARM_ORDER.length];

  return { shotA, shotB, charm };
}

export function buildDefaultStoryForGame(
  title: string,
  heroStyle: CupheadHeroStyle = 'cup_red'
): CupheadStoryScenario {
  const heroMeta = getCupheadHeroMeta(heroStyle);
  const heroEn = heroMeta.id === 'cup_red' ? 'Cuppy' : heroMeta.name;
  const heroAr = heroMeta.nameAr;
  const rivalry = getHeroRivalryData(heroStyle);

  const beats: CupheadStoryBeat[] = FORTY_BOSS_SEEDS.map((seed, idx) => {
    const lv = idx + 1;
    const tauntEn = rivalry.tauntsEn[idx % rivalry.tauntsEn.length];
    const tauntAr = rivalry.tauntsAr[idx % rivalry.tauntsAr.length];
    return {
      id: `beat-lv-${lv}`,
      actNumber: seed.actNumber,
      levelNumber: lv,
      country: `${seed.city}, ${seed.country}`,
      countryAr: `${seed.cityAr}، ${seed.countryAr}`,
      title: `Stage ${lv} · ${seed.country} — ${seed.titleCard}`,
      titleAr: `المستوى ${lv} · ${seed.countryAr} — ${seed.titleCardAr}`,
      speaker: seed.storySpeaker,
      speakerAr: seed.storySpeakerAr,
      dialogue: `${seed.storyDialogue} — "${tauntEn}"`,
      dialogueAr: `${seed.storyDialogueAr} — «${tauntAr}»`,
      objective: `Cross ${seed.city} traps, solve evolving puzzles & defeat ${seed.bossName} with ${heroEn} (Stage ${lv}/40).`,
      objectiveAr: `اجتز مسار ${seed.cityAr} وحل الألغاز المتطورة واهزم ${seed.bossNameAr} بـ ${heroAr} (المستوى ${lv}/40).`,
    };
  });

  return {
    storyTitle: `${title} · 40-Stage World Tour Soul Pact`,
    storyTitleAr: `${title} · جولة العالم واستعادة العقود الـ 40`,
    premise: `${heroEn} embarks on a grand 40-stage expedition across 8 acts—facing 20 iconic 1930s–1950s legends and 20 classic Inkwell titans—with every stage shifting worlds, puzzles, monsters, and weapons.`,
    premiseAr: `ينطلق ${heroAr} في ملحمة كبرى من 40 مستوى تتبدل فيها العوالم والوحوش والزعماء والألغاز والأسلحة من مرحلة لأخرى، في خصومة مباشرة أمام أخطر خصوم عالم الحبر.`,
    villainPact: 'Conquer all 40 Guardians across the globe or forfeit your soul on the Devil’s Aurora Throne.',
    villainPactAr: 'اهزم الحرّاس الأربعين في جميع الفصول وإلا سيطر الشيطان على العالم الكرتوني للأبد!',
    epilogue: `With all 40 monuments and realms freed from Giza to the Hellfire Caldera, ${heroEn} restores color, jazz, and freedom across the globe.`,
    epilogueAr: `بعد تحرير جميع المعالم والعوالم الـ 40 من الجيزة وحتى عرش الشيطان البركاني، يعيد ${heroAr} السلام والموسيقى إلى العالم أجمع.`,
    beats,
  };
}

export const CUPHEAD_CAMPAIGNS_CATALOG: CupheadGameTemplate[] = [
  {
    id: 'inkwell-classic-40',
    title: 'Inkwell Chronicles · 40 Boss Showdowns',
    titleAr: 'سجلات كاب هيد · 40 مرحلة وزعيم كرتوني',
    subtitle: 'Full 8-Act 1930s rubber-hose boss rush with 20 iconic legends, 20 classic bosses, parry stars, and EX Super beams.',
    subtitleAr: 'حملة كاملة من 8 فصول و40 زعيماً: 20 أسطورة كلاسيكية من 1930–1950 و20 زعيماً أصلياً بأسلوب كاب هيد.',
    heroStyle: 'cup_red',
    difficultyMult: 1,
    levels: buildFortyLevels('classic', 1),
    story: buildDefaultStoryForGame('Inkwell Chronicles', 'cup_red'),
    version: 1,
  },
  {
    id: 'mugman-midnight-40',
    title: 'Midnight Jazz Encore · 40 Bosses',
    titleAr: 'مغامرة ماغمان الليلية · 40 مستوى',
    subtitle: 'High-contrast sapphire & noir inkwell tour across all 40 stages with brisker boss phases.',
    subtitleAr: 'جولة ليلية زرقاء داكنة عبر 40 مستوى بإيقاع أسرع وتحديات كرتونية مثيرة.',
    heroStyle: 'mug_blue',
    difficultyMult: 1.15,
    levels: buildFortyLevels('midnight', 1.15, {
      skyTop: '#0B132B',
      skyBottom: '#1C2541',
    }),
    story: buildDefaultStoryForGame('Midnight Jazz Encore', 'mug_blue'),
    version: 1,
  },
  {
    id: 'chalice-golden-40',
    title: 'Golden Chalice Grand Tour · 40 Bosses',
    titleAr: 'الجولة الذهبية الكبرى · 40 مستوى',
    subtitle: 'Warm vintage sepia-gold 40-stage edition built for S-rank mastery and rapid parries.',
    subtitleAr: 'نسخة ذهبية كلاسيكية من 40 مستوى بطابع أفلام 1930 لإتقان الصد والتفادي.',
    heroStyle: 'chalice_gold',
    difficultyMult: 0.95,
    levels: buildFortyLevels('golden', 0.95, {
      skyTop: '#451A03',
      skyBottom: '#D97706',
    }),
    story: buildDefaultStoryForGame('Golden Chalice Grand Tour', 'chalice_gold'),
    version: 1,
  },
];

export function synthesizeCustomCupheadGame(opts: {
  title?: string;
  prompt?: string;
  heroStyle?: CupheadHeroStyle;
  difficultyMult?: number;
  customStory?: CupheadStoryScenario;
  version?: number;
}): CupheadGameTemplate {
  const hero = opts.heroStyle ?? 'cup_red';
  const diff = opts.difficultyMult ?? 1;
  const promptTitle = opts.prompt?.trim().slice(0, 38);
  const finalTitle = opts.title?.trim() || promptTitle || 'Custom Inkwell 40-Boss Edition';
  return {
    id: `cup-custom-${Date.now()}-${Math.floor(Math.random() * 999)}`,
    title: finalTitle,
    titleAr: finalTitle,
    subtitle: `Custom 40-level 1930s cartoon boss rush (${Math.round(diff * 100)}% intensity).`,
    subtitleAr: `لعبة كاب هيد مخصصة من 40 مستوى وزعيم (${Math.round(diff * 100)}% صعوبة).`,
    heroStyle: hero,
    difficultyMult: diff,
    levels: buildFortyLevels(`cust-${Date.now()}`, diff),
    story: opts.customStory ?? buildDefaultStoryForGame(finalTitle, hero),
    version: opts.version ?? 1,
  };
}

export function buildCourseForLevel(
  level: CupheadLevelConfig,
  options?: { monsterPack?: CupheadMonsterPack; difficultyMult?: number }
): CupheadCourseSpec {
  const lv = Math.max(1, Math.min(40, level.levelNumber));
  const act = level.actNumber;
  const pack: CupheadMonsterPack = options?.monsterPack ?? 'mixed_legion';
  const diffScale = options?.difficultyMult ?? 1.0;
  const wp = getWorldBiomeProfile(level.landmark);
  const FLOOR_Y = 448;
  const idx = lv - 1;
  // Stage 1 starts at 43,750px; Stages 2..4 grow strictly 1.5x per level, then climb steadily across all 40 levels
  const lengthMult =
    idx <= 3 ? Math.pow(1.5, idx) : Math.pow(1.5, 3) + Math.min(idx - 3, 36) * 0.16;
  const worldLength = Math.round(43750 * lengthMult);
  const arenaLeftX = worldLength - 960;
  const bossGateX = arenaLeftX + 105;
  const checkpointX = Math.round(arenaLeftX * 0.52);
  // Path monster difficulty scales progressively with a steep curve
  const monsterHpPower = Math.pow(1.5, Math.min(idx, 5)) * (idx > 5 ? 1 + (idx - 5) * 0.25 : 1);
  const monsterSpeedBonus = Math.min(idx, 39) * 3.8;

  const liquid: CupheadCoursePit['liquid'] =
    wp.biomeTheme === 'nordic_frost' || wp.biomeTheme === 'euro_royal' || wp.biomeTheme === 'tropical_carnival'
      ? level.landmark === 'iceland_aurora'
        ? 'lava'
        : 'water'
      : act === 4 || act === 8
        ? 'lava'
        : act === 2
          ? 'ink'
          : 'water';

  // Deterministic pseudo-random helper per level so layouts vary per stage yet stay fair
  let seed = lv * 9973 + act * 313;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };

  const pits: CupheadCoursePit[] = [];
  const platforms: CupheadCoursePlatform[] = [];
  const hazards: CupheadCourseHazard[] = [];
  const crates: CupheadCourseCrate[] = [];
  const monsters: CupheadPathMonster[] = [];
  const pickups: CupheadCoursePickup[] = [];
  const puzzles: CupheadCoursePuzzle[] = [];

  // Warm-up zone (0 .. 340) + Country Tool Relic #1 near start
  crates.push({
    id: `cr-start-${lv}`,
    kind: 'crate',
    x: 270,
    y: FLOOR_Y,
    hp: 26,
    maxHp: 26,
  });
  pickups.push(
    { id: `pk-start-1-${lv}`, kind: 'coin', x: 225, y: FLOOR_Y - 76 },
    { id: `pk-start-energy-${lv}`, kind: 'energy_potion', x: 268, y: FLOOR_Y - 38 },
    { id: `pk-start-2-${lv}`, kind: 'tool_relic', x: 318, y: FLOOR_Y - 94 }
  );

  // Rotate monster pack smoothly across levels when in default mixed mode so enemies change every level
  const effectivePack: CupheadMonsterPack =
    pack !== 'mixed_legion'
      ? pack
      : (['mixed_legion', 'shadow_assassins', 'dragon_swarm', 'arcane_cult', 'iron_juggernauts'] as const)[
          (lv - 1) % 5
        ];

  // Pick elite/ground monster kind combining Monster Pack & Country Biome Profile
  const pickToughMonster = (segIdx: number): CupheadPathMonsterKind => {
    if (effectivePack === 'shadow_assassins') return segIdx % 2 === 0 ? 'shadow_stalker' : 'flyer_bat';
    if (effectivePack === 'dragon_swarm') return segIdx % 2 === 0 ? 'ember_wyrm' : 'arcane_wizard';
    if (effectivePack === 'arcane_cult') return segIdx % 2 === 0 ? 'arcane_wizard' : 'shadow_stalker';
    if (effectivePack === 'iron_juggernauts') return segIdx % 2 === 0 ? 'iron_juggernaut' : 'cannon_turret';
    return wp.preferredMonsters[(segIdx + lv) % wp.preferredMonsters.length];
  };

  // Scale segment count with 1.5x progression (safely capped for smooth 60 FPS with culling)
  const usableStart = 360;
  const usableEnd = arenaLeftX - 190;
  const segCount = Math.min(310, Math.round(60 * (idx <= 3 ? Math.pow(1.5, idx) : Math.pow(1.5, 3) + (idx - 3) * 0.16)));
  const segW = (usableEnd - usableStart) / segCount;

  for (let s = 0; s < segCount; s++) {
    const sx = Math.round(usableStart + s * segW);
    const midX = Math.round(sx + segW * 0.5);
    const isCheckpointZone = Math.abs(midX - checkpointX) < 165 || Math.abs(sx - checkpointX) < 120;

    // 1) Pits / Gaps (avoid placing a pit directly on the checkpoint shrine)
    if (!isCheckpointZone && (s % 2 === 0 || lv >= 5)) {
      const pitW = Math.round(118 + (lv % 4) * 10);
      const pitX = Math.round(sx + 58 + (s % 2) * 35);
      if (Math.abs(pitX + pitW / 2 - checkpointX) > 130) {
        pits.push({
          id: `pit-${lv}-${s}`,
          x: pitX,
          w: pitW,
          liquid,
        });
        if (s % 2 === 0) {
          platforms.push({
            id: `plat-pit-${lv}-${s}`,
            x: pitX + 12,
            y: FLOOR_Y - 76,
            w: 96,
            kind: s === 2 || lv >= 8 ? 'moving' : 'static',
            moveRangeX: s === 2 || lv >= 8 ? 34 : 0,
            moveSpeed: 1.4 + lv * 0.04,
          });
        } else {
          platforms.push({
            id: `plat-bounce-${lv}-${s}`,
            x: pitX - 64,
            y: FLOOR_Y - 14,
            w: 52,
            kind: 'bouncy',
          });
        }
        pickups.push({
          id: `pk-bell-${lv}-${s}`,
          kind: 'parry_bell',
          x: Math.round(pitX + pitW * 0.5),
          y: FLOOR_Y - 142,
        });
      }
    }

    // 2) Elevated Stepped Platforms & Sky Coin / Relic Trails
    const platY1 = FLOOR_Y - (95 + ((s + lv) % 3) * 26);
    const platX1 = Math.round(sx + segW * 0.42);
    platforms.push({
      id: `plat-hi-${lv}-${s}`,
      x: platX1,
      y: platY1,
      w: 122,
      kind: s === 4 && lv >= 4 ? 'moving' : 'static',
      moveRangeY: s === 4 && lv >= 4 ? 32 : 0,
      moveSpeed: 1.6,
    });
    const sMod = s % 6;
    pickups.push(
      { id: `pk-c1-${lv}-${s}`, kind: 'coin', x: platX1 + 26, y: platY1 - 34 },
      {
        id: `pk-c2-${lv}-${s}`,
        kind:
          sMod === 0
            ? 'life_potion'
            : sMod === 2
              ? 'upgrade_shrine'
              : sMod === 3
                ? 'tool_relic'
                : sMod === 4
                  ? 'energy_potion'
                  : 'coin',
        x: platX1 + 62,
        y: platY1 - 44,
      },
      { id: `pk-c3-${lv}-${s}`, kind: 'coin', x: platX1 + 98, y: platY1 - 34 }
    );

    if (s % 6 === 1 || s % 6 === 4) {
      platforms.push({
        id: `plat-upper-${lv}-${s}`,
        x: Math.round(sx + segW * 0.72),
        y: FLOOR_Y - 196,
        w: 108,
        kind: 'static',
      });
      pickups.push({
        id: `pk-up-${lv}-${s}`,
        kind: s % 12 === 4 ? 'upgrade_shrine' : s % 6 === 4 ? 'energy_potion' : 'life_potion',
        x: Math.round(sx + segW * 0.72 + 54),
        y: FLOOR_Y - 232,
      });
    }

    if (s === segCount - 1) {
      pickups.push({
        id: `pk-preboss-life-${lv}`,
        kind: 'life_potion',
        x: Math.round(sx + segW * 0.25),
        y: FLOOR_Y - 40,
      });
    }

    // 3) Country-Specific Traps & Hazards along ground & overhead
    const hazX = Math.round(sx + segW * 0.66);
    const primaryHazKind = wp.preferredHazards[s % wp.preferredHazards.length];
    const secondaryHazKind = wp.preferredHazards[(s + 1) % wp.preferredHazards.length];
    const segExtraHazardId = `hz-extra-${lv}-${s}`;

    if (!isCheckpointZone) {
      if (primaryHazKind === 'spikes') {
        hazards.push({
          id: `hz-sp-${lv}-${s}`,
          kind: 'spikes',
          x: hazX,
          y: FLOOR_Y,
          w: 76,
          speed: 1 * Math.max(0.85, diffScale * 0.9),
          phaseOffset: s * 0.7,
        });
      } else if (primaryHazKind === 'sawblade') {
        hazards.push({
          id: `hz-saw-${lv}-${s}`,
          kind: 'sawblade',
          x: hazX + 20,
          y: FLOOR_Y - 18,
          radius: 22,
          speed: (2.2 + lv * 0.08) * diffScale,
          phaseOffset: s * 1.1,
        });
      } else if (primaryHazKind === 'pendulum') {
        hazards.push({
          id: `hz-pend-${lv}-${s}`,
          kind: 'pendulum',
          x: hazX + 10,
          y: 120,
          radius: 21,
          swingLen: 235,
          speed: (1.7 + lv * 0.05) * Math.min(1.4, diffScale),
          phaseOffset: s * 0.9,
        });
      } else {
        hazards.push({
          id: `hz-p2-${lv}-${s}`,
          kind: primaryHazKind,
          x: hazX + 14,
          y: FLOOR_Y,
          speed: (1.25 + lv * 0.04) * Math.min(1.4, diffScale),
          phaseOffset: s * 1.15,
        });
      }

      const isPuzzleSeg = s > 0 && s % Math.max(8, Math.round(segCount / 6)) === 3;
      if (isPuzzleSeg || (act >= 2 && s % 2 === 1)) {
        hazards.push({
          id: segExtraHazardId,
          kind: secondaryHazKind === 'spikes' ? 'flame_jet' : secondaryHazKind === 'sawblade' ? 'laser_gate' : secondaryHazKind,
          x: Math.round(sx + segW * 0.86),
          y: secondaryHazKind === 'pendulum' ? 120 : FLOOR_Y,
          radius: secondaryHazKind === 'pendulum' ? 21 : undefined,
          swingLen: secondaryHazKind === 'pendulum' ? 230 : undefined,
          speed: (1.2 + lv * 0.04) * Math.min(1.4, diffScale),
          phaseOffset: s * 1.4,
        });
      }
    }

    // 4) Interactive World Puzzles that evolve mechanics, formations & node count (3 -> 4 -> 5) per level
    if (s > 0 && s % Math.max(8, Math.round(segCount / 6)) === 3) {
      const gateX = Math.round(sx + segW * 0.86);
      const baseNx = Math.round(sx + 58);
      const puzzleKinds: CupheadPuzzleKind[] = [
        'runic_switches',
        'bell_chime',
        'lantern_match',
        'cyber_circuit',
      ];
      const baseKindIdx = puzzleKinds.indexOf(wp.puzzleKind);
      const rotatedPuzzleKind =
        lv === 1
          ? wp.puzzleKind
          : puzzleKinds[(Math.max(0, baseKindIdx) + (lv - 1) + Math.floor(s / 10)) % puzzleKinds.length];

      const nodeCount = lv >= 17 ? 5 : lv >= 7 ? 4 : 3;
      const romanLabels = ['I', 'II', 'III', 'IV', 'V'];
      const arabicNums = ['١', '٢', '٣', '٤', '٥'];
      const formationMode = (lv + s) % 3;
      const nodeOffsets = Array.from({ length: nodeCount }, (_, nIdx) => {
        const dx = Math.round((nIdx * 244) / Math.max(2, nodeCount - 1));
        const arcOffset =
          formationMode === 0
            ? Math.sin((nIdx / (nodeCount - 1)) * Math.PI) * 56
            : formationMode === 1
              ? nIdx * 18
              : (nIdx % 2 === 0 ? 10 : 54);
        return {
          dx,
          dy: Math.round(FLOOR_Y - 118 - arcOffset),
          lbl: rotatedPuzzleKind === 'runic_switches' ? romanLabels[nIdx] : String(nIdx + 1),
        };
      });
      const seqEn = Array.from({ length: nodeCount }, (_, i) => String(i + 1)).join(' → ');
      const seqAr = Array.from({ length: nodeCount }, (_, i) => arabicNums[i]).join(' ← ');

      puzzles.push({
        id: `puz-${lv}-${s}`,
        kind: rotatedPuzzleKind,
        title: wp.worldPuzzleTitle,
        titleAr: wp.worldPuzzleTitleAr,
        hint:
          rotatedPuzzleKind === 'runic_switches'
            ? `Shoot runes in order ${seqEn} to shatter seal!`
            : rotatedPuzzleKind === 'bell_chime'
              ? `Strike or Jump-Parry bells ${seqEn} to silence traps!`
              : rotatedPuzzleKind === 'lantern_match'
                ? `Ignite all ${nodeCount} lanterns ${seqEn} to clear the path!`
                : `Overload circuit nodes ${seqEn} to disable barrier!`,
        hintAr:
          rotatedPuzzleKind === 'runic_switches'
            ? `أطلق على الأختام بالترتيب ${seqAr} لفتح البوابة!`
            : rotatedPuzzleKind === 'bell_chime'
              ? `اقرع الأجراس أو صدّها بالترتيب ${seqAr} لإيقاف الفخاخ!`
              : rotatedPuzzleKind === 'lantern_match'
                ? `أشعل الفوانيس الـ${nodeCount} بالترتيب ${seqAr} لتحرير الطريق!`
                : `اشحن عقد الطاقة ${seqAr} لتعطيل الحاجز!`,
        gateX,
        solved: false,
        nextExpected: 0,
        linkedHazardIds: [segExtraHazardId],
        nodes: nodeOffsets.map((no, nIdx) => ({
          id: `pnode-${lv}-${s}-${nIdx}`,
          x: baseNx + no.dx,
          y: no.dy,
          orderIndex: nIdx,
          activated: false,
          label: no.lbl,
        })),
      });
    }

    // 5) Destructible Country Crates & Explosive Barrels
    const crateX = Math.round(sx + segW * 0.3);
    crates.push({
      id: `cr-${lv}-${s}`,
      kind: s % 2 === 1 ? 'tnt_barrel' : 'crate',
      x: crateX,
      y: FLOOR_Y,
      hp: s % 2 === 1 ? 18 : 28,
      maxHp: s % 2 === 1 ? 18 : 28,
    });

    // 6) Country-Themed Path Monsters
    const impX = Math.round(sx + segW * 0.52);
    const preferredGround = wp.preferredMonsters.filter(
      (k) => k === 'patrol_imp' || k === 'shield_brute' || k === 'shadow_stalker' || k === 'iron_juggernaut'
    );
    const groundKind: CupheadPathMonsterKind =
      effectivePack === 'shadow_assassins'
        ? 'shadow_stalker'
        : effectivePack === 'iron_juggernauts'
          ? 'shield_brute'
          : preferredGround.length > 0
            ? preferredGround[(s + lv) % preferredGround.length]
            : s % 2 === 0
              ? 'patrol_imp'
              : 'shadow_stalker';

    monsters.push({
      id: `m-imp-${lv}-${s}`,
      kind: groundKind,
      x: impX,
      y: FLOOR_Y,
      baseY: FLOOR_Y,
      patrolMinX: Math.max(sx + 20, impX - 95),
      patrolMaxX: Math.min(sx + segW - 30, impX + 95),
      hp: Math.round((groundKind === 'shadow_stalker' ? 68 : groundKind === 'shield_brute' ? 88 : 44) * monsterHpPower * diffScale),
      maxHp: Math.round((groundKind === 'shadow_stalker' ? 68 : groundKind === 'shield_brute' ? 88 : 44) * monsterHpPower * diffScale),
      speed: (groundKind === 'shadow_stalker' ? 128 : 80) + monsterSpeedBonus,
      shootCooldown: groundKind === 'shadow_stalker' || groundKind === 'shield_brute' ? Math.max(0.85, 2.0 - lv * 0.05) : 99,
    });

    // Aerial Threat weighted by Country Biome & Rotating Pack
    const flyX = Math.round(sx + segW * 0.72);
    const flyY = 205 + Math.round(rand() * 55);
    const prefersWyrm = wp.preferredMonsters.includes('ember_wyrm');
    const airKind: CupheadPathMonsterKind =
      effectivePack === 'dragon_swarm' || (prefersWyrm && s % 2 === 0) || lv >= 8 ? 'ember_wyrm' : 'flyer_bat';
    monsters.push({
      id: `m-fly-${lv}-${s}`,
      kind: airKind,
      x: flyX,
      y: flyY,
      baseY: flyY,
      patrolMinX: flyX - 105,
      patrolMaxX: flyX + 105,
      hp: Math.round((airKind === 'ember_wyrm' ? 76 : 36) * monsterHpPower * diffScale),
      maxHp: Math.round((airKind === 'ember_wyrm' ? 76 : 36) * monsterHpPower * diffScale),
      speed: 102 + monsterSpeedBonus,
      shootCooldown: Math.max(0.9, (airKind === 'ember_wyrm' ? 1.85 : 2.3) / (Math.max(0.8, diffScale) * (1 + idx * 0.04))),
    });

    // Elevated Turret / Arcane Wizard on Platforms
    if (s % 2 === 0 || lv >= 4) {
      const prefersWiz = wp.preferredMonsters[0] === 'arcane_wizard' || wp.preferredMonsters[1] === 'arcane_wizard';
      const casterKind: CupheadPathMonsterKind =
        effectivePack === 'arcane_cult' || prefersWiz || s === 4 ? 'arcane_wizard' : 'cannon_turret';
      monsters.push({
        id: `m-tur-${lv}-${s}`,
        kind: casterKind,
        x: platX1 + 61,
        y: platY1,
        baseY: platY1,
        patrolMinX: platX1 + 24,
        patrolMaxX: platX1 + 98,
        hp: Math.round((casterKind === 'arcane_wizard' ? 84 : 58) * monsterHpPower * diffScale),
        maxHp: Math.round((casterKind === 'arcane_wizard' ? 84 : 58) * monsterHpPower * diffScale),
        speed: casterKind === 'arcane_wizard' ? 45 + idx * 2 : 0,
        shootCooldown: Math.max(0.85, (2.25 - lv * 0.05) / Math.max(0.85, diffScale)),
      });
    }

    // Tough Elite Vanguard every 10 segments across the course
    if (s > 0 && s % 10 === 4) {
      const eliteKind = pickToughMonster(s);
      const ex = Math.round(sx + segW * 0.78);
      const eliteBaseHp = Math.round(145 * monsterHpPower * diffScale);
      monsters.push({
        id: `m-elite-${lv}-${s}`,
        kind: eliteKind,
        x: ex,
        y: eliteKind === 'ember_wyrm' ? 235 : FLOOR_Y,
        baseY: eliteKind === 'ember_wyrm' ? 235 : FLOOR_Y,
        patrolMinX: ex - 90,
        patrolMaxX: ex + 75,
        hp: eliteBaseHp,
        maxHp: eliteBaseHp,
        speed: 86 + monsterSpeedBonus,
        shootCooldown: Math.max(0.85, 1.8 / (Math.max(0.85, diffScale) * (1 + idx * 0.04))),
        elite: true,
      });
    }
  }

  // VERY HARD END-OF-LEVEL GATEKEEPER GUARDIAN right before the Boss Arena!
  const guardianX = bossGateX - 138;
  const guardianKind: CupheadPathMonsterKind =
    effectivePack === 'dragon_swarm'
      ? 'ember_wyrm'
      : effectivePack === 'arcane_cult'
        ? 'arcane_wizard'
        : effectivePack === 'shadow_assassins'
          ? 'shadow_stalker'
          : effectivePack === 'iron_juggernauts'
            ? 'iron_juggernaut'
            : wp.preferredMonsters[0] === 'ember_wyrm'
              ? 'ember_wyrm'
              : wp.preferredMonsters[0] === 'arcane_wizard'
                ? 'arcane_wizard'
                : 'iron_juggernaut';
  const guardianHp = Math.round(280 * monsterHpPower * diffScale);
  monsters.push({
    id: `m-apex-guardian-${lv}`,
    kind: guardianKind,
    x: guardianX,
    y: guardianKind === 'ember_wyrm' ? 245 : FLOOR_Y,
    baseY: guardianKind === 'ember_wyrm' ? 245 : FLOOR_Y,
    patrolMinX: guardianX - 110,
    patrolMaxX: guardianX + 45,
    hp: guardianHp,
    maxHp: guardianHp,
    speed: 96 + monsterSpeedBonus,
    shootCooldown: Math.max(0.75, 1.45 / (Math.max(0.85, diffScale) * (1 + idx * 0.04))),
    elite: true,
  });

  // Boss Arena optional platforms inside [arenaLeftX .. worldLength]
  if (level.hasPlatforms) {
    platforms.push(
      { id: `boss-p1-${lv}`, x: arenaLeftX + 170, y: 342, w: 125, kind: 'static' },
      { id: `boss-p2-${lv}`, x: arenaLeftX + 375, y: 282, w: 130, kind: 'static' },
      { id: `boss-p3-${lv}`, x: arenaLeftX + 555, y: 350, w: 115, kind: 'static' }
    );
  }

  return {
    worldLength,
    checkpointX,
    bossGateX,
    arenaLeftX,
    landmark: level.landmark,
    biomeTheme: wp.biomeTheme,
    pits,
    platforms,
    hazards,
    crates,
    monsters,
    pickups,
    puzzles,
  };
}


