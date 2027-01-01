import {
  CupheadEventBossTheme,
  CupheadEventObstacleSkin,
  CupheadEventSoundTheme,
  CupheadEventSpec,
  CupheadEventTimeframe,
  CupheadEventVillainSkin,
  CupheadEventWeaponSkin,
  CupheadEventWorldTheme,
  CupheadHeroStyle,
} from '../types/cuphead';

export const CUPHEAD_CUSTOM_EVENTS_KEY = 'forgeview-cuphead-custom-events-v1';
export const CUPHEAD_ACTIVE_EVENT_KEY = 'forgeview-cuphead-active-event-v1';

export interface CupheadTimeframeMeta {
  id: CupheadEventTimeframe;
  label: string;
  labelAr: string;
  shortLabel: string;
  shortLabelAr: string;
}

export const CUPHEAD_EVENT_TIMEFRAMES: CupheadTimeframeMeta[] = [
  { id: 'day', label: 'Event of the Day', labelAr: 'حدث اليوم', shortLabel: 'Day', shortLabelAr: 'اليوم' },
  { id: 'week', label: 'Event of the Week', labelAr: 'حدث الأسبوع', shortLabel: 'Week', shortLabelAr: 'الأسبوع' },
  { id: 'month', label: 'Event of the Month', labelAr: 'حدث الشهر', shortLabel: 'Month', shortLabelAr: 'الشهر' },
  { id: 'quarter', label: 'Quarter (3 Mo)', labelAr: 'الثلاثي (3 أشهر)', shortLabel: 'Quarter', shortLabelAr: 'الثلاثي' },
  { id: 'half_year', label: 'Half-Year (6 Mo)', labelAr: 'السداسي (6 أشهر)', shortLabel: '6 Months', shortLabelAr: 'السداسي' },
  { id: 'year', label: 'Event of the Year', labelAr: 'حدث السنة', shortLabel: 'Year', shortLabelAr: 'السنة' },
];

export const CUPHEAD_WEAPON_SKINS: {
  id: CupheadEventWeaponSkin;
  label: string;
  labelAr: string;
  accent: string;
}[] = [
  { id: 'ai_chip', label: 'AI Microchip', labelAr: 'رقاقة الذكاء الاصطناعي', accent: '#06B6D4' },
  { id: 'precision_beacon', label: 'Precision Beacon', labelAr: 'شعاع الإشارة الدقيقة', accent: '#F59E0B' },
  { id: 'law_scroll', label: 'Law Bill Scroll', labelAr: 'قانون / قرار رسمي', accent: '#B45309' },
  { id: 'tariff_stamp', label: 'Sanction Stamp', labelAr: 'ختم العقوبات', accent: '#DC2626' },
  { id: 'soccer_ball', label: 'Soccer Ball', labelAr: 'كرة القدم', accent: '#111827' },
  { id: 'basketball', label: 'Basketball', labelAr: 'كرة السلة', accent: '#EA580C' },
  { id: 'banana_zap', label: 'Banana Star', labelAr: 'نجمة الموز', accent: '#EAB308' },
  { id: 'music_note', label: 'Music Note', labelAr: 'نوتة موسيقية', accent: '#7C3AED' },
  { id: 'golden_star', label: 'Golden Star', labelAr: 'نجمة ذهبية', accent: '#D97706' },
  { id: 'lightning_bolt', label: 'Lightning Bolt', labelAr: 'صاعقة برق', accent: '#0284C7' },
  { id: 'batarang', label: 'Batarang', labelAr: 'خفاش دوّار', accent: '#1E293B' },
  { id: 'heat_vision', label: 'Heat Vision', labelAr: 'شعاع حراري', accent: '#DC2626' },
  { id: 'teddy_toss', label: 'Teddy Toss', labelAr: 'دبدوب طائر', accent: '#92400E' },
  { id: 'formula_e', label: 'Chalk Formula', labelAr: 'معادلة طباشير', accent: '#15803D' },
  { id: 'radium_orb', label: 'Radium Orb', labelAr: 'كرة راديوم مشعة', accent: '#10B981' },
];

export const CUPHEAD_VILLAIN_SKINS: {
  id: CupheadEventVillainSkin;
  label: string;
  labelAr: string;
}[] = [
  { id: 'ai_chip_bots', label: 'AI Chip Bots', labelAr: 'روبوتات الرقاقات الصينية' },
  { id: 'radar_drones', label: 'Coastal Radar Drones', labelAr: 'طائرات الرادار الساحلية' },
  { id: 'dragon_envoys', label: 'Cyber Lantern Dragons', labelAr: 'تنانين التقنية الصينية' },
  { id: 'tariff_stamps', label: 'Law & Sanction Stamps', labelAr: 'ملفات العقوبات والقوانين' },
  { id: 'banana_army', label: 'Banana Army', labelAr: 'جيش الموز (نينجا/ملك/متعفن)' },
  { id: 'rival_players', label: 'Rival Team Players', labelAr: 'لاعبو الفرق الخصمة' },
  { id: 'paparazzi_drones', label: 'Paparazzi Drones', labelAr: 'كاميرات الباباراتزي الطائرة' },
  { id: 'vinyl_critics', label: 'Spinning Vinyl Critics', labelAr: 'أسطوانات الفينيل المشاكسة' },
  { id: 'meteor_rocks', label: 'Flaming Meteors', labelAr: 'نيازك فضائية مشتعلة' },
  { id: 'traffic_cones', label: 'Rogue Traffic Cones', labelAr: 'أقماع المرور الهاربة' },
  { id: 'equation_gremlins', label: 'Equation Gremlins', labelAr: 'عفاريت المعادلات' },
  { id: 'debate_mics', label: 'Bouncing Microphones', labelAr: 'ميكروفونات قافزة' },
  { id: 'hurdle_bots', label: 'Stadium Hurdle Bots', labelAr: 'روبوتات الحواجز الرياضية' },
];

