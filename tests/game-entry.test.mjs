import {test} from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';
const read=p=>readFile(new URL('../'+p,import.meta.url),'utf8');
test('only initialized gameplay starts its HUD',async()=>{
 const game=await read('src/scenes/GameScene.js');
 assert.match(game,/this\.initializeWorld\(\);\s*this\.entryReady=true;[\s\S]*?this\.scene\.launch\('UIScene'\)/);
 for(const p of ['MainMenuScene','CharacterSelectScene'])assert.doesNotMatch(await read('src/scenes/'+p+'.js'),/launch\('UIScene'\)/);
 assert.match(game,/if \(!this\.entryReady \|\| !this\.player\) return/);
});
