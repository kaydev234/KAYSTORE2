import { Product } from '../types/store';

export interface FitProfile {
  unit: 'metric' | 'imperial';
  // Footwear
  footLengthCm: number;
  footWidth: 'narrow' | 'standard' | 'wide';
  shoeFitPref: 'snug' | 'regular' | 'roomy';
  // Apparel & Outerwear
  heightCm: number;
  weightKg: number;
  build: 'slim' | 'average' | 'athletic' | 'broad';
  drapePref: 'tailored' | 'regular' | 'relaxed';
  // Trousers waist
  waistCm: number;
  // Accessories
  wristCm: number;
  faceWidth: 'narrow' | 'medium' | 'wide';
}

export const DEFAULT_FIT_PROFILE: FitProfile = {
  unit: 'metric',
  footLengthCm: 26.6,
  footWidth: 'standard',
  shoeFitPref: 'regular',
  heightCm: 178,
  weightKg: 74,
  build: 'average',
  drapePref: 'regular',
  waistCm: 84,
  wristCm: 17.5,
  faceWidth: 'medium',
};

export const FIT_PROFILE_STORAGE_KEY = 'noire_fit_profile_v1';

export const FOOTWEAR_CHART = [
  { eu: 'EU 38', us: '6', uk: '5', cm: 24.0 },
  { eu: 'EU 39', us: '6.5', uk: '5.5', cm: 24.7 },
  { eu: 'EU 40', us: '7.5', uk: '6.5', cm: 25.4 },
  { eu: 'EU 41', us: '8', uk: '7', cm: 26.0 },
  { eu: 'EU 42', us: '9', uk: '8', cm: 26.7 },
  { eu: 'EU 43', us: '10', uk: '9', cm: 27.4 },
  { eu: 'EU 44', us: '10.5', uk: '9.5', cm: 28.0 },
  { eu: 'EU 45', us: '11.5', uk: '10.5', cm: 28.7 },
];

export const APPAREL_CHART = [
  { size: 'XS', chest: '92–96', shoulder: '44', length: '66', waist: '74–78' },
  { size: 'S', chest: '96–101', shoulder: '46', length: '68', waist: '78–83' },
  { size: 'M', chest: '101–107', shoulder: '48', length: '70', waist: '83–89' },
  { size: 'L', chest: '107–113', shoulder: '50', length: '72', waist: '89–95' },
  { size: 'XL', chest: '113–120', shoulder: '52', length: '74', waist: '95–102' },
];

export const TROUSER_CHART = [
  { size: '28', waistCm: 73, inseam: 76, hip: 92 },
  { size: '30', waistCm: 78, inseam: 77, hip: 97 },
  { size: '32', waistCm: 83, inseam: 79, hip: 102 },
  { size: '34', waistCm: 88, inseam: 80, hip: 107 },
  { size: '36', waistCm: 93, inseam: 81, hip: 112 },
];

const ORDER_APPAREL = ['XS', 'S', 'M', 'L', 'XL'];

function clampToAvailable(
  target: string,
  availableSizes: string[],
  ordered: string[]
): string {
  if (availableSizes.includes(target)) return target;
  const idx = ordered.indexOf(target);
  if (idx === -1) return availableSizes[0];
  let best = availableSizes[0];
  let bestDist = Infinity;
  for (const sz of availableSizes) {
    const sIdx = ordered.indexOf(sz);
    if (sIdx !== -1 && Math.abs(sIdx - idx) < bestDist) {
      bestDist = Math.abs(sIdx - idx);
      best = sz;
    }
  }
  return best;
}

export function loadFitProfile(): { profile: FitProfile; saved: boolean } {
  try {
    const raw = window.localStorage.getItem(FIT_PROFILE_STORAGE_KEY);
    if (!raw) return { profile: DEFAULT_FIT_PROFILE, saved: false };
    const parsed = JSON.parse(raw) as Partial<FitProfile>;
    return {
      profile: { ...DEFAULT_FIT_PROFILE, ...parsed },
      saved: true,
    };
  } catch {
    return { profile: DEFAULT_FIT_PROFILE, saved: false };
  }
}

