(function(){
const RR=window.RR;
class UI{
 constructor(game){this.game=game;this.modal=null;this.chatOpen=false;this.joyPointer=null;this.lookPointer=null;this.lookX=0;this.lookY=0;}
 init(){
  this.el=id=>document.getElementById(id);
  this.el("play-button").addEventListener("click",()=>this.launch());
  document.querySelectorAll("[data-server]").forEach(b=>b.addEventListener("click",()=>{document.querySelectorAll("[data-server]").forEach(x=>x.classList.remove("selected"));b.classList.add("selected");}));
  document.querySelectorAll("[data-quality]").forEach(b=>b.addEventListener("click",()=>this.selectQuality(b.dataset.quality)));
  document.querySelectorAll("[data-skin-step]").forEach(b=>b.addEventListener("click",()=>this.selectSkin(Number(b.dataset.skinStep))));
  document.addEventListener("click",e=>{const b=e.target.closest("[data-action]");if(b)this.handleAction(b.dataset.action,b);});
  this.el("chat-input").addEventListener("keydown",e=>{if(e.key==="Enter")this.sendChat();});
  this.setupControls();this.updateSkin();this.selectQuality(this.game.settings.quality||"medium");this.el("chat-feed").classList.add("collapsed");this.orientation();window.addEventListener("resize",()=>this.orientation());
 }
 orientation(){this.el("orientation-guard").style.display=innerWidth<innerHeight?"flex":"none";}
 launch(){
  const server=document.querySelector(".server-card.selected"),data={name:this.el("player-name").value,server:server?.dataset.server||"Москва",skin:this.game.launchSkin||0,quality:this.game.settings.quality};
  try{
   this.game.systems.start(data);this.el("launcher").classList.add("hidden");this.el("loading-screen").classList.add("hidden");this.el("hud").classList.remove("hidden");
   this.game.startWorld();this.chat("Система","Вы прибыли на вокзал. Найдите дежурного с зелёной меткой.","system");this.toast("Добро пожаловать, "+data.name);
  }catch(e){this.toast(e.message);}
 }
 selectQuality(q){
  this.game.settings.quality=q;if(this.game.applyQuality)this.game.applyQuality();document.querySelectorAll("[data-quality]").forEach(b=>b.classList.toggle("selected",b.dataset.quality===q));
  this.el("quality-summary").textContent={low:"Короткая дальность, без теней, немного трафика",medium:"Сбалансированная дальность, тени и трафик",high:"Дальняя прорисовка, тени и плотный трафик"}[q];
 }
 selectSkin(step){this.game.launchSkin=((this.game.launchSkin||0)+step+RR.CONFIG.skins.length)%RR.CONFIG.skins.length;this.updateSkin();}
 updateSkin(){const s=RR.CONFIG.skins[this.game.launchSkin||0];this.el("skin-name").textContent=s.name;this.el("skin-desc").textContent=s.desc;this.el("skin-avatar").textContent=s.icon;this.el("skin-avatar").style.background=s.color;}
 setupControls(){
  const joy=this.el("joystick"),knob=this.el("stick-knob");
  const move=e=>{
   if(this.joyPointer!==e.pointerId)return;const r=joy.getBoundingClientRect(),dx=e.clientX-(r.left+r.width/2),dy=e.clientY-(r.top+r.height/2),max=34,mag=Math.hypot(dx,dy),k=mag>max?max/mag:1,x=dx*k,y=dy*k;
   knob.style.transform=`translate(${x}px,${y}px)`;this.game.input.moveX=RR.util.clamp(x/max,-1,1);this.game.input.moveY=RR.util.clamp(y/max,-1,1);this.game.input._joyX=true;this.game.input._joyY=true;
  };
  joy.addEventListener("pointerdown",e=>{e.preventDefault();this.joyPointer=e.pointerId;joy.setPointerCapture(e.pointerId);move(e);});
  joy.addEventListener("pointermove",move);
  const end=e=>{if(this.joyPointer!==e.pointerId)return;this.joyPointer=null;this.game.input.moveX=0;this.game.input.moveY=0;this.game.input._joyX=false;this.game.input._joyY=false;knob.style.transform="translate(0,0)";};
  joy.addEventListener("pointerup",end);joy.addEventListener("pointercancel",end);
  const root=this.el("game-root");
  root.addEventListener("pointerdown",e=>{
   if(!this.game.running||this.game.player.interior)return;
   if(e.target.closest("button,input,.modal-card,#joystick,#chat-feed"))return;
   if(e.clientX<innerWidth*.34||e.clientY>innerHeight*.82)return;
   this.lookPointer=e.pointerId;this.lookX=e.clientX;this.lookY=e.clientY;
  });
  root.addEventListener("pointermove",e=>{
   if(this.lookPointer!==e.pointerId)return;this.game.input.lookX+=e.clientX-this.lookX;this.game.input.lookY+=e.clientY-this.lookY;this.lookX=e.clientX;this.lookY=e.clientY;
  });
  const lookEnd=e=>{if(this.lookPointer===e.pointerId)this.lookPointer=null;};root.addEventListener("pointerup",lookEnd);root.addEventListener("pointercancel",lookEnd);
  window.addEventListener("keydown",e=>{
   if(e.target&&["INPUT","TEXTAREA"].includes(e.target.tagName))return;const k=e.key.toLowerCase();
   if(["w","a","s","d","arrowup","arrowdown","arrowleft","arrowright"," "].includes(k))e.preventDefault();
   const keys=this.game.input.keys;
   if(k==="w"||k==="arrowup")keys.forward=true;if(k==="s"||k==="arrowdown")keys.back=true;if(k==="a"||k==="arrowleft")keys.left=true;if(k==="d"||k==="arrowright")keys.right=true;
   if(k===" ")this.game.input.jump=true;if(k==="f")this.game.vehicles.enterExit();if(k==="e"||k==="alt")this.game.tryInteract();
   if(k==="p")this.openPanel("phone");if(k==="y")this.openPanel("inventory");if(k==="t")this.toggleChat();if(k==="escape")this.closeModal();
  });
  window.addEventListener("keyup",e=>{
   const k=e.key.toLowerCase(),keys=this.game.input.keys;
   if(k==="w"||k==="arrowup")keys.forward=false;if(k==="s"||k==="arrowdown")keys.back=false;if(k==="a"||k==="arrowleft")keys.left=false;if(k==="d"||k==="arrowright")keys.right=false;if(k===" ")this.game.input.jump=false;
  });
 }
 handleAction(action,b){
  switch(action){
   case "toggle-chat":this.toggleChat();break;case "inventory":this.openPanel("inventory");break;case "phone":this.openPanel("phone");break;
   case "interact":this.game.tryInteract();break;case "vehicle":this.game.vehicles.enterExit();break;
   case "jump":this.game.input.jump=true;setTimeout(()=>this.game.input.jump=false,170);break;
   case "pulse":this.game.firePulse();break;
   case "nitro":this.game.input.nitro=!this.game.input.nitro;this.toast(this.game.input.nitro?"Нитро активировано":"Нитро отключено");break;
   case "radio":this.game.systems.toggleRadio();break;case "close-modal":this.closeModal();break;case "send-chat":this.sendChat();break;
   case "modal-action":this.executeModalAction(b.dataset.id,b.dataset.extra);break;
   case "open-panel":this.openPanel(b.dataset.panel);break;case "save-export":this.exportSave();break;case "save-import":this.importSave();break;
   case "market-sell":this.sellResources();break;case "use-item":this.game.systems.useItem(b.dataset.id);this.renderCurrent();break;case "craft":this.game.systems.craftAccessory();this.renderCurrent();break;
   case "buy-gpu":this.game.systems.buyGPU();this.renderCurrent();break;case "buy-coolant":this.game.systems.buyCoolant();this.renderCurrent();break;
   case "install-rig":this.game.systems.installRig();this.renderCurrent();break;case "mine-coins":this.game.systems.mineCoins();this.renderCurrent();break;
   case "finish-job":this.game.systems.finishJob();this.renderCurrent();break;
   case "use-promo":this.game.systems.usePromo(this.el("promo-input")?.value||"");this.renderCurrent();break;
   case "deposit":this.game.systems.deposit(this.el("bank-amount")?.value);this.renderCurrent();break;
   case "withdraw":this.game.systems.withdraw(this.el("bank-amount")?.value);this.renderCurrent();break;
   case "gps-select":this.game.systems.setGPS(b.dataset.id);this.closeModal();break;
   case "crate":this.crate(b.dataset.id);break;
   case "set-color":this.game.systems.setCarColor(this.el("car-color")?.value||"#4e92a7");this.renderCurrent();break;
   case "taxi-call":this.toast("Заявка на такси отправлена.");break;case "police-call":this.toast("Сообщение в дежурную часть отправлено.");break;
   case "exit-home":this.game.systems.exitHome();this.closeModal();break;
  }
 }
 toggleChat(){
  const feed=this.el("chat-feed");feed.classList.toggle("collapsed");this.chatOpen=!feed.classList.contains("collapsed");
  this.el("chat-input-wrap").classList.toggle("hidden",!this.chatOpen);if(this.chatOpen)this.el("chat-input").focus();
 }
 sendChat(){const input=this.el("chat-input"),msg=input.value.trim();if(!msg)return;input.value="";if(msg.startsWith("/"))this.game.systems.runCommand(msg);else this.chat(this.game.systems.state.player.name,msg,"me");}
 chat(name,message,kind=""){
  const lines=this.el("chat-lines"),line=document.createElement("div");line.className="chat-line "+kind;line.textContent=(name?name+": ":"")+message;lines.appendChild(line);
  while(lines.children.length>5)lines.removeChild(lines.firstChild);
 }
 toast(message){const stack=this.el("toast-stack"),node=document.createElement("div");node.className="toast";node.textContent=message;stack.appendChild(node);setTimeout(()=>node.remove(),2800);}
 showWatch(){const w=this.el("hand-watch");w.textContent=RR.util.timeString(this.game.systems.hour);w.classList.remove("hidden");setTimeout(()=>w.classList.add("hidden"),2100);}
 openPanel(type,data=null){this.modal={type,data};this.el("modal-layer").classList.remove("hidden");this.renderCurrent();}
 closeModal(){this.el("modal-layer").classList.add("hidden");this.modal=null;}
 renderCurrent(){
  if(!this.modal)return;const {type,data}=this.modal,content=this.el("modal-content"),s=this.game.systems.state,p=s.player,title=this.el("modal-title"),eyebrow=this.el("modal-eyebrow");
  const safe=RR.util.escape,act=(id,label,desc="",extra="")=>`<div class="action-row"><div class="action-copy"><strong>${label}</strong><small>${desc}</small></div><button class="small-button" data-action="modal-action" data-id="${id}" data-extra="${extra}">ОТКРЫТЬ</button></div>`;
  const stat=(l,v)=>`<div class="stat-tile"><small>${l}</small><strong>${v}</strong></div>`;
  switch(type){
   case "phone":
    title.textContent="Смартфон";eyebrow.textContent="ЛИЧНОЕ УСТРОЙСТВО";
    content.innerHTML=`<p class="panel-lead">Все городские сервисы в одном устройстве.</p><div class="menu-grid">
    <button class="menu-tile" data-action="open-panel" data-panel="gps"><b>⌖</b><strong>GPS-навигатор</strong><small>Маршруты по городу</small></button>
    <button class="menu-tile" data-action="open-panel" data-panel="bank"><b>▤</b><strong>Банк</strong><small>Счёт и депозит</small></button>
    <button class="menu-tile" data-action="open-panel" data-panel="donate"><b>✧</b><strong>Донат</strong><small>VIP и конвертация</small></button>
    <button class="menu-tile" data-action="open-panel" data-panel="property"><b>⌂</b><strong>Имущество</strong><small>Дом и бизнес</small></button>
    <button class="menu-tile" data-action="taxi-call"><b>♧</b><strong>Вызвать такси</strong><small>Городская служба</small></button>
    <button class="menu-tile" data-action="police-call"><b>✚</b><strong>Полиция</strong><small>Дежурная часть</small></button>
    <button class="menu-tile" data-action="open-panel" data-panel="settings"><b>⚙</b><strong>Настройки</strong><small>Сохранение</small></button>
    <button class="menu-tile" data-action="open-panel" data-panel="stats"><b>▣</b><strong>Профиль</strong><small>Статистика</small></button><button class="menu-tile" data-action="open-panel" data-panel="job"><b>↗</b><strong>Работа</strong><small>Смены и зарплата</small></button></div>`;break;
   case "inventory":{
    title.textContent="Инвентарь";eyebrow.textContent="ЛИЧНЫЕ ВЕЩИ";
    const rows=s.inventory.map(i=>{const it=RR.CONFIG.items.find(x=>x.id===i.id)||{name:i.id,weight:1};const usable=["medkit","toolkit"].includes(i.id);return `<div class="item-row"><div><strong>${safe(it.name)}</strong><small>Вес: ${it.weight} кг</small></div><div style="display:flex;align-items:center;gap:8px"><b>× ${i.count}</b>${usable?`<button class="small-button" data-action="use-item" data-id="${i.id}">ИСПОЛЬЗОВАТЬ</button>`:""}</div></div>`;}).join("")||'<p class="panel-lead">Инвентарь пуст.</p>';
    content.innerHTML=`<div class="stat-grid">${stat("ВЕС",this.game.systems.inventoryWeight()+" / 40 кг")}${stat("СЛОТЫ",s.inventory.length+" / 24")}${stat("ДЕНЬГИ",RR.util.money(p.money))}</div>${rows}<div class="action-list" style="margin-top:12px">${act("craft","Создать редкий аксессуар","3 руды + 1 кристалл")}${act("market","Продать ресурсы","Обмен добычи на игровые деньги")}</div>`;break;
   }
   case "stats":
    title.textContent="Статистика";eyebrow.textContent="ПЕРСОНАЖ";
    content.innerHTML=`<div class="stat-grid">${stat("УРОВЕНЬ",p.level)}${stat("НАЛИЧНЫЕ",RR.util.money(p.money))}${stat("БАНК",RR.util.money(p.bank))}${stat("РЕПУТАЦИЯ",p.rep)}${stat("ЗДОРОВЬЕ",Math.round(p.health)+"%")}${stat("РОЗЫСК",p.wanted+" / 6 ★")}</div>
    <div class="item-row"><div><strong>Паспорт</strong><small>Гражданские документы</small></div><b>${p.passport?"Есть":"Нет"}</b></div>
    <div class="item-row"><div><strong>Водительские права</strong><small>Категория B</small></div><b>${p.license?"Есть":"Нет"}</b></div>
    <div class="item-row"><div><strong>Недвижимость</strong><small>${p.home||"Не приобретена"}</small></div><b>${p.home?"Есть":"—"}</b></div>
    <div class="item-row"><div><strong>Автомобили</strong><small>В личном гараже</small></div><b>${s.cars.length}</b></div>`;break;
   case "map":case "gps":
    title.textContent=type==="map"?"Карта города":"GPS-навигатор";eyebrow.textContent="НАВИГАЦИЯ";
    content.innerHTML=`<p class="panel-lead">Выбери точку интереса. В мире появится навигационный луч и линия маршрута.</p><div class="action-list">${RR.CONFIG.poi.map(v=>`<div class="action-row"><div class="action-copy"><strong>${safe(v.title)}</strong><small>${safe(v.district)} · ${safe(v.desc)}</small></div><button class="small-button" data-action="gps-select" data-id="${v.id}">МАРШРУТ</button></div>`).join("")}</div>`;break;
   case "bank":
    title.textContent="Центральный банк";eyebrow.textContent="ФИНАНСЫ";
    content.innerHTML=`<div class="stat-grid">${stat("НАЛИЧНЫЕ",RR.util.money(p.money))}${stat("СЧЁТ",RR.util.money(p.bank))}${stat("ДЕПОЗИТ","до 2% / час")}</div>
    <p class="panel-lead">Сумма операции указывается в рублях. Проценты по депозиту начисляются в игровом времени.</p>
    <div class="item-row"><input id="bank-amount" class="inline-input" type="number" min="1" placeholder="Сумма операции"><div style="display:flex;gap:6px"><button class="small-button" data-action="deposit">ВНЕСТИ</button><button class="small-button" data-action="withdraw">СНЯТЬ</button></div></div>
    <div class="action-list" style="margin-top:10px">${act("taxes","Оплатить налоги","Дом, бизнес и транспорт")}</div>`;break;
   case "donate":
    title.textContent="Премиум-магазин";eyebrow.textContent="/DONATE";
    content.innerHTML=`<p class="panel-lead">Внутриигровая витрина статусов. Покупки совершаются за игровые РП-Коины.</p><div class="action-list">${act("vip","VIP Titan · 30 РП-Коинов","Особый статус и ежедневный бонус")}${act("premium","Premium · 12 РП-Коинов","Дополнительные слоты и оформление")}${act("addvip","ADD VIP · 5 РП-Коинов","Улучшение аккаунта")}${act("convert","Конвертировать валюту","1 РП-Коин = 95 000 ₽")}</div><p class="panel-lead">Баланс: ${p.coins.toFixed(4)} РП-Коинов.</p>`;break;
   case "property":
    title.textContent="Моё имущество";eyebrow.textContent="УПРАВЛЕНИЕ";
    content.innerHTML=`<div class="stat-grid">${stat("ДОМ",p.home||"Нет")}${stat("БИЗНЕСЫ",s.businesses.length)}${stat("ФЕРМЫ",s.mining.rigs)}</div><div class="action-list">${act("homes","Недвижимость","Посмотреть доступные дома и квартиры")}${act("businesses","Бизнесы","Пассивный доход и касса")}${act("home-enter","Войти домой","Управление майнинг-фермой")}</div>`;break;
   case "settings":
    title.textContent="Настройки и сохранение";eyebrow.textContent="ЛОКАЛЬНЫЕ ДАННЫЕ";
    content.innerHTML=`<p class="panel-lead">Прогресс хранится на этом устройстве. Экспортируй код перед очисткой данных браузера.</p><div class="two-col"><button class="small-button" data-action="save-export">ЭКСПОРТ КОДА</button><button class="small-button" data-action="save-import">ИМПОРТ КОДА</button></div><textarea id="save-code" class="inline-input" rows="3" style="width:100%;margin-top:9px;resize:vertical" placeholder="Код сохранения появится здесь…"></textarea>`;break;
   case "interaction":{
    const poi=data;title.textContent=poi.title;eyebrow.textContent=poi.district.toUpperCase();const actions=this.game.systems.interactionActions(poi);
    content.innerHTML=`<p class="panel-lead">${safe(poi.desc)}</p><div class="action-list">${actions.map(a=>`<div class="action-row"><div class="action-copy"><strong>${safe(a.label)}</strong><small>${safe(a.desc)}</small></div><button class="small-button" data-action="modal-action" data-id="${a.id}" data-extra="${poi.id}">ВЫБРАТЬ</button></div>`).join("")}</div>`;break;
   }
   case "dealer":{
    title.textContent="Автосалон";eyebrow.textContent="ЛИЧНЫЙ ТРАНСПОРТ";const cars=RR.CONFIG.vehicles.filter(v=>!v.premium||data==="premium");
    content.innerHTML=`<p class="panel-lead">Каждая модель имеет индивидуальные параметры. Сохраняются топливо, двигатель, пробег и улучшения.</p><div class="two-col">${cars.map(v=>`<div class="vehicle-card"><h3>${safe(v.name)}</h3><p>Макс. скорость: ${v.speed} км/ч<br>Бак: ${v.fuel} л · Двигатель: ${v.hp} HP<br>Класс: ${v.premium?"Премиум":"Эконом"}</p><div class="vehicle-price">${RR.util.money(v.price)}</div><button class="small-button" style="margin-top:8px" data-action="modal-action" data-id="buy-car" data-extra="${v.id}">КУПИТЬ</button></div>`).join("")}</div>`;break;
   }
   case "garage":
    title.textContent="Личный автопарк";eyebrow.textContent="ГАРАЖ";
    content.innerHTML=s.cars.length?`<div class="action-list">${s.cars.map((c,i)=>{const v=RR.CONFIG.vehicles.find(x=>x.id===c.model);return `<div class="action-row"><div class="action-copy"><strong>${safe(v?.name||c.model)}</strong><small>Топливо: ${Math.round(c.fuel)} л · Двигатель: ${Math.round(c.hp)} HP · Пробег: ${c.mileage.toFixed(1)} км · Stage ${c.tune}</small></div><button class="small-button" data-action="modal-action" data-id="select-car" data-extra="${i}">ВЫБРАТЬ</button></div>`;}).join("")}</div>`:'<p class="panel-lead">В гараже пока нет автомобилей.</p>';break;
   case "service":{
    title.textContent="СТО «Гараж»";eyebrow.textContent="ОБСЛУЖИВАНИЕ";const v=this.game.vehicles.playerCar;
    content.innerHTML=`<p class="panel-lead">${v?`${safe(v.spec.name)} · Двигатель ${Math.round(v.hp)} HP · Бак ${Math.round(v.fuel)} л · Stage ${v.tune}`:"Подойди к личному автомобилю или выбери машину в гараже."}</p><div class="action-list">${act("repair","Ремонт двигателя","Стоимость зависит от повреждений")}${act("refuel","Полная заправка","Оплата за недостающие литры")}${[1,2,3].map(n=>act("tune","Тюнинг Stage "+n,"Увеличение предельной скорости",String(n))).join("")}</div><div class="item-row"><div><strong>Цвет кузова</strong><small>Выбери новый цвет автомобиля</small></div><input id="car-color" type="color" value="#4e92a7" class="inline-input" style="width:55px;height:34px;padding:2px"></div><button class="small-button" data-action="set-color">ПОКРАСИТЬ</button>`;break;
   }
   case "homes":
    title.textContent="Недвижимость";eyebrow.textContent="ЖИЛОЙ КВАРТАЛ";
    content.innerHTML=`<p class="panel-lead">Приобретённый дом открывает интерьер и возможность разместить майнинг-фермы.</p><div class="action-list">${RR.CONFIG.homes.map(h=>`<div class="action-row"><div class="action-copy"><strong>${safe(h.name)}</strong><small>${h.type} · Локация: ${h.x}, ${h.z}</small></div><button class="small-button" data-action="modal-action" data-id="buy-home" data-extra="${h.id}">${RR.util.money(h.price)}</button></div>`).join("")}</div>`;break;
   case "businesses":
    title.textContent="Городские бизнесы";eyebrow.textContent="КАССА И ДОХОД";
    content.innerHTML=`<p class="panel-lead">Выручка поступает в кассу бизнеса. Снимай её и отдельно оплачивай налоги в банке.</p><div class="action-list">${RR.CONFIG.businesses.map(b=>{const owned=s.businesses.includes(b.id),cash=Math.floor(s.businessCash[b.id]||0);return `<div class="action-row"><div class="action-copy"><strong>${safe(b.name)} ${owned?"· ВАШ":""}</strong><small>${safe(b.description)} · Доход ${RR.util.money(b.income)}/ч · Касса ${RR.util.money(cash)}</small></div><button class="small-button" data-action="modal-action" data-id="${owned?"withdraw-business":"buy-business"}" data-extra="${b.id}">${owned?"СНЯТЬ КАССУ":RR.util.money(b.price)}</button></div>`;}).join("")}</div>`;break;
   case "mining":
    title.textContent="Майнинг-ферма";eyebrow.textContent="ДОМАШНЯЯ ЭНЕРГЕТИКА";
    content.innerHTML=`<button class="small-button" data-action="exit-home" style="float:right">ВЫЙТИ ИЗ ДОМА</button><div class="stat-grid">${stat("ФЕРМЫ",s.mining.rigs+" / 6")}${stat("GPU",s.mining.gpus)}${stat("РП-КОИНЫ",p.coins.toFixed(4))}</div><p class="panel-lead">Видеокарты работают в фоновом режиме и постепенно производят РП-Коины.</p><div class="action-list">${act("buy-gpu","Купить видеокарту","65 000 ₽ · компонент для фермы")}${act("buy-coolant","Купить охлаждающую жидкость","1 800 ₽ · расходник")}${act("install-rig","Установить майнинг-ферму","Нужны свободная видеокарта и жидкость")}${act("mine-coins","Обменять РП-Коины","Обмен по игровому курсу")}</div><div class="progress-track"><i style="width:${Math.min(100,s.mining.rigs/6*100)}%"></i></div>`;break;
   case "market":
    title.textContent="Центральный рынок";eyebrow.textContent="ТОРГОВЛЯ И КРАФТ";
    content.innerHTML=`<p class="panel-lead">Ресурсы, найденные на работах, можно обменять на деньги. Редкие материалы используются в крафте.</p>${s.inventory.map(i=>{const it=RR.CONFIG.items.find(x=>x.id===i.id);return `<div class="item-row"><div><strong>${safe(it?.name||i.id)}</strong><small>${i.count} шт. · ${RR.util.money((it?.value||0)*i.count)}</small></div></div>`;}).join("")}<button class="small-button" data-action="market-sell">ПРОДАТЬ ВСЕ РЕСУРСЫ</button><div class="action-list" style="margin-top:10px">${act("craft","Создать редкий аксессуар","3 руды + 1 кристалл")}</div>`;break;
   case "crates":
    title.textContent="Ларцы";eyebrow.textContent="СЛУЧАЙНЫЕ НАГРАДЫ";
    content.innerHTML=`<p class="panel-lead">Каждый ларец содержит случайную игровую награду. Результат выбирается после оплаты.</p><div class="action-list">${act("crate-bonus","Ларец с премией","Стоимость 2 500 ₽")}${act("crate-auto","Авто-ящик","Стоимость 12 000 ₽")}${act("crate-oligarch","Ларец олигарха","Стоимость 50 000 ₽")}</div>`;break;
   case "job":{
    title.textContent="Трудоустройство";eyebrow.textContent="РАБОТА";const j=s.job;
    content.innerHTML=j?`<p class="panel-lead">Текущая смена: ${j.name}. Прогресс ${Math.min(100,j.elapsed/j.target*100).toFixed(0)}%.</p><div class="progress-track"><i style="width:${Math.min(100,j.elapsed/j.target*100)}%"></i></div><button class="small-button" data-action="finish-job">ЗАВЕРШИТЬ СМЕНУ</button>`:`<div class="action-list">${act("job-mine","Шахтёр","4 200 ₽ + материалы")}${act("job-factory","Рабочий завода","3 600 ₽ + металлолом")}${act("job-taxi","Таксист","4 800 ₽ за смену")}${act("job-trucker","Дальнобойщик","7 600 ₽ за рейс")}${act("job-cash","Инкассатор","6 500 ₽ за смену")}</div>`;break;
   }
   case "quest":{
    title.textContent="Сюжетная линия";eyebrow.textContent="ЗАДАНИЯ";const q=this.game.systems.currentQuest();
    content.innerHTML=q?`<div class="roulette-result"><span>ТЕКУЩЕЕ ЗАДАНИЕ · ЭТАП ${s.questIndex+1}/${RR.CONFIG.questSteps.length}</span><strong>${safe(q.title)}</strong><span>${safe(q.text)}</span></div><p class="panel-lead" style="margin-top:12px">Награда: ${RR.util.money(q.reward)}</p>`:'<div class="roulette-result"><strong>Цепочка завершена!</strong><span>Ты освоился в городе и можешь развивать собственную историю.</span></div>';break;
   }
   default:title.textContent="Россия РП";eyebrow.textContent="ГОРОД";content.innerHTML='<p class="panel-lead">Раздел откроется здесь.</p>';
  }
 }
 executeModalAction(id,extra){
  const s=this.game.systems;
  switch(id){
   case "quest":this.openPanel("quest");break;case "job-menu":this.openPanel("job");break;case "stats":this.openPanel("stats");break;
   case "passport":if(!s.state.player.passport){s.state.player.passport=true;s.questProgress("passport");this.toast("Паспорт оформлен");}else this.toast("Паспорт уже оформлен");this.renderCurrent();break;
   case "license":if(!s.state.player.license){s.state.player.license=true;s.questProgress("license");this.toast("Водительские права получены");}else this.toast("Права уже есть");this.renderCurrent();break;
   case "bank":this.openPanel("bank");break;case "taxes":s.payTaxes();this.renderCurrent();break;
   case "market":this.openPanel("market");break;case "crates":this.openPanel("crates");break;
   case "dealer":this.openPanel("dealer",extra==="premium"?"premium":"economy");break;
   case "craft":s.craftAccessory();this.renderCurrent();break;
   case "buy-car":s.buyCar(extra);this.closeModal();break;
   case "garage":this.openPanel("garage");break;
   case "select-car":{const c=s.state.cars[Number(extra)];if(c){const v=this.game.vehicles.owned.find(x=>x.id===c.id)||this.game.vehicles.spawnOwned(c.model,c);this.game.vehicles.playerCar=v;this.toast("Выбран "+v.spec.name);}this.renderCurrent();break;}
   case "service":this.openPanel("service");break;case "repair":s.repairCar();this.renderCurrent();break;case "refuel":s.refuel();this.renderCurrent();break;case "tune":s.tuneCar(Number(extra));this.renderCurrent();break;
   case "homes":this.openPanel("homes");break;case "buy-home":s.buyHome(extra);this.renderCurrent();break;
   case "businesses":this.openPanel("businesses");break;case "buy-business":s.buyBusiness(extra);this.renderCurrent();break;case "withdraw-business":s.withdrawBusiness(extra);this.renderCurrent();break;
   case "guram":{const cost=s.state.player.wanted*12000;if(!s.state.player.wanted){this.toast("Розыска нет");break;}if(s.spend(cost,"услуги Гурама")){s.state.player.wanted=0;s.save();this.toast("Розыск снят");}this.renderCurrent();break;}
   case "police":if(s.state.player.wanted)s.policeCatch();else this.toast("Вы чисты перед законом");this.renderCurrent();break;
   case "job-mine":s.startJob("mine");this.openPanel("job");break;case "job-factory":s.startJob("factory");this.openPanel("job");break;case "job-taxi":s.startJob("taxi");this.openPanel("job");break;case "job-trucker":s.startJob("trucker");this.openPanel("job");break;case "job-cash":s.startJob("cash");this.openPanel("job");break;
   case "range":s.state.player.rep+=10;s.save();this.toast("Тренировка завершена · +10 репутации");break;
   case "shop":if(s.spend(600,"аптечка"))s.addItem("medkit",1);break;
   case "home-enter":this.closeModal();s.openHome();break;
   case "buy-gpu":s.buyGPU();this.renderCurrent();break;case "buy-coolant":s.buyCoolant();this.renderCurrent();break;case "install-rig":s.installRig();this.renderCurrent();break;case "mine-coins":s.mineCoins();this.renderCurrent();break;
   case "vip":case "premium":case "addvip":{const cost={vip:30,premium:12,addvip:5}[id];if(s.state.player.coins>=cost){s.state.player.coins-=cost;s.addMoney(id==="vip"?15000:5000,"премиум-бонус");this.toast("Статус активирован");}else this.toast("Недостаточно РП-Коинов");this.renderCurrent();break;}
   case "convert":s.mineCoins();this.renderCurrent();break;
   case "crate-bonus":this.crate("bonus");break;case "crate-auto":this.crate("auto");break;case "crate-oligarch":this.crate("oligarch");break;
   case "quality":this.toast("Качество графики выбирается в лаунчере");break;
  }
 }
 crate(kind){
  const result=this.game.systems.openCrate(kind);if(!result)return;
  this.el("modal-content").innerHTML=`<div class="roulette-result"><span>РЕЗУЛЬТАТ ОТКРЫТИЯ</span><strong>${RR.util.escape(result.reward)}</strong><span>${RR.util.escape(result.title)}</span></div><button class="small-button" style="margin-top:12px" data-action="open-panel" data-panel="crates">ЕЩЁ ЛАРЦЫ</button>`;
 }
 sellResources(){
  const s=this.game.systems;let total=0;
  s.state.inventory.slice().forEach(i=>{const item=RR.CONFIG.items.find(x=>x.id===i.id);if(item&&["ore","coal","crystal","scrap","accessory"].includes(i.id)){total+=item.value*i.count;s.removeItem(i.id,i.count);}});
  if(total)s.addMoney(total,"продажа ресурсов");else this.toast("Нет ресурсов для продажи");this.renderCurrent();
 }
 exportSave(){
  const code=this.game.systems.exportSave();this.el("save-code").value=code;this.el("save-code").focus();this.el("save-code").select();
  try{navigator.clipboard?.writeText(code);this.toast("Код создан. Скопируй его для резервной копии.");}catch(e){this.toast("Код готов. Скопируй его вручную.");}
 }
 importSave(){const code=this.el("save-code").value.trim();if(!code){this.toast("Вставь код сохранения");return;}if(this.game.systems.importSave(code))this.toast("Сохранение импортировано. Перезагрузи игру.");}
 openInteraction(poi){this.openPanel("interaction",poi);}
 updateHUD(){
  if(!this.game.running)return;const s=this.game.systems.state,p=s.player;
  this.el("hud-name").textContent=p.name;this.el("hud-level").textContent=p.level;this.el("hud-money").textContent=RR.util.money(p.money);
  this.el("hud-server").textContent=s.server==="Москва"?"Москва #1":"Санкт-Петербург #2";this.el("hud-clock").textContent=RR.util.timeString(this.game.systems.hour);
  this.el("weather-icon").textContent={clear:"☀",rain:"🌧",fog:"🌫"}[this.game.systems.weather]||"☀";
  this.el("wanted-stars").innerHTML=Array.from({length:6},(_,i)=>`<span class="${i<p.wanted?"active":""}">★</span>`).join("");
  const loc=this.game.world.locationName(this.game.player.x,this.game.player.z);this.el("hud-location").textContent=loc.split(" · ").slice(-1)[0];
  const inHome=this.game.player.interior,near=this.game.nearbyPOI;
  this.el("btn-alt").classList.toggle("hidden",!near&&!inHome);this.el("interaction-hint").classList.toggle("hidden",!near&&!inHome);
  this.el("interaction-label").textContent=inHome?"Управление фермой":(near?near.title:"Взаимодействовать");
  const car=this.game.vehicles.getNearbyCar(),driving=this.game.vehicles.driving;
  this.el("btn-car").classList.toggle("hidden",!car&&!driving);
  this.el("vehicle-hint").classList.toggle("hidden",!car&&!driving);
  ["speedometer","vehicle-info","btn-nitro","btn-radio"].forEach(id=>this.el(id).classList.toggle("hidden",!driving));
  if(driving&&this.game.vehicles.playerCar){
   const v=this.game.vehicles.playerCar;this.el("speed-value").textContent=Math.round(Math.abs(this.game.vehicles.speed)*3.6);this.el("fuel-value").textContent="⛽ "+Math.round(v.fuel)+" л";
   this.el("vehicle-model").textContent=v.spec.name;this.el("vehicle-gear").textContent=this.game.vehicles.speed>.5?"D":this.game.vehicles.speed<-.5?"R":"N";
   this.el("btn-nitro").classList.toggle("hidden",!v.nitro);
  }this.drawMinimap();
 }
 drawMinimap(){
  const c=this.el("minimap"),x=c.getContext("2d"),w=c.width,h=c.height,scale=.31,p=this.game.player;
  x.clearRect(0,0,w,h);x.fillStyle="#182a31";x.fillRect(0,0,w,h);x.save();x.translate(w/2-p.x*scale,h/2-p.z*scale);
  x.strokeStyle="#63737b";x.lineWidth=3;
  for(let n=-200;n<=200;n+=80){x.beginPath();x.moveTo(n*scale,-260*scale);x.lineTo(n*scale,260*scale);x.stroke();x.beginPath();x.moveTo(-260*scale,n*scale);x.lineTo(260*scale,n*scale);x.stroke();}
  RR.CONFIG.poi.forEach(v=>{x.fillStyle="#a7db69";x.beginPath();x.arc(v.x*scale,v.z*scale,2.6,0,Math.PI*2);x.fill();});
  x.restore();x.fillStyle="#eaf4ec";x.beginPath();x.arc(w/2,h/2,4.5,0,Math.PI*2);x.fill();
  x.strokeStyle="#b9f45a";x.lineWidth=2;x.beginPath();x.moveTo(w/2,h/2);x.lineTo(w/2+Math.sin(p.yaw)*12,h/2-Math.cos(p.yaw)*12);x.stroke();
 }
}
RR.UI=UI;
})();