export const CUPHEAD_OBSTACLE_SKINS: {
  id: CupheadEventObstacleSkin;
  label: string;
  labelAr: string;
}[] = [
  { id: 'sanction_walls', label: 'Sanction & Law Walls', labelAr: 'جدران العقوبات والقوانين' },
  { id: 'radar_barriers', label: 'Harbor Signal Barriers', labelAr: 'حواجز الرادار الساحلية' },
  { id: 'chip_wafers', label: 'Silicon Chip Wafers', labelAr: 'شفرات الرقاقات الإلكترونية' },
  { id: 'banana_peels', label: 'Banana Peels', labelAr: 'قشور الموز الزلقة' },
  { id: 'goal_nets', label: 'Goal Nets', labelAr: 'شباك المرمى' },
  { id: 'basketball_hoops', label: 'Basketball Hoops', labelAr: 'حلقات السلة' },
  { id: 'stage_monitors', label: 'Stage Speakers', labelAr: 'سماعات المسرح العملاقة' },
  { id: 'lab_coils', label: 'Tesla Coils', labelAr: 'ملفات تيسلا الكهربائية' },
  { id: 'comic_barriers', label: 'Street Barriers', labelAr: 'حواجز الطريق الكرتونية' },
  { id: 'meteor_spikes', label: 'Meteor Crystals', labelAr: 'شظايا النيازك الحادة' },
  { id: 'olympic_hurdles', label: 'Track Hurdles', labelAr: 'حواجز المضمار' },
];

export const CUPHEAD_WORLD_THEMES: {
  id: CupheadEventWorldTheme;
  label: string;
  labelAr: string;
}[] = [
  { id: 'usa_china_split', label: 'USA & China Tech World', labelAr: 'عالم أمريكا والصين التقني' },
  { id: 'island_harbor_clash', label: 'Coastal Harbor Showdown', labelAr: 'عالم الميناء والجزيرة الساحلي' },
  { id: 'banana_boulevard', label: 'Banana Boulevard', labelAr: 'شارع الموز الكرتوني' },
  { id: 'stadium_arena', label: 'Grand Football Stadium', labelAr: 'ملعب كرة القدم العملاق' },
  { id: 'basketball_court', label: 'Pro Basketball Arena', labelAr: 'صالة كرة السلة' },
  { id: 'concert_stage', label: 'World Concert Stage', labelAr: 'مسرح الحفلات العالمي' },
  { id: 'science_lab', label: 'Electric Science Lab', labelAr: 'مختبر العلوم والكهرباء' },
  { id: 'space_cosmos', label: 'Deep Space Cosmos', labelAr: 'الفضاء الخارجي والنيازك' },
  { id: 'gotham_night', label: 'Midnight City Rooftops', labelAr: 'أسطح المدينة الليلية' },
  { id: 'comedy_street', label: 'Cartoon Street Chaos', labelAr: 'الشارع الكرتوني الطريف' },
  { id: 'olympic_track', label: 'Paris Track Stadium', labelAr: 'مضمار السباق الأولمبي' },
];

export const CUPHEAD_BOSS_THEMES: {
  id: CupheadEventBossTheme;
  label: string;
  labelAr: string;
}[] = [
  { id: 'china_chip_titan', label: 'Dragon Dynasty Chip Titan', labelAr: 'تنين الرقاقات الإمبراطوري' },
  { id: 'iron_fortress_boss', label: 'Iron Harbor Citadel Mech', labelAr: 'عملاق الحصن الساحلي' },
  { id: 'banana_king_boss', label: 'Giant Banana King', labelAr: 'ملك الموز العملاق' },
  { id: 'goalkeeper_titan', label: 'Steel Goalkeeper Colossus', labelAr: 'حارس المرمى الفولاذي' },
  { id: 'hoop_titan_boss', label: 'Dunk Arena Mech', labelAr: 'عملاق صالة السلة' },
  { id: 'concert_amp_boss', label: 'Golden Vinyl Maestro', labelAr: 'مايسترو الأسطوانة الذهبية' },
  { id: 'asteroid_overlord', label: 'Meteor Overlord', labelAr: 'سيد النيازك المشتعل' },
  { id: 'quantum_sphinx_boss', label: 'Quantum Coil Automaton', labelAr: 'عملاق المعادلات والكهرباء' },
  { id: 'gotham_drone_boss', label: 'Spotlight Sentinel', labelAr: 'حارس الأضواء الآلي' },
  { id: 'traffic_cone_king', label: 'Traffic Cone Juggernaut', labelAr: 'عملاق أقماع المرور' },
];

export const CUPHEAD_SOUND_THEMES: {
  id: CupheadEventSoundTheme;
  label: string;
  labelAr: string;
}[] = [
  { id: 'tech_chip', label: 'Cyber Microchip SFX', labelAr: 'أصوات الرقاقات الإلكترونية' },
  { id: 'action_radar', label: 'Radar & Sonar Action SFX', labelAr: 'أصوات الرادار والسونار' },
  { id: 'law_gavel', label: 'Gavel & Stamp SFX', labelAr: 'أصوات المطرقة والختم القانوني' },
  { id: 'stadium_crowd', label: 'Stadium & Whistle SFX', labelAr: 'أصوات الملعب والصافرة' },
  { id: 'music_concert', label: 'Concert Chime SFX', labelAr: 'أصوات النوتات والحفل' },
  { id: 'comedy_slapstick', label: 'Slapstick Cartoon SFX', labelAr: 'أصوات كرتونية طريفة' },
  { id: 'space_epic', label: 'Space Laser SFX', labelAr: 'أصوات الليزر والفضاء' },
  { id: 'science_lab', label: 'Tesla Lab SFX', labelAr: 'أصوات المختبر والكهرباء' },
];

