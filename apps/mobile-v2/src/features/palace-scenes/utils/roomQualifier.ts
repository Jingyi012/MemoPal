import type { PalaceScene } from '../types/palaceScene.types';
import { getPalaceSceneName } from './palaceLocalization.ts';

/** Distinguish owned rooms and similarly named templates without changing their identities. */
export function roomQualifier(scene: PalaceScene, candidates: readonly PalaceScene[], language: string):
  { key: 'roomsPersonal' | 'roomsTemplate' | 'roomCreatorStarterTemplate' | 'roomCreatorTemplateNumber'; number?: number } {
  if (!scene.isTemplate) return { key: 'roomsPersonal' };
  const name = getPalaceSceneName(scene, language).trim().toLocaleLowerCase();
  const matches = candidates.filter(item => item.isTemplate && getPalaceSceneName(item, language).trim().toLocaleLowerCase() === name)
    .slice().sort((a, b) => a.id.localeCompare(b.id));
  if (matches.length < 2) return { key: 'roomsTemplate' };
  if (scene.id === 'palace-guest-living-room') return { key: 'roomCreatorStarterTemplate' };
  return { key: 'roomCreatorTemplateNumber', number: matches.findIndex(item => item.id === scene.id) + 1 };
}
