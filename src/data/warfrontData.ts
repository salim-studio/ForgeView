import type {
  WarArchitectureKind,
  WarBuildingBox,
  WarCheckpointSpec,
  WarEraGroup,
  WarHelmetStyle,
  WarTheaterPalette,
  WarTheaterSpec,
  WarTrapKind,
  WarTrapSpec,
  WarUniformStyle,
  WarWeaponCategory,
  WarWeaponSpec,
  WarWeatherKind,
} from '../types/warfront';

/**
 * Expanded 40× surface area:
 * Old city: 164m × 164m = 26,896 m² (half = 82)
 * New city: 1,040m × 1,040m = 1,081,600 m² (half = 520) -> 40.2× larger!
 */
export const WARFRONT_CITY_HALF = 520;
export const WARFRONT_WORLD_SCALE_LABEL = '40× (1.04 km²)';

export function formatWarYear(year: number): string {
  return year < 0 ? `${Math.abs(year)} BCE` : `${year}`;
}

export function wfMulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const WARFRONT_ERA_META: Record<
  WarEraGroup,
  { label: string; labelAr: string; range: string; color: string }
> = {
  ancient: { label: 'Ancient', labelAr: 'العصور القديمة', range: '480 BCE – 636', color: '#D97706' },
  medieval: { label: 'Medieval', labelAr: 'العصور الوسطى', range: '1066 – 1453', color: '#B45309' },
  gunpowder: { label: 'Gunpowder', labelAr: 'عصر البارود', range: '1521 – 1885', color: '#E11D48' },
  world_wars: { label: 'World Wars', labelAr: 'الحربان العالميتان', range: '1915 – 1945', color: '#65A30D' },
  cold_war: { label: 'Cold War', labelAr: 'الحرب الباردة', range: '1950 – 1984', color: '#10B981' },
  modern: { label: 'Modern Era', labelAr: 'العصر الحديث', range: '1991 – 2024', color: '#38BDF8' },
};

export const WARFRONT_CATEGORY_META: Record<
  WarWeaponCategory,
  { full: string; short: string; color: string }
> = {
  smg: { full: 'Submachine Gun', short: 'SMG', color: '#10B981' },
  ar: { full: 'Assault Rifle', short: 'AR', color: '#3B82F6' },
  rifle: { full: 'Service Rifle', short: 'RIFLE', color: '#D97706' },
  lmg: { full: 'Light Machine Gun', short: 'LMG', color: '#EF4444' },
  shotgun: { full: 'Combat Shotgun', short: 'SG', color: '#F97316' },
  sniper: { full: 'Marksman Rifle', short: 'SR', color: '#A855F7' },
  pistol: { full: 'Sidearm', short: 'HG', color: '#EAB308' },
};

// Reusable authentic era weapon kits
const WEAPONS_ANCIENT = (p: string): WarWeaponSpec[] => [
  { id: `${p}_bow`, name: 'Composite War Bow', category: 'ar', damage: 34, headshotMult: 2.3, fireDelay: 0.34, magSize: 24, reloadSec: 1.5, range: 110, spread: 0.009, pellets: 1, color: '#D97706', woodStock: true, eraNote: 'Fast recurve horn bow for street volleys' },
  { id: `${p}_jav`, name: 'Iron Pilum Javelin', category: 'rifle', damage: 64, headshotMult: 2.4, fireDelay: 0.54, magSize: 8, reloadSec: 1.6, range: 85, spread: 0.006, pellets: 1, color: '#F59E0B', woodStock: true, eraNote: 'Armor-piercing thrown infantry spear' },
  { id: `${p}_sling`, name: 'Lead-Bullet Sling', category: 'smg', damage: 22, headshotMult: 2.0, fireDelay: 0.16, magSize: 30, reloadSec: 1.3, range: 62, spread: 0.022, pellets: 1, color: '#10B981', eraNote: 'Rapid-fire Mediterranean skirmisher sling' },
  { id: `${p}_gladius`, name: 'Bronze Dart Volley', category: 'shotgun', damage: 20, headshotMult: 1.5, fireDelay: 0.62, magSize: 6, reloadSec: 1.7, range: 28, spread: 0.07, pellets: 5, color: '#F97316', woodStock: true, eraNote: 'Close-range weighted plumbata darts' },
  { id: `${p}_ballista`, name: 'Hand Scorpio Bolt', category: 'sniper', damage: 118, headshotMult: 2.6, fireDelay: 1.05, magSize: 5, reloadSec: 2.2, range: 190, spread: 0.002, pellets: 1, color: '#A855F7', woodStock: true, zoomFov: 24, eraNote: 'Precision torsion bolt launcher' },
  { id: `${p}_knives`, name: 'Throwing Daggers', category: 'pistol', damage: 30, headshotMult: 2.2, fireDelay: 0.22, magSize: 12, reloadSec: 1.0, range: 40, spread: 0.015, pellets: 1, color: '#EAB308', eraNote: 'Balanced steel sidearm blades' },
];

const WEAPONS_MEDIEVAL = (p: string): WarWeaponSpec[] => [
  { id: `${p}_xbow`, name: 'Heavy Arbalest', category: 'rifle', damage: 72, headshotMult: 2.4, fireDelay: 0.58, magSize: 8, reloadSec: 1.8, range: 125, spread: 0.004, pellets: 1, color: '#D97706', woodStock: true, eraNote: 'Steel-prod siege crossbow' },
  { id: `${p}_longbow`, name: 'Yew War Longbow', category: 'ar', damage: 38, headshotMult: 2.3, fireDelay: 0.3, magSize: 20, reloadSec: 1.5, range: 135, spread: 0.008, pellets: 1, color: '#10B981', woodStock: true, eraNote: 'High-draw armor-piercing bodkin bow' },
  { id: `${p}_handgonne`, name: 'Bronze Handgonne', category: 'shotgun', damage: 24, headshotMult: 1.6, fireDelay: 0.72, magSize: 4, reloadSec: 2.0, range: 30, spread: 0.08, pellets: 6, color: '#F97316', woodStock: true, eraNote: 'Early black-powder scatter cannon' },
  { id: `${p}_repeater`, name: 'Siege Volley Bow', category: 'smg', damage: 24, headshotMult: 2.0, fireDelay: 0.14, magSize: 28, reloadSec: 1.8, range: 68, spread: 0.024, pellets: 1, color: '#3B82F6', woodStock: true, eraNote: 'Rapid bolt cassette launcher' },
  { id: `${p}_sniper_xbow`, name: 'Genoese Windlass', category: 'sniper', damage: 120, headshotMult: 2.6, fireDelay: 0.98, magSize: 5, reloadSec: 2.2, range: 185, spread: 0.002, pellets: 1, color: '#A855F7', woodStock: true, zoomFov: 23, eraNote: 'Long-range parapet sniper crossbow' },
  { id: `${p}_axes`, name: 'Francisca Axes', category: 'pistol', damage: 38, headshotMult: 2.2, fireDelay: 0.28, magSize: 8, reloadSec: 1.2, range: 36, spread: 0.018, pellets: 1, color: '#EAB308', woodStock: true, eraNote: 'Heavy balanced throwing axes' },
];

const WEAPONS_GUNPOWDER = (p: string): WarWeaponSpec[] => [
  { id: `${p}_musket`, name: 'Flintlock Musket', category: 'rifle', damage: 76, headshotMult: 2.4, fireDelay: 0.62, magSize: 6, reloadSec: 1.9, range: 115, spread: 0.01, pellets: 1, color: '#D97706', woodStock: true, eraNote: 'Smoothbore infantry battle musket' },
  { id: `${p}_carbine`, name: 'Cavalry Carbine', category: 'ar', damage: 42, headshotMult: 2.2, fireDelay: 0.28, magSize: 16, reloadSec: 1.6, range: 95, spread: 0.014, pellets: 1, color: '#3B82F6', woodStock: true, eraNote: 'Compact repeating lever/breech carbine' },
  { id: `${p}_blunder`, name: 'Brass Blunderbuss', category: 'shotgun', damage: 22, headshotMult: 1.5, fireDelay: 0.66, magSize: 5, reloadSec: 2.0, range: 26, spread: 0.085, pellets: 7, color: '#F97316', woodStock: true, eraNote: 'Flared-muzzle close-quarters scattergun' },
  { id: `${p}_volley`, name: 'Nock Volley Gun', category: 'lmg', damage: 30, headshotMult: 1.9, fireDelay: 0.14, magSize: 28, reloadSec: 2.3, range: 82, spread: 0.025, pellets: 1, color: '#EF4444', woodStock: true, eraNote: 'Multi-barrel suppressive fire arm' },
  { id: `${p}_sharps`, name: 'Sharps Rifle Scoped', category: 'sniper', damage: 114, headshotMult: 2.6, fireDelay: 0.92, magSize: 5, reloadSec: 2.0, range: 195, spread: 0.002, pellets: 1, color: '#A855F7', woodStock: true, zoomFov: 22, eraNote: 'Long-range brass-scoped sharpshooter rifle' },
  { id: `${p}_revolver`, name: 'Colt Army Revolver', category: 'pistol', damage: 38, headshotMult: 2.2, fireDelay: 0.26, magSize: 6, reloadSec: 1.3, range: 44, spread: 0.015, pellets: 1, color: '#EAB308', woodStock: true, eraNote: '.44 percussion cylinder revolver' },
];

const WEAPONS_WW1 = (p: string): WarWeaponSpec[] => [
  { id: `${p}_mp18`, name: 'MP 18 Trench SMG', category: 'smg', damage: 25, headshotMult: 2.0, fireDelay: 0.11, magSize: 32, reloadSec: 1.7, range: 54, spread: 0.022, pellets: 1, color: '#10B981', woodStock: true, drumMag: true, eraNote: 'Pioneer Great War trench SMG' },
  { id: `${p}_enfield`, name: 'Lee-Enfield Mk III', category: 'rifle', damage: 72, headshotMult: 2.4, fireDelay: 0.52, magSize: 10, reloadSec: 1.75, range: 135, spread: 0.004, pellets: 1, color: '#D97706', woodStock: true, eraNote: 'Fast 10-round bolt-action rifle' },
  { id: `${p}_lewis`, name: 'Lewis Gun LMG', category: 'lmg', damage: 36, headshotMult: 1.9, fireDelay: 0.125, magSize: 47, reloadSec: 2.3, range: 95, spread: 0.021, pellets: 1, color: '#EF4444', woodStock: true, drumMag: true, eraNote: 'Pan-mag shrouded squad machine gun' },
  { id: `${p}_trench`, name: 'M1897 Trench Gun', category: 'shotgun', damage: 21, headshotMult: 1.5, fireDelay: 0.62, magSize: 6, reloadSec: 1.85, range: 26, spread: 0.075, pellets: 6, color: '#F97316', woodStock: true, eraNote: 'Trench-clearing pump shotgun' },
  { id: `${p}_gewehr`, name: 'Scoped Mauser 98', category: 'sniper', damage: 112, headshotMult: 2.6, fireDelay: 0.88, magSize: 5, reloadSec: 2.0, range: 195, spread: 0.002, pellets: 1, color: '#A855F7', woodStock: true, zoomFov: 21, eraNote: 'Long-range optic trench sniper' },
  { id: `${p}_webley`, name: 'Webley Mk VI', category: 'pistol', damage: 38, headshotMult: 2.1, fireDelay: 0.28, magSize: 6, reloadSec: 1.3, range: 38, spread: 0.017, pellets: 1, color: '#EAB308', eraNote: '.455 top-break officer revolver' },
];

