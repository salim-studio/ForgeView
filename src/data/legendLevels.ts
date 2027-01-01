import { ZELDA_100_SCENARIOS, type ZeldaAudienceTag, type ZeldaStoryCategory } from './zelda100Scenarios';

export type LegendGameId = 'mario' | 'fighter' | 'witcher' | 'zelda' | 'keep';

export type LegendBiomeId =
  | 'sunlit'
  | 'autumn'
  | 'desert'
  | 'glacier'
  | 'volcano'
  | 'swamp'
  | 'cyber'
  | 'bloodmoon'
  | 'celestial'
  | 'abyss'
  | 'emerald'
  | 'obsidian';

export type LegendWeatherId =
  | 'clear'
  | 'rain'
  | 'snow'
  | 'embers'
  | 'ash'
  | 'fireflies'
  | 'storm'
  | 'sakura';

export type LegendBossKind = 'leshen' | 'vampire' | 'drake' | 'golem' | 'wraith';

export type LegendPuzzleKind = 'seals' | 'switches' | 'chests' | 'keys' | 'slay';

export interface BiomePalette {
  skyTop: string;
  skyMid: string;
  skyBot: string;
  sunHex: string;
  fogHex: string;
  fogDensity: number;
  ambientHex: string;
  groundHex: string;
  accentHex: string;
  weather: LegendWeatherId;
  nameEn: string;
  nameAr: string;
}

export const BIOME_PALETTES: Record<LegendBiomeId, BiomePalette> = {
  sunlit: {
    skyTop: '#0369a1',
    skyMid: '#38bdf8',
    skyBot: '#e0f2fe',
    sunHex: '#fff6d1',
    fogHex: '#bae6fd',
    fogDensity: 0.0024,
    ambientHex: '#c7e2ff',
    groundHex: '#22c55e',
    accentHex: '#facc15',
    weather: 'clear',
    nameEn: 'Sunlit Meadow',
    nameAr: 'مرج الشمس',
  },
  emerald: {
    skyTop: '#064e3b',
    skyMid: '#10b981',
    skyBot: '#d1fae5',
    sunHex: '#fef9c3',
    fogHex: '#6ee7b7',
    fogDensity: 0.003,
    ambientHex: '#a7f3d0',
    groundHex: '#15803d',
    accentHex: '#34d399',
    weather: 'fireflies',
    nameEn: 'Emerald Wilds',
    nameAr: 'براري الزمرد',
  },
  autumn: {
    skyTop: '#7c2d12',
    skyMid: '#ea580c',
    skyBot: '#fed7aa',
    sunHex: '#fde047',
    fogHex: '#fdba74',
    fogDensity: 0.0028,
    ambientHex: '#ffedd5',
    groundHex: '#b45309',
    accentHex: '#f97316',
    weather: 'sakura',
    nameEn: 'Crimson Autumn',
    nameAr: 'خريف القرمزي',
  },
  desert: {
    skyTop: '#92400e',
    skyMid: '#f59e0b',
    skyBot: '#fef3c7',
    sunHex: '#fffbeb',
    fogHex: '#fde68a',
    fogDensity: 0.0032,
    ambientHex: '#fef3c7',
    groundHex: '#d97706',
    accentHex: '#facc15',
    weather: 'ash',
    nameEn: 'Golden Dunes',
    nameAr: 'كثبان الذهب',
  },
  glacier: {
    skyTop: '#0c4a6e',
    skyMid: '#38bdf8',
    skyBot: '#f0f9ff',
    sunHex: '#e0f2fe',
    fogHex: '#bae6fd',
    fogDensity: 0.003,
    ambientHex: '#e0f2fe',
    groundHex: '#cbd5e1',
    accentHex: '#7dd3fc',
    weather: 'snow',
    nameEn: 'Frost Glacier',
    nameAr: 'نهر الجليد',
  },
  volcano: {
    skyTop: '#450a0a',
    skyMid: '#991b1b',
    skyBot: '#f97316',
    sunHex: '#fb923c',
    fogHex: '#7f1d1d',
    fogDensity: 0.0038,
    ambientHex: '#fca5a5',
    groundHex: '#292524',
    accentHex: '#ef4444',
    weather: 'embers',
    nameEn: 'Ashen Caldera',
    nameAr: 'فوهة الرماد',
  },
  swamp: {
    skyTop: '#14261f',
    skyMid: '#1e3a2f',
    skyBot: '#4d7c0f',
    sunHex: '#d9f99d',
    fogHex: '#1f362b',
    fogDensity: 0.0046,
    ambientHex: '#bef264',
    groundHex: '#365314',
    accentHex: '#a3e635',
    weather: 'fireflies',
    nameEn: 'Cursed Bog',
    nameAr: 'مستنقع اللعنة',
  },
  cyber: {
    skyTop: '#0f0628',
    skyMid: '#3b0764',
    skyBot: '#06b6d4',
    sunHex: '#f472b6',
    fogHex: '#1e1b4b',
    fogDensity: 0.0035,
    ambientHex: '#67e8f9',
    groundHex: '#1e1b4b',
    accentHex: '#22d3ee',
    weather: 'rain',
    nameEn: 'Neon District',
    nameAr: 'حي النيون',
  },
  bloodmoon: {
    skyTop: '#1c0512',
    skyMid: '#4c0519',
    skyBot: '#be123c',
    sunHex: '#fda4af',
    fogHex: '#3b0818',
    fogDensity: 0.0042,
    ambientHex: '#fb7185',
    groundHex: '#1f1621',
    accentHex: '#f43f5e',
    weather: 'storm',
    nameEn: 'Blood Eclipse',
    nameAr: 'كسوف الدم',
  },
  celestial: {
    skyTop: '#1e1b4b',
    skyMid: '#4338ca',
    skyBot: '#f5d0fe',
    sunHex: '#fef08a',
    fogHex: '#6366f1',
    fogDensity: 0.0025,
    ambientHex: '#e0e7ff',
    groundHex: '#e2e8f0',
    accentHex: '#fde047',
    weather: 'sakura',
    nameEn: 'Sky Citadel',
    nameAr: 'قلعة السماء',
  },
  abyss: {
    skyTop: '#020617',
    skyMid: '#0f172a',
    skyBot: '#334155',
    sunHex: '#94a3b8',
    fogHex: '#0f172a',
    fogDensity: 0.0048,
    ambientHex: '#64748b',
    groundHex: '#0f172a',
    accentHex: '#38bdf8',
    weather: 'storm',
    nameEn: 'Abyssal Depths',
    nameAr: 'أعماق الهاوية',
  },
  obsidian: {
    skyTop: '#09090b',
    skyMid: '#27272a',
    skyBot: '#7c2d12',
    sunHex: '#fb923c',
    fogHex: '#18181b',
    fogDensity: 0.0042,
    ambientHex: '#a1a1aa',
    groundHex: '#18181b',
    accentHex: '#f59e0b',
    weather: 'embers',
    nameEn: 'Obsidian Keep',
    nameAr: 'حصن السبج',
  },
};

