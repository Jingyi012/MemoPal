// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest';
import { archive, blank, workbook } from './courseBook';
import { inspectBatch } from './courseBatch';

const native = await vi.importActual<{Blob:typeof Blob; File:typeof File}>('node:buffer');
afterEach(()=>vi.unstubAllGlobals());
function make(key:string, order='1') {
  vi.stubGlobal('Blob',native.Blob);
  vi.stubGlobal('File',native.File);
  const t=blank();
  t.Courses.push([key,key,'en','','']);
  t.Units.push(['unit','School',order,'lesson','School']);
  t.Words.push(['lesson','bus','巴士','','','','']);
  return new globalThis.File([workbook(t)],key+'.xlsx');
}
it('reads all drafts in order with practice enabled and no learning session',async()=>{
  const files=[make('a'),make('b')];
  const zip=archive(new Map(await Promise.all(files.map(async f=>[f.name,new Uint8Array(await f.arrayBuffer())] as const))));
  const batch=await inspectBatch([new globalThis.File([zip],'pilot.zip')]);
  expect(batch.map(d=>d.input.title)).toEqual(['a','b']);
  expect(batch.every(d=>d.input.ensureWordPractice && !d.input.startLearning)).toBe(true);
});
it('rejects repeated courses and incomplete order before writing',async()=>{
  await expect(inspectBatch([make('a'),make('A')])).rejects.toThrow(/Repeated/);
  await expect(inspectBatch([make('a'),make('b','2')])).rejects.toThrow(/order/);
});
