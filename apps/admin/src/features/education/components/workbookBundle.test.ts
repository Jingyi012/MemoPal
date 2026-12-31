import { describe, expect, it, vi } from 'vitest';
import { previewBundle, queueBundle } from './workbookBundle';
import { unpack } from './pictureImport';
import { inspectBatch } from './courseBatch';
import { blank, plan } from './courseBook';

vi.mock('./pictureImport', () => ({ unpack: vi.fn() }));
vi.mock('./courseBatch', () => ({ inspectBatch: vi.fn() }));

function sample() {
  const tables = blank();
  tables.Courses.push(['garden', 'Garden · 2 · Plants', 'en', 'english', '']);
  tables.Units.push(['u', 'Plants', '1', 'l', 'Fruit']);
  tables.Words.push(['l', 'pear', '梨', 'pear', '', '', '']);
  return plan(tables);
}

function service() {
  return {
    previewWorkbooks: vi.fn(async () => ({
      targets: [{ title: 'Garden', number: 2, courseId: 'shared' }],
      missingPictures: ['pear'],
    })),
    queueWorkbooks: vi.fn(),
  };
}

describe('course packages', () => {
  it('uses server destinations for arbitrary course names and uploads only missing pictures', async () => {
    vi.mocked(unpack)
      .mockResolvedValueOnce(
        new Map([
          ['language.zip', new Blob()],
          ['images/pear.webp', new Blob()],
        ]),
      )
      .mockResolvedValueOnce(new Map([['chapter.xlsx', new Blob()]]));
    vi.mocked(inspectBatch).mockResolvedValueOnce([sample()]);
    const api = service();
    const bundle = await previewBundle(new File([], 'local.zip'), api);
    expect(api.queueWorkbooks).not.toHaveBeenCalled();
    const upload = vi.fn();
    await queueBundle(bundle, api, upload, vi.fn());
    expect(upload).toHaveBeenCalledTimes(1);
    expect(api.queueWorkbooks).toHaveBeenCalledWith([[expect.objectContaining({ destinationId: 'shared' })]]);
  });

  it('rejects an incomplete package before scheduling any work', async () => {
    vi.mocked(unpack).mockResolvedValueOnce(new Map([['chapter.xlsx', new Blob()]]));
    vi.mocked(inspectBatch).mockResolvedValueOnce([sample()]);
    const api = service();
    await expect(previewBundle(new File([], 'incomplete.zip'), api)).rejects.toThrow('Missing picture');
    expect(api.queueWorkbooks).not.toHaveBeenCalled();
  });
});
