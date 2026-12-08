import { makePropLayout, hash } from './WorldVisualData.js';

const CHUNK=512, MARGIN=220;
export class WorldDecoration {
  constructor(scene){
    this.scene=scene;this.objects=[];this.viewKey='';this.elapsed=0;
    this.ambient=scene.add.graphics().setDepth(14.6);
    scene.events.once('shutdown',this.destroy,this);
  }

  rebuild(mapKey){
    this.clear();
    const s=this.scene,m=s.map;
    const ground=s.groundLayer.layer.data,collision=s.collisionLayer.layer.data;
    const read=(rows)=>rows.flatMap(row=>row.map(t=>Math.max(0,t?.index||0)));
    const layout=makePropLayout(mapKey,read(ground),read(collision),m.width,m.height);
    const size=m.tileWidth*2;
    for(const p of layout){
      const key='world_'+p.key;
      if(!s.textures.exists(key))continue;
      const x=(p.x+.5)*size,y=(p.y+.5)*size;
      const obj=s.add.image(x,y,key).setOrigin(.5,.87).setScale(p.scale);
      const low=p.key==='flowers'||p.key==='reeds';
      obj.setDepth(low?7.8:10+4*Math.max(0,Math.min(1,y/s.actualMapHeight)));
      obj.setVisible(false);
      this.objects.push(obj);
    }
    this.viewKey='';
  }

  update(time,delta){
    const c=this.scene.cameras.main, v=c.worldView;
    const l=Math.floor((v.x-MARGIN)/CHUNK),r=Math.floor((v.right+MARGIN)/CHUNK);
    const t=Math.floor((v.y-MARGIN)/CHUNK),b=Math.floor((v.bottom+MARGIN)/CHUNK);
    const key=l+':'+r+':'+t+':'+b;
    if(this.viewKey!==key){
      this.viewKey=key;
      for(const obj of this.objects){
        const x=Math.floor(obj.x/CHUNK),y=Math.floor(obj.y/CHUNK);
        obj.setVisible(x>=l&&x<=r&&y>=t&&y<=b);
      }
    }
    this.elapsed+=Math.min(100,Math.max(0,delta||0));
    if(this.elapsed<50)return;
    this.elapsed%=50;
    const g=this.ambient;g.clear();
    if(this.scene.currentMap!=='field')return;
    const seconds=time*.001,zone=this.scene.activeFieldZone?.id;
    const color=zone==='plains'?0xe8d08d:zone==='border'?0xc3cb91:0xb8d49d;
    // A fixed number of ambient motes around the current view, no spawned objects.
    const w=Math.max(1,v.width+80),h=Math.max(1,v.height+80);
    for(let i=0;i<26;i++){
      const seed=hash(i,5),phase=seed%360/57.2958;
      const x=v.x-40+((seed%10000)/10000*w+seconds*(7+i%5))%w;
      const y=v.y-40+((hash(i,7)%10000)/10000*h+Math.sin(seconds*.65+phase)*12+40)%h;
      const a=.15+.22*(.5+.5*Math.sin(seconds*1.3+phase));
      g.fillStyle(color,a);g.fillCircle(x,y,i%4===0?2:1);
    }
  }

  clear(){
    for(const obj of this.objects)if(obj.scene)obj.destroy();
    this.objects.length=0;
    if(this.ambient?.scene)this.ambient.clear();
    this.viewKey='';
  }

  destroy(){
    if(!this.scene)return;
    this.scene.events.off('shutdown',this.destroy,this);
    this.clear();
    if(this.ambient?.scene)this.ambient.destroy();
    this.ambient=null;this.scene=null;
  }
}
