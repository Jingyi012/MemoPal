import type { PalaceLocus, PalaceScene } from '@/features/palace-scenes/types/palaceScene.types';

type PalaceLanguage = 'en' | 'zh' | string;

/**
 * Returns authored copy for the active app language. User-created loci only
 * have the legacy `name`/`description` fields, so those remain the fallback.
 */
export function getPalaceLocusName(locus: PalaceLocus, language: PalaceLanguage): string {
  const localized = language === 'zh' ? locus.nameZh : locus.nameEn;
  return localized?.trim() || locus.name;
}

export function getPalaceLocusDescription(
  locus: PalaceLocus,
  language: PalaceLanguage,
  fallback: string,
): string {
  const localized = language === 'zh' ? locus.descriptionZh : locus.descriptionEn;
  return localized?.trim() || locus.description?.trim() || fallback;
}

const SEEDED_SCENE_NAMES: Record<string, { en: string; zh: string }> = {
  'palace-guest-living-room': { en: 'Cozy Living Room', zh: '温馨客厅' },
  'palace-street-and-curb': { en: 'Home Office', zh: '家庭办公室' },
  'palace-foyer-entryway': { en: 'Foyer / Entryway', zh: '玄关' },
  'palace-living-room-core': { en: 'Living Room Core', zh: '客厅' },
  'palace-dining-area': { en: 'Dining Area', zh: '餐厅' },
  'palace-kitchen-work-triangle': { en: 'Kitchen Work Triangle', zh: '厨房' },
  'palace-pantry-and-storage': { en: 'Pantry & Storage', zh: '储藏室' },
  'palace-laundry-utility-room': { en: 'Laundry / Utility Room', zh: '洗衣房' },
  'palace-patio-outdoor-transition': { en: 'Bedroom', zh: '卧室' },
  'palace-garden-and-backyard-center': { en: 'Creative Workshop', zh: '创意工作室' },
};

/** Localize the built-in catalogue labels while preserving admin/user-authored names. */
export function getPalaceSceneName(scene: PalaceScene, language: PalaceLanguage): string {
  if (scene.isTemplate && language === 'zh') {
    if (scene.name === 'Garden') return '花园';
    if (scene.name === 'Kitchen') return '厨房';
  }
  const seededName = SEEDED_SCENE_NAMES[scene.id] ?? (scene.isTemplate
    ? Object.values(SEEDED_SCENE_NAMES).find(item => item.en === scene.name) : undefined);
  if (!seededName || scene.name.trim().toLocaleLowerCase() !== seededName.en.toLocaleLowerCase()) return scene.name;
  return language === 'zh' ? seededName.zh : seededName.en;
}

// Earlier built-in room versions did not supply bilingual landmark labels.
const landmarkNames = new Map(Object.entries({
  Fridge: '冰箱', 'Range hood': '抽油烟机', Kettle: '水壶', Oven: '烤箱', 'Fruit bowl': '果盘',
  Jars: '储物罐', Sink: '水槽', 'Hanging plant': '吊盆', 'Dish cabinet': '碗柜', Cupboard: '橱柜',
  'Pink flowers': '粉色花丛', 'Purple flowerpot': '紫色花盆', Arch: '拱门',
  'Watering can': '洒水壶', 'Bird bath': '鸟浴盆', Birdbath: '鸟浴盆', 'Garden bench': '花园长椅', Bench: '长椅',
  'Flower pot': '花盆', 'Flower bed': '花坛', 'Stone path': '石板路', 'Garden gate': '花园门', 'Apple tree': '苹果树',
  Tree: '树', Gate: '大门', Birdhouse: '鸟屋', 'Garden hose': '花园水管', Fence: '篱笆', Path: '小径',
  Armchair: '扶手椅', Bookshelf: '书架', Window: '窗户', Plant: '盆栽', Table: '桌子', Clock: '时钟',
  Cushion: '靠垫', Rug: '地毯', Picture: '挂画', 'Wall shelf': '壁架', Mirror: '镜子', Bed: '床',
  'Bed headboard': '床头板', 'Bedside table': '床头柜', 'Reading lamp': '阅读灯', 'Folded blanket': '折叠毯',
  Dresser: '梳妆柜', Wardrobe: '衣柜', 'Framed print': '装框画', 'Woven basket': '编织篮',
  Door: '门', Lamp: '台灯', Pillow: '枕头', Chair: '椅子', Desk: '书桌', Shelf: '架子', Sofa: '沙发',
  Curtain: '窗帘', Curtains: '窗帘', Carpet: '地毯', Blanket: '毯子', Nightstand: '床头柜',
}));

export function builtInLandmarkZh(name: string) {
  return landmarkNames.get(name);
}

export function withLandmarkTranslation(locus: PalaceLocus): PalaceLocus {
  const nameZh = builtInLandmarkZh(locus.nameEn || locus.name);
  return !locus.nameZh?.trim() && nameZh ? { ...locus, nameZh } : locus;
}
