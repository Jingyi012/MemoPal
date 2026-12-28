// @vitest-environment node
import {it,expect} from 'vitest';
import {blank,plan,workbook,archive} from './courseBook';
import {unpack} from './pictureImport';
it('uses lesson keys and preserves optional images and bilingual words',async()=>{
  const t=blank();
  t.Courses.push(['bag','School Bag','en','english','']);
  t.Units.push(['u1','School Bag','1','l1','School Bag'],['u2','Tools','2','l2','Tools']);
  t.Words.push(['l1','pencil','铅笔','pencil'],['l2','ruler','尺子','']);
  expect(plan(t).input.units[1].entries[0].meaning).toBe('尺子');
  expect(plan(t).input.startLearning).toBe(false);
  const book=workbook(t);
  const zip=archive(new Map([['course.xlsx',new Uint8Array(await book.arrayBuffer())]]));
  const parts=await unpack(zip as File,/xlsx$/);
  expect(parts.get('course.xlsx')?.size).toBe(book.size);
  t.Words.push(['l2','PENCIL','铅笔','']);
  expect(()=>plan(t)).toThrow(/duplicate/);
});
