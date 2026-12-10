import {assetURL} from '../config/AssetURL.js';
import Phaser from 'phaser';
import {ART_CONFIG_KEY} from '../config/ArtRevision.js';
export class BootScene extends Phaser.Scene {
 constructor(){super({key:'BootScene'});}
 preload(){
  const {width:w,height:h}=this.cameras.main;
  this.cameras.main.setBackgroundColor('#111a2b');
  this.add.text(w/2,h/2,'AETHER CHRONICLE',{font:'bold 36px Georgia',color:'#f2d6a0'}).setOrigin(.5);
  this.load.image('art4_title',assetURL('assets/images/ui/art_v4/title.webp'));
  this.load.image('art4_loading',assetURL('assets/images/ui/art_v4/loading.webp'));
  this.load.json(ART_CONFIG_KEY,assetURL('assets/config/art-v3.json'));
  this.load.once('filecomplete-json-'+ART_CONFIG_KEY,()=>{
   if(this.cache.json.get(ART_CONFIG_KEY)?.enabled){
    this.load.image('art3_title',assetURL('assets/images/ui/art_v3/title.webp'));
    this.load.image('art3_loading',assetURL('assets/images/ui/art_v3/loading.webp'));
   }
  });
 }
 create(){this.scene.start('PreloadScene');}
}
