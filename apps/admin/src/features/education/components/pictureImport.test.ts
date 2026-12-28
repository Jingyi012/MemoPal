// @vitest-environment jsdom
import { expect, it } from 'vitest';
import { parseCsvText } from '../utils/educationStudyItems';
import { spreadsheet, unpack } from './pictureImport';

it('keeps legacy import bytes and stable keys with optional picture hints',()=>{
  const header='key,kind,primary,secondary,phonetic,extra,hint,position,language';
  const row='bag-pencil,LanguageItem,pencil,铅笔,,,,1,en';
  const plain=parseCsvText(header+'\n'+row);
  const tagged=parseCsvText(header+',ImageKey,ImageFile,ImageURL\n'+row+',pencil,other.png,');
  expect(plain.canonicalCsv).toEqual(tagged.canonicalCsv);
  expect(tagged.preview[0]).toMatchObject({stableKey:'bag-pencil',ref:'pencil'});
  expect(plain.preview[0].ref).toBe('');
});

it('rejects truncated ZIP and Excel containers', async()=>{
  const file={size:4,arrayBuffer:async()=>new ArrayBuffer(4)} as File;
  await expect(unpack(file,/./)).rejects.toThrow();
  await expect(spreadsheet(file)).rejects.toThrow();
});
