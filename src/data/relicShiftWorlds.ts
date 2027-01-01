import {
  ArtMotionStyleId,
  ChannelId,
  RelicMovableEntity,
  RelicShiftProgress,
  RelicTileSpec,
  RelicWorldLevel,
} from '../types/relicShift';
import bannerImg from '../assets/images/tomb_relic_shift_banner_1798661618152.jpg';

export const RELIC_SHIFT_BANNER = bannerImg;

export const ART_STYLE_OPTIONS: {
  id: ArtMotionStyleId;
  label: string;
  labelAr: string;
  swatch: string;
}[] = [
  { id: 'auto', label: 'World Native', labelAr: 'أسلوب كل عالم', swatch: '#E2A83B' },
  { id: 'impasto_gold', label: 'Van Gogh Impasto', labelAr: 'فان غوخ إمباستو', swatch: '#F59E0B' },
  { id: 'monet_mist', label: 'Monet Waterlight', labelAr: 'مونيه المائي', swatch: '#38BDF8' },
  { id: 'ukiyo_ink', label: 'Ukiyo-e Ink', labelAr: 'أوكييو-إي حبري', swatch: '#C83E2B' },
  { id: 'kurzgesagt_prism', label: 'Prism Vector', labelAr: 'منشور هندسي', swatch: '#A855F7' },
  { id: 'dunhuang_fresco', label: 'Dunhuang Fresco', labelAr: 'جداريات دونهوانغ', swatch: '#2C8C7C' },
];

type BaseChar = '.' | '#' | '~' | 'O' | 'A' | 'B' | 'a' | 'b';

function buildTilesFromLayout(
  rows: string[],
  overrides: Partial<Record<string, Partial<RelicTileSpec>>> = {}
): RelicTileSpec[] {
  const tiles: RelicTileSpec[] = [];
  for (let y = 0; y < rows.length; y++) {
    const row = rows[y];
    for (let x = 0; x < row.length; x++) {
      const ch = row[x] as BaseChar;
      const key = `${x},${y}`;
      let base: RelicTileSpec = { x, y, kind: 'floor', presence: 'both' };
      if (ch === '#') base = { x, y, kind: 'wall', presence: 'both' };
      else if (ch === '~') base = { x, y, kind: 'water', presence: 'both' };
      else if (ch === 'O') base = { x, y, kind: 'pit', presence: 'both' };
      else if (ch === 'A') base = { x, y, kind: 'wall', presence: 'realmA' };
      else if (ch === 'B') base = { x, y, kind: 'wall', presence: 'realmB' };
      else if (ch === 'a') base = { x, y, kind: 'floor', presence: 'realmA' };
      else if (ch === 'b') base = { x, y, kind: 'floor', presence: 'realmB' };
      const ov = overrides[key];
      tiles.push(ov ? { ...base, ...ov } : base);
    }
  }
  return tiles;
}

const g = (channel: ChannelId): Partial<RelicTileSpec> => ({ kind: 'gate', presence: 'both', channel });
const br = (channel: ChannelId): Partial<RelicTileSpec> => ({ kind: 'bridge', presence: 'both', channel });
const pl = (channel: ChannelId): Partial<RelicTileSpec> => ({ kind: 'plate', presence: 'both', channel });
const lv = (channel: ChannelId): Partial<RelicTileSpec> => ({ kind: 'lever', presence: 'both', channel });
const rec = (channel: ChannelId): Partial<RelicTileSpec> => ({ kind: 'receptor', presence: 'both', channel });
const em = (dir: 'N' | 'E' | 'S' | 'W'): Partial<RelicTileSpec> => ({ kind: 'emitter', presence: 'both', dir });
const mir = (mirrorDir: 'slash' | 'backslash'): Partial<RelicTileSpec> => ({ kind: 'mirror', presence: 'both', mirrorDir });
const anc: Partial<RelicTileSpec> = { kind: 'anchor', presence: 'both' };

