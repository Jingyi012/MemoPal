import { useState } from 'react';
import { Alert, Button, Modal, Select, Space, Typography } from 'antd';
import { DownloadOutlined, FileExcelOutlined } from '@ant-design/icons';
import { apiClient } from '../../../lib/apiClient';
import { educationAuthoringApi as api } from '../../../api/educationAuthoringApi';
import type { EducationCourseDto } from '../../../types/educationAuthoring';
import { archive, blank, normalize, plan, workbook } from './courseBook';
import { inspectBatch } from './courseBatch';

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

function destination(d:Plan) {
  const m=/^(.+?)\s*·\s*(\d+)\s*·\s*(.+)$/.exec(d.input.title);
  if(!m) return;
  const course=m[1].trim().replace(/^Bahasa Melayu Tahun 3 SJK$/,'Bahasa Melayu Tahun 3');
  return {course,number:Number(m[2]),title:m[3].trim()};
}

const pilot=[
  ['English Year 3 · 2 · Every day','en',8,45,33],
  ['Bahasa Melayu Tahun 3 SJK · 2 · Hubungan Erat','ms',5,32,21],
  ['三年级华文 · 2 · 巧妙的道歉','zh-Hans',6,37,21],
] as const;
const isPilotHost=()=>window.location.hostname==='memopal-admin-uat.cheehong.cloud';
async function readPilot(){
  if(!isPilotHost()) throw Error('UAT only');
  const courses=await api.listCourses(),lib=await library();
  const result:Plan[]=[];
  for(const [title,language,n,count,pictures] of pilot){
    const sources=courses.filter(c=>c.title===title);
    const source=sources[0];
    if(sources.length!==1||normalize(source.languageCode??'')!==normalize(language))throw Error('Check source · '+title);
    const outline=await api.getCourseOutline(source.id);
    const objectives=await api.listObjectives(source.id);
    if(outline.units.length!==1||outline.units[0].objectiveIds.length!==n||objectives.length!==n)
      throw Error('Check original lesson count · '+title);
    const t=blank();
    t.Courses.push([source.id,title,language,'','']);
    const unit=outline.units[0];
    for(const [index,id] of unit.objectiveIds.entries()){
      const obj=objectives.find(x=>x.id===id);
      if(!obj)throw Error('Missing lesson · '+title);
      t.Units.push([unit.id,unit.title,String(index+1),id,obj.title]);
      const words=await api.listStudyItems(source.id,id);
      for(const item of [...words].sort((a,b)=>a.position-b.position)){
        if(item.status!=='Published')throw Error('Check source drafts · '+title);
        const key=lib.links.find(x=>x.itemId===item.id)?.key??'';
        if(key&&key!=='-'&&!lib.pictures.some(x=>x.key===key))throw Error('Missing picture · '+key);
        t.Words.push([id,item.primary,item.secondary??'',key,item.phonetic??'',item.extra??'',item.hint??'']);
      }
    }
    const d=plan(t),target=destination(d)!;
    if(d.rows.length!==count||d.rows.filter(r=>r[3]&&r[3]!=='-').length!==pictures)
      throw Error('Check cards or pictures · '+title);
    const matches=courses.filter(c=>normalize(c.title)===normalize(target.course));
    const dest=matches[0];
    if(matches.length!==1||!dest.isPublic||dest.id===source.id||normalize(dest.languageCode??'')!==normalize(language))
      throw Error('Check destination · '+target.course);
    const current=await api.getCourseOutline(dest.id);
    const units=[...current.units].sort((a,b)=>a.position-b.position);
    if(!units[0]?.objectiveIds.length||units.length>2||(units[1]&&units[1].title!==target.title))
      throw Error('Check unit order · '+target.course);
    result.push(d);
  }
  return result;
}

