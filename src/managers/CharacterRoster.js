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
export function readRoster(storage,key,parseSave,legacy=null){
 const current=parseRoster(storage.getItem(key),parseSave)||parseRoster(storage.getItem(key+'_backup'),parseSave);
 if(current)return current;
 if(legacy){
  const save={...legacy,player:{...legacy.player,nickname:legacy.player.nickname||'모험가',gender:legacy.player.gender||'male'}};
  const result={version:1,activeId:'legacy-1',entries:[{id:'legacy-1',save}]};
  try{storage.setItem(key,JSON.stringify(result));}catch{}
  return result;
 }
 return {version:1,activeId:null,entries:[]};
}
export function storeCharacter(storage,key,roster,id,save,parseSave){
 if(!id||!parseSave(JSON.stringify(save)))return false;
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
