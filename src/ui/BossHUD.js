export class BossHUD {
  constructor(scene){
    this.scene=scene;
    this.container=scene.add.container(0,0).setDepth(40).setVisible(false);
    this.g=scene.add.graphics();
    const style={fontFamily:'Arial',fontSize:'14px',color:'#ffe4ab',stroke:'#21190e',strokeThickness:3};
    this.title=scene.add.text(0,0,'',style).setOrigin(.5);
    this.status=scene.add.text(0,0,'',{...style,fontSize:'12px',color:'#fff4db'}).setOrigin(.5);
    this.container.add([this.g,this.title,this.status]);
    this.key='';
  }
  update(boss){
    if(!boss?.scene||boss.isDead||!boss.encounter?.engaged){
      this.container.setVisible(false);this.key='';return;
    }
    const cam=this.scene.cameras.main;
    const w=Math.max(180,Math.min(460,cam.width*.56));
    this.container.setPosition(cam.width/2,cam.width<850?150:42).setVisible(true);
    const hp=Math.max(0,Math.ceil(boss.stats.hp)),max=boss.stats.maxHp,phase=boss.currentPhase;
    const ratio=Math.max(0,Math.min(1,hp/max));
    const encounter=boss.encounter;
    const state=encounter.state==='windup'?encounter.pattern?.label+' · 시전 중':encounter.state==='transition'?'페이즈 전환':'전투 중';
    const key=[w,hp,max,phase,state].join(':');
    if(this.key===key)return;
    this.key=key;
    const g=this.g;g.clear();
    g.fillStyle(0x16131c,.94);g.fillRoundedRect(-w/2-12,-24,w+24,74,8);
    g.lineStyle(1,0xb89b59,.95);g.strokeRoundedRect(-w/2-12,-24,w+24,74,8);
    g.fillStyle(0x382732,1);g.fillRect(-w/2,0,w,13);
    g.fillStyle([0xdca644,0xe98243,0xb95cc5][phase],1);g.fillRect(-w/2,0,w*ratio,13);
    g.fillStyle(0xffffff,.22);g.fillRect(-w/2,0,w*ratio,3);
    g.lineStyle(1,0xf2dbac,.85);
    for(const t of [.3,.6])g.lineBetween(-w/2+w*t,0,-w/2+w*t,13);
    this.title.setText('◆ Lv.'+boss.level+'  '+boss.monsterType+'  |  '+(phase+1)+'/3').setY(-10);
    this.status.setText(hp+' / '+max+'   ·   '+state).setY(30);
  }
}