async function appendUnit(d:Plan, progress:(s:string)=>void) {
  const target=destination(d);
  if(!target || target.number<2 || !target.title || /\(\d+\/\d+\)$/.test(target.title)
    || !d.input.units.length || d.input.units.slice(1).some(x=>!x.continueUnit))
    throw Error('Choose one complete numbered unit per workbook.');
  const matches=(await api.listCourses()).filter(c=>normalize(c.title)===normalize(target.course));
  const course=matches[0];
  if(matches.length!==1 || !course || normalize(course.languageCode??'')!==normalize(d.input.languageCode))
    throw Error('Check original course and language · '+target.course);
  const id=course.id;
  const outline=await api.getCourseOutline(id);
  const units=[...outline.units].sort((a,b)=>a.position-b.position);
  const prior=units.slice(0,target.number-1);
  const existing=units[target.number-1];
  if(prior.length!==target.number-1 || units.length>target.number ||
    prior.some(u=>!u.id||!u.objectiveIds.length||normalize(u.title)===normalize(target.title)) ||
    (existing && existing.title!==target.title)) throw Error('Check unit sequence · '+course.title);
  const protectedIds=new Set(prior.flatMap(u=>u.objectiveIds));
  const objectives=await api.listObjectives(id);
  const titles=d.input.units.map(l=>normalize(l.title));
  if(new Set(titles).size!==titles.length || titles.some(t=>!t)) throw Error('Check lesson titles.');
  const lib=await library();
  const keys=new Set(lib.pictures.map(x=>x.key));
  const ids:string[]=[];
  for(const [i,lesson] of d.input.units.entries()){
    progress(course.title+' · '+lesson.title);
    const found=objectives.filter(o=>normalize(o.title)===titles[i]);
    if(found.length>1 || (found[0]&&protectedIds.has(found[0].id)) ||
      (existing && (!found[0]||existing.objectiveIds[i]!==found[0].id)))
      throw Error('Lesson conflict · '+lesson.title);
    const obj=found[0]??await api.createObjective(id,lesson.title,undefined,true);
    if(protectedIds.has(obj.id)||ids.includes(obj.id)||obj.courseId!==id)throw Error('Unexpected lesson ID.');
    ids.push(obj.id);
    const prefix='unit-'+target.number+'-lesson-'+(i+1)+'-';
    const rows=lesson.entries.map(({text,meaning},j)=>{
      const row=d.rows.find(r=>normalize(r[1])===normalize(text));
      if(!row)throw Error('Missing row · '+text);
      const [,,,key,phonetic,extra,hint]=row;
      if(key&&key!=='-'&&!keys.has(key))throw Error('Missing picture · '+key);
      return {key,body:{stableKey:prefix+(j+1),position:j+1,kind:'LanguageItem' as const,
        primary:text,secondary:meaning,phonetic:phonetic||null,extra:extra||null,hint:hint||null,
        languageCode:d.input.languageCode}};
    });
    let items=await api.listStudyItems(id,obj.id);
    function check(){
      for(const item of items){
        const r=rows.find(x=>x.body.stableKey===item.stableKey)?.body;
        if(!r||item.objectiveId!==obj.id||r.primary!==item.primary||r.position!==item.position||
          r.secondary!==item.secondary||r.phonetic!==item.phonetic||r.extra!==item.extra||r.hint!==item.hint)
          throw Error('Existing content differs · '+lesson.title);
      }
    }
    check();
    if(!items.length&&!existing){
      if(found[0] && obj.memoryContentType!=='LanguageItem')throw Error('Existing empty lesson. Check before resuming · '+lesson.title);
      const result=await api.importJson(id,obj.id,rows.map(x=>x.body),false);
      if(result.rejectedRows)throw Error('Check row '+JSON.stringify(result.errors[0]));
      items=await api.listStudyItems(id,obj.id);
      check();
    }
    if(items.length!==rows.length||new Set(items.map(x=>x.stableKey)).size!==rows.length)
      throw Error('Check word import · '+lesson.title);
    for(const {key,body} of rows){
      const item=items.find(x=>x.stableKey===body.stableKey)!;
      const linked=lib.links.find(x=>x.itemId===item.id)?.key;
      if(linked&&linked!==key)throw Error('Picture conflict · '+item.primary);
      if(key&&key!=='-'&&!linked)await apiClient.put(url+'/links',{itemId:item.id,key});
      if(item.status==='Draft'&&!existing)await api.publishStudyItem(id,obj.id,item.id,true);
    }
    const saved=await api.listStudyItems(id,obj.id);
    if(saved.length!==rows.length||saved.some(x=>x.status!=='Published'))throw Error('Check published words · '+lesson.title);
    const assessments=await api.listAssessments(id);
    const hasPractice=assessments.some(a=>a.isPublicPractice&&a.questions?.some(q=>q.objectiveId===obj.id));
    if(!existing&&!hasPractice)await api.publishWordLesson(id,obj.id);
  }
  const verifiedLibrary=await library();
  for(const [i,objective] of ids.entries()){
    const words=await api.listStudyItems(id,objective);
    if(words.length!==d.input.units[i].entries.length)throw Error('Verify lesson size · '+objective);
    for(const item of words){
      const row=d.rows.find(r=>normalize(r[1])===normalize(item.primary));
      const key=row?.[3];
      if(!row||item.status!=='Published'||(key&&key!=='-'&&!verifiedLibrary.links.some(l=>l.itemId===item.id&&l.key===key)))
        throw Error('Verify word or picture · '+item.primary);
    }
  }
  const next=[...prior.map(({id,title,objectiveIds})=>({id,title,objectiveIds})),
    {id:existing?.id??null,title:target.title,objectiveIds:ids}];
  const same=(a:typeof units)=>a.length===next.length&&next.every((n,i)=>
    (!n.id||a[i].id===n.id)&&a[i].title===n.title&&JSON.stringify(a[i].objectiveIds)===JSON.stringify(n.objectiveIds));
  if(!existing){
    const current=await api.getCourseOutline(id);
    if(JSON.stringify(current.units)!==JSON.stringify(outline.units))throw Error('Learning path changed. Review it first.');
    await api.updateCourseOutline(id,{expectedVersion:current.version,units:next});
  }
  const after=await api.getCourseOutline(id);
  if(!same([...after.units].sort((a,b)=>a.position-b.position)))throw Error('Verify the saved learning path.');
  return id;
}

