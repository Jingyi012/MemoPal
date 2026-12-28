import type { MemoryGoalType } from '@/features/memory-sets';
export function firstParam(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export function parseComposerItems(value: string | string[] | undefined): string[] {
  const raw = firstParam(value);
  if (!raw) return [];

  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === 'string') : [];
  } catch {
    try {
      const parsed = JSON.parse(decodeURIComponent(raw));
      return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === 'string') : [];
    } catch {
      return [];
    }
  }
}

/**
 * Turns pasted lines into reviewable items while ignoring blank rows and
 * keeping the user's intentional spacing inside each item.
 */
export function parseBulkItems(value: string, maxItems = 100): string[] {
  return value
    .split(/\r?\n/)
    .map((item) => item.trim())
    .filter(Boolean)
    .slice(0, maxItems);
}

export function parseComposerGoal(value: string | string[] | undefined): MemoryGoalType {
  const goal = firstParam(value);
  return goal === 'spelling' || goal === 'ordered-list' || goal === 'facts' || goal === 'names' || goal === 'custom'
    ? goal
    : 'spelling';
}

export function suggestMemoryTitle(goalType: MemoryGoalType, items: string[]): string {
  const labels: Record<MemoryGoalType, string> = {
    spelling: 'Spelling practice',
    'ordered-list': 'Memory list',
    facts: 'Facts to remember',
    names: 'Names to remember',
    custom: 'New memory',
  };
  const firstItem = items.find((item) => item.trim())?.trim();
  if (!firstItem) return labels[goalType];
  const preview = firstItem.length > 28 ? `${firstItem.slice(0, 28).trimEnd()}…` : firstItem;
  const remaining = Math.max(0, items.filter((item) => item.trim()).length - 1);
  return `${labels[goalType]} · ${preview}${remaining ? ` + ${remaining} more` : ''}`;
}

/** Old creation links may contain unsaved rows. Never overwrite a saved memory with them. */
export function courseImportDestination(params: {
  memorySetId?: string | string[]; items?: string | string[]; title?: string | string[];
  sceneId?: string | string[]; ocrDraftId?: string | string[]; draftDirty?: string | string[];
}) {
  const memorySetId = firstParam(params.memorySetId);
  const items = parseComposerItems(params.items);
  if (memorySetId && !firstParam(params.ocrDraftId) && (!items.length || firstParam(params.draftDirty) === '0')) {
    return { memorySetId };
  }
  return { initialWords: items.join('\n'), initialTitle: firstParam(params.title), initialRoom: firstParam(params.sceneId) };
}