export interface LegendLevelSpec {
  level: number;
  id: string;
  gameId: LegendGameId;
  act: number;
  titleEn: string;
  titleAr: string;
  scenarioEn: string;
  scenarioAr: string;
  biome: LegendBiomeId;
  weather: LegendWeatherId;
  puzzleGoal: {
    kind: LegendPuzzleKind;
    required: number;
    labelEn: string;
    labelAr: string;
  };
  worldLength: number; // side-scroller length OR open-world span
  isOpenWorld: boolean;
  monsterCount: number;
  trapCount: number;
  chestCount: number;
  checkpointCount: number;
  movingPlatformCount: number;
  bossNameEn: string;
  bossNameAr: string;
  bossKind: LegendBossKind;
  bossHp: number;
  difficulty: 1 | 2 | 3 | 4 | 5;
  timeLimit: number;
  seed: number;
  storyCategory?: ZeldaStoryCategory;
  storyAudience?: ZeldaAudienceTag;
  storyOriginEn?: string;
  storyOriginAr?: string;
  storyMoralEn?: string;
  storyMoralAr?: string;
  sagaActEn?: string;
  sagaActAr?: string;
  prevBridgeEn?: string;
  prevBridgeAr?: string;
  nextHookEn?: string;
  nextHookAr?: string;
  riddleHintEn?: string;
  riddleHintAr?: string;
  epilogueEn?: string;
  epilogueAr?: string;
  isGrandFinale?: boolean;
}

const BIOME_ORDER: LegendBiomeId[] = [
  'sunlit',
  'emerald',
  'autumn',
  'desert',
  'glacier',
  'swamp',
  'cyber',
  'volcano',
  'bloodmoon',
  'celestial',
  'obsidian',
  'abyss',
];

const ACT_BIOMES: Record<LegendGameId, LegendBiomeId[][]> = {
  mario: [
    ['sunlit', 'emerald', 'autumn'],
    ['desert', 'glacier', 'sunlit'],
    ['swamp', 'cyber', 'volcano'],
    ['bloodmoon', 'celestial', 'obsidian'],
    ['volcano', 'abyss', 'celestial'],
  ],
  fighter: [
    ['autumn', 'sunlit', 'desert'],
    ['cyber', 'swamp', 'glacier'],
    ['volcano', 'obsidian', 'bloodmoon'],
    ['abyss', 'celestial', 'volcano'],
    ['bloodmoon', 'obsidian', 'celestial'],
  ],
  witcher: [
    ['emerald', 'swamp', 'autumn'],
    ['glacier', 'desert', 'bloodmoon'],
    ['swamp', 'obsidian', 'volcano'],
    ['abyss', 'bloodmoon', 'glacier'],
    ['obsidian', 'volcano', 'abyss'],
  ],
  zelda: [
    ['sunlit', 'emerald', 'autumn'],
    ['desert', 'glacier', 'emerald'],
    ['swamp', 'celestial', 'volcano'],
    ['cyber', 'obsidian', 'bloodmoon'],
    ['celestial', 'abyss', 'volcano'],
  ],
  keep: [
    ['bloodmoon', 'obsidian', 'swamp'],
    ['abyss', 'glacier', 'bloodmoon'],
    ['volcano', 'obsidian', 'cyber'],
    ['abyss', 'bloodmoon', 'volcano'],
    ['obsidian', 'celestial', 'abyss'],
  ],
};

interface ThemeBank {
  prefixes: Array<[string, string]>;
  places: Array<[string, string]>;
  scenarios: Array<[string, string]>;
  bosses: Array<{ en: string; ar: string; kind: LegendBossKind }>;
  puzzles: LegendPuzzleKind[];
}

