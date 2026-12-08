export function findOwnedEquipment(player,item){
 if(!item||typeof item.getEnhancedStats!=="function")return null;
 const slot=Object.keys(player.equipment.slots).find(key=>player.equipment.slots[key]===item);
 if(slot!==undefined)return {slot,index:-1};
 const index=player.inventory.slots.indexOf(item);
 return index>=0?{slot:null,index}:null;
}

export function enhancementCheck(player,item,stoneId){
 const location=findOwnedEquipment(player,item);
 if(!location)return {ok:false,message:"보유 중인 장비를 선택해주세요."};
 if(item.enhanceLevel>=item.getMaxEnhanceLevel())return {ok:false,message:"이미 최대 강화 레벨입니다."};
 const material=item.getEnhanceMaterialCost(),cost=item.getEnhanceCost();
 if(stoneId!==material.materialId)return {ok:false,message:material.materialName+"을(를) 선택해주세요."};
 if(!Number.isSafeInteger(cost)||cost<0||!Number.isSafeInteger(material.amount)||material.amount<1)return {ok:false,message:"강화 데이터 오류"};
 if(player.gold<cost)return {ok:false,message:"골드가 부족합니다."};
 if(player.inventory.getItemCount(stoneId)<material.amount)return {ok:false,message:material.materialName+"이(가) 부족합니다."};
 return {ok:true,location,material,cost};
}

export function enhanceOwnedEquipment(player,item,stoneId){
 const check=enhancementCheck(player,item,stoneId);
 if(!check.ok)return check;
 const {location,material,cost}=check;
 const before=item.getEnhancedStats(),beforeLevel=item.enhanceLevel;
 if(!player.inventory.removeItem(stoneId,material.amount))return {ok:false,message:"강화석 차감 실패"};
 player.gold-=cost;
 const result=item.attemptEnhance();
 if(result.destroyed){
   if(location.slot!==null){item.enhanceLevel=beforeLevel;player.equipment.unequip(location.slot);}
   else player.inventory.removeItem(location.index,1);
 }else if(location.slot!==null){
   player.equipment.applyEnhancementDelta(location.slot,before);
 }
 player.scene.events.emit("player:gold_changed",player.gold);
 return {ok:true,result};
}

export function statDelta(before,after){
 const delta={};
 for(const key of new Set([...Object.keys(before),...Object.keys(after)])){
  const difference=(after[key]||0)-(before[key]||0);
  if(difference)delta[key]=difference;
 }
 return delta;
}

export function enhancementVisualLevel(slots){
 let level=0;
 for(const item of Object.values(slots)){
  if(item&&Number.isFinite(item.enhanceLevel))level=Math.max(level,item.enhanceLevel);
 }
 return Math.max(0,Math.min(15,level));
}