export const CUPHEAD_FEATURED_EVENTS: CupheadEventSpec[] = [
  // DAY (اليوم)
  {
    id: 'day_trump_china_chip',
    timeframe: 'day',
    heroStyle: 'donald_trump',
    headline: 'China AI Chip Bill Showdown',
    headlineAr: 'قانون رقاقات الذكاء الاصطناعي: أمريكا × الصين',
    summary: 'Cross a dual USA–China tech world firing AI microchips past sanction walls and cyber chip bots to face the Dragon Dynasty Chip Titan.',
    summaryAr: 'عالم مزدوج بين الولايات المتحدة والصين: أطلق رقاقات الذكاء الاصطناعي عبر جدران العقوبات والقوانين ضد روبوتات الرقاقات حتى مواجهة تنين الرقاقات الإمبراطوري.',
    weaponSkin: 'ai_chip',
    weaponLabel: 'AI Microchip',
    weaponLabelAr: 'رقاقات AI',
    villainSkin: 'ai_chip_bots',
    villainLabel: 'Chip & Sanction Bots',
    villainLabelAr: 'روبوتات الرقاقات والعقوبات',
    obstacleSkin: 'sanction_walls',
    obstacleLabel: 'Sanction & Law Walls',
    obstacleLabelAr: 'العقوبات والقوانين',
    worldTheme: 'usa_china_split',
    worldLabel: 'USA ↔ China Split World',
    worldLabelAr: 'عالم أمريكا والصين',
    bossTheme: 'china_chip_titan',
    bossName: 'Dragon Dynasty Chip Titan',
    bossNameAr: 'تنين الرقاقات الإمبراطوري',
    soundTheme: 'tech_chip',
    soundLabel: 'Cyber Chip Audio',
    soundLabelAr: 'أصوات الرقاقات الإلكترونية',
    recommendedShot: 'laser_rail',
    accentColor: '#06B6D4',
  },
  {
    id: 'day_trump_banana',
    timeframe: 'day',
    heroStyle: 'donald_trump',
    headline: 'Banana Peel Slip! Showdown',
    headlineAr: 'انزلاق بقشرة موز! مواجهة جيش الموز',
    summary: 'Slip through rogue ninja bananas, rotten bananas, and golden banana kings while dodging slippery peels.',
    summaryAr: 'حدث طريف تمثيلي: البطل يواجه أنواع الموز المشاكسة (نينجا، ملك، متعفن) ويتفادى قشور الموز الزلقة حتى مواجهة ملك الموز العملاق.',
    weaponSkin: 'banana_zap',
    weaponLabel: 'Golden Banana Star',
    weaponLabelAr: 'نجمة الموز الذهبية',
    villainSkin: 'banana_army',
    villainLabel: 'Banana Army',
    villainLabelAr: 'أنواع الموز',
    obstacleSkin: 'banana_peels',
    obstacleLabel: 'Banana Peels',
    obstacleLabelAr: 'قشور الموز',
    worldTheme: 'banana_boulevard',
    worldLabel: 'Banana Boulevard',
    worldLabelAr: 'شارع الموز',
    bossTheme: 'banana_king_boss',
    bossName: 'King Banana Overlord',
    bossNameAr: 'ملك الموز العملاق',
    soundTheme: 'comedy_slapstick',
    soundLabel: 'Cartoon Slapstick',
    soundLabelAr: 'أصوات كرتونية طريفة',
    recommendedShot: 'spread',
    accentColor: '#EAB308',
  },
  {
    id: 'day_ronaldo_20_goals',
    timeframe: 'day',
    heroStyle: 'cristiano_ronaldo',
    headline: '20-Goal Scoring Surge!',
    headlineAr: 'كريستيانو يسجل 20 هدفاً!',
    summary: 'Strike curling soccer balls past rival defenders and leap over goal nets toward the Steel Goalkeeper Colossus.',
    summaryAr: 'سدد كرات القدم ضد لاعبي الفرق الخصمة بأقمصتهم المتنوعة واقفز فوق شباك المرمى حتى حارس المرمى الفولاذي.',
    weaponSkin: 'soccer_ball',
    weaponLabel: 'Soccer Ball',
    weaponLabelAr: 'كرة القدم',
    villainSkin: 'rival_players',
    villainLabel: 'Rival Defenders',
    villainLabelAr: 'لاعبو الخصوم',
    obstacleSkin: 'goal_nets',
    obstacleLabel: 'Goal Nets',
    obstacleLabelAr: 'شباك المرمى',
    worldTheme: 'stadium_arena',
    worldLabel: 'Grand Stadium',
    worldLabelAr: 'الملعب الكبير',
    bossTheme: 'goalkeeper_titan',
    bossName: 'Steel Goalkeeper Colossus',
    bossNameAr: 'حارس المرمى الفولاذي',
    soundTheme: 'stadium_crowd',
    soundLabel: 'Stadium & Whistle',
    soundLabelAr: 'أصوات الملعب والصافرة',
    recommendedShot: 'peashooter',
    accentColor: '#16A34A',
  },

  // WEEK (الأسبوع)
  {
    id: 'week_messi_freekick',
    timeframe: 'week',
    heroStyle: 'lionel_messi',
    headline: 'Hat-Trick Free Kick Week',
    headlineAr: 'أسبوع الركلات الحرة والهاتريك لميسي',
    summary: 'Curve magic soccer shots past rival defenders and vault across goal-line net traps.',
    summaryAr: 'أطلق كرات سحرية متعرجة ضد مدافعي الفرق المنافسة وتجاوز شباك المرمى الحارسة.',
    weaponSkin: 'soccer_ball',
    weaponLabel: 'Magic Football',
    weaponLabelAr: 'الكرة السحرية',
    villainSkin: 'rival_players',
    villainLabel: 'Rival Team',
    villainLabelAr: 'لاعبو الخصم',
    obstacleSkin: 'goal_nets',
    obstacleLabel: 'Goal Nets',
    obstacleLabelAr: 'شباك المرمى',
    worldTheme: 'stadium_arena',
    worldLabel: 'Grand Stadium',
    worldLabelAr: 'الملعب الكبير',
    bossTheme: 'goalkeeper_titan',
    bossName: 'Keeper Colossus',
    bossNameAr: 'الحارس العملاق',
    soundTheme: 'stadium_crowd',
    soundLabel: 'Stadium Audio',
    soundLabelAr: 'أصوات الملعب',
    recommendedShot: 'chaser',
    accentColor: '#0EA5E9',
  },
  {
    id: 'week_khaled_festival',
    timeframe: 'week',
    heroStyle: 'cheb_khaled',
    headline: 'King of Raï Mega Concert',
    headlineAr: 'حفل ملك الراي الأسطوري',
    summary: 'Blast dazzling Raï music notes past spinning vinyl critics and booming stage monitors.',
    summaryAr: 'أطلق نوتات الراي الذهبية ضد أسطوانات الفينيل المشاكسة واقفز فوق سماعات المسرح العملاقة.',
    weaponSkin: 'music_note',
    weaponLabel: 'Raï Music Note',
    weaponLabelAr: 'نوتة الراي',
    villainSkin: 'vinyl_critics',
    villainLabel: 'Vinyl Critics',
    villainLabelAr: 'أسطوانات الفينيل',
    obstacleSkin: 'stage_monitors',
    obstacleLabel: 'Stage Speakers',
    obstacleLabelAr: 'سماعات المسرح',
    worldTheme: 'concert_stage',
    worldLabel: 'Concert Stage',
    worldLabelAr: 'مسرح الحفلات',
    bossTheme: 'concert_amp_boss',
    bossName: 'Golden Vinyl Maestro',
    bossNameAr: 'مايسترو الأسطوانة الذهبية',
    soundTheme: 'music_concert',
    soundLabel: 'Concert Chimes',
    soundLabelAr: 'أصوات النوتات والحفل',
    recommendedShot: 'roundabout',
    accentColor: '#7C3AED',
  },
  {
    id: 'week_obama_micdrop',
    timeframe: 'week',
    heroStyle: 'barack_obama',
    headline: 'Comedy Summit Mic-Drop',
    headlineAr: 'قمة الكوميديا وإسقاط الميكروفون',
    summary: 'Shoot golden stars against runaway bouncing microphones and flashing cameras.',
    summaryAr: 'حدث طريف تمثيلي: نجوم ذهبية تواجه الميكروفونات القافزة وكاميرات المسرح.',
    weaponSkin: 'law_scroll',
    weaponLabel: 'Decree Scroll',
    weaponLabelAr: 'قرار رسمي',
    villainSkin: 'debate_mics',
    villainLabel: 'Bouncing Mics',
    villainLabelAr: 'ميكروفونات قافزة',
    obstacleSkin: 'sanction_walls',
    obstacleLabel: 'Stage Barriers',
    obstacleLabelAr: 'حواجز القمة',
    worldTheme: 'usa_china_split',
    worldLabel: 'Summit Hall',
    worldLabelAr: 'عالم القمة الدولية',
    bossTheme: 'concert_amp_boss',
    bossName: 'Megaphone Master',
    bossNameAr: 'سيد الميكروفون',
    soundTheme: 'law_gavel',
    soundLabel: 'Gavel & Brass',
    soundLabelAr: 'أصوات المطرقة الرسمية',
    recommendedShot: 'peashooter',
    accentColor: '#2563EB',
  },

  // MONTH (الشهر)
  {
    id: 'month_mj_moonwalk',
    timeframe: 'month',
    heroStyle: 'michael_jackson',
    headline: 'Moonwalk World Spotlight',
    headlineAr: 'شهر المون ووك العالمي لمايكل جاكسون',
    summary: 'Moonwalk past flashing paparazzi drones while tossing sparkling musical notes over giant speakers.',
    summaryAr: 'تفادَ طائرات الباباراتزي وأطلق النوتات الموسيقية المتألقة فوق سماعات الحفل.',
    weaponSkin: 'music_note',
    weaponLabel: 'Sparkle Note',
    weaponLabelAr: 'نوتة لامعة',
    villainSkin: 'paparazzi_drones',
    villainLabel: 'Paparazzi Drones',
    villainLabelAr: 'كاميرات الباباراتزي',
    obstacleSkin: 'stage_monitors',
    obstacleLabel: 'Stage Speakers',
    obstacleLabelAr: 'سماعات المسرح',
    worldTheme: 'concert_stage',
    worldLabel: 'Concert Stage',
    worldLabelAr: 'مسرح الحفلات',
    bossTheme: 'concert_amp_boss',
    bossName: 'Amp King',
    bossNameAr: 'ملك المضخمات',
    soundTheme: 'music_concert',
    soundLabel: 'Pop Chimes',
    soundLabelAr: 'أصوات الحفل',
    recommendedShot: 'spread',
    accentColor: '#111827',
  },
  {
    id: 'month_jordan_dunk',
    timeframe: 'month',
    heroStyle: 'michael_jordan',
    headline: 'Sky-High Dunk Month',
    headlineAr: 'شهر الطيران نحو السلة لمايكل جوردان',
    summary: 'Launch blazing basketballs through rival defenders and soar over suspended hoops.',
    summaryAr: 'اقذف كرات السلة المشتعلة ضد خصوم الملعب واقفز فوق حلقات السلة.',
    weaponSkin: 'basketball',
    weaponLabel: 'Slam Basketball',
    weaponLabelAr: 'كرة السلة',
    villainSkin: 'rival_players',
    villainLabel: 'Rival Squad',
    villainLabelAr: 'الفريق الخصم',
    obstacleSkin: 'basketball_hoops',
    obstacleLabel: 'Basketball Hoops',
    obstacleLabelAr: 'حلقات السلة',
    worldTheme: 'basketball_court',
    worldLabel: 'Pro Arena',
    worldLabelAr: 'صالة كرة السلة',
    bossTheme: 'hoop_titan_boss',
    bossName: 'Dunk Arena Mech',
    bossNameAr: 'عملاق صالة السلة',
    soundTheme: 'stadium_crowd',
    soundLabel: 'Arena Crowd',
    soundLabelAr: 'أصوات الصالة',
    recommendedShot: 'lobber',
    accentColor: '#EA580C',
  },
  {
    id: 'month_einstein_chalk',
    timeframe: 'month',
    heroStyle: 'albert_einstein',
    headline: 'Relativity Chalkboard Challenge',
    headlineAr: 'تحدي سبورة النسبية لأينشتاين',
    summary: 'Blast chalkboard formulas at mischievous equation gremlins between crackling Tesla coils.',
    summaryAr: 'أطلق معادلات الطباشير ضد عفاريت الحسابات بين ملفات الكهرباء المتوهجة.',
    weaponSkin: 'formula_e',
    weaponLabel: 'Chalk Formula',
    weaponLabelAr: 'معادلة طباشير',
    villainSkin: 'equation_gremlins',
    villainLabel: 'Equation Gremlins',
    villainLabelAr: 'عفاريت المعادلات',
    obstacleSkin: 'lab_coils',
    obstacleLabel: 'Tesla Coils',
    obstacleLabelAr: 'ملفات كهربائية',
    worldTheme: 'science_lab',
    worldLabel: 'Science Lab',
    worldLabelAr: 'مختبر العلوم',
    bossTheme: 'quantum_sphinx_boss',
    bossName: 'Quantum Automaton',
    bossNameAr: 'عملاق المعادلات',
    soundTheme: 'science_lab',
    soundLabel: 'Tesla Lab Audio',
    soundLabelAr: 'أصوات المختبر',
    recommendedShot: 'laser_rail',
    accentColor: '#15803D',
  },

  // QUARTER (الثلاثي - 3 أشهر)
  {
    id: 'quarter_macron_hurdles',
    timeframe: 'quarter',
    heroStyle: 'emmanuel_macron',
    headline: 'Paris Track Relay Parody',
    headlineAr: 'تحدي سباق الحواجز الرياضي في باريس',
    summary: 'Race past quirky hurdle bots and vault over colorful track hurdles with golden stars.',
    summaryAr: 'حدث طريف تمثيلي: تجاوز روبوتات الحواجز الرياضية واقفز فوق حواجز المضمار.',
    weaponSkin: 'golden_star',
    weaponLabel: 'Relay Star',
    weaponLabelAr: 'نجمة التتابع',
    villainSkin: 'hurdle_bots',
    villainLabel: 'Hurdle Bots',
    villainLabelAr: 'روبوتات الحواجز',
    obstacleSkin: 'olympic_hurdles',
    obstacleLabel: 'Track Hurdles',
    obstacleLabelAr: 'حواجز المضمار',
    worldTheme: 'olympic_track',
    worldLabel: 'Olympic Track',
    worldLabelAr: 'مضمار السباق',
    bossTheme: 'traffic_cone_king',
    bossName: 'Relay Gatekeeper',
    bossNameAr: 'حارس المضمار العملاق',
    soundTheme: 'stadium_crowd',
    soundLabel: 'Track & Whistle',
    soundLabelAr: 'أصوات المضمار',
    recommendedShot: 'roundabout',
    accentColor: '#2563EB',
  },
  {
    id: 'quarter_mami_tour',
    timeframe: 'quarter',
    heroStyle: 'cheb_mami',
    headline: 'Desert Rose Acoustic Quarter',
    headlineAr: 'موسم وردة الصحراء للشاب مامي',
    summary: 'Sweep away noisy vinyl critics with echoing notes and dodge high-voltage stage monitors.',
    summaryAr: 'امحُ أسطوانات الفينيل الصاخبة بنوتات موسيقية متناغمة وتفادَ سماعات المسرح.',
    weaponSkin: 'music_note',
    weaponLabel: 'Echo Note',
    weaponLabelAr: 'نوتة الصدى',
    villainSkin: 'vinyl_critics',
    villainLabel: 'Vinyl Critics',
    villainLabelAr: 'أسطوانات الفينيل',
    obstacleSkin: 'stage_monitors',
    obstacleLabel: 'Stage Speakers',
    obstacleLabelAr: 'سماعات المسرح',
    worldTheme: 'concert_stage',
    worldLabel: 'Concert Stage',
    worldLabelAr: 'مسرح الحفلات',
    bossTheme: 'concert_amp_boss',
    bossName: 'Vinyl Maestro',
    bossNameAr: 'مايسترو الفينيل',
    soundTheme: 'music_concert',
    soundLabel: 'Concert Audio',
    soundLabelAr: 'أصوات النوتات',
    recommendedShot: 'chaser',
    accentColor: '#0D9488',
  },
  {
    id: 'quarter_batman_night',
    timeframe: 'quarter',
    heroStyle: 'batman',
    headline: 'Gotham Rooftop Watch',
    headlineAr: 'موسم حراسة أسطح غوثام لباتمان',
    summary: 'Throw razor-sharp batarangs at airborne paparazzi drones across blocked street barriers.',
    summaryAr: 'ارمِ خفافيش الباتارانغ الدوّارة نحو طائرات الباباراتزي فوق حواجز المدينة.',
    weaponSkin: 'batarang',
    weaponLabel: 'Batarang',
    weaponLabelAr: 'باتارانغ دوّار',
    villainSkin: 'paparazzi_drones',
    villainLabel: 'Sky Drones',
    villainLabelAr: 'طائرات المراقبة',
    obstacleSkin: 'comic_barriers',
    obstacleLabel: 'Street Barriers',
    obstacleLabelAr: 'حواجز الشارع',
    worldTheme: 'gotham_night',
    worldLabel: 'Midnight City',
    worldLabelAr: 'المدينة الليلية',
    bossTheme: 'gotham_drone_boss',
    bossName: 'Spotlight Sentinel',
    bossNameAr: 'حارس الأضواء الآلي',
    soundTheme: 'space_epic',
    soundLabel: 'Night Action SFX',
    soundLabelAr: 'أصوات الأكشن الليلي',
    recommendedShot: 'roundabout',
    accentColor: '#1E293B',
  },

  // HALF-YEAR (السداسي - 6 أشهر)
  {
    id: 'half_tesla_grid',
    timeframe: 'half_year',
    heroStyle: 'nikola_tesla',
    headline: 'Wireless Lightning Expo',
    headlineAr: 'معرض البرق اللاسلكي لنيكولا تيسلا',
    summary: 'Arc bright lightning bolts through equation gremlins and hop past humming lab coils.',
    summaryAr: 'أطلق صواعق البرق ضد عفاريت المعادلات واقفز بين ملفات تيسلا المشحونة.',
    weaponSkin: 'lightning_bolt',
    weaponLabel: 'Lightning Bolt',
    weaponLabelAr: 'صاعقة برق',
    villainSkin: 'equation_gremlins',
    villainLabel: 'Spark Gremlins',
    villainLabelAr: 'عفاريت الشرارة',
    obstacleSkin: 'lab_coils',
    obstacleLabel: 'Tesla Coils',
    obstacleLabelAr: 'ملفات تيسلا',
    worldTheme: 'science_lab',
    worldLabel: 'Electric Lab',
    worldLabelAr: 'مختبر الكهرباء',
    bossTheme: 'quantum_sphinx_boss',
    bossName: 'Arc Overlord',
    bossNameAr: 'عملاق الكهرباء',
    soundTheme: 'science_lab',
    soundLabel: 'Tesla Coil Audio',
    soundLabelAr: 'أصوات الكهرباء',
    recommendedShot: 'laser_rail',
    accentColor: '#0284C7',
  },
  {
    id: 'half_hasni_ballads',
    timeframe: 'half_year',
    heroStyle: 'cheb_hasni',
    headline: 'Sentimental Classics Tribute',
    headlineAr: 'سداسي روائع الشاب حسني الخالدة',
    summary: 'Send golden sentimental melodies past rogue vinyl discs and towering concert monitors.',
    summaryAr: 'أرسل ألحاناً ذهبية ضد أسطوانات الفينيل المشاكسة وتجاوز سماعات الحفل.',
    weaponSkin: 'music_note',
    weaponLabel: 'Golden Melody',
    weaponLabelAr: 'لحن ذهبي',
    villainSkin: 'vinyl_critics',
    villainLabel: 'Vinyl Critics',
    villainLabelAr: 'أسطوانات الفينيل',
    obstacleSkin: 'stage_monitors',
    obstacleLabel: 'Stage Monitors',
    obstacleLabelAr: 'سماعات المسرح',
    worldTheme: 'concert_stage',
    worldLabel: 'Grand Stage',
    worldLabelAr: 'مسرح الروائع',
    bossTheme: 'concert_amp_boss',
    bossName: 'Golden Vinyl Maestro',
    bossNameAr: 'مايسترو الأسطوانة',
    soundTheme: 'music_concert',
    soundLabel: 'Melody Chimes',
    soundLabelAr: 'أصوات الألحان',
    recommendedShot: 'spread',
    accentColor: '#BE185D',
  },
  {
    id: 'half_elvis_rock',
    timeframe: 'half_year',
    heroStyle: 'elvis_presley',
    headline: 'Blue Suede Encore Season',
    headlineAr: 'موسم عودة الروك أند رول لإلفيس بريسلي',
    summary: 'Fire neon rock notes at flashing paparazzi drones across stacked stage amplifiers.',
    summaryAr: 'أطلق نوتات الروك المتألقة نحو كاميرات الباباراتزي فوق مضخمات المسرح.',
    weaponSkin: 'music_note',
    weaponLabel: 'Rock Note',
    weaponLabelAr: 'نوتة الروك',
    villainSkin: 'paparazzi_drones',
    villainLabel: 'Flash Drones',
    villainLabelAr: 'كاميرات الفلاش',
    obstacleSkin: 'stage_monitors',
    obstacleLabel: 'Amplifiers',
    obstacleLabelAr: 'مضخمات الصوت',
    worldTheme: 'concert_stage',
    worldLabel: 'Rock Stage',
    worldLabelAr: 'مسرح الروك',
    bossTheme: 'concert_amp_boss',
    bossName: 'Amp Titan',
    bossNameAr: 'عملاق المضخمات',
    soundTheme: 'music_concert',
    soundLabel: 'Rock Chimes',
    soundLabelAr: 'أصوات الروك',
    recommendedShot: 'peashooter',
    accentColor: '#DC2626',
  },

  // YEAR (السنة)
  {
    id: 'year_superman_meteors',
    timeframe: 'year',
    heroStyle: 'superman',
    headline: 'Meteor Shower Rescue of the Year',
    headlineAr: 'إنقاذ العام من زخّة النيازك لسوبرمان',
    summary: 'Melt incoming flaming meteors with heat vision while dodging crystalline meteor spikes.',
    summaryAr: 'أذب النيازك المشتعلة بشعاع الرؤية الحرارية وتفادَ شظايا النيازك الحادة.',
    weaponSkin: 'heat_vision',
    weaponLabel: 'Heat Vision',
    weaponLabelAr: 'شعاع حراري',
    villainSkin: 'meteor_rocks',
    villainLabel: 'Flaming Meteors',
    villainLabelAr: 'نيازك مشتعلة',
    obstacleSkin: 'meteor_spikes',
    obstacleLabel: 'Meteor Spikes',
    obstacleLabelAr: 'شظايا النيازك',
    worldTheme: 'space_cosmos',
    worldLabel: 'Deep Space',
    worldLabelAr: 'الفضاء الخارجي',
    bossTheme: 'asteroid_overlord',
    bossName: 'Meteor Overlord',
    bossNameAr: 'سيد النيازك المشتعل',
    soundTheme: 'space_epic',
    soundLabel: 'Cosmic Laser SFX',
    soundLabelAr: 'أصوات الفضاء والليزر',
    recommendedShot: 'laser_rail',
    accentColor: '#DC2626',
  },
  {
    id: 'year_curie_radium',
    timeframe: 'year',
    heroStyle: 'marie_curie',
    headline: 'Nobel Glow Science Gala',
    headlineAr: 'احتفالية العام العلمية لماري كوري',
    summary: 'Launch glowing emerald radium orbs through equation gremlins and sparking Tesla coils.',
    summaryAr: 'أطلق كرات الراديوم الزمردية ضد عفاريت المعادلات وتفادَ ملفات المختبر.',
    weaponSkin: 'radium_orb',
    weaponLabel: 'Radium Orb',
    weaponLabelAr: 'كرة راديوم',
    villainSkin: 'equation_gremlins',
    villainLabel: 'Lab Gremlins',
    villainLabelAr: 'عفاريت المختبر',
    obstacleSkin: 'lab_coils',
    obstacleLabel: 'Lab Coils',
    obstacleLabelAr: 'ملفات المختبر',
    worldTheme: 'science_lab',
    worldLabel: 'Radium Lab',
    worldLabelAr: 'مختبر الراديوم',
    bossTheme: 'quantum_sphinx_boss',
    bossName: 'Quantum Automaton',
    bossNameAr: 'عملاق المختبر',
    soundTheme: 'science_lab',
    soundLabel: 'Lab Synth SFX',
    soundLabelAr: 'أصوات المختبر',
    recommendedShot: 'plasma_mortar',
    accentColor: '#10B981',
  },
  {
    id: 'year_mr_bean_cones',
    timeframe: 'year',
    heroStyle: 'mr_bean',
    headline: 'Mini Parking Chaos!',
    headlineAr: 'فوضى ركن سيارة مستر بين!',
    summary: 'Toss flying Teddy plushies at rebellious traffic cones while dodging cartoon street barriers.',
    summaryAr: 'ارمِ الدبدوب الطائر نحو أقماع المرور الهاربة وتفادَ حواجز الطريق الكرتونية.',
    weaponSkin: 'teddy_toss',
    weaponLabel: 'Flying Teddy',
    weaponLabelAr: 'الدبدوب الطائر',
    villainSkin: 'traffic_cones',
    villainLabel: 'Traffic Cones',
    villainLabelAr: 'أقماع المرور',
    obstacleSkin: 'comic_barriers',
    obstacleLabel: 'Street Barriers',
    obstacleLabelAr: 'حواجز الطريق',
    worldTheme: 'comedy_street',
    worldLabel: 'London Street',
    worldLabelAr: 'الشارع الكرتوني',
    bossTheme: 'traffic_cone_king',
    bossName: 'Traffic Cone Juggernaut',
    bossNameAr: 'عملاق أقماع المرور',
    soundTheme: 'comedy_slapstick',
    soundLabel: 'Slapstick Cartoon',
    soundLabelAr: 'أصوات كرتونية طريفة',
    recommendedShot: 'lobber',
    accentColor: '#D97706',
  },
];

