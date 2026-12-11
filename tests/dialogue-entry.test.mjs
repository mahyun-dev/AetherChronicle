import {test} from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';
const source=await readFile(new URL('../src/ui/DialogueUI.js',import.meta.url),'utf8');
test('dialogue constructor never assigns Phaser Container next or previous getters',()=>{assert.doesNotMatch(source,/this\.(next|previous)\s*=/);assert.match(source,/this\.onAdvanceDialogue\s*=/);for(const method of ['on','off'])for(const key of ['ENTER','SPACE'])assert.ok(source.includes("keyboard."+method+"('keydown-"+key+"',this.onAdvanceDialogue)"));});
