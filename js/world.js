(function(){
const RR=window.RR,T=window.THREE;
class World{
 constructor(game){this.game=game;this.scene=null;this.camera=null;this.renderer=null;this.city=null;this.interior=null;this.poiObjects=[];this.lamps=[];this.pedestrians=[];this.raindrops=null;this.groundTime=12;this.weather="clear";this.ambient=null;this.sun=null;this.gpsLine=null;this.gpsBeam=null;}
 init(container){
  const THREE=T,q=RR.CONFIG.quality[this.game.settings.quality];
  this.scene=new THREE.Scene();this.scene.background=new THREE.Color(0x9ec5d9);this.scene.fog=new THREE.Fog(0x9ec5d9,70,q.view);
  this.camera=new THREE.PerspectiveCamera(73,innerWidth/innerHeight,.1,650);this.camera.position.set(0,1.65,12);
  this.renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:"high-performance"});
  this.renderer.setPixelRatio(Math.min(devicePixelRatio||1,q.pixelRatio));this.renderer.setSize(innerWidth,innerHeight);
  this.renderer.shadowMap.enabled=q.shadows;this.renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  this.renderer.outputColorSpace=THREE.SRGBColorSpace;this.renderer.toneMapping=THREE.ACESFilmicToneMapping;this.renderer.toneMappingExposure=1.05;container.appendChild(this.renderer.domElement);
  this.city=new THREE.Group();this.scene.add(this.city);
  this.ambient=new THREE.HemisphereLight(0xd8edff,0x59604b,1.35);this.scene.add(this.ambient);
  this.sun=new THREE.DirectionalLight(0xffe6c0,2);this.sun.position.set(-80,140,60);this.sun.castShadow=q.shadows;
  this.sun.shadow.mapSize.set(1024,1024);this.sun.shadow.camera.left=-230;this.sun.shadow.camera.right=230;this.sun.shadow.camera.top=230;this.sun.shadow.camera.bottom=-230;
  this.scene.add(this.sun);this.scene.add(this.sun.target);
  this.buildTerrain();this.buildRoads();this.buildBuildings();this.buildLandmarks();this.buildStreetlights();this.buildGreenery();this.buildPedestrians();this.buildRain();
  this.interior=this.buildInterior();this.scene.add(this.interior);this.interior.visible=false;
  this.gpsLine=new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(),new THREE.Vector3()]),new THREE.LineDashedMaterial({color:0x9eff5a,dashSize:3,gapSize:2,transparent:true,opacity:.8}));
  this.scene.add(this.gpsLine);this.gpsLine.visible=false;
  this.gpsBeam=new THREE.Mesh(new THREE.CylinderGeometry(.035,.22,1,8,1,true),new THREE.MeshBasicMaterial({color:0x9eff5a,transparent:true,opacity:.16,side:THREE.DoubleSide}));
  this.scene.add(this.gpsBeam);this.gpsBeam.visible=false;this.resize();window.addEventListener("resize",()=>this.resize());return this;
 }
 mat(color,roughness=.85,metalness=0){return new T.MeshStandardMaterial({color,roughness,metalness});}
 addBox(parent,x,y,z,w,h,d,color,opts={}){
  const m=new T.Mesh(new T.BoxGeometry(w,h,d),this.mat(color,opts.roughness??.84,opts.metalness??0));
  m.position.set(x,y,z);if(opts.cast!==false)m.castShadow=true;if(opts.receive!==false)m.receiveShadow=true;parent.add(m);return m;
 }
 buildTerrain(){
  const THREE=T,ground=new THREE.Mesh(new THREE.PlaneGeometry(540,540),this.mat(0x65785d));
  ground.rotation.x=-Math.PI/2;ground.position.y=-.12;ground.receiveShadow=true;this.city.add(ground);
  for(let x=-220;x<=220;x+=40)for(let z=-220;z<=220;z+=40){
   if(Math.abs(x%80)>0&&Math.abs(z%80)>0)continue;
   const patch=new THREE.Mesh(new THREE.PlaneGeometry(34,34),this.mat(((x+z)/40)%2?0x718365:0x6a7d61));patch.rotation.x=-Math.PI/2;patch.position.set(x,-.105,z);this.city.add(patch);
  }
  const plaza=new THREE.Mesh(new THREE.CircleGeometry(27,48),this.mat(0x929b99));plaza.rotation.x=-Math.PI/2;plaza.position.set(0,-.04,7);this.city.add(plaza);
  for(let i=0;i<16;i++){const a=i/16*Math.PI*2;const tree=this.makeTree(0,0,.8);tree.position.set(Math.cos(a)*23,0,7+Math.sin(a)*23);this.city.add(tree);}
 }
 buildRoads(){
  const roadMat=this.mat(0x303943,.98),sideMat=this.mat(0x9b9d98),lineMat=this.mat(0xd6d7cd);
  const road=(x,z,w,h)=>{
   const m=new T.Mesh(new T.PlaneGeometry(w,h),roadMat);m.rotation.x=-Math.PI/2;m.position.set(x,.005,z);m.receiveShadow=true;this.city.add(m);
   if(w>h){
    for(const s of [-1,1]){const curb=new T.Mesh(new T.BoxGeometry(w,.12,1.3),sideMat);curb.position.set(x,.08,z+s*(h/2+1));this.city.add(curb);}
    for(let px=x-w/2+8;px<x+w/2-3;px+=18){const dash=new T.Mesh(new T.BoxGeometry(7,.025,.18),lineMat);dash.position.set(px,.025,z);this.city.add(dash);}
   }else{
    for(const s of [-1,1]){const curb=new T.Mesh(new T.BoxGeometry(1.3,.12,h),sideMat);curb.position.set(x+s*(w/2+1),.08,z);this.city.add(curb);}
    for(let pz=z-h/2+8;pz<z+h/2-3;pz+=18){const dash=new T.Mesh(new T.BoxGeometry(.18,.025,7),lineMat);dash.position.set(x,.025,pz);this.city.add(dash);}
   }
  };
  for(let p=-200;p<=200;p+=80){road(p,0,9,440);road(0,p,440,9);}
  road(0,0,15,440);road(0,0,440,15);
  road(0,-160,440,10);road(0,160,440,10);road(-160,0,10,330);road(160,0,10,330);
  for(const p of [{x:145,z:-100},{x:190,z:-100},{x:-160,z:112},{x:0,z:45}]){
   const lot=new T.Mesh(new T.PlaneGeometry(38,25),this.mat(0x444d55));lot.rotation.x=-Math.PI/2;lot.position.set(p.x,.02,p.z);this.city.add(lot);
   for(let i=-3;i<=3;i++){const l=new T.Mesh(new T.BoxGeometry(.15,.03,10),lineMat);l.position.set(p.x+i*4,.04,p.z);this.city.add(l);}
  }
  for(let i=-4;i<=4;i++){const bar=new T.Mesh(new T.BoxGeometry(1.25,.025,7),lineMat);bar.position.set(i*1.7,.04,-9);this.city.add(bar);}
 }
 facadeTexture(hue){
  const c=document.createElement("canvas");c.width=128;c.height=256;const x=c.getContext("2d");
  x.fillStyle=`hsl(${hue},18%,${RR.util.rnd(32,54)}%)`;x.fillRect(0,0,128,256);x.fillStyle="rgba(20,31,43,.35)";x.fillRect(0,0,128,12);
  for(let y=18;y<250;y+=29){for(let a=10;a<123;a+=25){x.fillStyle="rgba(15,27,40,.45)";x.fillRect(a-2,y-2,18,21);x.fillStyle=Math.random()>.8?"#e8c98a":"#80a7b5";x.fillRect(a,y,14,17);x.fillStyle="rgba(255,255,255,.16)";x.fillRect(a+1,y+1,2,15);}x.fillStyle="rgba(255,255,255,.12)";x.fillRect(0,y+23,128,2);}
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;return tex;
 }
 buildBuildings(){
  const reserved=RR.CONFIG.poi.map(p=>({x:p.x,z:p.z,r:p.id==="station"?35:24}));
  for(let gx=-210;gx<=210;gx+=40)for(let gz=-210;gz<=210;gz+=40){
   if(Math.abs(gx%80)<18||Math.abs(gz%80)<18)continue;
   if(reserved.some(p=>RR.util.dist2(gx,gz,p.x,p.z)<p.r*p.r)||Math.random()<.17)continue;
   const w=RR.util.rnd(15,26),d=RR.util.rnd(14,25),h=RR.util.rnd(8,33);
   const texture=this.facadeTexture(RR.util.rnd(185,225)),material=new T.MeshStandardMaterial({map:texture,roughness:.88});
   const body=new T.Mesh(new T.BoxGeometry(w,h,d),material);body.position.set(gx+RR.util.rnd(-3,3),h/2,gz+RR.util.rnd(-3,3));body.castShadow=true;body.receiveShadow=true;this.city.add(body);
   this.addBox(this.city,body.position.x,h+.22,body.position.z,w+.5,.45,d+.5,0x343e49);
   if(Math.random()>.5)this.addBox(this.city,body.position.x,h*.55,body.position.z-d/2-.16,w*.55,.6,.22,0x3e6680);
   this.addBox(this.city,body.position.x,.18,body.position.z-d/2-1,w*.35,.35,1.7,0x8b8e88);
  }
 }
 makeTree(x,z,scale=1){
  const THREE=T,g=new THREE.Group();const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.22*scale,.35*scale,2.7*scale,7),this.mat(0x604936));trunk.position.y=1.35*scale;trunk.castShadow=true;g.add(trunk);
  const leaves=new THREE.Mesh(new THREE.SphereGeometry(1.4*scale,8,7),this.mat(0x456b49));leaves.position.y=3.1*scale;leaves.castShadow=true;g.add(leaves);
  const crown=new THREE.Mesh(new THREE.SphereGeometry(.9*scale,8,7),this.mat(0x5c8053));crown.position.set(.5*scale,3.8*scale,.1);g.add(crown);g.position.set(x,0,z);return g;
 }
 label(text,color){
  const c=document.createElement("canvas");c.width=512;c.height=128;const x=c.getContext("2d");
  x.fillStyle="rgba(7,14,23,.82)";x.beginPath();x.roundRect(8,15,496,96,24);x.fill();x.strokeStyle="#"+color.toString(16).padStart(6,"0");x.lineWidth=4;x.stroke();
  x.fillStyle="#f1f5f9";x.font="bold 34px Arial";x.textAlign="center";x.textBaseline="middle";x.fillText(text,256,66,460);
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;const sp=new T.Sprite(new T.SpriteMaterial({map:tex,transparent:true,depthWrite:false}));sp.scale.set(13,3.25,1);return sp;
 }
 buildLandmarks(){
  for(const p of RR.CONFIG.poi){
   const g=new T.Group();g.position.set(p.x,0,p.z);this.city.add(g);
   const base=new T.Mesh(new T.CylinderGeometry(4.5,5,.25,28),new T.MeshStandardMaterial({color:p.color,metalness:.25,roughness:.5}));base.position.y=.12;g.add(base);
   const ring=new T.Mesh(new T.TorusGeometry(5.4,.11,8,42),new T.MeshBasicMaterial({color:p.color}));ring.rotation.x=Math.PI/2;ring.position.y=.28;g.add(ring);
   const pin=new T.Mesh(new T.CylinderGeometry(.13,.13,5,8),new T.MeshBasicMaterial({color:p.color,transparent:true,opacity:.5}));pin.position.y=3;g.add(pin);
   const orb=new T.Mesh(new T.SphereGeometry(.72,12,10),new T.MeshStandardMaterial({color:p.color,emissive:p.color,emissiveIntensity:.75}));orb.position.y=5.7;g.add(orb);
   const title=this.label(p.title,p.color);title.position.set(0,8.2,0);g.add(title);
   const bColor=["station","cityhall","bank","police","factory"].includes(p.type)?0x71818c:0x718b81;
   this.addBox(g,0,3.1,-8,17,6.2,12,bColor);this.addBox(g,0,6.35,-8,18,.4,13,0x313d48);
   this.addBox(g,0,1.35,-1.85,2.4,2.7,.25,0x283c4a);this.addBox(g,0,5.15,-1.8,13,.75,.3,p.color);
   for(const wx of [-5,5])this.addBox(g,wx,3.25,-1.78,3,2.5,.18,0x83aeb9,{roughness:.25,metalness:.1});
   if(p.type==="mine")for(let k=0;k<3;k++){this.addBox(g,-5+k*5,1.3,-17,1,2.6,1,0x4c4941);this.addBox(g,-5+k*5,2.7,-17,1.5,.25,1.5,0xd18d42);}
   if(p.type==="gas")for(let k=0;k<2;k++){this.addBox(g,-4+k*8,1.25,-19,1.6,2.5,1.4,0xe9e9df);this.addBox(g,-4+k*8,2.05,-18.25,1.1,.55,.08,0x283849);}
   if(p.type==="police"){this.addBox(g,0,9,-7,.6,6,.6,0x7394a6);this.addBox(g,0,12,-7,4,.3,1,0x75b8ff);}
   if(p.type==="homes")for(let i=0;i<3;i++){this.addBox(g,-12+i*12,2.7,12,9,5.4,8,0xc0ad8e);this.addBox(g,-12+i*12,5.7,12,10,.5,9,0x704e42);}
   this.poiObjects.push({data:p,group:g});
  }
  for(let i=0;i<9;i++)this.city.add(this.makeTree(RR.util.rnd(-45,45),RR.util.rnd(65,105),RR.util.rnd(.65,.9)));
 }
 buildStreetlights(){
  for(let x=-160;x<=160;x+=160)for(const z of [-160,0,160])for(const side of [-1,1]){
   const lx=x+side*7;this.addBox(this.city,lx,3.4,z,.16,6.8,.16,0x353d45);this.addBox(this.city,lx+side*.65,6.55,z,1.5,.14,.14,0x414a52);
   const bulb=new T.PointLight(0xffdca2,0,18,2);bulb.position.set(lx+side*1.1,6.25,z);this.city.add(bulb);this.lamps.push(bulb);
  }
 }
 buildGreenery(){
  for(let i=0;i<65;i++){const x=RR.util.rnd(-235,235),z=RR.util.rnd(-235,235);
   const roadDist=Math.min(...[-200,-160,-120,-80,-40,0,40,80,120,160,200].map(n=>Math.abs(x-n)),...[-200,-160,-120,-80,-40,0,40,80,120,160,200].map(n=>Math.abs(z-n)));
   if(roadDist<8||this.poiObjects.some(p=>RR.util.dist2(x,z,p.data.x,p.data.z)<35*35))continue;this.city.add(this.makeTree(x,z,RR.util.rnd(.55,1)));
  }
 }
 buildPedestrians(){
  const count=RR.CONFIG.quality.high.pedestrians,lanes=[-160,-80,0,80,160];
  for(let i=0;i<count;i++){
   const g=new T.Group(),shirt=[0x496b8b,0x8c5a51,0x637b61,0x8b8064,0x665f85][i%5];
   const torso=new T.Mesh(new T.CylinderGeometry(.25,.3,.85,7),this.mat(shirt));torso.position.y=1.05;torso.castShadow=true;g.add(torso);
   const head=new T.Mesh(new T.SphereGeometry(.22,8,7),this.mat(0xc99c7a));head.position.y=1.63;g.add(head);
   const legs=[];for(const side of [-1,1]){const leg=new T.Mesh(new T.CylinderGeometry(.09,.11,.62,6),this.mat(0x303b49));leg.position.set(side*.13,.37,0);g.add(leg);legs.push(leg);}
   const vertical=Math.random()>.5,lane=lanes[Math.floor(Math.random()*lanes.length)],side=Math.random()>.5?1:-1;
   const x=vertical?lane+side*7:RR.util.rnd(-205,205),z=vertical?RR.util.rnd(-205,205):lane+side*7;
   g.position.set(x,0,z);g.visible=i<RR.CONFIG.quality[this.game.settings.quality].pedestrians;this.city.add(g);
   this.pedestrians.push({root:g,legs,axis:vertical?'z':'x',dir:Math.random()>.5?1:-1,speed:RR.util.rnd(.5,1.05),phase:RR.util.rnd(0,6)});
  }
 }
 updatePedestrians(dt){
  for(const p of this.pedestrians){
   if(!p.root.visible)continue;
   if(p.axis==='z'){p.root.position.z+=p.dir*p.speed*dt;if(Math.abs(p.root.position.z)>220)p.dir*=-1;p.root.rotation.y=p.dir>0?Math.PI:0;}
   else{p.root.position.x+=p.dir*p.speed*dt;if(Math.abs(p.root.position.x)>220)p.dir*=-1;p.root.rotation.y=p.dir>0?-Math.PI/2:Math.PI/2;}
   p.phase+=dt*7;p.legs[0].rotation.x=Math.sin(p.phase)*.42;p.legs[1].rotation.x=-Math.sin(p.phase)*.42;
  }
 }
 buildRain(){
  const count=700;this.rainPositions=new Float32Array(count*3);
  for(let i=0;i<count;i++){this.rainPositions[i*3]=RR.util.rnd(-95,95);this.rainPositions[i*3+1]=RR.util.rnd(2,50);this.rainPositions[i*3+2]=RR.util.rnd(-95,95);}
  const geo=new T.BufferGeometry();geo.setAttribute("position",new T.BufferAttribute(this.rainPositions,3));
  this.raindrops=new T.Points(geo,new T.PointsMaterial({color:0x9bc7e8,size:.12,transparent:true,opacity:.65}));this.scene.add(this.raindrops);this.raindrops.visible=false;
 }
 buildInterior(){
  const g=new T.Group(),wall=this.mat(0xc8c8ba);
  const floor=new T.Mesh(new T.PlaneGeometry(22,18),this.mat(0x5e676a));floor.rotation.x=-Math.PI/2;g.add(floor);
  [[0,2.2,-9,22,4.4,.3],[0,2.2,9,22,4.4,.3],[-11,2.2,0,.3,4.4,18],[11,2.2,0,.3,4.4,18]].forEach(a=>{const m=new T.Mesh(new T.BoxGeometry(a[3],a[4],a[5]),wall);m.position.set(a[0],a[1],a[2]);g.add(m);});
  const ceiling=new T.Mesh(new T.PlaneGeometry(22,18),this.mat(0x59616a));ceiling.rotation.x=Math.PI/2;ceiling.position.y=4.4;g.add(ceiling);
  this.addBox(g,-6,.8,-5,4,1.6,1.5,0x72583e);this.addBox(g,-6,2,-5.7,2,.9,.16,0x1d303c);this.addBox(g,5,.55,5,5,1.1,2,0x3f6570);this.addBox(g,0,1.3,8.78,2.5,2.6,.18,0x75563b);
  const label=this.label("ВЫХОД",0xb9f45a);label.position.set(0,3.3,7.8);label.scale.set(4,1,1);g.add(label);
  this.minerSlots=[];for(let i=0;i<6;i++){const rack=this.addBox(g,-7+i*2.7,.6,-1,1.5,1.2,.9,0x242f3c);const led=this.addBox(g,-7+i*2.7,1.3,-.54,.8,.08,.08,0x8be65c);this.minerSlots.push({rack,led});rack.visible=false;led.visible=false;}
  return g;
 }
 updateMiningDisplay(){if(!this.minerSlots)return;const count=this.game.systems.state.mining.rigs;this.minerSlots.forEach((slot,i)=>{slot.rack.visible=i<count;slot.led.visible=i<count;});}
 setInterior(active){this.city.visible=!active;this.interior.visible=active;if(this.game.vehicles){[...this.game.vehicles.npc,...this.game.vehicles.owned,...this.game.vehicles.police].forEach(v=>v.root.visible=!active);}if(this.gpsLine)this.gpsLine.visible=!active&&!!this.game.systems.gpsTarget;if(this.gpsBeam)this.gpsBeam.visible=!active&&!!this.game.systems.gpsTarget;if(this.raindrops)this.raindrops.visible=!active&&this.weather==="rain";if(!active&&this.game.vehicles&&this.game.vehicles.applyQuality)this.game.vehicles.applyQuality();if(active){this.camera.position.set(0,1.7,4.5);this.camera.rotation.set(0,Math.PI,0);}else{this.camera.position.set(this.game.player.x,1.8,this.game.player.z);this.camera.rotation.set(0,this.game.player.yaw,0);}}
 setWeather(weather){
  this.weather=weather;this.raindrops.visible=weather==="rain"&&!this.game.player.interior;
  if(weather==="fog")this.scene.fog=new T.FogExp2(0x9aaab0,.009);
  else this.scene.fog=new T.Fog(weather==="rain"?0x738a9c:0x9ec5d9,60,RR.CONFIG.quality[this.game.settings.quality].view);
 }
 updateRain(dt){
  if(!this.raindrops.visible)return;const p=this.raindrops.geometry.attributes.position.array,px=this.game.player.x,pz=this.game.player.z;
  for(let i=0;i<p.length;i+=3){p[i+1]-=dt*32;if(p[i+1]<0){p[i]=px+RR.util.rnd(-65,65);p[i+1]=RR.util.rnd(28,52);p[i+2]=pz+RR.util.rnd(-65,65);}}
  this.raindrops.geometry.attributes.position.needsUpdate=true;
 }
 updateDay(hours){
  this.groundTime=hours;const t=hours/24*Math.PI*2-Math.PI/2,sunY=Math.sin(t),intensity=RR.util.clamp((sunY+.12)*1.6,.12,1.85);
  this.sun.position.set(Math.cos(t)*150,Math.max(9,sunY*170),Math.sin(t)*150);this.sun.intensity=intensity;this.ambient.intensity=.38+intensity*.65;
  const night=hours<6||hours>19;this.scene.background=new T.Color(night?0x111d32:(hours<8||hours>17?0xd39b79:0x9ec5d9));
  this.lamps.forEach(l=>l.intensity=night?1.7:0);if(this.weather==="clear")this.scene.fog.color.set(night?0x18263b:0x9ec5d9);
  if(this.game.vehicles)this.game.vehicles.setNight(night);
 }
 updateGPS(){
  const target=this.game.systems.gpsTarget;if(!target){this.gpsLine.visible=false;this.gpsBeam.visible=false;return;}
  const p=this.game.player,THREE=T;this.gpsLine.visible=true;
  this.gpsLine.geometry.dispose();this.gpsLine.geometry=new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(p.x,.35,p.z),new THREE.Vector3(target.x,.35,target.z)]);this.gpsLine.computeLineDistances();
  this.gpsBeam.visible=true;this.gpsBeam.position.set(target.x,18,target.z);this.gpsBeam.scale.set(1,36,1);
 }
 locationName(x,z){
  let nearest=null,best=Infinity;for(const p of RR.CONFIG.poi){const d=RR.util.dist2(x,z,p.x,p.z);if(d<best){best=d;nearest=p;}}
  if(nearest&&best<55*55)return nearest.district+" · "+nearest.title;
  if(x>75&&z>75)return "Жилой квартал";if(x<-75&&z<-75)return "Промышленный район";if(x>75&&z<-45)return "Автозона";if(x<-75&&z>75)return "Опасный район";return "Городская улица";
 }
 applyQuality(){
  if(!this.renderer)return;const q=RR.CONFIG.quality[this.game.settings.quality]||RR.CONFIG.quality.medium;
  this.renderer.setPixelRatio(Math.min(devicePixelRatio||1,q.pixelRatio));this.renderer.shadowMap.enabled=q.shadows;
  if(this.scene.fog&&this.scene.fog.isFog)this.scene.fog.far=q.view;
  this.pedestrians.forEach((p,i)=>p.root.visible=i<q.pedestrians);
 }
 resize(){if(!this.renderer)return;this.camera.aspect=innerWidth/innerHeight;this.camera.updateProjectionMatrix();this.renderer.setSize(innerWidth,innerHeight);this.applyQuality();}
 render(){if(this.renderer)this.renderer.render(this.scene,this.camera);}
}
RR.World=World;
})();
