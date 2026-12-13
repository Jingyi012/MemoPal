import assert from 'node:assert/strict';
import test from 'node:test';
import { applyNumberPegStorySuggestions } from '../src/features/number-peg/utils/numberPegStoryGeneration.ts';

const scene = (answer, sceneText) => ({
  answer,
  sceneText,
  source: 'manual',
  recipe: { caption: sceneText, associationSource: 'user-written' },
});

test('applies successful stories while preserving fallback stories in a partial response', () => {
  const scenes = [scene('Apple', 'old apple'), scene('Book', 'old book')];
  const result = {
    suggestions: [
      { position: 1, source: 'ai', story: 'A new apple story' },
      { position: 2, source: 'template', story: 'ignored fallback' },
    ],
  };

  const update = applyNumberPegStorySuggestions(scenes, result, false);

  assert.equal(update.acceptedCount, 1);
  assert.equal(update.scenes[0].sceneText, 'A new apple story');
  assert.equal(update.scenes[0].recipe.associationSource, 'suggested');
  assert.equal(update.scenes[1], scenes[1]);
});

test('marks an accepted improvement as customized for preview', () => {
  const update = applyNumberPegStorySuggestions([scene('Apple', 'edited story')], {
    suggestions: [{ position: 1, source: 'ai', story: 'polished story' }],
  }, true);

  assert.equal(update.scenes[0].sceneText, 'polished story');
  assert.equal(update.scenes[0].recipe.associationSource, 'customized');
});
