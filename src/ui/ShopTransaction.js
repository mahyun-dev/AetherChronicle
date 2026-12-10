export function purchaseItem(player,item){
 const price=item?.buyPrice;
 if(!Number.isSafeInteger(price)||price<=0||item.quantity!==1)return {ok:false,reason:'판매할 수 없는 상품입니다.'};
 if(!Number.isSafeInteger(player.gold)||player.gold<price)return {ok:false,reason:'골드가 부족합니다.'};
 if(!player.inventory.canAddItem(item)||!player.inventory.addItem(item,{countForQuest:false}))return {ok:false,reason:'인벤토리가 가득 찼습니다.'};
 player.gold-=price;return {ok:true,price};
}
