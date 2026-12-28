import api from '@/core/api/apiClient';
import type { GeneralResponse } from '@/core/types/general';
import type { EducationPublicCourseDetail } from '../types/educationPractice.types';
import type { MemoryCourseSource } from '../types/memoryCourseSource.types';

export type PersonalStudySummary = { id: string; title: string; coverImagePath?: string | null; languageCode: string | null; readyToLearn: boolean; studyItemCount: number; memoryFolderId: string | null };
export type PersonalStudyCourse = { id: string; title: string; coverImagePath?: string | null; languageCode: string | null; memoryFolderId: string | null; readyToLearn: boolean;
  memorySources: readonly MemoryCourseSource[]; units: {
  id: string; title: string; parentUnitId?: string; parentUnitTitle?: string; objectiveId: string; studyItems: EducationPublicCourseDetail['objectives'][number]['studyItems']; assessmentId: string | null;
  wordQuestions: readonly { studyItemId: string; questionId: string }[];
}[] };
export type PersonalWordCursor = { objectiveId: string; readingPosition: number; readingFinished: boolean; gameStep: number | null;
  gameVersion: number; version: number; contentCurrent: boolean };
export type SavePersonalWordCursor = Omit<PersonalWordCursor, 'version' | 'contentCurrent'> & {
  expectedVersion: number; items: readonly { id: string; position: number; contentVersion: number }[];
};
export const personalStudyKeys = {
  list: (userId: string) => ['education', 'personal', userId, 'courses'] as const,
  course: (userId: string, id: string) => ['education', 'personal', userId, 'course', id] as const,
};
export async function setPersonalCourseLanguage(courseId: string, languageCode: string) {
  const response = await api.put<GeneralResponse<boolean>>(`/v1/education/my-courses/${encodeURIComponent(courseId)}/language`, { languageCode });
  if (!response.data.success || response.data.data !== true) throw new Error(response.data.message ?? 'Could not set the course language.');
}
export async function getPersonalStudyCourses() {
  const response = await api.get<GeneralResponse<PersonalStudySummary[]>>('/v1/education/my-courses');
  if (!response.data.success || response.data.data == null) throw new Error(response.data.message ?? 'Could not load your word lists.');
  return response.data.data;
}
export async function importMemoryCourse(memorySetId: string, languageCode: string) {
  const response = await api.post<GeneralResponse<{ courseId: string; alreadyExists: boolean }>>(
    `/v1/education/my-courses/from-memory/${encodeURIComponent(memorySetId)}`, { languageCode });
  if (!response.data.success || response.data.data == null) throw new Error(response.data.message ?? 'Could not import this memory.');
  return response.data.data;
}
export async function linkCourseMemory(courseId: string, request: { memorySetId: string; objectiveId: string; assessmentId?: string | null;
  items: readonly { studyItemId: string; memoryItemId: string; contentVersion: number }[] }) {
  const response = await api.post<GeneralResponse<boolean>>(`/v1/education/my-courses/${encodeURIComponent(courseId)}/memory-rooms`, request);
  if (!response.data.success || response.data.data !== true) throw new Error(response.data.message ?? 'Could not link the room to your course.');
}
export async function getPersonalStudyCourse(id: string) {
  const response = await api.get<GeneralResponse<PersonalStudyCourse>>(`/v1/education/my-courses/${encodeURIComponent(id)}`);
  if (!response.data.success || response.data.data == null) throw new Error(response.data.message ?? 'Could not load your word list.');
  return response.data.data;
}
export async function preparePersonalWordPractice(id: string) {
  const response = await api.post<GeneralResponse<number>>(`/v1/education/my-courses/${encodeURIComponent(id)}/prepare-word-practice`);
  if (!response.data.success || response.data.data == null) throw new Error(response.data.message ?? 'Could not prepare your word practice.');
  return response.data.data;
}
export async function deletePersonalStudyCourse(id: string) {
  const response = await api.delete<GeneralResponse<boolean>>(`/v1/education/my-courses/${encodeURIComponent(id)}`);
  if (!response.data.success || response.data.data !== true) throw new Error(response.data.message ?? 'Could not remove your word list.');
}
export async function getPersonalWordCursor(id: string): Promise<PersonalWordCursor | null> {
  const response = await api.get<GeneralResponse<PersonalWordCursor | null>>(`/v1/education/my-courses/${encodeURIComponent(id)}/word-cursor`);
  if (!response.data.success) throw new Error(response.data.message ?? 'Could not load your learning position.');
  return response.data.data ?? null;
}
export async function savePersonalWordCursor(id: string, cursor: SavePersonalWordCursor): Promise<PersonalWordCursor> {
  const response = await api.put<GeneralResponse<PersonalWordCursor>>(`/v1/education/my-courses/${encodeURIComponent(id)}/word-cursor`, cursor);
  if (!response.data.success || response.data.data == null) throw new Error(response.data.message ?? 'Could not save your learning position.');
  return response.data.data;
}

export async function updateCourseCover(courseId: string, coverImagePath: string | null) {
  const response = await api.put<GeneralResponse<boolean>>(`/v1/education/courses/${encodeURIComponent(courseId)}/cover`, { coverImagePath });
  if (!response.data.success || !response.data.data) throw new Error('Course cover could not be saved.');
}

export async function renamePersonalCourse(courseId: string, title: string) {
  const response = await api.put<GeneralResponse<Pick<PersonalStudyCourse, 'id' | 'title'>>>(
    `/v1/education/courses/${encodeURIComponent(courseId)}/title`, { title: title.trim() });
  if (!response.data.success || response.data.data?.id !== courseId) throw new Error('Course name could not be saved.');
}