const GAME_BANKS: Record<LegendGameId, ThemeBank> = {
  mario: {
    prefixes: [
      ['Lost', 'المفقود'],
      ['Shattered', 'المحطّم'],
      ['Gilded', 'المذهّب'],
      ['Thunder', 'الرعد'],
      ['Skyward', 'السماوي'],
      ['Phantom', 'الشبح'],
      ['Cursed', 'الملعون'],
      ['Blazing', 'المشتعل'],
      ['Crystal', 'البلوري'],
      ['Royal', 'الملكي'],
    ],
    places: [
      ['Star Bridges', 'جسور النجوم'],
      ['Warp Canyon', 'وادي الأنابيب'],
      ['Clockwork Towers', 'أبراج الساعة'],
      ['Sunken Pipes', 'الأنابيب الغارقة'],
      ['Cloud Fortress', 'قلعة الغيوم'],
      ['Coin Labyrinth', 'متاهة العملات'],
      ['Iron Aqueduct', 'قناة الحديد'],
      ['Obsidian Viaduct', 'جسر السبج'],
      ['Comet Causeway', 'ممر المذنب'],
      ['Crown Keep', 'حصن التاج'],
    ],
    scenarios: [
      ['Cross the collapsing bridge before the storm cuts off the royal supply train.', 'اعبر الجسر المنهار قبل أن تقطع العاصفة قطار الإمداد الملكي.'],
      ['Sabotaged warp pipes flood the valley—break the rune seals to reopen the sky gate.', 'الأنابيب المخربة تغرق الوادي — اكسر أختام الرون لإعادة فتح بوابة السماء.'],
      ['Golden gears have jammed the clock kingdom; trigger every switch through spinning saws.', 'التروس الذهبية عطلت مملكة الساعة — فعّل كل المفاتيح وسط المناشير الدوارة.'],
      ['Ambushed by armored mushroom legions, reclaim the stolen treasure chests along the ridge.', 'بعد كمين جحافل الفطر المدرعة، استعد صناديق الكنز المسروقة على طول الجرف.'],
      ['Twin moons trigger falling crushers—race to ignite every checkpoint shrine before dawn.', 'القمران يشغلان الكسارات الساقطة — سابق الزمن لإشعال مزارات الحفظ قبل الفجر.'],
      ['A rogue dragon lord locks the castle vault; shatter its seals and dodge the flame geysers.', 'تنين متمرد يغلق خزنة القلعة — حطّم أختامه وتفادَ ينابيع اللهب.'],
      ['Invisible wind gusts roar across the sky islands while laser obelisks sweep the platforms.', 'رياح عاتية تعصف بجزر السماء بينما تمسح أعمدة الليزر المنصات.'],
      ['The royal star fell into the lava trench; descend through trap gauntlets to retrieve it.', 'سقطت نجمة الملك في خندق الحمم — اهبط عبر متاهة الفخاخ لاستعادتها.'],
      ['Phantom riders patrol the midnight causeway—survive the ambush and open the portal gate.', 'فرسان الأشباح يطاردونك فوق الممر الليلي — انجُ من الكمين وافتح البوابة.'],
      ['Every kingdom artifact is held in the final citadel; conquer the traps and topple the tyrant.', 'كل آثار المملكة محجوزة في الحصن الأخير — تجاوز الفخاخ وأسقط الطاغية.'],
    ],
    bosses: [
      { en: 'King Bramble', ar: 'الملك برامبل', kind: 'golem' },
      { en: 'Pyro Shell Tyrant', ar: 'طاغية الصدفة النارية', kind: 'drake' },
      { en: 'Clockwork Warden', ar: 'حارس الساعة', kind: 'golem' },
      { en: 'Starless Wraith', ar: 'طيف بلا نجوم', kind: 'wraith' },
      { en: 'Lord Obsidian', ar: 'سيد السبج', kind: 'drake' },
    ],
    puzzles: ['seals', 'switches', 'chests', 'keys', 'slay'],
  },
  fighter: {
    prefixes: [
      ['Burning', 'المشتعل'],
      ['Shadow', 'الظلال'],
      ['Iron', 'الحديد'],
      ['Crimson', 'القرمزي'],
      ['Shattered', 'المحطّم'],
      ['Silent', 'الصامت'],
      ['Furious', 'الغاضب'],
      ['Forbidden', 'المحرم'],
      ['Tempest', 'العاصفة'],
      ['Immortal', 'الخالد'],
    ],
    places: [
      ['Dojo Road', 'طريق الدوجو'],
      ['Lava Bridge', 'جسر الحمم'],
      ['Chain Gauntlet', 'ممر السلاسل'],
      ['Dragon Courtyard', 'ساحة التنين'],
      ['Blade Market', 'سوق النصال'],
      ['Shogun Spire', 'برج الشوغون'],
      ['Neon Subway', 'نفق النيون'],
      ['Thunder Colosseum', 'مدرج الرعد'],
      ['Bone Pit', 'حفرة العظام'],
      ['Grandmaster Throne', 'عرش الأستاذ الأعظم'],
    ],
    scenarios: [
      ['A rival clan ambushes your convoy—fight down the lantern road and disarm the swinging axes.', 'عشيرة منافسة نصبت كميناً لقافلتك — قاتل على طريق الفوانيس وتفادَ الفؤوس المتأرجحة.'],
      ['Break the tournament barrier seals while surviving waves of cyber-ninjas and floor spikes.', 'اكسر أختام حاجز البطولة بينما تنجو من موجات النينجا والأشواك الأرضية.'],
      ['The underground syndicate rigged the bridge with lasers—shatter every generator to advance.', 'العصابة فخخت الجسر بالليزر — حطم كل المولدات لفتح الطريق إلى الحلبة.'],
      ['A poisoned blade duel awaits at the shrine; collect antidote chests before time runs out.', 'مبارزة بالنصل المسموم تنتظرك — اجمع صناديق الترياق قبل نفاد الوقت.'],
      ['Escort the sacred scroll through a trap-ridden courtyard guarded by iron golems.', 'رافق اللفافة المقدسة عبر ساحة مفخخة يحرسها عمالقة الحديد.'],
      ['The blood tournament moves to the caldera; outlast the ambushers and slay the arena champion.', 'تنتقل البطولة الدموية إلى فوهة البركان — اسحق الكمين واقضِ على بطل الحلبة.'],
      ['Rival masters stole the Dragon Keys—hunt every sentinel across the district to unlock the gate.', 'سرق الأساتذة مفاتيح التنين — طارد كل الحراس لفتح البوابة الكبرى.'],
      ['Lightning strikes the rooftop arena as saw blades sweep the rafters—keep your combo alive.', 'البرق يضرب حلبة السطح بينما تكتسح المناشير العوارض — حافظ على الكومبو!'],
      ['Trapped in the subterranean pit, trigger the rune plates to drop the iron portcullis.', 'محاصر في الحفرة السفلية — فعّل ألواح الرون لإسقاط البوابة الحديدية.'],
      ['The Grandmaster challenges you beneath an eclipse; conquer the full gauntlet to claim the belt.', 'الأستاذ الأعظم يتحداك تحت الكسوف — اهزم الجميع لتنتزع الحزام الأسطوري.'],
    ],
    bosses: [
      { en: 'Iron Fist Khan', ar: 'خان القبضة الحديدية', kind: 'golem' },
      { en: 'Viper Empress', ar: 'إمبراطورة الأفعى', kind: 'vampire' },
      { en: 'Hellfire Shogun', ar: 'شوغون نار الجحيم', kind: 'drake' },
      { en: 'Phantom Slicer', ar: 'قاطع الأطياف', kind: 'wraith' },
      { en: 'Grandmaster Akuma', ar: 'الأستاذ الأعظم أكوما', kind: 'leshen' },
    ],
    puzzles: ['slay', 'switches', 'seals', 'keys', 'chests'],
  },
  witcher: {
    prefixes: [
      ['Cursed', 'الملعون'],
      ['Ashen', 'الرمادي'],
      ['Weeping', 'الباكي'],
      ['Howling', 'العاوي'],
      ['Hollow', 'الأجوف'],
      ['Drowned', 'الغارق'],
      ['Grim', 'القائم'],
      ['Red', 'الأحمر'],
      ['Withered', 'الذابل'],
      ['Eldritch', 'الغامض'],
    ],
    places: [
      ['Pinewood', 'غابة الصنوبر'],
      ['Mire', 'المستنقع'],
      ['Ruins', 'الأنقاض'],
      ['Barrow', 'التل الجنائزي'],
      ['Crossroads', 'مفترق الطرق'],
      ['Watchtower', 'برج المراقبة'],
      ['Frost Valley', 'وادي الصقيع'],
      ['Plague Hamlet', 'قرية الطاعون'],
      ['Obsidian Gorge', 'خانق السبج'],
      ['Black Citadel', 'القلعة السوداء'],
    ],
    scenarios: [
      ['Villagers vanished near the lantern crossroads—track the Leshen and break its totem seals.', 'اختفى القرويون قرب المفترق — تعقب وحش الغابة وحطم أختام الطوطم الخاصة به.'],
      ['A blood fog blankets the marsh; ignite the silver braziers while dodging buried bear-trap spikes.', 'ضباب دموي يغطي المستنقع — أشعل مباخر الفضة وتفادَ أفخاخ الأشواك المدفونة.'],
      ['Mercenaries left cursed chests behind—loot the alchemy supplies before the wraiths converge.', 'ترك المرتزقة صناديق ملعونة — اجمع مؤن الخيمياء قبل أن تطبق عليك الأطياف.'],
      ['Ancient wyverns burned the wooden bridge; activate the rune obelisks to summon a safe crossing.', 'التنانين أحرقت الجسر — فعّل مسلات الرون لفتح ممر آمن عبر الخانق.'],
      ['A plague doctor demands three sealed keys hidden inside monster-infested ruined towers.', 'طبيب الطاعون يطلب ثلاثة مفاتيح مختومة داخل أبراج مهجورة تعج بالوحوش.'],
      ['The storm awakens stone golems across the frost valley—slay the vanguard and breach the keep.', 'توقظ العاصفة عمالقة الحجر في وادي الصقيع — اقضِ على الطليعة واقتحم الحصن.'],
      ['Swamp geysers erupt around the cursed graveyard; neutralize the pulsing laser wards.', 'ينابيع المستنقع تنفجر حول المقبرة الملعونة — عطّل حواجز الليزر النابضة.'],
      ['Track the rogue vampire lord through swinging pendulum halls before midnight strikes.', 'طارد سيد مصاصي الدماء وسط أروقة الفؤوس المتأرجحة قبل منتصف الليل.'],
      ['A double contract: purge the drake nest AND break every blood crystal guarding the shrine.', 'عقد مزدوج: طهّر عش التنين وحطم كل بلورات الدم التي تحرس المزار.'],
      ['The Wild Hunt descends at last—defend the final ruin and defeat the Sovereign of Ash.', 'ينزل الصيد البري أخيراً — دافع عن الخراب الأخير واهزم ملك الرماد.'],
    ],
    bosses: [
      { en: 'Ancient Leshen', ar: 'ليشين العتيق', kind: 'leshen' },
      { en: 'Frostbone Wyvern', ar: 'تنين عظام الصقيع', kind: 'drake' },
      { en: 'Blood Countess', ar: 'كونتيسة الدم', kind: 'vampire' },
      { en: 'Runic Colossus', ar: 'عملاق الرون', kind: 'golem' },
      { en: 'Hound of Ash', ar: 'طيف الرماد', kind: 'wraith' },
    ],
    puzzles: ['seals', 'keys', 'chests', 'slay', 'switches'],
  },
  zelda: {
    prefixes: [
      ['Sacred', 'المقدس'],
      ['Whispering', 'الهامس'],
      ['Sunlit', 'المشمس'],
      ['Forgotten', 'المنسي'],
      ['Twilight', 'الشفق'],
      ['Starlit', 'المرصع بالنجوم'],
      ['Ancient', 'القديم'],
      ['Golden', 'الذهبي'],
      ['Floating', 'الطافي'],
      ['Timeless', 'السرمدي'],
    ],
    places: [
      ['Forest Shrine', 'مزار الغابة'],
      ['River Basin', 'حوض النهر'],
      ['Sand Temple', 'معبد الرمال'],
      ['Ice Sanctum', 'حرم الجليد'],
      ['Wind Plateau', 'هضبة الرياح'],
      ['Amber Ruins', 'أطلال الكهرمان'],
      ['Moon Meadow', 'مرج القمر'],
      ['Sky Labyrinth', 'متاهة السماء'],
      ['Volcanic Vault', 'قبو البركان'],
      ['Triforce Spire', 'برج القوة الثلاثية'],
    ],
    scenarios: [
      ['Awaken the sleeping forest guardian by lighting the sacred emerald rune crystals.', 'أيقظ حارس الغابة النائم عبر إضاءة بلورات الرون الزمردية المقدسة.'],
      ['The river dam broke—navigate crumbling islands and collect the three temple keys.', 'انكسر سد النهر — تنقل بين الجزر المتهاوية واجمع مفاتيح المعبد الثلاثة.'],
      ['Ancient laser sentinels scan the sunken temple; trigger the floor plates to drop the shield.', 'حراس الليزر القدماء يمسحون المعبد الغارق — فعّل الألواح الأرضية لإسقاط الدرع.'],
      ['Golden treasure chests hold the shards of dawn—unlock them while outrunning shadow specters.', 'صناديق الكنز تحوي شظايا الفجر — افتحها بينما تراوغ أطياف الظلال.'],
      ['A blizzard seals the ice sanctum; defeat the patrol golems to melt the frozen portal.', 'عاصفة ثلجية تغلق الحرم — اهزم دوريات العمالقة لإذابة البوابة المتجمدة.'],
      ['Hidden switches open the sky labyrinth—cross swinging pendulums to reach the central altar.', 'المفاتيح المخفية تفتح متاهة السماء — اعبر الفؤوس المتأرجحة للوصول إلى المذبح.'],
      ['Fire drakes guard the desert vault; smash every crimson seal to awaken the relic.', 'تنانين النار تحرس قبو الصحراء — حطم كل الأختام القرمزية لإيقاظ الأثر.'],
      ['Under the twilight eclipse, monsters surge from the bog—seal the rifts before time expires.', 'تحت كسوف الشفق تخرج الوحوش من المستنقع — أغلق الشقوق قبل نفاد الوقت.'],
      ['Navigate the floating obsidian spires with double-jump momentum and claim the lost crown.', 'تجاوز أبراج السبج الطافية بالقفز المزدوج واستعد التاج المفقود.'],
      ['The final seal of Hyrule trembles—complete every ancient trial and claim the Golden Relic.', 'الختم الأخير لهايرول يرتجف — أتمم الاختبارات القديمة وانتزع الأثر الذهبي.'],
    ],
    bosses: [
      { en: 'Moss Titan', ar: 'عملاق الطحلب', kind: 'golem' },
      { en: 'Eclipse Phantom', ar: 'طيف الكسوف', kind: 'wraith' },
      { en: 'Solar Drake', ar: 'تنين الشمس', kind: 'drake' },
      { en: 'Elder Treant', ar: 'حارس الغابة القديم', kind: 'leshen' },
      { en: 'Mirror Sovereign', ar: 'سيد المرايا', kind: 'vampire' },
    ],
    puzzles: ['keys', 'seals', 'switches', 'chests', 'slay'],
  },
  keep: {
    prefixes: [
      ['Crimson', 'القرمزي'],
      ['Gothic', 'القوطي'],
      ['Cursed', 'الملعون'],
      ['Eternal', 'الأبدي'],
      ['Sanguine', 'الدموي'],
      ['Mourning', 'الحزين'],
      ['Gilded', 'المذهّب'],
      ['Dread', 'الرهيب'],
      ['Midnight', 'منتصف الليل'],
      ['Apocalyptic', 'القيامي'],
    ],
    places: [
      ['Bell Tower', 'برج الأجراس'],
      ['Catacombs', 'السراديب'],
      ['Rose Gallery', 'رواق الوردة'],
      ['Torture Hall', 'قاعة التعذيب'],
      ['Frozen Spire', 'البرج المتجمد'],
      ['Bone Chapel', 'كنيسة العظام'],
      ['Blood Library', 'مكتبة الدم'],
      ['Pendulum Bridge', 'جسر البندول'],
      ['Abyss Nave', 'صحن الهاوية'],
      ['Vampire Throne', 'عرش مصاص الدماء'],
    ],
    scenarios: [
      ['The rose window shatters as midnight bells toll—survive the pendulum gauntlet to the gallery.', 'تتحطم نافذة الوردة مع دقات منتصف الليل — انجُ من ممر البندول نحو الرواق.'],
      ['Blood seals lock the catacomb gate; hunt down the skeleton knights guarding each crystal.', 'أختام الدم تغلق السراديب — طارد فرسان الهياكل الذين يحرسون كل بلورة.'],
      ['Spinning saw blades tear through the iron library—hit every hidden lever to calm the trap.', 'المناشير تمزق المكتبة الحديدية — اضرب كل الروافع المخفية لتهدئة الفخ.'],
      ['A wraith legion haunts the chapel; loot the silver relic chests before your torch fades.', 'فيلق الأطياف يسكن الكنيسة — اجمع صناديق الآثار الفضية قبل أن تنطفئ شعلتك.'],
      ['Lightning splits the tower sky as laser wards blink—time your dash across the chasm.', 'البرق يشق سماء البرج وحواجز الليزر تومض — اضبط اندفاعتك عبر الهاوية.'],
      ['The Count unleashes fire drakes above the stone ramparts; break the curse seals to weaken him.', 'يطلق الكونت تنانين النار فوق الأسوار — اكسر أختام اللعنة لإضعافه.'],
      ['Rising floor spikes chase you through the obsidian nave—reach the glowing checkpoint shrine.', 'الأشواك الصاعدة تطاردك عبر صحن السبج — صل إلى مزار الحفظ المضيء.'],
      ['Three ancient keys unlock the vampire crypt; brave the twin crushers and frost geysers.', 'ثلاثة مفاتيح تفتح سرداب مصاص الدماء — تحدَّ الكسارات وينابيع الصقيع.'],
      ['The blood moon turns the castle upside down—defeat the elite vanguard and shatter the altar.', 'القمر الدموي يقلب القلعة — اهزم الطليعة وحطم المذبح.'],
      ['Final reckoning in the Throne Room—conquer all traps and banish the Vampire Lord forever.', 'الحساب الأخير في قاعة العرش — تجاوز كل الفخاخ وانفِ سيد مصاصي الدماء للأبد.'],
    ],
    bosses: [
      { en: 'Count Vladislaus', ar: 'الكونت فلاديسلاوس', kind: 'vampire' },
      { en: 'Crypt Behemoth', ar: 'وحش السراديب', kind: 'golem' },
      { en: 'Wraith of Bells', ar: 'طيف الأجراس', kind: 'wraith' },
      { en: 'Crimson Wyvern', ar: 'تنين القرمزي', kind: 'drake' },
      { en: 'Overlord Dracula', ar: 'السيد الأعلى دراكولا', kind: 'vampire' },
    ],
    puzzles: ['seals', 'keys', 'switches', 'chests', 'slay'],
  },
};