export function loadCustomCupheadEvents(): CupheadEventSpec[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(CUPHEAD_CUSTOM_EVENTS_KEY);
    return raw ? (JSON.parse(raw) as CupheadEventSpec[]) : [];
  } catch {
    return [];
  }
}

export function saveCustomCupheadEvents(events: CupheadEventSpec[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(CUPHEAD_CUSTOM_EVENTS_KEY, JSON.stringify(events));
  } catch {
    // ignore storage quota errors
  }
}

export function loadActiveCupheadEventId(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage.getItem(CUPHEAD_ACTIVE_EVENT_KEY);
  } catch {
    return null;
  }
}

export function saveActiveCupheadEventId(id: string | null): void {
  if (typeof window === 'undefined') return;
  try {
    if (id) {
      window.localStorage.setItem(CUPHEAD_ACTIVE_EVENT_KEY, id);
    } else {
      window.localStorage.removeItem(CUPHEAD_ACTIVE_EVENT_KEY);
    }
  } catch {
    // ignore
  }
}

export function getWeaponSkinMeta(id: CupheadEventWeaponSkin) {
  return CUPHEAD_WEAPON_SKINS.find((w) => w.id === id) ?? CUPHEAD_WEAPON_SKINS[0];
}

export function getVillainSkinMeta(id: CupheadEventVillainSkin) {
  return CUPHEAD_VILLAIN_SKINS.find((v) => v.id === id) ?? CUPHEAD_VILLAIN_SKINS[0];
}

