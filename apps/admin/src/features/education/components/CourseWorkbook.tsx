import { useState } from 'react';
import { Alert, Button, Modal, Select, Space, Typography } from 'antd';
import { DownloadOutlined, FileExcelOutlined } from '@ant-design/icons';
import { apiClient } from '../../../lib/apiClient';
import { educationAuthoringApi as api } from '../../../api/educationAuthoringApi';
import type { EducationCourseDto } from '../../../types/educationAuthoring';
import { archive, blank, normalize, plan, readBook, workbook } from './courseBook';
import { unpack } from './pictureImport';

type Picture={key:string;names:string[];category:string;credit:string;version:string};
type Library={pictures:Picture[];links:{itemId:string;key:string}[]};
const url='/v1/word-pictures';
async function library():Promise<Library>{
  const {data}=await apiClient.get(url);
  return data.data??data;
}
function save(file:Blob,name:string){
  const anchor=document.createElement('a');
  anchor.href=URL.createObjectURL(file);anchor.download=name;anchor.click();
  setTimeout(()=>URL.revokeObjectURL(anchor.href),30000);
}
async function exportCourse(course:EducationCourseDto,withPictures:boolean){
  const t=blank(), files=new Map<string,Uint8Array>(), used=new Set<string>();
  const [outline,objectives,lib]=await Promise.all([api.getCourseOutline(course.id),api.listObjectives(course.id),library()]);
  t.Courses.push([course.id,course.title,course.languageCode??'',course.subjectCode??'',course.learningStage??'']);
  let order=0;
  for(const unit of [...outline.units].sort((a,b)=>a.position-b.position)){
    for(const id of unit.objectiveIds){
      const obj=objectives.find(o=>o.id===id);
      if(!obj) throw Error('Refresh the course before exporting.');
      t.Units.push([unit.id,unit.title,String(++order),id,obj.title]);
      const rows=await api.listStudyItems(course.id,id);
      for(const row of [...rows].sort((a,b)=>a.position-b.position)){
        const match=lib.pictures.filter(p=>p.names.some(n=>normalize(n)===normalize(row.primary)));
        const key=lib.links.find(x=>x.itemId===row.id)?.key ?? (match.length===1?match[0].key:'');
        if(key && key!=='-') used.add(key);
        t.Words.push([id,row.primary,row.secondary??'',key,row.phonetic??'',row.extra??'',row.hint??'']);
      }
    }
  }
  if(!order||t.Words.length===1) throw Error('This course has no word lessons to export.');
  for(const p of lib.pictures.filter(p=>used.has(p.key))){
    const name='images/'+p.key+'.webp';
    t.Images.push([p.key,p.names.join(', '),p.category,p.credit,name]);
    if(withPictures) {
      const response=await apiClient.get(url+'/'+p.key+'/'+p.version+'/full',{responseType:'arraybuffer'});
      files.set(name,new Uint8Array(response.data));
    }
  }
  const book=workbook(t);
  if(!withPictures) return save(book,'MemoPal-course.xlsx');
  files.set('MemoPal-course.xlsx',new Uint8Array(await book.arrayBuffer()));
  save(archive(files),'MemoPal-course.zip');
}

