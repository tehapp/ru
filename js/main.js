(function(){
const RR=window.RR;
class Game{
 constructor(){
  this.player={x:0,z:12,y:0,yaw:0,pitch:0,lookYaw:0,interior:false,jumpY:0,jumpV:0};
  this.input={moveX:0,moveY:0,lookX:0,lookY:0,nitro:false,jump:false,keys:{forward:false,back:false,left:false,right:false}};
  this.running=false;this.lastFrame=0;this.nearbyPOI=null;this.pulseCooldown=0;this.launchSkin=0;
  this.ui=new RR.UI(this);this.systems=new RR.Systems(this);
  this.settings={quality:"medium",...this.systems.state.settings};
  this.world=new RR.World(this);this.vehicles=null;window.addEventListener("pagehide",()=>this.systems.save());window.addEventListener("beforeunload",()=>this.systems.save());
 }
 applyQuality(){if(this.world&&this.world.applyQuality)this.world.applyQuality();if(this.vehicles&&this.vehicles.applyQuality)this.vehicles.applyQuality();}
 boot(){
  this.ui.init();
  try{
   this.world.init(document.getElementById("world"));
   this.vehicles=new RR.Vehicles(this,this.world);this.vehicles.initTraffic();this.applyQuality();
   this.systems.state.cars.forEach((c,i)=>{const v=this.vehicles.spawnOwned(c.model,c);v.root.position.set(145+i*4,0,-94);});
   document.getElementById("loading-screen").classList.add("hidden");document.getElementById("launcher").classList.remove("hidden");
   this.animate(0);
  }catch(e){document.getElementById("fatal-message").textContent="Ошибка графического движка: "+e.message;document.getElementById("fatal-screen").classList.remove("hidden");}
 }
 startWorld(){
  if(this.running)return;this.running=true;
  this.player.x=this.systems.state.player.x??RR.CONFIG.playerStart.x;this.player.z=this.systems.state.player.z??RR.CONFIG.playerStart.z;this.player.yaw=this.systems.state.player.yaw??0;
  this.world.camera.position.set(this.player.x,1.65,this.player.z);this.world.updateDay(this.systems.hour);this.world.updateMiningDisplay();
  this.systems.state.cars.forEach((c,i)=>{const v=this.vehicles.owned[i];if(v)v.root.position.set(145+i*4,0,-94);});
  this.ui.toast("Найди зелёную метку у вокзала");
 }
 animate(time){
  requestAnimationFrame(t=>this.animate(t));const dt=Math.min(.05,(time-(this.lastFrame||time))/1000||0);this.lastFrame=time;
  if(!this.world||!this.world.renderer)return;if(this.running)this.update(dt);else this.world.render();
 }
 update(dt){
  this.applyKeyboard();this.updateLook();
  if(this.player.interior){this.world.camera.position.set(0,1.7,4.5);this.world.camera.rotation.set(0,this.player.yaw,0,"YXZ");}
  else if(!this.vehicles.driving)this.updatePlayer(dt);
  this.vehicles.update(dt);this.systems.update(dt);this.world.updateDay(this.systems.hour);
  this.world.updateRain(dt);if(this.world.updatePedestrians)this.world.updatePedestrians(dt);
  this.world.updateGPS();this.world.camera.fov=RR.util.lerp(this.world.camera.fov,this.vehicles.driving?68:74,.08);this.world.camera.updateProjectionMatrix();
  if(this.vehicles.driving)this.vehicles.cameraPose(this.world.camera);else if(!this.player.interior)this.vehicles.cameraPose(this.world.camera);
  this.updateNearby();if(this.pulseCooldown>0)this.pulseCooldown=Math.max(0,this.pulseCooldown-dt);
  this.ui.updateHUD();this.world.render();
 }
 applyKeyboard(){
  const k=this.input.keys;
  if(k.forward){this.input.moveY=-1;this.input._joyY=false;}else if(k.back){this.input.moveY=1;this.input._joyY=false;}else if(!this.input._joyY)this.input.moveY=0;
  if(k.left){this.input.moveX=-1;this.input._joyX=false;}else if(k.right){this.input.moveX=1;this.input._joyX=false;}else if(!this.input._joyX)this.input.moveX=0;
 }
 updateLook(){
  const dx=this.input.lookX,dy=this.input.lookY;
  if(dx||dy){if(this.vehicles.driving)this.player.lookYaw-=dx*.0032;else this.player.yaw-=dx*.0032;this.player.pitch=RR.util.clamp(this.player.pitch-dy*.0025,-.85,.85);this.input.lookX=0;this.input.lookY=0;}
  if(!this.player.interior&&!this.vehicles.driving)this.world.camera.rotation.set(this.player.pitch,this.player.yaw,0,"YXZ");
 }
 updatePlayer(dt){
  const inp=this.input;if(inp.jump&&this.player.jumpY===0)this.player.jumpV=5.3;
  this.player.jumpV-=15*dt;this.player.jumpY=Math.max(0,this.player.jumpY+this.player.jumpV*dt);if(this.player.jumpY===0)this.player.jumpV=0;
  const fx=-Math.sin(this.player.yaw),fz=-Math.cos(this.player.yaw),sx=Math.cos(this.player.yaw),sz=-Math.sin(this.player.yaw),speed=6.4;
  this.player.x+=(fx*(-inp.moveY)+sx*inp.moveX)*speed*dt;this.player.z+=(fz*(-inp.moveY)+sz*inp.moveX)*speed*dt;
  this.player.x=RR.util.clamp(this.player.x,-245,245);this.player.z=RR.util.clamp(this.player.z,-245,245);this.player.y=1.65+this.player.jumpY;
 }
 updateNearby(){
  if(this.player.interior){this.nearbyPOI=null;return;}
  let closest=null,best=Infinity;RR.CONFIG.poi.forEach(p=>{const d=RR.util.dist2(this.player.x,this.player.z,p.x,p.z);if(d<best){best=d;closest=p;}});
  this.nearbyPOI=best<26*26?closest:null;
 }
 tryInteract(){
  if(this.player.interior){this.ui.openPanel("mining");return;}
  if(this.nearbyPOI){this.ui.openInteraction(this.nearbyPOI);return;}
  this.ui.toast("Поблизости нет доступных действий");
 }
 firePulse(){
  if(this.vehicles.driving||this.player.interior)return;
  if(this.pulseCooldown>0)return;this.pulseCooldown=1.5;
  // Абстрактный световой импульс для аркадного RP-эффекта, без реалистичного оружия.
  const THREE=window.THREE,dir=new THREE.Vector3(0,0,-1).applyEuler(this.world.camera.rotation),start=this.world.camera.position.clone(),end=start.clone().add(dir.multiplyScalar(13));
  const mat=new THREE.LineBasicMaterial({color:0xb9f45a,transparent:true,opacity:.9}),line=new THREE.Line(new THREE.BufferGeometry().setFromPoints([start,end]),mat);
  this.world.scene.add(line);setTimeout(()=>{this.world.scene.remove(line);line.geometry.dispose();mat.dispose();},180);
  this.ui.toast("Импульс отправлен");this.systems.addWanted(1,"Нарушение общественного порядка");
 }
}
RR.Game=Game;
RR.boot=function(){try{const g=new Game();window.ROSSIYA_RP=g;g.boot();}catch(e){document.getElementById("fatal-message").textContent=e.message;document.getElementById("fatal-screen").classList.remove("hidden");}};
})();