export function getObstacleSkinMeta(id: CupheadEventObstacleSkin) {
  return CUPHEAD_OBSTACLE_SKINS.find((o) => o.id === id) ?? CUPHEAD_OBSTACLE_SKINS[0];
}

export function getWorldThemeMeta(id: CupheadEventWorldTheme) {
  return CUPHEAD_WORLD_THEMES.find((w) => w.id === id) ?? CUPHEAD_WORLD_THEMES[0];
}

export function getBossThemeMeta(id: CupheadEventBossTheme) {
  return CUPHEAD_BOSS_THEMES.find((b) => b.id === id) ?? CUPHEAD_BOSS_THEMES[0];
}

export function getSoundThemeMeta(id: CupheadEventSoundTheme) {
  return CUPHEAD_SOUND_THEMES.find((s) => s.id === id) ?? CUPHEAD_SOUND_THEMES[0];
}

export function resolveEventWorldTheme(ev: CupheadEventSpec): CupheadEventWorldTheme {
  if (ev.worldTheme) return ev.worldTheme;
  if (ev.weaponSkin === 'precision_beacon' || ev.villainSkin === 'radar_drones' || ev.obstacleSkin === 'radar_barriers') {
    return 'island_harbor_clash';
  }
  if (ev.weaponSkin === 'ai_chip' || ev.weaponSkin === 'law_scroll' || ev.weaponSkin === 'tariff_stamp') {
    return 'usa_china_split';
  }
  if (ev.weaponSkin === 'banana_zap' || ev.villainSkin === 'banana_army') return 'banana_boulevard';
  if (ev.weaponSkin === 'soccer_ball') return 'stadium_arena';
  if (ev.weaponSkin === 'basketball') return 'basketball_court';
  if (ev.weaponSkin === 'music_note') return 'concert_stage';
  if (ev.weaponSkin === 'formula_e' || ev.weaponSkin === 'lightning_bolt' || ev.weaponSkin === 'radium_orb') {
    return 'science_lab';
  }
  if (ev.weaponSkin === 'heat_vision') return 'space_cosmos';
  if (ev.weaponSkin === 'batarang') return 'gotham_night';
  if (ev.obstacleSkin === 'olympic_hurdles') return 'olympic_track';
  return 'comedy_street';
}