function buildGameLevels(gameId: LegendGameId): LegendLevelSpec[] {
  const bank = GAME_BANKS[gameId];
  const isOpenWorld = gameId === 'witcher' || gameId === 'zelda';
  const levels: LegendLevelSpec[] = [];

  for (let i = 0; i < 50; i++) {
    const level = i + 1;
    const act = Math.floor(i / 10) + 1; // 1..5
    const actBiomePool = ACT_BIOMES[gameId][act - 1];
    const biome = actBiomePool[i % actBiomePool.length] ?? BIOME_ORDER[i % BIOME_ORDER.length];
    const palette = BIOME_PALETTES[biome];

    // Deterministic unique pairing across all 50 levels (gcd(10,7)=1, no duplicates!)
    const pre = bank.prefixes[i % bank.prefixes.length];
    const place = bank.places[(i * 3 + Math.floor(i / 5)) % bank.places.length];
    const scen = bank.scenarios[(i * 7 + act) % bank.scenarios.length];
    const boss = bank.bosses[(act - 1 + (i % 5 === 4 ? 1 : 0)) % bank.bosses.length];
    const pKind = bank.puzzles[(i + act) % bank.puzzles.length];

    // Scale world to HUGE 100x feel (Zelda specifically expanded 50x in area vs previous 260x260 => 1,150–1,850m span!)
    const worldLength =
      gameId === 'zelda'
        ? 1150 + Math.round((level / 50) * 700)
        : isOpenWorld
          ? 165 + Math.round((level / 50) * 95)
          : 420 + Math.round((level / 50) * 860);

    const monsterCount =
      gameId === 'zelda'
        ? Math.min(95, 36 + Math.round(level * 1.15))
        : Math.min(72, 16 + Math.round(level * 1.1));
    const trapCount =
      gameId === 'zelda'
        ? Math.min(60, 20 + Math.round(level * 0.8))
        : Math.min(64, 14 + Math.round(level * 0.95));
    const chestCount =
      gameId === 'zelda'
        ? Math.min(28, 12 + Math.floor(level / 3))
        : Math.min(18, 6 + Math.floor(level / 5));
    const checkpointCount = gameId === 'zelda' ? 6 : isOpenWorld ? 4 : Math.max(3, Math.floor(worldLength / 180));
    const movingPlatformCount = isOpenWorld ? 4 : Math.max(6, Math.floor(worldLength / 65));
    const puzzleReq = Math.min(8, 3 + Math.floor(level / 12));

    const labelMap: Record<LegendPuzzleKind, [string, string]> = {
      seals: [`Break ${puzzleReq} Rune Seals`, `اكسر ${puzzleReq} أختام رون`],
      switches: [`Flip ${puzzleReq} Trap Switches`, `فعّل ${puzzleReq} مفاتيح فخاخ`],
      chests: [`Loot ${puzzleReq} Relic Chests`, `افتح ${puzzleReq} صناديق آثار`],
      keys: [`Find ${puzzleReq} Golden Keys`, `اعثر على ${puzzleReq} مفاتيح ذهبية`],
      slay: [`Defeat ${puzzleReq} Elite Monsters`, `اهزم ${puzzleReq} وحوش نخبة`],
    };

    const difficulty = Math.min(5, Math.max(1, Math.ceil(level / 10))) as 1 | 2 | 3 | 4 | 5;
    const roman = ['I', 'II', 'III', 'IV', 'V'][act - 1];
    const bossTag = level === 50 ? ' [GRAND FINALE]' : level % 10 === 0 ? ' [ACT BOSS]' : level % 5 === 0 ? ' [ELITE]' : '';
    const bossTagAr = level === 50 ? ' [النهاية السعيدة الكبرى]' : level % 10 === 0 ? ' [زعيم الفصل]' : level % 5 === 0 ? ' [نخبة]' : '';
    const isGrandFinale = level === 50;

    const actNamesEn = [
      'Chronicle I · Awakening',
      'Chronicle II · Trial of Fire',
      'Chronicle III · Gathering Storm',
      'Chronicle IV · Shadow Ascent',
      'Chronicle V · Happy Dawn Finale',
    ];
    const actNamesAr = [
      'السِّفر الأول · اليقظة',
      'السِّفر الثاني · اختبار النار',
      'السِّفر الثالث · العاصفة المقتربة',
      'السِّفر الرابع · صعود الظلال',
      'السِّفر الخامس · فجر النهاية السعيدة',
    ];
    const gameMoralEn: Record<LegendGameId, string> = {
      mario: 'Joyful perseverance and friendship carry light across every broken bridge.',
      fighter: 'True mastery protects the weak and turns rivalry into mutual honor.',
      witcher: 'Even in the darkest night, compassion breaks curses that steel alone cannot.',
      zelda: 'Wisdom, courage, and kindness weave every story into one eternal light.',
      keep: 'Light remembers every step taken in hope until dawn returns to the world.',
    };
    const gameMoralAr: Record<LegendGameId, string> = {
      mario: 'المثابرة المبهجة والصداقة تبنيان الجسور حيث انقطع الأمل.',
      fighter: 'القوة الحقيقية تحمي الضعفاء وتحوّل التنافس إلى شرف ونبل.',
      witcher: 'حتى في أحلك الليالي، تكسر الرحمة لعنات يعجز عنها السيف وحده.',
      zelda: 'الحكمة والشجاعة واللطف تجمع كل الحكايات في نور واحد لا يغيب.',
      keep: 'النور يحفظ كل خطوة أمل حتى يبدّد الفجر عتمة القلعة إلى الأبد.',
    };

    const puzzleRiddleMap: Record<LegendPuzzleKind, [string, string]> = {
      seals: [
        `Compass Riddle: Track the ${puzzleReq} humming Rune Seals across ${palette.nameEn}; beware an ambush when the final seals crack!`,
        `لغز الفصل: تعقّب ${puzzleReq} أختام رون نابضة في ${palette.nameAr}؛ احذر كمين الحراس عند منتصف الطريق!`,
      ],
      switches: [
        `Mechanism Riddle: Strike all ${puzzleReq} Ancient Switches to silence the Citadel barrier and confront ${boss.en}.`,
        `لغز الآلية: فعّل ${puzzleReq} مفاتيح قديمة لإسقاط حاجز القلعة ومواجهة ${boss.ar}.`,
      ],
      chests: [
        `Relic Riddle: Recover ${puzzleReq} Relic Chests hidden among traps before ${boss.en} seals the exit portal.`,
        `لغز الآثار: أنقذ ${puzzleReq} صناديق آثار من بين الأفخاخ قبل أن يغلق ${boss.ar} البوابة.`,
      ],
      keys: [
        `Keystone Riddle: Collect the ${puzzleReq} Keys forged across the realm—each key awakens the next portal step.`,
        `لغز المفاتيح: اجمع ${puzzleReq} مفاتيح مبعثرة عبر المعالم لتفتح طريق الفصل التالي.`,
      ],
      slay: [
        `Trial of Valor: Topple ${puzzleReq} Elite Champions patrolling the realm to draw ${boss.en} into battle.`,
        `اختبار الشجاعة: اهزم ${puzzleReq} من أبطال النخبة لتستدرج ${boss.ar} إلى المواجهة الحاسمة.`,
      ],
    };

    const prevTitle = i > 0 ? `${bank.prefixes[(i - 1) % bank.prefixes.length][0]} ${bank.places[((i - 1) * 3 + Math.floor((i - 1) / 5)) % bank.places.length][0]}` : '';
    const prevTitleAr = i > 0 ? `${bank.places[((i - 1) * 3 + Math.floor((i - 1) / 5)) % bank.places.length][1]} ${bank.prefixes[(i - 1) % bank.prefixes.length][1]}` : '';
    const nextTitle = i < 49 ? `${bank.prefixes[(i + 1) % bank.prefixes.length][0]} ${bank.places[((i + 1) * 3 + Math.floor((i + 1) / 5)) % bank.places.length][0]}` : '';
    const nextTitleAr = i < 49 ? `${bank.places[((i + 1) * 3 + Math.floor((i + 1) / 5)) % bank.places.length][1]} ${bank.prefixes[(i + 1) % bank.prefixes.length][1]}` : '';

    levels.push({
      level,
      id: `${gameId}_lvl_${level}`,
      gameId,
      act,
      titleEn: `${pre[0]} ${place[0]}${bossTag}`,
      titleAr: `${place[1]} ${pre[1]}${bossTagAr}`,
      scenarioEn: `Act ${roman} · ${scen[0]} Guarded by ${boss.en}.`,
      scenarioAr: `الفصل ${roman} · ${scen[1]} يحرسها ${boss.ar}.`,
      biome,
      weather: palette.weather,
      puzzleGoal: {
        kind: pKind,
        required: puzzleReq,
        labelEn: labelMap[pKind][0],
        labelAr: labelMap[pKind][1],
      },
      worldLength,
      isOpenWorld,
      monsterCount,
      trapCount,
      chestCount,
      checkpointCount,
      movingPlatformCount,
      bossNameEn: boss.en,
      bossNameAr: boss.ar,
      bossKind: boss.kind,
      bossHp: 180 + level * 14 + (level % 10 === 0 ? 120 : 0),
      difficulty,
      timeLimit: 220 + Math.round(worldLength * (isOpenWorld ? 0.55 : 0.14)),
      seed: level * 7919 + gameId.charCodeAt(0) * 131 + gameId.charCodeAt(1) * 17,
      storyMoralEn: gameMoralEn[gameId],
      storyMoralAr: gameMoralAr[gameId],
      sagaActEn: actNamesEn[act - 1],
      sagaActAr: actNamesAr[act - 1],
      prevBridgeEn:
        i === 0
          ? 'The journey begins at dawn: recover the First Star Shard to awaken the unbroken trail.'
          : `Following victory at "${prevTitle}", your beacon unlocks the path into "${pre[0]} ${place[0]}".`,
      prevBridgeAr:
        i === 0
          ? 'تبدأ الرحلة مع خيوط الفجر الأولى: استعد شظية النور الأولى لتنير الطريق المتصل عبر خمسين فصلاً.'
          : `بعد انتصارك في «${prevTitleAr}»، أضاء الأثرُ المستعاد الطريق مباشرة نحو «${place[1]} ${pre[1]}».`,
      nextHookEn:
        isGrandFinale
          ? 'All 50 chapters stand united—step through the portal into lasting peace and triumph!'
          : `Next Chapter Ahead: "${nextTitle}" awaits beyond the unlocked gate.`,
      nextHookAr:
        isGrandFinale
          ? 'اكتملت الفصول الخمسون في عقد واحد — اعبر البوابة نحو الفجر السعيد والسلام الدائم!'
          : `الفصل القادم: بانتظارك خلف البوابة قصة «${nextTitleAr}».`,
      riddleHintEn: puzzleRiddleMap[pKind][0],
      riddleHintAr: puzzleRiddleMap[pKind][1],
      epilogueEn: isGrandFinale
        ? `Every trial overcome, darkness lifts forever. ${gameMoralEn[gameId]}`
        : `Shard ${level}/50 shines bright, opening the road toward "${nextTitle}".`,
      epilogueAr: isGrandFinale
        ? `بصبرك وشجاعتك انقشع الظلام للأبد وعاد الفرح إلى الديار! ${gameMoralAr[gameId]}`
        : `توهّجت شظية الفصل ${level}/50 لتفتح البوابة نحو «${nextTitleAr}».`,
      isGrandFinale,
    });
  }
  return levels;
}