export const RELIC_SHIFT_WORLDS: RelicWorldLevel[] = [
  // WORLD 1: Sunlit Courtyard of Luxor (Van Gogh Impasto Gold)
  {
    id: 'luxor_courtyard',
    index: 1,
    name: 'Sunlit Courtyard of Luxor',
    nameAr: 'فناء الأقصر الشمسي',
    subtitle: 'Push stone blocks into chasms, shift dimensions [Q], and angle the solar obelisk [E].',
    subtitleAr: 'ادفع الكتل الحجرية لردم الهوة، بدّل البُعد بـ [Q]، ووجّه مسلة الشمس بـ [E].',
    artStyle: 'impasto_gold',
    hint: 'Push the stone block East into the pit (4,5). Cross, press [Q] to phase through the amber wall at (7,5), then rotate the mirror at (9,4) with [E] so the beam hits the receptor!',
    hintAr: 'ادفع المكعب الحجري شرقاً ليسد الهوة، اعبر واضغط [Q] لاختراق الجدار الزمني، ثم أدر المرآة [E] ليصيب الشعاع المستقبل الذهبي.',
    cols: 11,
    rows: 8,
    spawn: { x: 1, y: 5, realm: 'A' },
    relic: { x: 8, y: 2, name: 'Sun Scarab Key', nameAr: 'مفتاح الجعران الشمسي' },
    scarab: { x: 2, y: 1 },
    portal: { x: 5, y: 6 },
    tiles: buildTilesFromLayout(
      [
        '###########',
        '#.#.O....E#',
        '#A#.O....##',
        '#...O..####',
        '#...O.....#',
        '#...O..A..#',
        '##..O.....#',
        '###########',
      ],
      {
        '7,2': g('gold'),
        '9,1': em('S'),
        '9,4': mir('backslash'),
        '5,4': rec('gold'),
      }
    ),
    movables: [{ id: 'w1_box1', kind: 'box', x: 2, y: 5, presence: 'both' }],
    parMoves: 34,
  },

  // WORLD 2: Monet's Sunken Mirror Gardens (Monet Mist)
  {
    id: 'monet_gardens',
    index: 2,
    name: "Monet's Sunken Gardens",
    nameAr: 'حدائق مونيه الغارقة',
    subtitle: 'Grapple across lotus waters [Space], phase-unblock the sunbeam [Q], and align twin mirrors.',
    subtitleAr: 'تأرجح بالخطاف فوق مياه اللوتس [Space]، أزل العائق الضوئي بـ [Q]، واضبط المرآتين.',
    artStyle: 'monet_mist',
    hint: 'Grapple North from (2,4) across water using [Space]. Rotate Mirror (4,1) to (\\) with [E], shift to Astral Era [Q] so the phase wall (4,2) vanishes, grapple back South, rotate (4,4) to (\\), and push (6,5) block onto (8,5) for the Scarab!',
    hintAr: 'تعلّق بالخطاف [Space] نحو الشمال، أدر المرآة الأولى بـ [E]، بدّل إلى البُعد الليلي [Q] ليمر الضوء، عد جنوباً وأدر المرآة الثانية ليفتح الجسر الذهبي.',
    cols: 11,
    rows: 8,
    spawn: { x: 1, y: 6, realm: 'A' },
    relic: { x: 9, y: 1, name: 'Lotus Chalice', nameAr: 'كأس اللوتس الخالد' },
    scarab: { x: 9, y: 6 },
    portal: { x: 9, y: 2 },
    tiles: buildTilesFromLayout(
      [
        '###########',
        '#E...#....#',
        '#..A.#....#',
        '~~~~~~~.~.#',
        '#.........#',
        '#.........#',
        '#.......###',
        '###########',
      ],
      {
        '1,1': em('E'),
        '4,1': mir('slash'),
        '2,1': anc,
        '2,5': anc,
        '4,4': mir('slash'),
        '7,4': rec('gold'),
        '5,5': g('gold'),
        '8,3': br('gold'),
        '8,5': pl('jade'),
        '8,6': g('jade'),
        '9,6': { kind: 'floor', presence: 'both' },
      }
    ),
    movables: [{ id: 'w2_box1', kind: 'box', x: 6, y: 5, presence: 'both' }],
    parMoves: 44,
  },

  // WORLD 3: Ukiyo-e Obsidian Vault (Ukiyo-e Ink)
  {
    id: 'ukiyo_vault',
    index: 3,
    name: 'Ukiyo-e Obsidian Vault',
    nameAr: 'خزنة الأوكييو-إي الحجرية',
    subtitle: 'Push a mirror sled into the beam path, bounce light over the chasm, and bridge Astral tiles.',
    subtitleAr: 'ادفع عربة المرآة إلى مسار الشعاع، اعكسه فوق الهاوية، واعبر الجسر الأثيري.',
    artStyle: 'ukiyo_ink',
    hint: 'Push the mirror sled at (3,5) South to (3,6) and set it to (/). That bounces the East beam North to (3,1) and East across the pit to (7,1)! Cross the bridge, shift to Astral Era [Q] so (8,5) solidifies, and push block (7,4) to (9,5).',
    hintAr: 'ادفع المرآة المتحركة لأسفل أمام الشعاع واضبطها لتعكس الضوء شمالاً نحو الجسر، ثم انتقل للبُعد الليلي [Q] لدفع المكعب فوق البلاطة الأثيرية.',
    cols: 11,
    rows: 8,
    spawn: { x: 1, y: 4, realm: 'A' },
    relic: { x: 9, y: 2, name: 'Crimson Seal', nameAr: 'الختم القرمزي العتيق' },
    scarab: { x: 1, y: 1 },
    portal: { x: 7, y: 2 },
    tiles: buildTilesFromLayout(
      [
        '###########',
        '#.A..O....#',
        '##...O..#.#',
        '#....O##.##',
        '#.........#',
        '#....O..b.#',
        '#E...O....#',
        '###########',
      ],
      {
        '1,6': em('E'),
        '3,1': mir('slash'),
        '7,1': rec('gold'),
        '5,4': br('gold'),
        '8,3': g('jade'),
        '9,5': pl('jade'),
      }
    ),
    movables: [
      { id: 'w3_pm1', kind: 'push_mirror', x: 3, y: 5, presence: 'both', mirrorDir: 'backslash' },
      { id: 'w3_box1', kind: 'box', x: 7, y: 4, presence: 'both' },
    ],
    parMoves: 48,
  },

  // WORLD 4: Chronosphere of Shifting Glaciers (Kurzgesagt Prism)
  {
    id: 'chronosphere_glacier',
    index: 4,
    name: 'Chronosphere of Shifting Glaciers',
    nameAr: 'كبسولة الأنهار المتجمدة',
    subtitle: 'Sun bridges hold only in Day Era; Astral bridges hold only at Night. Weave both realms!',
    subtitleAr: 'جسور الشمس تصمد نهاراً وجسور النجوم ليلاً — انسج خطواتك بين العالمين!',
    artStyle: 'kurzgesagt_prism',
    hint: 'Cross North at (3,4) in Day Era [Q]. Rotate (5,1) to (\\). Shift to Night [Q] to pass (6,2), push (8,2) onto (9,2) plate, cross South at (7,4), push mirror (6,6) to (5,6) as (\\)!',
    hintAr: 'اعبر شمالاً في عالم الشمس [Q] واضبط المرآة الأولى، بدّل لعالم النجوم لعبور الجدار ودفع المكعب، ثم عد جنوباً لتوجيه المرآة الثانية.',
    cols: 11,
    rows: 8,
    spawn: { x: 2, y: 5, realm: 'A' },
    relic: { x: 1, y: 6, name: 'Prism Chronometer', nameAr: 'ساعة المنشور الكونية' },
    scarab: { x: 4, y: 3 },
    portal: { x: 2, y: 1 },
    tiles: buildTilesFromLayout(
      [
        '###########',
        '#E...#.A..#',
        '#....A....#',
        '#..#..#...#',
        '#O.aO~Ob~~#',
        '##........#',
        '#.........#',
        '###########',
      ],
      {
        '1,1': em('E'),
        '5,1': mir('slash'),
        '4,2': anc,
        '4,6': anc,
        '9,2': pl('jade'),
        '8,6': g('jade'),
        '9,6': rec('gold'),
        '2,6': g('gold'),
        '5,2': { kind: 'wall', presence: 'realmA' },
      }
    ),
    movables: [
      { id: 'w4_box1', kind: 'box', x: 8, y: 2, presence: 'both' },
      { id: 'w4_pm1', kind: 'push_mirror', x: 6, y: 6, presence: 'both', mirrorDir: 'slash' },
    ],
    parMoves: 56,
  },

  // WORLD 5: Dunhuang Hall of Three Seals (Dunhuang Fresco)
  {
    id: 'dunhuang_three_seals',
    index: 5,
    name: 'Dunhuang Hall of Three Seals',
    nameAr: 'قاعة دونهوانغ للأختام الثلاثة',
    subtitle: 'Unseal Ruby, Jade & Gold locks in chain order using grapple, twin-block pit relay, and light.',
    subtitleAr: 'فك الأختام الثلاثة بالترتيب الذكي: خطاف الحافة، سد الهوة بمكعبين، واختراق الضوء.',
    artStyle: 'dunhuang_fresco',
    hint: '1) Grapple North from (2,4) to pull Ruby Lever (1,1). 2) Push block (3,4) into pit (4,4), then push block (3,5) onto Jade Plate (5,4). 3) Shift to Night [Q] so (7,2) opens and rotate (7,5) mirror to (/)!',
    hintAr: '1) استخدم الخطاف لشد رافعة الياقوت. 2) ادفع المكعب الأول لردم الهوة والثاني فوق البلاطة الخضراء. 3) بدّل للبُعد الليلي [Q] ليمر الشعاع عبر الممر المفتوح.',
    cols: 11,
    rows: 8,
    spawn: { x: 1, y: 6, realm: 'A' },
    relic: { x: 9, y: 3, name: 'Dunhuang Celestial Sutra', nameAr: 'لفافة دونهوانغ السماوية' },
    scarab: { x: 1, y: 4 },
    portal: { x: 9, y: 5 },
    tiles: buildTilesFromLayout(
      [
        '###########',
        '#..#E.....#',
        '#O.....A..#',
        '#.O.......#',
        '#...O.###.#',
        '#b........#',
        '#.........#',
        '###########',
      ],
      {
        '1,1': lv('ruby'),
        '2,1': anc,
        '2,4': anc,
        '4,1': em('E'),
        '7,1': mir('backslash'),
        '6,3': g('gold'),
        '7,3': g('jade'),
        '8,3': g('ruby'),
        '5,4': pl('jade'),
        '7,4': { kind: 'pit', presence: 'both' },
        '7,5': mir('backslash'),
        '5,5': rec('gold'),
      }
    ),
    movables: [
      { id: 'w5_box1', kind: 'box', x: 3, y: 4, presence: 'both' },
      { id: 'w5_box2', kind: 'box', x: 3, y: 5, presence: 'both' },
    ],
    parMoves: 62,
  },

  // WORLD 6: The Eternal Astral Sanctum (Van Gogh Starry Impasto)
  {
    id: 'eternal_sanctum',
    index: 6,
    name: 'The Eternal Astral Sanctum',
    nameAr: 'معبد الأبعاد الأبدي',
    subtitle: 'Grand Master Synthesis: bridge the abyss, align cross-era mirrors, and claim the Omega Relic.',
    subtitleAr: 'الاختبار الأعظم: ردم الهاوية، عكس الضوء بين عصرين، وفتح بوابة الخلود.',
    artStyle: 'impasto_gold',
    hint: 'Push (2,5) into pit (5,5) & flip Jade Lever (7,5). Push mirror (3,6) to (4,6) as (\\). Shift to Night [Q], grapple to (2,1), rotate (4,1) to (\\), grapple back & shift to Day [Q] so (4,2) vanishes for the beam AND cross Gold Bridge (5,3)!',
    hintAr: 'ردم (5,5) واضغط رافعة اليشم، ضع المرآة السفلى، انتقل لليل [Q] وتعلّق للشمال لضبط (4,1)، ثم عد للنهار [Q] ليمر الضوء ويعبر بك الجسر الذهبي!',
    cols: 11,
    rows: 8,
    spawn: { x: 1, y: 5, realm: 'A' },
    relic: { x: 9, y: 5, name: 'Crown of Twin Realms', nameAr: 'تاج العالَمَين الأبدي' },
    scarab: { x: 9, y: 1 },
    portal: { x: 9, y: 6 },
    tiles: buildTilesFromLayout(
      [
        '###########',
        '#E......A.#',
        '#.A.BO....#',
        '###B.O....#',
        '#....O###.#',
        '#....O....#',
        '#....O....#',
        '###########',
      ],
      {
        '1,1': em('E'),
        '2,1': anc,
        '2,3': anc,
        '4,1': mir('slash'),
        '5,3': br('gold'),
        '8,2': pl('ruby'),
        '9,4': g('ruby'),
        '7,5': lv('jade'),
        '6,6': g('jade'),
        '7,6': rec('gold'),
      }
    ),
    movables: [
      { id: 'w6_box1', kind: 'box', x: 2, y: 5, presence: 'both' },
      { id: 'w6_box2', kind: 'box', x: 7, y: 2, presence: 'both' },
      { id: 'w6_pm1', kind: 'push_mirror', x: 3, y: 6, presence: 'both', mirrorDir: 'slash' },
    ],
    parMoves: 72,
  },
];

