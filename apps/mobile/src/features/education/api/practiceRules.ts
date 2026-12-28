import { isAxiosError } from 'axios';
import { systemSettingsApi } from '@/core/settings/api/systemSettings';
import api from '@/core/api/apiClient';
import type { GeneralResponse } from '@/core/types/general';
import {
  defaultPracticeRules,
  isPracticeRules,
  type PracticeRules,
} from '../../../../../../shared/learning/practiceRules.ts';

export async function getPracticeRules(restricted = false): Promise<PracticeRules> {
  try {
    const { data } = await api.get<GeneralResponse<PracticeRules>>('/system-settings/practice-rules');
    if (!data.success || !data.data) throw new Error('Invalid practice settings');
    return readRules(data.data);
  } catch (error) {
    if (!isAxiosError(error) || error.response?.status !== 404) throw error;
    // During a rolling API update the admin setting can exist before the typed route.
    if (restricted) return defaultPracticeRules;
    const settings = await systemSettingsApi.fetchAllSettings();
    const entry = settings.find((setting) => setting.key === 'learning.practice');
    if (!entry) return defaultPracticeRules;
    return readRules(JSON.parse(entry.value));
  }
}

function readRules(value: unknown): PracticeRules {
  const rules = value && typeof value === 'object'
    ? { matchingChoices: defaultPracticeRules.matchingChoices, ...value } : null;
  if (!isPracticeRules(rules)) throw new Error('Invalid practice settings');
  return rules;
}
