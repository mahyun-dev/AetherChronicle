import {chromium} from 'playwright';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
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
 await ready();
 await page.evaluate(()=>{
   const ui=window.game.scene.getScene('UIScene');
   for(const [key,open,close] of [['inventoryUI','open','close'],['equipmentUI','show','hide'],['questUI','open','close'],['statsUI','show','hide'],['enhancementUI','open','close']]){
     const panel=ui[key];if(!panel)throw Error('missing '+key);
     panel[open]();if(key==='questUI')panel.switchTab('available');
     const root=panel.container||panel;
     if(!root.visible)throw Error('panel did not open: '+key);
     panel[close]();
   }
 });
 await page.waitForTimeout(500);if(errors.length)throw Error(errors.join('; '));
 await page.evaluate(()=>{const g=window.game.scene.getScene('GameScene');if(!g.saveGame(true))throw Error('save failed');});
 await page.reload();await menu();
 await page.evaluate(()=>window.game.scene.getScene('MainMenuScene').continueGame());await ready();
 console.log('New game and continue passed');
} catch(e){console.error(e);process.exitCode=1;}finally{await browser?.close();server.close();}
