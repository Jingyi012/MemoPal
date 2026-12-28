import { useEffect, useState } from 'react';
import { App, Button, Collapse, Input, Select, Space, Popconfirm } from 'antd';
import { apiClient } from '../../../lib/apiClient';
import { raster, unpack } from './pictureImport';

type Picture={key:string; names:string[]; category:string; credit:string; version:string};
type Catalog={pictures:Picture[]; links:{itemId:string;key:string}[]};
type Row={id:string; primary:string; stableKey:string};
const path='/v1/word-pictures';
const clean=(s:string)=>s.normalize('NFKC').trim().toLowerCase();
const stem=(s:string)=>clean(s.split('/').pop()!).replace(/\.(png|jpg|jpeg|webp)$/i,'');
const thumb=(p:Picture)=><img alt="" width={52} height={52} src={apiClient.defaults.baseURL+path+'/'+p.key+'/'+p.version+'/thumb'} />;

export function WordPictures({rows,refsByKey,preview=false}:{rows:Row[]; refsByKey:Record<string,string>; preview?:boolean}) {
  const {message}=App.useApp();
  const [query,setQuery]=useState(''), [credit,setCredit]=useState(''), [category,setCategory]=useState('School Bag');
  const [aliases,setAliases]=useState(''), [busy,setBusy]=useState(false);
  const [uploaded,setUploaded]=useState<Record<string,string>>({});
  const [catalog,setCatalog]=useState<Catalog>();
  const [error,setError]=useState(false);
  const [revision,setRevision]=useState(0);
  useEffect(()=>{
    const controller=new AbortController();
    apiClient.get(path,{signal:controller.signal}).then(({data})=>{
      if (!controller.signal.aborted) { setCatalog(data.data ?? data); setError(false); }
    }).catch(()=>{if(!controller.signal.aborted) setError(true);});
    return ()=>controller.abort();
  },[revision]);
  const {pictures=[],links=[]}=catalog ?? {};
  async function run(work:()=>Promise<void>) {
    setBusy(true);
    try { await work(); message.success('Saved'); }
    catch { message.error('Could not save. Check the file, rights and image key. Existing words are unchanged.'); }
    finally { setRevision(n=>n+1); setBusy(false); }
  }
  async function upload(name:string,blob:Blob,replace?:Picture) {
    const normalized=stem(name);
    const key=replace?.key ?? (normalized.replace(/[^a-z0-9_-]+/g,'-').replace(/^-+|-+$/g,'') || crypto.randomUUID());
    const names=aliases.trim()?aliases.split(',').map(s=>s.trim()).filter(Boolean):replace?.names ?? [normalized];
    const {data}=await apiClient.put(path+'?replace='+!!replace,{key,names,category,credit,...await raster(blob)});
    setUploaded(prev=>({...prev,[normalized]:(data.data ?? data).key}));
  }
  const entries=rows.map(row=>{
    const ref=Object.hasOwn(refsByKey,row.stableKey)?refsByKey[row.stableKey]:'';
    const key=stem(ref || row.primary);
    const override=links.find(l=>l.itemId===row.id)?.key;
    const exact=override || (ref && (uploaded[key] || pictures.find(p=>p.key===key)?.key));
    const matches=pictures.filter(p=>exact?p.key===exact:p.names.some(n=>clean(n)===key));
    return {row,ref,override,matches,pic:matches.length===1?matches[0]:undefined};
  });
  const review=<div style={{maxHeight:320,overflow:'auto'}}>{entries.map(({row,ref,override,matches,pic},i)=>
    <div key={i} style={{padding:6,borderBottom:'1px solid #ddd'}}><Space wrap>
      {pic && thumb(pic)}<strong>{row.primary}</strong>
      {override==='-'?'No image':pic?pic.key:matches.length?'Ambiguous':ref?'Missing · '+ref:'Text only'}
      {!preview && <Select aria-label={'Image for '+row.primary} style={{width:165}} disabled={busy} showSearch optionFilterProp="label"
        value={override ?? ''} options={[{value:'',label:'Auto match'},{value:'-',label:'No image'},...pictures.map(p=>({value:p.key,label:p.key+' · '+p.names.join(' / ')}))]}
        onChange={key=>void run(async()=>{await apiClient.put(path+'/links',{itemId:row.id,key});})}/>}
      {!preview && ref && !override && pic && <Button disabled={busy} onClick={()=>void run(async()=>{await apiClient.put(path+'/links',{itemId:row.id,key:pic.key});})}>Apply image</Button>}
      {!preview && /^https:\/\//i.test(ref) && !override && <Button disabled={busy||!credit.trim()} onClick={()=>void run(async()=>{
        const response=await fetch(ref,{credentials:'omit',referrerPolicy:'no-referrer',redirect:'error'});
        if(!response.ok || !response.headers.get('Content-Type')?.startsWith('image/')) throw Error();
        await upload(ref,await response.blob());
      })}>Copy URL to library</Button>}
    </Space></div>)}</div>;
  if(preview) return <>{review}<small>Optional images. Review and apply explicit references after import.</small></>;
  return <Collapse items={[{key:'pictures',label:'Word images · '+entries.filter(e=>e.pic).length+' / '+rows.length,children:<>
    {error && <p role="alert">Image library unavailable</p>}
    {review}
    <h4>Public image library</h4>
    <p>Upload only artwork you can publish. Use filenames as image keys. For bulk upload leave names blank.</p>
    <Space direction="vertical" style={{width:'100%'}}>
      <Input placeholder="Owner and licence (required)" value={credit} onChange={e=>setCredit(e.target.value)}/>
      <Input aria-label="Category" value={category} onChange={e=>setCategory(e.target.value)}/>
      <Input placeholder="Names, e.g. pencil, 铅笔" value={aliases} onChange={e=>setAliases(e.target.value)}/>
      <input type="file" accept=".jpg,.jpeg,.png,.webp,.zip" multiple disabled={busy||!credit.trim()} onChange={e=>{
        const files=Array.from(e.target.files ?? []); e.target.value='';
        void run(async()=>{for(const f of files) {
          if(/\.zip$/i.test(f.name)) {
            for(const [name,blob] of await unpack(f,/\.(png|webp|jpe?g)$/i)) await upload(name,blob);
          } else await upload(f.name,f);
        }});
      }}/>
      <Input placeholder="Search by name, key or category" value={query} onChange={e=>setQuery(e.target.value)}/>
      <div style={{maxHeight:300,overflow:'auto'}}>{pictures.filter(p=>clean([p.key,p.category,...p.names].join(' ')).includes(clean(query))).map(p=>
        <div key={p.key}><Space wrap>{thumb(p)}{p.key} · {p.names.join(' / ')} · {p.category} · {p.credit} · {links.filter(l=>l.key===p.key).length} explicit links
          <Popconfirm title="Replace this picture everywhere it is used?" onConfirm={()=>document.getElementById('replace-'+p.key)?.click()}>
            <Button disabled={busy||!credit.trim()}>Replace everywhere</Button>
          </Popconfirm>
          <input hidden id={'replace-'+p.key} type="file" accept="image/png,image/webp,image/jpeg" onChange={e=>{
            const f=e.target.files?.[0]; if(f) void run(()=>upload(f.name,f,p)); e.target.value='';
          }}/>
        </Space></div>)}</div>
    </Space>
  </>}]} />;
}
