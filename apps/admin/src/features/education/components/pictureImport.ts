// Read only the spreadsheet XML or raster files. Never extract paths to disk.
export async function unpack(file: File, include: RegExp) {
  if (file.size > 25000000) throw Error('Archive too large');
  const bytes = await file.arrayBuffer(), d = new DataView(bytes);
  const u = (i: number) => d.getUint32(i,true), short = (i: number) => d.getUint16(i,true);
  let end = bytes.byteLength - 22;
  while (end >= 0 && u(end) !== 0x06054b50) end--;
  if (end < 0 || short(end+10)>500) throw Error('Invalid archive');
  const result = new Map<string,Blob>();
  let pos = u(end+16), budget = 32000000;
  for (let n=0;n<short(end+10);n++) {
    if (u(pos)!==0x02014b50) throw Error('Invalid entry');
    const name = new TextDecoder().decode(bytes.slice(pos+46,pos+46+short(pos+28)));
    const offset=u(pos+42), length=u(pos+20), method=short(pos+10);
    pos+=46+short(pos+28)+short(pos+30)+short(pos+32);
    if (!include.test(name) || name.startsWith('__MACOSX/')) continue;
    const start=offset+30+short(offset+26)+short(offset+28);
    if (start+length>end || ![0,8].includes(method) || result.has(name)) throw Error('Invalid entry');
    const blob=new Blob([bytes.slice(start,start+length)]);
    const stream=method===8 ? blob.stream().pipeThrough(new DecompressionStream('deflate-raw')) : blob.stream();
    const chunks:BlobPart[]=[], reader=stream.getReader();
    for (;;) {
      const part=await reader.read();
      if (part.done) break;
      budget-=part.value.length;
      if (budget<0) { await reader.cancel(); throw Error('Expanded archive too large'); }
      chunks.push(new Uint8Array(part.value));
    }
    result.set(name,new Blob(chunks));
  }
  return result;
}

export async function spreadsheet(file:File) {
  const files=await unpack(file,/^xl\/(sharedStrings|worksheets\/sheet\d+)\.xml$/);
  const xml=async (name:string)=>new DOMParser().parseFromString(await files.get(name)?.text() || '<empty/>','application/xml');
  const strings=Array.from((await xml('xl/sharedStrings.xml')).querySelectorAll('si'),s=>s.textContent || '');
  for (const name of files.keys()) {
    if (!name.includes('worksheets/')) continue;
    const rows=Array.from((await xml(name)).querySelectorAll('row'),row=>{
      const values:string[]=[];
      for(const cell of row.querySelectorAll('c')) {
        const col=Array.from(cell.getAttribute('r')?.match(/^[A-Z]{1,3}/)?.[0] || '').reduce((n,c)=>n*26+c.charCodeAt(0)-64,0);
        if(col<1 || col>100) throw Error('Check columns');
        const t=cell.getAttribute('t'), raw=cell.querySelector('v')?.textContent ?? '';
        values[col-1]=t==='s' ? strings[Number(raw)] : t==='inlineStr' ? cell.querySelector('is')?.textContent ?? '' : raw;
      }
      return values;
    }).filter(r=>r.some(Boolean));
    if(rows[0]?.some(v=>/^(primary|内容|词语)$/i.test(v)))
      return rows.map(row=>row.map(v=>'"'+v.replaceAll('"','""')+'"').join(',')).join('\n');
  }
  throw Error('Missing word sheet');
}

export async function raster(blob:Blob) {
  if(blob.size>6000000) throw Error('Image exceeds 6 MB');
  const bitmap=await createImageBitmap(blob);
  try {
    if (bitmap.width*bitmap.height>24000000) throw Error('Oversized image');
    function encode(size:number) {
      const canvas=document.createElement('canvas');
      canvas.width=canvas.height=size;
      const scale=Math.min(size/bitmap.width,size/bitmap.height);
      const w=bitmap.width*scale,h=bitmap.height*scale;
      canvas.getContext('2d')!.drawImage(bitmap,(size-w)/2,(size-h)/2,w,h);
      const url=canvas.toDataURL('image/webp',0.86);
      if(!url.startsWith('data:image/webp;')) throw Error('WebP unavailable');
      return url.split(',')[1];
    }
    return {full:encode(512),thumb:encode(160)};
  } finally { bitmap.close(); }
}
