import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { CourseWorkbook } from './CourseWorkbook';
import { blank, plan } from './courseBook';

const api = vi.hoisted(() => ({
  latestWorkbookJob: vi.fn(async () => ({ state: 'idle' })),
  previewWorkbooks: vi.fn(),
  importWorkbooks: vi.fn(),
  listCourses: vi.fn(async () => []),
}));
const inspect = vi.hoisted(() => vi.fn());
vi.mock('../../../api/educationAuthoringApi', () => ({ educationAuthoringApi: api }));
vi.mock('../../../auth/AuthContext', () => ({ useAuth: () => ({ user: { id: 'admin' } }) }));
vi.mock('./courseBatch', () => ({ inspectBatch: inspect }));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

function choose(zh: boolean) {
  const table = blank();
  table.Courses.push(['school', 'School · 2 · Tools', 'en', 'english', '']);
  table.Units.push(['u', 'Tools', '1', 'lesson', 'Tools']);
  table.Words.push(['lesson', 'pencil', '铅笔', 'pencil', 'phonetic', 'extra', 'hint']);
  inspect.mockResolvedValueOnce([plan(table)]);
  render(
    <QueryClientProvider client={new QueryClient()}>
      <CourseWorkbook zh={zh} onCreated={vi.fn()} />
    </QueryClientProvider>,
  );
  fireEvent.click(screen.getByText(zh ? '课程工作簿' : 'Course workbook'));
  fireEvent.change(document.querySelector('input[type=file]')!, {
    target: { files: [new File([''], 'school.xlsx')] },
  });
}

it('uses the server preview and keeps the whole workbook ready after a failed append', async () => {
  api.previewWorkbooks.mockResolvedValueOnce({
    targets: [{ title: 'School', courseId: 'c', number: 2 }],
    missingPictures: [],
  });
  api.importWorkbooks.mockRejectedValueOnce(new Error('workbook.conflict'));
  choose(false);
  const publish = await screen.findByText('Confirm and publish units');
  expect(api.importWorkbooks).not.toHaveBeenCalled();
  fireEvent.click(publish);
  await screen.findByText(/Existing content differs/);
  expect(api.importWorkbooks).toHaveBeenCalledTimes(1);
  expect(api.importWorkbooks.mock.calls[0][0][0]).toMatchObject({
    destinationId: 'c',
    units: [{ entries: [{ pictureKey: 'pencil', phonetic: 'phonetic', extra: 'extra', hint: 'hint' }] }],
  });
  expect(api.importWorkbooks.mock.calls[0][1]).toBe(true);
  expect(screen.getByText('Confirm and publish units')).toBeInTheDocument();
});

it('explains missing images in Chinese and prevents an incomplete draft', async () => {
  api.previewWorkbooks.mockResolvedValueOnce({ targets: [null], missingPictures: ['missing-key'] });
  choose(true);
  await waitFor(() => expect(screen.getByText(/请先将缺失的图片/)).toBeInTheDocument());
  expect(screen.getByText('missing-key')).toBeInTheDocument();
  expect(screen.queryByText('创建平台草稿')).toBeNull();
  expect(api.importWorkbooks).not.toHaveBeenCalled();
});
