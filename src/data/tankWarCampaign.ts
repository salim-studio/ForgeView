import bannerImg from '../assets/images/tank_war_banner_1798662289477.jpg';
import {
  EnemySpawnSpec,
  MissionObjectiveKind,
  MissionZoneSpec,
  TankBiomeId,
  TankClassSpec,
  TankStoryChapter,
  TankWarProgress,
  WorldRegionId,
} from '../types/tankWar3d';

export const TANK_WAR_BANNER = bannerImg;

export const TANK_CLASSES: TankClassSpec[] = [
  {
    id: 'leopard_mbt',
    name: 'Desert Lion X-1',
    nameAr: 'ليث الصحراء X-1',
    codename: 'Main Battle Tank',
    codenameAr: 'دبابة قتال رئيسية متوازنة',
    description:
      'Balanced composite armor, stabilized 120mm smoothbore cannon, and agile all-terrain suspension.',
    descriptionAr:
      'توازن مثالي بين الدرع المركب، المدفع الدقيق عيار 120مم، والمناورة السريعة في الجبهات المفتوحة.',
    hullColor: 0x5c6b45,
    accentColor: 0xd97706,
    maxHp: 340,
    moveSpeed: 28,
    turnSpeed: 2.25,
    reloadSec: 0.7,
    cannonDamage: 58,
    heavyDamage: 135,
    heavyCooldownSec: 4.5,
    armorScale: 1.0,
  },
  {
    id: 'titan_heavy',
    name: 'Iron Titan MK-IV',
    nameAr: 'العملاق الحديدي MK-IV',
    codename: 'Heavy Siege Tank',
    codenameAr: 'دبابة حصار فائقة التدريع',
    description:
      'Explosive reactive armor plating, massive hull integrity, and devastating long-range siege shell impact.',
    descriptionAr:
      'تدريع تفاعلي ثقيل يتحمل أعنف القذائف مع مدفع حصار مدمّر يحطم الحصون والدبابات الثقيلة.',
    hullColor: 0x4b5563,
    accentColor: 0xef4444,
    maxHp: 490,
    moveSpeed: 22,
    turnSpeed: 1.85,
    reloadSec: 0.88,
    cannonDamage: 76,
    heavyDamage: 175,
    heavyCooldownSec: 5.0,
    armorScale: 1.2,
  },
  {
    id: 'phantom_recon',
    name: 'Phantom Lynx V8',
    nameAr: 'الوشق الشبح V8',
    codename: 'Rapid Assault Tank',
    codenameAr: 'دبابة هجوم خاطف سريعة',
    description:
      'High-output turbine drive, rapid-autoloader cannon, and lethal flanking mobility across open fronts.',
    descriptionAr:
      'محرك توربيني خارق السرعة، ملقم آلي سريع الطلقات، ومثالية للاكتساح والالتفاف في الساحات الضخمة.',
    hullColor: 0x3f6212,
    accentColor: 0x38bdf8,
    maxHp: 280,
    moveSpeed: 35,
    turnSpeed: 2.8,
    reloadSec: 0.5,
    cannonDamage: 48,
    heavyDamage: 118,
    heavyCooldownSec: 3.5,
    armorScale: 0.94,
  },
];

interface BiomeAtmoSpec {
  skyTop: string;
  skyHorizon: string;
  fogColor: string;
  fogDensity: number;
  sunColor: string;
  sunIntensity: number;
  hemiSky: string;
  hemiGround: string;
  groundBaseHex: string;
  groundRidgeHex: string;
}

const BIOME_ATMO: Record<TankBiomeId, BiomeAtmoSpec> = {
  verdant_front: {
    skyTop: '#1d4ed8',
    skyHorizon: '#93c5fd',
    fogColor: '#9ab9d1',
    fogDensity: 0.00125,
    sunColor: '#fff5d6',
    sunIntensity: 2.35,
    hemiSky: '#bae6fd',
    hemiGround: '#2f5222',
    groundBaseHex: '#437527',
    groundRidgeHex: '#5c5442',
  },
  desert_gorge: {
    skyTop: '#0369a1',
    skyHorizon: '#f59e0b',
    fogColor: '#d49b56',
    fogDensity: 0.00125,
    sunColor: '#ffe7b3',
    sunIntensity: 2.35,
    hemiSky: '#93c5fd',
    hemiGround: '#854d0e',
    groundBaseHex: '#c29258',
    groundRidgeHex: '#7c5329',
  },
  twilight_bridge: {
    skyTop: '#2e1065',
    skyHorizon: '#f97316',
    fogColor: '#9c5a44',
    fogDensity: 0.00135,
    sunColor: '#fdba74',
    sunIntensity: 2.15,
    hemiSky: '#c084fc',
    hemiGround: '#324222',
    groundBaseHex: '#4f6d31',
    groundRidgeHex: '#4e4135',
  },
  ash_foundry: {
    skyTop: '#1f2937',
    skyHorizon: '#9ca3af',
    fogColor: '#4b5563',
    fogDensity: 0.00145,
    sunColor: '#fde68a',
    sunIntensity: 1.95,
    hemiSky: '#9ca3af',
    hemiGround: '#1f2937',
    groundBaseHex: '#4f594d',
    groundRidgeHex: '#27272a',
  },
  blizzard_radar: {
    skyTop: '#020617',
    skyHorizon: '#1e3a8a',
    fogColor: '#0f172a',
    fogDensity: 0.00145,
    sunColor: '#bae6fd',
    sunIntensity: 1.65,
    hemiSky: '#60a5fa',
    hemiGround: '#1e293b',
    groundBaseHex: '#cbd5e1',
    groundRidgeHex: '#475569',
  },
  volcanic_citadel: {
    skyTop: '#180909',
    skyHorizon: '#dc2626',
    fogColor: '#45120f',
    fogDensity: 0.00135,
    sunColor: '#fb923c',
    sunIntensity: 2.25,
    hemiSky: '#f87171',
    hemiGround: '#290d09',
    groundBaseHex: '#3f2e2b',
    groundRidgeHex: '#1c1413',
  },
};

interface HistoricalBattleSeed {
  id: string;
  country: string;
  countryAr: string;
  countryFlag: string;
  region: WorldRegionId;
  biome: TankBiomeId;
  objectiveKind: MissionObjectiveKind;
  historicalDate: string;
  historicalDateAr: string;
  location: string;
  locationAr: string;
  belligerents: string;
  belligerentsAr: string;
  title: string;
  titleAr: string;
  subtitle: string;
  subtitleAr: string;
  storyBrief: string;
  storyBriefAr: string;
  victoryEpilogue: string;
  victoryEpilogueAr: string;
  historicalFacts: string[];
  historicalFactsAr: string[];
  commander: string;
  commanderAr: string;
  radioLead: string;
  radioLeadAr: string;
  radioMid: string;
  radioMidAr: string;
  bossName?: string;
  bossNameAr?: string;
  atmoOverride?: Partial<BiomeAtmoSpec>;
  hasArtilleryEvents?: boolean;
}