export function resolveEventBossTheme(ev: CupheadEventSpec): CupheadEventBossTheme {
  if (ev.bossTheme) return ev.bossTheme;
  if (ev.worldTheme === 'island_harbor_clash' || ev.weaponSkin === 'precision_beacon' || ev.villainSkin === 'radar_drones') {
    return 'iron_fortress_boss';
  }
  if (ev.worldTheme === 'usa_china_split' || ev.weaponSkin === 'ai_chip' || ev.villainSkin === 'ai_chip_bots' || ev.villainSkin === 'dragon_envoys') {
    return 'china_chip_titan';
  }
  if (ev.villainSkin === 'banana_army' || ev.weaponSkin === 'banana_zap') return 'banana_king_boss';
  if (ev.weaponSkin === 'soccer_ball') return 'goalkeeper_titan';
  if (ev.weaponSkin === 'basketball') return 'hoop_titan_boss';
  if (ev.weaponSkin === 'music_note') return 'concert_amp_boss';
  if (ev.weaponSkin === 'heat_vision' || ev.villainSkin === 'meteor_rocks') return 'asteroid_overlord';
  if (ev.weaponSkin === 'formula_e' || ev.weaponSkin === 'lightning_bolt' || ev.weaponSkin === 'radium_orb') {
    return 'quantum_sphinx_boss';
  }
  if (ev.weaponSkin === 'batarang') return 'gotham_drone_boss';
  return 'traffic_cone_king';
}