const WEAPONS_WW2 = (p: string): WarWeaponSpec[] => [
  { id: `${p}_thompson`, name: 'M1A1 Thompson', category: 'smg', damage: 26, headshotMult: 2.0, fireDelay: 0.09, magSize: 30, reloadSec: 1.55, range: 60, spread: 0.021, pellets: 1, color: '#D97706', woodStock: true, eraNote: '.45 ACP classic street SMG' },
  { id: `${p}_stg`, name: 'StG 44 Rifle', category: 'ar', damage: 34, headshotMult: 2.2, fireDelay: 0.105, magSize: 30, reloadSec: 1.6, range: 95, spread: 0.013, pellets: 1, color: '#3B82F6', woodStock: true, eraNote: 'First true modern assault rifle' },
  { id: `${p}_garand`, name: 'M1 Garand', category: 'rifle', damage: 58, headshotMult: 2.35, fireDelay: 0.27, magSize: 8, reloadSec: 1.4, range: 115, spread: 0.007, pellets: 1, color: '#B45309', woodStock: true, eraNote: 'Iconic semi-auto battle rifle' },
  { id: `${p}_mg42`, name: 'MG 42 / BAR LMG', category: 'lmg', damage: 34, headshotMult: 1.85, fireDelay: 0.088, magSize: 50, reloadSec: 2.4, range: 105, spread: 0.024, pellets: 1, color: '#EF4444', eraNote: 'High-RPM suppressive machine gun' },
  { id: `${p}_kar`, name: 'Kar98k Scoped', category: 'sniper', damage: 114, headshotMult: 2.6, fireDelay: 0.85, magSize: 5, reloadSec: 1.95, range: 205, spread: 0.002, pellets: 1, color: '#A855F7', woodStock: true, zoomFov: 20, eraNote: 'Precision marksman rifle' },
  { id: `${p}_m1911`, name: 'Colt M1911', category: 'pistol', damage: 34, headshotMult: 2.1, fireDelay: 0.2, magSize: 7, reloadSec: 1.1, range: 42, spread: 0.014, pellets: 1, color: '#EAB308', eraNote: '.45 caliber service sidearm' },
];

const WEAPONS_COLDWAR = (p: string): WarWeaponSpec[] => [
  { id: `${p}_m16`, name: 'M16A1 Rifle', category: 'ar', damage: 30, headshotMult: 2.2, fireDelay: 0.086, magSize: 30, reloadSec: 1.45, range: 108, spread: 0.011, pellets: 1, color: '#3B82F6', eraNote: 'Fast 5.56mm service rifle' },
  { id: `${p}_akm`, name: 'AKM 7.62', category: 'ar', damage: 39, headshotMult: 2.1, fireDelay: 0.11, magSize: 30, reloadSec: 1.65, range: 96, spread: 0.015, pellets: 1, color: '#EF4444', woodStock: true, eraNote: 'Legendary rugged assault rifle' },
  { id: `${p}_fal`, name: 'FN FAL Battle Rifle', category: 'rifle', damage: 52, headshotMult: 2.3, fireDelay: 0.2, magSize: 20, reloadSec: 1.65, range: 132, spread: 0.009, pellets: 1, color: '#D97706', eraNote: '7.62 NATO battle rifle' },
  { id: `${p}_m60`, name: 'M60 / RPD LMG', category: 'lmg', damage: 35, headshotMult: 1.85, fireDelay: 0.11, magSize: 100, reloadSec: 2.7, range: 105, spread: 0.022, pellets: 1, color: '#F59E0B', eraNote: 'Belt-fed 100-round suppressor' },
  { id: `${p}_svd`, name: 'SVD Dragunov', category: 'sniper', damage: 98, headshotMult: 2.55, fireDelay: 0.4, magSize: 10, reloadSec: 1.8, range: 210, spread: 0.002, pellets: 1, color: '#A855F7', woodStock: true, zoomFov: 19, eraNote: 'Semi-auto designated marksman rifle' },
  { id: `${p}_pm`, name: 'Browning Hi-Power', category: 'pistol', damage: 31, headshotMult: 2.1, fireDelay: 0.18, magSize: 13, reloadSec: 1.1, range: 40, spread: 0.014, pellets: 1, color: '#EAB308', eraNote: '9mm high-capacity sidearm' },
];

const WEAPONS_MODERN = (p: string): WarWeaponSpec[] => [
  { id: `${p}_m4`, name: 'M4A1 SOPMOD', category: 'ar', damage: 33, headshotMult: 2.25, fireDelay: 0.082, magSize: 30, reloadSec: 1.35, range: 118, spread: 0.009, pellets: 1, color: '#3B82F6', eraNote: 'Modular optic-ready urban carbine' },
  { id: `${p}_ak74`, name: 'AK-74M Tactical', category: 'ar', damage: 34, headshotMult: 2.2, fireDelay: 0.09, magSize: 30, reloadSec: 1.45, range: 114, spread: 0.01, pellets: 1, color: '#10B981', eraNote: 'Low-recoil 5.45mm modern rifle' },
  { id: `${p}_mp5`, name: 'AS Val / MP5SD', category: 'smg', damage: 30, headshotMult: 2.3, fireDelay: 0.076, magSize: 25, reloadSec: 1.3, range: 72, spread: 0.011, pellets: 1, color: '#22D3EE', eraNote: 'Integrally suppressed CQB weapon' },
  { id: `${p}_benelli`, name: 'Benelli M4 Tactical', category: 'shotgun', damage: 22, headshotMult: 1.6, fireDelay: 0.34, magSize: 7, reloadSec: 1.8, range: 30, spread: 0.062, pellets: 6, color: '#F97316', eraNote: 'Semi-auto breaching shotgun' },
  { id: `${p}_m24`, name: 'M2010 / VSS Sniper', category: 'sniper', damage: 115, headshotMult: 2.7, fireDelay: 0.58, magSize: 10, reloadSec: 1.85, range: 245, spread: 0.001, pellets: 1, color: '#A855F7', zoomFov: 18, eraNote: 'Long-range precision optics rifle' },
  { id: `${p}_glock`, name: 'Glock 17 Gen5', category: 'pistol', damage: 29, headshotMult: 2.15, fireDelay: 0.145, magSize: 17, reloadSec: 1.0, range: 44, spread: 0.012, pellets: 1, color: '#EAB308', eraNote: 'Modern 17-round polymer sidearm' },
];

// Reusable visual biome palettes
const PAL_MEDITERRANEAN: WarTheaterPalette = {
  skyTop: '#1D5E9E', skyMid: '#7AB1D9', skyHorizon: '#F2DCBA', fogColor: '#DBC6A5', fogDensity: 0.0032,
  sunColor: '#FFF1CA', sunIntensity: 2.25, hemiSky: '#D6EBFF', hemiGround: '#8B7152',
  groundBase: '#BFA377', roadColor: '#A38B63',
  wallColors: ['#E6D8C0', '#D9C8AA', '#CFC0A3'], roofColors: ['#A2513B', '#8E4B39'], trimColor: '#7A6852', accentColor: '#DC2626',
  playerUniform: '#8F2D24', playerHelmet: '#B98C3D', playerVest: '#705136',
  enemyUniform: '#3D5263', enemyHelmet: '#8B7448', enemyVest: '#4D3C2A', foliageColor: '#4A6E35',
};
const PAL_DESERT_ANCIENT: WarTheaterPalette = {
  skyTop: '#1E5B94', skyMid: '#86B4D4', skyHorizon: '#F4D2A0', fogColor: '#E1BE8F', fogDensity: 0.0033,
  sunColor: '#FFEAB8', sunIntensity: 2.3, hemiSky: '#F0E1C6', hemiGround: '#A57E4F',
  groundBase: '#D1AC76', roadColor: '#B5905B',
  wallColors: ['#D9BD90', '#C9AB7F', '#BFA075'], roofColors: ['#A6885E', '#8F734C'], trimColor: '#694E30', accentColor: '#F59E0B',
  playerUniform: '#9E7B47', playerHelmet: '#B8954A', playerVest: '#664B2C',
  enemyUniform: '#554A41', enemyHelmet: '#6A5B47', enemyVest: '#3B342E', foliageColor: '#5B7440', isPalm: true,
};
const PAL_GREEN_EUROPE: WarTheaterPalette = {
  skyTop: '#33526E', skyMid: '#859EB0', skyHorizon: '#D8CEBA', fogColor: '#BFC0B6', fogDensity: 0.0036,
  sunColor: '#FFE8BE', sunIntensity: 1.95, hemiSky: '#C7D6DF', hemiGround: '#505640',
  groundBase: '#5D6E48', roadColor: '#686259',
  wallColors: ['#B3ACA0', '#9E9689', '#C0B8AA'], roofColors: ['#3E4652', '#4F423B'], trimColor: '#463A30', accentColor: '#D97706',
  playerUniform: '#5B624B', playerHelmet: '#6B7278', playerVest: '#4D3C2C',
  enemyUniform: '#474B52', enemyHelmet: '#3D4148', enemyVest: '#33363B', foliageColor: '#3E6231', isPine: true,
};
const PAL_OTTOMAN: WarTheaterPalette = {
  skyTop: '#24588F', skyMid: '#7FA5C8', skyHorizon: '#EDD3B0', fogColor: '#D8BE9F', fogDensity: 0.0032,
  sunColor: '#FFEEC4', sunIntensity: 2.2, hemiSky: '#D5E4F2', hemiGround: '#7C654E',
  groundBase: '#AB9576', roadColor: '#877865',
  wallColors: ['#E2D6C2', '#D4C3A8', '#C6B093'], roofColors: ['#5F6B75', '#8C533E'], trimColor: '#5B4532', accentColor: '#E11D48',
  playerUniform: '#7F2B2B', playerHelmet: '#B58D46', playerVest: '#3E4852',
  enemyUniform: '#4E3866', enemyHelmet: '#C49F4E', enemyVest: '#3A2E47', foliageColor: '#436B38', isPalm: false,
};
const PAL_SNOW_RUIN: WarTheaterPalette = {
  skyTop: '#242E3A', skyMid: '#556372', skyHorizon: '#AAB4BE', fogColor: '#98A4AE', fogDensity: 0.0042,
  sunColor: '#E6EFF8', sunIntensity: 1.65, hemiSky: '#C4D4E2', hemiGround: '#6B7280',
  groundBase: '#CFD8E2', roadColor: '#8F9EAD',
  wallColors: ['#7D4D42', '#6C463C', '#7A746E'], roofColors: ['#334155', '#475569'], trimColor: '#E2E8F0', accentColor: '#EF4444',
  playerUniform: '#6C5D49', playerHelmet: '#4E5847', playerVest: '#524435',
  enemyUniform: '#475159', enemyHelmet: '#2E353A', enemyVest: '#373F45', foliageColor: '#4B5B50', isSnow: true, isPine: true,
};
const PAL_JUNGLE: WarTheaterPalette = {
  skyTop: '#1D423A', skyMid: '#3C705C', skyHorizon: '#9AB896', fogColor: '#6D8D70', fogDensity: 0.0046,
  sunColor: '#FFE0A3', sunIntensity: 1.8, hemiSky: '#A8CCA7', hemiGround: '#3E4A2E',
  groundBase: '#485C33', roadColor: '#5D4B37',
  wallColors: ['#8B714D', '#765E3E', '#9C8159'], roofColors: ['#5E4E34', '#4A3E2A'], trimColor: '#3C2E1F', accentColor: '#10B981',
  playerUniform: '#435C36', playerHelmet: '#374B2C', playerVest: '#515A3E',
  enemyUniform: '#594D3B', enemyHelmet: '#6C5D44', enemyVest: '#3F372B', foliageColor: '#296832', isPalm: true,
};
const PAL_MODERN_URBAN: WarTheaterPalette = {
  skyTop: '#2B3540', skyMid: '#596673', skyHorizon: '#9FAAB5', fogColor: '#8A96A1', fogDensity: 0.0036,
  sunColor: '#DCE5ED', sunIntensity: 1.65, hemiSky: '#B2C0CC', hemiGround: '#4A5058',
  groundBase: '#585F68', roadColor: '#3E444D',
  wallColors: ['#7E858C', '#6F7780', '#8C9298'], roofColors: ['#363D45', '#2E343B'], trimColor: '#252B31', accentColor: '#38BDF8',
  playerUniform: '#6C7354', playerHelmet: '#4E543E', playerVest: '#5C6148',
  enemyUniform: '#47504A', enemyHelmet: '#363E38', enemyVest: '#3F4741', foliageColor: '#4E5A44',
};
const PAL_WW1_MUD: WarTheaterPalette = {
  skyTop: '#2E343B', skyMid: '#596169', skyHorizon: '#8A8C84', fogColor: '#767870', fogDensity: 0.0048,
  sunColor: '#D6D9CE', sunIntensity: 1.35, hemiSky: '#98A1A6', hemiGround: '#433A31',
  groundBase: '#504438', roadColor: '#3F362D',
  wallColors: ['#7E7970', '#6E685F', '#8A8277'], roofColors: ['#3F3C38', '#4F4A44'], trimColor: '#2E2B27', accentColor: '#A8A29E',
  playerUniform: '#5E6873', playerHelmet: '#46505A', playerVest: '#5C4D3D',
  enemyUniform: '#525951', enemyHelmet: '#343A34', enemyVest: '#3F423B', foliageColor: '#414734',
};
const PAL_COLONIAL_PORT: WarTheaterPalette = {
  skyTop: '#1E64A8', skyMid: '#7BB6DE', skyHorizon: '#F2DCC0', fogColor: '#E3CAA6', fogDensity: 0.0031,
  sunColor: '#FFF3D2', sunIntensity: 2.2, hemiSky: '#D5E8FA', hemiGround: '#9E825E',
  groundBase: '#C7A97E', roadColor: '#9E896B',
  wallColors: ['#DEC9AC', '#CFAF90', '#D9C2A8', '#BBC6BF'], roofColors: ['#7D848A', '#8F6A52'], trimColor: '#4B4845', accentColor: '#F97316',
  playerUniform: '#A62B2B', playerHelmet: '#232830', playerVest: '#EAE5D8',
  enemyUniform: '#3D526B', enemyHelmet: '#253140', enemyVest: '#C9B99B', foliageColor: '#3E7B42', isPalm: true,
};