const HISTORICAL_BATTLES: HistoricalBattleSeed[] = [
  {
    id: 'w01_russia_kursk',
    country: 'Russia',
    countryAr: 'روسيا',
    countryFlag: '🇷🇺',
    region: 'europe',
    biome: 'verdant_front',
    objectiveKind: 'capture_zones',
    historicalDate: '12 July 1943',
    historicalDateAr: '12 يوليو 1943',
    location: 'Prokhorovka, Kursk Salient',
    locationAr: 'بروخوروفكا، قوس كورسك',
    belligerents: '5th Guards Tank Army vs II SS Panzer Corps',
    belligerentsAr: 'جيش الدبابات الخامس الحرس ضد فيلق البانزر الثاني',
    title: 'Battle of Prokhorovka (Kursk)',
    titleAr: 'معركة بروخوروفكا الكبرى (كورسك)',
    subtitle: 'Open Russian Steppe · Greatest Tank Clash in History',
    subtitleAr: 'سهوب كورسك الخضراء · أعظم معركة دبابات في التاريخ',
    storyBrief:
      'On 12 July 1943 across the wheat fields and anti-tank ditches of Prokhorovka, hundreds of T-34s charged at point-blank range to blunt the Tiger and Panther spearheads before they broke the Kursk salient.',
    storyBriefAr:
      'في 12 يوليو 1943 على سهوب بروخوروفكا الخضراء المليئة بالخنادق المضادة للدبابات، اندفعت مئات دبابات T-34 للاشتباك القريب مع دبابات تايغر وبانثر لإغلاق ثغرة سكة الحديد والمرتفعات.',
    victoryEpilogue:
      'The German armored advance at Prokhorovka was halted for good, turning the tide of the Eastern Front.',
    victoryEpilogueAr:
      'توقّف الزحف المدرع عند بروخوروفكا وتحوّل زمام المبادرة الاستراتيجية في الجبهة الشرقية.',
    historicalFacts: [
      'Over 800 tanks and assault guns fought in dense smoke and summer dust.',
      'Soviet crews closed distance rapidly to negate the longer-range 88mm Tiger guns.',
      'Heavy defensive belts, trenches, and reserve depots anchored the breakthrough point.',
    ],
    historicalFactsAr: [
      'اشتبكت أكثر من 800 دبابة ومدفع اقتحام وسط غبار الصيف والدخان الكثيف.',
      'اندفعت الدبابات لمسافات قريبة لتجاوز أفضلية المدافع بعيدة المدى عيار 88مم.',
      'تخللت السهول خنادق مضادة للدروع ومستودعات إمداد أمامية محصنة.',
    ],
    commander: 'Gen. Rotmistrov HQ',
    commanderAr: 'قيادة الجنرال روتميستروف',
    radioLead: 'Close the distance across the steppe, secure both forward depots, and crush their command bunker!',
    radioLeadAr: 'اندفعوا عبر السهول الخضراء، سيطروا على المستودعين وحطموا مخبأ القيادة الشمالي!',
    radioMid: 'Heavy Tigers spotted near Hill 252.2—flank their side armor with APCR!',
    radioMidAr: 'رصدنا دبابات ثقيلة قرب التلة 252.2 — التفّوا على دروعها الجانبية بقذائف APCR!',
  },
  {
    id: 'w02_egypt_alamein',
    country: 'Egypt',
    countryAr: 'مصر',
    countryFlag: '🇪🇬',
    region: 'arab_mena',
    biome: 'desert_gorge',
    objectiveKind: 'destroy_targets',
    historicalDate: '23 Oct – 4 Nov 1942',
    historicalDateAr: '23 أكتوبر – 4 نوفمبر 1942',
    location: 'El Alamein, Western Desert',
    locationAr: 'العلمين، الصحراء الغربية المصرية',
    belligerents: 'British Eighth Army vs Panzerarmee Afrika',
    belligerentsAr: 'الجيش الثامن البريطاني ضد جيش البانزر الإفريقي',
    title: 'Second Battle of El Alamein',
    titleAr: 'معركة العلمين الثانية الحاسمة',
    subtitle: 'Kidney Ridge & Qattara Rim · Desert Breakthrough',
    subtitleAr: 'صحراء العلمين · اختراق حدائق الشيطان والمرتفعات',
    storyBrief:
      'Pinned between the Mediterranean coast and the impassable Qattara Depression, armored columns fought Operation Supercharge through Kidney Ridge and the dense "Devil’s Gardens" mine belts.',
    storyBriefAr:
      'بين البحر المتوسط ومنخفض القطارة الوعر في مصر، خاضت الأرتال المدرعة عملية الاختراق عبر «تلة الكِلية» وحقول الألغام المسماة بحدائق الشيطان لكسر خطوط البانزر.',
    victoryEpilogue:
      'Operation Supercharge shattered Axis defenses at El Alamein, beginning the long retreat across North Africa.',
    victoryEpilogueAr:
      'نجحت عملية الاختراق عند العلمين وانهارت الخطوط الدفاعية لتبدأ مطاردة الأرتال غرباً.',
    historicalFacts: [
      'Over 1,000 tanks clashed along narrow cleared corridors through half a million mines.',
      'Artillery preparation from 882 field guns opened the night offensive on 23 October.',
      'Control of Kidney Ridge and Tel el Aqqaqir decided the desert war in Egypt.',
    ],
    historicalFactsAr: [
      'اقتحمت الدبابات ممرات ضيقة وسط نصف مليون لغم في رمال العلمين.',
      'بدأ الهجوم بتمهيد مدفعي شارك فيه 882 مدفعاً ليلة 23 أكتوبر 1942.',
      'حسمت السيطرة على تل العقاقير وتلة الكلية مصير معركة شمال إفريقيا.',
    ],
    commander: 'Desert Command',
    commanderAr: 'قيادة قطاع العلمين',
    radioLead: 'Sappers opened the corridor through the ridge—advance and wipe out the Panzer reserves!',
    radioLeadAr: 'فتح المهندسون الممر عبر التلال الرملية — تقدّموا ودمّروا احتياطي المدرعات المعادي!',
    radioMid: 'Panzer counter-attack forming behind Tel el Aqqaqir dunes—hold hull-down!',
    radioMidAr: 'هجوم مدرع مضاد يتجمع خلف كثبان تل العقاقير — اتخذوا سواتر التلال!',
  },
  {
    id: 'w03_syria_golan',
    country: 'Syria',
    countryAr: 'سوريا',
    countryFlag: '🇸🇾',
    region: 'arab_mena',
    biome: 'volcanic_citadel',
    objectiveKind: 'destroy_targets',
    historicalDate: '6–9 October 1973',
    historicalDateAr: '6 – 9 أكتوبر 1973',
    location: 'Mount Hermonit & Valley of Tears, Golan',
    locationAr: 'تل الحرمونيت ووادي البكاء، الجولان',
    belligerents: '7th Syrian Mechanized & Armored Corps vs Armored Brigades',
    belligerentsAr: 'الفيلق السوري المدرع والميكانيكي السابع ضد الألوية المدرعة',
    title: 'Battle of the Valley of Tears (Golan)',
    titleAr: 'معركة وادي البكاء (مرتفعات الجولان)',
    subtitle: 'Black Volcanic Basalt Plateau · Night & Dawn Tank Duel',
    subtitleAr: 'هضبة البازلت البركانية · ملحمة الدبابات الليلية والفجرية',
    storyBrief:
      'Across the rugged volcanic basalt boulders between Mount Hermonit and Booster Ridge, hundreds of T-55/T-62 and Centurion tanks battled for four days and nights over razor-thin hull-down firing ramps.',
    storyBriefAr:
      'فوق الصخور البركانية السوداء بين تل الحرمونيت وتل بوستر في الجولان، دارت واحدة من أشرس معارك الدبابات لأربعة أيام وليالٍ متواصلة فوق سواتر البازلت الترابية.',
    victoryEpilogue:
      'After four relentless days across the volcanic basalt valley, the armored plateau was held and secured.',
    victoryEpilogueAr:
      'بعد أربعة أيام طاحنة في وادي البازلت البركاني، حُسمت السيطرة على مرتفعات الوادي.',
    historicalFacts: [
      'Fought across steep volcanic basalt ridges with infrared night-vision engagements.',
      'Anti-tank ditches and earthen firing ramps forced long-range turret duels.',
      'More than 500 armored vehicles littered the 6 km volcanic corridor.',
    ],
    historicalFactsAr: [
      'جرت المعركة وسط صخور بازلتية وعرة وبقتال ليلي بأجهزة الأشعة تحت الحمراء.',
      'فرضت الخنادق المضادة للدبابات والسواتر الترابية مبارزات مدفعية طويلة المدى.',
      'تناثرت أكثر من 500 آلية مدرعة على امتداد ممر الوادي الضيق.',
    ],
    commander: 'Golan Tactical Net',
    commanderAr: 'شبكة عمليات الجولان',
    radioLead: 'Use the basalt ridges for hull-down cover and activate [T] Thermal/IR in the smoke!',
    radioLeadAr: 'استخدموا التلال البازلتية كساتر للهيكل وفعّلوا الرؤية الحرارية [T] وسط الدخان!',
    radioMid: 'Heavy armored wave crossing Booster Ridge—hold the central volcanic gap!',
    radioMidAr: 'موجة مدرعات جديدة تعبر تل بوستر — أثبتوا في الممر البركاني!',
  },
  {
    id: 'w04_netherlands_arnhem',
    country: 'Netherlands',
    countryAr: 'هولندا',
    countryFlag: '🇳🇱',
    region: 'europe',
    biome: 'twilight_bridge',
    objectiveKind: 'defend_convoy',
    historicalDate: '17–26 September 1944',
    historicalDateAr: '17 – 26 سبتمبر 1944',
    location: 'Nijmegen & Arnhem Bridges, Lower Rhine',
    locationAr: 'جسور نايميخن وأرنهم، نهر الراين السفلي',
    belligerents: 'XXX Corps & Airborne vs II SS Panzer Corps',
    belligerentsAr: 'الفيلق الثلاثون والمظليون ضد فيلق البانزر الثاني',
    title: 'Battle of Arnhem (Market Garden)',
    titleAr: 'معركة جسور أرنهم ونايميخن (ماركت غاردن)',
    subtitle: 'Hell’s Highway · River Crossing & Bridgehead Rescue',
    subtitleAr: 'طريق الجحيم · عبور الأنهار وإنقاذ رأس الجسر',
    storyBrief:
      'Escort the armored relief column up narrow Dutch embankments and polder river bridges toward Arnhem while enemy anti-tank guns and panzers ambush both riverbanks.',
    storyBriefAr:
      'رافق رتل الإمداد المدرع عبر الجسور الهولندية المرتفعة وطريق الجحيم باتجاه نهر الراين في أرنهم، بينما تتربص المدافع المضادة للدروع على ضفتي النهر.',
    victoryEpilogue:
      'The Nijmegen and Lower Rhine crossings held against ferocious counterattacks along the embankments.',
    victoryEpilogueAr:
      'تم تأمين معابر نايميخن والراين رغم الكمائن والمدفعية على ضفتي النهر.',
    historicalFacts: [
      'Armor had to advance along a single elevated road flanked by soft flooded polders.',
      'Joint river assault boats and Sherman tanks seized the massive Nijmegen bridge on 20 September.',
      'British 1st Airborne held the north end of Arnhem bridge against heavy armor for four days.',
    ],
    historicalFactsAr: [
      'اضطرت الدبابات للتقدم عبر طريق مرتفع واحد تحيط به أراضٍ منخفضة تغمرها المياه.',
      'نُفّذ عبور مشترك بالقوارب والدبابات للسيطرة على جسر نايميخن الكبير يوم 20 سبتمبر.',
      'صمد المظليون شمال جسر أرنهم أمام الدبابات الثقيلة أربعة أيام متواصلة.',
    ],
    commander: 'XXX Corps Vanguard',
    commanderAr: 'طليعة الفيلق الثلاثين',
    radioLead: 'Protect the lead armored convoy across the bridge! Clear AT guns along the embankments.',
    radioLeadAr: 'احموا الدبابة المرافقة عبر الجسر! طهّروا ضفتي النهر من المدافع والكمائن.',
    radioMid: 'Artillery zeroed on Hell’s Highway—keep the escort rolling north!',
    radioMidAr: 'مدفعية العدو تقصف طريق الجحيم — واصلوا تأمين تقدم الحليف شمالاً!',
  },
  {
    id: 'w05_finland_raate',
    country: 'Finland',
    countryAr: 'فنلندا',
    countryFlag: '🇫🇮',
    region: 'europe',
    biome: 'blizzard_radar',
    objectiveKind: 'disable_radars',
    historicalDate: '1–7 January 1940',
    historicalDateAr: '1 – 7 يناير 1940',
    location: 'Raate Road, Suomussalmi',
    locationAr: 'طريق راتي، سوموسالمي',
    belligerents: 'Finnish 9th Division vs 44th Motorized Rifle Division',
    belligerentsAr: 'الفرقة الفنلندية التاسعة ضد الفرقة الآلية 44',
    title: 'Battle of Raate Road',
    titleAr: 'معركة طريق راتي المتجمدة',
    subtitle: 'Winter War · -40°C Pine Forest Encirclement',
    subtitleAr: 'حرب الشتاء · غابات الصنوبر الجليدية في -40 مئوية',
    storyBrief:
      'In -40°C Arctic blizzards along the snowbound forest logging road of Suomussalmi, slice the stretched mechanized column into isolated "motti" pockets and knock out their three command communications relays.',
    storyBriefAr:
      'في عاصفة ثلجية قارسة (-40° مئوية) وسط غابات الصنوبر الكثيفة في فنلندا، شقّوا الرتل الميكانيكي الممتد على طريق الغابة إلى جيوب معزولة ودمّروا محطات الاتصال الثلاث.',
    victoryEpilogue:
      'Command communications collapsed in the blizzard and the entire Raate corridor fell to the defenders.',
    victoryEpilogueAr:
      'انهارت شبكة الاتصالات وسط الصقيع وتم قطع طريق راتي بالكامل.',
    historicalFacts: [
      'Temperatures dropped to -40°C, freezing tank engines and fuel lines along the 30 km road.',
      'Finnish troops used fast forest flanking ("motti" tactics) to shatter road-bound armor.',
      'Cutting command relays and field kitchens broke cohesion before final assaults.',
    ],
    historicalFactsAr: [
      'هبطت الحرارة إلى 40 تحت الصفر مما جمّد محركات الدبابات على طريق طوله 30 كم.',
      'اعتمدت تكتيكات «الموتي» على الالتفاف بين أشجار الصنوبر وتقطيع الأرتال الملتزمة بالطريق.',
      'أدى تدمير مراكز الإشارة والإمداد إلى شلل كامل قبل الهجوم الحاسم.',
    ],
    commander: 'Col. Siilasvuo HQ',
    commanderAr: 'قيادة العقيد سيلاسفو',
    radioLead: 'Use FLIR [T] through the freezing blizzard and destroy all 3 command signal towers!',
    radioLeadAr: 'استخدموا الرؤية الحرارية [T] في العاصفة ودمّروا أبراج الإشارة الثلاثة!',
    radioMid: 'Frozen river crossings ahead—watch for patrolling scout tanks on the logging trail.',
    radioMidAr: 'معابر جليدية أمامكم — انتبهوا لدوريات الاستطلاع على طريق الغابة.',
  },
  {
    id: 'w06_italy_cassino',
    country: 'Italy',
    countryAr: 'إيطاليا',
    countryFlag: '🇮🇹',
    region: 'europe',
    biome: 'ash_foundry',
    objectiveKind: 'destroy_targets',
    historicalDate: '11–18 May 1944',
    historicalDateAr: '11 – 18 مايو 1944',
    location: 'Monte Cassino & Liri Valley',
    locationAr: 'مونتي كاسينو ووادي ليري',
    belligerents: 'Allied Armies (Diadem) vs German 10th Army',
    belligerentsAr: 'جحافل الحلفاء ضد الجيش الألماني العاشر',
    title: 'Breakthrough at Monte Cassino',
    titleAr: 'اختراق خط غوستاف ومونتي كاسينو',
    subtitle: 'Gustav Line Ruins · Urban Rubble & Mountain Valley',
    subtitleAr: 'أنقاض كاسينو · القتال وسط الركام والحصون الجبلية',
    storyBrief:
      'For months the Gustav Line blocked the road to Rome. Push armor through the bombed ruins of Cassino town and the fortified bunkers guarding the Liri Valley corridor.',
    storyBriefAr:
      'لشهور طويلة أغلق خط غوستاف المحصن الطريق نحو روما. اقتحم بالدبابات شوارع كاسينو المهدمة والمخابئ الأسمنتية التي تحرس مدخل وادي ليري.',
    victoryEpilogue:
      'The Gustav Line cracked at last, opening the Liri Valley highway straight toward Rome.',
    victoryEpilogueAr:
      'انهار خط غوستاف أخيراً وانفتح طريق وادي ليري نحو العاصمة روما.',
    historicalFacts: [
      'Operation Diadem coordinated Polish, British, Canadian, Indian, and French forces.',
      'Turretless Panther bunkers ("Pantherturm") were buried flush in rubble along the Liri Valley.',
      'Smoke screens and Bailey bridges over the Rapido River unlocked armored movement.',
    ],
    historicalFactsAr: [
      'شاركت في عملية «دياديم» فيالق بولندية وبريطانية وكندية وهندية وفرنسية معاً.',
      'دُفنت أبراج دبابات بانثر داخل الخرسانة والركام لإيقاف المدرعات المهاجمة.',
      'مهّدت سواتر الدخان والجسور العسكرية فوق نهر رابيدو لاندفاع الدبابات.',
    ],
    commander: 'Liri Valley Command',
    commanderAr: 'قيادة وادي ليري',
    radioLead: 'Clear the buried bunkers and heavy armor blocking the rubble streets of Cassino!',
    radioLeadAr: 'دمّروا المخابئ المدفونة والمدرعات الثقيلة التي تغلق شوارع كاسينو المدمرة!',
    radioMid: 'Smoke [F] helps mask your approach between the shattered town blocks.',
    radioMidAr: 'استخدموا الدخان [F] للتمويه أثناء التنقل بين المباني المهدمة.',
  },
  {
    id: 'w07_iraq_73easting',
    country: 'Iraq',
    countryAr: 'العراق',
    countryFlag: '🇮🇶',
    region: 'arab_mena',
    biome: 'desert_gorge',
    objectiveKind: 'destroy_targets',
    historicalDate: '26 February 1991',
    historicalDateAr: '26 فبراير 1991',
    location: '73 Easting Grid Line, Southern Iraq',
    locationAr: 'خط طول 73 شرقاً، جنوب العراق',
    belligerents: '2nd Armored Cavalry Regiment vs Tawakalna Division',
    belligerentsAr: 'فوج الفرسان المدرع الثاني ضد فرقة توكلنا على الله',
    title: 'Battle of 73 Easting',
    titleAr: 'معركة 73 إيستنغ المدرعة',
    subtitle: 'Shamal Sandstorm · High-Speed Thermal Tank Warfare',
    subtitleAr: 'عاصفة الشمال الرملية · حرب الدبابات الحديثة بالرؤية الحرارية',
    storyBrief:
      'Advancing blindly through a fierce Shamal sandstorm at the 73 Easting map grid line, M1A1 Abrams and Bradley squadrons suddenly encountered dug-in T-72 formations along reverse desert slopes.',
    storyBriefAr:
      'وسط عاصفة رملية خانقة حجبت الرؤية على خط 73 شرقاً، اصطدمت أرتال الدبابات الحديثة وجهاً لوجه بكتائب متمترسة خلف المنحدرات الرملية في أشرس معركة مدرعة حديثة.',
    victoryEpilogue:
      'Thermal optics pierced the sandstorm, ending the Battle of 73 Easting as one of history’s fastest armored sweeps.',
    victoryEpilogueAr:
      'اخترقت المناظير الحرارية العاصفة الرملية وحسمت معركة 73 إيستنغ في ساعات معدودة.',
    historicalFacts: [
      'Thermal FLIR sights allowed tanks to spot buried armor through dense dust storms at 2+ km.',
      'GPS navigation guided formations across featureless desert ridges at full combat speed.',
      'Depleted-uranium sabot rounds (APCR) defeated turret armor at extreme desert ranges.',
    ],
    historicalFactsAr: [
      'سمحت المناظير الحرارية برصد الدبابات المتخندقة عبر العاصفة الرملية من مسافات بعيدة.',
      'وجّه نظام تحديد المواقع الأرتال المدرعة عبر الكثبان المتشابهة بدقة.',
      'حسمت قذائف الطاقة الحركية الخارقة (APCR) الاشتباكات بعيدة المدى.',
    ],
    commander: 'Eagle Troop Net',
    commanderAr: 'شبكة سرية النسر',
    radioLead: 'Sandstorm visibility dropping—engage [T] FLIR Thermal Sight and clear the 73 Easting ridge!',
    radioLeadAr: 'العاصفة تشتد — فعّلوا الرؤية الحرارية [T] واكتسحوا خط دفاع 73 شرقاً!',
    radioMid: 'Dug-in tanks behind the east berm! Fire [3] APCR sabot rounds!',
    radioMidAr: 'دبابات متمترسة خلف الساتر الشرقي! استهدفوها بقذائف [3] APCR الخارقة!',
    atmoOverride: { fogColor: '#c99352', fogDensity: 0.00165 },
  },
  {
    id: 'w08_france_arracourt',
    country: 'France',
    countryAr: 'فرنسا',
    countryFlag: '🇫🇷',
    region: 'europe',
    biome: 'verdant_front',
    objectiveKind: 'destroy_targets',
    historicalDate: '18–29 September 1944',
    historicalDateAr: '18 – 29 سبتمبر 1944',
    location: 'Arracourt, Lorraine Countryside',
    locationAr: 'أراكورت، إقليم اللورين الفرنسي',
    belligerents: 'US 4th Armored Division vs 5th Panzer Army',
    belligerentsAr: 'الفرقة المدرعة الأمريكية الرابعة ضد جيش البانزر الخامس',
    title: 'Battle of Arracourt',
    titleAr: 'معركة أراكورت (تلال اللورين)',
    subtitle: 'Lorraine Mist & Green Hills · Tactical Flanking Mastery',
    subtitleAr: 'ضباب اللورين والمروج الخضراء · فن الالتفاف المدرع',
    storyBrief:
      'German Panzer brigades launched surprise counterattacks with new Panther tanks into Patton’s Third Army flanks. Use the green ridges and morning fog of Lorraine to ambush Panthers from their vulnerable side armor.',
    storyBriefAr:
      'شنّت ألوية البانزر هجوماً مضاداً بدبابات بانثر عبر مروج اللورين الخضراء. استغلّ الضباب الصباحي والتلال العشبية للالتفاف وضرب الجوانب المكشوفة للدبابات الثقيلة.',
    victoryEpilogue:
      'Creighton Abrams’ tank battalions outmaneuvered the heavier Panthers across Lorraine, shattering two Panzer brigades.',
    victoryEpilogueAr:
      'تفوّقت المناورة والتكتيك في أراكورت وتم تدمير لواءي بانزر رغم ثقل دروعهما.',
    historicalFacts: [
      'Morning ground fog neutralized the Panther’s long-range gun advantage.',
      'Close air support (P-47 Thunderbolt strikes) broke armored columns once the mist cleared.',
      'Lt. Col. Creighton Abrams led aggressive hull-down flank maneuvers around French farmhouses.',
    ],
    historicalFactsAr: [
      'ألغى ضباب الصباح الكثيف أفضلية المدى البعيد لمدافع البانثر.',
      'حسمت غارات الدعم الجوي القريب الأرتال المكشوفة فور انقشاع الضباب.',
      'أدارت الكتائب مناورات التفاف سريعة حول القرى والتلال الخضراء.',
    ],
    commander: '4th Armored Tactical',
    commanderAr: 'القيادة المدرعة الرابعة',
    radioLead: 'Use hills to hide your hull and flank the Panthers—call [B] CAS strike when they mass!',
    radioLeadAr: 'احتموا بالتلال والتفّوا على دبابات بانثر — واطلبوا القصف الجوي [B] عند تجمعها!',
    radioMid: 'Fog lifting over Lorraine farms—watch the northern treeline!',
    radioMidAr: 'الضباب ينقشع عن مزارع اللورين — راقبوا حافة الغابة شمالاً!',
  },
  {
    id: 'w09_tunisia_kasserine',
    country: 'Tunisia',
    countryAr: 'تونس',
    countryFlag: '🇹🇳',
    region: 'arab_mena',
    biome: 'desert_gorge',
    objectiveKind: 'capture_zones',
    historicalDate: '19–24 February 1943',
    historicalDateAr: '19 – 24 فبراير 1943',
    location: 'Kasserine Pass, Dorsal Atlas Mountains',
    locationAr: 'ممر القصرين، جبال الأطلس التونسية',
    belligerents: 'Afrika Korps (Rommel) vs Allied II Corps',
    belligerentsAr: 'فيلق إفريقيا (روميل) ضد الفيلق الثاني للحلفاء',
    title: 'Battle of Kasserine Pass',
    titleAr: 'معركة ممر القصرين التاريخية',
    subtitle: 'Atlas Mountain Gorge · Desert Canyon Defense & Counterattack',
    subtitleAr: 'مضيق جبال القصرين · معارك الممرات الصحراوية في تونس',
    storyBrief:
      'Rommel’s Panzers pushed through the rugged 3-kilometer Kasserine gorge in Tunisia’s Dorsal Mountains. Reclaim the two strategic canyon supply dumps and silence the northern pass command post.',
    storyBriefAr:
      'اندفعت المدرعات عبر ممر القصرين الوعر بين جبال الأطلس التونسية. استعدْ مستودعي الإمداد في الممر الجبلي وحطم نقطة القيادة المحصنة لمنع سقوط الممر.',
    victoryEpilogue:
      'Massed artillery on the exit hills broke the advance, saving Allied logistics across Tunisia.',
    victoryEpilogueAr:
      'أوقفت المدفعية والهجمات المضادة الاختراق عند مخرج القصرين.',
    historicalFacts: [
      'Kasserine Pass was the first large-scale armored clash between US and German forces in WWII.',
      'Steep mountain walls funneled tanks through narrow rocky chokepoints.',
      'Heavy artillery coordination on the Sbiba and Thala approaches halted the breakout.',
    ],
    historicalFactsAr: [
      'شهد ممر القصرين أول اشتباك مدرع واسع بين القوات الأمريكية وفيلق روميل.',
      'حصرت الجبال الوعرة حركة الدبابات في ممرات صخرية ضيقة.',
      'أوقفت البطارية المدفعية المركزة عند طالة وسبيبة تقدم المدرعات.',
    ],
    commander: 'Atlas Pass HQ',
    commanderAr: 'قيادة ممر الأطلس',
    radioLead: 'Reclaim the east and west pass depots and knock out the gorge command bunker!',
    radioLeadAr: 'استعيدوا مستودعي الممر الشرقي والغربي ودمّروا مخبأ القيادة في المضيق!',
    radioMid: 'Panzer assault rolling down the pass floor—hold the ridge exits!',
    radioMidAr: 'هجوم مدرع يهبط عبر أرضية الممر — أغلقوا مخارج التلال!',
  },
  {
    id: 'w10_ukraine_brody',
    country: 'Ukraine',
    countryAr: 'أوكرانيا',
    countryFlag: '🇺🇦',
    region: 'europe',
    biome: 'twilight_bridge',
    objectiveKind: 'destroy_targets',
    historicalDate: '23–30 June 1941',
    historicalDateAr: '23 – 30 يونيو 1941',
    location: 'Brody–Dubno–Lutsk Triangle, Volhynia',
    locationAr: 'مثلث برودي – دوبنو – لوتسك، فولينيا',
    belligerents: 'Southwestern Front Mechanized Corps vs 1st Panzer Group',
    belligerentsAr: 'الفيلق الآلي السوفيتي ضد مجموعة البانزر الأولى',
    title: 'Battle of Brody (Dubno Tank Clash)',
    titleAr: 'معركة برودي – دوبنو المدرعة الكبرى',
    subtitle: 'Volhynia River Basin · 1941 Heavy Armor Collision',
    subtitleAr: 'حوض أنهار فولينيا · أضخم صدام مدرع عام 1941',
    storyBrief:
      'More than 3,000 tanks collided across the river crossings and marshy plains of Brody and Dubno in June 1941. Breakthrough across the river bridge and hold off 1st Panzer Group.',
    storyBriefAr:
      'تصادمت أكثر من 3,000 دبابة عبر جسور الأنهار وسهول برودي ودوبنو في يونيو 1941. اعبر الجسر وواجه موجات الدبابات الثقيلة والمتوسطة على الضفة المقابلة.',
    victoryEpilogue:
      'The Dubno counter-thrust bought precious days, delaying the advance along the Kiev highway.',
    victoryEpilogueAr:
      'كسب الهجوم المضاد في برودي أياماً ثمينة أخّرت الاندفاع نحو كييف.',
    historicalFacts: [
      'Even larger in raw tank numbers at opening phase than Kursk, involving ~3,500 armored vehicles.',
      'Heavy KV-1 and T-34 tanks proved impervious to light 37mm anti-tank fire.',
      'Air superiority and fuel shortages across Volhynia swamps proved decisive.',
    ],
    historicalFactsAr: [
      'تُعد من أضخم معارك الدبابات عدداً بأكثر من 3,500 آلية مدرعة متناحرة.',
      'أظهرت دبابات T-34 وKV-1 مناعة مذهلة أمام المدافع المضادة عيار 37مم.',
      'لعبت الأنهار ونقص الوقود والقصف الجوي دوراً حاسماً في مصير المعركة.',
    ],
    commander: 'Volhynia Front Command',
    commanderAr: 'قيادة جبهة فولينيا',
    radioLead: 'Cross the Volhynia river bridge and engage the converging Panzer columns!',
    radioLeadAr: 'اعبروا جسر نهر فولينيا واشتبكوا مع أرتال المدرعات الزاحفة!',
    radioMid: 'Heavy armor spotted holding the far timberline—coordinate heavy [Q] shots!',
    radioMidAr: 'مدرعات ثقيلة متمركزة عند حافة الأشجار البعيدة — استخدموا القذيفة الثقيلة [Q]!',
  },
  {
    id: 'w11_kuwait_mutla',
    country: 'Kuwait',
    countryAr: 'الكويت',
    countryFlag: '🇰🇼',
    region: 'arab_mena',
    biome: 'ash_foundry',
    objectiveKind: 'capture_zones',
    historicalDate: '25–27 February 1991',
    historicalDateAr: '25 – 27 فبراير 1991',
    location: 'Mutla Ridge & Kuwait International Airport',
    locationAr: 'مرتفع المطلاع ومطار الكويت الدولي',
    belligerents: 'Coalition & Kuwaiti Armor vs Retreating Divisions',
    belligerentsAr: 'القوات الكويتية والتحالف ضد الأرتال المنسحبة',
    title: 'Battle of Mutla Ridge & Airport',
    titleAr: 'معركة مرتفع المطلاع ومطار الكويت',
    subtitle: 'Oil-Smoke Twilight · Airfield Hangars & Highway Ridge',
    subtitleAr: 'سماء دخان الآبار · حظائر المطار وممر المطلاع',
    storyBrief:
      'Beneath skies darkened by burning oil wells, Kuwaiti Chieftain and Coalition tanks drove straight toward Kuwait International Airport hangars and the strategic Mutla Ridge escarpment.',
    storyBriefAr:
      'تحت سماء ملبدة بدخان آبار النفط، تقدمت الدبابات الكويتية وقوات التحالف نحو حظائر مطار الكويت ومرتفع المطلاع الاستراتيجي لحسم تحرير العاصمة.',
    victoryEpilogue:
      'Mutla Ridge and Kuwait City’s airport terminals were secured, sealing the liberation.',
    victoryEpilogueAr:
      'تم تأمين مرتفع المطلاع ومطار الكويت بالكامل وإعلان تحرير البلاد.',
    historicalFacts: [
      'Burning oil fields created pitch-black midday skies requiring thermal targeting.',
      'Marine M60A1 and Kuwaiti armored brigades battled over fortified airport hangars.',
      'Controlling the single paved ridge highway out of Kuwait City cut off heavy columns.',
    ],
    historicalFactsAr: [
      'حجب دخان آبار النفط ضوء النهار فكان الاعتماد على التصويب الحراري ضرورياً.',
      'شهد محيط المطار وحظائره اشتباكات مباشرة بين دبابات القتال الرئيسية.',
      'شكّل مرتفع المطلاع عقدة المواصلات الوحيدة نحو الشمال.',
    ],
    commander: 'Kuwait Liberation Force',
    commanderAr: 'قوة تحرير الكويت',
    radioLead: 'Advance past the hangars, seize both ridge fuel depots, and clear the command bunker!',
    radioLeadAr: 'تقدّموا بمحاذاة الحظائر، استعيدوا المستودعين وحطموا مخبأ القيادة!',
    radioMid: 'Dense oil smoke ahead—use [T] FLIR Thermal Sight to spot armored ambushes!',
    radioMidAr: 'دخان كثيف يغطي الميدان — فعّلوا الرؤية الحرارية [T] لكشف الكمائن!',
  },
  {
    id: 'w12_belgium_bastogne',
    country: 'Belgium',
    countryAr: 'بلجيكا',
    countryFlag: '🇧🇪',
    region: 'europe',
    biome: 'blizzard_radar',
    objectiveKind: 'defend_convoy',
    historicalDate: '20–26 December 1944',
    historicalDateAr: '20 – 26 ديسمبر 1944',
    location: 'Bastogne & Celles, Belgian Ardennes',
    locationAr: 'باستون وسيل، غابات الأردين البلجيكية',
    belligerents: '4th Armored & 101st Airborne vs 5th Panzer Army',
    belligerentsAr: 'الفرقة المدرعة الرابعة والمظليون ضد جيش البانزر الخامس',
    title: 'Battle of the Bulge (Bastogne Relief)',
    titleAr: 'معركة الثغرة (فك حصار باستون)',
    subtitle: 'Snowy Ardennes Pine Woods · Armored Rescue Push',
    subtitleAr: 'غابات الأردين الثلجية · اختراق الحصار الشتوي',
    storyBrief:
      'In December 1944 snowdrifts of the Belgian Ardennes, escort Patton’s relief column north along frozen pine valleys to break the ring around Bastogne while stopping the Panzer tip at Celles.',
    storyBriefAr:
      'وسط ثلوج غابات الأردين البلجيكية في ديسمبر 1944، رافق رتل الإمداد المدرع لكسر الطوق المضروب حول باستون وصد طلائع البانزر عند سيل.',
    victoryEpilogue:
      'The Cobra King tank crashed into the Bastogne perimeter, breaking the siege and turning the Bulge.',
    victoryEpilogueAr:
      'اخترقت دبابة الطليعة حصار باستون وحسمت معركة الثغرة في الأردين.',
    historicalFacts: [
      'A week of freezing fog grounded aircraft until skies cleared on 23 December.',
      '2nd Panzer Division ran out of fuel just 4 miles short of the Meuse River at Celles.',
      'Sherman Jumbo "Cobra King" punched through snow-clogged lanes into Bastogne on 26 December.',
    ],
    historicalFactsAr: [
      'أوقف الضباب المتجمد الطيران لأسبوع كامل قبل أن تنقشع السماء يوم 23 ديسمبر.',
      'نفد وقود طليعة البانزر عند قرية سيل على بُعد أميال قليلة من نهر الميز.',
      'وصلت دبابة «كوبرا كينغ» لفك حصار باستون يوم 26 ديسمبر 1944.',
    ],
    commander: 'Third Army Relief',
    commanderAr: 'طليعة فك الحصار',
    radioLead: 'Guard the relief tank through the snowy pines—reach the Bastogne perimeter waypoint!',
    radioLeadAr: 'احموا الدبابة المرافقة وسط غابات الصنوبر الثلجية حتى نقطة باستون!',
    radioMid: 'Skies clearing—[B] Close Air Support is available to smash their heavy armor!',
    radioMidAr: 'السماء تنقشع الآن — القصف الجوي [B] جاهز لضرب دباباتهم الثقيلة!',
  },
  {
    id: 'w13_libya_gazala',
    country: 'Libya',
    countryAr: 'ليبيا',
    countryFlag: '🇱🇾',
    region: 'arab_mena',
    biome: 'desert_gorge',
    objectiveKind: 'destroy_targets',
    historicalDate: '26 May – 21 June 1942',
    historicalDateAr: '26 مايو – 21 يونيو 1942',
    location: 'Gazala Line & Bir Hakeim, Cyrenaica',
    locationAr: 'خط غزالة وبئر حكيم، برقة الليبية',
    belligerents: 'Panzerarmee Afrika vs Eighth Army Armored Brigades',
    belligerentsAr: 'فيلق إفريقيا ضد الألوية المدرعة بالجيش الثامن',
    title: 'Battle of Gazala (The Cauldron)',
    titleAr: 'معركة غزالة والمرجل الصحراوي',
    subtitle: 'Cyrenaica Desert Boxes · Fluid Mobile Tank Warfare',
    subtitleAr: 'صحراء برقة الليبية · حرب المناورة المفتوحة في المرجل',
    storyBrief:
      'Sweeping south around Bir Hakeim before colliding in the famed "Cauldron" west of Tobruk, Grant, Crusader, and Panzer III/IV squadrons fought swirling desert engagements over ridge lines.',
    storyBriefAr:
      'في صحراء برقة شرق ليبيا، التفّت الأرتال المدرعة جنوب بئر حكيم لتشتبك في معركة «المرجل» المفتوحة غرب طبرق وسط الكثبان والمواقع الصحراوية المحصنة.',
    victoryEpilogue:
      'The desert Cauldron battle concluded, reshaping the struggle along the Libyan coastal highway.',
    victoryEpilogueAr:
      'حُسمت معركة المرجل في غزالة، المعركة التي رسّخت عقيدة المناورة الصحراوية.',
    historicalFacts: [
      'Free French forces held the southern fortified box at Bir Hakeim for 16 days.',
      'M3 Grant tanks introduced high-velocity 75mm guns capable of matching long-barrel Panzer IVs.',
      'Supply lines routed through gaps cleared in the Gazala minefields decided endurance.',
    ],
    historicalFactsAr: [
      'صمد موقع بئر حكيم الصحراوي 16 يوماً في أقصى الطرف الجنوبي للخط.',
      'ظهرت دبابات غرانت بمدفعها عيار 75مم لمواجهة البانزر في الصحراء المفتوحة.',
      'شكّلت طرق الإمداد عبر ثغرات حقل الألغام شريان الحياة للأرتال.',
    ],
    commander: 'Gazala Operations',
    commanderAr: 'عمليات صحراء برقة',
    radioLead: 'High-speed desert clash! Keep moving across the Cauldron and flank their heavy tanks.',
    radioLeadAr: 'معركة مناورة صحراوية مفتوحة! واصلوا الحركة واستخدموا التسارع [Shift] للالتفاف!',
    radioMid: 'Sandstorm gusts rising—watch your flank near the oasis palms!',
    radioMidAr: 'رياح رملية تشتد — احذروا الالتفاف قرب واحات النخيل!',
  },
  {
    id: 'w14_germany_seelow',
    country: 'Germany',
    countryAr: 'ألمانيا',
    countryFlag: '🇩🇪',
    region: 'europe',
    biome: 'twilight_bridge',
    objectiveKind: 'defeat_boss',
    historicalDate: '16–19 April 1945',
    historicalDateAr: '16 – 19 أبريل 1945',
    location: 'Seelow Heights & Oder River, Brandenburg',
    locationAr: 'مرتفعات سيلو ونهر الأودر، براندنبورغ',
    belligerents: '1st Belorussian Front vs 9th German Army',
    belligerentsAr: 'الجبهة البيلوروسية الأولى ضد الجيش الألماني التاسع',
    title: 'Battle of the Seelow Heights',
    titleAr: 'معركة مرتفعات سيلو (بوابة برلين)',
    subtitle: 'Flooded Oder Basin · Searchlights & Super-Heavy Bunker Boss',
    subtitleAr: 'نهر الأودر والمستنقعات · الكشافات الضوئية والحصون الثقيلة',
    storyBrief:
      'In the pre-dawn glow of 143 anti-aircraft searchlights blinding the Oder river floodplains, storm the steep terraced Seelow Heights and destroy the command Super-Heavy tank.',
    storyBriefAr:
      'تحت وهج 143 كشافاً مضاداً للطائرات فوق ضفاف نهر الأودر الموحلة، اقتحموا مرتفعات سيلو المحصنة بالمدافع المضادة للدروع وحطموا الدبابة القيادية الثقيلة.',
    victoryEpilogue:
      'The final fortified plateau east of Berlin gave way, opening the road into the capital.',
    victoryEpilogueAr:
      'سقطت آخر سلسلة مرتفعات محصنة شرق برلين وانفتح الطريق نحو العاصمة.',
    historicalFacts: [
      'Spring floods turned the Oderbruch flatlands into deep mud slowing armored columns.',
      'Nine thousand artillery pieces fired at dawn before the infantry and tank surge.',
      'Thick terraced defensive lines on the heights held off initial assaults for three days.',
    ],
    historicalFactsAr: [
      'حوّلت فيضانات الربيع سهل الأودربروخ إلى وحول أبطأت حركة المدرعات.',
      'مهدت تسعة آلاف قطعة مدفعية للهجوم الفجري عبر النهر.',
      'صمدت خطوط الخنادق المتدرجة على المرتفعات ثلاثة أيام طاحنة.',
    ],
    commander: 'Oder Bridgehead HQ',
    commanderAr: 'قيادة رأس جسر الأودر',
    radioLead: 'Cross the Oder bridge and defeat the fortified Super-Heavy command dreadnought!',
    radioLeadAr: 'اعبروا جسر الأودر ودمّروا الدبابة القيادية العملاقة على المرتفعات!',
    radioMid: 'Heavy 88mm batteries and Tiger escorts defending the heights—keep moving!',
    radioMidAr: 'بطاريات ثقيلة تحمي قمة المرتفع — حافظوا على الحركة والمناورة!',
    bossName: 'Jagdtiger Fortress Command',
    bossNameAr: 'حصن قيادة البانزر الثقيل',
  },
  {
    id: 'w15_jordan_karameh',
    country: 'Jordan',
    countryAr: 'الأردن',
    countryFlag: '🇯🇴',
    region: 'arab_mena',
    biome: 'twilight_bridge',
    objectiveKind: 'defend_convoy',
    historicalDate: '21 March 1968',
    historicalDateAr: '21 مارس 1968',
    location: 'Al-Karameh & King Hussein Bridge, Jordan Valley',
    locationAr: 'الكرامة وجسر الملك حسين، غور الأردن',
    belligerents: 'Jordanian 1st Infantry & 60th Armored Brigade vs Armored Task Force',
    belligerentsAr: 'الجيش العربي الأردني (اللواء 60 المدرع) ضد رتل الإنزال المدرع',
    title: 'Battle of Karameh',
    titleAr: 'معركة الكرامة الخالدة',
    subtitle: 'Jordan Valley Bridges · Ridge Artillery & Armored Defense',
    subtitleAr: 'غور الأردن وجسر النهر · ملحمة المدفعية واللواء 60 المدرع',
    storyBrief:
      'Defending the Jordan Valley crossing and the eastern Balqa heights overlooking Karameh, M48 Patton armored units and ridge artillery halted an advancing mechanized crossing.',
    storyBriefAr:
      'في غور الأردن ومرتفعات البلقاء المطلة على الكرامة في 21 مارس 1968، تصدّت كتائب الدبابات والمدفعية الأردنية على المرتفعات لعبور الرتل المدرع فوق نهر الأردن.',
    victoryEpilogue:
      'After intense tank-to-tank duels and accurate ridge fire, the crossing was pushed back across the river.',
    victoryEpilogueAr:
      'بعد مبارزات دبابات شرسة وقصف مدفعي دقيق من المرتفعات، انسحبت الأرتال عبر النهر.',
    historicalFacts: [
      'Positioned along steep Jordan Valley escarpments overlooking the Allenby/King Hussein bridge.',
      'Direct-fire Patton tanks and 155mm artillery batteries targeted river crossing bottlenecks.',
      'Heavy fog and mud along the Jordan riverbanks slowed mechanized maneuver.',
    ],
    historicalFactsAr: [
      'تموضعت الدفاعات على سفوح البلقاء المطلة مباشرة على معبر النهر.',
      'استهدفت دبابات باتون ومدفعية الميدان نقاط الاختناق على الجسر.',
      'أثّرت الضفاف الطينية والضباب الصباحي على سرعة الأرتال العابرة.',
    ],
    commander: '60th Armored Net',
    commanderAr: 'شبكة اللواء 60 المدرع',
    radioLead: 'Escort our forward tank column to the bridgehead and stop enemy armor along the banks!',
    radioLeadAr: 'رافقوا الدبابة الحليفة نحو رأس الجسر وأوقفوا تقدم المدرعات على الضفتين!',
    radioMid: 'Direct artillery support on the valley floor—dodge incoming red barrage rings!',
    radioMidAr: 'تبادل قصف مدفعي في أرضية الغور — تجنّبوا دوائر القصف الحمراء!',
  },
  {
    id: 'w16_poland_studzianki',
    country: 'Poland',
    countryAr: 'بولندا',
    countryFlag: '🇵🇱',
    region: 'europe',
    biome: 'verdant_front',
    objectiveKind: 'capture_zones',
    historicalDate: '9–16 August 1944',
    historicalDateAr: '9 – 16 أغسطس 1944',
    location: 'Studzianki, Vistula Magnuszew Bridgehead',
    locationAr: 'ستودزيانكي، رأس جسر فيستولا البولندي',
    belligerents: '1st Polish Armored Brigade vs Hermann Göring Panzer Division',
    belligerentsAr: 'اللواء المدرع البولندي الأول ضد فرقة بانزر هيرمان غورينغ',
    title: 'Battle of Studzianki',
    titleAr: 'معركة ستودزيانكي (غابات فيستولا)',
    subtitle: 'Polish Meadows & Pine Woods · T-34/85 vs Panther Showdown',
    subtitleAr: 'مروج وغابات بولندا · مواجهة T-34/85 ضد بانثر',
    storyBrief:
      'Crossing the Vistula River into the forested glades around Studzianki village, Polish armored crews fought week-long close-quarter forest ambushes to hold the bridgehead against elite Panzer units.',
    storyBriefAr:
      'على الضفة الغربية لنهر فيستولا وسط القرى والغابات الخضراء في ستودزيانكي، خاضت أطقم الدبابات البولندية معارك غابات ضارية لأسبوع كامل للدفاع عن رأس الجسر.',
    victoryEpilogue:
      'Studzianki held firm and was later honored as Studzianki Pancerne — "Armored Studzianki".',
    victoryEpilogueAr:
      'صمدت ستودزيانكي وسُمّيت تكريماً لتلك الملحمة «ستودزيانكي المدرعة».',
    historicalFacts: [
      'Dense pine groves and farm villages reduced tank duels to under 300 meters.',
      'Over 40 German tanks and assault guns were knocked out around the forest clearings.',
      'Secured the vital Magnuszew bridgehead used for the January 1945 Vistula–Oder push.',
    ],
    historicalFactsAr: [
      'قلّصت الغابات والقرى مسافة الاشتباك بين الدبابات إلى أقل من 300 متر.',
      'تم تدمير أكثر من 40 دبابة ومدفع اقتحام في ممرات الغابة.',
      'أصبح رأس الجسر نقطة الانطلاق الكبرى لهجوم يناير 1945.',
    ],
    commander: '1st Polish Armored',
    commanderAr: 'اللواء المدرع البولندي الأول',
    radioLead: 'Use the pine forest cover around Studzianki, capture both depots, and clear their HQ bunker!',
    radioLeadAr: 'استغلوا أشجار الغابة حول ستودزيانكي، سيطروا على المستودعين وحطموا مخبأ القيادة!',
    radioMid: 'Enemy Panthers pushing through the village crossroads—watch your corners!',
    radioMidAr: 'دبابات بانثر تتسلل عبر مفترق القرية — احموا جوانبكم!',
  },
  {
    id: 'w17_algeria_eldjorf',
    country: 'Algeria',
    countryAr: 'الجزائر',
    countryFlag: '🇩🇿',
    region: 'arab_mena',
    biome: 'desert_gorge',
    objectiveKind: 'disable_radars',
    historicalDate: '22–29 September 1955',
    historicalDateAr: '22 – 29 سبتمبر 1955',
    location: 'El Djorf, Nementcha Mountains (Tébessa)',
    locationAr: 'الجرف، جبال النمامشة (تبسة الجزائرية)',
    belligerents: 'ALN Aurès-Nementcha Forces vs Armored & Air Task Force',
    belligerentsAr: 'جيش التحرير (المنطقة الأولى) ضد الأرتال المدرعة والمدفعية',
    title: 'Battle of El Djorf (Nementcha Canyon)',
    titleAr: 'معركة الجرف الكبرى (جبال النمامشة)',
    subtitle: 'Saharan Atlas Canyons · Fortified Caves & Mountain Ridges',
    subtitleAr: 'أخاديد جبال النمامشة · معركة الجرف في تبسة',
    storyBrief:
      'In the dramatic rocky canyons and desert ridges of El Djorf near Tébessa, break through fortified ridge observation posts and silence the three mountain artillery signal stations.',
    storyBriefAr:
      'في الأخاديد الصخرية الوعرة لجبال النمامشة بمنطقة الجرف قرب تبسة، اخترق التحصينات الجبلية ودمّر محطات الرصد والإشارة الثلاث التي توجه المدفعية في الوادي.',
    victoryEpilogue:
      'Despite intense bombardment across the canyons of El Djorf, the defenders pierced the encirclement.',
    victoryEpilogueAr:
      'رغم القصف المكثف في أخاديد الجرف، كُسِر الطوق وبقيت المعركة علامة فارقة.',
    historicalFacts: [
      'Known as the "Mother of Battles" of the Algerian Revolution for its fierce 8-day defense.',
      'Steep limestone canyon walls neutralized heavy vehicle encirclements.',
      'Night breakouts across mountain passes preserved the main force from heavy armor.',
    ],
    historicalFactsAr: [
      'لُقّبت معركة الجرف بأم المعارك لصمودها الأسطوري ثمانية أيام متتالية.',
      'أعاقت الجروف الصخرية الشاهقة التفاف الآليات الثقيلة.',
      'سمح الانسحاب الليلي التكتيكي عبر الممرات الجبلية بكسر الحصار.',
    ],
    commander: 'Aurès Canyon Net',
    commanderAr: 'شبكة قطاع النمامشة',
    radioLead: 'Climb the rocky canyon approaches and knock out the 3 ridge observation radar towers!',
    radioLeadAr: 'تقدّموا عبر الممرات الصخرية ودمّروا أبراج الرصد والإشارة الثلاثة!',
    radioMid: 'Artillery fire landing in the gorge—keep moving with [Shift] boost!',
    radioMidAr: 'قصف مدفعي يسقط في الأخدود — واصلوا المناورة بالتسارع [Shift]!',
  },
  {
    id: 'w18_india_asaluttar',
    country: 'India',
    countryAr: 'الهند',
    countryFlag: '🇮🇳',
    region: 'asia_africa',
    biome: 'verdant_front',
    objectiveKind: 'destroy_targets',
    historicalDate: '8–10 September 1965',
    historicalDateAr: '8 – 10 سبتمبر 1965',
    location: 'Asal Uttar, Punjab Plains',
    locationAr: 'أسل أوتار، سهول البنجاب الهندية',
    belligerents: 'Indian 4th Mountain & 2nd Armored vs 1st Armored Division',
    belligerentsAr: 'الفرقة الهندية واللواء المدرع الثاني ضد الفرقة المدرعة الأولى',
    title: 'Battle of Asal Uttar',
    titleAr: 'معركة أسل أوتار (مقبرة الدبابات)',
    subtitle: 'Green Punjab Cane Fields · Horseshoe Armor Trap',
    subtitleAr: 'سهول البنجاب الخضراء · كمين حدوة الحصان المدرع',
    storyBrief:
      'Defenders breached the canal embankments to flood the lush green sugarcane fields of Asal Uttar, funneling an entire Patton tank division straight into a deadly horseshoe of Centurion and Sherman tanks.',
    storyBriefAr:
      'تم فتح سدود الري لغمر سهول القصب الخضراء في أسل أوتار وتحويلها إلى مستنقع حاصر الدبابات المهاجمة داخل كمين على شكل حدوة حصان.',
    victoryEpilogue:
      'Nearly 100 tanks were captured or destroyed at Patton Nagar, halting the Punjab thrust.',
    victoryEpilogueAr:
      'أحكم الكمين المدرع قبضته وأوقف الاندفاع عبر سهول البنجاب.',
    historicalFacts: [
      'Flooding irrigation canals turned dry fields into tank-trapping mud overnight.',
      'Centurions stood camouflaged inside tall green sugarcane crops waiting at point-blank range.',
      'Havildar Abdul Hamid famously destroyed multiple Patton tanks with a jeep-mounted recoilless rifle.',
    ],
    historicalFactsAr: [
      'حوّلت مياه قنوات الري الحقول إلى أوحال شلّت الدبابات الثقيلة.',
      'تخفت الدبابات داخل حقول القصب الخضراء الكثيفة لاقتناص الأهداف عن قرب.',
      'أصبح الكمين معروفاً تاريخياً بمقبرة دبابات باتون في البنجاب.',
    ],
    commander: 'Punjab Sector HQ',
    commanderAr: 'قيادة قطاع البنجاب',
    radioLead: 'Lure the incoming heavy column into the green horseshoe valley and destroy every tank!',
    radioLeadAr: 'استدرجوا الأرتال الثقيلة إلى داخل الوادي الأخضر ودمّروا كافة الدبابات!',
    radioMid: 'Heavy tanks bogging down in the center meadow—strike their flanks!',
    radioMidAr: 'الدبابات الثقيلة تتعثر في وسط المرج — اضربوا أجنحتها الآن!',
  },
  {
    id: 'w19_austria_vienna',
    country: 'Austria',
    countryAr: 'النمسا',
    countryFlag: '🇦🇹',
    region: 'europe',
    biome: 'ash_foundry',
    objectiveKind: 'capture_zones',
    historicalDate: '2–13 April 1945',
    historicalDateAr: '2 – 13 أبريل 1945',
    location: 'Vienna Arsenal & Danube Canal Bridges',
    locationAr: 'ترسانة فيينا وجسور قناة الدانوب',
    belligerents: '3rd Ukrainian Front Guards Tank Corps vs 6th SS Panzer Army',
    belligerentsAr: 'فيلق الدبابات الحرس ضد جيش البانزر السادس',
    title: 'Battle of Vienna',
    titleAr: 'معركة فيينا المدرعة (تحرير الدانوب)',
    subtitle: 'Imperial City & Industrial Quarter · Street-to-Street Tank Combat',
    subtitleAr: 'المصانع وجسور الدانوب · اقتحام الحواجز والترسانة',
    storyBrief:
      'Drive through Vienna’s outer factories, city parks, and the Arsenal quarter to seize the two fuel reserves and shatter the fortified flak-gun command bunker guarding the Imperial Bridge.',
    storyBriefAr:
      'تقدّم عبر أحياء المصانع والحدائق نحو ترسانة فيينا وقناة الدانوب، استولِ على مستودعي الوقود ودمّر مخبأ القيادة المحصن بمدافع الفلاك.',
    victoryEpilogue:
      'Paratroopers and vanguard tanks saved the Reichsbrücke intact as Vienna fell.',
    victoryEpilogueAr:
      'تم تأمين جسر الدانوب وسقطت آخر الدفاعات المحيطة بقلب فيينا.',
    historicalFacts: [
      'Massive concrete flak towers armed with 128mm twin guns fired directly at approaching armor.',
      'Street barricades and tramways forced tank-infantry teams to flank through parks.',
      'The Reichsbrücke was the only Danube bridge in Vienna saved before demolition.',
    ],
    historicalFactsAr: [
      'شاركت أبراج الفلاك الأسمنتية المسلحة بمدافع 128مم في قصف الدبابات مباشرة.',
      'أجبرت المتاريس في الشوارع الدبابات على الالتفاف عبر الحدائق والمصانع.',
      'أُنقذ جسر الرايخسبروكه من التفجير بعملية التفاف سريعة.',
    ],
    commander: 'Danube Guards Net',
    commanderAr: 'شبكة دبابات الدانوب',
    radioLead: 'Take the industrial fuel depots and shatter the Arsenal bunker guarding the canal!',
    radioLeadAr: 'سيطروا على مستودعي المصانع ودمّروا مخبأ الترسانة المطِل على القناة!',
    radioMid: 'Panzer ambush near the central hangars—clear street corners with HE rounds!',
    radioMidAr: 'كمين مدرع قرب الحظائر الصناعية — استخدموا قذائف [2] HE ضد المخابئ!',
  },
  {
    id: 'w20_norway_narvik',
    country: 'Norway',
    countryAr: 'النرويج',
    countryFlag: '🇳🇴',
    region: 'europe',
    biome: 'blizzard_radar',
    objectiveKind: 'disable_radars',
    historicalDate: '9 April – 8 June 1940',
    historicalDateAr: '9 أبريل – 8 يونيو 1940',
    location: 'Narvik & Bjørnfjell Arctic Pass',
    locationAr: 'نارفيك وممر بيورنفيل القطبي',
    belligerents: 'Norwegian 6th Division & Allies vs Mountain & Coastal Corps',
    belligerentsAr: 'الفرقة النرويجية السادسة والحلفاء ضد قوات الجبال',
    title: 'Battle of Narvik',
    titleAr: 'معركة نارفيك القطبية',
    subtitle: 'Arctic Fjords & Snow Peaks · Iron Ore Rail & Radar Hunt',
    subtitleAr: 'مضايق نارفيك الثلجية · القمم القطبية وأبراج الإشارة',
    storyBrief:
      'High above the icy Narvik fjords and the iron-ore railway toward Sweden, push light armor through blinding mountain snowdrifts to knock out three coastal and summit radar stations.',
    storyBriefAr:
      'فوق القمم الثلجية المطلة على مضيق نارفيك وسكة الحديد، اندفع عبر الثلوج والجبال القطبية لتدمير محطات الرادار والاتصال الثلاث المحصنة.',
    victoryEpilogue:
      'Narvik became the first major Allied ground victory of the war in Western Europe.',
    victoryEpilogueAr:
      'حُسمت جبهة نارفيك وسُجل أول انتصار بري كبير في الحملة النرويجية.',
    historicalFacts: [
      'Hotchkiss H39 light tanks landed at Bjerkvik in the first amphibious tank assault in Europe.',
      'Deep spring snowdrifts restricted vehicles to cleared mountain rail embankments.',
      'Fought across both fjord naval destroyers and sub-arctic mountain ridges.',
    ],
    historicalFactsAr: [
      'شهدت نارفيك أول إنزال برمائي للدبابات في أوروبا في مايو 1940.',
      'قيّدت الثلوج العميقة حركة الآليات حول المرتفعات وسكك الحديد.',
      'تداخل القتال البحري في المضيق مع معارك القمم الجبلية.',
    ],
    commander: '6th Mountain HQ',
    commanderAr: 'قيادة الشمال الجبلية',
    radioLead: 'Fight through the Arctic gale and destroy all 3 high-altitude radio radar arrays!',
    radioLeadAr: 'اخترقوا العاصفة القطبية ودمّروا أبراج الرادار الثلاثة على القمم!',
    radioMid: 'Snow squall ahead—switch on [T] FLIR Thermal to pick out white-camouflaged armor!',
    radioMidAr: 'عاصفة ثلجية أمامكم — فعّلوا الحراري [T] لكشف المدرعات المموهة بالثلج!',
  },
  {
    id: 'w21_morocco_annual',
    country: 'Morocco',
    countryAr: 'المغرب',
    countryFlag: '🇲🇦',
    region: 'arab_mena',
    biome: 'desert_gorge',
    objectiveKind: 'capture_zones',
    historicalDate: '22 July 1921',
    historicalDateAr: '22 يوليو 1921',
    location: 'Annual & Dhar Ubarran, Rif Mountains',
    locationAr: 'أنوال ودهار أوبران، جبال الريف المغربية',
    belligerents: 'Rif Forces (Abdelkrim al-Khattabi) vs Mechanized Column',
    belligerentsAr: 'مقاومة الريف (عبد الكريم الخطابي) ضد الحملة الميكانيكية',
    title: 'Battle of Annual (Rif Highlands)',
    titleAr: 'معركة أنوال التاريخية (جبال الريف)',
    subtitle: 'Arid Rif Passes · Mountain Outposts & Supply Escarpments',
    subtitleAr: 'ممرات جبال الريف · السيطرة على المواقع الحصينة',
    storyBrief:
      'Across the steep sun-baked passes between Igueriben and Annual in Morocco’s Rif Mountains, seize the twin desert supply outposts and breach the fortified hill command post.',
    storyBriefAr:
      'بين التلال والوديان الوعرة في جبال الريف المغربية عند أنوال وإغريبن، تقدّموا للسيطرة على نقطتي الإمداد وتدمير موقع القيادة المحصن على التل.',
    victoryEpilogue:
      'The decisive tactical triumph at Annual echoed worldwide as a masterclass in mountain terrain defense.',
    victoryEpilogueAr:
      'أثمر الانتصار التاريخي في أنوال عن سيطرة تامة على ممرات جبال الريف.',
    historicalFacts: [
      'Rif fighters cut water convoys between fortified hilltops before overwhelming Annual.',
      'Commanders used intimate knowledge of Rif canyons to ambush stretched supply columns.',
      'Captured artillery batteries were turned directly onto retreating hilltop redoubts.',
    ],
    historicalFactsAr: [
      'عزلت تكتيكات الريف خطوط المياه والإمداد بين التلال قبل اقتحام أنوال.',
      'استُغلت الممرات الجبلية الضيقة لتفكيك الأرتال الممتدة في الوادي.',
      'استُخدمت المدافع المغتنمة مباشرة ضد الحصون المتبقية.',
    ],
    commander: 'Rif Highland Command',
    commanderAr: 'قيادة مرتفعات الريف',
    radioLead: 'Take the flanking ridge depots and silence the central hilltop command bunker!',
    radioLeadAr: 'سيطروا على مستودعي الجناحين وحطموا مخبأ القيادة المركزي في أنوال!',
    radioMid: 'Mountain guns spotting our convoy—stay hull-down behind the rocks!',
    radioMidAr: 'مدفعية التلال ترصدنا — استتروا خلف الصخور والتضاريس!',
  },
  {
    id: 'w22_belarus_bagration',
    country: 'Belarus',
    countryAr: 'بيلاروسيا',
    countryFlag: '🇧🇾',
    region: 'europe',
    biome: 'verdant_front',
    objectiveKind: 'capture_zones',
    historicalDate: '24–29 June 1944',
    historicalDateAr: '24 – 29 يونيو 1944',
    location: 'Bobruisk & Berezina Forests',
    locationAr: 'بوبرويسك وغابات نهر بيريزينا',
    belligerents: '65th & 1st Guards Tank Corps vs 9th Army',
    belligerentsAr: 'فيلق الدبابات الحرس الأول ضد الجيش التاسع',
    title: 'Operation Bagration (Bobruisk)',
    titleAr: 'عملية باغراتيون (تطويق بوبرويسك)',
    subtitle: 'Berezina Pines & Log Roads · Giant Encirclement Pincer',
    subtitleAr: 'غابات بيريزينا · فكي الكماشة المدرعة الكبرى',
    storyBrief:
      'Constructing wooden corduroy roads across marshes considered impassable to armor, spearhead through the Belarusian forests to seize Bobruisk’s supply depots and snap shut the giant pincer.',
    storyBriefAr:
      'عبر جسور الأخشاب الممتدة فوق غابات ومستنقعات بيلاروسيا، اندفع بطليعة المدرعات لإغلاق فكي الكماشة حول بوبرويسك والسيطرة على مخازن الذخيرة والوقود.',
    victoryEpilogue:
      'The Bobruisk cauldron sealed, marking the collapse of Army Group Center across Belarus.',
    victoryEpilogueAr:
      'أُطبق الطوق الكامل على بوبرويسك وتهاوت الدفاعات عبر بيلاروسيا.',
    historicalFacts: [
      'Engineers laid miles of timber "fascine" log roads so heavy tanks could cross swamps.',
      'Launched exactly three years after the 1941 invasion, shattering 28 divisions.',
      'T-34/85s with external infantry riders raced 40 km deep behind enemy lines in two days.',
    ],
    historicalFactsAr: [
      'مدّ المهندسون أميالاً من طرق الأخشاب لعبور الدبابات الثقيلة فوق المستنقعات.',
      'أدّت العملية إلى تطويق وتدمير جبهة كاملة في أسابيع قليلة.',
      'تقدمت أرتال T-34/85 لعشرات الكيلومترات خلف الخطوط لعزل المعابر.',
    ],
    commander: 'Bagration Pincer HQ',
    commanderAr: 'قيادة عملية باغراتيون',
    radioLead: 'Push through the birch and pine clearings, capture both fuel depots, and seal the pocket!',
    radioLeadAr: 'اندفعوا عبر غابات الصنوبر، استولوا على المستودعين وأغلقوا الطوق!',
    radioMid: 'Breakout attempt spotted from the northern timberline—intercept now!',
    radioMidAr: 'محاولة اختراق للطوق من حافة الغابة شمالاً — اعترضوا الأرتال!',
  },
  {
    id: 'w23_iran_nasr',
    country: 'Iran',
    countryAr: 'إيران',
    countryFlag: '🇮🇷',
    region: 'arab_mena',
    biome: 'twilight_bridge',
    objectiveKind: 'destroy_targets',
    historicalDate: '5–9 January 1981',
    historicalDateAr: '5 – 9 يناير 1981',
    location: 'Hoveyzeh & Susangerd Plain, Khuzestan',
    locationAr: 'هويزة وسوسنكرد، سهل خوزستان',
    belligerents: '16th Armored Division (Chieftain) vs Mechanized Corps (T-62)',
    belligerentsAr: 'الفرقة المدرعة 16 (تشفتن) ضد الفيلق الميكانيكي (T-62)',
    title: 'Battle of Dezful (Operation Nasr)',
    titleAr: 'معركة دزفول وهويزة المدرعة',
    subtitle: 'Karun Floodplain · Cold War Armor Duel in Khuzestan Mud',
    subtitleAr: 'سهول الكارون المغمورة · أكبر معركة دبابات حديثة بالمنطقة',
    storyBrief:
      'In the rain-slicked floodplains between Susangerd and Hoveyzeh, hundreds of Chieftain and M60 tanks clashed against dug-in T-62 regiments in the largest armored battle of the 1980s.',
    storyBriefAr:
      'في سهول خوزستان الطينية قرب هويزة وسوسنكرد في يناير 1981، اصطدمت مئات دبابات تشفتن وM60 مع دبابات T-62 في أكبر معركة دبابات في ثمانينيات القرن العشرين.',
    victoryEpilogue:
      'Five days of mud, hull-down fire, and river-crossing duels proved decisive lessons in armored logistics.',
    victoryEpilogueAr:
      'خلّفت خمسة أيام من القتال في الوحل وضفاف الأنهار دروساً خالدة في حرب الدبابات.',
    historicalFacts: [
      'Heavy January rains turned Khuzestan silt into deep mud trapping tanks off paved dikes.',
      'Chieftain 120mm rifled guns engaged T-62s across 2 km flood plains.',
      'Anti-tank helicopters (AH-1 Cobra) hunted isolated tanks on exposed causeways.',
    ],
    historicalFactsAr: [
      'حوّلت أمطار يناير الغزيرة سهول خوزستان إلى وحل غائر حصر الدبابات بالطرق المرتفعة.',
      'تبادلت مدافع تشفتن عيار 120مم وT-62 النيران عبر السهول المفتوحة.',
      'شاركت مروحيات كوبرا الهجومية في صيد المدرعات المعزولة.',
    ],
    commander: 'Khuzestan Armor Net',
    commanderAr: 'شبكة مدرعات خوزستان',
    radioLead: 'Cross the causeway bridge carefully—clear dug-in T-62 armor across the northern dikes!',
    radioLeadAr: 'اعبروا الجسر فوق المياه بحذر وطهّروا السواتر الشمالية من الدبابات المتمترسة!',
    radioMid: 'Heavy artillery barrage spotted—keep speed up along the dry embankments!',
    radioMidAr: 'قصف مدفعي يضرب المنطقة — واصلوا التقدم عبر الجسور الترابية الجافة!',
  },
  {
    id: 'w24_pakistan_chawinda',
    country: 'Pakistan',
    countryAr: 'باكستان',
    countryFlag: '🇵🇰',
    region: 'asia_africa',
    biome: 'verdant_front',
    objectiveKind: 'destroy_targets',
    historicalDate: '14–19 September 1965',
    historicalDateAr: '14 – 19 سبتمبر 1965',
    location: 'Chawinda, Sialkot Sector',
    locationAr: 'تشاويندا، قطاع سيالكوت',
    belligerents: 'Pakistani 6th Armored Division vs Indian 1st Armored Division',
    belligerentsAr: 'الفرقة المدرعة السادسة الباكستانية ضد الفرقة المدرعة الأولى',
    title: 'Battle of Chawinda',
    titleAr: 'معركة تشاويندا الكبرى (سيالكوت)',
    subtitle: 'Green Sialkot Plains · Massive Post-WWII Tank Clash',
    subtitleAr: 'سهول سيالكوت الخضراء · أضخم اشتباك مدرع بعد 1945',
    storyBrief:
      'Over 400 Centurions, Pattons, and Shermans clashed across the green villages and railway embankments of Chawinda in an intense week-long duel to protect Sialkot.',
    storyBriefAr:
      'في سهول سيالكوت الخضراء وحول سكة حديد تشاويندا، التقت أكثر من 400 دبابة في واحدة من أضخم المعارك المدرعة بعد الحرب العالمية الثانية.',
    victoryEpilogue:
      'The Chawinda rail junction remained intact until the ceasefire, etching the battle into armored history.',
    victoryEpilogueAr:
      'صمد خط تشاويندا حتى وقف إطلاق النار وسُجل كأحد أعنف صدامات الدبابات.',
    historicalFacts: [
      'Centered on the Chawinda–Pasrur railway embankment and surrounding farmland villages.',
      'Pattons and Centurions fought multiple swirling tank-vs-tank actions each day.',
      'Infantry tank-killer squads fortified village brickwork against flanking armor.',
    ],
    historicalFactsAr: [
      'تمركز القتال حول سكة حديد تشاويندا – باسرور والقرى المحيطة بها.',
      'وقعت عدة معارك دبابات يومية متلاحقة بين المزارع والسهول الخضراء.',
      'ساهمت الكمائن المضادة للدبابات في القرى بحماية الأجنحة.',
    ],
    commander: 'Sialkot Armor HQ',
    commanderAr: 'قيادة قطاع سيالكوت',
    radioLead: 'Defend the Chawinda rail plains—wipe out all advancing armored squadrons!',
    radioLeadAr: 'دافعوا عن سهول تشاويندا ودمّروا كافة أسراب الدبابات المتقدمة!',
    radioMid: 'Second armored wave coming around the eastern village—flank and strike!',
    radioMidAr: 'موجة مدرعة ثانية تلتف حول القرية الشرقية — تصدّوا لها فوراً!',
  },
  {
    id: 'w25_hungary_balaton',
    country: 'Hungary',
    countryAr: 'المجر',
    countryFlag: '🇭🇺',
    region: 'europe',
    biome: 'twilight_bridge',
    objectiveKind: 'defeat_boss',
    historicalDate: '6–16 March 1945',
    historicalDateAr: '6 – 16 مارس 1945',
    location: 'Lake Balaton & Sió Canal, Transdanubia',
    locationAr: 'بحيرة بالاتون وقناة شيو، المجر',
    belligerents: '3rd Ukrainian Front vs 6th SS Panzer Army',
    belligerentsAr: 'الجبهة الأوكرانية الثالثة ضد جيش البانزر السادس',
    title: 'Lake Balaton (Spring Awakening)',
    titleAr: 'معركة بحيرة بالاتون (الصحوة الربيعية)',
    subtitle: 'Hungarian Canals · King Tigers & Heavy SU-100 Tank Destroyers',
    subtitleAr: 'قنوات المجر الموحلة · دبابات كينغ تايغر ومدافع SU-100',
    storyBrief:
      'In the final major Axis armored offensive of WWII between Lake Balaton and the Danube canals, brace against heavy King Tiger spearheads and shatter their command Goliath.',
    storyBriefAr:
      'في آخر هجوم مدرع كبير بأوروبا حول بحيرة بالاتون وقناة شيو في مارس 1945، تصدّوا لهجوم دبابات كينغ تايغر وحطموا دبابة القيادة الثقيلة.',
    victoryEpilogue:
      'With fuel exhausted and heavy Panzers wrecked in the Balaton mud, the way to Austria opened.',
    victoryEpilogueAr:
      'بنفاد الوقود وتدمير المدرعات الثقيلة في بالاتون، فُتح الطريق غرباً.',
    historicalFacts: [
      'Featured heavy concentrations of Tiger II (King Tiger) and Jagdpanther tank destroyers.',
      'Deep spring thaw mud immobilized tanks off the main stone canal bridges.',
      'Layered Soviet anti-tank belts (SU-100s & 100mm guns) bled the assault dry.',
    ],
    historicalFactsAr: [
      'شهدت المعركة تركيزاً ضخماً لدبابات تايغر 2 ومدمرات الدبابات ياغدبانثر.',
      'أغرقت وحول الذوبان الربيعي الدبابات الثقيلة بعيداً عن الجسور.',
      'امتصت الخطوط المضادة للدبابات العميقة زخم الهجوم بالكامل.',
    ],
    commander: 'Balaton Canal Net',
    commanderAr: 'شبكة قنوات بالاتون',
    radioLead: 'Cross the canal bridge and defeat the King Tiger command beast before it breaks through!',
    radioLeadAr: 'اعبروا جسر القناة ودمّروا وحش القيادة المدرع قبل اختراق الخط الدفاعي!',
    radioMid: 'Target its side and rear armor with [3] APCR rounds—heavy frontal plate ahead!',
    radioMidAr: 'استهدفوا الجوانب والمؤخرة بقذائف [3] APCR — درعه الأمامي سميك جداً!',
    bossName: 'King Tiger Battalion Leader',
    bossNameAr: 'دبابة قيادة كينغ تايغر',
  },
  {
    id: 'w26_lebanon_sultan_yacoub',
    country: 'Lebanon',
    countryAr: 'لبنان',
    countryFlag: '🇱🇧',
    region: 'arab_mena',
    biome: 'verdant_front',
    objectiveKind: 'defend_convoy',
    historicalDate: '10–11 June 1982',
    historicalDateAr: '10 – 11 يونيو 1982',
    location: 'Sultan Yacoub, Southern Bekaa Valley',
    locationAr: 'سلطان يعقوب، البقاع اللبناني الجنوبي',
    belligerents: 'Syrian 1st Armored Division & Commandos vs Armored Battalion',
    belligerentsAr: 'الفرقة المدرعة الأولى والمغاوير ضد الكتيبة المدرعة المتقدمة',
    title: 'Battle of Sultan Yacoub',
    titleAr: 'معركة سلطان يعقوب (وادي البقاع)',
    subtitle: 'Bekaa Valley Vineyards & Ridges · Boxed-In Armored Extraction',
    subtitleAr: 'كروم وتلال البقاع الخضراء · الحصار الناري وفك الاشتباك',
    storyBrief:
      'In the terraced green ridges and vineyards around Sultan Yacoub in Lebanon’s Bekaa Valley, guide the encircled forward armored tank safely back along the valley road under intense crossfire.',
    storyBriefAr:
      'بين التلال الخضراء وكروم البقاع في سلطان يعقوب بلبنان، احمِ الدبابة المتقدمة المحاصرة في المعبر وافتح لها طريق الخروج وسط القصف المدفعي والأحزمة النارية.',
    victoryEpilogue:
      'Under a rolling wall of counter-battery smoke and artillery, the armored column extracted through the pass.',
    victoryEpilogueAr:
      'تحت غطاء الدخان والمدفعية، تم فك الطوق وخروج الرتل المدرع من الممر.',
    historicalFacts: [
      'Elevated Bekaa mountain terraces overlooked the armored column from three sides.',
      'Anti-tank Sagger/RPG teams engaged armor at night inside the narrow valley bend.',
      'A dense box-barrage artillery smoke curtain enabled the dawn extraction.',
    ],
    historicalFactsAr: [
      'أحاطت سفوح البقاع المرتفعة بالوادي من ثلاث جهات.',
      'وقعت اشتباكات ليلية قريبة بالصواريخ المضادة للدروع عند منعطف الطريق.',
      'أُنشئ ستار دخان ومدفعية كثيف لتأمين الخروج عند الفجر.',
    ],
    commander: 'Bekaa Overwatch',
    commanderAr: 'مراقبة وادي البقاع',
    radioLead: 'Escort the trapped vanguard tank out of the Bekaa pocket—use [F] Smoke screen!',
    radioLeadAr: 'أمنوا خروج الدبابة المحاصرة من ممر البقاع — استخدموا ستار الدخان [F]!',
    radioMid: 'Anti-tank pillboxes on the ridge—silence them with [2] HE shells!',
    radioMidAr: 'مخابئ مضادة للدروع على التلال — دمّروها بقذائف [2] HE!',
  },
  {
    id: 'w27_czechia_ostrava',
    country: 'Czechia',
    countryAr: 'التشيك',
    countryFlag: '🇨🇿',
    region: 'europe',
    biome: 'verdant_front',
    objectiveKind: 'capture_zones',
    historicalDate: '10 March – 5 May 1945',
    historicalDateAr: '10 مارس – 5 مايو 1945',
    location: 'Ostrava & Opava, Moravian Gate',
    locationAr: 'أوسترافا وأوبافا، بوابة مورافيا التشيكية',
    belligerents: '1st Czechoslovak Tank Brigade & 4th Ukrainian vs 1st Panzer',
    belligerentsAr: 'اللواء التشيكوسلوفاكي المدرع الأول ضد جيش البانزر الأول',
    title: 'Ostrava–Opava Tank Offensive',
    titleAr: 'هجوم أوسترافا وأوبافا المدرع',
    subtitle: 'Moravian Rolling Hills · Pre-War Concrete Pillboxes & Liberation',
    subtitleAr: 'تلال مورافيا الخضراء · اختراق التحصينات الأسمنتية',
    storyBrief:
      'Break through the historic 1938 concrete border bunkers along the green hills of Opava and Ostrava to capture the industrial depots before dashing toward Prague.',
    storyBriefAr:
      'اخترق خطوط المخابئ الأسمنتية التاريخية على تلال مورافيا الخضراء حول أوبافا وأوسترافا، وسيطر على مستودعي الإمداد لفتح الطريق نحو براغ.',
    victoryEpilogue:
      'Ostrava’s industrial heartland was liberated intact, paving the way for the Prague uprising relief.',
    victoryEpilogueAr:
      'تحررت أوسترافا وأوبافا وانطلقت المدرعات لتحرير براغ.',
    historicalFacts: [
      'The 1st Czechoslovak Independent Tank Brigade led the breakthrough into its homeland.',
      'Defenders had converted 1930s Czechoslovak border forts ("řopíky") into fierce strongpoints.',
      'Rain-soaked hills along the Odra and Opava rivers made armored climbs treacherous.',
    ],
    historicalFactsAr: [
      'تقدّم اللواء التشيكوسلوفاكي المدرع الأول في طليعة تحرير بلاده.',
      'استُخدمت المخابئ الخرسانية الحدودية كدفاعات مضادة للدبابات.',
      'استغلت المدرعات المنحدرات والتلال للالتفاف على خطوط النيران.',
    ],
    commander: 'Moravian Vanguard',
    commanderAr: 'طليعة مورافيا',
    radioLead: 'Capture the two Moravian supply zones and destroy the fortified concrete command bunker!',
    radioLeadAr: 'استولوا على مستودعي مورافيا ودمّروا مخبأ القيادة الخرساني!',
    radioMid: 'Watch for dug-in anti-tank pillboxes hidden along the green ridge!',
    radioMidAr: 'احذروا المخابئ المضادة للدبابات المموهة على التل الأخضر!',
  },
  {
    id: 'w28_china_taierzhuang',
    country: 'China',
    countryAr: 'الصين',
    countryFlag: '🇨🇳',
    region: 'asia_africa',
    biome: 'ash_foundry',
    objectiveKind: 'destroy_targets',
    historicalDate: '24 March – 7 April 1938',
    historicalDateAr: '24 مارس – 7 أبريل 1938',
    location: 'Taierzhuang, Grand Canal (Shandong)',
    locationAr: 'تايرتشوانغ، القناة الكبرى (شاندونغ)',
    belligerents: '5th War Area (Li Zongren) vs 10th Division & Tank Detachment',
    belligerentsAr: 'جيش المنطقة الخامسة (لي تسونغ رن) ضد الفرقة العاشرة والمدرعات',
    title: 'Battle of Taierzhuang',
    titleAr: 'معركة تايرتشوانغ (القناة الكبرى)',
    subtitle: 'Walled Canal City · Urban Anti-Armor Traps & Night Counterattack',
    subtitleAr: 'مدينة تايرتشوانغ المسوّرة · حرب الشوارع والكمائن',
    storyBrief:
      'Along the Grand Canal in Shandong, walled city ruins turned every alley into an anti-tank ambush. Clear out enemy armored detachments probing the city walls and canal embankments.',
    storyBriefAr:
      'على ضفاف القناة الكبرى في شاندونغ عام 1938، تحوّلت أزقة تايرتشوانغ المسوّرة إلى مصيدة للدبابات المهاجمة. طهّر الأحياء والأسوار من كافة المدرعات والمدافع.',
    victoryEpilogue:
      'Taierzhuang became China’s first major victory of the war, shattering the myth of invincibility.',
    victoryEpilogueAr:
      'حُسمت معركة تايرتشوانغ بنصر تاريخي كبير حطّم الزحف المدرع.',
    historicalFacts: [
      'Fighters used narrow brick alleys, craters, and daring close-assault satchel charges against Type 89 tanks.',
      'Night counterattacks cut rail bridges behind the armored vanguard.',
      'House-to-house street combat raged over 70% of the ruined canal town.',
    ],
    historicalFactsAr: [
      'تحوّلت الأزقة والحفر وسط الأنقاض إلى كمائن قريبة ضد الدبابات.',
      'قطعت الهجمات الليلية جسور الإمداد خلف الطليعة المدرعة.',
      'دار القتال من بيت إلى بيت في أكثر من 70% من أحياء المدينة.',
    ],
    commander: '5th War Area HQ',
    commanderAr: 'قيادة تايرتشوانغ',
    radioLead: 'Use the city ruins as cover and neutralize every hostile tank inside the Taierzhuang sector!',
    radioLeadAr: 'احتموا بأنقاض المدينة ودمّروا كافة الدبابات المعادية في قطاع تايرتشوانغ!',
    radioMid: 'Heavy artillery firing from outside the north wall—keep maneuvering!',
    radioMidAr: 'مدفعية تقصف من خارج السور الشمالي — واصلوا الحركة!',
  },
  {
    id: 'w29_sudan_kassala',
    country: 'Sudan',
    countryAr: 'السودان',
    countryFlag: '🇸🇩',
    region: 'arab_mena',
    biome: 'desert_gorge',
    objectiveKind: 'disable_radars',
    historicalDate: '18–21 January 1941',
    historicalDateAr: '18 – 21 يناير 1941',
    location: 'Kassala & Sabderat Jebels, Eastern Sudan',
    locationAr: 'كسلا وجبال سبدرات، شرق السودان',
    belligerents: 'Sudan Defence Force & 4th/5th Indian Div vs Colonial Garrison',
    belligerentsAr: 'قوة دفاع السودان والحلفاء ضد الحامية المدرعة',
    title: 'Liberation of Kassala',
    titleAr: 'معركة تحرير كسلا وجبل التاكا',
    subtitle: 'Taka Mountains & Arid Scrub · Desert Border Raids',
    subtitleAr: 'جبال التاكا وشرق السودان · الغارات الصحراوية وقطع الاتصالات',
    storyBrief:
      'Around the dramatic granite peaks of Jebel Taka outside Kassala, fast desert armored columns crossed the dry Gash riverbed to sever border radio stations and clear armored pickets.',
    storyBriefAr:
      'حول صخور جبل التاكا المهيبة في شرق السودان، اندفعت الأرتال المدرعة الخفيفة عبر وادي القاش لتحرير كسلا وتدمير أبراج الاتصال والرادار الثلاثة على الحدود.',
    victoryEpilogue:
      'Kassala fell swiftly, opening the crucial frontier road eastward across the mountains.',
    victoryEpilogueAr:
      'تحررت كسلا بسرعة فائقة وانفتح الطريق الجبلي نحو الشرق.',
    historicalFacts: [
      'Sudan Defence Force motorized machine-gun companies executed deep desert flanking raids.',
      'Dry riverbeds (khors) and thorn scrub concealed rapid armored movement.',
      'Capturing Kassala ended border threats to Port Sudan and Khartoum.',
    ],
    historicalFactsAr: [
      'نفّذت سرايا قوة دفاع السودان الميكانيكية غارات التفاف عميقة في الصحراء.',
      'استُغلت الأخوار الجافة والشجيرات الصحراوية لإخفاء تحركات الدبابات.',
      'أمّن تحرير كسلا طرق الإمداد نحو بورتسودان والخرطوم.',
    ],
    commander: 'Kassala Border Net',
    commanderAr: 'شبكة حدود كسلا',
    radioLead: 'Sweep across the Gash valley and knock out all 3 frontier radio radar stations!',
    radioLeadAr: 'انطلقوا عبر سهل القاش ودمّروا محطات الاتصال والرادار الثلاث الحدودية!',
    radioMid: 'Armored cars screening the rocky jebels—stay sharp with coaxial MG [V]!',
    radioMidAr: 'مدرعات استطلاع تحمي الصخور — راقبوا الأجنحة!',
  },
  {
    id: 'w30_romania_targu_frumos',
    country: 'Romania',
    countryAr: 'رومانيا',
    countryFlag: '🇷🇴',
    region: 'europe',
    biome: 'verdant_front',
    objectiveKind: 'destroy_targets',
    historicalDate: '2–4 May 1944',
    historicalDateAr: '2 – 4 مايو 1944',
    location: 'Târgu Frumos, Moldavian Rolling Hills',
    locationAr: 'تيرغو فروموس، تلال مولدافيا الرومانية',
    belligerents: '2nd Tank Army vs Grossdeutschland & 24th Panzer',
    belligerentsAr: 'جيش الدبابات الثاني ضد فرقة غروسدويتشلاند والبانزر 24',
    title: 'Battle of Târgu Frumos',
    titleAr: 'معركة تيرغو فروموس المدرعة',
    subtitle: 'Moldavian Green Ridges · Textbook Hull-Down Tank Tactics',
    subtitleAr: 'تلال رومانيا الخضراء · القتال المدرع النموذجي بين التلال',
    storyBrief:
      'Studied in military academies for decades, Târgu Frumos pitted massive IS-2 and T-34 columns against hull-down Panthers and Tigers across rolling green Moldavian ridges and farm villages.',
    storyBriefAr:
      'في التلال الخضراء لمولدافيا قرب تيرغو فروموس، دارت معركة دبابات تكتيكية تُدرّس في الأكاديميات العسكرية بين موجات T-34 وIS-2 وكتائب البانزر المتموضعة خلف التلال.',
    victoryEpilogue:
      'The intense three-day armored battle etched Târgu Frumos into modern combined-arms doctrine.',
    victoryEpilogueAr:
      'انتهت المعركة التي رسّخت قواعد المناورة المشتركة بين الدبابات والمدفعية.',
    historicalFacts: [
      'Heavy Soviet IS-2 tanks debuted in major numbers alongside T-34/85 regiments.',
      'Gentle rolling valleys created classic long-range hull-down reverse-slope battles.',
      'Close-air support (Il-2 & Ju 87) battled continuously over the village ridges.',
    ],
    historicalFactsAr: [
      'شاركت الدبابات الثقيلة IS-2 بأعداد كبيرة إلى جانب دبابات T-34/85.',
      'أتاحت المنحدرات المتموجة اشتباكات كلاسيكية من خلف القمم الترابية.',
      'تواصل الدعم الجوي المكثف فوق القرى والتلال الخضراء.',
    ],
    commander: 'Moldavian Front Net',
    commanderAr: 'شبكة الجبهة المولدافية',
    radioLead: 'Use ridge crests for hull-down shots and eliminate all hostile heavy divisions!',
    radioLeadAr: 'استغلوا قمم التلال الخضراء لإخفاء الهيكل ودمّروا كافة فرق الدبابات!',
    radioMid: 'Panther counter-thrust emerging from the east ridge—engage at [C] Sniper Zoom!',
    radioMidAr: 'هجوم مضاد لبعض الدبابات يخرج من التل الشرقي — اقنصوها بالمنظار [C]!',
  },
  {
    id: 'w31_slovakia_dukla',
    country: 'Slovakia',
    countryAr: 'سلوفاكيا',
    countryFlag: '🇸🇰',
    region: 'europe',
    biome: 'blizzard_radar',
    objectiveKind: 'capture_zones',
    historicalDate: '8 September – 28 October 1944',
    historicalDateAr: '8 سبتمبر – 28 أكتوبر 1944',
    location: 'Dukla Pass, Carpathian Mountains',
    locationAr: 'ممر دوكلا، جبال الكاربات السلوفاكية',
    belligerents: '1st Czechoslovak Corps & 38th Army vs Heinrici’s Mountain Army',
    belligerentsAr: 'الفيلق التشيكوسلوفاكي الأول والجيش 38 ضد دفاعات الكاربات',
    title: 'Battle of the Dukla Pass',
    titleAr: 'معركة ممر دوكلا (جبال الكاربات)',
    subtitle: 'Frosted Carpathian Ridges · Mud, Mines & Mountain Victory',
    subtitleAr: 'مرتفعات الكاربات المتجمدة · الألغام واقتحام القمم',
    storyBrief:
      'Fighting up the steep forested slopes of the Carpathian Dukla Pass in autumn rain and early snow, push past mined pine ridges to secure both mountain supply depots and the summit bunker.',
    storyBriefAr:
      'عبر القمم الجبلية الوعرة لممر دوكلا في جبال الكاربات وسط الأمطار والثلوج المبكرة، تقدّموا بين غابات الصنوبر للسيطرة على مستودعي الجبل وتدمير مخبأ القمة.',
    victoryEpilogue:
      'Entering Slovakia through the Dukla Pass became remembered as the "Valley of Death" breakthrough.',
    victoryEpilogueAr:
      'تم اختراق ممر دوكلا والوصول إلى الأراضي السلوفاكية رغم وعورة الكاربات.',
    historicalFacts: [
      'Known locally as the "Valley of Death" where dozens of wrecked T-34s remained on the slopes.',
      'Mud, early Carpathian frost, and dense minefields turned every kilometer into an artillery grind.',
      'Czechoslovak soldiers entered their homeland through Dukla Pass on 6 October 1944.',
    ],
    historicalFactsAr: [
      'عُرف الوادي باسم «وادي الموت» لكثافة الاشتباكات المدرعة على سفوحه.',
      'أعاقت الألغام والأمطار والثلوج المبكرة التقدم في طرق الغابات الضيقة.',
      'دُشّن دخول الممر يوم 6 أكتوبر 1944 بعد أسابيع من الاقتحام.',
    ],
    commander: 'Carpathian Pass HQ',
    commanderAr: 'قيادة ممر الكاربات',
    radioLead: 'Clear the steep mountain road, capture both depots, and knock out the Dukla summit bunker!',
    radioLeadAr: 'طهّروا الطريق الجبلي، سيطروا على المستودعين وحطموا مخبأ قمة دوكلا!',
    radioMid: 'Heavy ridge artillery targeting the Valley of Death—keep moving!',
    radioMidAr: 'مدفعية المرتفعات تقصف الوادي — واصلوا التقدم ولا تتوقفوا!',
  },
  {
    id: 'w32_eritrea_keren',
    country: 'Eritrea',
    countryAr: 'إريتريا',
    countryFlag: '🇪🇷',
    region: 'asia_africa',
    biome: 'volcanic_citadel',
    objectiveKind: 'capture_zones',
    historicalDate: '3 February – 27 March 1941',
    historicalDateAr: '3 فبراير – 27 مارس 1941',
    location: 'Keren Gorge & Dongolaas Pass',
    locationAr: 'مضيق كيرين وممر دونغولاس، إريتريا',
    belligerents: '4th & 5th Indian Divisions vs Savoia Grenadiers',
    belligerentsAr: 'الفرقتان الهنديتان الرابعة والخامسة ضد حامية كيرين',
    title: 'Battle of Keren',
    titleAr: 'معركة كيرين الجبلية الحصينة',
    subtitle: 'Dark Basalt Peaks · The Decisive East African Gorge',
    subtitleAr: 'قمم البازلت الداكنة · معركة مضيق دونغولاس بإريتريا',
    storyBrief:
      'Blocked by blown boulders inside the towering dark basalt gorge of Dongolaas near Keren, Matilda infantry tanks helped breach the mountain roadblock while fighting uphill under heavy fire.',
    storyBriefAr:
      'عند مضيق دونغولاس الصخري الشاهق المؤدي إلى كيرين في إريتريا، تقدمت الدبابات المدرعة بين جدران البازلت الداكنة للسيطرة على نقطتي الإمداد وتدمير حصن الممر.',
    victoryEpilogue:
      'The fall of Keren shattered East African defenses, opening the road straight to Asmara and Massawa.',
    victoryEpilogueAr:
      'بسقوط حصن كيرين المنيع انفتح الطريق مباشرة نحو أسمرة ومصوع.',
    historicalFacts: [
      'A 53-day siege of sheer rocky peaks rising 700 meters above the gorge floor.',
      'Engineers cleared massive blasted rock slides under artillery fire so Matilda tanks could pass.',
      'Considered the hardest-fought battle of the East African Campaign.',
    ],
    historicalFactsAr: [
      'دام الحصار 53 يوماً وسط جدران صخرية شاهقة ترتفع 700 متر فوق الممر.',
      'أزال المهندسون ركام الصخور المفجّرة لفتح الطريق أمام دبابات ماتيلدا.',
      'تُعدّ من أشرس معارك حملة شرق إفريقيا عام 1941.',
    ],
    commander: 'Dongolaas Assault Net',
    commanderAr: 'شبكة هجوم دونغولاس',
    radioLead: 'Push through the basalt gorge, seize the twin supply ledges, and break the Keren bunker!',
    radioLeadAr: 'اخترقوا ممر البازلت، سيطروا على المستودعين وحطموا حصن كيرين!',
    radioMid: 'Cliffside artillery firing down into the pass—call [B] Airstrike on the ridge!',
    radioMidAr: 'مدفعية القمم تقصف الممر — اطلبوا القصف الجوي [B] على المرتفع!',
  },
  {
    id: 'w33_southkorea_bowlingalley',
    country: 'South Korea',
    countryAr: 'كوريا الجنوبية',
    countryFlag: '🇰🇷',
    region: 'asia_africa',
    biome: 'verdant_front',
    objectiveKind: 'defend_convoy',
    historicalDate: '18–25 August 1950',
    historicalDateAr: '18 – 25 أغسطس 1950',
    location: 'Tabu-dong (Bowling Alley), Pusan Perimeter',
    locationAr: 'تابو دونغ (ممر البولينغ)، محيط بوسان',
    belligerents: 'ROK 1st Division & 27th Infantry + Pershings vs 13th Div T-34s',
    belligerentsAr: 'الفرقة الكورية الأولى ودبابات بيرشنغ ضد دبابات T-34',
    title: 'Battle of the Bowling Alley (Taegu)',
    titleAr: 'معركة ممر تابو دونغ (الدفاع عن بوسان)',
    subtitle: 'Green Korean Mountain Valley · Night & Dawn Armor Corridor',
    subtitleAr: 'وادي تابو دونغ الأخضر · معارك الدبابات الليلية في الممر',
    storyBrief:
      'Along the narrow green valley highway north of Taegu nicknamed the "Bowling Alley", escort the defensive armored column up the corridor and stop wave after wave of T-34/85s rolling straight down the road.',
    storyBriefAr:
      'على الطريق الجبلي الأخضر شمال تايغو لحماية محيط بوسان، رافق الرتل المدرع الحليف عبر الممر الضيق وتصدَّ لأرتال دبابات T-34 المندفعة ليلاً ونهاراً.',
    victoryEpilogue:
      'The Pusan Perimeter north of Taegu held unbroken, setting the stage for the September breakout.',
    victoryEpilogueAr:
      'صمد محيط بوسان شمال تايغو بالكامل وباتت الجبهة جاهزة للهجوم المضاد.',
    historicalFacts: [
      'Named the "Bowling Alley" because armor shells roared straight down the narrow straight valley road.',
      'ROK 1st Division held the flanking green hills while M26 Pershing tanks dueled T-34s on the highway.',
      'Night illumination flares turned the green valley into an intense corridor duel.',
    ],
    historicalFactsAr: [
      'سُمي بممر البولينغ لأن القذائف كانت تندفع في خط مستقيم عبر الوادي الضيق.',
      'سيطرت القوات الكورية على التلال الخضراء بينما اشتبكت دبابات بيرشنغ على الطريق.',
      'أُحبطت سبع هجمات ليلية متتالية على المحور المؤدي إلى تايغو.',
    ],
    commander: 'Taegu Perimeter HQ',
    commanderAr: 'قيادة محيط تايغو',
    radioLead: 'Protect the lead Pershing down the Bowling Alley corridor and halt every T-34 wave!',
    radioLeadAr: 'احموا الدبابة الحليفة في ممر تابو دونغ وأوقفوا كافة موجات المدرعات!',
    radioMid: 'Armor rolling straight down the highway—aim center mass or use [1] AP!',
    radioMidAr: 'مدرعات تندفع مباشرة عبر الطريق — سددوا عليها بدقة!',
  },
  {
    id: 'w34_serbia_belgrade',
    country: 'Serbia',
    countryAr: 'صربيا',
    countryFlag: '🇷🇸',
    region: 'europe',
    biome: 'ash_foundry',
    objectiveKind: 'defend_convoy',
    historicalDate: '14–20 October 1944',
    historicalDateAr: '14 – 20 أكتوبر 1944',
    location: 'Avala Ridge & Sava Bridge, Belgrade',
    locationAr: 'تلة أفالا وجسر سافا، بلغراد الصربية',
    belligerents: 'Yugoslav Partisans & 4th Guards Mech vs Army Group F',
    belligerentsAr: 'المقاومة اليوغوسلافية والفيلق الميكانيكي الرابع ضد مجموعة الجيوش F',
    title: 'Belgrade Offensive (Avala & Sava)',
    titleAr: 'معركة تحرير بلغراد وتلة أفالا',
    subtitle: 'Danube–Sava Confluence · Street Fortresses & Bridge Dash',
    subtitleAr: 'ملتقى الدانوب وسافا · اختراق الشوارع وجسور بلغراد',
    storyBrief:
      'Fighting past Avala Ridge into Belgrade’s fortified avenues and factories, escort the vanguard armor north to secure the vital Sava River crossing before demolition charges detonate.',
    storyBriefAr:
      'من تلة أفالا إلى شوارع ومصانع بلغراد، رافق دبابة الطليعة لاختراق التحصينات والوصول إلى جسر نهر سافا قبل نسفه.',
    victoryEpilogue:
      'Belgrade was liberated on 20 October, with the Sava crossing captured intact.',
    victoryEpilogueAr:
      'تحررت بلغراد يوم 20 أكتوبر بعد تأمين معابر نهر سافا بنجاح.',
    historicalFacts: [
      'Combined Yugoslav infantry assaults with fast T-34/85 mechanized thrusts.',
      'Intense street battles raged around the Kalemegdan fortress and Danube riverside quarters.',
      'Sappers raced to defuse explosives rigged beneath the Old Sava Bridge.',
    ],
    historicalFactsAr: [
      'جمعت المعركة بين اقتحام المشاة اليوغوسلاف واندفاع دبابات T-34/85 السريع.',
      'دار قتال ضارٍ حول قلعة كاليميغدان وأحياء النهر والمصانع.',
      'تُعد المعركة نقطة التحول الكبرى في البلقان عام 1944.',
    ],
    commander: 'Belgrade Liberation HQ',
    commanderAr: 'قيادة تحرير بلغراد',
    radioLead: 'Escort our lead tank through the fortified city streets toward the Sava bridgehead!',
    radioLeadAr: 'رافقوا الدبابة الحليفة عبر شوارع المدينة المحصنة نحو معبر نهر سافا!',
    radioMid: 'Anti-tank guns concealed in the factory yards—clear them with HE shells!',
    radioMidAr: 'مدافع مضادة للدروع مختبئة في المصانع — دمّروها بقذائف HE!',
  },
  {
    id: 'w35_ethiopia_jijiga',
    country: 'Ethiopia',
    countryAr: 'إثيوبيا',
    countryFlag: '🇪🇹',
    region: 'asia_africa',
    biome: 'desert_gorge',
    objectiveKind: 'destroy_targets',
    historicalDate: 'February – March 1978',
    historicalDateAr: 'فبراير – مارس 1978',
    location: 'Kara Marda Pass & Jijiga Plain, Ogaden',
    locationAr: 'ممر كارا ماردا وسهل جيجيغا، أوغادين',
    belligerents: 'Ethiopian–Allied Armored Corps vs Mechanized Brigades',
    belligerentsAr: 'الفيلق المدرع الإثيوبي والحلفاء ضد الألوية الميكانيكية',
    title: 'Battle of Jijiga (Kara Marda Pass)',
    titleAr: 'معركة جيجيغا وممر كارا ماردا',
    subtitle: 'Ogaden Highlands · Cold War Armored Envelopment',
    subtitleAr: 'مرتفعات أوغادين · حرب الدبابات الحديثة في القرن الإفريقي',
    storyBrief:
      'Around the dramatic Kara Marda mountain pass overlooking the Jijiga desert plain, T-55 and T-62 armored columns clashed in massive air-land maneuvers in Africa’s largest tank campaign.',
    storyBriefAr:
      'حول ممر كارا ماردا الجبلي المطل على سهول جيجيغا في إثيوبيا، اشتبكت عشرات الكتائب من دبابات T-55 وT-62 في أكبر حملة دبابات في القرن الإفريقي.',
    victoryEpilogue:
      'An unexpected helicopter-supported flanking maneuver turned the Kara Marda pass and decided Jijiga.',
    victoryEpilogueAr:
      'حسمت مناورة الالتفاف الجوي-المدرع السيطرة على ممر كارا ماردا وسهل جيجيغا.',
    historicalFacts: [
      'Airmobile Mi-6/Mi-8 drops carried armor and BMD vehicles behind the Kara Marda ridgeline.',
      'Over 200 tanks clashed across the Jijiga plain during early March 1978.',
      'Dry scrubland, desert hills, and dust clouds shaped long-range tank engagements.',
    ],
    historicalFactsAr: [
      'نفّذت المروحيات إنزالاً للمدرعات الخفيفة خلف خط دفاع ممر كارا ماردا.',
      'اشتبكت أكثر من 200 دبابة في السهول المفتوحة حول جيجيغا.',
      'أعطت المرتفعات الصخرية والغبار الكثيف طابعاً فريداً للمعركة.',
    ],
    commander: 'Ogaden Front Command',
    commanderAr: 'قيادة جبهة أوغادين',
    radioLead: 'Sweep the Jijiga plain below Kara Marda Pass and destroy all enemy tank squadrons!',
    radioLeadAr: 'اجتاحوا سهل جيجيغا أسفل ممر كارا ماردا ودمّروا كافة أسراب الدبابات!',
    radioMid: 'Airborne flanking support active—use [B] CAS Strike on armored clusters!',
    radioMidAr: 'الدعم الجوي نشط — اطلبوا الغارة [B] على تجمعات المدرعات!',
  },
  {
    id: 'w36_spain_ebro',
    country: 'Spain',
    countryAr: 'إسبانيا',
    countryFlag: '🇪🇸',
    region: 'europe',
    biome: 'twilight_bridge',
    objectiveKind: 'capture_zones',
    historicalDate: '25 July – 16 November 1938',
    historicalDateAr: '25 يوليو – 16 نوفمبر 1938',
    location: 'Gandesa & Ebro River Bend, Catalonia',
    locationAr: 'غانديسا ومنعطف نهر إيبرو، كاتالونيا',
    belligerents: 'Army of the Ebro vs Army of the North',
    belligerentsAr: 'جيش الإيبرو ضد جيش الشمال',
    title: 'Battle of the Ebro',
    titleAr: 'معركة نهر إيبرو الكبرى',
    subtitle: 'Sierra de Pàndols · Pontoon River Crossings & Attrition',
    subtitleAr: 'منعطف نهر إيبرو · الجسور العائمة وتلال كاتالونيا',
    storyBrief:
      'In the scorching July summer of 1938, cross the Ebro River bridgehead toward Gandesa, capture both riverside supply depots, and breach the Sierra de Pàndols command bunker.',
    storyBriefAr:
      'في صيف يوليو 1938 الحار، اعبر نهر إيبرو نحو مرتفعات غانديسا وسيطر على مستودعي الإمداد ودمّر مخبأ القيادة المحصن في تلال باندولس.',
    victoryEpilogue:
      'Four months of relentless ridge and bridgehead combat etched the Battle of the Ebro into European military history.',
    victoryEpilogueAr:
      'سجّلت أربعة أشهر من المعارك الطاحنة حول النهر أكبر ملحمة برية في إسبانيا.',
    historicalFacts: [
      'The longest and largest battle of the Spanish Civil War, lasting 115 days.',
      'Republican T-26 and BT-5 tanks crossed on pontoon bridges built overnight under darkness.',
      'Extreme summer heat and rocky limestone ridges defined fighting around Gandesa.',
    ],
    historicalFactsAr: [
      'أطول وأضخم معركة في الحرب الأهلية الإسبانية واستمرت 115 يوماً.',
      'عبرت دبابات T-26 وBT-5 فوق جسور عائمة شُيدت ليلاً في الظلام.',
      'اشتهر القتال فوق التلال الصخرية حول غانديسا وسيرّا دي باندولس.',
    ],
    commander: 'Ebro Bridgehead HQ',
    commanderAr: 'قيادة نهر إيبرو',
    radioLead: 'Cross the Ebro river bridge, secure both depots, and clear the Sierra command bunker!',
    radioLeadAr: 'اعبروا جسر الإيبرو، استولوا على المستودعين وحطموا مخبأ قيادة المرتفع!',
    radioMid: 'Heavy artillery pounding the pontoon crossing—advance beyond the riverbank!',
    radioMidAr: 'مدفعية كثيفة تقصف الجسر — اندفعوا سريعاً نحو التلال المقابلة!',
  },
  {
    id: 'w37_vietnam_anloc',
    country: 'Vietnam',
    countryAr: 'فيتنام',
    countryFlag: '🇻🇳',
    region: 'asia_africa',
    biome: 'verdant_front',
    objectiveKind: 'destroy_targets',
    historicalDate: '13 April – 11 June 1972',
    historicalDateAr: '13 أبريل – 11 يونيو 1972',
    location: 'An Lộc & Highway 13, Bình Long',
    locationAr: 'آن لوك والطريق السريع 13، فيتنام',
    belligerents: 'ARVN 5th Division & M41s vs PAVN T-54/PT-76 Regiments',
    belligerentsAr: 'الفرقة الخامسة ودبابات M41 ضد أفواج T-54 وPT-76',
    title: 'Battle of An Lộc (Highway 13)',
    titleAr: 'معركة آن لوك (طريق 13 والغابات)',
    subtitle: 'Lush Rubber Plantations · 66-Day Siege & Tank Duels',
    subtitleAr: 'مزارع المطاط والغابات الخضراء · حصار 66 يوماً',
    storyBrief:
      'Surrounded inside lush rubber plantations and ruined streets along Highway 13, T-54 armored assaults met fierce urban anti-tank fire and relentless close air support for 66 days.',
    storyBriefAr:
      'وسط مزارع المطاط الكثيفة والأدغال الخضراء على الطريق السريع 13، شهدت مدينة آن لوك حصاراً دام 66 يوماً تصادمت فيه دبابات T-54 والكمائن المضادة للدروع والغارات الجوية.',
    victoryEpilogue:
      'After 66 grueling days along Highway 13, the siege of An Lộc was finally lifted.',
    victoryEpilogueAr:
      'بعد 66 يوماً من الحصار والاشتباكات على طريق 13، رُفع الحصار عن آن لوك.',
    historicalFacts: [
      'First major battle in Vietnam featuring coordinated armor columns breaking into a city.',
      'Parachute supply drops kept defenders alive while Highway 13 stayed cut.',
      'Dense green rubber plantations hid armor approaches right up to town barricades.',
    ],
    historicalFactsAr: [
      'من أوائل المعارك التي شهدت اقتحاماً مدرعاً منظماً داخل مدينة في فيتنام.',
      'اعتمد الصمود على الإنزال الجوي للإمدادات مع انقطاع طريق 13.',
      'أخفت غابات المطاط الخضراء اقتراب الدبابات حتى الحواجز الأمامية.',
    ],
    commander: 'Highway 13 HQ',
    commanderAr: 'قيادة طريق 13',
    radioLead: 'Fight through the rubber groves and ruined streets—destroy all hostile armor around An Lộc!',
    radioLeadAr: 'تقدّموا بين أشجار الغابات الخضراء والشوارع ودمّروا كافة المدرعات حول آن لوك!',
    radioMid: 'Air-dropped supply crates landing nearby—collect green beacons to repair!',
    radioMidAr: 'صناديق إمداد تهبط بالمظلات قريباً — التقطوا المنارات الخضراء للإصلاح!',
  },
  {
    id: 'w38_greece_vevi',
    country: 'Greece',
    countryAr: 'اليونان',
    countryFlag: '🇬🇷',
    region: 'europe',
    biome: 'ash_foundry',
    objectiveKind: 'disable_radars',
    historicalDate: '11–12 April 1941',
    historicalDateAr: '11 – 12 أبريل 1941',
    location: 'Klidi Pass (Vevi), Western Macedonia',
    locationAr: 'ممر كليدي (فيفي)، مقدونيا اليونانية',
    belligerents: 'Mackay Force (ANZAC & Greek Armor) vs LSSAH Motorized',
    belligerentsAr: 'قوة ماكاي اليونانية والحلفاء ضد الرتل الميكانيكي المهاجم',
    title: 'Battle of Vevi (Klidi Pass)',
    titleAr: 'معركة ممر فيفي (كليدي اليوناني)',
    subtitle: 'Balkan Mountain Pass · Rocky Outposts & Signal Towers',
    subtitleAr: 'مضيق جبال مقدونيا · الممرات الصخرية ومحطات الرصد',
    storyBrief:
      'High in the stony Klidi Pass above Vevi in northern Greece, brave the sleet and artillery fire along the Balkan ridge roads to silence the three advancing forward radar/signal outposts.',
    storyBriefAr:
      'في ممر كليدي الصخري المرتفع بشمال اليونان وسط البرد والقصف، تقدّموا عبر الطريق الجبلي لتدمير محطات الإشارة والرادار الثلاث التي توجه القصف في الممر.',
    victoryEpilogue:
      'The gallant stand at Vevi Pass delayed the advance long enough for the main Allied line to re-form south.',
    victoryEpilogueAr:
      'أخّر الصمود في ممر فيفي الزحف ليومين ثمينين لإعادة تنظيم الدفاعات جنوباً.',
    historicalFacts: [
      'A 2-pounder anti-tank battery and Cruiser tanks defended the rocky Balkan saddle.',
      'Freezing April sleet blanketed the high pass linking Florina to northern Greece.',
      'Enabled Greece and ANZAC divisions to withdraw south toward Olympus and Thermopylae.',
    ],
    historicalFactsAr: [
      'دافعت الدبابات السريعة ومدافع 2-باوندر عن الممر الجبلي الصخري.',
      'غطت أمطار متجمدة في أبريل المرتفعات المشرفة على سهل فلورينا.',
      'أفسحت المعركة المجال للانسحاب المنظم نحو جبل أوليمبوس.',
    ],
    commander: 'Klidi Pass Force',
    commanderAr: 'قوة ممر كليدي',
    radioLead: 'Advance up the stony Klidi ridge and eliminate all 3 enemy radar signal stations!',
    radioLeadAr: 'اصعدوا مرتفعات كليدي الصخرية ودمّروا محطات الإشارة والرادار الثلاث!',
    radioMid: 'Panzer scouts probing the hairpin bends—keep your frontal armor angled!',
    radioMidAr: 'مدرعات استطلاع تستكشف المنعطفات — زاويوا الدرع الأمامي دائماً!',
  },
  {
    id: 'w39_turkey_dumlupinar',
    country: 'Turkey',
    countryAr: 'تركيا',
    countryFlag: '🇹🇷',
    region: 'europe',
    biome: 'verdant_front',
    objectiveKind: 'capture_zones',
    historicalDate: '26–30 August 1922',
    historicalDateAr: '26 – 30 أغسطس 1922',
    location: 'Kocatepe & Dumlupınar, Anatolian Steppe',
    locationAr: 'كوجاتبه ودوملوبينار، هضبة الأناضول التركية',
    belligerents: 'Turkish Western Front Army vs Southern Defensive Group',
    belligerentsAr: 'جيش الجبهة الغربية التركي ضد المجموعة الدفاعية الجنوبية',
    title: 'Battle of Dumlupınar (Great Offensive)',
    titleAr: 'معركة دوملوبينار (الهجوم الكبير)',
    subtitle: 'Anatolian Highland Plains · Breakthrough & Encirclement',
    subtitleAr: 'سهوب وهضاب الأناضول · الاختراق السريع والتطويق',
    storyBrief:
      'From the misty morning heights of Kocatepe down into the open green valleys of Dumlupınar, break through twin fortified supply sectors and destroy the central ridge command bastion.',
    storyBriefAr:
      'من مرتفعات كوجاتبه إلى سهول وهضاب دوملوبينار في قلب الأناضول، اندفعوا لاختراق الخطوط الأمامية، السيطرة على مستودعي الإمداد وتدمير مخبأ القيادة المركزي.',
    victoryEpilogue:
      'The decisive Great Offensive triumph at Dumlupınar broke the Anatolian stalemate forever.',
    victoryEpilogueAr:
      'حسمت معركة دوملوبينار الهجوم الكبير وفتحت الطريق سريعاً غرباً.',
    historicalFacts: [
      'A surprise dawn artillery barrage from Kocatepe caught southern defenses unprepared.',
      'Deep mobile cavalry raids cut railway supply depots far behind enemy ridges.',
      'Celebrated annually as Victory Day (Zafer Bayramı) for its decisive encirclement.',
    ],
    historicalFactsAr: [
      'انطلق تمهيد مدفعي مفاجئ عند فجر 26 أغسطس من مرتفعات كوجاتبه.',
      'قطعت الغارات السريعة خطوط السكك الحديدية ومستودعات الإمداد في المؤخرة.',
      'تُعد المعركة ذروة المناورة السريعة والالتفاف حول التلال.',
    ],
    commander: 'Kocatepe Command',
    commanderAr: 'قيادة كوجاتبه',
    radioLead: 'Sweep down from the highlands, seize both supply depots, and crush the central bunker!',
    radioLeadAr: 'انحدروا من المرتفعات، سيطروا على المستودعين وحطموا مخبأ القيادة المركزي!',
    radioMid: 'Rapid pursuit phase! Use [Shift] boost to encircle retreating armor!',
    radioMidAr: 'مرحلة المطاردة السريعة! استخدموا التسارع [Shift] لتطويق الأرتال المنسحبة!',
  },
  {
    id: 'w40_philippines_manila',
    country: 'Philippines',
    countryAr: 'الفلبين',
    countryFlag: '🇵🇭',
    region: 'asia_africa',
    biome: 'ash_foundry',
    objectiveKind: 'defeat_boss',
    historicalDate: '3 February – 3 March 1945',
    historicalDateAr: '3 فبراير – 3 مارس 1945',
    location: 'Clark Field Airfield & Intramuros Citadel, Manila',
    locationAr: 'مطار كلارك وحصن إنتراموروس، مانيلا الفلبينية',
    belligerents: '1st Cavalry & 37th Infantry + 754th Tank Bn vs Fortress Garrison',
    belligerentsAr: 'كتيبة الدبابات 754 والفرقة 37 ضد حامية حصون مانيلا',
    title: 'Battle of Manila (Luzon Citadel)',
    titleAr: 'معركة مانيلا وحصن لوزون',
    subtitle: 'Pacific Airfields & Stone Bastions · Final Grand Assault',
    subtitleAr: 'حظائر مطار كلارك وأسوار إنتراموروس · المواجهة النهائية الكبرى',
    storyBrief:
      'In the final grand battle across Luzon’s Clark Airfield hangars and Manila’s thick fortified walls, breach the heavy defensive escorts and bring down the Supreme Citadel Dreadnought.',
    storyBriefAr:
      'في الملحمة الختامية عبر حظائر مطار كلارك في لوزون وأسوار مانيلا الحصينة، اخترقوا كتائب الحراسة المصفحة وأسقطوا الدبابة العملاقة التي تقود الحصن النهائي.',
    victoryEpilogue:
      'Across all 40 nations and historical fronts, peace and triumph crown Operation Iron Bastion!',
    victoryEpilogueAr:
      'بسقوط آخر معقل في مانيلا، تكتمل حملة الـ 40 دولة التاريخية بنصر عالمي ساحق!',
    historicalFacts: [
      'M4 Sherman tanks fired direct point-blank 75mm & 105mm rounds to breach 400-year-old stone walls.',
      'Armored flying columns raced 100 miles across Luzon plains to rescue camps in Manila.',
      'One of the fiercest combined airfield and fortified urban battles in the Pacific Theater.',
    ],
    historicalFactsAr: [
      'استخدمت دبابات شيرمان النيران المباشرة لفتح ثغرات في الأسوار الحجرية السميكة.',
      'قطعت الأرتال المدرعة مئات الكيلومترات عبر سهول لوزون وصولاً إلى مانيلا.',
      'مثّلت ذروة القتال المشترك في المطارات والمناطق المحصنة بالمحيط الهادئ.',
    ],
    commander: 'Luzon Assault Command',
    commanderAr: 'قيادة اقتحام لوزون',
    radioLead: 'Final historic showdown! Fight past the airfield hangars and defeat the Citadel Boss!',
    radioLeadAr: 'المواجهة التاريخية الختامية! اخترقوا الحظائر وأسقطوا الدبابة العملاقة الزعيم!',
    radioMid: 'Boss citadel shield compromised—dodge artillery rings and finish with heavy [Q] salvos!',
    radioMidAr: 'درع الزعيم ينهار — تفادوا دوائر القصف وأنهوا المعركة بالقذائف الثقيلة [Q]!',
    bossName: 'Supreme Citadel Dreadnought',
    bossNameAr: 'الدبابة العملاقة حصن مانيلا',
  },
];

