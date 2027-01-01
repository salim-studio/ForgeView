import JSZip from 'jszip';
import type {
  Studio2dGameSpec,
  Studio2dProgress,
  Studio2dScenarioTheme,
  Studio2dTuning,
} from '../types/studio2d';

const CUSTOM_KEY = 'forgeview-studio2d-custom-v1';
const OVERRIDES_KEY = 'forgeview-studio2d-overrides-v1';
const PROGRESS_KEY = 'forgeview-studio2d-progress-v1';

export const STUDIO2D_THEME_LABELS: Record<
  Studio2dScenarioTheme,
  { en: string; ar: string; color: string }
> = {
  classic: { en: 'Classic Arcade', ar: 'كلاسيكي', color: '#2563EB' },
  police: { en: 'Police & Crime', ar: 'بوليسي', color: '#1D4ED8' },
  sherlock: { en: 'Sherlockian', ar: 'تشارلوكي', color: '#78350F' },
  feudal: { en: 'Feudal Lords', ar: 'إقطاعي', color: '#991B1B' },
  scottish: { en: 'Scottish Highland', ar: 'سكوتلانياري', color: '#065F46' },
  funny: { en: 'Comedy', ar: 'مضحك', color: '#EA580C' },
  trump_satire: { en: 'Trump Satire', ar: 'ترامبي مضحك', color: '#D97706' },
  war: { en: 'War & Combat', ar: 'حربي', color: '#3F6212' },
  monsters: { en: 'Monsters', ar: 'وحوش', color: '#6D28D9' },
  superhero: { en: 'Superheroes', ar: 'أبطال خارقون', color: '#0284C7' },
  strategy: { en: 'Strategy', ar: 'استراتيجي', color: '#0F766E' },
  family: { en: 'Happy Family', ar: 'العائلة السعيدة', color: '#DB2777' },
  business: { en: 'Business & Conflict', ar: 'بزنس وصراع', color: '#334155' },
};

function makeTuning(partial: Partial<Studio2dTuning>): Studio2dTuning {
  return {
    speedMult: 1,
    enemySpeedMult: 1,
    gravityMult: 1,
    startingLives: 3,
    targetScore: 500,
    bgTop: '#0F172A',
    bgBottom: '#1E293B',
    accent: '#38BDF8',
    groundColor: '#334155',
    soundEnabled: true,
    ...partial,
  };
}