function buildZelda100Levels(): LegendLevelSpec[] {
  return ZELDA_100_SCENARIOS.map((sc, i) => {
    const level = i + 1;
    const act = Math.floor(i / 20) + 1; // 5 Acts × 20 stories = 100 levels
    const palette = BIOME_PALETTES[sc.biome];
    const worldLength = 1150 + Math.round((level / 100) * 1050); // 1,150m–2,200m 50x Hyrule!
    const monsterCount = Math.min(110, 36 + Math.round(level * 0.72));
    const trapCount = Math.min(68, 20 + Math.round(level * 0.48));
    const chestCount = Math.min(34, 12 + Math.floor(level / 4));
    const puzzleReq = Math.min(9, 3 + Math.floor(level / 18));

    const labelMap: Record<LegendPuzzleKind, [string, string]> = {
      seals: [`Break ${puzzleReq} Story Seals`, `اكسر ${puzzleReq} أختام القصة`],
      switches: [`Flip ${puzzleReq} Ancient Switches`, `فعّل ${puzzleReq} مفاتيح قديمة`],
      chests: [`Rescue ${puzzleReq} Relic Chests`, `أنقذ ${puzzleReq} صناديق الكنز`],
      keys: [`Claim ${puzzleReq} Chronicle Keys`, `استعد ${puzzleReq} مفاتيح الحكاية`],
      slay: [`Defeat ${puzzleReq} Elite Foes`, `اهزم ${puzzleReq} وحوش نخبة`],
    };

    const difficulty = Math.min(5, Math.max(1, Math.ceil(level / 20))) as 1 | 2 | 3 | 4 | 5;
    const isGrandFinale = level === ZELDA_100_SCENARIOS.length;
    const bossTag = isGrandFinale
      ? ' [HAPPY ENDING FINALE]'
      : level % 25 === 0
        ? ' [CHAPTER BOSS]'
        : level % 10 === 0
          ? ' [EPIC]'
          : '';
    const bossTagAr = isGrandFinale
      ? ' [النهاية السعيدة الكبرى]'
      : level % 25 === 0
        ? ' [زعيم الملحمة]'
        : level % 10 === 0
          ? ' [ملحمة]'
          : '';

    const zeldaActsEn = [
      'Book I · Echoes of World History (1–20)',
      'Book II · Crossroads of Empires & Myth (21–40)',
      'Book III · Mythic Heroes & Pure Hearts (41–60)',
      'Book IV · Tales of Childhood & Wisdom (61–80)',
      'Book V · Convergence & Happy Dawn (81–100)',
    ];
    const zeldaActsAr = [
      'السِّفر الأول · أصداء التاريخ الإنساني (1–20)',
      'السِّفر الثاني · ملتقى الحضارات والأساطير (21–40)',
      'السِّفر الثالث · أبطال الملاحم ونقاء القلوب (41–60)',
      'السِّفر الرابع · حكايات الطفولة ونور العقل (61–80)',
      'السِّفر الخامس · اتحاد البشرية وفجر السعادة (81–100)',
    ];

    const prevSc = i > 0 ? ZELDA_100_SCENARIOS[i - 1] : null;
    const nextSc = i < ZELDA_100_SCENARIOS.length - 1 ? ZELDA_100_SCENARIOS[i + 1] : null;

    const riddleByPuzzle: Record<LegendPuzzleKind, [string, string]> = {
      seals: [
        `Story Riddle: Follow the green compass glow to break ${puzzleReq} Seals of "${sc.titleEn}". At halfway, Guardian spirits awaken to test your resolve!`,
        `لغز الحكاية: اتبع نور البوصلة الأخضر لكسر ${puzzleReq} أختام في قصة «${sc.titleAr}». عند منتصف الأختام ستشتد المطاردة!`,
      ],
      switches: [
        `Mechanism Riddle: Strike ${puzzleReq} Ancient Switches scattered from Korok Woods to Eldin Ridge—each switch illuminates part of "${sc.titleEn}".`,
        `لغز المفاتيح: فعّل ${puzzleReq} مفاتيح أثرية موزعة بين الغابة والنهر والجبل — كل مفتاح يكشف جزءاً من سر «${sc.titleAr}».`,
      ],
      chests: [
        `Relic Riddle: Rescue ${puzzleReq} Treasure Chests guarded by traps; use Sheikah Bombs (B) and your Paraglider (Space×2) across ridges.`,
        `لغز الكنوز: استعد ${puzzleReq} صناديق من وسط الفخاخ والحراس؛ استعن بالقنابل (B) والمظلة (Space×2) لعبور المرتفعات.`,
      ],
      keys: [
        `Keystone Riddle: Gather all ${puzzleReq} Story Keys of "${sc.titleEn}" to unseal the Sacred Northern Citadel against ${sc.bossNameEn}.`,
        `لغز المفاتيح المقدسة: اجمع ${puzzleReq} مفاتيح لقصة «${sc.titleAr}» لفتح بوابة القلعة الشمالية ومواجهة ${sc.bossNameAr}.`,
      ],
      slay: [
        `Trial of Courage: Vanquish ${puzzleReq} Elite Sentinels patrolling Hyrule to clear the corruption before claiming the Triforce.`,
        `اختبار الشجاعة: اهزم ${puzzleReq} من حراس النخبة لتطهير الأرض قبل صعود مزار القوة الثلاثية.`,
      ],
    };

    const prevBridgeEn = prevSc
      ? `Continuing from Ch.${prevSc.index} "${prevSc.titleEn}": guided by the lesson "${prevSc.moralEn}", Shard #${level} of the Prism of Memory awakens here.`
      : 'Saga Prologue: The Prism of Human Memory shattered into 100 glowing shards across History, Myth, Youth, and Tomorrow. Gather them in order to restore the Dawn of One Humanity.';
    const prevBridgeAr = prevSc
      ? `امتداداً للفصل ${prevSc.index} «${prevSc.titleAr}»: وبنور العبرة القائلة «${prevSc.moralAr}»، يقودك المنشور السماوي مباشرة نحو الشظية رقم ${level}.`
      : 'استهلال الملحمة الواحدة: تحطّم منشور الذاكرة الإنسانية إلى 100 شظية متصلة عبر التاريخ والأساطير وحكايات الصغار والكبار — اجمعها قصةً تلو قصة لتوحّد النور في النهاية السعيدة.';

    const nextHookEn = nextSc
      ? `Next in the Continuous Saga → Ch.${nextSc.index}: "${nextSc.titleEn}" (${nextSc.originEn}).`
      : 'Chapter 100 Complete — All 100 Shards of Humanity Reunited in Eternal Joy & Peace!';
    const nextHookAr = nextSc
      ? `ينقلك هذا الأثر مباشرة إلى الفصل ${nextSc.index}: «${nextSc.titleAr}» (${nextSc.originAr}).`
      : 'اكتملت المئة قصة في ملحمة واحدة — عاد السلام والوئام والبهجة إلى البشرية أجمع!';

    const epilogueEn = isGrandFinale
      ? 'With all 100 virtues woven back into the Golden Triforce—from Alexandria’s scholars to children’s pure hearts and future stewards—darkness dissolves forever. Peace, knowledge, and shared joy illuminate Hyrule and all humanity in an eternal Happy Ending!'
      : `Memory Shard ${level}/100 restored! Carrying "${sc.moralEn}", the golden light charts a glowing bridge toward Chapter ${nextSc!.index}: "${nextSc!.titleEn}".`;
    const epilogueAr = isGrandFinale
      ? 'باجتماع الشظايا المئة في القوة الثلاثية الذهبية — من علماء الإسكندرية وفرسان المروءة إلى براءة الطفولة وحكمة المستقبل — يذوب الظلام إلى الأبد! يعم السلام والعدل والفرح قلوب الناس في نهاية سعيدة خالدة لا تغيب شمسها!'
      : `توهّجت شظية الذاكرة ${level}/100! حاملاً حكمة «${sc.moralAr}»، يفتح النورُ طريقك نحو الفصل ${nextSc!.index}: «${nextSc!.titleAr}».`;

    return {
      level,
      id: `zelda_lvl_${level}`,
      gameId: 'zelda',
      act,
      titleEn: `${sc.titleEn}${bossTag}`,
      titleAr: `${sc.titleAr}${bossTagAr}`,
      scenarioEn: `${sc.scenarioEn} Guarded by ${sc.bossNameEn}.`,
      scenarioAr: `${sc.scenarioAr} يحرسها ${sc.bossNameAr}.`,
      biome: sc.biome,
      weather: palette.weather,
      puzzleGoal: {
        kind: sc.puzzleKind,
        required: puzzleReq,
        labelEn: labelMap[sc.puzzleKind][0],
        labelAr: labelMap[sc.puzzleKind][1],
      },
      worldLength,
      isOpenWorld: true,
      monsterCount,
      trapCount,
      chestCount,
      checkpointCount: 6,
      movingPlatformCount: 4,
      bossNameEn: sc.bossNameEn,
      bossNameAr: sc.bossNameAr,
      bossKind: sc.bossKind,
      bossHp: 190 + level * 9 + (level % 25 === 0 ? 150 : 0),
      difficulty,
      timeLimit: 240 + Math.round(worldLength * 0.45),
      seed: level * 7919 + 15991,
      storyCategory: sc.category,
      storyAudience: sc.audience,
      storyOriginEn: sc.originEn,
      storyOriginAr: sc.originAr,
      storyMoralEn: sc.moralEn,
      storyMoralAr: sc.moralAr,
      sagaActEn: zeldaActsEn[act - 1],
      sagaActAr: zeldaActsAr[act - 1],
      prevBridgeEn,
      prevBridgeAr,
      nextHookEn,
      nextHookAr,
      riddleHintEn: riddleByPuzzle[sc.puzzleKind][0],
      riddleHintAr: riddleByPuzzle[sc.puzzleKind][1],
      epilogueEn,
      epilogueAr,
      isGrandFinale,
    };
  });
}

export const LEGEND_LEVELS_BY_GAME: Record<LegendGameId, LegendLevelSpec[]> = {
  mario: buildGameLevels('mario'),
  fighter: buildGameLevels('fighter'),
  witcher: buildGameLevels('witcher'),
  zelda: buildZelda100Levels(),
  keep: buildGameLevels('keep'),
};

export function createSeededRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
