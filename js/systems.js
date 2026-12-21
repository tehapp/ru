(function(){
const RR=window.RR;
class Systems{
 constructor(game){this.game=game;this.gpsTarget=null;this.hour=12;this.weather="clear";this.lastTick=Date.now();this.radio=false;this.radioTimer=null;this.state=this.load();}
 fresh(){return{
  version:RR.CONFIG.version,server:"Москва",settings:{quality:"medium"},
  player:{name:"Alex_Romanov",skin:0,money:25000,bank:0,level:1,exp:0,rep:0,health:100,hunger:100,wanted:0,passport:false,license:false,home:null,businesses:[],coins:0},
  cars:[],properties:[],businesses:[],businessCash:{},mining:{rigs:0,gpus:0,coolant:0,rate:0},
  inventory:[{id:"medkit",count:2},{id:"toolkit",count:1}],job:null,questIndex:0,
  taxes:{home:0,business:0,car:0},promoUsed:false,totalPlay:0
 };}
 load(){try{const raw=localStorage.getItem(RR.CONFIG.storageKey);if(!raw)return this.fresh();const old=JSON.parse(raw),f=this.fresh();return {...f,...old,player:{...f.player,...old.player},mining:{...f.mining,...old.mining},taxes:{...f.taxes,...old.taxes}};}catch(e){return this.fresh();}}
 save(){
  try{this.state.cars=this.game.vehicles?this.game.vehicles.storeOwned():this.state.cars;this.state.settings=this.game.settings;
   this.state.player.x=this.game.player.x;this.state.player.z=this.game.player.z;this.state.player.yaw=this.game.player.yaw;
   localStorage.setItem(RR.CONFIG.storageKey,JSON.stringify(this.state));
  }catch(e){this.game.ui.toast("Не удалось сохранить данные браузера");}
 }
 exportSave(){this.save();return "ROSSIYA-RP-1."+btoa(unescape(encodeURIComponent(JSON.stringify(this.state))));}
 importSave(code){
  try{if(!code.startsWith("ROSSIYA-RP-1."))throw Error("Неверный формат");const d=JSON.parse(decodeURIComponent(escape(atob(code.slice(13)))));
   if(!d.player||!Array.isArray(d.cars))throw Error("Сохранение повреждено");localStorage.setItem(RR.CONFIG.storageKey,JSON.stringify(d));this.state=this.load();return true;
  }catch(e){this.game.ui.toast("Импорт не выполнен: "+e.message);return false;}
 }
 start(data){
  const name=(data.name||"").trim();if(!/^[A-Za-zА-Яа-яЁё]{2,16}_[A-Za-zА-Яа-яЁё]{2,16}$/.test(name))throw Error("Ник должен быть в формате Имя_Фамилия (2–16 букв с каждой стороны).");
  this.state.player.name=name;this.state.player.skin=data.skin||0;this.state.server=data.server||"Москва";this.game.settings.quality=data.quality||"medium";
  this.game.player.x=this.state.player.x??RR.CONFIG.playerStart.x;this.game.player.z=this.state.player.z??RR.CONFIG.playerStart.z;this.game.player.yaw=this.state.player.yaw??0;this.save();
 }
 addMoney(n,reason=""){this.state.player.money=Math.max(0,this.state.player.money+n);if(n>0)this.game.ui.toast("+"+RR.util.money(n)+(reason?" · "+reason:""));this.save();}
 spend(n,reason=""){n=Math.floor(Number(n)||0);if(n<0||this.state.player.money<n){this.game.ui.toast("Недостаточно средств");return false;}this.state.player.money-=n;if(reason)this.game.ui.toast("Оплата: "+reason+" · "+RR.util.money(n));this.save();return true;}
 addItem(id,count=1){const it=this.state.inventory.find(x=>x.id===id);if(it)it.count+=count;else this.state.inventory.push({id,count});this.save();}

 useItem(id){
  if(id==="medkit"){
   if(!this.removeItem("medkit",1)){this.game.ui.toast("Аптечки нет в инвентаре");return false;}
   const p=this.state.player;
   p.health=Math.min(100,(p.health||0)+40);
   p.hunger=Math.min(100,(p.hunger||0)+20);
   this.game.ui.toast("Аптечка использована: +40 HP, +20 сытости");
   this.save();return true;
  }
  if(id==="toolkit"){
   const px=this.game.player.x,pz=this.game.player.z;
   let nearest=null,best=Infinity;
   for(const car of this.game.vehicles.owned){
    const d=RR.util.dist2(px,pz,car.root.position.x,car.root.position.z);
    if(d<best){best=d;nearest=car;}
   }
   if(!nearest||best>12*12){this.game.ui.toast("Личная машина должна быть рядом");return false;}
   if(nearest.hp>=100){this.game.ui.toast("Ближайшая личная машина исправна");return false;}
   if(!this.removeItem("toolkit",1)){this.game.ui.toast("Набора инструментов нет в инвентаре");return false;}
   nearest.hp=Math.min(100,nearest.hp+50);
   this.game.ui.toast("Машина отремонтирована: +50 HP");
   this.save();return true;
  }
  this.game.ui.toast("Этот предмет нельзя использовать");
  return false;
 }
 removeItem(id,count=1){const it=this.state.inventory.find(x=>x.id===id);if(!it||it.count<count)return false;it.count-=count;if(it.count<=0)this.state.inventory=this.state.inventory.filter(x=>x!==it);this.save();return true;}
 countItem(id){return this.state.inventory.find(x=>x.id===id)?.count||0;}
 inventoryWeight(){return this.state.inventory.reduce((sum,i)=>sum+i.count*(RR.CONFIG.items.find(x=>x.id===i.id)?.weight||1),0);}
 addWanted(level=1,reason="Нарушение"){const p=this.state.player;p.wanted=Math.min(6,p.wanted+level);this.game.ui.chat("Система",`Получен розыск: ${reason}. Уровень ${p.wanted}/6 ★`,"alert");this.save();}
 reduceWanted(n=1){this.state.player.wanted=Math.max(0,this.state.player.wanted-n);this.save();}
 policeCatch(){
  const p=this.state.player;if(!p.wanted)return;const fine=p.wanted*3200,paid=Math.min(fine,p.money);p.money-=paid;p.wanted=0;
  if(this.game.vehicles.driving)this.game.vehicles.exitVehicle();this.game.player.x=-165;this.game.player.z=135;
  this.game.ui.chat("Полиция",`Вы задержаны. Штраф: ${RR.util.money(fine)}.`,"alert");this.game.ui.toast("Вы доставлены в участок");this.save();
 }
 update(dt){
  const now=Date.now(),delta=Math.min(60,(now-this.lastTick)/1000);this.lastTick=now;this.hour=(this.hour+dt*.035)%24;
  const m=this.state.mining,p=this.state.player;
  if(m.rigs>0&&m.gpus>0){p.coins+=delta*m.rigs*m.gpus*.000018;m.rate=m.rigs*m.gpus*.000018*3600;}
  this.state.businesses.forEach(id=>{const b=RR.CONFIG.businesses.find(x=>x.id===id);if(b)this.state.businessCash[id]=(this.state.businessCash[id]||0)+b.income*delta/3600;});
  if(p.deposit)p.bank+=p.deposit*delta*.0000056;
  p.hunger=Math.max(0,p.hunger-dt*.045);if(p.hunger<=0)p.health=Math.max(20,p.health-dt*.15);
  if(this.state.job)this.state.job.elapsed+=dt;
  if(now-(this._lastSave||0)>12000){this._lastSave=now;this.save();}
 }
 questProgress(action){
  const q=RR.CONFIG.questSteps[this.state.questIndex];if(q&&q.action===action){this.addMoney(q.reward,"награда за задание");this.state.player.exp+=120;this.state.player.rep+=2;this.state.questIndex++;this.game.ui.chat("Квест",`Задание выполнено: ${q.title}. Следующий этап открыт.`,"system");this.save();return true;}return false;
 }
 currentQuest(){return RR.CONFIG.questSteps[this.state.questIndex]||null;}
 buyHome(id){
  const h=RR.CONFIG.homes.find(x=>x.id===id);if(!h)return false;if(this.state.player.home){this.game.ui.toast("У вас уже есть недвижимость");return false;}
  if(!this.spend(h.price,"покупка недвижимости"))return false;this.state.player.home=id;this.state.properties=[id];this.questProgress("home");this.save();return true;
 }
 buyBusiness(id){
  const b=RR.CONFIG.businesses.find(x=>x.id===id);if(!b)return false;if(this.state.businesses.includes(id))return false;
  if(!this.spend(b.price,"покупка бизнеса"))return false;this.state.businesses.push(id);this.state.businessCash[id]=0;this.state.player.businesses=this.state.businesses.slice();this.questProgress("enterprise");this.save();return true;
 }

 withdrawBusiness(id){
  if(!this.state.businesses.includes(id)){this.game.ui.toast("Бизнес вам не принадлежит");return;}
  const amount=Math.floor(this.state.businessCash[id]||0);if(amount<=0){this.game.ui.toast("Касса пока пуста");return;}
  this.state.businessCash[id]=0;this.state.player.money+=amount;this.game.ui.toast("Снято из кассы: "+RR.util.money(amount));this.save();
 }
 buyCar(id){
  const v=RR.CONFIG.vehicles.find(x=>x.id===id);if(!v)return false;if(this.state.cars.length>=5){this.game.ui.toast("В гараже максимум 5 автомобилей");return false;}
  if(!this.spend(v.price,"покупка "+v.name))return false;const c={id:RR.util.uid(),model:id,fuel:v.fuel,hp:100,mileage:0,tune:0,nitro:false,paint:v.color};
  this.state.cars.push(c);this.game.vehicles.spawnOwned(id,c);this.questProgress("car");this.save();return true;
 }
 startJob(type){
  if(this.state.job){this.game.ui.toast("Сначала заверши текущую смену");return;}
  const names={mine:"Шахтёр",factory:"Рабочий завода",taxi:"Таксист",trucker:"Дальнобойщик",cash:"Инкассатор"};
  this.state.job={type,name:names[type]||"Работа",elapsed:0,target:28,started:Date.now()};this.game.ui.toast("Смена началась: "+this.state.job.name);this.save();
 }
 finishJob(){
  const j=this.state.job;if(!j){this.game.ui.toast("Сначала устройтесь на работу");return;}if(j.elapsed<j.target){this.game.ui.toast("Смена ещё идёт · "+Math.ceil(j.target-j.elapsed)+" сек.");return;}
  const reward={mine:4200,factory:3600,taxi:4800,trucker:7600,cash:6500}[j.type]||2500;
  if(j.type==="mine"){this.addItem("ore",2+Math.floor(Math.random()*3));if(Math.random()>.68)this.addItem("crystal",1);}
  if(j.type==="factory"){this.addItem("scrap",3);this.addItem("coal",2);}if(j.type==="trucker")this.state.player.exp+=60;
  this.state.job=null;this.addMoney(reward,"зарплата");this.save();
 }
 buyGPU(){if(!this.spend(65000,"видеокарта"))return false;this.state.mining.gpus++;this.addItem("gpu",1);this.save();return true;}
 buyCoolant(){if(!this.spend(1800,"охлаждающая жидкость"))return false;this.state.mining.coolant++;this.addItem("coolant",1);return true;}
 installRig(){
  const m=this.state.mining;if(m.rigs>=6){this.game.ui.toast("Максимум 6 ферм");return false;}
  if(m.gpus<=m.rigs||m.coolant<1){this.game.ui.toast("Нужны свободная видеокарта и охлаждающая жидкость");return false;}
  m.coolant--;this.removeItem("coolant",1);m.rigs++;if(this.game.world.updateMiningDisplay)this.game.world.updateMiningDisplay();if(m.rigs===1)this.questProgress("enterprise");this.save();return true;
 }
 mineCoins(){
  const c=this.state.player.coins;if(c<.001){this.game.ui.toast("Пока накоплено слишком мало РП-Коинов");return;}
  const amount=Math.floor(c*10000)/10000;this.state.player.coins-=amount;this.state.player.money+=amount*95000;this.game.ui.toast("Обменяно "+amount.toFixed(4)+" РП-Коин");this.save();
 }
 tuneCar(stage){
  const v=this.game.vehicles.playerCar;if(!v||!v.owned){this.game.ui.toast("Сначала выбери личный автомобиль");return;}
  const cost=[0,18000,55000,125000][stage]||0;if(stage<=v.tune){this.game.ui.toast("Этот уровень уже установлен");return;}
  if(!this.spend(cost,"тюнинг Stage "+stage))return;v.tune=stage;this.save();this.game.ui.toast("Установлен Stage "+stage);
 }
 setCarColor(color){
  const v=this.game.vehicles.playerCar;if(!v||!v.owned){this.game.ui.toast("Личный автомобиль не выбран");return;}
  const n=parseInt(color.replace("#",""),16);v.paint=n;v.root.traverse(o=>{if(o.isMesh&&o.material?.metalness>.4&&o.material.color)o.material.color.setHex(n);});this.save();
 }
 refuel(){
  const v=this.game.vehicles.playerCar;if(!v){this.game.ui.toast("Выбери автомобиль");return;}const missing=v.spec.fuel-v.fuel,cost=Math.ceil(missing*65);
  if(missing<1){this.game.ui.toast("Бак уже полный");return;}if(!this.spend(cost,"заправка"))return;v.fuel=v.spec.fuel;this.save();
 }
 repairCar(){
  const v=this.game.vehicles.playerCar;if(!v){this.game.ui.toast("Выбери автомобиль");return;}const cost=Math.ceil((100-v.hp)*250);
  if(!cost){this.game.ui.toast("Автомобиль исправен");return;}if(!this.spend(cost,"ремонт"))return;v.hp=100;this.save();
 }
 payTaxes(){
  const p=this.state.player,home=p.home?1200:0,car=this.state.cars.length*450,biz=this.state.businesses.reduce((s,id)=>s+(RR.CONFIG.businesses.find(b=>b.id===id)?.tax||0),0),total=home+car+biz;
  if(!total){this.game.ui.toast("Налогов к оплате нет");return;}if(!this.spend(total,"налоги"))return;this.state.taxes={home:0,business:0,car:0};this.save();
 }
 deposit(amount){
  amount=Math.floor(Number(amount)||0);if(amount<=0||!this.spend(amount,"пополнение счёта"))return false;this.state.player.bank+=amount;this.state.player.deposit+=amount;this.save();return true;
 }
 withdraw(amount){
  amount=Math.floor(Number(amount)||0);if(amount<=0||this.state.player.bank<amount){this.game.ui.toast("Недостаточно средств на счёте");return false;}
  this.state.player.bank-=amount;this.state.player.money+=amount;this.state.player.deposit=Math.max(0,this.state.player.deposit-amount);this.save();return true;
 }
 setGPS(id){
  const p=RR.CONFIG.poi.find(x=>x.id===id)||RR.CONFIG.homes.find(x=>x.id===id);if(!p){this.gpsTarget=null;return;}
  this.gpsTarget={x:p.x,z:p.z,name:p.title||p.name};this.game.ui.toast("Маршрут построен: "+(p.title||p.name));
 }
 openHome(){if(!this.state.player.home){this.game.ui.toast("Сначала приобрети недвижимость");return;}this.game.world.setInterior(true);this.game.player.interior=true;this.game.player.yaw=Math.PI;this.game.ui.toast("Вы дома. Здесь можно установить майнинг-ферму.");}
 exitHome(){this.game.world.setInterior(false);this.game.player.interior=false;this.game.player.x=155;this.game.player.z=145;this.game.player.yaw=0;}
 craftAccessory(){
  if(this.countItem("ore")<3||this.countItem("crystal")<1){this.game.ui.toast("Нужно 3 руды и 1 кристалл");return;}
  this.removeItem("ore",3);this.removeItem("crystal",1);this.addItem("accessory",1);this.game.ui.toast("Создан редкий аксессуар");
 }
 openCrate(kind){
  const costs={bonus:2500,auto:12000,oligarch:50000},labels={bonus:"Ларец с премией",auto:"Авто-ящик",oligarch:"Ларец олигарха"};
  if(!this.spend(costs[kind],labels[kind]))return null;
  const tables={
   bonus:[["8 000 ₽",8000],["15 000 ₽",15000],["3 РП-Коина",0],["Набор инструментов",0],["35 000 ₽",35000]],
   auto:[["ВАЗ-2107",0],["Lada Priora",0],["Stage 1",0],["25 000 ₽",25000],["Нитро",0]],
   oligarch:[["120 000 ₽",120000],["BMW M5 F90",0],["Porsche 911",0],["2 РП-Коина",0],["75 000 ₽",75000]]
  },reward=tables[kind][Math.floor(Math.random()*tables[kind].length)];
  if(reward[1])this.addMoney(reward[1],"награда ларца");
  else if(reward[0].includes("РП-Коина"))this.state.player.coins+=Number(reward[0].split(" ")[0]);
  else if(reward[0]==="Набор инструментов")this.addItem("toolkit",1);
  else if(reward[0]==="Нитро"&&this.game.vehicles.playerCar)this.game.vehicles.playerCar.nitro=true;
  else if(reward[0]==="Stage 1")this.tuneCar(1);
  else{const spec=RR.CONFIG.vehicles.find(v=>v.name===reward[0]);if(spec&&this.state.cars.length<5){const car={id:RR.util.uid(),model:spec.id,fuel:spec.fuel,hp:100,mileage:0,tune:0,nitro:false,paint:spec.color};this.state.cars.push(car);this.game.vehicles.spawnOwned(spec.id,car);}}
  this.save();return{title:labels[kind],reward:reward[0]};
 }
 usePromo(code){
  if(code.trim().toUpperCase()!=="ROSSIYA"){this.game.ui.toast("Промокод не найден");return;}
  if(this.state.promoUsed){this.game.ui.toast("Промокод уже активирован");return;}
  this.state.promoUsed=true;this.addMoney(5000,"бонус промокода");this.state.player.rep+=5;this.save();
 }
 toggleRadio(){
  if(this.radio){this.radio=false;clearInterval(this.radioTimer);this.radioTimer=null;this.game.ui.toast("Радио выключено");return;}
  const AC=window.AudioContext||window.webkitAudioContext;if(!AC){this.game.ui.toast("Web Audio не поддерживается");return;}
  if(!this.audio)this.audio=new AC();this.audio.resume();this.radio=true;
  const play=(freq,duration,type,gain)=>{const o=this.audio.createOscillator(),g=this.audio.createGain();o.type=type;o.frequency.value=freq;g.gain.value=gain;o.connect(g);g.connect(this.audio.destination);o.start();g.gain.exponentialRampToValueAtTime(.001,this.audio.currentTime+duration);o.stop(this.audio.currentTime+duration);};
  let beat=0;this.radioTimer=setInterval(()=>{if(!this.radio)return;play(beat%4===0?90:beat%2===0?150:420,.13,beat%4===0?"sine":"triangle",beat%4===0?.08:.025);if(beat%4===2)play(660,.08,"square",.012);beat++;},250);
  this.game.ui.toast("Радио включено · синтезаторный бит");
 }
 runCommand(raw){
  const a=raw.trim().split(/\s+/),cmd=(a.shift()||"").toLowerCase(),arg=a.join(" "),p=this.state.player;
  switch(cmd){
   case "/time":this.game.ui.showWatch();this.game.ui.chat("Система","Вы посмотрели на часы: "+RR.util.timeString(this.hour));break;
   case "/stats":this.game.ui.openPanel("stats");break;case "/mm":this.game.ui.openPanel("map");break;case "/gps":this.game.ui.openPanel("gps");break;
   case "/me":this.game.ui.chat(p.name,"* "+(arg||"выполняет действие"),"me");break;
   case "/do":this.game.ui.chat("Отыгровка","* "+(arg||"описание ситуации"),"system");break;
   case "/try":this.game.ui.chat(p.name,Math.random()>.5?"Удачно: "+arg:"Неудачно: "+arg,"me");break;
   case "/promo":this.usePromo(arg);break;
   case "/donate":this.game.ui.openPanel("donate");break;
   case "/settime":{const n=Number(arg);if(Number.isFinite(n)&&n>=0&&n<=23){this.hour=n;this.game.ui.toast("Время установлено: "+RR.util.timeString(n));}else this.game.ui.toast("Формат: /settime 0–23");break;}
   case "/weather":{const w=arg.toLowerCase(),map={clear:"clear",ясно:"clear",rain:"rain",дождь:"rain",fog:"fog",туман:"fog"};if(map[w]){this.weather=map[w];this.game.world.setWeather(this.weather);this.game.ui.toast("Погода изменена");}else this.game.ui.toast("Формат: /weather ясно | дождь | туман");break;}
   case "/fixcar":this.game.vehicles.spawnAtParking();break;
   default:this.game.ui.chat("Система","Команда не найдена. Напиши /stats или /gps.","system");
  }
 }
 interactionActions(poi){
  const add=(id,label,desc="")=>({id,label,desc}),out=[];
  switch(poi.type){
   case "station":out.push(add("quest","Поговорить с дежурным","Продвинуться по сюжетной линии"),add("job-menu","Работы города","Такси, инкассация и другие смены"),add("stats","Посмотреть статус персонажа","Уровень, деньги, документы и задания"));break;
   case "cityhall":out.push(add("passport","Оформить паспорт","Документ гражданина города"),add("license","Получить водительские права","Учебный центр автошколы"));break;
   case "bank":out.push(add("bank","Открыть банковский счёт","Счёт, депозит и налоги"),add("taxes","Оплатить налоги","Дом, бизнес и транспорт"));break;
   case "market":out.push(add("market","Торговая площадка","Продажа ресурсов и крафт"),add("crates","Открыть ларцы","Три игровых типа ларцов"));break;
   case "mine":out.push(add("job-mine","Устроиться шахтёром","Добыча ресурсов · смена 28 секунд"));break;
   case "factory":out.push(add("job-factory","Устроиться на завод","Производственная смена"));break;
   case "trucker":out.push(add("job-trucker","Взять грузовой рейс","Грузовые рейсы по области"));break;
   case "dealer":case "premiumDealer":out.push(add("dealer","Посмотреть автомобили","Покупка личного транспорта"));break;
   case "marketcars":out.push(add("garage","Мой автопарк","Состояние, топливо, пробег и тюнинг"));break;
   case "service":out.push(add("service","Обслужить автомобиль","Ремонт, Stage-тюнинг и цвет кузова"));break;
   case "gas":out.push(add("refuel","Заправить автомобиль","Оплата за недостающие литры"));break;
   case "police":out.push(add("police","Обратиться в участок","Сдаться и оплатить штраф"),add("taxes","Проверить задолженности","Налоги на имущество"));break;
   case "guram":out.push(add("guram","Поговорить с Гурамом","Снизить уровень розыска за плату"));break;
   case "range":out.push(add("range","Тренировочная активность","Безопасная аркадная тренировка"));break;
   case "ammo":out.push(add("shop","Городской магазин","Экипировка и полезные предметы"));break;
   case "homes":out.push(add("homes","Посмотреть недвижимость","Квартиры и дома на выбор"));break;
  }return out;
 }
}
RR.Systems=Systems;
})();
