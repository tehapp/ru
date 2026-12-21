(function(){
const RR=window.RR=window.RR||{};
RR.CONFIG={
 title:"Россия РП",version:"1.0.0",storageKey:"rossiya-rp-save-v1",worldSize:520,
 playerStart:{x:0,z:12,yaw:0},
 quality:{
  low:{label:"Низкая",view:150,shadows:false,traffic:4,pedestrians:8,pixelRatio:1},
  medium:{label:"Средняя",view:235,shadows:true,traffic:8,pedestrians:16,pixelRatio:1.35},
  high:{label:"Высокая",view:330,shadows:true,traffic:13,pedestrians:25,pixelRatio:1.75}
 },
 skins:[
  {name:"Городской",desc:"Повседневный стиль",color:"#496d91",icon:"А"},
  {name:"Спортсмен",desc:"Спортивная одежда",color:"#a25b4b",icon:"С"},
  {name:"Бизнесмен",desc:"Деловой костюм",color:"#596477",icon:"Б"},
  {name:"Путешественник",desc:"Уличный образ",color:"#587c62",icon:"П"}
 ],
 vehicles:[
  {id:"vaz2107",name:"ВАЗ-2107",price:85000,speed:125,accel:13,fuel:48,hp:100,length:4.2,width:1.72,height:1.35,color:0xb8c0c9,shape:"sedan"},
  {id:"priora",name:"Lada Priora",price:145000,speed:155,accel:10,fuel:43,hp:100,length:4.35,width:1.74,height:1.38,color:0x9aa8ae,shape:"sedan"},
  {id:"vesta",name:"Lada Vesta",price:290000,speed:180,accel:8,fuel:55,hp:100,length:4.45,width:1.8,height:1.46,color:0x4e92a7,shape:"sedan"},
  {id:"bmwm5",name:"BMW M5 F90",price:1650000,speed:260,accel:5,fuel:68,hp:100,length:4.95,width:1.92,height:1.48,color:0x263e58,shape:"sport",premium:true},
  {id:"g63",name:"Mercedes-Benz G63",price:2450000,speed:220,accel:7,fuel:100,hp:100,length:4.8,width:2.05,height:1.92,color:0x343b42,shape:"suv",premium:true},
  {id:"uazpatriot",name:"УАЗ Patriot",price:510000,speed:155,accel:11,fuel:68,hp:100,length:4.75,width:1.9,height:1.9,color:0x64745e,shape:"suv"},
  {id:"p911",name:"Porsche 911",price:3150000,speed:290,accel:4,fuel:64,hp:100,length:4.55,width:1.88,height:1.3,color:0x9e343b,shape:"sport",premium:true},
  {id:"gazelle",name:"ГАЗель Next",price:420000,speed:145,accel:12,fuel:80,hp:100,length:5.7,width:2.05,height:2.25,color:0xe5e2d7,shape:"van"},
  {id:"truck",name:"КамАЗ тягач",price:980000,speed:115,accel:18,fuel:350,hp:100,length:8.4,width:2.5,height:3.1,color:0x5b7e67,shape:"truck",premium:true}
 ],
 businesses:[
  {id:"gas",name:"АЗС «Север»",price:650000,income:4200,tax:950,description:"Заправка у автомагистрали"},
  {id:"shop",name:"Магазин 24/7",price:420000,income:2700,tax:620,description:"Круглосуточный магазин"},
  {id:"food",name:"Городской ларёк",price:210000,income:1450,tax:350,description:"Точка у центрального рынка"},
  {id:"service",name:"СТО «Гараж»",price:780000,income:5100,tax:1150,description:"Ремонт и обслуживание авто"}
 ],
 homes:[
  {id:"flat1",name:"Квартира на Центральной",price:180000,x:137,z:120,type:"Квартира"},
  {id:"flat2",name:"Квартира у парка",price:260000,x:170,z:145,type:"Квартира"},
  {id:"house1",name:"Дом с гаражом",price:520000,x:205,z:115,type:"Дом"},
  {id:"house2",name:"Коттедж на окраине",price:980000,x:220,z:165,type:"Коттедж"}
 ],
 poi:[
  {id:"station",title:"Железнодорожный вокзал",type:"station",x:0,z:12,district:"Центр",color:0x9de451,desc:"Начало твоей истории"},
  {id:"cityhall",title:"Мэрия",type:"cityhall",x:0,z:-42,district:"Центр",color:0x68c8e8,desc:"Документы и государственные услуги"},
  {id:"bank",title:"Центральный банк",type:"bank",x:35,z:-30,district:"Центр",color:0x68c8e8,desc:"Счета, депозиты и налоги"},
  {id:"market",title:"Центральный рынок",type:"market",x:-38,z:-30,district:"Центр",color:0xffce73,desc:"Торговля, ресурсы и ларцы"},
  {id:"mine",title:"Шахта «Глубина»",type:"mine",x:-176,z:-142,district:"Промзона",color:0xffbd63,desc:"Добыча руды и редких материалов"},
  {id:"factory",title:"Завод «Северсталь»",type:"factory",x:-122,z:-145,district:"Промзона",color:0xffbd63,desc:"Работа на производстве"},
  {id:"trucker",title:"База дальнобойщиков",type:"trucker",x:-185,z:-95,district:"Промзона",color:0xffbd63,desc:"Грузовые рейсы по области"},
  {id:"economy",title:"Автосалон Эконом",type:"dealer",x:145,z:-123,district:"Автозона",color:0x9de451,desc:"Доступные автомобили"},
  {id:"premium",title:"Автосалон Премиум",type:"premiumDealer",x:197,z:-125,district:"Автозона",color:0x9de451,desc:"Автомобили высокого класса"},
  {id:"marketcars",title:"Автобазар",type:"marketcars",x:145,z:-72,district:"Автозона",color:0x9de451,desc:"Площадка личного транспорта"},
  {id:"service",title:"СТО «Гараж»",type:"service",x:192,z:-72,district:"Автозона",color:0x9de451,desc:"Ремонт и тюнинг"},
  {id:"gas",title:"АЗС «Север»",type:"gas",x:105,z:-58,district:"Автозона",color:0x9de451,desc:"Заправка автомобиля"},
  {id:"police",title:"Полицейский участок",type:"police",x:-165,z:135,district:"Опасный район",color:0x75b8ff,desc:"Служба полиции и штрафы"},
  {id:"guram",title:"Гурам",type:"guram",x:-205,z:92,district:"Опасный район",color:0xff727f,desc:"Решение вопросов с розыском"},
  {id:"range",title:"Городской тир",type:"range",x:-105,z:150,district:"Опасный район",color:0xff727f,desc:"Тренировочная площадка"},
  {id:"ammo",title:"Спорт-магазин",type:"ammo",x:-75,z:150,district:"Опасный район",color:0xff727f,desc:"Экипировка и расходники"},
  {id:"homes",title:"Жилой квартал",type:"homes",x:155,z:145,district:"Жилой квартал",color:0x9de451,desc:"Покупка недвижимости"}
 ],
 items:[
  {id:"ore",name:"Железная руда",weight:2,value:120},{id:"coal",name:"Уголь",weight:1,value:70},
  {id:"crystal",name:"Кристалл",weight:1,value:900},{id:"scrap",name:"Металлолом",weight:2,value:95},
  {id:"gpu",name:"Видеокарта",weight:3,value:65000},{id:"coolant",name:"Охлаждающая жидкость",weight:2,value:1800},
  {id:"toolkit",name:"Набор инструментов",weight:4,value:2600},{id:"accessory",name:"Редкий аксессуар",weight:1,value:4500},{id:"medkit",name:"Аптечка",weight:1,value:600}
 ],
 questSteps:[
  {title:"Первые шаги",text:"Поговори с дежурным на вокзале и получи паспорт.",action:"passport",reward:1500},
  {title:"Свобода передвижения",text:"Загляни в Мэрию и оформи водительские права.",action:"license",reward:2500},
  {title:"Первый автомобиль",text:"Купи автомобиль в автосалоне Эконом.",action:"car",reward:7000},
  {title:"Свой угол",text:"Приобрети первую квартиру в жилом квартале.",action:"home",reward:12000},
  {title:"Город возможностей",text:"Открой бизнес или установи первую майнинг-ферму.",action:"enterprise",reward:20000}
 ]
};
RR.util={
 clamp:(v,a,b)=>Math.max(a,Math.min(b,v)),lerp:(a,b,t)=>a+(b-a)*t,
 dist2:(x1,z1,x2,z2)=>{const dx=x1-x2,dz=z1-z2;return dx*dx+dz*dz;},
 money:v=>Math.round(v).toLocaleString("ru-RU")+" ₽",
 timeString:h=>String(Math.floor(h)%24).padStart(2,"0")+":"+String(Math.floor((h%1)*60)).padStart(2,"0"),
 uid:()=>Math.random().toString(36).slice(2,10),
 escape:s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])),
 rnd:(a,b)=>a+Math.random()*(b-a)
};
})();