function seededRng(seed: number): () => number {
  let a = (seed >>> 0) || 1;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function buildHistoricalScenario(b: HistoricalBattleSeed, idx: number): TankStoryChapter {
  const index = idx + 1;
  const seed = 1000 + index * 137;
  const rng = seededRng(seed);
  const atmo = { ...BIOME_ATMO[b.biome], ...(b.atmoOverride ?? {}) };
  const arenaRadius = 560 + (index % 5) * 20;

  const zones: MissionZoneSpec[] = [];
  if (b.objectiveKind === 'capture_zones') {
    const westX = -175 - Math.floor(rng() * 55);
    const eastX = 175 + Math.floor(rng() * 55);
    zones.push(
      {
        id: `${b.id}_z1`,
        kind: 'depot',
        label: 'West Sector Depot',
        labelAr: 'مستودع الجناح الغربي',
        x: westX,
        z: 45 - Math.floor(rng() * 75),
        radius: 24,
      },
      {
        id: `${b.id}_z2`,
        kind: 'depot',
        label: 'East Sector Depot',
        labelAr: 'مستودع الجناح الشرقي',
        x: eastX,
        z: -35 - Math.floor(rng() * 75),
        radius: 24,
      }
    );
  } else if (b.objectiveKind === 'disable_radars') {
    zones.push(
      {
        id: `${b.id}_rw`,
        kind: 'radar',
        label: 'West Signal Array',
        labelAr: 'برج الرادار الغربي',
        x: -255 - Math.floor(rng() * 40),
        z: 20 + Math.floor(rng() * 40),
        radius: 18,
      },
      {
        id: `${b.id}_rn`,
        kind: 'radar',
        label: 'Summit Command Radar',
        labelAr: 'رادار القيادة الشمالي',
        x: Math.floor((rng() - 0.5) * 80),
        z: -295 - Math.floor(rng() * 40),
        radius: 18,
      },
      {
        id: `${b.id}_re`,
        kind: 'radar',
        label: 'East Signal Array',
        labelAr: 'برج الرادار الشرقي',
        x: 255 + Math.floor(rng() * 40),
        z: -10 - Math.floor(rng() * 50),
        radius: 18,
      }
    );
  } else if (b.objectiveKind === 'defend_convoy') {
    zones.push({
      id: `${b.id}_conv`,
      kind: 'convoy_wp',
      label: 'Forward Bridgehead Objective',
      labelAr: 'نقطة رأس الجسر الأمامية',
      x: Math.floor((rng() - 0.5) * 60),
      z: -245 - Math.floor(rng() * 45),
      radius: 28,
    });
  }

  const enemies: EnemySpawnSpec[] = [];
  if (b.objectiveKind === 'defeat_boss') {
    enemies.push(
      { id: `${b.id}_boss`, role: 'boss_colossus', x: 0, z: -215, wave: 1, patrolRadius: 90, isObjectiveTarget: true },
      { id: `${b.id}_g1`, role: 'heavy', x: -165, z: 55, wave: 1, patrolRadius: 65 },
      { id: `${b.id}_g2`, role: 'heavy', x: 165, z: 45, wave: 1, patrolRadius: 65 },
      { id: `${b.id}_g3`, role: 'striker', x: -245, z: -185, wave: 2, patrolRadius: 75 },
      { id: `${b.id}_g4`, role: 'artillery', x: 245, z: -220, wave: 2, patrolRadius: 45 },
      { id: `${b.id}_g5`, role: 'heavy', x: 0, z: -340, wave: 3, patrolRadius: 85 }
    );
  } else {
    const roles: EnemySpawnSpec['role'][] = ['scout', 'scout', 'striker', 'striker', 'heavy', 'artillery'];
    roles.forEach((role, rIdx) => {
      const side = rIdx % 2 === 0 ? -1 : 1;
      const spreadX = side * (95 + Math.floor(rng() * 145));
      const posZ = 155 - rIdx * 68 + Math.floor((rng() - 0.5) * 40);
      enemies.push({
        id: `${b.id}_e${rIdx + 1}`,
        role,
        x: spreadX,
        z: posZ,
        wave: 1,
        patrolRadius: role === 'artillery' ? 35 : 65,
        isObjectiveTarget: b.objectiveKind === 'destroy_targets' || b.objectiveKind === 'defend_convoy',
      });
    });

    if (b.objectiveKind === 'capture_zones') {
      enemies.push({
        id: `${b.id}_bunker`,
        role: 'bunker',
        x: Math.floor((rng() - 0.5) * 80),
        z: -290,
        wave: 1,
        patrolRadius: 0,
        isObjectiveTarget: true,
      });
    } else if (b.objectiveKind === 'destroy_targets') {
      enemies.push({
        id: `${b.id}_bunker`,
        role: 'bunker',
        x: 0,
        z: -275,
        wave: 1,
        patrolRadius: 0,
        isObjectiveTarget: true,
      });
    }

    enemies.push(
      {
        id: `${b.id}_amb1`,
        role: 'striker',
        x: -230 - Math.floor(rng() * 40),
        z: -200,
        wave: 2,
        patrolRadius: 70,
        isObjectiveTarget: b.objectiveKind === 'destroy_targets' || b.objectiveKind === 'defend_convoy',
      },
      {
        id: `${b.id}_amb2`,
        role: 'heavy',
        x: 230 + Math.floor(rng() * 40),
        z: -210,
        wave: 2,
        patrolRadius: 70,
        isObjectiveTarget: b.objectiveKind === 'destroy_targets' || b.objectiveKind === 'defend_convoy',
      }
    );
  }

  const objectiveSummary =
    b.objectiveKind === 'capture_zones'
      ? 'Capture 2 Supply Depots & destroy the Command Bunker'
      : b.objectiveKind === 'disable_radars'
        ? 'Destroy 3 Armored Signal / Radar Towers'
        : b.objectiveKind === 'defend_convoy'
          ? 'Escort Allied Tank & defeat enemy armor across the crossing'
          : b.objectiveKind === 'defeat_boss'
            ? `Defeat Super-Heavy Command Tank: ${b.bossName ?? 'Fortress Dreadnought'}`
            : 'Destroy all enemy armored divisions across the frontline';

  const objectiveSummaryAr =
    b.objectiveKind === 'capture_zones'
      ? 'السيطرة على مستودعي الإمداد وتدمير مخبأ القيادة'
      : b.objectiveKind === 'disable_radars'
        ? 'تدمير أبراج الرادار والإشارة الثلاثة'
        : b.objectiveKind === 'defend_convoy'
          ? 'حماية الدبابة الحليفة وتدمير مدرعات العدو'
          : b.objectiveKind === 'defeat_boss'
            ? `تدمير دبابة القيادة العملاقة: ${b.bossNameAr ?? 'حصن القيادة'}`
            : 'تدمير كافة فرق الدبابات المعادية في الجبهة';

  return {
    id: b.id,
    index,
    biome: b.biome,
    arenaSeed: seed,
    country: b.country,
    countryAr: b.countryAr,
    countryFlag: b.countryFlag,
    region: b.region,
    historicalDate: b.historicalDate,
    historicalDateAr: b.historicalDateAr,
    location: b.location,
    locationAr: b.locationAr,
    belligerents: b.belligerents,
    belligerentsAr: b.belligerentsAr,
    historicalFacts: b.historicalFacts,
    historicalFactsAr: b.historicalFactsAr,
    title: b.title,
    titleAr: b.titleAr,
    subtitle: b.subtitle,
    subtitleAr: b.subtitleAr,
    storyBrief: b.storyBrief,
    storyBriefAr: b.storyBriefAr,
    victoryEpilogue: b.victoryEpilogue,
    victoryEpilogueAr: b.victoryEpilogueAr,
    objectiveKind: b.objectiveKind,
    objectiveSummary,
    objectiveSummaryAr,
    arenaRadius,
    playerSpawn: {
      x: b.objectiveKind === 'defend_convoy' ? -40 : 0,
      z: 330 + (index % 3) * 15,
      yaw: 0,
    },
    ...atmo,
    zones,
    enemies,
    radioLines: [
      {
        id: `${b.id}_r1`,
        speaker: b.commander,
        speakerAr: b.commanderAr,
        role: 'commander',
        text: b.radioLead,
        textAr: b.radioLeadAr,
        triggerAtSec: 2,
      },
      {
        id: `${b.id}_r2`,
        speaker: 'Recon Layla',
        speakerAr: 'الاستطلاع ليلى',
        role: 'recon',
        text: b.radioMid,
        textAr: b.radioMidAr,
        triggerOnProgress: 0.45,
      },
    ],
    hasArtilleryEvents: b.hasArtilleryEvents ?? index % 3 !== 0,
    hasSupplyDrops: true,
    hasAlliedEscort: b.objectiveKind === 'defend_convoy',
    parTimeSec: 220 + (index % 4) * 15,
  };
}

export const TANK_STORY_CHAPTERS: TankStoryChapter[] = HISTORICAL_BATTLES.map(buildHistoricalScenario);

/** Procedural Dynamic Warzone Generator — Produces a brand-new battlefield every time! */
export function generateDynamicWarzoneChapter(seed: number): TankStoryChapter {
  const rng = seededRng(seed);
  const presets: {
    biome: TankBiomeId;
    name: string;
    nameAr: string;
    sub: string;
    subAr: string;
  }[] = [
    {
      biome: 'verdant_front',
      name: 'Emerald Open Steppe Front',
      nameAr: 'جبهة السهول الخضراء المفتوحة',
      sub: 'Lush Green Grasslands · Bright Noon',
      subAr: 'سهول عشب أخضر شاسعة · نهار مشرق',
    },
    {
      biome: 'twilight_bridge',
      name: 'Green River Crossing',
      nameAr: 'معبر النهر والضفاف الخضراء',
      sub: 'Lush Riverbanks · Golden Sunset',
      subAr: 'ضفاف خضراء ونهر متعرج · غروب ذهبي',
    },
    {
      biome: 'desert_gorge',
      name: 'Saharan Oasis Basin',
      nameAr: 'حوض الواحات الصحراوية المفتوحة',
      sub: 'Palm Oasis & Dunes · High Dawn',
      subAr: 'واحات النخيل والكثبان · فجر ساطع',
    },
    {
      biome: 'ash_foundry',
      name: 'Metropolis Parks & Foundry',
      nameAr: 'ضواحي المدن والمصانع الخضراء',
      sub: 'Urban Ruins & Parks · Overcast Front',
      subAr: 'أحياء ومصانع وحدائق · غيوم قتالية',
    },
    {
      biome: 'blizzard_radar',
      name: 'Alpine Evergreen Ridge',
      nameAr: 'جبهة قمم الصنوبر الثلجية',
      sub: 'Snowy Pine Ridge · Polar Twilight',
      subAr: 'غابات صنوبر ثلجية · شفق قطبي',
    },
  ];

  const p = presets[Math.floor(rng() * presets.length)];
  const atmo = BIOME_ATMO[p.biome];
  const modes: MissionObjectiveKind[] = ['destroy_targets', 'capture_zones', 'disable_radars', 'defend_convoy'];
  const objectiveKind = modes[Math.floor(rng() * modes.length)];
  const arenaRadius = 580 + Math.floor(rng() * 70);

  const zones: MissionZoneSpec[] = [];
  if (objectiveKind === 'capture_zones') {
    zones.push(
      {
        id: `dyn_z1_${seed}`,
        kind: 'depot',
        label: 'West Depot',
        labelAr: 'المستودع الغربي',
        x: -160 - rng() * 140,
        z: (rng() - 0.5) * 200,
        radius: 24,
      },
      {
        id: `dyn_z2_${seed}`,
        kind: 'depot',
        label: 'East Depot',
        labelAr: 'المستودع الشرقي',
        x: 160 + rng() * 140,
        z: (rng() - 0.5) * 200,
        radius: 24,
      }
    );
  } else if (objectiveKind === 'disable_radars') {
    for (let i = 0; i < 3; i++) {
      const ang = -Math.PI * 0.85 + i * (Math.PI * 0.35);
      const dist = 220 + rng() * 140;
      zones.push({
        id: `dyn_rad_${i}_${seed}`,
        kind: 'radar',
        label: `Radar Array ${i + 1}`,
        labelAr: `رادار ${i + 1}`,
        x: Math.cos(ang) * dist,
        z: Math.sin(ang) * dist,
        radius: 18,
      });
    }
  } else if (objectiveKind === 'defend_convoy') {
    zones.push({
      id: `dyn_conv_${seed}`,
      kind: 'convoy_wp',
      label: 'Forward Staging Base',
      labelAr: 'نقطة التجمع الأمامية',
      x: (rng() - 0.5) * 120,
      z: -240 - rng() * 90,
      radius: 28,
    });
  }

  const enemies: EnemySpawnSpec[] = [];
  const roles: EnemySpawnSpec['role'][] = ['scout', 'striker', 'heavy', 'artillery'];
  for (let i = 0; i < 9; i++) {
    const role = roles[Math.floor(rng() * roles.length)];
    const ex = (rng() - 0.5) * 540;
    const ez = 150 - rng() * 480;
    enemies.push({
      id: `dyn_e_${i}_${seed}`,
      role,
      x: ex,
      z: ez,
      wave: i < 6 ? 1 : 2,
      patrolRadius: role === 'artillery' ? 35 : 65,
      isObjectiveTarget: objectiveKind !== 'capture_zones',
    });
  }
  if (objectiveKind === 'capture_zones') {
    enemies.push({
      id: `dyn_bunker_${seed}`,
      role: 'bunker',
      x: (rng() - 0.5) * 160,
      z: -290 - rng() * 60,
      wave: 1,
      patrolRadius: 0,
      isObjectiveTarget: true,
    });
  }

  return {
    id: `skirmish_${seed}`,
    index: 99,
    biome: p.biome,
    arenaSeed: seed,
    country: 'Dynamic Theater',
    countryAr: 'ساحة عمليات متجددة',
    countryFlag: '🌐',
    region: 'europe',
    historicalDate: 'Procedural Front',
    historicalDateAr: 'تضاريس عشوائية متجددة',
    location: `Sector ${seed % 900}`,
    locationAr: `القطاع الميداني ${seed % 900}`,
    belligerents: 'Combined Armored Task Force',
    belligerentsAr: 'قوة المهام المدرعة المشتركة',
    historicalFacts: [
      'Every terrain ridge, forest grove, village, and trench line is freshly generated.',
      '20x wide open frontline built for long-range armored maneuvering.',
    ],
    historicalFactsAr: [
      'تم توليد كافة التضاريس والغابات والقرى والخنادق بشكل جديد كلياً.',
      'جبهة حرب مفتوحة بمساحة 20 ضعفاً للمناورات بعيدة المدى.',
    ],
    title: `Sector ${seed % 900}: ${p.name}`,
    titleAr: `جبهة قطاع ${seed % 900}: ${p.nameAr}`,
    subtitle: p.sub,
    subtitleAr: p.subAr,
    storyBrief:
      'Dynamic large-scale frontline engagement! Fresh terrain, forests, bunkers, and hostile armored divisions across a 20× open sector.',
    storyBriefAr:
      'معركة جديدة بتضاريس وغابات وقواعد عسكرية متجددة كلياً! تقدّم عبر الجبهة الواسعة 20× وحقق المهمة الميدانية.',
    victoryEpilogue: 'Sector secured! Ready to deploy into a brand new front.',
    victoryEpilogueAr: 'تم تأمين الساحة بنجاح! يمكنك توليد ساحة حرب جديدة بالكامل الآن.',
    objectiveKind,
    objectiveSummary:
      objectiveKind === 'capture_zones'
        ? 'Capture 2 Depots & destroy the Command Bunker'
        : objectiveKind === 'disable_radars'
          ? 'Destroy all 3 Armored Radar Towers'
          : objectiveKind === 'defend_convoy'
            ? 'Escort Allied Tank & destroy all hostile armor'
            : 'Destroy all enemy armored divisions across the open front',
    objectiveSummaryAr:
      objectiveKind === 'capture_zones'
        ? 'السيطرة على مستودعين وتدمير مخبأ القيادة'
        : objectiveKind === 'disable_radars'
          ? 'تدمير أبراج الرادار الثلاثة'
          : objectiveKind === 'defend_convoy'
            ? 'حماية الدبابة الحليفة وتدمير مدرعات العدو'
            : 'تدمير كافة الفرق المدرعة المعادية عبر الجبهة المفتوحة',
    arenaRadius,
    playerSpawn: { x: (rng() - 0.5) * 90, z: 340, yaw: 0 },
    ...atmo,
    zones,
    enemies,
    radioLines: [
      {
        id: `dyn_r1_${seed}`,
        speaker: 'Commander Tariq',
        speakerAr: 'القائد طارق',
        role: 'commander',
        text: 'New dynamic warzone generated! Open front 20×—engage enemy columns at range.',
        textAr: 'تم توليد ساحة حرب جديدة كلياً! الجبهة مفتوحة أمامك للاشتباك والمناورة.',
        triggerAtSec: 2,
      },
    ],
    hasArtilleryEvents: rng() > 0.35,
    hasSupplyDrops: true,
    hasAlliedEscort: objectiveKind === 'defend_convoy',
    parTimeSec: 230,
  };
}

const SAVE_KEY = 'iron-bastion-tank-3d-v1';

export const DEFAULT_TANK_PROGRESS: TankWarProgress = {
  completedChapterIds: [],
  bestTimeByChapter: {},
  totalKills: 0,
  selectedTankClass: 'leopard_mbt',
  unlockedClassIds: ['leopard_mbt', 'titan_heavy', 'phantom_recon'],
};

export function loadTankWarProgress(): TankWarProgress {
  try {
    const raw = window.localStorage.getItem(SAVE_KEY);
    if (!raw) return { ...DEFAULT_TANK_PROGRESS };
    const parsed = JSON.parse(raw) as Partial<TankWarProgress>;
    return {
      ...DEFAULT_TANK_PROGRESS,
      ...parsed,
      completedChapterIds: Array.isArray(parsed.completedChapterIds) ? parsed.completedChapterIds : [],
      bestTimeByChapter:
        parsed.bestTimeByChapter && typeof parsed.bestTimeByChapter === 'object'
          ? parsed.bestTimeByChapter
          : {},
      unlockedClassIds:
        Array.isArray(parsed.unlockedClassIds) && parsed.unlockedClassIds.length > 0
          ? parsed.unlockedClassIds
          : ['leopard_mbt', 'titan_heavy', 'phantom_recon'],
    };
  } catch {
    return { ...DEFAULT_TANK_PROGRESS };
  }
}

export function saveTankWarProgress(p: TankWarProgress): void {
  try {
    window.localStorage.setItem(SAVE_KEY, JSON.stringify(p));
  } catch {
    // ignore storage errors
  }
}
