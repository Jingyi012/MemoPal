import type { GenerateNumberPegStoriesResponse } from '@/features/number-peg/api/numberPegStory.api';
import type { SceneDraft } from './numberPegStudioDraft';

export function applyNumberPegStorySuggestions(
  scenes: SceneDraft[],
  result: GenerateNumberPegStoriesResponse,
  preview: boolean
) {
  const suggestions = new Map(result.suggestions.map(suggestion => [suggestion.position, suggestion]));
  const updatedScenes = scenes.map((scene, index): SceneDraft => {
    const suggestion = suggestions.get(index + 1);
    if (suggestion?.source !== 'ai') return scene;
    return {
      ...scene,
      sceneText: suggestion.story,
      source: suggestion.source,
      recipe: {
        ...scene.recipe,
        caption: suggestion.story,
        associationSource: preview ? 'customized' : 'suggested',
      },
    };
  });
  return {
    scenes: updatedScenes,
    acceptedCount: result.suggestions.filter(suggestion => suggestion.source === 'ai').length,
  };
}
