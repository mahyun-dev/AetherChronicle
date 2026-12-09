export const QA_GOLD=1000000000,QA_MP=10000,QA_SLOTS=96;
export function resizeTestInventory(inventory){
 if(inventory.maxSlots>=QA_SLOTS)return;
 while(inventory.slots.length<QA_SLOTS)inventory.slots.push(null);
 inventory.maxSlots=QA_SLOTS;
}
export function applyTestPack(player,dm,Item,Equipment){
 resizeTestInventory(player.inventory);
 player.gold=Math.max(QA_GOLD,player.gold||0);
 player.stats.maxMp=Math.max(QA_MP,player.stats.maxMp||0);player.stats.mp=player.stats.maxMp;
 const inv=player.inventory,missing=[];
 for(const data of dm.getAllItems()){
  const item=new Item(data),goal=item.stackable?Math.min(99,item.maxStack):1;
  item.quantity=Math.max(0,goal-inv.getItemCount(item.id));
  if(item.quantity&&!inv.addItem(item,{countForQuest:false}))missing.push(item.id);
 }
 for(const data of dm.getAllEquipments()){
  const equipped=Object.values(player.equipment.slots).some(i=>i?.id===data.id);
  if(equipped||inv.getItemCount(data.id)>0)continue;
  if(!inv.addItem(new Equipment(data),{countForQuest:false}))missing.push(data.id);
 }
 return missing;
}