interface TheaterDraft {
  id: string;
  title: string;
  titleAr: string;
  warName: string;
  warNameAr: string;
  country: string;
  countryAr: string;
  city: string;
  year: number;
  eraGroup: WarEraGroup;
  architecture: WarArchitectureKind;
  weather: WarWeatherKind;
  playerHelmetStyle: WarHelmetStyle;
  enemyHelmetStyle: WarHelmetStyle;
  uniformStyle: WarUniformStyle;
  briefing: string;
  briefingAr: string;
  bannerKey?: WarTheaterSpec['bannerKey'];
  seed: number;
  enemyCountBase: number;
  palette: WarTheaterPalette;
  objectives: [string, string, string];
}

function makeTheater(d: TheaterDraft): WarTheaterSpec {
  const weapons =
    d.eraGroup === 'ancient'
      ? WEAPONS_ANCIENT(d.id)
      : d.eraGroup === 'medieval'
        ? WEAPONS_MEDIEVAL(d.id)
        : d.eraGroup === 'gunpowder'
          ? WEAPONS_GUNPOWDER(d.id)
          : d.eraGroup === 'world_wars'
            ? d.year < 1930
              ? WEAPONS_WW1(d.id)
              : WEAPONS_WW2(d.id)
            : d.eraGroup === 'cold_war'
              ? WEAPONS_COLDWAR(d.id)
              : WEAPONS_MODERN(d.id);

  const musicScale =
    d.eraGroup === 'ancient' || d.eraGroup === 'medieval'
      ? 'heroic'
      : d.eraGroup === 'modern'
        ? 'cyber'
        : d.palette.isSnow
          ? 'boss'
          : 'dungeon';

  return {
    ...d,
    musicBpm: d.eraGroup === 'modern' ? 132 : d.eraGroup === 'world_wars' ? 120 : 108,
    musicBaseHz: d.eraGroup === 'ancient' ? 98 : d.eraGroup === 'medieval' ? 104 : 112,
    musicScale,
    weapons,
  };
}

