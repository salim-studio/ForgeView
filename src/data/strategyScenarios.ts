import {
  CinematicScene,
  DifficultyTier,
  StrategyGameTemplate,
  StrategyLevelSpec,
  StrategyScenario,
  StrategyScenarioAct,
} from '../types/strategy';

type BaseScenario = Omit<StrategyScenario, 'openingScenes' | 'twistScene' | 'victoryScene'>;

export interface DifficultyConfig {
  id: DifficultyTier;
  label: string;
  labelAr: string;
  enemyMult: number;
  timerMult: number;
  scoreMult: number;
  aiTempoMult: number;
  desc: string;
  descAr: string;
}

export const DIFFICULTY_CONFIGS: Record<DifficultyTier, DifficultyConfig> = {
  normal: {
    id: 'normal',
    label: 'Hard Siege',
    labelAr: 'ملحمي',
    enemyMult: 1.28,
    timerMult: 1.0,
    scoreMult: 1.2,
    aiTempoMult: 1.15,
    desc: 'Longer multi-wave siege · tougher fortresses & smart ambushes',
    descAr: 'حصار أطول بموجات متعددة · قلاع أقوى وكمائن ذكية',
  },
  hard: {
    id: 'hard',
    label: 'Warlord',
    labelAr: 'شاق جداً',
    enemyMult: 1.65,
    timerMult: 0.92,
    scoreMult: 1.75,
    aiTempoMult: 1.38,
    desc: '+65% enemy strength · extra waves · relentless counter-raids',
    descAr: 'قوة الأعداء +65% · موجات إضافية · هجمات مضادة شرسة',
  },
  nightmare: {
    id: 'nightmare',
    label: 'Cataclysm',
    labelAr: 'مستحيل',
    enemyMult: 2.15,
    timerMult: 0.85,
    scoreMult: 2.6,
    aiTempoMult: 1.65,
    desc: '+115% brutal legion · extended war · massive score bonus',
    descAr: 'جيش وحشي +115% · حرب طويلة · نقاط أسطورية مضاعفة',
  },
};

export function applyDifficultyToLevel(
  level: StrategyLevelSpec,
  tier: DifficultyTier
): StrategyLevelSpec {
  const cfg = DIFFICULTY_CONFIGS[tier];
  const extraWaves = tier === 'nightmare' ? 6 : tier === 'hard' ? 4 : 3;
  const extraTurns = tier === 'nightmare' ? 24 : tier === 'hard' ? 18 : 14;
  const countMult = tier === 'nightmare' ? 2.2 : tier === 'hard' ? 1.85 : 1.55;
  return {
    ...level,
    difficultyMult: Number((level.difficultyMult * cfg.enemyMult).toFixed(2)),
    enemyCount: Math.round(level.enemyCount * countMult),
    waves: level.waves + extraWaves,
    targetTurns: level.targetTurns + extraTurns,
    difficultyLabel: `${level.difficultyLabel} · ${cfg.label}`,
    difficultyLabelAr: `${level.difficultyLabelAr} · ${cfg.labelAr}`,
    music: {
      ...level.music,
      bpm: Math.min(185, level.music.bpm + (tier === 'nightmare' ? 18 : tier === 'hard' ? 10 : 4)),
    },
  };
}

function defaultActs(
  faction: string,
  factionAr: string,
  rival: string,
  rivalAr: string,
  hook: string,
  hookAr: string
): [StrategyScenarioAct, StrategyScenarioAct, StrategyScenarioAct] {
  return [
    {
      actNumber: 1,
      title: 'Act I · First Blood',
      titleAr: 'الفصل الأول · شرارة الصراع',
      rangeLabel: 'Levels 1–3',
      rangeLabelAr: 'المستويات 1–3',
      briefing: `${hook} ${rival} probes your outer defenses.`,
      briefingAr: `${hookAr} يختبر ${rivalAr} خطوطك الأولى.`,
    },
    {
      actNumber: 2,
      title: 'Act II · Siege & Betrayal',
      titleAr: 'الفصل الثاني · الحصار والخيانة',
      rangeLabel: 'Levels 4–7',
      rangeLabelAr: 'المستويات 4–7',
      briefing: `Cut off from supplies, ${faction} faces ambush waves and relentless siege horns.`,
      briefingAr: `تحت انقطاع الإمدادات، تواجه ${factionAr} كمائن مفاجئة وأبواق حصار متواصلة.`,
    },
    {
      actNumber: 3,
      title: 'Act III · Final Reckoning',
      titleAr: 'الفصل الثالث · المعركة الفاصلة',
      rangeLabel: 'Levels 8–10',
      rangeLabelAr: 'المستويات 8–10',
      briefing: `Only total victory inside ${rival}'s stronghold will save the realm from ruin.`,
      briefingAr: `لا خلاص إلا باقتحام معقل ${rivalAr} وإنهاء هذا الصراع إلى الأبد.`,
    },
  ];
}

