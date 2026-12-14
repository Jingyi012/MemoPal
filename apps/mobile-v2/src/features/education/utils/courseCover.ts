const scenes = ['garden', 'classroom', 'memory-room', 'bedroom', 'castle', 'kitchen', 'office'] as const;
export const coverNames = [...scenes, 'book', 'sun', 'cat', 'apple', 'flower', 'star', 'dog', 'door', 'water', 'chair'] as const;
type CoverName = typeof coverNames[number];
export const coverPath = (name: CoverName) => `/assets/journey/${scenes.some(scene => scene === name) ? '' : 'words/'}${name}.webp`;

export function defaultCover(title: string) {
  const words = title.toLowerCase().split(/[^a-z]+/);
  const defaults = new Map<string, CoverName>([['An Outdoor Adventure', 'garden'], ['我的一天', 'bedroom'], ['Jom ke Pasar', 'kitchen'], ['At the Café', 'kitchen'], ['Everyday English', 'memory-room'], ['Chinese Essentials', 'classroom'],
    ['English Around Town', 'castle'], ['English in Context', 'office'], ['Bahasa Basics', 'garden']]);
  const named = defaults.get(title) ?? coverNames.find(name => words.includes(name));
  if (named) return coverPath(named);
  const hash = Array.from(title).reduce((total, letter) => (total * 31 + letter.charCodeAt(0)) >>> 0, 0);
  return coverPath(scenes[hash % scenes.length]);
}

export function uploadedCoverPath(url: string) {
  const path = url.match(/\/content\/course-cover\/[a-z0-9]{1,10}_[a-f0-9]{16}\.(?:jpg|jpeg|png|webp)$/)?.[0];
  if (!path) throw new Error('Invalid cover path');
  return path;
}