const SAVE_KEY = 'relic-shift-25d-progress-v1';

export const DEFAULT_RELIC_PROGRESS: RelicShiftProgress = {
  completedWorldIds: [],
  scarabWorldIds: [],
  bestMovesByWorld: {},
  preferredArtStyle: 'auto',
  currentWorldId: RELIC_SHIFT_WORLDS[0].id,
};

export function loadRelicProgress(): RelicShiftProgress {
  try {
    const raw = window.localStorage.getItem(SAVE_KEY);
    if (!raw) return { ...DEFAULT_RELIC_PROGRESS };
    const parsed = JSON.parse(raw) as Partial<RelicShiftProgress>;
    return {
      ...DEFAULT_RELIC_PROGRESS,
      ...parsed,
      completedWorldIds: Array.isArray(parsed.completedWorldIds) ? parsed.completedWorldIds : [],
      scarabWorldIds: Array.isArray(parsed.scarabWorldIds) ? parsed.scarabWorldIds : [],
      bestMovesByWorld:
        parsed.bestMovesByWorld && typeof parsed.bestMovesByWorld === 'object'
          ? parsed.bestMovesByWorld
          : {},
    };
  } catch {
    return { ...DEFAULT_RELIC_PROGRESS };
  }
}

export function saveRelicProgress(p: RelicShiftProgress): void {
  try {
    window.localStorage.setItem(SAVE_KEY, JSON.stringify(p));
  } catch {
    // ignore storage quota errors
  }
}