const SCENARIO_BY_GAME_ID: Record<string, BaseScenario> = {
  // ===== CLASH-STYLE CLAN RAIDS =====
  'coc-clash-of-realms': {
    hook: 'The Blood-Horn Clan shattered the peace treaty and raided your granaries at dawn.',
    hookAr: 'خرقت عشيرة القرن الدموي معاهدة السلام وأغارت على مخازنك عند الفجر.',
    objective: 'Crush the enemy Town Hall before the counter-raid burns your banners.',
    objectiveAr: 'دمّر دار بلدية العدو قبل أن تحرق التعزيزات المضادة راياتك.',
    rivalName: 'Warlord Draven',
    rivalNameAr: 'سيد الحرب درافن',
    rivalTitle: 'Chieftain of the Iron Horn',
    rivalTitleAr: 'زعيم القرن الحديدي',
    rivalTaunt: 'Your stone walls will crumble before my dragons finish breathing!',
    rivalTauntAr: 'ستتهاوى أسوارك الحجرية قبل أن تنتهي تنانيني من زفيرها!',
    midTwist: 'Horn of Ambush! Hidden clan warriors burst out of the Town Hall vault!',
    midTwistAr: 'بوق الكمين! خرج محاربو العشيرة المختبئون من داخل القلعة لمطاردتك!',
    climaxPrompt: 'The citadel burns — finish the keep before reinforcements arrive!',
    climaxPromptAr: 'القلعة تحترق — وجّه الضربة القاضية قبل وصول جيش الدعم!',
    tensionTheme: 'betrayal',
    acts: defaultActs(
      'Sunlit Clan',
      'عشيرة الشمس',
      'Warlord Draven',
      'سيد الحرب درافن',
      'The Blood-Horn Clan shattered the peace treaty at dawn.',
      'خرقت عشيرة القرن الدموي معاهدة السلام عند الفجر.'
    ),
    dilemma: {
      title: 'Town Hall Vault Breached',
      titleAr: 'اختراق خزينة القلعة',
      prompt: 'The enemy horn sounds! Will you unleash dark elixir fury or fortify your troops?',
      promptAr: 'دوى بوق العدو! هل تطلق غضب الإكسير المظلم أم تحصّن صفوفك؟',
      choiceA: {
        id: 'a',
        label: 'Overcharge Rage Elixir',
        labelAr: 'شحن الإكسير الغاضب',
        effectLabel: '+160 Elixir & Instant Dragon Strike',
        effectLabelAr: '+160 إكسير وهجوم تنين فوري',
        riskTag: 'aggressive',
      },
      choiceB: {
        id: 'b',
        label: 'Hold Shield Line',
        labelAr: 'تثبيت خط الدروع',
        effectLabel: '+200s Raid Clock & Heal All Troops',
        effectLabelAr: '+200 ثانية إضافية وشفاء جميع القوات',
        riskTag: 'defensive',
      },
    },
  },
  'coc-cyber-citadel': {
    hook: 'A rogue syndicate hijacked your orbital defense relay and locked down the sector.',
    hookAr: 'سيطرت نقابة متمردة على مُرحّل الدفاع المداري وفرضت حصاراً على القطاع.',
    objective: 'Breach the rival core citadel before the EMP counter-strike triggers.',
    objectiveAr: 'اخترق نواة الحصن المنافس قبل إطلاق النبضة الكهرومغناطيسية المضادة.',
    rivalName: 'Archon Vex',
    rivalNameAr: 'أركون فيكس',
    rivalTitle: 'Overseer of the Obsidian Grid',
    rivalTitleAr: 'مشرف شبكة الأوبسيديان',
    rivalTaunt: 'Every turret you deploy only feeds my kill-grid data.',
    rivalTauntAr: 'كل برج تنشره يغذي بيانات شبكة القتل الخاصة بي.',
    midTwist: 'Security Override! Autonomous strike drones deploy from the Citadel core!',
    midTwistAr: 'تجاوز أمني! انطلقت طائرات قتالية مستقلة من نواة الحصن!',
    climaxPrompt: 'Core shields are failing — overwhelm the reactor now!',
    climaxPromptAr: 'دروع النواة تنهار — اسحق المفاعل الآن!',
    tensionTheme: 'survival',
    acts: defaultActs(
      'Aegis Grid',
      'شبكة إيجيس',
      'Archon Vex',
      'أركون فيكس',
      'A rogue syndicate hijacked your defense relay.',
      'سيطرت نقابة متمردة على شبكة دفاعك.'
    ),
    dilemma: {
      title: 'Firewall Surge Detected',
      titleAr: 'رصد موجة اختراق مضادة',
      prompt: 'Rival countermeasures are charging. Choose your tactical override:',
      promptAr: 'الدفاعات المضادة تشحن الآن. اختر قرارك التكتيكي:',
      choiceA: {
        id: 'a',
        label: 'Inject Overload Pulse',
        labelAr: 'حقن نبضة طاقة',
        effectLabel: '+160 Elixir & Air Strike Spawn',
        effectLabelAr: '+160 طاقة وإسقاط جوي فوري',
        riskTag: 'aggressive',
      },
      choiceB: {
        id: 'b',
        label: 'Extend Clock & Repair',
        labelAr: 'تمديد الوقت وإصلاح',
        effectLabel: '+200s Timer & Restore Squad HP',
        effectLabelAr: '+200 ثانية واستعادة صحة الفرقة',
        riskTag: 'defensive',
      },
    },
  },
  'coc-desert-sultanate': {
    hook: 'Dune raiders poisoned the outer wells and marched under a blood-red sandstorm.',
    hookAr: 'سمّم غزاة الكثبان الآبار الخارجية وتقدموا تحت عاصفة رملية حمراء.',
    objective: 'Reclaim the Oasis citadel and shatter the Dune Warlord’s war chest.',
    objectiveAr: 'استعد قلعة الواحة وحطّم خزينة حرب سيد الكثبان.',
    rivalName: 'Malik Al-Ashbah',
    rivalNameAr: 'مالك الأشباح',
    rivalTitle: 'Lord of the Crimson Dunes',
    rivalTitleAr: 'سيد الكثبان القرمزية',
    rivalTaunt: 'The desert swallows kings, Sultan. Today it remembers your name.',
    rivalTauntAr: 'الصحراء تبتلع الملوك أيها السلطان، واليوم جاء دورك.',
    midTwist: 'Sandstorm Ambush! Desert riders pour from hidden cistern gates!',
    midTwistAr: 'كمين العاصفة! انطلق فرسان الصحراء من البوابات المخفية!',
    climaxPrompt: 'The oasis banners waver — strike the golden palace!',
    climaxPromptAr: 'رايات الواحة تهتز — اقتحم القصر الذهبي!',
    tensionTheme: 'relic',
    acts: defaultActs(
      'Golden Crescent',
      'الهلال الذهبي',
      'Malik Al-Ashbah',
      'مالك الأشباح',
      'Dune raiders struck beneath a blood-red storm.',
      'هاجم غزاة الكثبان تحت عاصفة رملية دموية.'
    ),
    dilemma: {
      title: 'Sandstorm Splits the Front',
      titleAr: 'العاصفة تشق الجبهة',
      prompt: 'Visibility drops across the dunes. How does your sultanate respond?',
      promptAr: 'انعدمت الرؤية فوق الكثبان. كيف تتصرف؟',
      choiceA: {
        id: 'a',
        label: 'Sound the Fire Charge',
        labelAr: 'إطلاق هجوم النار',
        effectLabel: '+160 Elixir & Ember Dragon',
        effectLabelAr: '+160 إكسير واستدعاء تنين النار',
        riskTag: 'aggressive',
      },
      choiceB: {
        id: 'b',
        label: 'Shelter & Rally Guards',
        labelAr: 'إعادة التجمع والتحصين',
        effectLabel: '+200s Timer & Full Army Heal',
        effectLabelAr: '+200 ثانية وشفاء كامل للجيش',
        riskTag: 'defensive',
      },
    },
  },

  // ===== TOWER DEFENSE =====
  'td-medieval-keep': {
    hook: 'Traitors unbarred the valley gate. A dark horde races straight for the Crown Keep.',
    hookAr: 'فتح الخونة بوابة الوادي، وجحافل الظلام تندفع نحو قلعة التاج.',
    objective: 'Seal the mountain pass and survive every siege wave including the Warlord.',
    objectiveAr: 'أغلق ممر الجبل واصمد أمام جميع موجات الحصار حتى سقوط سيد الحرب.',
    rivalName: 'Duke Malakor',
    rivalNameAr: 'الدوق مالاكور',
    rivalTitle: 'The Siege Breaker',
    rivalTitleAr: 'محطّم الحصون',
    rivalTaunt: 'Your archers tremble behind brittle stone. Open the keep or burn inside it!',
    rivalTauntAr: 'رماتك يرتجفون خلف حجارة هشة. افتح القلعة أو احترق داخلها!',
    midTwist: 'Forced March! Malakor sounds the war horn — fast raiders rush the road!',
    midTwistAr: 'زحف مسعور! نفخ مالاكور بوق الحرب واندفعت فرق سريعة على الطريق!',
    climaxPrompt: 'The Warlord marches under dark banners — shatter his armor!',
    climaxPromptAr: 'سيد الحرب يتقدم براياته السوداء — اكسر درعه الآن!',
    tensionTheme: 'siege',
    acts: defaultActs(
      'Iron Crown',
      'التاج الحديدي',
      'Duke Malakor',
      'الدوق مالاكور',
      'Traitors unbarred the valley gate at midnight.',
      'فتح الخونة بوابة الوادي عند منتصف الليل.'
    ),
    dilemma: {
      title: 'The Outer Gate Cracks',
      titleAr: 'تصدّع البوابة الخارجية',
      prompt: 'Siege rams batter the valley road! Choose your emergency command:',
      promptAr: 'كباش الحصار تدق طريق الوادي! اتخذ قرارك الطارئ:',
      choiceA: {
        id: 'a',
        label: 'Emergency Mortar Salvo',
        labelAr: 'قصف مدفعي طارئ',
        effectLabel: '+90 Gold & Heavy Blast on All Foes',
        effectLabelAr: '+90 ذهب وقصف يشمل كل الأعداء',
        riskTag: 'aggressive',
      },
      choiceB: {
        id: 'b',
        label: 'Arcane Frost Seal',
        labelAr: 'ختم الجليد السحري',
        effectLabel: '+4 Lives & Deep Freeze All Foes',
        effectLabelAr: '+4 أرواح وتجميد شامل لكل الأعداء',
        riskTag: 'defensive',
      },
    },
  },
  'td-neon-firewall': {
    hook: 'A worm payload broke past outer encryption and races toward the main vault.',
    hookAr: 'اخترقت دودة برمجية جدار التشفير الخارجي وتتسابق نحو الخزينة الرئيسية.',
    objective: 'Purge all corrupted waves before your shield integrity hits zero.',
    objectiveAr: 'اقضِ على جميع الموجات المصابة قبل نفاد سلامة الدرع.',
    rivalName: 'Cipher Ghost',
    rivalNameAr: 'شبح الشيفرة',
    rivalTitle: 'Zero-Day Architect',
    rivalTitleAr: 'مهندس اليوم الصفر',
    rivalTaunt: 'Your firewall predicts the past. My swarm rewrites the future.',
    rivalTauntAr: 'جدار حمايتك يتوقع الماضي، أما أسرابي فتعيد كتابة المستقبل.',
    midTwist: 'Packet Flood! Encrypted sprinters & repair bots breach the lane!',
    midTwistAr: 'فيضان هجمات! حزم سريعة ووحدات ترميم تقتحم المسار!',
    climaxPrompt: 'Zero-Day Worm detected — focus fire immediately!',
    climaxPromptAr: 'رُصدت دودة اليوم الصفر — ركّز النيران فوراً!',
    tensionTheme: 'survival',
    acts: defaultActs(
      'NetSec Core',
      'نواة الحماية',
      'Cipher Ghost',
      'شبح الشيفرة',
      'A zero-day worm penetrated your outer perimeter.',
      'اخترقت دودة اليوم الصفر خط الدفاع الأول.'
    ),
    dilemma: {
      title: 'Zero-Day Escalation',
      titleAr: 'تصعيد اليوم الصفر',
      prompt: 'The hostiles mutated their attack signature. Choose a counter-protocol:',
      promptAr: 'عدّل المهاجمون بصمة الهجوم. اختر البروتوكول المضاد:',
      choiceA: {
        id: 'a',
        label: 'Overclock Purge Beam',
        labelAr: 'شعاع التطهير الفائق',
        effectLabel: '+90 Gold & Damage All Hostiles',
        effectLabelAr: '+90 ذهب وإلحاق ضرر بالجميع',
        riskTag: 'aggressive',
      },
      choiceB: {
        id: 'b',
        label: 'Restore Backup Shield',
        labelAr: 'استعادة الدرع الاحتياطي',
        effectLabel: '+4 Lives & Freeze All Hostiles',
        effectLabelAr: '+4 أرواح وتجميد شامل للمهاجمين',
        riskTag: 'defensive',
      },
    },
  },

  // ===== GRID TACTICS =====
  'gt-imperial-front': {
    hook: 'Your vanguard squad is cut off behind enemy trenches with no extraction in sight.',
    hookAr: 'حوصرت فرقة الطليعة خلف خنادق العدو دون أي دعم جوي.',
    objective: 'Eliminate the enemy command squad before the turn limit expires.',
    objectiveAr: 'اقضِ على فرقة قيادة العدو قبل انتهاء عدد الأدوار المسموح.',
    rivalName: 'Marshal Korr',
    rivalNameAr: 'المارشال كور',
    rivalTitle: 'Iron Trench Commander',
    rivalTitleAr: 'قائد الخنادق الحديدية',
    rivalTaunt: 'Every step you take puts your flank in my sniper’s crosshairs.',
    rivalTauntAr: 'كل خطوة تخطوها تضع خاصرتك أمام فوهة قناصي.',
    midTwist: 'Flanking Alarm! Enemy ambush reinforcements rush the courtyard!',
    midTwistAr: 'إنذار التفاف! دخلت تعزيزات العدو من خاصرة الساحة!',
    climaxPrompt: 'Only the stubborn survive — break their command line now!',
    climaxPromptAr: 'لا ينجو إلا الأشد صموداً — اكسر خط قيادتهم الآن!',
    tensionTheme: 'survival',
    acts: defaultActs(
      'Vanguard Corps',
      'فيلق الطليعة',
      'Marshal Korr',
      'المارشال كور',
      'Your vanguard was encircled behind enemy trenches.',
      'طُوّقت طليعتك خلف خنادق العدو.'
    ),
    dilemma: {
      title: 'Ambush in the Courtyard',
      titleAr: 'كمين في وسط الساحة',
      prompt: 'Rival sharpshooters lock onto your position. Give your squad an order:',
      promptAr: 'قناصة العدو يرصدون موقعك. أصدر أمرك للفرقة:',
      choiceA: {
        id: 'a',
        label: 'Bayonet Fury Charge',
        labelAr: 'هجوم الغضب الخاطف',
        effectLabel: '+14 ATK All Allies & Hit Nearest Foe',
        effectLabelAr: '+14 هجوم لكل الحلفاء وضربة لأقرب عدو',
        riskTag: 'aggressive',
      },
      choiceB: {
        id: 'b',
        label: 'Moonwell Field Medic',
        labelAr: 'إنعاش نبع القمر',
        effectLabel: '+38 HP All Allies & +2 Extra Turns',
        effectLabelAr: '+38 صحة لكل الحلفاء و+2 أدوار إضافية',
        riskTag: 'defensive',
      },
    },
  },

  // ===== EMPIRE BUILDER =====
  'eb-crown-chronicles': {
    hook: 'The old king died without an heir. Noble conspirators threaten civil war.',
    hookAr: 'توفي الملك دون وريث، والنبلاء المتآمرون يشعلون فتيل الحرب الأهلية.',
    objective: 'Keep Treasury, Harvest, Army, and Morale alive through the rebellion.',
    objectiveAr: 'حافظ على الخزينة والغذاء والجيش والمعنويات فوق الصفر حتى إخماد التمرد.',
    rivalName: 'Duke Valerius',
    rivalNameAr: 'الدوق فاليريوس',
    rivalTitle: 'The Usurper Regent',
    rivalTitleAr: 'الوصي المغتصب',
    rivalTaunt: 'A starving crown lasts one winter. Give me the throne and spare your people.',
    rivalTauntAr: 'تاج جائع لا يصمد شتاءً واحداً. سلّمني العرش لئلا يحترق شعبك.',
    midTwist: 'Court Conspiracy! Spies burn a granary and bribe border captains!',
    midTwistAr: 'مؤامرة في البلاط! أحرق الجواسيس مخزناً للحبوب ورشوا قادة الحدود!',
    climaxPrompt: 'The final winter begins — one misstep ends the dynasty!',
    climaxPromptAr: 'بدأ الشتاء الفاصل — أي خطأ واحد يسقط السلالة!',
    tensionTheme: 'uprising',
    acts: defaultActs(
      'Golden Realm',
      'المملكة الذهبية',
      'Duke Valerius',
      'الدوق فاليريوس',
      'Conspirators threaten civil war after the king’s death.',
      'المتآمرون يشعلون فتيل الحرب الأهلية بعد رحيل الملك.'
    ),
    dilemma: {
      title: 'Midnight Coup Whispered',
      titleAr: 'وشاية انقلاب منتصف الليل',
      prompt: 'Guards catch Duke Valerius’s envoy bribing the garrison. Decide the royal decree:',
      promptAr: 'ألقى الحرس القبض على مبعوث الدوق وهو يرشو الحامية. أصدر مرسومك:',
      choiceA: {
        id: 'a',
        label: 'Seize Rebel Gold',
        labelAr: 'مصادرة ذهب المتمردين',
        effectLabel: '+26 Gold · +14 Army · -12 Morale',
        effectLabelAr: '+26 ذهب · +14 جيش · -12 معنويات',
        riskTag: 'aggressive',
      },
      choiceB: {
        id: 'b',
        label: 'Public Pardon & Feast',
        labelAr: 'عفو عام ووليمة للشعب',
        effectLabel: '+28 Morale · +16 Food · -10 Gold',
        effectLabelAr: '+28 معنويات · +16 غذاء · -10 ذهب',
        riskTag: 'defensive',
      },
    },
  },

  // ===== SIEGE COMMAND =====
  'sc-viking-fjord': {
    hook: 'Ice longships breached the fjord chains as blizzard horns echo across the cliffs.',
    hookAr: 'اخترقت السفن الجليدية سلاسل المضيق ودوت أبواق العاصفة فوق الجروف.',
    objective: 'Crush the Iron Jarl’s citadel before the northern horde breaches your keep.',
    objectiveAr: 'اسحق قلعة الإيرل الحديدي قبل أن تقتحم جحافل الشمال حصنك.',
    rivalName: 'Iron Jarl Ragnar',
    rivalNameAr: 'الإيرل راغنار الحديدي',
    rivalTitle: 'Bane of the Fjords',
    rivalTitleAr: 'آفة المضايق الشمالية',
    rivalTaunt: 'Winter belongs to my axes! Your warm walls will shatter like drift ice.',
    rivalTauntAr: 'الشتاء لفؤوسي! ستتحطم أسوارك الدافئة كالجليد الهش.',
    midTwist: 'Berserker Horn! Heavy shock troops surge out of the enemy fortress!',
    midTwistAr: 'بوق الهائجين! اندفعت قوات صدمة ثقيلة من بوابة قلعة العدو!',
    climaxPrompt: 'The citadel gate cracks — rain fire and finish the siege!',
    climaxPromptAr: 'بوابة القلعة تتصدع — أمطرها ناراً وأنهِ الحصار!',
    tensionTheme: 'siege',
    acts: defaultActs(
      'Frost Axe',
      'فأس الصقيع',
      'Iron Jarl Ragnar',
      'الإيرل راغنار',
      'Ice longships breached the fjord chains at dawn.',
      'اخترقت السفن الجليدية سلاسل المضيق عند الفجر.'
    ),
    dilemma: {
      title: 'Blizzard Siege Horn',
      titleAr: 'بوق الحصار في العاصفة',
      prompt: 'Ragnar doubles his assault wave under howling wind! Pick your tactic:',
      promptAr: 'ضاعف راغنار موجة هجومه تحت العاصفة! اختر تكتيكك:',
      choiceA: {
        id: 'a',
        label: 'Ignite Meteor Volleys',
        labelAr: 'إشعال وابل النيازك',
        effectLabel: '100 Energy & Heavy Blast on Lane',
        effectLabelAr: '100 طاقة وضربة ساحقة للمسار',
        riskTag: 'aggressive',
      },
      choiceB: {
        id: 'b',
        label: 'Reinforce Citadel Gate',
        labelAr: 'تحصين بوابة القلعة',
        effectLabel: '+28% Citadel HP & +30 Energy',
        effectLabelAr: '+28% صحة للقلعة و+30 طاقة',
        riskTag: 'defensive',
      },
    },
  },
};