type Plan=ReturnType<typeof plan>;
export function CourseWorkbook({onCreated,zh}:{onCreated:(id:string)=>Promise<void>;zh:boolean}){
  const [open,setOpen]=useState(false),[busy,setBusy]=useState(false);
  const [error,setError]=useState(''),[selection,setSelection]=useState<string>();
  const [courses,setCourses]=useState<EducationCourseDto[]>([]);
  const [draft,setDraft]=useState<Plan>();
  const [missing,setMissing]=useState<string[]>([]);
  async function run(task:()=>Promise<void>){
    setError('');setBusy(true);
    try {await task();} catch(e){ setError(e instanceof Error?e.message:'Check the workbook and try again.'); }
    finally {setBusy(false);}
  }
  async function inspect(file:File){
    setDraft(undefined);
    const tables=await readBook(file), next=plan(tables);
    const lib=await library();
    setMissing([...new Set(next.rows.map(r=>r[3]).filter(k=>k&&k!=='-'&&!lib.pictures.some(p=>p.key===k)))]);
    setDraft(next);
  }
  async function create(value:Plan){
    const result=await api.createStudyCourseDraft(value.input);
    if(result.alreadyExists) {setDraft(undefined);throw Error('An identical draft exists. No changes were made.');}
    setDraft(undefined);
    try{
      if(value.subjectCode||value.learningStage) await api.updateCourseAudience(result.courseId,{
        languageCode:value.input.languageCode,subjectCode:value.subjectCode||null,learningStage:value.learningStage||null,
      });
      const objectives=await api.listObjectives(result.courseId);
      for(const obj of objectives){
        for(const item of await api.listStudyItems(result.courseId,obj.id)){
          const row=value.rows.find(r=>normalize(r[1])===normalize(item.primary));
          if(!row) continue;
          const [,,,key,phonetic,extra,hint]=row;
          if(phonetic||extra||hint) await api.updateStudyItem(result.courseId,obj.id,item.id,{
            stableKey:item.stableKey,primary:item.primary,secondary:item.secondary,position:item.position,kind:item.kind,
            languageCode:item.languageCode,phonetic:phonetic||null,extra:extra||null,hint:hint||null,
          });
          if(key&&!missing.includes(key)) await apiClient.put(url+'/links',{itemId:item.id,key});
        }
      }
    }catch{throw Error('The draft was created. Review its audience, hints and images in Courses before publishing.');}
    await onCreated(result.courseId);setOpen(false);
  }
  const selected=courses.find(c=>c.id===selection);
  return <>
    <Button icon={<FileExcelOutlined/>} onClick={()=>{setOpen(true);void run(async()=>setCourses(await api.listCourses()));}}>
      {zh?'课程工作簿':'Course workbook'}
    </Button>
    <Modal title={zh?'课程工作簿':'Course workbook'} open={open} footer={null} closable={!busy} onCancel={()=>{if(!busy)setOpen(false);}}>
      <Space direction="vertical" size="middle" style={{width:'100%'}}>
        <Typography.Text>One course per workbook · up to 50 unique words. Fill Courses, Units and Words. Images are optional.</Typography.Text>
        <Button icon={<DownloadOutlined/>} onClick={()=>save(workbook(blank()),'MemoPal-template.xlsx')}>Excel template</Button>
        <input type="file" aria-label="Import course" accept=".xlsx,.zip" disabled={busy} onChange={e=>{
          const file=e.target.files?.[0];e.target.value='';
          if(file) void run(async()=>{
            setDraft(undefined);
            if(!/\.zip$/i.test(file.name))return inspect(file);
            const books=await unpack(file,/\.xlsx$/i);
            if(books.size!==1)throw Error('Include one workbook in the ZIP.');
            await inspect(new File([...books.values()],'course.xlsx'));
          });
        }}/>
        {draft && <><strong>{draft.input.title} · {draft.input.languageCode} · {draft.rows.length} words</strong>
          <div style={{maxHeight:195,overflow:'auto'}}>{draft.input.units.map((u,i)=><p key={i}>{u.title} · {u.entries.map(e=>e.text).join(', ')}</p>)}</div>
          {missing.length>0 && <Alert type="warning" message={'Missing image keys · '+missing.join(', ')} description="Import will continue. Add missing images later in Word images. ZIP artwork is never automatically made public."/>}
          <Button loading={busy} type="primary" onClick={()=>void run(()=>create(draft))}>Create private draft</Button></>}
        <Typography.Text strong>Export a word course</Typography.Text>
        <Select placeholder="Select course" style={{width:'100%'}} value={selection} onChange={setSelection} options={courses.map(c=>({value:c.id,label:c.title}))}/>
        <Space wrap>{[false,true].map(zip=><Button key={String(zip)} disabled={busy||!selected} onClick={()=>{if(selected)void run(()=>exportCourse(selected,zip));}}>{zip?'Excel + images ZIP':'Excel only'}</Button>)}</Space>
        {error && <Alert type="error" message={error}/>}
      </Space>
    </Modal>
  </>;
}
