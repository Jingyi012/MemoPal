import { en, zh } from '../../../core/i18n/catalogs/onboarding.ts';
import { builtInLandmarkZh } from './palaceLocalization.ts';
import type { Room } from '../../onboarding/types/guestStarter.types';

const starterStories = new Map([
  ['A shiny {word} sits in the armchair!', '想象「{word}」坐在扶手椅上，闪闪发光！'],
  ['{word} peeks between the books!', '「{word}」从书架上的书缝里探出头来！'],
  ['A huge {word} taps on the window!', '想象「{word}」变得巨大，正在敲窗户！'],
  ['A {word} grows from the plant!', '盆栽里长出了「{word}」！'],
  ['A tiny {word} dances on the table!', '小小的「{word}」在桌子上跳舞！'],
  ['{word} spins around the clock!', '「{word}」绕着时钟转圈！'],
  ['A giant {word} rests on the cushion!', '巨大的「{word}」躺在靠垫上！'],
  ['The rug rolls around the {word}!', '地毯卷了起来，把「{word}」裹在里面！'],
  ['A {word} appears in the picture!', '挂画里突然出现了「{word}」！'],
  ['A {word} sits on the wall shelf!', '「{word}」正坐在壁架上！'],
]);

export function starterRoomName(room: Room, language: string) {
  return language === 'zh' && room.palaceSceneId === 'palace-guest-living-room' && room.name === 'Cozy Living Room'
    ? '温馨客厅' : room.name;
}

// Keep canonical spot names and coordinates intact for matching when saving.
export function displayStarterRoom(room: Room, language: string): Room {
  if (language !== 'zh' || room.palaceSceneId !== 'palace-guest-living-room') return room;
  return { ...room, name: starterRoomName(room, language), spots: room.spots.map(spot => ({
    ...spot, name: builtInLandmarkZh(spot.name) ?? spot.name,
    story: starterStories.get(spot.story) ?? spot.story,
  })) };
}

export function placementCue(word: string, place: string, language: string) {
  const template = (language === 'zh' ? zh : en).onboarding.guestPlacedAssociation;
  return template.replace(/\{(word|place)\}/gu, (_, key) => key === 'word' ? word : place);
}

// Only relocalize exact app-generated sentences. Never rewrite free-form associations.
export function displayAssociation(story: string, word: string, place: string, language: string,
  otherNames: readonly (string | undefined | null)[] = []) {
  for (const name of [place, ...otherNames]) {
    if (!name) continue;
    if (story === `Imagine ${word} at the ${name}!` || story === `想象 ${word} 出现在${name}！` ||
        story === placementCue(word, name, 'en') || story === placementCue(word, name, 'zh')) {
      return placementCue(word, place, language);
    }
  }
  for (const [en, zh] of starterStories) {
    const fill = (template: string) => template.replaceAll('{word}', () => word);
    if (story === fill(en) || story === fill(zh)) return fill(language === 'zh' ? zh : en);
  }
  return story;
}

export function starterCue(story: string, word: string, place: string, language: string) {
  const text = starterStories.has(story) || [...starterStories.values()].includes(story)
    ? story.replaceAll('{word}', () => word) : story;
  return displayAssociation(text, word, place, language);
}
