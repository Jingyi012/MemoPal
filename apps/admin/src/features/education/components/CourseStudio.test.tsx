import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClientProvider, QueryClient } from '@tanstack/react-query';
import { App } from 'antd';
import { MemoryRouter } from 'react-router-dom';
import { expect, it, vi } from 'vitest';
import { educationAuthoringApi as api } from '../../../api/educationAuthoringApi';
import { courseGroups, lessonState, relocateLesson } from '../utils/courseStudio';
import { CourseStudio } from './CourseStudio';

const units = [
  { id: 'a', title: 'Home', position: 1, objectiveIds: ['1'] },
  { id: 'b', title: 'Travel', position: 2, objectiveIds: ['2'] },
];
const lessons = ['Breakfast', 'Airport', 'Weather'].map((title, index) => ({
  title,
  id: String(index + 1),
  courseId: 'course',
  createdAt: '',
  recommendedMemorySetId: null,
}));
it('keeps unassigned lessons accessible and moves lessons without duplication', () => {
  expect(courseGroups(units, lessons, false)[2].objectiveIds).toEqual(['3']);
  expect(relocateLesson(units, '1', 'b').map((u) => u.objectiveIds)).toEqual([[], ['2', '1']]);
  expect(units[0].objectiveIds).toEqual(['1']);
});
it('distinguishes word publication from practice publication', () => {
  const draft = { ...lessons[0], wordCount: 2 };
  expect(lessonState(draft, true).action).toBe('检查词条');
  expect(lessonState({ ...draft, publishedWordCount: 1 }, true).action).toBe('配置练习');
  expect(lessonState({ ...draft, hasPublicPractice: true }, true).action).toBe('编辑词表');
});
it('finds a lesson across units and creates the next lesson in the opened unit', async () => {
  vi.spyOn(api, 'getCourseOutline').mockResolvedValue({ version: 7, units });
  const create = vi.spyOn(api, 'createObjective').mockResolvedValue({ ...lessons[1], id: '4' });
  render(
    <MemoryRouter>
      <QueryClientProvider client={new QueryClient()}>
        <App>
          <CourseStudio userId="user" courseId="course" lessons={lessons} zh={false} />
        </App>
      </QueryClientProvider>
    </MemoryRouter>,
  );
  const search = await screen.findByPlaceholderText('Find a unit or lesson');
  fireEvent.change(search, { target: { value: 'airport' } });
  expect(screen.getByText('Airport')).toBeTruthy();
  fireEvent.click(screen.getByText('Open unit'));
  fireEvent.click(screen.getByText('Add lesson'));
  fireEvent.change(await screen.findByPlaceholderText('Lesson title'), { target: { value: 'Train' } });
  fireEvent.click(screen.getByText('Create and edit words'));
  await waitFor(() =>
    expect(create).toHaveBeenCalledWith('course', 'Train', undefined, true, {
      unitId: 'b',
      expectedOutlineVersion: 7,
    }),
  );
  vi.restoreAllMocks();
});
