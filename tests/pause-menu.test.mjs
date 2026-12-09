import {test} from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';import {createHash} from 'node:crypto';
const read=p=>readFile(new URL('../'+p,import.meta.url));
const load=async p=>import('data:text/javascript;base64,'+(await read(p)).toString('base64'));
const {menuLayout,MENU_TABS}=await load('src/ui/PauseMenuLayout.js');
const {readPreferences,writePreferences,normalizePreferences,applyPreferences,DEFAULT_PREFS}=await load('src/config/GamePreferences.js');
test('menu and all hit areas stay inside the viewport',()=>{for(const [w,h] of [[1280,720],[1392,900],[1920,1080],[800,450],[360,640]]){const l=menuLayout(w,h);assert.ok(l.x>=0&&l.y>=0&&l.x+l.width<=w&&l.y+l.height<=h);for(const t of MENU_TABS){assert.ok(l.x+(t.x-t.w/2)*l.scale>=0&&l.x+(t.x+t.w/2)*l.scale<=w);assert.ok(l.y+(t.y-t.h/2)*l.scale>=0&&l.y+(t.y+t.h/2)*l.scale<=h);}}});
test('settings persist separately and invalid values are normalized',()=>{const m=new Map(),storage={getItem:k=>m.get(k),setItem:(k,v)=>m.set(k,v)};assert.deepEqual(readPreferences(storage),DEFAULT_PREFS);assert.equal(writePreferences({volume:8,muted:true,zoom:99,damageText:false},storage),true);assert.deepEqual(readPreferences(storage),{volume:1,muted:true,zoom:1.25,damageText:false});let zoom=0;const scene={cameras:{main:{setZoom:v=>zoom=v}},sound:{}};applyPreferences(scene,{...DEFAULT_PREFS,zoom:1.5});assert.equal(zoom,1.5);assert.equal(scene.sound.volume,.8);});
test('approved menu image is the correct WebP blob',async()=>{const b=await read('assets/images/ui/esc_menu_neutral.webp');assert.equal(b.toString('ascii',8,12),'WEBP');assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),'69245301193a7cd7e623f4ce8241018c3972a35b');});
test('menu has independent input, pause and load paths',async()=>{const s=(await read('src/scenes/PauseMenuScene.js')).toString();assert.match(s,/pause\('GameScene'\)/);assert.match(s,/pause\('UIScene'\)/);assert.match(s,/resume\('GameScene'\)/);assert.match(s,/registry.set\('resumeSave',save\)/);assert.doesNotMatch(s,/location.reload/);const g=(await read('src/scenes/GameScene.js')).toString();assert.doesNotMatch(g,/centerX - 960/);assert.match(g,/statsUI\?\.isVisible/);assert.match(g,/obj.owner===this.player&&obj.damage\)obj.destroy/);});

test('selection highlight is drawn from current menu state and neutral asset is loaded',async()=>{
 const s=(await read('src/scenes/PauseMenuScene.js')).toString();
 const p=(await read('src/scenes/PreloadScene.js')).toString();
 assert.match(s,/this\.page=id/);
 assert.match(s,/MENU_TABS\.find\(t=>t\.id===this\.page\)/);
 assert.match(s,/this\.drawActiveTab\(tab\)/);
 assert.match(s,/g\.clear\(\)/);
 assert.match(s,/g\.setPosition\(tab\.x,tab\.y\)/);
 assert.match(p,/royal_.*assets\/images\/ui\/royal\//);assert.doesNotMatch(p,/esc_menu_neutral\.webp/);
 assert.doesNotMatch(p,/esc_menu\.webp/);
});