export const STUDIO2D_CATALOG: Studio2dGameSpec[] = [
  // ============ 10 FAMOUS CLASSIC 2D GAMES ============
  {
    id: 'classic_platformer',
    group: 'classic',
    theme: 'classic',
    engine: 'platformer',
    title: 'Super Jump Run',
    titleAr: 'قفز البطل الكلاسيكي',
    inspiredBy: 'Classic Platformer',
    inspiredByAr: 'ألعاب المنصات الكلاسيكية',
    tagline: 'Run, leap over gaps, stomp patrolling foes, and collect every gold coin.',
    taglineAr: 'اركض واقفز فوق الحواجز واسحق الأعداء واجمع العملات الذهبية.',
    controls: 'A/D or Arrows Move · W/Space Jump',
    controlsAr: 'A/D أو الأسهم للحركة · W/Space للقفز',
    heroIcon: 'hero',
    collectibleLabel: 'Coin',
    enemyLabel: 'Goomb',
    storyIntro: [
      {
        speaker: 'Announcer',
        speakerAr: 'المعلّق',
        line: 'World 1-1 begins! Collect golden coins and reach the target score.',
        lineAr: 'بداية العالم الأول! اجمع العملات الذهبية وتجاوز العقبات للوصول للهدف.',
      },
    ],
    plotTwistTitle: 'Bonus Stage!',
    plotTwistTitleAr: 'مرحلة المكافأة!',
    plotTwistText: 'Golden coins now sparkle faster—combo jumps double your run!',
    plotTwistTextAr: 'العملات الذهبية الآن أسرع، اقفز بدقة لمضاعفة نقاطك!',
    choices: [],
    victoryEnding: 'Course cleared! You mastered the classic jump run.',
    victoryEndingAr: 'تم إنهاء المرحلة! لقد أتقنت لعبة المنصات الكلاسيكية.',
    tuning: makeTuning({
      bgTop: '#38BDF8',
      bgBottom: '#BAE6FD',
      accent: '#F59E0B',
      groundColor: '#15803D',
      targetScore: 400,
    }),
  },
  {
    id: 'classic_maze',
    group: 'classic',
    theme: 'classic',
    engine: 'maze',
    title: 'Chomp Maze',
    titleAr: 'متاهة الكرات الصفراء',
    inspiredBy: 'Maze Arcade',
    inspiredByAr: 'ألعاب المتاهة الشهيرة',
    tagline: 'Gobble every pellet in the glowing maze while dodging four chasing phantoms.',
    taglineAr: 'التهم جميع النقاط داخل المتاهة مع تفادي الأشباح المطاردة.',
    controls: 'Arrows / WASD to steer',
    controlsAr: 'الأسهم أو WASD للتوجيه',
    heroIcon: 'chomp',
    collectibleLabel: 'Pellet',
    enemyLabel: 'Ghost',
    storyIntro: [],
    plotTwistTitle: 'Power Surge',
    plotTwistTitleAr: 'طاقة خارقة',
    plotTwistText: 'Grab the glowing corner orbs to flip the chase and eat the ghosts!',
    plotTwistTextAr: 'التقط الكرات الكبيرة في الزوايا لقلب الطاولة ومطاردة الأشباح!',
    choices: [],
    victoryEnding: 'Maze cleared! Every pellet eaten.',
    victoryEndingAr: 'تم تنظيف المتاهة بالكامل!',
    tuning: makeTuning({
      bgTop: '#020617',
      bgBottom: '#0F172A',
      accent: '#FACC15',
      groundColor: '#1D4ED8',
      targetScore: 600,
    }),
  },
  {
    id: 'classic_tetromino',
    group: 'classic',
    theme: 'classic',
    engine: 'tetromino',
    title: 'Block Cascade',
    titleAr: 'مكعبات الترتيب',
    inspiredBy: 'Falling Blocks',
    inspiredByAr: 'لعبة المكعبات المتساقطة',
    tagline: 'Rotate and stack falling shapes to clear full rows and chase high levels.',
    taglineAr: 'دوّر المكعبات المتساقطة ورتبها لإكمال الصفوف ومضاعفة النقاط.',
    controls: '←/→ Move · ↑/W Rotate · ↓ Soft Drop · Space Hard Drop',
    controlsAr: '←/→ حركة · ↑/W تدوير · ↓ تسريع · Space إسقاط فوري',
    heroIcon: 'block',
    collectibleLabel: 'Line',
    enemyLabel: 'Stack',
    storyIntro: [],
    plotTwistTitle: 'Speed Up!',
    plotTwistTitleAr: 'تسارع!',
    plotTwistText: 'Blocks fall faster as you clear lines!',
    plotTwistTextAr: 'المكعبات تهبط بسرعة أكبر مع كل صف يكتمل!',
    choices: [],
    victoryEnding: 'Cascade legend! New high score set.',
    victoryEndingAr: 'أداء أسطوري في ترتيب المكعبات!',
    tuning: makeTuning({
      bgTop: '#0F172A',
      bgBottom: '#1E1B4B',
      accent: '#38BDF8',
      groundColor: '#334155',
      startingLives: 1,
      targetScore: 500,
    }),
  },
  {
    id: 'classic_serpent',
    group: 'classic',
    theme: 'classic',
    engine: 'serpent',
    title: 'Neon Serpent',
    titleAr: 'الأفعى النيونية',
    inspiredBy: 'Classic Snake',
    inspiredByAr: 'لعبة الثعبان الكلاسيكية',
    tagline: 'Grow your glowing serpent by eating energy apples without biting your tail.',
    taglineAr: 'أطعم الأفعى لتكبر وتجمع أكبر عدد من النقاط دون الاصطدام بنفسك.',
    controls: 'Arrows / WASD to turn',
    controlsAr: 'الأسهم أو WASD للانعطاف',
    heroIcon: 'snake',
    collectibleLabel: 'Apple',
    enemyLabel: 'Wall',
    storyIntro: [],
    plotTwistTitle: 'Hyper Apples',
    plotTwistTitleAr: 'تفاح مضاعف',
    plotTwistText: 'Golden apples boost your score and length!',
    plotTwistTextAr: 'التفاح الذهبي يزيد نقاطك وسرعتك!',
    choices: [],
    victoryEnding: 'Serpent master! Smooth reflexes.',
    victoryEndingAr: 'أنت سيد الأفعى السريعة!',
    tuning: makeTuning({
      bgTop: '#052E16',
      bgBottom: '#064E3B',
      accent: '#34D399',
      groundColor: '#065F46',
      startingLives: 2,
      targetScore: 300,
    }),
  },
  {
    id: 'classic_breakout',
    group: 'classic',
    theme: 'classic',
    engine: 'breakout',
    title: 'Prism Breakout',
    titleAr: 'محطم الطوب',
    inspiredBy: 'Brick Breaker',
    inspiredByAr: 'تكسير الطوب الكلاسيكية',
    tagline: 'Bounce the energy orb off your paddle and shatter every neon brick wall.',
    taglineAr: 'وجّه الكرة بالمضرب وحطم جميع صفوف الطوب الملون.',
    controls: 'Mouse or ←/→ Move Paddle · Space Launch',
    controlsAr: 'الماوس أو ←/→ لتحريك المضرب · Space للإطلاق',
    heroIcon: 'paddle',
    collectibleLabel: 'Brick',
    enemyLabel: 'Void',
    storyIntro: [],
    plotTwistTitle: 'Combo Wall',
    plotTwistTitleAr: 'جدار الكومبو',
    plotTwistText: 'Higher bricks are worth double points!',
    plotTwistTextAr: 'الصفوف العليا تمنح نقاطاً مضاعفة!',
    choices: [],
    victoryEnding: 'Wall shattered! Perfect rebound control.',
    victoryEndingAr: 'تم تحطيم جميع الطوب بنجاح!',
    tuning: makeTuning({
      bgTop: '#1E1B4B',
      bgBottom: '#0F172A',
      accent: '#F43F5E',
      groundColor: '#312E81',
      targetScore: 450,
    }),
  },
  {
    id: 'classic_space',
    group: 'classic',
    theme: 'classic',
    engine: 'space',
    title: 'Star Defender',
    titleAr: 'مدافع الفضاء',
    inspiredBy: 'Space Invaders',
    inspiredByAr: 'غزاة الفضاء الكلاسيكية',
    tagline: 'Blast marching alien squadrons before they descend to your defense line.',
    taglineAr: 'دمّر أساطيل الفضائيين قبل أن تصل إلى خط دفاعك الأرضي.',
    controls: '←/→ Move · Space Fire',
    controlsAr: '←/→ حركة · Space إطلاق الليزر',
    heroIcon: 'ship',
    collectibleLabel: 'UFO',
    enemyLabel: 'Invader',
    storyIntro: [],
    plotTwistTitle: 'Red Fleet',
    plotTwistTitleAr: 'الأسطول الأحمر',
    plotTwistText: 'Bonus command saucers zip across the top row!',
    plotTwistTextAr: 'سفن قيادة سريعة تعبر القمة وتمنح نقاطاً كبيرة!',
    choices: [],
    victoryEnding: 'Earth saved from the alien armada!',
    victoryEndingAr: 'تم إنقاذ الأرض من غزو الفضاء!',
    tuning: makeTuning({
      bgTop: '#030712',
      bgBottom: '#111827',
      accent: '#22D3EE',
      groundColor: '#1E293B',
      targetScore: 550,
    }),
  },
  {
    id: 'classic_flappy',
    group: 'classic',
    theme: 'classic',
    engine: 'flappy',
    title: 'Sky Hopper',
    titleAr: 'الطائر القافز',
    inspiredBy: 'Tap Flyer',
    inspiredByAr: 'لعبة الطائر بين الأنابيب',
    tagline: 'Tap or press Space to glide cleanly through endless emerald sky pipes.',
    taglineAr: 'اضغط للتحليق وتجاوز الأنابيب الخضراء المتتالية دون لمسها.',
    controls: 'Space / Click / ↑ to Flap',
    controlsAr: 'Space / نقر / ↑ للتحليق',
    heroIcon: 'bird',
    collectibleLabel: 'Pipe',
    enemyLabel: 'Pipe',
    storyIntro: [],
    plotTwistTitle: 'High Wind',
    plotTwistTitleAr: 'رياح عاتية',
    plotTwistText: 'Pipe gaps tighten as your score climbs.',
    plotTwistTextAr: 'الفتحات تصبح أضيق مع ارتفاع نقاطك!',
    choices: [],
    victoryEnding: 'Sky ace! Amazing rhythm.',
    victoryEndingAr: 'طيار ماهر! توقيت مثالي.',
    tuning: makeTuning({
      bgTop: '#0EA5E9',
      bgBottom: '#E0F2FE',
      accent: '#FACC15',
      groundColor: '#16A34A',
      startingLives: 2,
      targetScore: 200,
    }),
  },
  {
    id: 'classic_pong',
    group: 'classic',
    theme: 'classic',
    engine: 'pong',
    title: 'Cyber Rally',
    titleAr: 'تنس الأركيد',
    inspiredBy: 'Classic Pong',
    inspiredByAr: 'بونغ الكلاسيكية',
    tagline: 'Out-angle the fast rival AI paddle in a crisp retro-modern table duel.',
    taglineAr: 'تغلّب على الذكاء الاصطناعي في مبارزة سريعة وممتعة.',
    controls: 'W/S or ↑/↓ or Mouse Move',
    controlsAr: 'W/S أو ↑/↓ أو حركة الماوس',
    heroIcon: 'pong',
    collectibleLabel: 'Goal',
    enemyLabel: 'Rival',
    storyIntro: [],
    plotTwistTitle: 'Turbo Ball',
    plotTwistTitleAr: 'كرة فائقة السرعة',
    plotTwistText: 'Every paddle bounce accelerates the rally!',
    plotTwistTextAr: 'كل ارتداد يزيد سرعة الكرة!',
    choices: [],
    victoryEnding: 'Match won! Crisp paddle control.',
    victoryEndingAr: 'فوز مستحق في مبارزة التنس!',
    tuning: makeTuning({
      bgTop: '#09090B',
      bgBottom: '#18181B',
      accent: '#A855F7',
      groundColor: '#27272A',
      startingLives: 5,
      targetScore: 250,
    }),
  },
  {
    id: 'classic_highway',
    group: 'classic',
    theme: 'classic',
    engine: 'highway',
    title: 'Road Hopper',
    titleAr: 'عبور الطريق السريع',
    inspiredBy: 'Classic Frogger',
    inspiredByAr: 'لعبة الضفدع وعبر الطريق',
    tagline: 'Time every hop through speeding highway traffic to reach the safe meadow.',
    taglineAr: 'توقّت قفزاتك بذكاء لعبور السيارات المسرعة والوصول إلى الضفة الآمنة.',
    controls: 'Arrows / WASD Hop',
    controlsAr: 'الأسهم أو WASD للقفز',
    heroIcon: 'frog',
    collectibleLabel: 'Safe Zone',
    enemyLabel: 'Car',
    storyIntro: [],
    plotTwistTitle: 'Rush Hour',
    plotTwistTitleAr: 'ساعة الذروة',
    plotTwistText: 'Traffic lanes double speed after each crossing!',
    plotTwistTextAr: 'تزداد سرعة السيارات مع كل عبور ناجح!',
    choices: [],
    victoryEnding: 'Safe across every lane!',
    victoryEndingAr: 'وصلت سالماً عبر كل المسارات!',
    tuning: makeTuning({
      bgTop: '#14532D',
      bgBottom: '#1F2937',
      accent: '#22C55E',
      groundColor: '#374151',
      targetScore: 400,
    }),
  },
  {
    id: 'classic_shooter2d',
    group: 'classic',
    theme: 'classic',
    engine: 'shooter2d',
    title: 'Iron Commando 2D',
    titleAr: 'مقاتل الشارع 2D',
    inspiredBy: 'Run & Gun Classic',
    inspiredByAr: 'أكشن كونترا وميتال سلاغ',
    tagline: 'Sprint, leap, and fire rapid bursts against advancing cyber troopers and drones.',
    taglineAr: 'اركض واقفز وأطلق النار بسرعة لهزيمة موجات الأعداء والطائرات.',
    controls: 'A/D Move · W/↑ Jump · Space/Click Shoot',
    controlsAr: 'A/D حركة · W/↑ قفز · Space/نقر إطلاق النار',
    heroIcon: 'commando',
    collectibleLabel: 'Medal',
    enemyLabel: 'Drone',
    storyIntro: [],
    plotTwistTitle: 'Boss Wave',
    plotTwistTitleAr: 'موجة الزعيم',
    plotTwistText: 'Armored troopers enter the field with higher point bounties!',
    plotTwistTextAr: 'جنود مدرّعون يدخلون الساحة بجوائز نقاط مضاعفة!',
    choices: [],
    victoryEnding: 'Sector secured! True run-and-gun legend.',
    victoryEndingAr: 'تم تطهير المنطقة بالكامل!',
    tuning: makeTuning({
      bgTop: '#1E293B',
      bgBottom: '#334155',
      accent: '#F97316',
      groundColor: '#475569',
      targetScore: 600,
    }),
  },

  // ============ 12 INNOVATIVE PLOT-DRIVEN STORY SCENARIOS ============
  {
    id: 'story_police',
    group: 'story',
    theme: 'police',
    engine: 'maze',
    title: 'Case 404: Midnight Precinct',
    titleAr: 'القضية 404: مركز منتصف الليل',
    inspiredBy: 'Police Crime Thriller',
    inspiredByAr: 'سيناريو بوليسي ومطاردة',
    tagline: 'Collect leaked evidence files across rainy noir blocks while dodging corrupt syndicate patrols.',
    taglineAr: 'اجمع ملفات الأدلة المسرّبة في شوارع ممطرة مع تفادي دوريات العصابة الفاسدة.',
    controls: 'Arrows / WASD Move',
    controlsAr: 'الأسهم أو WASD للتنقل',
    heroIcon: 'detective',
    collectibleLabel: 'Clue',
    enemyLabel: 'Syndicate',
    storyIntro: [
      {
        speaker: 'Capt. Nadia',
        speakerAr: 'القائدة نادية',
        line: 'A witness left 40 encrypted evidence drives across the precinct grid. Get them before the mole wipes the server.',
        lineAr: 'ترك الشاهد أدلة مشفّرة في أحياء المدينة. اجمعها قبل أن يمحوها الخائن من المركز.',
      },
      {
        speaker: 'Detective',
        speakerAr: 'المحقق',
        line: 'Sirens are off. I am going in quietly.',
        lineAr: 'أطفأت صفارات الإنذار. سأتحرك بصمت تام.',
      },
    ],
    plotTwistTitle: 'Inside Mole Revealed!',
    plotTwistTitleAr: 'كشف الخائن الداخلي!',
    plotTwistText: 'The encrypted drive carries the Police Chief’s own voice signature. Grab corner badges to flip the chase and arrest the syndicate!',
    plotTwistTextAr: 'المفاجأة: الملف يحمل بصمة صوت نائب الرئيس نفسه! اجمع الشارات الكبيرة لاعتقالهم جميعاً!',
    choices: [
      {
        label: 'Call SWAT backup (+1 life)',
        labelAr: 'طلب دعم الشرطة (+1 حياة)',
        effectText: 'An extra squad watches your flank.',
        effectTextAr: 'فرقة إضافية تؤمّن ظهرك.',
        bonusScore: 80,
        extraLives: 1,
      },
      {
        label: 'Go undercover fast (+Speed)',
        labelAr: 'تسلل سريع (+سرعة)',
        effectText: 'Move faster through rain-slick alleys.',
        effectTextAr: 'حركة أسرع داخل الأزقة الممطرة.',
        bonusScore: 120,
        speedBoost: 1.2,
      },
    ],
    victoryEnding: 'Case 404 closed! The corrupt network falls and headlines hail the Midnight Precinct.',
    victoryEndingAr: 'أُغلقت القضية 404! سقطت العصابة وتصدّر خبر العدالة الصحف.',
    tuning: makeTuning({
      bgTop: '#0B1120',
      bgBottom: '#1E293B',
      accent: '#3B82F6',
      groundColor: '#1E3A8A',
      targetScore: 550,
    }),
  },
  {
    id: 'story_sherlock',
    group: 'story',
    theme: 'sherlock',
    engine: 'platformer',
    title: 'The Baker Street Cipher',
    titleAr: 'شيفرة شارع بيكر',
    inspiredBy: 'Sherlockian Deduction',
    inspiredByAr: 'سيناريو تشارلوكي وغموض',
    tagline: 'Leap across foggy Victorian rooftops gathering brass clues before Professor Moriarty escapes.',
    taglineAr: 'اقفز فوق أسطح لندن الضبابية لجمع الأدلة النحاسية قبل هروب العقل المدبّر.',
    controls: 'A/D Move · W/Space Jump',
    controlsAr: 'A/D حركة · W/Space قفز',
    heroIcon: 'sherlock',
    collectibleLabel: 'Magnifier',
    enemyLabel: 'Spy',
    storyIntro: [
      {
        speaker: 'Holmes',
        speakerAr: 'هولمز',
        line: 'Elementary, Watson. Three chimneys emit green smoke—the cipher thief crossed the fog at 11:14.',
        lineAr: 'الأمر بديهي يا واطسون. ثلاثة مداخن تطلق دخاناً أخضر—لص الشيفرة عبر الضباب الآن.',
      },
    ],
    plotTwistTitle: 'The Twin Clock Tower',
    plotTwistTitleAr: 'برج الساعة التوأم',
    plotTwistText: 'The letter was a decoy! The true culprit is already standing at the top spire holding a pocket watch.',
    plotTwistTextAr: 'الرسالة كانت تمويهاً! الجاني الحقيقي ينتظرك قرب برج الساعة حاملاً ساعة الجيب الذهبية.',
    choices: [
      {
        label: 'Deduce shortcut (+150 score)',
        labelAr: 'استنتاج اختصار ذكي (+150 نقطة)',
        effectText: 'Predict the thief’s next rooftop leap.',
        effectTextAr: 'توقّع خطوة اللص القادمة بدقة.',
        bonusScore: 150,
      },
      {
        label: 'Bring Watson’s cane (+1 life)',
        labelAr: 'الاستعانة بواطسون (+1 حياة)',
        effectText: 'A loyal ally covers your retreat.',
        effectTextAr: 'صديق وفي يحميك في لحظة الخطر.',
        bonusScore: 60,
        extraLives: 1,
      },
    ],
    victoryEnding: 'The cipher is decoded and the Crown Jewels return safely before dawn.',
    victoryEndingAr: 'فُكّت الشيفرة وعادت الجواهر الملكية قبل بزوغ الفجر.',
    tuning: makeTuning({
      bgTop: '#292524',
      bgBottom: '#57534E',
      accent: '#F59E0B',
      groundColor: '#78350F',
      targetScore: 450,
    }),
  },
  {
    id: 'story_feudal',
    group: 'story',
    theme: 'feudal',
    engine: 'strategy2d',
    title: 'Lords of the Iron Manor',
    titleAr: 'أمراء الإقطاعية الحديدية',
    inspiredBy: 'Feudal Kingdom Conflict',
    inspiredByAr: 'سيناريو إقطاعي وصراع قلاع',
    tagline: 'Command peasants, knights, and siege rams to defend your feudal estate from rival barons.',
    taglineAr: 'قُد الفرسان ورماة السهام والمنجنيق لحماية إقطاعيتك من هجمات النبلاء المنافسين.',
    controls: '1/2/3 or Click buttons to deploy units',
    controlsAr: '1/2/3 أو اضغط الأزرار لإرسال الجنود',
    heroIcon: 'knight',
    collectibleLabel: 'Tax Gold',
    enemyLabel: 'Baron',
    storyIntro: [
      {
        speaker: 'Steward',
        speakerAr: 'وكيل القلعة',
        line: 'My Lord, the greedy Baron of Blackford refuses to share the harvest bridge. His raiders march at dusk!',
        lineAr: 'يا سيدي، بارون بلاكفورد يرفض تقاسم جسر الحصاد وجيوشه تتقدم الآن نحو بوابتنا!',
      },
    ],
    plotTwistTitle: 'The Peasant Pact',
    plotTwistTitleAr: 'ميثاق الفلاحين',
    plotTwistText: 'Cut taxes for your villagers and they rally with iron pitchforks to double your gold flow!',
    plotTwistTextAr: 'خفّف الضرائب عن الفلاحين فينضموا لجيشك بحماس وتضاعف مواردك!',
    choices: [
      {
        label: 'Lower taxes (+140 gold score)',
        labelAr: 'خفض الضرائب (+140 نقطة)',
        effectText: 'Villagers rally faster to your banner.',
        effectTextAr: 'القرويون يتطوعون للدفاع عن أرضهم.',
        bonusScore: 140,
      },
      {
        label: 'Fortify gate (+1 life)',
        labelAr: 'تحصين البوابة (+1 حياة)',
        effectText: 'Oak beams reinforce your keep.',
        effectTextAr: 'أخشاب صلبة تعزز جدران القلعة.',
        bonusScore: 50,
        extraLives: 1,
      },
    ],
    victoryEnding: 'The rival Baron signs the Iron Charter and peace returns to the manor.',
    victoryEndingAr: 'وقّع البارون معاهدة السلام وعادت الوفرة لأراضي الإقطاعية.',
    tuning: makeTuning({
      bgTop: '#450A0A',
      bgBottom: '#7F1D1D',
      accent: '#FBBF24',
      groundColor: '#3F6212',
      targetScore: 500,
    }),
  },
  {
    id: 'story_scottish',
    group: 'story',
    theme: 'scottish',
    engine: 'platformer',
    title: 'Highland Thistle Rebellion',
    titleAr: 'ثورة المرتفعات الاسكتلندية',
    inspiredBy: 'Scottish Clan Epic',
    inspiredByAr: 'سيناريو سكوتلانياري اسكتلندي',
    tagline: 'Sprint across misty tartan glens gathering clan crests while bagpipes echo across the loch.',
    taglineAr: 'اركض فوق هضاب اسكتلندا الضبابية واجمع شعارات العشائر على أنغام القرب.',
    controls: 'A/D Move · W/Space Jump',
    controlsAr: 'A/D حركة · W/Space قفز',
    heroIcon: 'highlander',
    collectibleLabel: 'Thistle',
    enemyLabel: 'Redcoat',
    storyIntro: [
      {
        speaker: 'Clan Elder',
        speakerAr: 'كبير العشيرة',
        line: 'The red banners crossed Glen Coe! Gather the five silver thistles to unite every Scottish clan.',
        lineAr: 'عبرت الجيوش وادي غلين كو! اجمع شارات الشوك الفضية لتوحيد جميع العشائر.',
      },
    ],
    plotTwistTitle: 'Call of the Bagpipes',
    plotTwistTitleAr: 'نداء مزمار القربة',
    plotTwistText: 'A rival clan surprises the enemy from the northern ridge—freedom is within reach!',
    plotTwistTextAr: 'عشيرة منافسة تفاجئ العدو من التلة الشمالية—الحرية أصبحت قريبة!',
    choices: [
      {
        label: 'Sound the bagpipes (+Speed)',
        labelAr: 'عزف القربة (+سرعة)',
        effectText: 'Highland spirit speeds your stride.',
        effectTextAr: 'روح المرتفعات تمنحك سرعة مذهلة.',
        bonusScore: 90,
        speedBoost: 1.22,
      },
      {
        label: 'Share tartan shield (+1 life)',
        labelAr: 'درع العشيرة (+1 حياة)',
        effectText: 'Extra protection across rocky cliffs.',
        effectTextAr: 'حماية إضافية فوق الصخور الوعرة.',
        bonusScore: 60,
        extraLives: 1,
      },
    ],
    victoryEnding: 'The Highlands echo with victory songs as every clan raises its banner.',
    victoryEndingAr: 'تردد صدى النصر في جبال اسكتلندا ورفعت كل العشائر راياتها.',
    tuning: makeTuning({
      bgTop: '#064E3B',
      bgBottom: '#0F766E',
      accent: '#FDE68A',
      groundColor: '#166534',
      targetScore: 450,
    }),
  },
  {
    id: 'story_funny',
    group: 'story',
    theme: 'funny',
    engine: 'highway',
    title: 'The Runaway Chef Express',
    titleAr: 'الطباخ الهارب المضحك',
    inspiredBy: 'Slapstick Comedy',
    inspiredByAr: 'سيناريو مضحك وفوضوي',
    tagline: 'Dodge runaway grocery carts, angry geese, and flying pizza scooters to deliver the wedding cake!',
    taglineAr: 'تجاوز عربات التسوق الهاربة والبط الغاضب والدراجات لتوصيل كعكة الزفاف سالمة!',
    controls: 'Arrows / WASD Hop',
    controlsAr: 'الأسهم أو WASD للقفز',
    heroIcon: 'chef',
    collectibleLabel: 'Pie',
    enemyLabel: 'Cart',
    storyIntro: [
      {
        speaker: 'Chef Luigi',
        speakerAr: 'الشيف لويجي',
        line: 'Mamma mia! My cousin put rocket roller-skates on the wedding cake! Cross the chaotic street!',
        lineAr: 'يا إلهي! ابن عمي وضع تزلجاً صاروخياً تحت كعكة الزفاف! اعبر الشارع المجنون قبل أن تسقط!',
      },
    ],
    plotTwistTitle: 'Banana Peel Parade',
    plotTwistTitleAr: 'موكب قشور الموز',
    plotTwistText: 'The Mayor accidentally ordered 400 extra pies and unleashed the town’s fastest ducks!',
    plotTwistTextAr: 'العمدة طلب 400 فطيرة بالخطأ وأطلق أسرع بط المدينة في الشارع!',
    choices: [
      {
        label: 'Extra whipped cream (+1 life)',
        labelAr: 'كريمة مخفوقة (+1 حياة)',
        effectText: 'Soft cushion when bumping a scooter.',
        effectTextAr: 'وسادة ناعمة تمتص أي صدمة مضحكة.',
        bonusScore: 70,
        extraLives: 1,
      },
      {
        label: 'Turbo ladle (+Speed)',
        labelAr: 'ملعقة التيربو (+سرعة)',
        effectText: 'Hop faster past runaway geese.',
        effectTextAr: 'اقفز أسرع أمام البط الغاضب.',
        bonusScore: 100,
        speedBoost: 1.25,
      },
    ],
    victoryEnding: 'The cake lands squarely on the bride’s table—everyone cheers and throws confetti!',
    victoryEndingAr: 'وصلت الكعكة بسلام وسط ضحك وتصفيق الجميع!',
    tuning: makeTuning({
      bgTop: '#FFEDD5',
      bgBottom: '#FED7AA',
      accent: '#EA580C',
      groundColor: '#4B5563',
      targetScore: 400,
    }),
  },
  {
    id: 'story_trump_satire',
    group: 'story',
    theme: 'trump_satire',
    engine: 'platformer',
    title: 'The Tremendous Tower Deal',
    titleAr: 'صفقة البرج العظيم المضحكة',
    inspiredBy: 'Playful Political Comedy',
    inspiredByAr: 'سيناريو ترامبي مضحك وساخر',
    tagline: 'Jump across golden skyscrapers grabbing "Tremendous Deals", dodging flying red ties and fake-news blimps!',
    taglineAr: 'اقفز فوق ناطحات سحاب ذهبية واجمع "الصفقات العظيمة" وتفادَ ربطات العنق الطائرة والكوميديا الساخرة!',
    controls: 'A/D Move · W/Space Jump',
    controlsAr: 'A/D حركة · W/Space قفز',
    heroIcon: 'tycoon',
    collectibleLabel: 'Gold Deal',
    enemyLabel: 'Memo',
    storyIntro: [
      {
        speaker: 'The Boss',
        speakerAr: 'الزعيم الذهبي',
        line: 'Look, folks, nobody builds a 2D platformer better than me. It is HUGE. Grab those golden deals—believe me!',
        lineAr: 'اسمعوني جيداً، لا أحد يبني لعبة 2D أعظم من هذه. إنها ضخمة! اجمع الصفقات الذهبية—صدّقوني!',
      },
    ],
    plotTwistTitle: 'Windy Hair Emergency!',
    plotTwistTitleAr: 'طوارئ الريح والشعر الذهبي!',
    plotTwistText: 'A giant hairdryer fan turned on at the penthouse roof! Keep jumping and shout “You’re Fired!” at incoming memos!',
    plotTwistTextAr: 'أحدهم شغّل مجفف شعر عملاق على سطح البرج! واصل القفز والتقاط العقود الذهبية وسط الضحكات!',
    choices: [
      {
        label: 'Make a HUGE deal (+200 score)',
        labelAr: 'توقيع صفقة ضخمة (+200 نقطة)',
        effectText: 'Best deal in the history of deals.',
        effectTextAr: 'أعظم صفقة في تاريخ الصفقات!',
        bonusScore: 200,
      },
      {
        label: 'Extra hairspray shield (+1 life)',
        labelAr: 'درع مثبت الشعر (+1 حياة)',
        effectText: 'Stands strong in hurricane winds.',
        effectTextAr: 'ثبات أسطوري حتى أمام العواصف.',
        bonusScore: 80,
        extraLives: 1,
      },
    ],
    victoryEnding: 'The golden ribbon is cut! Press cameras flash: “The ratings are OFF THE CHARTS!”',
    victoryEndingAr: 'تم قص الشريط الذهبي وسط فلاشات الكاميرات: "التقييمات خرافية ورائعة جداً!"',
    tuning: makeTuning({
      bgTop: '#78350F',
      bgBottom: '#B45309',
      accent: '#FACC15',
      groundColor: '#1E293B',
      targetScore: 500,
    }),
  },
  {
    id: 'story_war',
    group: 'story',
    theme: 'war',
    engine: 'shooter2d',
    title: 'Trenchline Echo 1944',
    titleAr: 'صدى الخنادق 1944',
    inspiredBy: 'World War Combat',
    inspiredByAr: 'سيناريو حربي وقتال خنادق',
    tagline: 'Hold the ridge under artillery fire, advance across barbed wire, and stop incoming assault drones.',
    taglineAr: 'دافع عن التلة وتقدم بين الخنادق وأسقط موجات العدو لإيصال رسالة فك الحصار.',
    controls: 'A/D Move · W/↑ Jump · Space/Click Shoot',
    controlsAr: 'A/D حركة · W/↑ قفز · Space/نقر إطلاق',
    heroIcon: 'soldier',
    collectibleLabel: 'Radio',
    enemyLabel: 'Trooper',
    storyIntro: [
      {
        speaker: 'Sgt. Malik',
        speakerAr: 'الرقيب مالك',
        line: 'Radio lines are cut! Fight down the trench and hold off the assault until the relief convoy arrives.',
        lineAr: 'انقطعت خطوط الاتصال! قاتل على طول الخندق حتى تصل قافلة الإمداد.',
      },
    ],
    plotTwistTitle: 'Incoming Flare!',
    plotTwistTitleAr: 'إشارة الإنقاذ!',
    plotTwistText: 'The relief convoy spotted your flare—hold the line for one last fierce wave!',
    plotTwistTextAr: 'قافلة الإنقاذ رأت الإشارة—اثبت لموجة أخيرة قبل الوصول!',
    choices: [
      {
        label: 'Field medic pack (+1 life)',
        labelAr: 'حقيبة إسعاف ميدانية (+1 حياة)',
        effectText: 'Stabilizes morale and stamina.',
        effectTextAr: 'تعزز قدرتك على الصمود.',
        bonusScore: 60,
        extraLives: 1,
      },
      {
        label: 'Double ammo belt (+120 score)',
        labelAr: 'حزام ذخيرة إضافي (+120 نقطة)',
        effectText: 'Extra firepower bonus points.',
        effectTextAr: 'قوة نارية أعلى ونقاط إضافية.',
        bonusScore: 120,
      },
    ],
    victoryEnding: 'The ridge holds! Dawn breaks as reinforcements secure the valley.',
    victoryEndingAr: 'صمد الخط الدفاعي وأشرق الفجر مع وصول الدعم!',
    tuning: makeTuning({
      bgTop: '#1A2E05',
      bgBottom: '#365314',
      accent: '#F59E0B',
      groundColor: '#292524',
      targetScore: 600,
    }),
  },
  {
    id: 'story_monsters',
    group: 'story',
    theme: 'monsters',
    engine: 'space',
    title: 'Night of the Lantern Beasts',
    titleAr: 'ليلة وحوش الفانوس',
    inspiredBy: 'Monster Invasion',
    inspiredByAr: 'سيناريو وحوش ومطاردة ليلية',
    tagline: 'Launch glowing silver bolts at descending ghosts, gargoyles, and shadow slimes before midnight strikes.',
    taglineAr: 'أطلق سهام الفضة المضيئة على الوحوش الهابطة والأشباح قبل حلول منتصف الليل.',
    controls: '←/→ Move · Space Fire Silver Bolt',
    controlsAr: '←/→ حركة · Space إطلاق الفضة',
    heroIcon: 'hunter',
    collectibleLabel: 'Soul Orb',
    enemyLabel: 'Monster',
    storyIntro: [
      {
        speaker: 'Lantern Keeper',
        speakerAr: 'حارس الفانوس',
        line: 'The eclipse cracked the valley seal. Every lantern you light weakens the Shadow King’s horde.',
        lineAr: 'كسر الخسوف ختم الوادي! كل ضربة فضية تضعف جيش ملك الظلال.',
      },
    ],
    plotTwistTitle: 'Blood Moon Rising',
    plotTwistTitleAr: 'بزوغ القمر القرمزي',
    plotTwistText: 'The Alpha Bat dives across the sky—hit it for massive soul points!',
    plotTwistTextAr: 'الوحش الأكبر يحلّق في السماء—أصبه لتحصل على نقاط ضخمة!',
    choices: [
      {
        label: 'Bless silver bolts (+120 score)',
        labelAr: 'شحن السهام الفضية (+120 نقطة)',
        effectText: 'Stronger bonus against night beasts.',
        effectTextAr: 'تأثير أقوى ضد وحوش الليل.',
        bonusScore: 120,
      },
      {
        label: 'Protective amulet (+1 life)',
        labelAr: 'تميمة الحماية (+1 حياة)',
        effectText: 'Blocks one monster ambush.',
        effectTextAr: 'تحميك من ضربة مفاجئة.',
        bonusScore: 50,
        extraLives: 1,
      },
    ],
    victoryEnding: 'The valley lanterns shine bright again and the monsters vanish into mist.',
    victoryEndingAr: 'عادت الفوانيس لتضيء الوادي واختفت الوحوش في الضباب.',
    tuning: makeTuning({
      bgTop: '#1E1B4B',
      bgBottom: '#4C1D95',
      accent: '#C084FC',
      groundColor: '#312E81',
      targetScore: 550,
    }),
  },
  {
    id: 'story_superhero',
    group: 'story',
    theme: 'superhero',
    engine: 'flappy',
    title: 'Metro Volt: Dawn Protocol',
    titleAr: 'مترو فولت: الأبطال الخارقون',
    inspiredBy: 'Superhero Rescue',
    inspiredByAr: 'سيناريو أبطال خارقين',
    tagline: 'Soar between neon skyscrapers, dodge plasma laser gates, and power up the city shield.',
    taglineAr: 'حلّق بين ناطحات السحاب المضيئة وتفادَ بوابات الليزر لإنقاذ المدينة.',
    controls: 'Space / Click / ↑ to Fly',
    controlsAr: 'Space / نقر / ↑ للتحليق',
    heroIcon: 'hero_cape',
    collectibleLabel: 'Core',
    enemyLabel: 'Barrier',
    storyIntro: [
      {
        speaker: 'Oracle',
        speakerAr: 'أوراكل',
        line: 'Dr. Static locked the skyline with plasma barriers! Fly the corridor and restore Metro City’s grid.',
        lineAr: 'دكتور ستاتيك أغلق المدينة بحواجز بلازما! حلّق بين الأبراج وأعد تشغيل شبكة الحماية.',
      },
    ],
    plotTwistTitle: 'Overcharge Mode!',
    plotTwistTitleAr: 'وضع الشحن الأقصى!',
    plotTwistText: 'The villain flipped the gravity coils—your suit shines brighter with every cleared tower!',
    plotTwistTextAr: 'الشرير قلب ملفات الجاذبية—بدلتك تزداد قوة مع كل برج تتجاوزه!',
    choices: [
      {
        label: 'Energy cape (+1 life)',
        labelAr: 'عباءة الطاقة (+1 حياة)',
        effectText: 'Absorbs one plasma graze.',
        effectTextAr: 'تمتص صدمة ليزر واحدة.',
        bonusScore: 60,
        extraLives: 1,
      },
      {
        label: 'Hyper boost (+110 score)',
        labelAr: 'دفعة خارقة (+110 نقطة)',
        effectText: 'Heroic reputation bonus.',
        effectTextAr: 'مكافأة شجاعة البطل الخارق.',
        bonusScore: 110,
      },
    ],
    victoryEnding: 'Metro City roars your name as the shield dome lights up the sky!',
    victoryEndingAr: 'هتفت المدينة باسمك وأضاءت قبة الحماية السماء!',
    tuning: makeTuning({
      bgTop: '#0369A1',
      bgBottom: '#0C4A6E',
      accent: '#38BDF8',
      groundColor: '#1E293B',
      targetScore: 220,
    }),
  },
  {
    id: 'story_strategy',
    group: 'story',
    theme: 'strategy',
    engine: 'strategy2d',
    title: 'Crown & Hex: Frontier',
    titleAr: 'التاج والجبهة: حرب الاستراتيجية',
    inspiredBy: '2D Lane Strategy',
    inspiredByAr: 'سيناريو استراتيجي وتكتيك',
    tagline: 'Balance gold income, deploy vanguard shields, ranged archers, and siege rams to break the rival citadel.',
    taglineAr: 'وازن الموارد وأرسل المشاة والرماة والمدقّات لتحطيم قلعة الخصم.',
    controls: '1/2/3 or Click buttons to deploy',
    controlsAr: '1/2/3 أو اضغط الأزرار لتجنيد القوات',
    heroIcon: 'commander',
    collectibleLabel: 'Gold',
    enemyLabel: 'Siege',
    storyIntro: [
      {
        speaker: 'General',
        speakerAr: 'القائد',
        line: 'Three roads lead to the Iron Citadel. Out-think their formations before spending your last gold coin.',
        lineAr: 'ثلاثة طرق تقود إلى القلعة. خطط لتشكيلاتك قبل إنفاق آخر قطعة ذهبية.',
      },
    ],
    plotTwistTitle: 'Mercenary Offer',
    plotTwistTitleAr: 'عرض المرتزقة',
    plotTwistText: 'A wandering artillery crew offers their banner for victory—use timing to break their front line!',
    plotTwistTextAr: 'فرقة مدفعية متنقلة تنضم لمعركتك—اضرب في اللحظة المثالية لكسر خط العدو!',
    choices: [
      {
        label: 'War chest (+150 score)',
        labelAr: 'خزينة الحرب (+150 نقطة)',
        effectText: 'Start with stronger treasury momentum.',
        effectTextAr: 'بداية قوية للخزينة والانتصار.',
        bonusScore: 150,
      },
      {
        label: 'Reinforce citadel (+1 life)',
        labelAr: 'تعزيز القلعة (+1 حياة)',
        effectText: 'Stronger base armor.',
        effectTextAr: 'دروع أقوى لقاعدتك.',
        bonusScore: 50,
        extraLives: 1,
      },
    ],
    victoryEnding: 'Checkmate! Your tactical campaign claims the entire frontier.',
    victoryEndingAr: 'كش ملك! انتصرت استراتيجيتك وسيطرت على الجبهة بالكامل.',
    tuning: makeTuning({
      bgTop: '#042F2E',
      bgBottom: '#115E59',
      accent: '#2DD4BF',
      groundColor: '#134E4A',
      targetScore: 500,
    }),
  },
  {
    id: 'story_family',
    group: 'story',
    theme: 'family',
    engine: 'breakout',
    title: 'Sunday at Sunny House',
    titleAr: 'أحد العائلة السعيدة',
    inspiredBy: 'Heartwarming Family Fun',
    inspiredByAr: 'سيناريو العائلة السعيدة',
    tagline: 'Team up with Mom, Dad, and the playful puppy to pop picnic balloons and clear clouds before sunset!',
    taglineAr: 'تعاون مع الأب والأم والكلب الصغير لتفجير بالونات النزهة وتنظيف السماء قبل الغروب!',
    controls: 'Mouse or ←/→ Move Tray · Space Launch',
    controlsAr: 'الماوس أو ←/→ لتحريك السلة · Space للبدء',
    heroIcon: 'family',
    collectibleLabel: 'Balloon',
    enemyLabel: 'Cloud',
    storyIntro: [
      {
        speaker: 'Little Sara',
        speakerAr: 'سارة الصغيرة',
        line: 'Grandma is bringing warm cinnamon cake! Let’s catch every sunny balloon and make the backyard sparkle!',
        lineAr: 'الجدة قادمة بكعكة القرفة الدافئة! لنجمع كل بالونات الشمس ونجهز الحديقة!',
      },
    ],
    plotTwistTitle: 'Puppy Surprise!',
    plotTwistTitleAr: 'مفاجأة الجرو الصغير!',
    plotTwistText: 'Biscuit the puppy hid golden heart stickers inside the top rainbow row!',
    plotTwistTextAr: 'الجرو خبّأ ملصقات القلوب الذهبية في الصف العلوي الملوّن!',
    choices: [
      {
        label: 'Grandma’s hug (+1 life)',
        labelAr: 'حضن الجدة (+1 حياة)',
        effectText: 'Warmth and extra chances for everyone.',
        effectTextAr: 'دفء العائلة وفرصة لعب إضافية.',
        bonusScore: 80,
        extraLives: 1,
      },
      {
        label: 'Lemonade boost (+120 score)',
        labelAr: 'عصير الليمون (+120 نقطة)',
        effectText: 'Sunny mood doubles picnic joy.',
        effectTextAr: 'طاقة سعيدة ومضاعفة نقاط النزهة.',
        bonusScore: 120,
      },
    ],
    victoryEnding: 'Group hug under fairy lights—the happiest Sunday in town!',
    victoryEndingAr: 'صورة عائلية دافئة تحت أضواء الحديقة—أسعد عطلة على الإطلاق!',
    tuning: makeTuning({
      bgTop: '#831843',
      bgBottom: '#BE185D',
      accent: '#F9A8D4',
      groundColor: '#9D174D',
      targetScore: 420,
    }),
  },
  {
    id: 'story_business',
    group: 'story',
    theme: 'business',
    engine: 'pong',
    title: 'Boardroom Titan: Hostile Bid',
    titleAr: 'صراع رجال الأعمال والصفقات',
    inspiredBy: 'Corporate Rivalry',
    inspiredByAr: 'سيناريو بزنس وشركات وصراع',
    tagline: 'Out-negotiate a ruthless rival CEO in a high-stakes market rally for control of the skyline!',
    taglineAr: 'تفاوض بذكاء وهزم المدير التنفيذي المنافس في سباق شرس للاستحواذ على السوق!',
    controls: 'W/S or ↑/↓ or Mouse Move',
    controlsAr: 'W/S أو ↑/↓ أو حركة الماوس',
    heroIcon: 'ceo',
    collectibleLabel: 'Stock',
    enemyLabel: 'Rival CEO',
    storyIntro: [
      {
        speaker: 'Board Chair',
        speakerAr: 'رئيس مجلس الإدارة',
        line: 'At 4:00 PM the bell rings. Whoever wins the market rally claims 51% controlling shares.',
        lineAr: 'في الساعة الرابعة يُقرع الجرس. من يكسب جولة السوق يحصل على حصة الأغلبية!',
      },
    ],
    plotTwistTitle: 'Hostile Takeover Twist!',
    plotTwistTitleAr: 'مفاجأة الاستحواذ العدائي!',
    plotTwistText: 'The rival CEO leaked a rumor—each rally bounce now moves millions in stock value!',
    plotTwistTextAr: 'المنافس سرّب إشاعة مفاجئة—كل ارتداد الآن يغيّر قيمة الأسهم بالملايين!',
    choices: [
      {
        label: 'Investor backing (+120 score)',
        labelAr: 'دعم المستثمرين (+120 نقطة)',
        effectText: 'Strong capital advantage from turn one.',
        effectTextAr: 'تفوّق مالي قوي منذ بداية الجلسة.',
        bonusScore: 120,
      },
      {
        label: 'Legal shield (+1 life)',
        labelAr: 'درع قانوني (+1 حياة)',
        effectText: 'Survive one surprise audit.',
        effectTextAr: 'تجاوز ضربة سوق مفاجئة بسلام.',
        bonusScore: 60,
        extraLives: 1,
      },
    ],
    victoryEnding: 'The closing bell sounds—you ring in as the new Chairman of the skyline!',
    victoryEndingAr: 'دقّ جرس الإغلاق—أنت الآن رئيس مجلس الإدارة الجديد!',
    tuning: makeTuning({
      bgTop: '#0F172A',
      bgBottom: '#1E293B',
      accent: '#10B981',
      groundColor: '#334155',
      startingLives: 5,
      targetScore: 250,
    }),
  },
];

