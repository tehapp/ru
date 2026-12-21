(function(){
const RR=window.RR,T=window.THREE;
class Vehicles{
 constructor(game,world){this.game=game;this.world=world;this.npc=[];this.owned=[];this.playerCar=null;this.driving=false;this.speed=0;this.steer=0;this.night=false;this.police=[];this.path=[[-160,-160],[160,-160],[160,160],[-160,160]];}
 createModel(spec,opts={}){
  const THREE=T,root=new THREE.Group(),paint=opts.color??opts.paint??spec.color;
  const bodyMat=new THREE.MeshStandardMaterial({color:paint,metalness:.56,roughness:.32}),dark=new THREE.MeshStandardMaterial({color:0x17212b,metalness:.25,roughness:.35});
  const glass=new THREE.MeshStandardMaterial({color:0x527887,metalness:.2,roughness:.22,transparent:true,opacity:.78}),chrome=new THREE.MeshStandardMaterial({color:0xaab5ba,metalness:.82,roughness:.22});
  const box=(parent,x,y,z,w,h,d,mat)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;};
  const L=spec.length,W=spec.width;box(root,0,.62,0,W,.72,L,bodyMat);box(root,0,1,-L*.26,W*.94,.22,L*.42,bodyMat);
  if(["suv","van","truck"].includes(spec.shape)){
   box(root,0,1.55,.14,W*.86,1.08,L*.47,bodyMat);box(root,0,1.58,-L*.11,W*.88,.82,L*.27,glass);box(root,0,2.08,.14,W*.88,.13,L*.46,dark);
   if(spec.shape==="truck"){box(root,0,1.8,-L*.28,W*.92,1.8,L*.32,bodyMat);box(root,0,2.1,-L*.28,W*.9,1.1,L*.26,glass);}
  }else{
   const ch=spec.shape==="sport"?.67:.82,cl=L*.42;box(root,0,1.1,-.02,W*.84,ch,cl,bodyMat);box(root,0,1.14,-.07,W*.78,ch*.76,cl*.86,glass);box(root,0,1.56,-.02,W*.84,.12,cl,dark);
   box(root,0,.95,L*.28,W*.82,.28,L*.16,bodyMat);
  }
  box(root,0,.42,-L/2-.09,W*.92,.2,.22,chrome);box(root,0,.64,-L/2-.115,W*.43,.24,.055,dark);
  for(const side of [-1,1]){
   box(root,side*W*.34,.78,-L/2-.13,.34,.2,.08,new THREE.MeshStandardMaterial({color:0xe7f4e3,emissive:0xd9edcf,emissiveIntensity:.35}));
   box(root,side*W*.34,.76,L/2+.11,.3,.22,.07,new THREE.MeshStandardMaterial({color:0x9d2933,emissive:0x5a1017,emissiveIntensity:.3}));
   box(root,side*W*.51,1.12,-.48,.16,.17,.35,bodyMat);box(root,side*W*.48,.86,.05,.06,.08,.25,chrome);
  }
  const wheels=[],wheelbase=spec.shape==="truck"?L*.31:L*.34;
  for(const z of [-wheelbase,wheelbase])for(const side of [-1,1]){
   const wg=new THREE.Group();wg.position.set(side*(W/2+.02),.39,z);
   const radius=spec.shape==="truck"?.48:.37,tire=new THREE.Mesh(new THREE.CylinderGeometry(radius,radius,.24,16),dark);tire.rotation.z=Math.PI/2;tire.castShadow=true;wg.add(tire);
   const hub=new THREE.Mesh(new THREE.CylinderGeometry(.19,.19,.255,12),chrome);hub.rotation.z=Math.PI/2;wg.add(hub);root.add(wg);wheels.push(wg);
  }
  box(root,0,1.02,-.58,W*.8,.3,.75,dark);box(root,0,1.19,-.65,.9,.06,.12,new THREE.MeshBasicMaterial({color:0x8cdd93}));
  const steering=new THREE.Group();steering.position.set(.46,1.12,-.43);
  steering.add(new THREE.Mesh(new THREE.TorusGeometry(.3,.045,8,24),dark));box(steering,0,0,0,.05,.52,.06,chrome);box(steering,0,0,0,.48,.05,.06,chrome);root.add(steering);
  const hood=box(root,0,.86,-L*.39,W*.76,.16,L*.24,bodyMat),headLights=[];
  for(const side of [-1,1]){
   const light=new THREE.SpotLight(0xf4f5dc,0,42,Math.PI/6,.45,1.5);light.position.set(side*W*.32,.8,-L*.52);
   const target=new THREE.Object3D();target.position.set(side*W*.32,.25,-L*.52-18);root.add(target);light.target=target;root.add(light);headLights.push(light);
  }
  let siren=null;if(opts.police){
   box(root,0,2.1,-.02,1.25,.17,.42,0x1b2b3e);const red=box(root,-.43,2.2,-.02,.37,.16,.3,0xe94255),blue=box(root,.43,2.2,-.02,.37,.16,.3,0x398bff);siren={red,blue};
  }
  const v={root,spec,wheels,steering,headLights,siren,hood,opts,fuel:opts.fuel??spec.fuel,hp:opts.hp??100,mileage:opts.mileage??0,tune:opts.tune??0,nitro:opts.nitro??false,paint, speed:0,owned:!!opts.owned,id:opts.id||RR.util.uid(),model:spec.id};
  root.userData.vehicle=v;return v;
 }
 initTraffic(){
  const q=RR.CONFIG.quality[this.game.settings.quality],specs=RR.CONFIG.vehicles;
  for(let i=0;i<RR.CONFIG.quality.high.traffic;i++){
   const v=this.createModel(specs[i%4],{color:[0x657c91,0xaaa18d,0x7d8f81,0x6e7787][i%4]});
   v.pathIndex=i%4;v.progress=i*13;v.lane=i%2?4:-4;v.root.position.set(this.path[v.pathIndex][0],0,this.path[v.pathIndex][1]);v.root.visible=i<q.traffic;this.world.scene.add(v.root);this.npc.push(v);
  }
 }
 spawnOwned(modelId,opts={}){
  const spec=RR.CONFIG.vehicles.find(v=>v.id===modelId)||RR.CONFIG.vehicles[0],v=this.createModel(spec,{...opts,owned:true});
  v.root.position.set(this.game.player.x+Math.sin(this.game.player.yaw)*5,0,this.game.player.z-Math.cos(this.game.player.yaw)*5);v.root.rotation.y=this.game.player.yaw;
  this.world.scene.add(v.root);this.owned.push(v);this.playerCar=v;return v;
 }
 getNearbyCar(){
  let best=null,dist=Infinity;
  for(const v of [...this.owned,...this.npc]){const d=RR.util.dist2(this.game.player.x,this.game.player.z,v.root.position.x,v.root.position.z);if(d<dist){dist=d;best=v;}}
  return dist<25?best:null;
 }
 enterExit(){
  if(this.driving){this.exitVehicle();return true;}const car=this.getNearbyCar();
  if(!car){this.game.ui.toast("Рядом нет автомобиля");return false;}if(!car.owned){this.game.ui.toast("Этот автомобиль вам не принадлежит");return false;}
  this.playerCar=car;this.driving=true;this.speed=0;this.game.ui.toast("Вы сели за руль: "+car.spec.name);return true;
 }
 exitVehicle(){
  if(!this.driving||!this.playerCar)return;const v=this.playerCar,a=v.root.rotation.y;
  this.game.player.x=v.root.position.x+Math.sin(a)*3;this.game.player.z=v.root.position.z-Math.cos(a)*3;this.game.player.yaw=a+(this.game.player.lookYaw||0);this.game.player.lookYaw=0;
  this.driving=false;this.speed=0;this.game.ui.toast("Вы вышли из автомобиля");
 }
 setNight(night){this.night=night;[...this.owned,...this.npc,...this.police].forEach(v=>v.headLights.forEach(l=>l.intensity=night?2.2:0));}
 updateNPC(v,dt){
  const a=this.path[v.pathIndex],b=this.path[(v.pathIndex+1)%this.path.length],dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz)||1,dirx=dx/len,dirz=dz/len;
  let speed=10;if(RR.util.dist2(v.root.position.x,v.root.position.z,this.game.player.x,this.game.player.z)<110)speed=4.5;
  v.progress+=speed*dt;const t=Math.min(1,v.progress/len);
  v.root.position.set(a[0]+dx*t-dirz*v.lane,0,a[1]+dz*t+dirx*v.lane);v.root.rotation.y=Math.atan2(-dirx,-dirz);v.wheels.forEach(w=>w.rotation.x+=dt*speed*1.8);
  if(t>=1){v.pathIndex=(v.pathIndex+1)%this.path.length;v.progress=0;}
  if(this.driving&&this.playerCar&&RR.util.dist2(v.root.position.x,v.root.position.z,this.playerCar.root.position.x,this.playerCar.root.position.z)<8){this.playerCar.hp=Math.max(0,this.playerCar.hp-dt*1.1);if(!v.hitWanted){this.game.systems.addWanted(1,"ДТП");v.hitWanted=true;}}
 }
 updatePolice(dt){
  const wanted=this.game.systems.state.player.wanted;if(wanted<=0){this.police.forEach(v=>this.world.scene.remove(v.root));this.police=[];return;}
  if(!this.police.length){const spec=RR.CONFIG.vehicles.find(v=>v.id==="vesta"),p=this.createModel(spec,{police:true,color:0x263c58});p.root.position.set(this.game.player.x+28,0,this.game.player.z+22);this.world.scene.add(p.root);this.police.push(p);}
  const target=this.driving&&this.playerCar?this.playerCar.root.position:this.game.player;
  this.police.forEach(v=>{
   const dx=target.x-v.root.position.x,dz=target.z-v.root.position.z,d=Math.hypot(dx,dz)||1,pace=d>18?17:10;
   v.root.position.x+=dx/d*pace*dt;v.root.position.z+=dz/d*pace*dt;v.root.rotation.y=Math.atan2(-dx,-dz);
   if(v.siren){const flash=Math.sin(performance.now()*.018)>0;v.siren.red.material.color.set(flash?0xff3049:0x6c2430);v.siren.blue.material.color.set(flash?0x244e8e:0x3d8cff);}
   if(d<4.2)this.game.systems.policeCatch();
  });
 }
 applyQuality(){const count=RR.CONFIG.quality[this.game.settings.quality].traffic;this.npc.forEach((v,i)=>v.root.visible=i<count);}
 update(dt){
  this.npc.forEach(v=>{if(v.root.visible)this.updateNPC(v,dt);});this.updatePolice(dt);
  if(this.driving&&this.playerCar){
   const v=this.playerCar,inp=this.game.input,limit=v.spec.speed*(1+v.tune*.12),boost=inp.nitro&&v.nitro?1.65:1;
   const hasFuel=v.fuel>0;
   let accel=0;
   if(hasFuel){
    if(inp.moveY<-.08)accel=1;
    else if(inp.moveY>.08)accel=-.65;
   }else{
    if(!v.fuelWarned){this.game.ui.toast("Закончился бензин");v.fuelWarned=true;}
   }
   this.speed=RR.util.clamp(this.speed+accel*(v.spec.accel||10)*dt*4,-12,limit*boost/3.6);
   if(accel===0)this.speed*=Math.pow(hasFuel?.985:.975,dt*60);
   this.steer=RR.util.lerp(this.steer,inp.moveX,.12);v.root.rotation.y-=this.steer*this.speed*.012*dt*5;
   v.root.position.x+=-Math.sin(v.root.rotation.y)*this.speed*dt;v.root.position.z+=-Math.cos(v.root.rotation.y)*this.speed*dt;
   this.game.player.x=v.root.position.x;this.game.player.z=v.root.position.z;this.game.player.yaw=v.root.rotation.y;
   v.wheels.forEach(w=>w.rotation.x+=this.speed*dt*.8);v.steering.rotation.z=-this.steer*.7;v.mileage+=Math.abs(this.speed*dt)/1000;
   if(Math.abs(this.speed)>1&&v.fuel>0){const previousFuel=v.fuel;v.fuel=Math.max(0,v.fuel-Math.abs(this.speed)*dt*.00045);if(previousFuel>0&&v.fuel<=0&&!v.fuelWarned){this.game.ui.toast("Закончился бензин");v.fuelWarned=true;}}
   if(this.game.systems.state.player.wanted===0&&Math.abs(this.speed)*3.6>105)this.game.systems.addWanted(1,"Превышение скорости");
   v.root.position.x=RR.util.clamp(v.root.position.x,-245,245);v.root.position.z=RR.util.clamp(v.root.position.z,-245,245);
   if(v.hp<=0)this.speed=0;
  }
 }
 cameraPose(camera){
  if(this.driving&&this.playerCar){
   const v=this.playerCar,p=v.root.position,a=v.root.rotation.y,off=new T.Vector3(0,1.48,-.12).applyAxisAngle(new T.Vector3(0,1,0),a);
   camera.position.set(p.x+off.x,p.y+off.y,p.z+off.z);camera.rotation.set(this.game.player.pitch||0,a+(this.game.player.lookYaw||0),0,"YXZ");
  }else{camera.position.set(this.game.player.x,this.game.player.y,this.game.player.z);camera.rotation.set(this.game.player.pitch||0,this.game.player.yaw,0,"YXZ");}
 }
 storeOwned(){return this.owned.map(v=>({id:v.id,model:v.model,fuel:v.fuel,hp:v.hp,mileage:v.mileage,tune:v.tune,nitro:v.nitro,paint:v.paint}));}
 spawnAtParking(){
  if(!this.owned.length){this.game.ui.toast("У вас пока нет личного автомобиля");return;}
  const v=this.playerCar||this.owned[0];v.root.position.set(145,0,-94);v.root.rotation.y=Math.PI/2;this.speed=0;
  this.game.player.x=145;this.game.player.z=-94;this.game.player.yaw=Math.PI/2;this.game.ui.toast("Автомобиль доставлен на парковку");
 }
}
RR.Vehicles=Vehicles;
})();