export function saveFitProfile(profile: FitProfile): void {
  try {
    window.localStorage.setItem(FIT_PROFILE_STORAGE_KEY, JSON.stringify(profile));
  } catch {
    // Ignore storage quota issues
  }
}

export interface FitRecommendation {
  size: string;
  confidence: number;
  summary: string;
  rationale: string;
  fitScalePos: number; // 0 (snug) to 100 (roomy), 50 = ideal true-to-size
  isTrouser: boolean;
}

export function calculateFitRecommendation(
  product: Product,
  profile: FitProfile
): FitRecommendation {
  const isTrouser =
    product.sizes.includes('30') &&
    product.sizes.includes('32') &&
    !product.sizes.includes('M');

  if (product.category === 'footwear') {
    let effectiveCm = profile.footLengthCm;
    if (profile.footWidth === 'wide') effectiveCm += 0.45;
    if (profile.footWidth === 'narrow') effectiveCm -= 0.2;
    if (profile.shoeFitPref === 'roomy') effectiveCm += 0.45;
    if (profile.shoeFitPref === 'snug') effectiveCm -= 0.25;

    const sortedByDiff = [...FOOTWEAR_CHART].sort(
      (a, b) => Math.abs(a.cm - effectiveCm) - Math.abs(b.cm - effectiveCm)
    );
    const exactEu = sortedByDiff[0].eu;
    const size = clampToAvailable(
      exactEu,
      product.sizes,
      FOOTWEAR_CHART.map((r) => r.eu)
    );
    const row = FOOTWEAR_CHART.find((r) => r.eu === size) ?? FOOTWEAR_CHART[4];
    const diff = row.cm - effectiveCm; // positive = slightly roomier
    const fitScalePos = Math.min(92, Math.max(8, Math.round(50 + diff * 36)));
    const confidence = Math.abs(diff) <= 0.45 ? 97 : 89;

    return {
      size,
      confidence,
      summary: `US ${row.us} · UK ${row.uk} · ${row.cm.toFixed(1)} cm insole`,
      rationale:
        profile.footWidth === 'wide'
          ? 'Includes extra forefoot width allowance inside this structured last.'
          : profile.shoeFitPref === 'roomy'
          ? 'Adjusted slightly up for relaxed toe-box clearance with thicker socks.'
          : 'Calibrated directly for secure heel lock and balanced all-day cushioning.',
      fitScalePos,
      isTrouser: false,
    };
  }

  if (isTrouser) {
    let effWaist = profile.waistCm;
    if (profile.drapePref === 'relaxed') effWaist += 2.5;
    if (profile.drapePref === 'tailored') effWaist -= 1.5;

    const sorted = [...TROUSER_CHART].sort(
      (a, b) => Math.abs(a.waistCm - effWaist) - Math.abs(b.waistCm - effWaist)
    );
    const size = clampToAvailable(
      sorted[0].size,
      product.sizes,
      TROUSER_CHART.map((r) => r.size)
    );
    const row = TROUSER_CHART.find((r) => r.size === size) ?? TROUSER_CHART[2];
    const diff = row.waistCm - effWaist;
    const fitScalePos = Math.min(92, Math.max(8, Math.round(50 + diff * 7)));
    const confidence = Math.abs(diff) <= 2.5 ? 96 : 88;

    return {
      size,
      confidence,
      summary: `Waist ${row.waistCm} cm · Inseam ${row.inseam} cm · Hip ${row.hip} cm`,
      rationale:
        profile.drapePref === 'relaxed'
          ? 'Sized for comfortable waist ease and relaxed movement through the thigh.'
          : 'Clean mid-rise waist alignment matched to your entered waist measurement.',
      fitScalePos,
      isTrouser: true,
    };
  }

  if (product.category === 'outerwear' || product.category === 'apparel') {
    const heightScore = (profile.heightCm - 160) / 10;
    const weightScore = (profile.weightKg - 54) / 10;
    let index = heightScore * 0.42 + weightScore * 0.62;
    if (profile.build === 'slim') index -= 0.35;
    if (profile.build === 'athletic') index += 0.25;
    if (profile.build === 'broad') index += 0.55;
    if (profile.drapePref === 'tailored') index -= 0.45;
    if (profile.drapePref === 'relaxed') index += 0.48;

    const rawIdx = Math.min(Math.max(Math.round(index), 0), ORDER_APPAREL.length - 1);
    const size = clampToAvailable(ORDER_APPAREL[rawIdx], product.sizes, ORDER_APPAREL);
    const row = APPAREL_CHART.find((r) => r.size === size) ?? APPAREL_CHART[2];
    const diff = rawIdx - index;
    const fitScalePos = Math.min(92, Math.max(8, Math.round(50 + diff * 34)));
    const confidence = Math.abs(diff) <= 0.38 ? 96 : 89;

    return {
      size,
      confidence,
      summary: `Chest ${row.chest} cm · Shoulder ${row.shoulder} cm · Length ${row.length} cm`,
      rationale:
        product.category === 'outerwear'
          ? 'Accounts for clean shoulder articulation with room to layer over a knit or hoodie.'
          : profile.drapePref === 'relaxed'
          ? 'Sized for a relaxed everyday drape across chest and sleeves.'
          : 'Balanced chest ease and sleeve length tailored to your height and build.',
      fitScalePos,
      isTrouser: false,
    };
  }

  const size = product.sizes[0];
  if (product.id.includes('sunglasses')) {
    return {
      size,
      confidence: profile.faceWidth === 'wide' ? 88 : 95,
      summary: '51 mm lens · 20 mm bridge · 145 mm temple',
      rationale:
        profile.faceWidth === 'wide'
          ? 'Flexible titanium hinges gently expand for comfortable wider temple fit.'
          : 'Universal sculpted bridge fits small to medium-wide faces cleanly.',
      fitScalePos: profile.faceWidth === 'wide' ? 35 : profile.faceWidth === 'narrow' ? 68 : 50,
      isTrouser: false,
    };
  }

  if (product.id.includes('chrono')) {
    const fitsIdeal = profile.wristCm >= 15.5 && profile.wristCm <= 20;
    const scalePos =
      profile.wristCm < 16 ? 70 : profile.wristCm > 19.5 ? 32 : 50;
    return {
      size,
      confidence: fitsIdeal ? 97 : 90,
      summary: `Case ${size} · Calibrated for ${profile.wristCm.toFixed(1)} cm wrist`,
      rationale:
        profile.wristCm < 16.5
          ? 'Compact lug profile hugs slender wrists flat without overhang.'
          : profile.wristCm > 19
          ? 'Balanced dial proportion with generous strap adjustment.'
          : 'Ideal classic wrist proportion with easy shirt-cuff clearance.',
      fitScalePos: scalePos,
      isTrouser: false,
    };
  }

  if (product.id.includes('belt')) {
    const beltSize = clampToAvailable(
      profile.waistCm <= 80 ? '85 cm' : profile.waistCm <= 88 ? '90 cm' : profile.waistCm <= 95 ? '95 cm' : '100 cm',
      product.sizes,
      ['85 cm', '90 cm', '95 cm', '100 cm']
    );
    return {
      size: beltSize,
      confidence: 95,
      summary: `Calibrated for ${profile.waistCm} cm waist on center hole`,
      rationale: 'Sized to fasten comfortably on the middle hole with room to adjust either way.',
      fitScalePos: 50,
      isTrouser: false,
    };
  }

  return {
    size,
    confidence: 98,
    summary: product.specs[0]?.value ?? 'Universal everyday proportion',
    rationale: 'Universal one-size design engineered for daily carry and easy layering.',
    fitScalePos: 50,
    isTrouser: false,
  };
}
