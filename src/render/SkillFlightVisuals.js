// Pure presentation policy; physics and hit detection retain original objects.
export const FLIGHT_SKILLS = Object.freeze({
 mage_skill_1:{size:116,first:1,last:5,originX:.70},
 archer_skill_1:{size:120,first:2,last:5,originX:.77},
 archer_skill_2:{size:108,first:2,last:5,originX:.77},
 archer_skill_3:{size:108,first:1,last:3,originX:.75},
 rogue_skill_1:{size:96,first:2,last:5,originX:.72}
});
export function flightFrame(age,profile){
 const count=profile.last-profile.first+1;
 return profile.first+Math.floor(Math.max(0,age)/85)%count;
}
export function isFlightOnly(id){return id==='mage_skill_1'||id==='archer_skill_1'||id==='archer_skill_3';}