export function resolveEventSoundTheme(ev: CupheadEventSpec): CupheadEventSoundTheme {
  if (ev.soundTheme) return ev.soundTheme;
  if (ev.weaponSkin === 'precision_beacon' || ev.villainSkin === 'radar_drones') return 'action_radar';
  if (ev.weaponSkin === 'ai_chip') return 'tech_chip';
  if (ev.weaponSkin === 'law_scroll' || ev.weaponSkin === 'tariff_stamp') return 'law_gavel';
  if (ev.weaponSkin === 'soccer_ball' || ev.weaponSkin === 'basketball') return 'stadium_crowd';
  if (ev.weaponSkin === 'music_note') return 'music_concert';
  if (ev.weaponSkin === 'banana_zap' || ev.weaponSkin === 'teddy_toss') return 'comedy_slapstick';
  if (ev.weaponSkin === 'heat_vision' || ev.weaponSkin === 'batarang') return 'space_epic';
  if (ev.weaponSkin === 'formula_e' || ev.weaponSkin === 'lightning_bolt' || ev.weaponSkin === 'radium_orb') {
    return 'science_lab';
  }
  return 'comedy_slapstick';
}

export interface ResolvedEventStageTheme {
  worldTheme: CupheadEventWorldTheme;
  bossTheme: CupheadEventBossTheme;
  villainSkin: CupheadEventVillainSkin;
  obstacleSkin: CupheadEventObstacleSkin;
  weaponSkin: CupheadEventWeaponSkin;
  soundTheme: CupheadEventSoundTheme;
  evolved: boolean;
}