// Synthesize rich unique conflict scenario for any of the remaining 23+ or custom games
const RIVAL_POOL: [string, string, string, string][] = [
  ['General Kaelen', 'الجنرال كايلن', 'Master of the Red Banner', 'قائد الراية الحمراء'],
  ['Lady Seraphine', 'الليدي سيرافين', 'Archmage of the Dusk Spire', 'ساحرة برج الغسق'],
  ['Overlord Malgor', 'الحاكم مالغور', 'Warden of Ash', 'حارس الرماد'],
  ['Baron Vesper', 'البارون فيسبر', 'Hand of the Eclipse', 'يد الكسوف'],
  ['Captain Darius', 'القبطان داريوس', 'Admiral of Storms', 'أدميرال العواصف'],
  ['Magister Solen', 'الماجستر سولين', 'Keeper of Forbidden Runes', 'حارس الرون المحظورة'],
];

const HOOK_TEMPLATES: Record<
  StrategyGameTemplate['genre'],
  { en: string; ar: string; objEn: string; objAr: string; twistEn: string; twistAr: string; theme: StrategyScenario['tensionTheme'] }
> = {
  clan_raid: {
    en: 'A rival war-clan breached the truce and stole the ancient heartstone.',
    ar: 'خرقت عشيرة منافسة الهدنة وسرقت حجر القلب القديم من قريتك.',
    objEn: 'Raze the rival clan citadel before their counter-raid overwhelms you.',
    objAr: 'سوِّ حصن العشيرة المنافسة بالأرض قبل أن تجتاحك تعزيزاتهم.',
    twistEn: 'Betrayal Horn! Hidden defenders erupt from the citadel crypts!',
    twistAr: 'بوق الخيانة! خرج المدافعون المختبئون من سراديب القلعة!',
    theme: 'betrayal',
  },
  tower_defense: {
    en: 'Scouts fell silent along the ridge — an unstoppable invasion column approaches the gate.',
    ar: 'انقطعت أخبار الكشافة، ورتل غزو لا يرحم يقترب من بوابة حصنك.',
    objEn: 'Hold the chokepoint until every siege wave and boss lies shattered.',
    objAr: 'اصمد عند المضيق حتى تنكسر كل موجات الحصار ويسقط الزعيم.',
    twistEn: 'Shadow Surge! Enemy horns trigger a double-speed ambush wave!',
    twistAr: 'موجة الظل! أطلقت أبواق العدو كميناً سريعاً مضاعفاً!',
    theme: 'siege',
  },
  grid_tactics: {
    en: 'Your expedition walked into an ambush across fractured royal ruins.',
    ar: 'وقعت حملتك في كمين محكم وسط أطلال المملكة المتصدعة.',
    objEn: 'Outmaneuver and break the rival squad before turns run dry.',
    objAr: 'طوّق فرقة العدو وحطّمها قبل نفاد عدد الأدوار المسموح.',
    twistEn: 'Ambush Flank! Elite enemy fighters rush onto the courtyard!',
    twistAr: 'كمين جانبي! اقتحمت نخبة العدو ساحة المعركة!',
    theme: 'survival',
  },
  empire_builder: {
    en: 'Drought, spies, and rival claimants tear at the fragile throne.',
    ar: 'الجفاف والجواسيس والمطالبون بالعرش يمزقون أركان المملكة الهشة.',
    objEn: 'Survive rising unrest and treacherous rivals until the realm is secured.',
    objAr: 'تجاوز الاضطرابات والخيانة حتى تثبّت أركان حكمك.',
    twistEn: 'Crisis of Blood! Traitors strike your weakest pillar from within!',
    twistAr: 'أزمة الدم! ضرب الخونة أضعف ركيزة في مملكتك من الداخل!',
    theme: 'uprising',
  },
  siege_command: {
    en: 'Siege engines rumble across the border as dark banners block the horizon.',
    ar: 'تدوي آلات الحصار على الحدود وتملأ الرايات السوداء الأفق.',
    objEn: 'Break the enemy fortress gate before their endless surge shatters yours.',
    objAr: 'اكسر بوابة حصن العدو قبل أن تحطم موجاتهم قلعتك.',
    twistEn: 'Siege Fury! The rival lord unleashes an elite vanguard surge!',
    twistAr: 'غضب الحصار! أطلق زعيم العدو دفعة نخبة هائلة نحو قلعتك!',
    theme: 'siege',
  },
};

