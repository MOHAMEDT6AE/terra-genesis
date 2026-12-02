// نظام المهام: سلسلة أهداف بتقود اللاعب من أول عصاية لحد منارة الأمل
export const QUESTS=[
 {id:'sticks',t:'اجمع 3 عصي',d:'العصي على الأرض جنب الأشجار — اتبع السهم الأخضر',p:g=>[Math.min(g.inv.stick,3),3]},
 {id:'stones',t:'اجمع 3 حجارة',d:'الحجارة الصغيرة على الأرض',p:g=>[Math.min(g.inv.stone,3),3]},
 {id:'fibers',t:'اجمع 2 ألياف نباتية',d:'نباتات خضرا طويلة',p:g=>[Math.min(g.inv.fiber,2),2]},
 {id:'axe',t:'اصنع فأس حجرية',d:'من زر «صناعة» فوق',p:g=>[g.inv.axe?1:0,1]},
 {id:'chop',t:'اقطع شجرة',d:'بالفأس أو حتى بإيدك بزر «هجوم»',p:g=>[Math.min(g.qc.chopped,1),1]},
 {id:'pick',t:'اصنع معول حجري',p:g=>[g.inv.pickaxe?1:0,1]},
 {id:'mine',t:'اكسر صخرة كبيرة',p:g=>[Math.min(g.qc.mined,1),1]},
 {id:'drink',t:'اشرب مية',d:'من النهر أو البحر أو بئر القرية',p:g=>[Math.min(g.qc.drank,1),1]},
 {id:'hunt',t:'اصطد أي حيوان',d:'الأرنب أسهلهم — اضرب بزر «هجوم»',p:g=>[Math.min(g.qc.kills,1),1]},
 {id:'fire',t:'اصنع وابنِ موقد نار',d:'صناعة ← موقد، وبعدين بناء',p:g=>[g.world.pieces.some(p=>p.type==='campfire')?1:0,1]},
 {id:'cook',t:'اشوي لحم على الموقد',d:'قرب من الموقد واضغط «تفاعل»',p:g=>[Math.min(g.qc.cooked,1),1]},
 {id:'base',t:'ابنِ 3 قطع لقاعدتك',d:'أرضية وجدار وسقف مثلاً',p:g=>[Math.min(g.world.pieces.length,3),3]},
 {id:'tame',t:'روّض ذئب أو خنزير',d:'محتاج 2 لحم نيء واضغط «تفاعل» جنبه',p:g=>[Math.min(g.qc.tamed,1),1]},
 {id:'armor',t:'اصنع درع جلدي',d:'محتاج جلود من الصيد',p:g=>[g.inv.armor?1:0,1]},
 {id:'golem',t:'اقتل غول الكهف الأسطوري',d:'جهّز سلاح ودرع وأكل — الكهف علامته ⛏ في البوصلة',p:g=>[g.golemKilled?1:0,1]},
 {id:'lab',t:'ابنِ المعمل',p:g=>[g.world.pieces.some(p=>p.type==='lab')?1:0,1]},
 {id:'vehicle',t:'اصنع مركبة',d:'موتوسيكل أو عربية من المعمل',p:g=>[(g.inv.moto>0||g.inv.car>0||g.vehicles.list.length>0)?1:0,1]},
 {id:'gen',t:'ابنِ مولد كهربا',p:g=>[g.world.pieces.some(p=>p.type==='generator')?1:0,1]},
 {id:'beacon',t:'ابنِ منارة الأمل ⚡',d:'قمّة الحضارة',p:g=>[g.beaconPlaced?1:0,1]},
];
export class Quests{
  constructor(){this.idx=0;}
  current(g){let i=this.idx;while(i<QUESTS.length){const q=QUESTS[i];const [n,t]=q.p(g);if(n>=t){i++;continue;}return {q,n,t,realIdx:i};}return null;}
  poll(g){const done=[];while(this.idx<QUESTS.length){const q=QUESTS[this.idx];const [n,t]=q.p(g);if(n>=t){done.push(q);this.idx++;}else break;}return done;}
}