export function CourseWorkbook({onCreated,zh}:{onCreated:(id:string)=>Promise<void>;zh:boolean}){
  const [open,setOpen]=useState(false),[busy,setBusy]=useState(false);
  const [error,setError]=useState(''),[selection,setSelection]=useState<string>();
  const [courses,setCourses]=useState<EducationCourseDto[]>([]);
  const [queue,setQueue]=useState<Plan[]>([]);
  const [done,setDone]=useState<string[]>([]);
  const [missing,setMissing]=useState<string[]>([]);
  async function run(task:()=>Promise<void>){
    setError('');setBusy(true);
    try {await task();} catch(e){ setError(e instanceof Error?e.message:'Check the workbook and try again.'); }
    finally {setBusy(false);}
  }
  async function inspect(files: File[]){
    setQueue([]); setDone([]); setMissing([]);
    const plans=await inspectBatch(files);
    const lib=await library();
    const keys=new Set(lib.pictures.map(p=>p.key));
    setMissing([...new Set(plans.flatMap(d=>d.rows.map(r=>r[3])).filter(k=>k&&k!=='-'&&!keys.has(k)))]);
    setQueue(plans);
  }
  async function create(value:Plan){
    const result=await api.createStudyCourseDraft(value.input);
    if(result.alreadyExists) return;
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
    return result.courseId;
  }
  async function importBatch(){
    let last: string | undefined;
    for (const draft of queue) {
      const id=await create(draft);
      if(id) last=id;
      setDone(prev=>[...prev,draft.input.title+(id?' · Created':' · Already exists, check draft')]);
      setQueue(prev=>prev.slice(1));
    }
    if(last) {setOpen(false);await onCreated(last);}
  }
  const numbered=queue.some(d=>Number(destination(d)?.number)>1);
  async function previewPilot(){
    setDone(['Reading three Unit 2 courses…']);
    setQueue([]);setMissing([]);
    const plans=await readPilot();
    setQueue(plans);setDone(['Checked 19 lessons, 114 cards and 75 picture links. Review the three destinations below.']);
  }
  async function appendAll(){
    if(missing.length||queue.some(d=>!destination(d)||destination(d)!.number<2))throw Error('Separate numbered units from new courses.');
    const summaries:string[]=[];
    for(const draft of queue){
      await appendUnit(draft,label=>setDone([label]));
      summaries.push(draft.input.title+' · Prior lesson IDs and order preserved · '+draft.input.units.length+' lessons · '+draft.rows.length+' cards verified');
      setDone([...summaries]);
      setQueue(prev=>prev.slice(1));
    }
  }
  const selected=courses.find(c=>c.id===selection);
  return <>
    <Button icon={<FileExcelOutlined/>} onClick={()=>{setOpen(true);void run(async()=>setCourses(await api.listCourses()));}}>
      {zh?'课程工作簿':'Course workbook'}
    </Button>
    <Modal title={zh?'课程工作簿':'Course workbook'} open={open} footer={null} closable={!busy} onCancel={()=>{if(!busy){setOpen(false);setQueue([]);setDone([]);}}}>
      <Space direction="vertical" size="middle" style={{width:'100%'}}>
        {isPilotHost()&&<Button disabled={busy} onClick={()=>void run(previewPilot)}>Preview Year 3 Unit 2 from UAT</Button>}
        <Typography.Text>{zh?'每批最多12个工作簿，每份一门课程，最多50个词。':'Select up to 12 workbooks or a ZIP. Use Subject · 2 · Title for an additional unit. Match the original subject and year. Up to 50 words per workbook.'}</Typography.Text>
        <Button icon={<DownloadOutlined/>} onClick={()=>save(workbook(blank()),'MemoPal-template.xlsx')}>Excel template</Button>
        <input type="file" multiple aria-label="Import course" accept=".xlsx,.zip" disabled={busy} onChange={e=>{
          const files=Array.from(e.target.files??[]);e.target.value='';
          if(files.length) void run(()=>inspect(files));
        }}/>
        {error && <Alert type="error" message={error}/>}
        {done.map(label=><Alert key={label} type="info" message={label}/>)}
        {!!queue.length && <>
          <strong>{queue.length} courses · {queue.reduce((n,d)=>n+d.input.units.length,0)} lessons · {queue.reduce((n,d)=>n+d.rows.length,0)} words</strong>
          <div style={{maxHeight:320,overflow:'auto'}}>
            {queue.map(d=><details key={d.input.title} open={queue.length===1}>
              <summary style={{cursor:'pointer'}}>{d.input.title} · {d.rows.length}</summary>
              {d.input.units.map((u,i)=><p key={i}>{u.title} · {u.entries.map(e=>e.text).join(', ')}</p>)}
              <small>{d.rows.filter(r=>!r[3]||r[3]==='-').length} without artwork</small>
            </details>)}
          </div>
          {missing.length>0 && <Alert type="warning" message={'Missing image keys · '+missing.join(', ')} description="Add missing images in Word images. ZIP artwork stays private."/>}
          {numbered ? <>
            {queue.map(d=><div key={d.input.title}>→ {destination(d)?.course} · Unit {destination(d)?.number} · {destination(d)?.title}</div>)}
            <Alert type="warning" message="Only append non-confidential learning material. Publishes the new lessons in the original courses. Existing units stay in place."/>
            <Button disabled={!!missing.length} loading={busy} type="primary" onClick={()=>void run(appendAll)}>Confirm non-confidential and append units</Button>
          </> : <Button loading={busy} type="primary" onClick={()=>void run(importBatch)}>{zh?'创建私人草稿':queue.length===1?'Create private draft':'Create private drafts'}</Button>}</>}
        <Typography.Text strong>Export a word course</Typography.Text>
        <Select placeholder="Select course" style={{width:'100%'}} value={selection} onChange={setSelection} options={courses.map(c=>({value:c.id,label:c.title}))}/>
        <Space wrap>{[false,true].map(zip=><Button key={String(zip)} disabled={busy||!selected} onClick={()=>{if(selected)void run(()=>exportCourse(selected,zip));}}>{zip?'Excel + images ZIP':'Excel only'}</Button>)}</Space>
      </Space>
    </Modal>
  </>;
}