export function loadStudio2dProgress(): Studio2dProgress {
  if (typeof window === 'undefined') return { bestScores: {}, completedIds: [], totalPlays: 0 };
  try {
    const raw = window.localStorage.getItem(PROGRESS_KEY);
    if (raw) {
      const p = JSON.parse(raw) as Partial<Studio2dProgress>;
      return {
        bestScores: p.bestScores ?? {},
        completedIds: Array.isArray(p.completedIds) ? p.completedIds : [],
        totalPlays: typeof p.totalPlays === 'number' ? p.totalPlays : 0,
      };
    }
  } catch {
    // Ignore storage issues
  }
  return { bestScores: {}, completedIds: [], totalPlays: 0 };
}

export function saveStudio2dProgress(next: Studio2dProgress): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(PROGRESS_KEY, JSON.stringify(next));
  } catch {
    // Ignore quota issues
  }
}

export function loadStudio2dCustomGames(): Studio2dGameSpec[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(CUSTOM_KEY);
    if (raw) {
      const arr = JSON.parse(raw);
      return Array.isArray(arr) ? (arr as Studio2dGameSpec[]) : [];
    }
  } catch {
    // Ignore
  }
  return [];
}

export function saveStudio2dCustomGames(games: Studio2dGameSpec[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(CUSTOM_KEY, JSON.stringify(games));
  } catch {
    // Ignore
  }
}

