import { unpack } from './pictureImport';

type Table = string[][];
export type Tables = Record<string,Table>;
export const blank = ():Tables=>({
  Courses:[['CourseKey','Title','Language','Subject','Stage']],
  Units:[['UnitKey','Title','Order','LessonKey','LessonTitle']],
  Words:[['LessonKey','Word','Meaning','ImageKey','Phonetic','Extra','Hint']],
  Images:[['ImageKey','Names','Category','Credit','ImageFile']],
});
const enc=new TextEncoder();
const xml=(s:string)=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const main='http://schemas.openxmlformats.org/spreadsheetml/2006/main';
const rel='http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const links=(entries:string[])=>'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'+entries.map((entry,i)=>'<Relationship Id="rId'+(i+1)+'" Type="'+rel+'/'+(entry.startsWith('xl/')?'officeDocument':'worksheet')+'" Target="'+entry+'"/>').join('')+'</Relationships>';

// Store without recompression. The pictures are already encoded as WebP.
export function archive(files:Map<string,Uint8Array>) {
  const chunks:BlobPart[]=[], directory:BlobPart[]=[];
  let offset=0, length=0;
  for (const [name,data] of files) {
    const path=enc.encode(name);
    let crc=-1;
    for(const byte of data) {
      crc^=byte;
      for(let i=0;i<8;i++) crc=(crc>>>1)^((crc&1)?0xedb88320:0);
    }
    const local=new Uint8Array(30+path.length),d=new DataView(local.buffer);
    d.setUint32(0,0x04034b50,true);d.setUint16(4,20,true);d.setUint16(6,2048,true);d.setUint16(12,33,true);
    d.setUint32(14,~crc,true);d.setUint32(18,data.length,true);d.setUint32(22,data.length,true);d.setUint16(26,path.length,true);
    local.set(path,30);
    const center=new Uint8Array(46+path.length),c=new DataView(center.buffer);
    c.setUint32(0,0x02014b50,true);c.setUint16(4,20,true);center.set(local.subarray(4,30),6);
    c.setUint32(42,offset,true);center.set(path,46);
    chunks.push(local,new Uint8Array(data));directory.push(center);
    offset+=local.length+data.length;length+=center.length;
  }
  const end=new DataView(new ArrayBuffer(22));
  end.setUint32(0,0x06054b50,true);end.setUint16(8,files.size,true);end.setUint16(10,files.size,true);
  end.setUint32(12,length,true);end.setUint32(16,offset,true);
  return new Blob([...chunks,...directory,end.buffer],{type:'application/zip'});
}
export function workbook(tables:Tables) {
  const files=new Map<string,Uint8Array>();
  const names=Object.keys(tables);
  const sheets=names.map((_,i)=>'worksheets/sheet'+(i+1)+'.xml');
  files.set('_rels/.rels',enc.encode(links(['xl/workbook.xml'])));
  files.set('xl/_rels/workbook.xml.rels',enc.encode(links(sheets)));
  files.set('[Content_Types].xml',enc.encode('<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>'+sheets.map(path=>'<Override PartName="/xl/'+path+'" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>').join('')+'</Types>'));
  files.set('xl/workbook.xml',enc.encode('<workbook xmlns="'+main+'" xmlns:r="'+rel+'"><sheets>'+names.map((name,i)=>'<sheet name="'+xml(name)+'" sheetId="'+(i+1)+'" r:id="rId'+(i+1)+'"/>').join('')+'</sheets></workbook>'));
  names.forEach((name,i)=>{
    const rows=tables[name];
    const cols=rows[0].map((_,j)=>'<col min="'+(j+1)+'" max="'+(j+1)+'" width="'+(j===0?18:26)+'" customWidth="1"/>').join('');
    const cells=rows.map((row,r)=>'<row r="'+(r+1)+'">'+row.map((v,k)=>'<c r="'+String.fromCharCode(65+k)+(r+1)+'" t="inlineStr"><is><t xml:space="preserve">'+xml(v)+'</t></is></c>').join('')+'</row>').join('');
    files.set('xl/'+sheets[i],enc.encode('<worksheet xmlns="'+main+'"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" state="frozen"/></sheetView></sheetViews><cols>'+cols+'</cols><sheetData>'+cells+'</sheetData></worksheet>'));
  });
  return archive(files).slice(0,undefined,'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
}

export async function readBook(file:File) {
  const parts=await unpack(file,/^xl\/(sharedStrings|worksheets\/sheet\d+)\.xml$/);
  const parse=async (path:string)=>new DOMParser().parseFromString(await parts.get(path)?.text() ?? '<empty/>','application/xml');
  const strings=Array.from((await parse('xl/sharedStrings.xml')).querySelectorAll('si'),el=>el.textContent ?? '');
  const tables=blank(),seen=new Set<string>();
  for(const path of parts.keys()) {
    if(!path.includes('worksheets/')) continue;
    const doc=await parse(path);
    if(doc.querySelector('parsererror,f')) throw Error('Use plain values without formulas.');
    const rows=Array.from(doc.querySelectorAll('row'),row=>{
      const values:string[]=[];
      for(const c of row.querySelectorAll('c')){
        const ref=c.getAttribute('r') ?? '';
        if(!/^[A-Z]\d+$/.test(ref)) throw Error('Unexpected column');
        const t=c.getAttribute('t'),v=c.querySelector('v')?.textContent ?? '';
        values[ref.charCodeAt(0)-65]=(t==='inlineStr'? c.querySelector('is')?.textContent ?? '' : t==='s'?strings[Number(v)]??'':v).trim();
      }
      return values;
    }).filter(row=>row.some(Boolean));
    if(!rows.length) continue;
    const name=Object.keys(tables).find(k=>tables[k][0][0]===rows[0][0]);
    if(!name||seen.has(name)) throw Error('Check the sheet headers against the template.');
    seen.add(name);
    for(const row of rows.slice(1)) tables[name].push(tables[name][0].map(h=>row[rows[0].indexOf(h)]??''));
  }
  return tables;
}
export const normalize=(v:string)=>v.normalize('NFKC').trim().toLowerCase();
export function plan(t:Tables){
  if(t.Courses.length!==2) throw Error('Include one course.');
  const [key,title,languageCode,subjectCode,learningStage]=t.Courses[1];
  if(!key||!title||!languageCode) throw Error('Course key, title and language are required.');
  const rows=t.Words.slice(1);
  if(!rows.length||rows.length>50) throw Error('Include 1–50 words.');
  const words=new Set<string>(),lessons=new Set<string>(),groups=new Set<string>();
  const units=t.Units.slice(1).sort((a,b)=>Number(a[2])-Number(b[2])).map(([unit,name,order,id,label])=>{
    if(!unit||!name||!id||lessons.has(id)||!Number.isInteger(+order)||+order<1) throw Error('Check unit order, title and unique lesson keys.');
    lessons.add(id);
    const continueUnit=groups.has(unit);
    groups.add(unit);
    const entries=rows.filter(r=>r[0]===id).map(([,text,meaning,pictureKey,phonetic,extra,hint])=>{
      if(!text||words.has(normalize(text))) throw Error('Empty or duplicate word · '+text);
      words.add(normalize(text));return {text,meaning:meaning||null,pictureKey,phonetic,extra,hint};
    });
    if(!entries.length) throw Error('Empty lesson · '+id);
    return {title:label||name,unitTitle:name,continueUnit,entries};
  });
  if(words.size!==rows.length) throw Error('Check the lesson key on each word.');
  return {input:{title,languageCode,units,ensureWordPractice:true,startLearning:false},subjectCode,learningStage,rows};
}
