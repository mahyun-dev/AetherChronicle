import {worldDepth} from '../world/WorldVisualData.js';
import { CHARACTER_VISUAL_SCALE } from '../config/Presentation.js';
import { artOrigin } from '../config/ArtRevision.js';

export class PresenceClient {
 constructor(scene){
  this.scene=scene;this.peers=new Map();this.socket=null;this.endpoint=null;this.elapsed=0;this.retry=0;
  this.status=scene.add.text(12,155,'싱글플레이',{font:'12px Arial',color:'#d5decf',backgroundColor:'#20262b',padding:{x:6,y:3}}).setScrollFactor(0).setDepth(100);
  scene.events.once('shutdown',this.destroy,this);
  this.loadConfig();
 }
 async loadConfig(){
  try{
   const r=await fetch('assets/config/network.json',{cache:'no-store'});
   if(!r.ok)return;
   const config=await r.json();
   if(!this.scene||!config.presencePreview||!config.endpoint)return;
   const url=new URL(config.endpoint);
   if(url.protocol!=='wss:'&&!(url.protocol==='ws:'&&['localhost','127.0.0.1'].includes(url.hostname)&&location.protocol==='http:'))return;
   this.endpoint=url.href;this.connect();
  }catch{/* Offline mode remains available. */}
 }
 connect(){
  if(!this.scene||!this.endpoint||this.socket)return;
  this.status.setText('접속 실험 · 연결 중');
  let ws;try{ws=new WebSocket(this.endpoint)}catch{this.retry=5000;return}
  this.socket=ws;
  ws.onopen=()=>{if(this.socket===ws)this.status.setText('접속 실험 · 전투/저장 개별')};
  ws.onmessage=e=>{
   if(this.socket!==ws||typeof e.data!=='string'||e.data.length>65536)return;
   let m;try{m=JSON.parse(e.data)}catch{return}
   if(m.type==='snapshot'&&Array.isArray(m.players))this.snapshot(m.players.slice(0,63));
  };
  ws.onerror=()=>ws.close();
  ws.onclose=()=>{if(this.socket!==ws)return;this.socket=null;this.clear();this.retry=5000;this.status?.setText('싱글플레이 · 연결 끊김')};
 }
 snapshot(players){
  if(!this.scene)return;
  const seen=new Set(),s=this.scene;
  for(const p of players){
   if(typeof p.id!=='string'||p.map!==s.currentMap||!Number.isFinite(p.x)||!Number.isFinite(p.y)||!['warrior','archer','mage','rogue'].includes(p.visualClass)||!['up','down','left','right'].includes(p.direction))continue;
   seen.add(p.id);let peer=this.peers.get(p.id);
   if(!peer){
    const sprite=s.add.sprite(p.x,p.y,'class_'+p.visualClass,0).setScale(CHARACTER_VISUAL_SCALE).setOrigin(.5,artOrigin(s,'class_'+p.visualClass));
    const label=s.add.text(p.x,p.y-55,'모험가',{font:'12px Arial',color:'#bce9ff',stroke:'#16202b',strokeThickness:3}).setOrigin(.5);
    peer={sprite,label,x:p.x,y:p.y};this.peers.set(p.id,peer);
   }
   peer.x=p.x;peer.y=p.y;
   const key='class_'+p.visualClass+'_'+(p.moving?'run':'idle')+'_'+p.direction;
   if(s.anims.exists(key))peer.sprite.play(key,true);
  }
  for(const [id,p] of this.peers)if(!seen.has(id)){p.sprite.destroy();p.label.destroy();this.peers.delete(id)}
 }
 update(delta){
  if(!this.scene)return;
  if(this.endpoint&&!this.socket){this.retry-=delta;if(this.retry<=0)this.connect()}
  this.elapsed+=delta;
  const p=this.scene.player;
  if(p&&this.elapsed>=100){
   this.elapsed%=100;
   if(this.socket?.readyState===WebSocket.OPEN&&this.socket.bufferedAmount<8192){
    this.socket.send(JSON.stringify({type:'presence',map:this.scene.currentMap,x:p.x,y:p.y,visualClass:p.getVisualClass(),direction:p.lastMoveDirection||'down',moving:Math.hypot(p.body.velocity.x,p.body.velocity.y)>1}));
   }
  }
  const k=1-Math.exp(-Math.min(100,delta)/85);
  for(const q of this.peers.values()){
   q.sprite.x+=(q.x-q.sprite.x)*k;q.sprite.y+=(q.y-q.sprite.y)*k;
   q.sprite.setDepth(worldDepth(q.sprite.y,this.scene.actualMapHeight));
   q.label.setPosition(q.sprite.x,q.sprite.y-55).setDepth(14.7);
  }
 }
 clear(){for(const p of this.peers.values()){p.sprite.destroy();p.label.destroy()}this.peers.clear()}
 destroy(){
  if(!this.scene)return;
  this.scene.events.off('shutdown',this.destroy,this);
  const ws=this.socket;this.socket=null;if(ws){ws.onclose=null;ws.onmessage=null;ws.close()}
  this.clear();this.status.destroy();this.scene=null;
 }
}