export const WARFRONT_THEATERS: WarTheaterSpec[] = [
  // ===================== 1. ANCIENT ERA (8 Worlds: 480 BCE – 636 CE) =====================
  makeTheater({
    id: 'thermopylae-480bc', title: 'Thermopylae Pass', titleAr: 'ممر ثيرموبيلاي',
    warName: 'Greco-Persian Wars', warNameAr: 'الحروب اليونانية الفارسية', country: 'Greece', countryAr: 'اليونان',
    city: 'Hot Gates', year: -480, eraGroup: 'ancient', architecture: 'ancient_stone', weather: 'dust',
    playerHelmetStyle: 'corinthian', enemyHelmetStyle: 'turban', uniformStyle: 'legionary',
    briefing: 'Hold the coastal limestone gorge of the Hot Gates amid marble shrines, stone walls, and spiked choke-point traps.',
    briefingAr: 'صمد في ممر ثيرموبيلاي الحجري وسط المعابد اليونانية والفخاخ والكمائن القديمة.',
    seed: 48001, enemyCountBase: 20, palette: PAL_MEDITERRANEAN,
    objectives: ['Phocian Wall', 'Middle Gate', 'Shrine Terrace'],
  }),
  makeTheater({
    id: 'gaugamela-331bc', title: 'Gaugamela Plains', titleAr: 'سهول غوغميلا',
    warName: 'Wars of Alexander', warNameAr: 'حروب الإسكندر المقدوني', country: 'Iraq', countryAr: 'العراق القديم',
    city: 'Arbela', year: -331, eraGroup: 'ancient', architecture: 'ancient_stone', weather: 'dust',
    playerHelmetStyle: 'corinthian', enemyHelmetStyle: 'turban', uniformStyle: 'legionary',
    briefing: 'Sweep across vast sun-baked Mesopotamian mudbrick forts, chariot lanes, and hidden pit traps.',
    briefingAr: 'معركة مفتوحة شاسعة عبر القلاع الطينية وممرات العربات في سهول العراق القديمة.',
    seed: 33102, enemyCountBase: 22, palette: PAL_DESERT_ANCIENT,
    objectives: ['Royal Camp', 'Mudbrick Gate', 'High Ridge'],
  }),
  makeTheater({
    id: 'carthage-146bc', title: 'Carthage Harbor', titleAr: 'ميناء قرطاج العظيم',
    warName: 'Third Punic War', warNameAr: 'الحرب البونيقية الثالثة', country: 'Tunisia', countryAr: 'تونس',
    city: 'Carthage', year: -146, eraGroup: 'ancient', architecture: 'ancient_stone', weather: 'ash',
    playerHelmetStyle: 'galea', enemyHelmetStyle: 'corinthian', uniformStyle: 'legionary',
    briefing: 'Push through monumental multi-story Punic streets, colonnade markets, and burning warehouse courtyards.',
    briefingAr: 'اقتحم شوارع قرطاج التاريخية والأعمدة الحجرية والأسواق الساحلية المشتعلة.',
    seed: 14603, enemyCountBase: 22, palette: PAL_MEDITERRANEAN,
    objectives: ['Cothon Quay', 'Market Forum', 'Byrsa Citadel'],
  }),
  makeTheater({
    id: 'alesia-52bc', title: 'Alesia Siege', titleAr: 'حصار أليسيا',
    warName: 'Gallic Wars', warNameAr: 'حروب الغال', country: 'France', countryAr: 'فرنسا (الغال)',
    city: 'Alesia', year: -52, eraGroup: 'ancient', architecture: 'ancient_stone', weather: 'mist',
    playerHelmetStyle: 'galea', enemyHelmetStyle: 'norman', uniformStyle: 'legionary',
    briefing: 'Break through twin Roman timber ramparts, spiked stake fields, and Gallic hilltop stone wards.',
    briefingAr: 'اخترق التحصينات الخشبية الرومانية وحقول الأوتاد والفخاخ في حصار أليسيا.',
    seed: 5204, enemyCountBase: 22, palette: PAL_GREEN_EUROPE,
    objectives: ['Timber Rampart', 'Ditch Crossing', 'Oppidum Hill'],
  }),
  makeTheater({
    id: 'teutoburg-9ad', title: 'Teutoburg Forest', titleAr: 'غابة تويتوبورغ',
    warName: 'Roman–Germanic Wars', warNameAr: 'الحروب الرومانية الجرمانية', country: 'Germany', countryAr: 'ألمانيا',
    city: 'Kalkriese', year: 9, eraGroup: 'ancient', architecture: 'vietnam_hut', weather: 'rain',
    playerHelmetStyle: 'galea', enemyHelmetStyle: 'norman', uniformStyle: 'legionary',
    briefing: 'Survive relentless forest ambushes, turf walls, and iron jaw traps inside rain-drenched ancient pine groves.',
    briefingAr: 'تجاوز كمائن الغابة المطيرة وجدران التراب والفخاخ الحديدية في تويتوبورغ.',
    seed: 905, enemyCountBase: 22, palette: PAL_GREEN_EUROPE,
    objectives: ['Supply Road', 'Turf Wall', 'Marsh Exit'],
  }),
  makeTheater({
    id: 'jerusalem-70ad', title: 'Jerusalem Quarter', titleAr: 'أسوار القدس 70 م',
    warName: 'First Jewish–Roman War', warNameAr: 'الحرب الرومانية', country: 'Levant', countryAr: 'المشرق',
    city: 'Jerusalem', year: 70, eraGroup: 'ancient', architecture: 'ancient_stone', weather: 'ash',
    playerHelmetStyle: 'galea', enemyHelmetStyle: 'turban', uniformStyle: 'legionary',
    briefing: 'Clear stepped limestone alleys, arched gates, and fortified temple courtyards under drifting siege smoke.',
    briefingAr: 'معارك ضارية في الأزقة الحجرية والأقواس والساحات المحصنة تحت دخان الحصار.',
    seed: 7006, enemyCountBase: 22, palette: PAL_DESERT_ANCIENT,
    objectives: ['Lower Gate', 'Stone Bazaar', 'Antonia Court'],
  }),
  makeTheater({
    id: 'masada-73ad', title: 'Masada Plateau', titleAr: 'هضبة مسعدة',
    warName: 'Roman Siege', warNameAr: 'الحصار الروماني', country: 'Levant', countryAr: 'المشرق',
    city: 'Dead Sea', year: 73, eraGroup: 'ancient', architecture: 'ancient_stone', weather: 'dust',
    playerHelmetStyle: 'galea', enemyHelmetStyle: 'turban', uniformStyle: 'legionary',
    briefing: 'Ascend sun-scorched desert cliff bastions, vaulted storehouses, and rocky siege rampways.',
    briefingAr: 'تقدم فوق الهضبة الصخرية الصحراوية بين المخازن الحجرية وأبراج المراقبة.',
    seed: 7307, enemyCountBase: 20, palette: PAL_DESERT_ANCIENT,
    objectives: ['Siege Ramp', 'Cistern Court', 'Summit Palace'],
  }),
  makeTheater({
    id: 'yarmouk-636', title: 'Yarmouk Canyon', titleAr: 'وادي اليرموك 636',
    warName: 'Rashidun Campaigns', warNameAr: 'معركة اليرموك', country: 'Jordan', countryAr: 'الأردن',
    city: 'Yarmouk', year: 636, eraGroup: 'ancient', architecture: 'desert_souk', weather: 'dust',
    playerHelmetStyle: 'turban', enemyHelmetStyle: 'corinthian', uniformStyle: 'legionary',
    briefing: 'Master sweeping canyon dust storms, fortified desert encampments, and rapid flank maneuvers across the valley.',
    briefingAr: 'معركة تاريخية شاسعة في وادي اليرموك بين القلاع الرملية وعواصف الغبار.',
    seed: 63608, enemyCountBase: 24, palette: PAL_DESERT_ANCIENT,
    objectives: ['Wadi Bridge', 'Stone Watchtower', 'East Plateau'],
  }),

  // ===================== 2. MEDIEVAL ERA (8 Worlds: 1066 – 1453) =====================
  makeTheater({
    id: 'hastings-1066', title: 'Hastings Ridge', titleAr: 'تلة هاستينغز',
    warName: 'Norman Conquest', warNameAr: 'الفتح النورماندي', country: 'England', countryAr: 'إنجلترا',
    city: 'Senlac Hill', year: 1066, eraGroup: 'medieval', architecture: 'medieval_castle', weather: 'mist',
    playerHelmetStyle: 'norman', enemyHelmetStyle: 'kettle', uniformStyle: 'medieval_mail',
    briefing: 'Storm timber-and-stone hill forts, shield-wall barricades, and misty English hamlet lanes.',
    briefingAr: 'اقتحم القلاع الحجرية والأسوار الخشبية في معركة هاستينغز الضبابية.',
    seed: 106609, enemyCountBase: 22, palette: PAL_GREEN_EUROPE,
    objectives: ['Shield Wall', 'Abbey Courtyard', 'Banner Ridge'],
  }),
  makeTheater({
    id: 'hattin-1187', title: 'Hattin Citadel', titleAr: 'حطين 1187',
    warName: 'Crusades', warNameAr: 'معركة حطين', country: 'Palestine', countryAr: 'فلسطين',
    city: 'Tiberias', year: 1187, eraGroup: 'medieval', architecture: 'ottoman_imperial', weather: 'ash',
    playerHelmetStyle: 'turban', enemyHelmetStyle: 'kettle', uniformStyle: 'medieval_mail',
    briefing: 'Advance beneath rising smoke and summer heat across twin basalt hills, domed cisterns, and crusader camps.',
    briefingAr: 'قاتل بين القباب الحجرية ومعسكرات الفرسان تحت دخان معركة حطين التاريخية.',
    seed: 118710, enemyCountBase: 24, palette: PAL_DESERT_ANCIENT,
    objectives: ['Spring Well', 'North Horn', 'Command Tent'],
  }),
  makeTheater({
    id: 'acre-1191', title: 'Acre Harbor Siege', titleAr: 'حصار عكا 1191',
    warName: 'Third Crusade', warNameAr: 'الحملة الصليبية الثالثة', country: 'Levant', countryAr: 'عكا',
    city: 'Acre', year: 1191, eraGroup: 'medieval', architecture: 'medieval_castle', weather: 'dust',
    playerHelmetStyle: 'kettle', enemyHelmetStyle: 'turban', uniformStyle: 'medieval_mail',
    briefing: 'Fight through towering coastal limestone battlements, arched harbor markets, and burning siege towers.',
    briefingAr: 'معارك حصار ملحمية بين الأسوار البحرية وأسواق عكا العتيقة.',
    seed: 119111, enemyCountBase: 24, palette: PAL_OTTOMAN,
    objectives: ['Sea Tower', 'Old Souk', 'Cursed Bastion'],
  }),
  makeTheater({
    id: 'ain-jalut-1260', title: 'Ain Jalut Oasis', titleAr: 'عين جالوت 1260',
    warName: 'Mamluk–Mongol War', warNameAr: 'معركة عين جالوت', country: 'Palestine', countryAr: 'فلسطين',
    city: 'Jezreel', year: 1260, eraGroup: 'medieval', architecture: 'ottoman_imperial', weather: 'dust',
    playerHelmetStyle: 'turban', enemyHelmetStyle: 'conical', uniformStyle: 'medieval_mail',
    briefing: 'Spring a decisive ambush across oasis courtyards, domed caravanserais, and palm-lined stone passes.',
    briefingAr: 'معركة عين جالوت الحاسمة وسط الواحات والقباب والممرات الحجرية.',
    seed: 126012, enemyCountBase: 24, palette: PAL_DESERT_ANCIENT,
    objectives: ['Goliath Spring', 'Caravan Gate', 'Ridge Camp'],
  }),
  makeTheater({
    id: 'bannockburn-1314', title: 'Bannockburn Crossing', titleAr: 'معبر بانوكبيرن',
    warName: 'Scottish Wars', warNameAr: 'حروب استقلال اسكتلندا', country: 'Scotland', countryAr: 'اسكتلندا',
    city: 'Stirling', year: 1314, eraGroup: 'medieval', architecture: 'medieval_castle', weather: 'rain',
    playerHelmetStyle: 'kettle', enemyHelmetStyle: 'norman', uniformStyle: 'medieval_mail',
    briefing: 'Hold boggy stone bridges, spiked pit traps, and rain-swept stone keep approaches outside Stirling.',
    briefingAr: 'دافع عن الجسور الحجرية وفخاخ الحفر والمزارع تحت مطر اسكتلندا الغزير.',
    seed: 131413, enemyCountBase: 22, palette: PAL_GREEN_EUROPE,
    objectives: ['Burn Ford', 'Kirk Lane', 'Castle Keep'],
  }),
  makeTheater({
    id: 'crecy-1346', title: 'Crécy Mill', titleAr: 'معركة كريسي 1346',
    warName: 'Hundred Years War', warNameAr: 'حرب المئة عام', country: 'France', countryAr: 'فرنسا',
    city: 'Crécy', year: 1346, eraGroup: 'medieval', architecture: 'french_town', weather: 'rain',
    playerHelmetStyle: 'kettle', enemyHelmetStyle: 'norman', uniformStyle: 'medieval_mail',
    briefing: 'Defend timbered medieval French villages, windmill heights, and muddy cobbled crossroads with longbows.',
    briefingAr: 'معركة القرى الفرنسية في العصور الوسطى بالأقواس الطويلة والمقاليع.',
    seed: 134614, enemyCountBase: 22, palette: PAL_GREEN_EUROPE,
    objectives: ['Windmill Road', 'Parish Square', 'West Gate'],
  }),
  makeTheater({
    id: 'agincourt-1415', title: 'Agincourt Mud', titleAr: 'أجينكورت 1415',
    warName: 'Hundred Years War', warNameAr: 'حرب المئة عام', country: 'France', countryAr: 'فرنسا',
    city: 'Azincourt', year: 1415, eraGroup: 'medieval', architecture: 'medieval_castle', weather: 'rain',
    playerHelmetStyle: 'kettle', enemyHelmetStyle: 'norman', uniformStyle: 'medieval_mail',
    briefing: 'Navigate rain-soaked timber alleys, sharpened oak stake traps, and stone manor gates.',
    briefingAr: 'مواجهات طينية وسط أوتاد الخشب المسننة والقلاع الحجرية في أجينكورت.',
    seed: 141515, enemyCountBase: 24, palette: PAL_WW1_MUD,
    objectives: ['Stake Line', 'Manor Court', 'North Woods'],
  }),
  makeTheater({
    id: 'constantinople-1453', title: 'Constantinople Walls', titleAr: 'أسوار القسطنطينية 1453',
    warName: 'Fall of Constantinople', warNameAr: 'فتح القسطنطينية', country: 'Turkey', countryAr: 'إسطنبول',
    city: 'Istanbul', year: 1453, eraGroup: 'medieval', architecture: 'ottoman_imperial', weather: 'ash',
    playerHelmetStyle: 'turban', enemyHelmetStyle: 'kettle', uniformStyle: 'medieval_mail',
    briefing: 'Breach monumental double Theodosian walls, vaulted domes, and burning imperial avenues under booming cannon smoke.',
    briefingAr: 'اقتحم الأسوار العظيمة والقباب الإمبراطورية والساحات التاريخية في القسطنطينية 1453.',
    seed: 145316, enemyCountBase: 26, palette: PAL_OTTOMAN,
    objectives: ['Outer Moat', 'St. Romanus Gate', 'Grand Forum'],
  }),

  // ===================== 3. GUNPOWDER & IMPERIAL ERA (8 Worlds: 1521 – 1885) =====================
  makeTheater({
    id: 'tenochtitlan-1521', title: 'Tenochtitlan Causeway', titleAr: 'جسر تينوختيتلان',
    warName: 'Conquest of Mexico', warNameAr: 'حرب المكسيك', country: 'Mexico', countryAr: 'المكسيك',
    city: 'Tenochtitlan', year: 1521, eraGroup: 'gunpowder', architecture: 'ancient_stone', weather: 'mist',
    playerHelmetStyle: 'kettle', enemyHelmetStyle: 'turban', uniformStyle: 'imperial_coat',
    briefing: 'Fight down sweeping stepped temple causeways, palm markets, and ornate stone plazas.',
    briefingAr: 'معارك جسور وساحات المعابد الحجرية العتيقة في المكسيك سنة 1521.',
    seed: 152117, enemyCountBase: 22, palette: PAL_JUNGLE,
    objectives: ['South Causeway', 'Market Plaza', 'Great Temple'],
  }),
  makeTheater({
    id: 'vienna-1683', title: 'Vienna Gatehouse', titleAr: 'أبواب فيينا 1683',
    warName: 'Great Turkish War', warNameAr: 'حصار فيينا 1683', country: 'Austria', countryAr: 'النمسا',
    city: 'Vienna', year: 1683, eraGroup: 'gunpowder', architecture: 'colonial_fort', weather: 'ash',
    playerHelmetStyle: 'tricorne', enemyHelmetStyle: 'turban', uniformStyle: 'imperial_coat',
    briefing: 'Duel across star-fort bastions, baroque courtyards, and musket-smoke boulevards outside Vienna.',
    briefingAr: 'قتال بالبنادق والمدافع اليدوية عبر الحصون النجمية وساحات فيينا العريقة.',
    seed: 168318, enemyCountBase: 24, palette: PAL_OTTOMAN,
    objectives: ['Löbel Bastion', 'Cathedral Lane', 'Palace Gate'],
  }),
  makeTheater({
    id: 'bunker-hill-1775', title: 'Bunker Hill Redoubt', titleAr: 'معركة بانكر هيل',
    warName: 'American Revolution', warNameAr: 'الثورة الأمريكية', country: 'USA', countryAr: 'أمريكا',
    city: 'Boston', year: 1775, eraGroup: 'gunpowder', architecture: 'colonial_fort', weather: 'ash',
    playerHelmetStyle: 'tricorne', enemyHelmetStyle: 'tricorne', uniformStyle: 'imperial_coat',
    briefing: 'Storm colonial wooden storefronts, earthen redoubts, and harbor warehouses filled with black-powder smoke.',
    briefingAr: 'اقتحم الحصون الترابية والشوارع الاستعمارية بدخان البارود في بوسطن.',
    seed: 177519, enemyCountBase: 22, palette: PAL_COLONIAL_PORT,
    objectives: ['Harbor Wharf', 'Charlestown Lane', 'Hill Redoubt'],
  }),
  makeTheater({
    id: 'waterloo-1815', title: 'Waterloo Farmhouse', titleAr: 'مزرعة واترلو 1815',
    warName: 'Napoleonic Wars', warNameAr: 'الحروب النابليونية', country: 'Belgium', countryAr: 'بلجيكا',
    city: 'Waterloo', year: 1815, eraGroup: 'gunpowder', architecture: 'french_town', weather: 'rain',
    playerHelmetStyle: 'shako', enemyHelmetStyle: 'shako', uniformStyle: 'imperial_coat',
    briefing: 'Battle for Hougoumont walled courtyards, stone barn arches, and rain-muddy avenues in Napoleonic Europe.',
    briefingAr: 'معركة واترلو الشهيرة بين المزارع الحجرية المحصنة والشوارع الممطرة.',
    seed: 181520, enemyCountBase: 24, palette: PAL_GREEN_EUROPE,
    objectives: ['Hougoumont Gate', 'Orchard Wall', 'La Haye Saint'],
  }),
  makeTheater({
    id: 'alamo-1836', title: 'Alamo Compound', titleAr: 'حصن ألامو 1836',
    warName: 'Texas Revolution', warNameAr: 'ثورة تكساس', country: 'USA', countryAr: 'تكساس',
    city: 'San Antonio', year: 1836, eraGroup: 'gunpowder', architecture: 'desert_souk', weather: 'dust',
    playerHelmetStyle: 'tricorne', enemyHelmetStyle: 'shako', uniformStyle: 'imperial_coat',
    briefing: 'Defend adobe mission walls, sandbag parapets, and sweeping courtyard gates under golden Texas dust.',
    briefingAr: 'دافع عن جدران الحصن الصحراوي والبوابات في معركة ألامو.',
    seed: 183621, enemyCountBase: 22, palette: PAL_DESERT_ANCIENT,
    objectives: ['South Palisade', 'Courtyard Well', 'Mission Chapel'],
  }),
  makeTheater({
    id: 'gettysburg-1863', title: 'Gettysburg Ridge', titleAr: 'تلة غيتيسبيرغ 1863',
    warName: 'US Civil War', warNameAr: 'الحرب الأهلية الأمريكية', country: 'USA', countryAr: 'أمريكا',
    city: 'Gettysburg', year: 1863, eraGroup: 'gunpowder', architecture: 'colonial_fort', weather: 'ash',
    playerHelmetStyle: 'shako', enemyHelmetStyle: 'shako', uniformStyle: 'imperial_coat',
    briefing: 'Push across wide Pennsylvania town grids, stone fences, and smoky timber ridges with Sharps rifles.',
    briefingAr: 'معارك شرسة عبر الأسوار الحجرية والتلال المليئة بدخان المدفعية.',
    seed: 186322, enemyCountBase: 24, palette: PAL_GREEN_EUROPE,
    objectives: ['Town Square', 'Orchard Fence', 'Cemetery Ridge'],
  }),
  makeTheater({
    id: 'rorkes-drift-1879', title: "Rorke's Drift Station", titleAr: 'محطة روركس دريفت',
    warName: 'Anglo-Zulu War', warNameAr: 'حرب الأنجلو-زولو', country: 'South Africa', countryAr: 'جنوب أفريقيا',
    city: 'Natal', year: 1879, eraGroup: 'gunpowder', architecture: 'colonial_fort', weather: 'ash',
    playerHelmetStyle: 'pith', enemyHelmetStyle: 'turban', uniformStyle: 'imperial_coat',
    briefing: 'Fortify mealie-bag barricades, hospital verandas, and lantern-lit frontier outposts at dusk.',
    briefingAr: 'معركة الدفاع عن المخازن الاستعمارية والحواجز الرملية في جنوب أفريقيا.',
    seed: 187923, enemyCountBase: 24, palette: PAL_COLONIAL_PORT,
    objectives: ['Mealie Wall', 'Storehouse Yard', 'Kraal Gate'],
  }),
  makeTheater({
    id: 'khartoum-1885', title: 'Khartoum Nile Fort', titleAr: 'حصار الخرطوم 1885',
    warName: 'Mahdist War', warNameAr: 'الثورة المهدية', country: 'Sudan', countryAr: 'السودان',
    city: 'Khartoum', year: 1885, eraGroup: 'gunpowder', architecture: 'desert_souk', weather: 'dust',
    playerHelmetStyle: 'turban', enemyHelmetStyle: 'pith', uniformStyle: 'imperial_coat',
    briefing: 'Storm palm-lined Nile fort compounds, sun-baked souks, and whitewashed governorate courtyards.',
    briefingAr: 'اقتحم الحصون النيلية والأسواق الرملية في حصار الخرطوم 1885.',
    seed: 188524, enemyCountBase: 24, palette: PAL_DESERT_ANCIENT,
    objectives: ['River Dock', 'Souk Arcade', 'Governor Palace'],
  }),

  // ===================== 4. WORLD WARS I & II (10 Worlds: 1915 – 1945) =====================
  makeTheater({
    id: 'gallipoli-1915', title: 'Gallipoli Cove', titleAr: 'خليج غاليبولي 1915',
    warName: 'World War I', warNameAr: 'الحرب العالمية الأولى', country: 'Turkey', countryAr: 'تركيا',
    city: 'Çanakkale', year: 1915, eraGroup: 'world_wars', architecture: 'sinai_bunker', weather: 'dust',
    playerHelmetStyle: 'pith', enemyHelmetStyle: 'brodie', uniformStyle: 'trench_coat',
    briefing: 'Battle across rocky coastal bunkers, trench corridors, and olive-scrubbed limestone ridges.',
    briefingAr: 'قتال الخنادق والتحصينات الساحلية في معركة غاليبولي التاريخية.',
    seed: 191525, enemyCountBase: 22, palette: PAL_MEDITERRANEAN,
    objectives: ['Beach Landing', 'Ridge Trench', 'Artillery Crest'],
  }),
  makeTheater({
    id: 'verdun-1916', title: 'Verdun Ruined Town', titleAr: 'خندقيات فردان 1916',
    warName: 'World War I', warNameAr: 'الحرب العالمية الأولى', country: 'France', countryAr: 'فرنسا',
    city: 'Verdun', year: 1916, eraGroup: 'world_wars', architecture: 'ww1_ruin', weather: 'rain',
    playerHelmetStyle: 'adrian', enemyHelmetStyle: 'pickelhaube', uniformStyle: 'trench_coat',
    briefing: 'Rain-soaked Great War stone ruins, mud-caked barricades, barbed wire traps, and shattered church walls.',
    briefingAr: 'قتال شوارع وخنادق طينية تحت المطر مع الأسلاك الشائكة والألغام في فردان.',
    seed: 191602, enemyCountBase: 24, palette: PAL_WW1_MUD,
    objectives: ['Fort Douaumont Gate', 'Muddy Trench', 'Broken Belltower'],
  }),
  makeTheater({
    id: 'somme-1916', title: 'Somme Trench Road', titleAr: 'طريق السوم 1916',
    warName: 'World War I', warNameAr: 'الحرب العالمية الأولى', country: 'France', countryAr: 'فرنسا',
    city: 'Albert', year: 1916, eraGroup: 'world_wars', architecture: 'ww1_ruin', weather: 'rain',
    playerHelmetStyle: 'brodie', enemyHelmetStyle: 'stahlhelm', uniformStyle: 'trench_coat',
    briefing: 'Push across cratered brick village ruins, razor-wire lanes, and flooded machine-gun bunkers.',
    briefingAr: 'اختراق القرى المدمرة والخنادق والأسلاك الشائكة في معركة السوم.',
    seed: 191626, enemyCountBase: 24, palette: PAL_WW1_MUD,
    objectives: ['Wire Breach', 'Ruined Church', 'Sunken Road'],
  }),
  makeTheater({
    id: 'megiddo-1918', title: 'Megiddo Desert Pass', titleAr: 'ممر مجدو 1918',
    warName: 'World War I', warNameAr: 'الحرب العالمية الأولى', country: 'Levant', countryAr: 'المشرق',
    city: 'Megiddo', year: 1918, eraGroup: 'world_wars', architecture: 'desert_souk', weather: 'dust',
    playerHelmetStyle: 'brodie', enemyHelmetStyle: 'pith', uniformStyle: 'trench_coat',
    briefing: 'Advance through sandstone railway depots, oasis market lanes, and desert trench emplacements.',
    briefingAr: 'هجوم واسع عبر محطات السكك الصحراوية وممرات مجدو الحجرية.',
    seed: 191827, enemyCountBase: 22, palette: PAL_DESERT_ANCIENT,
    objectives: ['Rail Crossing', 'Oasis Souk', 'North Pass'],
  }),
  makeTheater({
    id: 'stalingrad-1942', title: 'Stalingrad Winter', titleAr: 'شتاء ستالينغراد',
    warName: 'World War II', warNameAr: 'الحرب العالمية الثانية', country: 'Russia', countryAr: 'روسيا',
    city: 'Stalingrad', year: 1942, eraGroup: 'world_wars', architecture: 'soviet_ruin', weather: 'snow',
    playerHelmetStyle: 'ssh40', enemyHelmetStyle: 'stahlhelm', uniformStyle: 'ww2_field',
    briefing: 'Battle through freezing snow-blanketed brick factory blocks, minefields, and ruined Volga courtyards.',
    briefingAr: 'معارك ثلجية شرسة بين أنقاض المصانع والمباني السكنية الحمراء في ستالينغراد.',
    bannerKey: 'russia_1942', seed: 194211, enemyCountBase: 26, palette: PAL_SNOW_RUIN,
    objectives: ['Tractor Gate', 'Red Brick Court', 'Volga Rail Depot'],
  }),
  makeTheater({
    id: 'el-alamein-1942', title: 'El Alamein Dunes', titleAr: 'صحراء العلمين 1942',
    warName: 'World War II', warNameAr: 'الحرب العالمية الثانية', country: 'Egypt', countryAr: 'مصر',
    city: 'El Alamein', year: 1942, eraGroup: 'world_wars', architecture: 'sinai_bunker', weather: 'dust',
    playerHelmetStyle: 'brodie', enemyHelmetStyle: 'stahlhelm', uniformStyle: 'desert_tac',
    briefing: 'Cross Egypt’s famed Devil’s Gardens minefields, stone desert outposts, and fortified fuel depots.',
    briefingAr: 'اعبر حقول الألغام والتحصينات الصحراوية ومخازن الوقود في العلمين.',
    seed: 194228, enemyCountBase: 24, palette: PAL_DESERT_ANCIENT,
    objectives: ['Minefield Lane', 'Kidney Ridge', 'Supply Depot'],
  }),
  makeTheater({
    id: 'normandy-1944', title: 'Carentan Alleys', titleAr: 'أزقة كارينتان الفرنسية',
    warName: 'World War II', warNameAr: 'الحرب العالمية الثانية', country: 'France', countryAr: 'فرنسا',
    city: 'Normandy', year: 1944, eraGroup: 'world_wars', architecture: 'french_town', weather: 'ash',
    playerHelmetStyle: 'm1', enemyHelmetStyle: 'stahlhelm', uniformStyle: 'ww2_field',
    briefing: 'Advance through a sprawling 40× cobblestone French town with timber-framed alleys, barricades, and booby traps.',
    briefingAr: 'تقدم عبر مدينة فرنسية ضخمة مرصوفة بالحصى مع مباني خشبية قديمة وفخاخ ومتاريس.',
    bannerKey: 'france_ww2', seed: 194406, enemyCountBase: 26, palette: PAL_GREEN_EUROPE,
    objectives: ['Market Square', 'Church Lane', 'Canal Bridge'],
  }),
  makeTheater({
    id: 'paris-1944', title: 'Paris Liberation', titleAr: 'تحرير باريس',
    warName: 'World War II', warNameAr: 'الحرب العالمية الثانية', country: 'France', countryAr: 'فرنسا',
    city: 'Paris', year: 1944, eraGroup: 'world_wars', architecture: 'french_haussmann', weather: 'ash',
    playerHelmetStyle: 'm1', enemyHelmetStyle: 'stahlhelm', uniformStyle: 'ww2_field',
    briefing: 'Fight down grand Haussmann boulevards, café awnings, wrought-iron balconies, and river courtyards.',
    briefingAr: 'قاتل عبر الشوارع الباريسية العريضة والمقاهي والأزقة الجانبية لتحرير باريس.',
    seed: 194408, enemyCountBase: 26, palette: {
      ...PAL_GREEN_EUROPE, skyTop: '#2E5E99', skyMid: '#7BA8D4', skyHorizon: '#F2DCC0',
      wallColors: ['#E2D8C7', '#D6CBBA', '#C9BFAE'], accentColor: '#3B82F6',
    },
    objectives: ['Café Boulevard', 'Opera Alley', 'Arc Plaza'],
  }),
  makeTheater({
    id: 'bastogne-1944', title: 'Bastogne Ardennes', titleAr: 'ثلوج باستون 1944',
    warName: 'World War II', warNameAr: 'الحرب العالمية الثانية', country: 'Belgium', countryAr: 'بلجيكا',
    city: 'Bastogne', year: 1944, eraGroup: 'world_wars', architecture: 'french_town', weather: 'snow',
    playerHelmetStyle: 'm1', enemyHelmetStyle: 'stahlhelm', uniformStyle: 'ww2_field',
    briefing: 'Hold snow-choked Belgian crossroads, pine-forest perimeter traps, and stone cellar strongpoints.',
    briefingAr: 'صمد في مفترقات الطرق الثلجية وغابات الصنوبر في معركة الأردين.',
    seed: 194429, enemyCountBase: 24, palette: PAL_SNOW_RUIN,
    objectives: ['Foy Crossroads', 'Pine Perimeter', 'Depot Square'],
  }),
  makeTheater({
    id: 'berlin-1945', title: 'Berlin Reichstag', titleAr: 'برلين 1945',
    warName: 'World War II', warNameAr: 'الحرب العالمية الثانية', country: 'Germany', countryAr: 'ألمانيا',
    city: 'Berlin', year: 1945, eraGroup: 'world_wars', architecture: 'soviet_ruin', weather: 'ash',
    playerHelmetStyle: 'ssh40', enemyHelmetStyle: 'stahlhelm', uniformStyle: 'ww2_field',
    briefing: 'Final urban storm across colossal ruined avenues, flaming street barricades, and fortified ministry blocks.',
    briefingAr: 'الاقتحام النهائي وسط شوارع برلين المدمرة والمتاريس المشتعلة.',
    seed: 194530, enemyCountBase: 28, palette: PAL_WW1_MUD,
    objectives: ['Spree Bridge', 'Ministry Plaza', 'Reichstag Steps'],
  }),

  // ===================== 5. COLD WAR (8 Worlds: 1950 – 1984) =====================
  makeTheater({
    id: 'seoul-1950', title: 'Seoul Market Push', titleAr: 'معركة سيول 1950',
    warName: 'Korean War', warNameAr: 'الحرب الكورية', country: 'Korea', countryAr: 'كوريا',
    city: 'Seoul', year: 1950, eraGroup: 'cold_war', architecture: 'korean_market', weather: 'ash',
    playerHelmetStyle: 'm1', enemyHelmetStyle: 'ssh40', uniformStyle: 'ww2_field',
    briefing: 'Clear sprawling hillside lanes, tiled-roof market stalls, and concrete crossings under crisp autumn skies.',
    briefingAr: 'اشتباكات سريعة في أسواق وشوارع سيول ذات الأسقف القرميدية.',
    seed: 195009, enemyCountBase: 24, palette: PAL_GREEN_EUROPE,
    objectives: ['Tram Avenue', 'East Market', 'Hillside Shrine'],
  }),
  makeTheater({
    id: 'suez-1956', title: 'Suez Canal Bank', titleAr: 'ضفة قناة السويس 1956',
    warName: 'Suez Crisis', warNameAr: 'أزمة السويس', country: 'Egypt', countryAr: 'مصر',
    city: 'Port Said', year: 1956, eraGroup: 'cold_war', architecture: 'coastal_market', weather: 'dust',
    playerHelmetStyle: 'brodie', enemyHelmetStyle: 'ssh40', uniformStyle: 'desert_tac',
    briefing: 'Advance along sunlit Mediterranean warehouses, colonial arcades, and canal-side defensive traps.',
    briefingAr: 'معارك ساحلية وحضرية بين مخازن وأسواق بورسعيد.',
    seed: 195631, enemyCountBase: 24, palette: PAL_COLONIAL_PORT,
    objectives: ['Customs Quay', 'Arcade Street', 'Canal Ferry'],
  }),
  makeTheater({
    id: 'algiers-1957', title: 'Algiers Casbah', titleAr: 'قصبة الجزائر 1957',
    warName: 'Algerian War', warNameAr: 'الثورة الجزائرية', country: 'Algeria', countryAr: 'الجزائر',
    city: 'Algiers', year: 1957, eraGroup: 'cold_war', architecture: 'desert_souk', weather: 'mist',
    playerHelmetStyle: 'adrian', enemyHelmetStyle: 'shemagh', uniformStyle: 'desert_tac',
    briefing: 'Navigate steep whitewashed labyrinth alleys, rooftop overlooks, and narrow souk courtyards.',
    briefingAr: 'مواجهات في أزقة القصبة الضيقة والأسطح البيضاء في الجزائر العاصمة.',
    seed: 195732, enemyCountBase: 24, palette: PAL_MEDITERRANEAN,
    objectives: ['Lower Terrace', 'Grand Steps', 'Citadel Roof'],
  }),
  makeTheater({
    id: 'vietnam-1968', title: 'Mekong Village', titleAr: 'قرية ميكونغ في فيتنام',
    warName: 'Vietnam War', warNameAr: 'حرب فيتنام', country: 'Vietnam', countryAr: 'فيتنام',
    city: 'Mekong Delta', year: 1968, eraGroup: 'cold_war', architecture: 'vietnam_hut', weather: 'mist',
    playerHelmetStyle: 'm1', enemyHelmetStyle: 'conical', uniformStyle: 'jungle_bdu',
    briefing: 'Navigate misty jungle lanes flanked by bamboo stilt huts, tripwire traps, punji spikes, and tropical palms.',
    briefingAr: 'توغل بين أكواخ الخيزران والفخاخ وأسلاك التفجير وسط غابات النخيل في فيتنام.',
    bannerKey: 'vietnam_1968', seed: 196801, enemyCountBase: 26, palette: PAL_JUNGLE,
    objectives: ['Bamboo Crossing', 'Radio Bunker', 'River Dock'],
  }),
  makeTheater({
    id: 'hue-1968', title: 'Huế Imperial Citadel', titleAr: 'قلعة هوي في فيتنام',
    warName: 'Vietnam War', warNameAr: 'حرب فيتنام', country: 'Vietnam', countryAr: 'فيتنام',
    city: 'Huế', year: 1968, eraGroup: 'cold_war', architecture: 'korean_market', weather: 'rain',
    playerHelmetStyle: 'm1', enemyHelmetStyle: 'pith', uniformStyle: 'jungle_bdu',
    briefing: 'House-to-house combat across rain-lashed pagoda roofs, courtyard walls, and booby-trapped doorways.',
    briefingAr: 'قتال من منزل إلى منزل وسط أسوار قلعة هوي تحت المطر الغزير.',
    seed: 196833, enemyCountBase: 26, palette: PAL_JUNGLE,
    objectives: ['South Gate', 'Pagoda Yard', 'Flag Tower'],
  }),
  makeTheater({
    id: 'sinai-1973', title: 'Sinai Canyon Pass', titleAr: 'ممر سيناء الصحراوي',
    warName: 'October War', warNameAr: 'حرب أكتوبر', country: 'Egypt', countryAr: 'مصر',
    city: 'Sinai', year: 1973, eraGroup: 'cold_war', architecture: 'sinai_bunker', weather: 'dust',
    playerHelmetStyle: 'ssh40', enemyHelmetStyle: 'm1', uniformStyle: 'desert_tac',
    briefing: 'Sun-drenched limestone bunker corridors, buried mines, and sprawling desert oasis crossroads.',
    briefingAr: 'معارك صحراوية ساطعة بين التحصينات الحجرية وحقول الألغام في سيناء.',
    seed: 197310, enemyCountBase: 24, palette: PAL_DESERT_ANCIENT,
    objectives: ['Outpost Alpha', 'Oasis Alley', 'Ridge Bunker'],
  }),
  makeTheater({
    id: 'falklands-1982', title: 'Goose Green Moor', titleAr: 'غوس غرين 1982',
    warName: 'Falklands War', warNameAr: 'حرب الفوكلاند', country: 'Falklands', countryAr: 'الفوكلاند',
    city: 'East Falkland', year: 1982, eraGroup: 'cold_war', architecture: 'colonial_fort', weather: 'rain',
    playerHelmetStyle: 'm1', enemyHelmetStyle: 'm1', uniformStyle: 'ww2_field',
    briefing: 'Cross windswept peat plains, corrugated warehouse blocks, and cold coastal barbed-wire lines.',
    briefingAr: 'اشتباكات باردة تحت المطر وسط المخازن الساحلية والأسلاك الشائكة.',
    seed: 198234, enemyCountBase: 24, palette: PAL_WW1_MUD,
    objectives: ['Airfield Shed', 'Schoolhouse', 'Pier Approach'],
  }),
  makeTheater({
    id: 'panjshir-1984', title: 'Panjshir Valley', titleAr: 'وادي بنجشير 1984',
    warName: 'Soviet–Afghan War', warNameAr: 'الحرب السوفيتية الأفغانية', country: 'Afghanistan', countryAr: 'أفغانستان',
    city: 'Panjshir', year: 1984, eraGroup: 'cold_war', architecture: 'desert_souk', weather: 'dust',
    playerHelmetStyle: 'shemagh', enemyHelmetStyle: 'ssh40', uniformStyle: 'desert_tac',
    briefing: 'Evade rocky valley ambushes, mudbrick village strongholds, and explosive road-trap corridors.',
    briefingAr: 'كمائن جبلية وفخاخ طرق بين القرى الطينية في وادي بنجشير.',
    seed: 198435, enemyCountBase: 26, palette: PAL_DESERT_ANCIENT,
    objectives: ['Bridge Gorge', 'Village Terrace', 'Pass Overlook'],
  }),

  // ===================== 6. MODERN ERA (8 Worlds: 1991 – 2024) =====================
  makeTheater({
    id: 'kuwait-1991', title: 'Kuwait Coastal Highway', titleAr: 'طريق الكويت 1991',
    warName: 'Gulf War', warNameAr: 'حرب الخليج', country: 'Kuwait', countryAr: 'الكويت',
    city: 'Kuwait City', year: 1991, eraGroup: 'modern', architecture: 'modern_panel', weather: 'ash',
    playerHelmetStyle: 'fast_tac', enemyHelmetStyle: 'ssh40', uniformStyle: 'desert_tac',
    briefing: 'Sweep wide modern concrete highways under drifting oil-smoke skies, clearing burning convoy barricades.',
    briefingAr: 'معارك الطرق الحديثة تحت سماء دخانية كثيفة مع حواجز المركبات والألغام.',
    seed: 199136, enemyCountBase: 26, palette: PAL_MODERN_URBAN,
    objectives: ['Ring Overpass', 'Fuel Station', 'Coastal Plaza'],
  }),
  makeTheater({
    id: 'mogadishu-1993', title: 'Bakara Market Mile', titleAr: 'سوق مقديشو 1993',
    warName: 'Somalia Intervention', warNameAr: 'معركة مقديشو', country: 'Somalia', countryAr: 'الصومال',
    city: 'Mogadishu', year: 1993, eraGroup: 'modern', architecture: 'coastal_market', weather: 'dust',
    playerHelmetStyle: 'fast_tac', enemyHelmetStyle: 'shemagh', uniformStyle: 'desert_tac',
    briefing: 'High-intensity CQB through dense pastel stucco market corridors, corrugated tin awnings, and narrow crossroads.',
    briefingAr: 'قتال شوارع سريع في أزقة سوق مقديشو المزدحم بالمباني الساحلية.',
    seed: 199310, enemyCountBase: 26, palette: PAL_COLONIAL_PORT,
    objectives: ['Market Gate', 'Crossroad Hotel', 'Crash Site Plaza'],
  }),
  makeTheater({
    id: 'grozny-1995', title: 'Grozny Winter Square', titleAr: 'شتاء غروزني 1995',
    warName: 'First Chechen War', warNameAr: 'حرب الشيشان', country: 'Chechnya', countryAr: 'الشيشان',
    city: 'Grozny', year: 1995, eraGroup: 'modern', architecture: 'modern_panel', weather: 'snow',
    playerHelmetStyle: 'fast_tac', enemyHelmetStyle: 'shemagh', uniformStyle: 'modern_spec',
    briefing: 'Fight through towering snow-dusted apartment blocks, buried street traps, and burning tram crossroads.',
    briefingAr: 'قتال شوارع شتوي بين العمارات السكنية المدمرة والفخاخ في غروزني.',
    seed: 199537, enemyCountBase: 28, palette: PAL_SNOW_RUIN,
    objectives: ['Station Square', 'Hospital Block', 'Central Plaza'],
  }),
  makeTheater({
    id: 'iraq-2004', title: 'Fallujah Old Souk', titleAr: 'أزقة الفلوجة في العراق',
    warName: 'Iraq War', warNameAr: 'حرب العراق', country: 'Iraq', countryAr: 'العراق',
    city: 'Fallujah', year: 2004, eraGroup: 'modern', architecture: 'desert_souk', weather: 'dust',
    playerHelmetStyle: 'fast_tac', enemyHelmetStyle: 'shemagh', uniformStyle: 'desert_tac',
    briefing: 'Sun-bleached sandstone courtyard houses, T-wall barriers, tripwires, and draped market alleys.',
    briefingAr: 'معارك شوارع صحراوية وسط البيوت الرملية والأسواق والفخاخ في الفلوجة.',
    bannerKey: 'iraq_2004', seed: 200411, enemyCountBase: 28, palette: PAL_DESERT_ANCIENT,
    objectives: ['Souk Entrance', 'Courtyard Lane', 'Concrete Crossroads'],
  }),
  makeTheater({
    id: 'marjah-2010', title: 'Marjah Compound', titleAr: 'مجمّع مرجة 2010',
    warName: 'War in Afghanistan', warNameAr: 'حرب أفغانستان', country: 'Afghanistan', countryAr: 'أفغانستان',
    city: 'Helmand', year: 2010, eraGroup: 'modern', architecture: 'desert_souk', weather: 'dust',
    playerHelmetStyle: 'fast_tac', enemyHelmetStyle: 'shemagh', uniformStyle: 'desert_tac',
    briefing: 'Sweep canal-lined compound mazes, mudbrick alleys, and hidden IED pressure plates across Helmand.',
    briefingAr: 'تمشيط الأزقة الطينية والقنوات وحقول الألغام في هلمند.',
    seed: 201038, enemyCountBase: 26, palette: PAL_DESERT_ANCIENT,
    objectives: ['Canal Bridge', 'Compound Alpha', 'Bazaar Center'],
  }),
  makeTheater({
    id: 'mosul-2017', title: 'Mosul Old City', titleAr: 'المدينة القديمة بالموصل',
    warName: 'Battle of Mosul', warNameAr: 'معركة الموصل', country: 'Iraq', countryAr: 'العراق',
    city: 'Mosul', year: 2017, eraGroup: 'modern', architecture: 'desert_souk', weather: 'ash',
    playerHelmetStyle: 'fast_tac', enemyHelmetStyle: 'shemagh', uniformStyle: 'modern_spec',
    briefing: 'Navigate dense rubble-strewn streets, collapsed market roofs, explosive barrels, and sniper alleys.',
    briefingAr: 'حرب مدن شرسة وسط أنقاض الموصل القديمة والقناصة والفخاخ.',
    seed: 201739, enemyCountBase: 28, palette: PAL_MODERN_URBAN,
    objectives: ['River Approach', 'Rubble Market', 'Old Square'],
  }),
  makeTheater({
    id: 'ukraine-2023', title: 'Bakhmut Panel Avenue', titleAr: 'جادة باخموت في أوكرانيا',
    warName: 'Russia–Ukraine War', warNameAr: 'حرب روسيا وأوكرانيا', country: 'Ukraine', countryAr: 'أوكرانيا',
    city: 'Bakhmut', year: 2023, eraGroup: 'modern', architecture: 'modern_panel', weather: 'ash',
    playerHelmetStyle: 'fast_tac', enemyHelmetStyle: 'fast_tac', uniformStyle: 'modern_spec',
    briefing: 'High-stakes modern urban combat between concrete panel blocks, cratered avenues, barbed wire, and mines.',
    briefingAr: 'حرب مدن حديثة بين العمارات الخرسانية والألغام والأسلاك الشائكة في باخموت.',
    bannerKey: 'ukraine_2023', seed: 202303, enemyCountBase: 30, palette: PAL_MODERN_URBAN,
    objectives: ['Pharmacy Block', 'Overpass Crossing', 'Central Boulevard'],
  }),
  makeTheater({
    id: 'avdiivka-2024', title: 'Avdiivka Industrial Zone', titleAr: 'منطقة أفديفكا الصناعية',
    warName: 'Russia–Ukraine War', warNameAr: 'حرب روسيا وأوكرانيا', country: 'Ukraine', countryAr: 'أوكرانيا',
    city: 'Avdiivka', year: 2024, eraGroup: 'modern', architecture: 'modern_panel', weather: 'snow',
    playerHelmetStyle: 'fast_tac', enemyHelmetStyle: 'fast_tac', uniformStyle: 'modern_spec',
    briefing: 'Storm freezing industrial rail yards, concrete coke-plant towers, razor-wire perimeters, and fuel depots.',
    briefingAr: 'معركة صناعية ثلجية واسعة بين المصانع والسكك الحديدية والألغام في أفديفكا.',
    seed: 202440, enemyCountBase: 30, palette: PAL_SNOW_RUIN,
    objectives: ['Rail Yard', 'Plant Gate', 'Tower Complex'],
  }),
];