function hashText(str: string): number {
  let h = 0;
  for (let i = 0; i < str.length; i++) {
    h = (h * 31 + str.charCodeAt(i)) >>> 0;
  }
  return h;
}

function attachCinema(game: StrategyGameTemplate, base: BaseScenario): StrategyScenario {
  const openingScenes: CinematicScene[] = [
    {
      id: 'prologue',
      chapterLabel: 'Scene I · Prologue',
      chapterLabelAr: 'المشهد الأول · الاستهلال',
      speaker: 'Chronicle Narrator',
      speakerAr: 'راوي الملحمة',
      role: 'narrator',
      headline: game.title,
      headlineAr: game.titleAr,
      line: `Silence fell across the twin banks when the war horns broke the dawn. ${base.hook}`,
      lineAr: `ساد الصمت ضفّتَي النهر حين مزّقت أبواق الحرب سكون الفجر. ${base.hookAr}`,
      mood: 'dawn',
    },
    {
      id: 'oath',
      chapterLabel: 'Scene II · The War Council',
      chapterLabelAr: 'المشهد الثاني · مجلس الحرب',
      speaker: game.commanderName,
      speakerAr: game.commanderNameAr,
      role: 'hero',
      headline: `Stand With ${game.factionName}`,
      headlineAr: `صمود ${game.factionNameAr}`,
      line: `Scouts say the crossing will be drenched in fire. Hold the stone bridge, guard every banner — ${base.objective}`,
      lineAr: `يقول الكشافة إن المعبر سيشتعل ناراً. تمسّكوا بالجسر الحجري واحموا كل راية — ${base.objectiveAr}`,
      mood: 'storm',
    },
    {
      id: 'ultimatum',
      chapterLabel: 'Scene III · The Rival Arrives',
      chapterLabelAr: 'المشهد الثالث · وصول الخصم',
      speaker: `${base.rivalName} · ${base.rivalTitle}`,
      speakerAr: `${base.rivalNameAr} · ${base.rivalTitleAr}`,
      role: 'rival',
      headline: 'No Mercy Across the River',
      headlineAr: 'لا رحمة عبر النهر',
      line: `"${base.rivalTaunt}"`,
      lineAr: `«${base.rivalTauntAr}»`,
      mood: 'fire',
    },
  ];

  const twistScene: CinematicScene = {
    id: 'twist',
    chapterLabel: 'Mid-Battle · Dark Twist',
    chapterLabelAr: 'منتصف المعركة · المنعطف الدرامي',
    speaker: base.rivalName,
    speakerAr: base.rivalNameAr,
    role: 'omen',
    headline: base.dilemma.title,
    headlineAr: base.dilemma.titleAr,
    line: `${base.midTwist} ${base.dilemma.prompt}`,
    lineAr: `${base.midTwistAr} ${base.dilemma.promptAr}`,
    mood: 'eclipse',
  };

  const victoryScene: CinematicScene = {
    id: 'epilogue',
    chapterLabel: 'Final Reel · Epilogue',
    chapterLabelAr: 'المشهد الختامي · الخاتمة',
    speaker: 'Chronicle Narrator',
    speakerAr: 'راوي الملحمة',
    role: 'narrator',
    headline: 'Ashes Over the Fallen Keep',
    headlineAr: 'رماد فوق القلعة الساقطة',
    line: `Against impossible odds, ${game.commanderName} shattered ${base.rivalName}'s line and held the river. Yet distant drums warn the next chapter will burn even brighter.`,
    lineAr: `رغم استحالة المعركة، كسر ${game.commanderNameAr} صفوف ${base.rivalNameAr} وسيطر على المعبر. لكن الطبول البعيدة تنذر بأن الفصل القادم سيكون أشد ضراوة.`,
    mood: 'victory',
  };

  return {
    ...base,
    openingScenes,
    twistScene,
    victoryScene,
  };
}