export function loadStudio2dOverrides(): Record<string, Partial<Studio2dGameSpec>> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(OVERRIDES_KEY);
    if (raw) {
      return (JSON.parse(raw) as Record<string, Partial<Studio2dGameSpec>>) ?? {};
    }
  } catch {
    // Ignore
  }
  return {};
}

export function saveStudio2dOverrides(overrides: Record<string, Partial<Studio2dGameSpec>>): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(OVERRIDES_KEY, JSON.stringify(overrides));
  } catch {
    // Ignore
  }
}

export async function downloadStudio2dGameBundle(game: Studio2dGameSpec): Promise<string> {
  const zip = new JSZip();
  zip.file('game-spec.json', JSON.stringify(game, null, 2));
  zip.file(
    'README.md',
    `# ${game.title} (${game.titleAr})\n\n` +
      `- Engine: ${game.engine}\n` +
      `- Theme: ${game.theme}\n` +
      `- Controls: ${game.controls}\n` +
      `- Target Score: ${game.tuning.targetScore}\n\n` +
      `## Plot Twist\n${game.plotTwistTitle}: ${game.plotTwistText}\n\n` +
      `## Ending\n${game.victoryEnding}\n`
  );
  zip.file(
    'story-card.html',
    `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"/><title>${game.title}</title>` +
      `<style>body{margin:0;font-family:system-ui,sans-serif;background:${game.tuning.bgTop};color:#f8fafc;padding:40px}` +
      `.box{max-width:720px;margin:0 auto;background:rgba(15,23,42,.82);padding:28px;border-radius:16px;border:2px solid ${game.tuning.accent}}` +
      `h1{margin:0 0 8px}p{line-height:1.6;color:#e2e8f0}</style></head><body>` +
      `<div class="box"><h1>${game.title}</h1><p>${game.tagline}</p>` +
      `<h3>Plot Twist: ${game.plotTwistTitle}</h3><p>${game.plotTwistText}</p>` +
      `<h3>Ending</h3><p>${game.victoryEnding}</p><p><small>Controls: ${game.controls}</small></p></div></body></html>`
  );
  const safeName = game.id.replace(/[^a-z0-9_-]/gi, '_');
  const filename = `${safeName}-2d-studio.zip`;
  const blob = await zip.generateAsync({ type: 'blob' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1200);
  return filename;
}
