import {chromium} from 'playwright';
import {createServer} from 'node:http';
import {readFile,mkdir} from 'node:fs/promises';
import {resolve,extname} from 'node:path';
const root=resolve('dist'),types={'.html':'text/html','.js':'text/javascript','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp'};
const server=createServer(async(req,res)=>{try{const p=resolve(root,'.'+new URL(req.url,'http://localhost').pathname.replace(/\/$/,'/index.html'));if(!p.startsWith(root+'/'))throw Error('path');res.setHeader('Content-Type',types[extname(p)]||'application/octet-stream');res.end(await readFile(p));}catch{res.statusCode=404;res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try {
 browser=await chromium.launch({headless:true,args:['--no-sandbox','--enable-unsafe-swiftshader']});
 const page=await browser.newPage({viewport:{width:1280,height:720}});
 const errors=[];page.on('pageerror',e=>{errors.push(e.message);console.error(e.stack);});page.on('console',m=>{if(m.type()==='error')console.error(m.text());});page.on('dialog',d=>d.accept());
 const url='http://127.0.0.1:'+server.address().port+'/';
 const menu=()=>page.waitForFunction(()=>window.game?.scene.isActive('MainMenuScene'),{},{timeout:60000});
 const ready=async()=>{await page.waitForFunction(()=>{const g=window.game;return g?.scene.isActive('GameScene')&&g.scene.getScene('GameScene').entryReady&&g.scene.isActive('UIScene')&&g.scene.getScene('UIScene').uiReady;},{},{timeout:15000});await page.waitForTimeout(1500);if(errors.length)throw Error(errors.join('; '));};
 await page.goto(url);await menu();
 await page.evaluate(()=>window.game.scene.getScene('MainMenuScene').startNewGame());
 await page.waitForFunction(()=>window.game.scene.isActive('CharacterSelectScene'));
 await page.evaluate(()=>window.game.scene.getScene('CharacterSelectScene').startGame());
 await page.locator('#character-nickname').fill('테스트전사');const preview=()=>page.locator('[data-preview=portrait]').evaluate(el=>el.toDataURL());
 const male=await preview();
 await page.locator('[data-gender=female]').click();
 if(await page.locator('input[name=gender]').inputValue()!=='female'||await preview()===male)throw Error('female preview did not change');
 await page.locator('[data-gender=male]').click();
 if(await page.locator('input[name=gender]').inputValue()!=='male'||await preview()!==male)throw Error('male preview did not restore');
 await page.locator('button[type=submit]').click();
 await ready();
 await mkdir('ui-screenshots',{recursive:true});
 await page.screenshot({path:'ui-screenshots/00-hud.png'});
 for(const [key,open,close] of [['inventoryUI','open','close'],['equipmentUI','show','hide'],['questUI','open','close'],['statsUI','show','hide'],['enhancementUI','open','close']]){
   await page.evaluate(({key,open})=>{
     const ui=window.game.scene.getScene('UIScene'),panel=ui[key];if(!panel)throw Error('missing '+key);
     panel[open]();
     if(key==='questUI')panel.switchTab('available');
     if(key==='inventoryUI'){
       const first=panel.container;
       panel.categoryButtons.get('gear').emit('pointerup');
       if(panel.category!=='gear'||panel.container===first||panel.slotButtons.some(({index})=>!['weapon','helmet','armor','gloves','boots','belt','necklace','ring'].includes(panel.inventory.slots[index]?.type)))throw Error('inventory filter failed');
       panel.categoryButtons.get('all').emit('pointerup');
     }
     const root=panel.container||panel;
     if(!root.visible)throw Error('panel did not open: '+key);
   },{key,open});
   await page.waitForTimeout(250);
   await page.screenshot({path:'ui-screenshots/'+key+'.png'});
   await page.evaluate(({key,close})=>window.game.scene.getScene('UIScene')[key][close](),{key,close});
 }
 await page.setViewportSize({width:390,height:844});
 await page.waitForTimeout(400);
 await page.evaluate(()=>{const u=window.game.scene.getScene('UIScene');if(u.menuRoot.y>844||u.hotbarRoot.y>844)throw Error('mobile HUD overflow');u.questUI.open();u.questUI.switchTab('all');});
 await page.screenshot({path:'ui-screenshots/mobile-quest.png'});
 await page.evaluate(()=>window.game.scene.getScene('UIScene').questUI.close());
 await page.screenshot({path:'ui-screenshots/mobile-hud.png'});
 await page.setViewportSize({width:1280,height:720});
 await page.waitForTimeout(500);if(errors.length)throw Error(errors.join('; '));
 await page.evaluate(()=>{const g=window.game.scene.getScene('GameScene');if(!g.saveGame(true))throw Error('save failed');});
 await page.reload();await menu();
 await page.evaluate(()=>window.game.scene.getScene('MainMenuScene').continueGame());await page.waitForFunction(()=>window.game.scene.isActive('CharacterRosterScene'));await page.screenshot({path:'ui-screenshots/character-roster.png'});await page.evaluate(()=>{const s=window.game.scene.getScene('CharacterRosterScene');s.enter(s.entries[0].id);});await ready();
 console.log('New game and continue passed');
 for(const cls of ['warrior','mage','archer','rogue']){
   // Preserve existing characters to exercise independent slots.
   await page.reload();await menu();
   await page.evaluate(cls=>{window.game.registry.set('draftClass',cls);window.game.scene.getScene('MainMenuScene').startNewGame();},cls);
   await page.waitForFunction(()=>window.game.scene.isActive('CharacterSelectScene'));
   await page.evaluate(cls=>{const s=window.game.scene.getScene('CharacterSelectScene');const card=s.cards.find(c=>c.c.key===cls);if(!card)throw Error('missing class '+cls);s.selectClass(card.c);const error=s.submitCharacter('Hero'+cls,'female');if(error)throw Error(error);},cls);
   await ready();
   await page.evaluate(cls=>{const u=window.game.scene.getScene('UIScene'),key='royal_hero_'+cls+'_female';if(u.player.characterClass!==cls||u.player.gender!=='female'||u.player.sprite.texture.key!=='class_'+cls+'_female'||u.heroPortrait.portrait.texture.key!==key||u.statsUI.hero.portrait.texture.key!==key||!u.player.sprite.texture.has(127))throw Error('incorrect portrait: '+cls);},cls);
   await page.screenshot({path:'ui-screenshots/portrait-'+cls+'.png'});
   await page.evaluate(()=>window.game.scene.getScene('UIScene').statsUI.show());
   await page.screenshot({path:'ui-screenshots/portrait-stats-'+cls+'.png'});
   await page.evaluate(()=>window.game.scene.getScene('UIScene').statsUI.hide());
 }
 console.log('All four class portraits passed');
 await page.reload();await menu();await page.evaluate(()=>window.game.scene.getScene('MainMenuScene').continueGame());await page.waitForFunction(()=>window.game.scene.isActive('CharacterRosterScene'));
 await page.evaluate(()=>{const s=window.game.scene.getScene('CharacterRosterScene');if(s.entries.length!==5||new Set(s.entries.map(e=>e.id)).size!==5)throw Error('character slots are not independent');const mage=s.entries.find(e=>e.save.player.nickname==='Heromage');if(!mage||mage.save.player.gender!=='female')throw Error('gender save failed');s.enter(mage.id);});await ready();
 await page.evaluate(()=>{const p=window.game.scene.getScene('GameScene').player;if(p.nickname!=='Heromage'||p.gender!=='female'||p.characterClass!=='mage'||p.sprite.texture.key!=='class_mage_female')throw Error('wrong character resumed');});
 console.log('Multiple character slots and identity restore passed');
 // Only this isolated CI browser has its storage cleared; real player saves are untouched.
 await page.evaluate(()=>localStorage.clear());
 for(const cls of ['warrior','archer','mage','rogue']){
   await page.reload();await menu();
   await page.evaluate(cls=>{window.game.registry.set('draftClass',cls);window.game.scene.getScene('MainMenuScene').startNewGame();},cls);
   await page.waitForFunction(()=>window.game.scene.isActive('CharacterSelectScene'));
   await page.evaluate(cls=>{const s=window.game.scene.getScene('CharacterSelectScene');s.selectClass(s.cards.find(c=>c.c.key===cls).c);const error=s.submitCharacter('Male'+cls,'male');if(error)throw Error(error);},cls);
   await ready();
   await page.evaluate(cls=>{const u=window.game.scene.getScene('UIScene'),suffix=['archer','mage'].includes(cls)?'_male':'';if(u.player.gender!=='male'||u.player.sprite.texture.key!=='class_'+cls+suffix||u.heroPortrait.portrait.texture.key!=='royal_hero_'+cls+suffix||u.statsUI.hero.portrait.texture.key!=='royal_hero_'+cls+suffix)throw Error('Male art mismatch: '+cls);},cls);
   await page.screenshot({path:'ui-screenshots/portrait-male-'+cls+'.png'});
 }
 console.log('All four male and all four female class visual mappings passed');
 await page.evaluate(()=>{
   const g=window.game,tex=g.textures;
   for(const key of ['warrior','archer','mage','rogue','warrior_female','archer_female','mage_female','rogue_female','archer_male','mage_male']){
     const source=tex.get('royal_hero_'+key).getSourceImage();if(source.width!==256||source.height!==256)throw Error('Portrait normalization missing '+key);
     const pixels=source.getContext('2d').getImageData(0,0,1,1).data;if(pixels[3]!==0)throw Error('Portrait leaks outside circle '+key);
   }
   const expected=g.cache.json.get('motion_v53_manifest'),installed=g.registry.get('authoredMotionClasses');
   if(Object.keys(expected.sprites).length!==installed.length)throw Error('Motion sheet failed to load');
   for(const k of installed){const t=tex.get('class_'+k);for(let i=0;i<128;i++)if(!t.has(i))throw Error('Missing motion frame '+k+':'+i);}
 });

 // Exercise deletion on isolated test browser saves, not real user data.
 await page.reload();await menu();
 await page.evaluate(()=>window.game.scene.getScene('MainMenuScene').continueGame());
 await page.waitForFunction(()=>window.game.scene.isActive('CharacterRosterScene'));
 const before=await page.evaluate(()=>window.game.scene.getScene('CharacterRosterScene').entries.map(e=>({id:e.id,name:e.save.player.nickname})));
 await page.evaluate(()=>window.game.scene.getScene('CharacterRosterScene').openDeleteForm());
 await page.locator('#delete-nickname').fill('wrong');
 if(await page.locator('[data-delete]').isEnabled())throw Error('wrong nickname allows deletion');
 await page.locator('[data-cancel]').click();
 await page.evaluate(()=>window.game.scene.getScene('CharacterRosterScene').openDeleteForm());
 await page.locator('#delete-nickname').fill(before[0].name);
 await page.locator('[data-delete]').click();
 await page.waitForFunction(n=>window.game.scene.getScene('CharacterRosterScene').entries.length===n,before.length-1);
 await page.reload();await menu();
 await page.evaluate(()=>window.game.scene.getScene('MainMenuScene').continueGame());
 await page.waitForFunction(()=>window.game.scene.isActive('CharacterRosterScene'));
 const after=await page.evaluate(()=>window.game.scene.getScene('CharacterRosterScene').entries.map(e=>e.id));
 if(after.join(',')!==before.slice(1).map(e=>e.id).join(','))throw Error('delete changed other slots or resurrected character');
 await page.screenshot({path:'ui-screenshots/roster-after-delete.png'});
 console.log('Character deletion and persistence passed');
} catch(e){console.error(e);process.exitCode=1;}finally{await browser?.close();server.close();}