export function getScenarioForGame(game: StrategyGameTemplate): StrategyScenario {
  if (SCENARIO_BY_GAME_ID[game.id]) return attachCinema(game, SCENARIO_BY_GAME_ID[game.id]);

  const h = hashText(game.id);
  const [rivalName, rivalNameAr, rivalTitle, rivalTitleAr] = RIVAL_POOL[h % RIVAL_POOL.length];
  const tpl = HOOK_TEMPLATES[game.genre];
  const hook = `${tpl.en} ${rivalName} now marches against ${game.factionName}.`;
  const hookAr = `${tpl.ar} ${rivalNameAr} يزحف الآن ضد ${game.factionNameAr}.`;

  const dilemmaByGenre: Record<StrategyGameTemplate['genre'], StrategyScenario['dilemma']> = {
    clan_raid: {
      title: 'Clan Vault Alarm',
      titleAr: 'إنذار خزينة العشيرة',
      prompt: `${rivalNameAr} sounds the counter-raid horn! Choose your risky gambit:`,
      promptAr: `أطلق ${rivalNameAr} بوق الهجوم المضاد! اختر خطوتك الحاسمة:`,
      choiceA: {
        id: 'a',
        label: 'Dark Elixir Rush',
        labelAr: 'اندفاع الإكسير المظلم',
        effectLabel: '+160 Elixir & Dragon Drop',
        effectLabelAr: '+160 إكسير وإنزال تنين فوري',
        riskTag: 'aggressive',
      },
      choiceB: {
        id: 'b',
        label: 'Steel Shield Wall',
        labelAr: 'جدار الدروع الفولاذي',
        effectLabel: '+200s Timer & Heal Squad',
        effectLabelAr: '+200 ثانية وشفاء كامل القوات',
        riskTag: 'defensive',
      },
    },
    tower_defense: {
      title: 'Second Horn Sounds',
      titleAr: 'البوق الثاني يدوي',
      prompt: `${rivalNameAr} sends an ambush rush! Which defense do you trigger?`,
      promptAr: `أرسل ${rivalNameAr} موجة كمين! أي دفاع تطلق الآن؟`,
      choiceA: {
        id: 'a',
        label: 'Artillery Barrage',
        labelAr: 'وابل المدفعية الثقيلة',
        effectLabel: '+90 Gold & Blast All Foes',
        effectLabelAr: '+90 ذهب وقصف كل الأعداء',
        riskTag: 'aggressive',
      },
      choiceB: {
        id: 'b',
        label: 'Blizzard Ward',
        labelAr: 'تعويذة الصقيع القارس',
        effectLabel: '+4 Lives & Freeze All Foes',
        effectLabelAr: '+4 أرواح وتجميد كل الأعداء',
        riskTag: 'defensive',
      },
    },
    grid_tactics: {
      title: 'Flank Compromised',
      titleAr: 'انكشاف الخاصرة',
      prompt: `${rivalNameAr}'s forces tighten the trap! What is your command?`,
      promptAr: `تشدد قوات ${rivalNameAr} الخناق عليك! ما هو أمرك؟`,
      choiceA: {
        id: 'a',
        label: 'All-Out Assault',
        labelAr: 'هجوم شامل بلا تراجع',
        effectLabel: '+14 ATK All Allies & Strike',
        effectLabelAr: '+14 هجوم للحلفاء وضربة خاطفة',
        riskTag: 'aggressive',
      },
      choiceB: {
        id: 'b',
        label: 'Sanctuary Recovery',
        labelAr: 'ترميم في الملاذ الآمن',
        effectLabel: '+38 HP All Allies & +2 Turns',
        effectLabelAr: '+38 صحة للحلفاء و+2 أدوار',
        riskTag: 'defensive',
      },
    },
    empire_builder: {
      title: 'Council of Blood',
      titleAr: 'مجلس الدم والمؤامرة',
      prompt: `${rivalNameAr} spreads revolt across the provinces! Issue your decree:`,
      promptAr: `ينشر ${rivalNameAr} التمرد بين الأقاليم! أصدر مرسومك الملكي:`,
      choiceA: {
        id: 'a',
        label: 'Crush with Iron Tax',
        labelAr: 'ضريبة الحديد وقمع الثورة',
        effectLabel: '+26 Gold · +14 Army · -12 Morale',
        effectLabelAr: '+26 ذهب · +14 جيش · -12 معنويات',
        riskTag: 'aggressive',
      },
      choiceB: {
        id: 'b',
        label: 'Royal Mercy & Grain',
        labelAr: 'عفو ملكي وتوزيع الحبوب',
        effectLabel: '+28 Morale · +16 Food · -10 Gold',
        effectLabelAr: '+28 معنويات · +16 غذاء · -10 ذهب',
        riskTag: 'defensive',
      },
    },
    siege_command: {
      title: 'Breaching Horn',
      titleAr: 'بوق اقتحام الأسوار',
      prompt: `${rivalNameAr}'s heavy column charges the crossing! Call your play:`,
      promptAr: `يتقدم رتل ${rivalNameAr} الثقيل عبر الجسر! اختر خطتك:`,
      choiceA: {
        id: 'a',
        label: 'Skyfire Volley',
        labelAr: 'وابل نار السماء',
        effectLabel: '100 Energy & Heavy Blast',
        effectLabelAr: '100 طاقة وضربة ساحقة',
        riskTag: 'aggressive',
      },
      choiceB: {
        id: 'b',
        label: 'Barricade the Gate',
        labelAr: 'تحصين بوابة القلعة',
        effectLabel: '+28% Citadel HP & +30 Energy',
        effectLabelAr: '+28% صحة للقلعة و+30 طاقة',
        riskTag: 'defensive',
      },
    },
  };

  return attachCinema(game, {
    hook,
    hookAr,
    objective: tpl.objEn,
    objectiveAr: tpl.objAr,
    rivalName,
    rivalNameAr,
    rivalTitle,
    rivalTitleAr,
    rivalTaunt: `Kneel before ${rivalName}, ${game.commanderName}, or watch ${game.factionName} turn to ash!`,
    rivalTauntAr: `اركع أمام ${rivalNameAr} يا ${game.commanderNameAr}، أو شاهد ${game.factionNameAr} تتحول إلى رماد!`,
    midTwist: tpl.twistEn,
    midTwistAr: tpl.twistAr,
    climaxPrompt: `Finish ${rivalName} before the citadel collapses!`,
    climaxPromptAr: `أنهِ حكم ${rivalNameAr} قبل أن تنهار القلعة!`,
    tensionTheme: tpl.theme,
    acts: defaultActs(game.factionName, game.factionNameAr, rivalName, rivalNameAr, tpl.en, tpl.ar),
    dilemma: dilemmaByGenre[game.genre],
  });
}
