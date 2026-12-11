export const MAX_CHARACTERS=6;
export const GENDERS=['male','female'];
export const normalizeNickname=v=>String(v??'').trim().normalize('NFC');
export function validateIdentity(nickname,gender,entries=[]){
 const name=normalizeNickname(nickname);
 if(!/^[가-힣A-Za-z0-9]{2,12}$/.test(name))return '닉네임은 한글, 영문, 숫자 2~12자로 입력해주세요.';
 if(!GENDERS.includes(gender))return '성별을 선택해주세요.';
 if(entries.some(e=>normalizeNickname(e.save.player.nickname).toLowerCase()===name.toLowerCase()))return '이미 사용 중인 닉네임입니다.';
 return '';
}
export function parseRoster(raw,parseSave){
 try{
  const x=JSON.parse(raw);
  if(x?.version!==1||!Array.isArray(x.entries)||x.entries.length>MAX_CHARACTERS)return null;
  const ids=new Set();
  for(const e of x.entries){
   if(typeof e.id!=='string'||!e.id||ids.has(e.id)||!parseSave(JSON.stringify(e.save)))return null;
   ids.add(e.id);
  }
  return x;
 }catch{return null;}
}
function deletedIds(storage,key){
 const raw=storage.getItem(key+'_deleted');
 if(raw==null)return [];
 const ids=JSON.parse(raw);
 if(!Array.isArray(ids)||ids.some(id=>typeof id!=='string'))throw Error('Invalid deletion record');
 return ids;
}
export function readRoster(storage,key,parseSave,legacy=null){
 const deleted=new Set(deletedIds(storage,key));
 const current=parseRoster(storage.getItem(key),parseSave)||parseRoster(storage.getItem(key+'_backup'),parseSave);
 if(current){
  const entries=current.entries.filter(e=>!deleted.has(e.id));
  return {...current,entries,activeId:entries.some(e=>e.id===current.activeId)?current.activeId:entries[0]?.id??null};
 }
 if(legacy&&!deleted.has('legacy-1')){
  const save={...legacy,player:{...legacy.player,nickname:legacy.player.nickname||'모험가',gender:legacy.player.gender||'male'}};
  const result={version:1,activeId:'legacy-1',entries:[{id:'legacy-1',save}]};
  try{storage.setItem(key,JSON.stringify(result));}catch{}
  return result;
 }
 return {version:1,activeId:null,entries:[]};
}
export function storeCharacter(storage,key,roster,id,save,parseSave){
 if(!id||!parseSave(JSON.stringify(save)))return false;
 try{if(deletedIds(storage,key).includes(id))return false;roster=readRoster(storage,key,parseSave);}catch{return false;}
 const index=roster.entries.findIndex(e=>e.id===id);
 if(index<0&&(roster.entries.length>=MAX_CHARACTERS||validateIdentity(save.player.nickname,save.player.gender,roster.entries)))return false;
 const entries=roster.entries.slice(),entry={id,save};
 if(index<0)entries.push(entry);else entries[index]=entry;
 const next={version:1,activeId:id,entries};
 try{
  const previous=storage.getItem(key);
  if(parseRoster(previous,parseSave))storage.setItem(key+'_backup',previous);
  storage.setItem(key,JSON.stringify(next));
  return true;
 }catch{return false;}
}

/** Commit a deletion marker before removing the record, so stale saves or backups cannot resurrect it. */
export function deleteCharacter(storage,key,id,nickname,parseSave,legacy=null){
 try{
  const roster=readRoster(storage,key,parseSave,legacy),entry=roster.entries.find(e=>e.id===id);
  if(!entry)return {ok:false,error:'캐릭터를 찾을 수 없습니다.'};
  if(normalizeNickname(nickname)!==normalizeNickname(entry.save.player.nickname||'모험가'))return {ok:false,error:'닉네임이 일치하지 않습니다.'};
  const entries=roster.entries.filter(e=>e.id!==id);
  const next={version:1,activeId:roster.activeId===id?(entries[0]?.id??null):roster.activeId,entries};
  const ids=[...new Set([...deletedIds(storage,key),id])];
  storage.setItem(key+'_deleted',JSON.stringify(ids));
  // Once the marker is committed, deletion is effective even if snapshot compaction fails.
  try{const raw=JSON.stringify(next);storage.setItem(key,raw);storage.setItem(key+'_backup',raw);}catch{}
  return {ok:true,activeId:next.activeId};
 }catch{return {ok:false,error:'저장 공간 오류로 삭제하지 못했습니다.'};}
}
