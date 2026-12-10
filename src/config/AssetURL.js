// Each production bundle requests its own asset revision, without changing texture keys.
export const ASSET_REVISION=typeof __BUILD_SHA__==='string'?__BUILD_SHA__:'local';
export function assetURL(path,revision=ASSET_REVISION){
 if(revision==='local')return path;
 const i=path.indexOf('#'),base=i<0?path:path.slice(0,i),hash=i<0?'':path.slice(i);
 return base+(base.includes('?')?'&':'?')+'v='+encodeURIComponent(revision)+hash;
}