export interface WarfrontCityLayout {
  buildings: WarBuildingBox[];
  checkpoints: WarCheckpointSpec[];
  traps: WarTrapSpec[];
  spawnPoint: { x: number; z: number; yaw: number };
  patrolPoints: Array<{ x: number; z: number }>;
  trees: Array<{ x: number; z: number; s: number }>;
}

/**
 * Generates a colossal 1,040m × 1,040m (40.2× area!) multi-district historical battlefield
 * with main boulevards, inner/outer ring avenues, flanking alleys, fortified hubs,
 * explosive barrels, mines, tripwires, bear/spike traps, and barbed wire zones.
 */
export function generateWarfrontCity(theater: WarTheaterSpec): WarfrontCityLayout {
  const rng = wfMulberry32(theater.seed);
  const { palette, architecture } = theater;
  const buildings: WarBuildingBox[] = [];
  const trees: Array<{ x: number; z: number; s: number }> = [];
  const patrolPoints: Array<{ x: number; z: number }> = [];
  const traps: WarTrapSpec[] = [];

  const isVietnam = architecture === 'vietnam_hut';
  const isModernTall = architecture === 'modern_panel' || architecture === 'soviet_ruin';
  const isAncient = architecture === 'ancient_stone' || architecture === 'medieval_castle';
  const isFrench =
    architecture === 'french_town' || architecture === 'french_haussmann';

  let idx = 0;

  // Build 4 dense district hubs + avenue blocks spanning across the huge 1km² city
  const districtCenters: Array<{ cx: number; cz: number; count: number; spread: number }> = [
    { cx: 0, cz: 10, count: 16, spread: 88 }, // Central Historic Quarter (dense immediate action)
    { cx: -155, cz: -85, count: 12, spread: 92 }, // West District (CP 2 hub)
    { cx: 165, cz: -195, count: 12, spread: 95 }, // North-East District (CP 3 hub)
    { cx: 155, cz: 135, count: 10, spread: 95 }, // South-East Outpost
    { cx: -185, cz: 165, count: 10, spread: 95 }, // South-West Garrison
    { cx: 0, cz: -290, count: 10, spread: 105 }, // Far North Citadel
    { cx: -350, cz: -260, count: 8, spread: 95 }, // Outer NW Sector
    { cx: 350, cz: -40, count: 8, spread: 95 }, // Outer East Sector
  ];

  // Keep roads clear (x=0, z=0 boulevards & ring roads)
  const isOnRoad = (x: number, z: number, pad = 16): boolean => {
    if (Math.abs(x) < pad || Math.abs(z) < pad) return true;
    if (Math.abs(Math.abs(x) - 165) < pad * 0.72) return true;
    if (Math.abs(Math.abs(z) - 165) < pad * 0.72) return true;
    return false;
  };

  for (const dist of districtCenters) {
    for (let i = 0; i < dist.count; i++) {
      let bx = 0;
      let bz = 0;
      let placed = false;
      for (let attempt = 0; attempt < 18; attempt++) {
        bx = dist.cx + (rng() - 0.5) * dist.spread * 2;
        bz = dist.cz + (rng() - 0.5) * dist.spread * 2;
        if (Math.hypot(bx - 0, bz - 68) < 20) continue; // Spawn clearance
        if (isOnRoad(bx, bz, 19)) continue;
        if (Math.abs(bx) > WARFRONT_CITY_HALF - 40 || Math.abs(bz) > WARFRONT_CITY_HALF - 40) continue;
        const collides = buildings.some(
          (b) => Math.hypot(b.x - bx, b.z - bz) < Math.max(b.w, b.d) * 0.72 + 12
        );
        if (!collides) {
          placed = true;
          break;
        }
      }
      if (!placed) continue;

      const w = isVietnam ? 8 + rng() * 4 : 13 + rng() * 11;
      const d = isVietnam ? 7 + rng() * 3.5 : 12 + rng() * 10;
      const stories = isVietnam
        ? 1
        : isModernTall
          ? 3 + Math.floor(rng() * 4)
          : isAncient
            ? 2 + Math.floor(rng() * 2)
            : isFrench
              ? 2 + Math.floor(rng() * 2)
              : 1 + Math.floor(rng() * 3);
      const h = isVietnam ? 4.8 + rng() * 1.6 : stories * 4.4 + 1.5;

      buildings.push({
        id: `b_${idx++}`,
        kind: isVietnam ? 'hut' : architecture === 'sinai_bunker' ? 'bunker' : 'building',
        x: bx,
        z: bz,
        w,
        d,
        h,
        rotY: 0,
        color: palette.wallColors[Math.floor(rng() * palette.wallColors.length)],
        roofColor: palette.roofColors[Math.floor(rng() * palette.roofColors.length)],
        trimColor: palette.trimColor,
        stories,
        damaged:
          (architecture === 'soviet_ruin' ||
            architecture === 'ww1_ruin' ||
            architecture === 'modern_panel') &&
          rng() > 0.4,
      });

      // Add alley corner waypoint near buildings
      if (i % 2 === 0) {
        patrolPoints.push({ x: bx + w * 0.6 + 6, z: bz - d * 0.6 - 4 });
      }
    }
  }

  // Hero cover props along main avenues & crossroads
  const coverSpots: Array<{
    x: number; z: number; w: number; d: number; h: number;
    kind: WarBuildingBox['kind']; rot: number;
  }> = [
    { x: -6, z: 42, w: 4.8, d: 1.5, h: 1.3, kind: 'barricade', rot: 0 },
    { x: 6, z: 22, w: 4.8, d: 1.5, h: 1.3, kind: 'barricade', rot: 0.2 },
    { x: -12, z: -2, w: 2.9, d: 6.6, h: 2.5, kind: isAncient ? 'rubble' : 'vehicle', rot: Math.PI / 2 - 0.14 },
    { x: 14, z: -24, w: 4.8, d: 1.5, h: 1.3, kind: 'barricade', rot: -0.2 },
    { x: -9, z: -55, w: 2.9, d: 6.4, h: 2.4, kind: isAncient ? 'rubble' : 'vehicle', rot: 0.1 },
    { x: 38, z: -5, w: 1.6, d: 4.8, h: 1.3, kind: 'barricade', rot: 0 },
    { x: -45, z: 6, w: 1.6, d: 4.8, h: 1.3, kind: 'barricade', rot: 0.15 },
    { x: 0, z: 0, w: 4.2, d: 4.2, h: 1.8, kind: 'pillar', rot: 0 }, // Grand central monument
    { x: -105, z: -60, w: 5.2, d: 1.6, h: 1.35, kind: 'barricade', rot: 0.35 },
    { x: -140, z: -110, w: 3.0, d: 6.5, h: 2.5, kind: isAncient ? 'rubble' : 'vehicle', rot: 0.5 },
    { x: 120, z: -140, w: 5.0, d: 1.6, h: 1.35, kind: 'barricade', rot: -0.3 },
    { x: 150, z: -210, w: 3.0, d: 6.4, h: 2.5, kind: isAncient ? 'rubble' : 'vehicle', rot: -0.2 },
    { x: -2, z: -165, w: 4.8, d: 4.8, h: 2.0, kind: 'pillar', rot: 0 },
    { x: 165, z: 0, w: 4.4, d: 4.4, h: 1.8, kind: 'pillar', rot: 0 },
    { x: -165, z: 0, w: 4.4, d: 4.4, h: 1.8, kind: 'pillar', rot: 0 },
  ];

  // Add scattered crates & rubble piles across the broad avenues
  for (let i = 0; i < 42; i++) {
    const cx = (rng() - 0.5) * 620;
    const cz = (rng() - 0.5) * 620;
    if (Math.hypot(cx, cz - 68) < 18) continue;
    coverSpots.push({
      x: cx,
      z: cz,
      w: i % 3 === 0 ? 3.2 : 2.3,
      d: i % 3 === 0 ? 2.8 : 2.3,
      h: i % 3 === 0 ? 1.5 : 1.55,
      kind: i % 3 === 0 ? 'rubble' : i % 2 === 0 ? 'crate' : 'barricade',
      rot: rng() * Math.PI,
    });
  }

  coverSpots.forEach((c, i) => {
    buildings.push({
      id: `cov_${i}`,
      kind: c.kind,
      x: c.x,
      z: c.z,
      w: c.w,
      d: c.d,
      h: c.h,
      rotY: c.rot,
      color: c.kind === 'vehicle' ? '#4B5342' : c.kind === 'crate' ? '#785A3A' : palette.wallColors[0],
      roofColor: '#3B4235',
      trimColor: '#2B2B2B',
      stories: 1,
    });
  });

  // 3 Strategic Liberation Checkpoints across the vast advancing front
  const checkpoints: WarCheckpointSpec[] = [
    { id: 'cp_0', label: theater.objectives[0], x: 0, z: 18 }, // Immediate action ~50m from spawn
    { id: 'cp_1', label: theater.objectives[1], x: -155, z: -85 }, // West District (~175m)
    { id: 'cp_2', label: theater.objectives[2], x: 165, z: -195 }, // North-East District (~285m)
  ];

  // Key combat waypoints guaranteeing enemies are both right in front of spawn AND across the wide districts
  patrolPoints.unshift(
    { x: 0, z: 24 },
    { x: -14, z: 8 },
    { x: 16, z: -6 },
    { x: -8, z: -28 },
    { x: 18, z: 14 },
    { x: -34, z: -12 },
    { x: 36, z: -24 },
    { x: -148, z: -78 },
    { x: -162, z: -96 },
    { x: 158, z: -186 },
    { x: 174, z: -206 },
    { x: 0, z: -145 },
    { x: -95, z: -30 },
    { x: 95, z: -70 }
  );

  // Strategic Tactical Traps (Mines, Tripwires, Bear/Spike Traps, Barbed Wire, Explosive Barrels)
  const trapKinds: WarTrapKind[] = ['landmine', 'tripwire', 'bear_trap', 'barbed_wire', 'explosive_barrel'];
  // Hand-placed tactical traps along the opening boulevard so player sees them immediately!
  const starterTraps: Array<{ x: number; z: number; kind: WarTrapKind; rot: number }> = [
    { x: 3.5, z: 46, kind: 'explosive_barrel', rot: 0 },
    { x: -3.2, z: 36, kind: 'landmine', rot: 0 },
    { x: 0, z: 29, kind: 'tripwire', rot: 0 },
    { x: 9.5, z: 20, kind: 'bear_trap', rot: 0.4 },
    { x: -9.5, z: 12, kind: 'barbed_wire', rot: 0.15 },
    { x: -15, z: -14, kind: 'explosive_barrel', rot: 0 },
    { x: 12, z: -12, kind: 'landmine', rot: 0 },
  ];
  starterTraps.forEach((st, i) => {
    traps.push({
      id: `tr_s_${i}`,
      kind: st.kind,
      x: st.x,
      z: st.z,
      rotY: st.rot,
      damage: st.kind === 'explosive_barrel' ? 95 : st.kind === 'landmine' ? 42 : st.kind === 'tripwire' ? 38 : st.kind === 'bear_trap' ? 24 : 10,
      radius: st.kind === 'explosive_barrel' ? 9.5 : st.kind === 'tripwire' ? 5.2 : st.kind === 'landmine' ? 4.8 : st.kind === 'barbed_wire' ? 2.6 : 1.7,
      snareSec: st.kind === 'bear_trap' ? 1.8 : undefined,
    });
  });

  // Procedural traps distributed across districts & alleyways
  for (let i = 0; i < 48; i++) {
    const hub = districtCenters[i % districtCenters.length];
    const tx = hub.cx + (rng() - 0.5) * hub.spread * 1.8;
    const tz = hub.cz + (rng() - 0.5) * hub.spread * 1.8;
    if (Math.hypot(tx, tz - 68) < 20) continue;
    if (buildings.some((b) => Math.abs(tx - b.x) < b.w * 0.5 + 2.5 && Math.abs(tz - b.z) < b.d * 0.5 + 2.5)) {
      continue;
    }
    const kind = trapKinds[Math.floor(rng() * trapKinds.length)];
    traps.push({
      id: `tr_${i}`,
      kind,
      x: tx,
      z: tz,
      rotY: rng() * Math.PI,
      damage: kind === 'explosive_barrel' ? 95 : kind === 'landmine' ? 42 : kind === 'tripwire' ? 38 : kind === 'bear_trap' ? 24 : 10,
      radius: kind === 'explosive_barrel' ? 9.5 : kind === 'tripwire' ? 5.2 : kind === 'landmine' ? 4.8 : kind === 'barbed_wire' ? 2.6 : 1.7,
      snareSec: kind === 'bear_trap' ? 1.8 : undefined,
    });
  }

  // Expansive foliage across the 1 km² battlefield rendered efficiently via InstancedMesh
  const treeCount = isVietnam ? 340 : palette.isPine ? 280 : 185;
  for (let i = 0; i < treeCount; i++) {
    const tx = (rng() - 0.5) * 920;
    const tz = (rng() - 0.5) * 920;
    if (isOnRoad(tx, tz, 15)) continue;
    if (buildings.some((b) => Math.abs(tx - b.x) < b.w * 0.5 + 3.5 && Math.abs(tz - b.z) < b.d * 0.5 + 3.5)) {
      continue;
    }
    trees.push({ x: tx, z: tz, s: 0.9 + rng() * 0.9 });
  }

  return {
    buildings,
    checkpoints,
    traps,
    spawnPoint: { x: 0, z: 68, yaw: Math.PI },
    patrolPoints,
    trees,
  };
}

/** Pushes an actor out of axis-aligned building/cover boxes smoothly for alley corner sliding */
export function resolveWarfrontCollision(
  x: number,
  z: number,
  radius: number,
  b: WarBuildingBox
): { x: number; z: number } {
  if (b.kind === 'rubble' && b.h < 1.2) return { x, z };
  const hw = b.w * 0.5 + radius;
  const hd = b.d * 0.5 + radius;
  const dx = x - b.x;
  const dz = z - b.z;
  if (Math.abs(dx) < hw && Math.abs(dz) < hd) {
    const ox = hw - Math.abs(dx);
    const oz = hd - Math.abs(dz);
    if (ox < oz) {
      return { x: x + (dx >= 0 ? ox : -ox), z };
    }
    return { x, z: z + (dz >= 0 ? oz : -oz) };
  }
  return { x, z };
}
