import { useEffect, useState, useSyncExternalStore, type ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Image } from 'expo-image';
import { apiBaseUrl } from '@/utils/network/apiBaseUrl';

type Picture = {key:string; names:string[]; version:string};
type Catalog = {pictures:Picture[];links:{itemId:string;key:string}[]};
const base=apiBaseUrl.replace(/\/$/,'')+'/v1/word-pictures';
const cache='word-pictures-v1:'+base;
const clean=(s:string)=>s.normalize('NFKC').toLowerCase().trim();
const bundled:Record<string,number>={
  pencil:require('../../../../../../shared/assets/wordArt/school/pencil.webp'),eraser:require('../../../../../../shared/assets/wordArt/school/eraser.webp'),ruler:require('../../../../../../shared/assets/wordArt/school/ruler.webp'),
  notebook:require('../../../../../../shared/assets/wordArt/school/notebook.webp'),crayon:require('../../../../../../shared/assets/wordArt/school/crayon.webp'),glue:require('../../../../../../shared/assets/wordArt/school/glue.webp'),
  scissors:require('../../../../../../shared/assets/wordArt/school/scissors.webp'),brush:require('../../../../../../shared/assets/wordArt/school/brush.webp'),bottle:require('../../../../../../shared/assets/wordArt/school/bottle.webp'),
  lunchbox:require('../../../../../../shared/assets/wordArt/school/lunchbox.webp'),
};
const initial:Catalog={pictures:Object.keys(bundled).map((key,i)=>({
  key,names:[key,'铅笔 橡皮擦 尺子 笔记本 蜡笔 胶水 剪刀 画笔 水瓶 午餐盒'.split(' ')[i]],version:'',
})),links:[]};
let current=initial;
const listeners=new Set<()=>void>();
const subscribe=(fn:()=>void)=>{listeners.add(fn);return ()=>{listeners.delete(fn);};};
function publish(value:Catalog) {
  if (!Array.isArray(value?.pictures) || !Array.isArray(value?.links)) return;
  current=value;
  listeners.forEach(fn=>fn());
}
let nextRefresh=0;
async function refresh() {
  if (Date.now()<nextRefresh) return;
  nextRefresh=Date.now()+60000;
  if(current===initial) {
    try { publish(JSON.parse(await AsyncStorage.getItem(cache) ?? 'null')); } catch { /* bundled fallback */ }
  }
  const res=await fetch(base);
  if (!res.ok) return;
  const body=await res.json();
  publish(body.data ?? body);
  await AsyncStorage.setItem(cache,JSON.stringify(current));
}
const snapshot=()=>current;
export function useWordPictures() {
  const catalog=useSyncExternalStore(subscribe,snapshot,snapshot);
  useEffect(()=>{void refresh().catch(()=>undefined);},[]);
  return (name:string,id?:string)=>{
    const key=id && catalog.links.find(link=>link.itemId===id)?.key;
    if (key==='-') return null;
    const matches=catalog.pictures.filter(p=>key?p.key===key:p.names.some(alias=>clean(alias)===clean(name)));
    return matches.length===1 ? matches[0] : undefined;
  };
}
export function WordPicture({name,id,size,children}:{name:string;id?:string;size:number;children?:ReactNode}) {
  const find=useWordPictures();
  const picture=find(name,id);
  const [failed,setFailed]=useState('');
  if (picture===null) return null;
  if (!picture) return <>{children}</>;
  const uri=base+'/'+picture.key+'/'+picture.version+'/full';
  const local=Object.hasOwn(bundled,picture.key)?bundled[picture.key]:undefined;
  const source=picture.version && failed!==uri ? {uri} : local;
  if (!source) return <>{children}</>;
  return <Image accessible={false} source={source} placeholder={local} placeholderContentFit="contain"
    onError={()=>setFailed(uri)} contentFit="contain" recyclingKey={uri} cachePolicy="memory-disk"
    style={{width:size,height:size*0.875,borderRadius:Math.min(16,size/6)}} />;
}