/**
 * Evolves event themes per level so clearing a stage with any chosen hero
 * transitions into a genuinely new World, Monsters, Obstacles, Weapon Skin, Boss, and Soundscape.
 * Level 1 strictly preserves the base event configuration.
 */
export function resolveEventStageProgression(
  ev: CupheadEventSpec,
  levelNumber: number,
  heroStyle?: CupheadHeroStyle
): ResolvedEventStageTheme {
  const baseWorld = resolveEventWorldTheme(ev);
  const baseBoss = resolveEventBossTheme(ev);
  const baseSound = resolveEventSoundTheme(ev);
  const lv = Math.max(1, levelNumber);

  if (lv <= 1) {
    return {
      worldTheme: baseWorld,
      bossTheme: baseBoss,
      villainSkin: ev.villainSkin,
      obstacleSkin: ev.obstacleSkin,
      weaponSkin: ev.weaponSkin,
      soundTheme: baseSound,
      evolved: false,
    };
  }

  let heroShift = 0;
  if (heroStyle) {
    for (let i = 0; i < heroStyle.length; i++) heroShift += heroStyle.charCodeAt(i);
  }
  const step = lv - 1;

  const pickNext = <T extends string>(pool: readonly { id: T }[], base: T, stride: number): T => {
    const idx = pool.findIndex((x) => x.id === base);
    const startIdx = idx >= 0 ? idx : 0;
    return pool[(startIdx + step * stride + (heroShift % 3)) % pool.length].id;
  };

  return {
    worldTheme: pickNext(CUPHEAD_WORLD_THEMES, baseWorld, 1),
    bossTheme: pickNext(CUPHEAD_BOSS_THEMES, baseBoss, 1),
    villainSkin: pickNext(CUPHEAD_VILLAIN_SKINS, ev.villainSkin, 1),
    obstacleSkin: pickNext(CUPHEAD_OBSTACLE_SKINS, ev.obstacleSkin, 1),
    weaponSkin: pickNext(CUPHEAD_WEAPON_SKINS, ev.weaponSkin, 2),
    soundTheme: pickNext(CUPHEAD_SOUND_THEMES, baseSound, 1),
    evolved: true,
  };
}

