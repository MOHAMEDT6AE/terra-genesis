// نظام المهام: سلسلة قصيرة بتعلّم أساسيات الجزيرة
export const QUESTS=[
 {id:'sticks',t:'اجمع 3 عصي',d:'العصي على الأرض جنب الأشجار — اتبع السهم الأخضر',p:g=>[Math.min(g.inv.stick,3),3]},
 {id:'stones',t:'اجمع 3 حجارة',d:'الحجارة الصغيرة على الأرض',p:g=>[Math.min(g.inv.stone,3),3]},
 {id:'fibers',t:'اجمع 2 ألياف نباتية',d:'نباتات خضرا طويلة',p:g=>[Math.min(g.inv.fiber,2),2]},
 {id:'axe',t:'اصنع فأس حجرية',d:'من زر «صناعة» فوق',p:g=>[g.inv.axe?1:0,1]},
 {id:'chop',t:'اقطع شجرة واجمع خشب',d:'بالفأس أو حتى بإيدك بزر «هجوم»',p:g=>[Math.min(g.qc.chopped,1),1]},
 {id:'fire',t:'اصنع موقد نار وابنِه',d:'صناعة ← موقد نار، وبعدين زر «بناء» وضعه في مكان حلو',p:g=>[g.world.pieces.some(p=>p.type==='campfire')?1:0,1]},
];
export class Quests{
  constructor(){this.idx=0;}
  current(g){let i=this.idx;while(i<QUESTS.length){const q=QUESTS[i];const [n,t]=q.p(g);if(n>=t){i++;continue;}return {q,n,t,realIdx:i};}return null;}
  poll(g){const done=[];while(this.idx<QUESTS.length){const q=QUESTS[this.idx];const [n,t]=q.p(g);if(n>=t){done.push(q);this.idx++;}else break;}return done;}
}
