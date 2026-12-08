export function skillSlotState(data,skill,level){
 const id=skill?.id||data?.id||null;
 const required=Number.isFinite(data?.unlockLevel)?Math.max(1,data.unlockLevel):1;
 return {id,locked:!!data&&!skill&&level<required,required,ready:!!skill};
}
export function canUnlockSkill(data,level){return !!data&&level>=(Number.isFinite(data.unlockLevel)?Math.max(1,data.unlockLevel):1)}
export const CHARACTER_VISUAL_SCALE=2.25;
export const CHARACTER_VISUAL_ORIGIN_Y=.68;
export const WORLD_ZOOM=1.25;
