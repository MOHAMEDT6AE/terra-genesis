const $=(h)=>{const d=document.createElement('div');d.innerHTML=h.trim();return d.firstChild;};
import { icon, iconImg } from './icons.js';
export const PIECE_NAMES={floor:'أرضية',wall:'جدار',door:'باب',roof:'سقف',campfire:'موقد',furnace:'فرن',workbench:'طاولة عمل',lab:'معمل',generator:'مولد كهربا',lamp:'عمود نور',beacon:'منارة الأمل'};
export const ITEM_NAMES={stick:'عصا',stone:'حجر',fiber:'ألياف نباتية',berry:'توت',water:'ماء'};
export const RES_NAMES={wood:'خشب',stick:'عصي',stone:'حجارة',fiber:'ألياف',hide:'جلد',fang:'ناب',crystal:'كريستال',mountHeart:'قلب الجبل',copper:'خام نحاس',iron:'خام حديد',copperIngot:'سبيكة نحاس',ironIngot:'سبيكة حديد'};
const RES_ICON={wood:'wood',stick:'stick',stone:'stone',fiber:'fiber',hide:'hide',fang:'fang',crystal:'crystal',mountHeart:'mountHeart',copper:'copper',iron:'iron',copperIngot:'copperIngot',ironIngot:'ironIngot'};
const WPN={spear:'رمح حجري',sword:'سيف حجري',ironSword:'سيف حديدي',bow:'قوس صيد'};
const TOOL_ICONS={axe:'فأس حجرية',pickaxe:'معول حجري',ironPick:'معول حديدي',armor:'درع جلدي'};
function statRow(kind,iconOn,iconOff,n=10){
  let imgs='';for(let i=0;i<n;i++)imgs+=`<img src="${icon(iconOn,36)}" data-on="${icon(iconOn,36)}" data-off="${icon(iconOff,36)}" alt="">`;
  return `<div class="tg-srow" data-k="${kind}">${imgs}</div>`;
}
export class UI{
  constructor(root,cb){
    this.root=root;this.cb=cb;
    this.hud=$(`<div class="tg-hud" hidden>
      <div class="tg-stats">${statRow('health','heart','heart_off')}${statRow('hunger','drum','drum_off')}${statRow('thirst','drop','drop_off')}
        <div class="tg-srow tg-stam" data-k="stamina"><img src="${icon('bolt',36)}" alt=""><b><s></s></b></div>
      </div>
      <div class="tg-clock"><span class="tg-day"></span><span class="tg-time"></span><span class="tg-place"></span><span class="tg-wpn"></span></div>
      <div class="tg-compass"><div class="tg-cmp-in"></div></div>
      <div class="tg-quest" role="button"><span class="tg-q-t"></span></div>
      <div class="tg-top-btns"><button type="button" class="tg-ib" data-a="craft">🛠 صناعة</button><button type="button" class="tg-ib" data-a="build">🧱 بناء</button><button type="button" class="tg-ib" data-a="bag">🎒 حقيبة</button><button type="button" class="tg-ib" data-a="pause">☰</button></div>
      <div class="tg-toasts"></div>
      <div class="tg-prompt" hidden></div>
      <div class="tg-hint"></div>
      <div class="tg-marker" hidden><span class="tg-mk-ic"></span><span class="tg-mk-tx"></span></div>
    </div>`);
    root.appendChild(this.hud);
    this.srows={};this.hud.querySelectorAll('.tg-srow').forEach(r=>this.srows[r.dataset.k]=r);
    this.stamFill=this.srows.stamina.querySelector('s');
    this.dayEl=this.hud.querySelector('.tg-day');this.timeEl=this.hud.querySelector('.tg-time');this.placeEl=this.hud.querySelector('.tg-place');this.wpnEl=this.hud.querySelector('.tg-wpn');
    this.toasts=this.hud.querySelector('.tg-toasts');this.prompt=this.hud.querySelector('.tg-prompt');this.hint=this.hud.querySelector('.tg-hint');
    this.marker=this.hud.querySelector('.tg-marker');this.markerIc=this.marker.querySelector('.tg-mk-ic');this.markerTx=this.marker.querySelector('.tg-mk-tx');
    this.cmpIn=this.hud.querySelector('.tg-cmp-in');this.questEl=this.hud.querySelector('.tg-quest');this.questTx=this.hud.querySelector('.tg-q-t');
    this.questEl.addEventListener('click',()=>cb.quests());
    this.hud.querySelector('[data-a=pause]').addEventListener('click',()=>cb.pause());
    this.hud.querySelector('[data-a=bag]').addEventListener('click',()=>cb.bag());
    this.hud.querySelector('[data-a=craft]').addEventListener('click',()=>cb.craft());
    this.hud.querySelector('[data-a=build]').addEventListener('click',()=>cb.build());
    this.bb=$(`<div class="tg-buildbar" hidden><div class="tg-bb-pieces"></div><div class="tg-bb-ctl"><button type="button" data-a="rot">تدوير</button><button type="button" data-a="ok" class="ok">ضع</button><button type="button" data-a="dem">هدم</button><button type="button" data-a="x">إلغاء</button></div></div>`);root.appendChild(this.bb);
    this.bb.querySelector('[data-a=rot]').addEventListener('click',()=>cb.buildRot());this.bb.querySelector('[data-a=ok]').addEventListener('click',()=>cb.buildPlace());this.bb.querySelector('[data-a=x]').addEventListener('click',()=>cb.buildExit());this.bb.querySelector('[data-a=dem]').addEventListener('click',()=>cb.buildDemo());
    this.flash=$(`<div class="tg-flash"></div>`);root.appendChild(this.flash);
    this.screen=null;this.rot=$(`<div class="tg-rotate" hidden>لف الموبايل أفقي عشان تلعب أحسن</div>`);root.appendChild(this.rot);
  }
  showHud(on){this.hud.hidden=!on;}
  setBars(s){
    for(const k of ['health','hunger','thirst']){const row=this.srows[k];const n=Math.ceil(Math.max(0,Math.min(100,s[k]))/10);
      row.querySelectorAll('img').forEach((im,i)=>{const t=i>=n?im.dataset.off:im.dataset.on;if(im.getAttribute('src')!==t)im.setAttribute('src',t);});
      row.classList.toggle('low',s[k]<22);}
    this.stamFill.style.width=Math.max(0,Math.min(100,s.stamina))+'%';this.srows.stamina.classList.toggle('low',s.stamina<22);
  }
  setWeapon(t){this.wpnEl.textContent=t||'';}
  setQuest(t){this.questTx.textContent=t||'';}
  setCompass(es){let h='';for(const e of es)h+=`<span class="${e.cls}" style="left:${(e.x*100).toFixed(1)}%">${e.ch}</span>`;this.cmpIn.innerHTML=h;}
  quests(list,idx,back){const rows=list.map((q,i)=>{const st=i<idx?'✅':i===idx?'▶️':'🔒';return `<div class="tg-q-item ${i<idx?'done':i===idx?'cur':''}"><span class="tg-q-st">${st}</span><div><b>${q.t}</b>${q.d?`<small>${q.d}</small>`:''}</div></div>`;}).join('');
    this.show(`<div class="tg-title2">📋 المهام</div><div class="tg-reclist">${rows}</div><div class="tg-menu-btns"><button class="tg-mbtn tg-primary" data-a="back" type="button">رجوع</button></div>`,s=>s.querySelector('[data-a=back]').addEventListener('click',back));}
  setClock(day,h,place,stage){this.dayEl.textContent='اليوم '+day;const hh=Math.floor(h),mm=Math.floor((h-hh)*60);const ap=hh>=12?'م':'ص';const h12=((hh+11)%12)+1;this.timeEl.textContent=`${h12}:${String(mm).padStart(2,'0')} ${ap}`;this.placeEl.textContent=(place||'')+(stage?' • '+stage:'');}
  setMarker(x,y,label,kind,edge){if(!label){this.marker.hidden=true;return;}
    this.marker.hidden=false;this.marker.style.left=x+'px';this.marker.style.top=y+'px';
    this.marker.className='tg-marker '+(kind||'')+(edge?' edge':'');
    this.markerIc.textContent=kind==='res'?'⛏':'▼';this.markerTx.textContent=label;}
  victory(stats,cb){this.show(`<div class="tg-title2" style="color:#ffd700">⚡ فجر الحضارة ⚡</div><p class="tg-lore">منارة الأمل بتنور سماء تيرا. من عصا وحجر... بنيت بداية حضارة جديدة. العالم هيكبر من هنا.</p><div class="tg-set"><div class="tg-row"><label>الأيام اللي عشتها</label><b>${stats.days}</b></div><div class="tg-row"><label>قطع البناء</label><b>${stats.pieces}</b></div><div class="tg-row"><label>المركبات</label><b>${stats.vehicles}</b></div></div><div class="tg-menu-btns"><button class="tg-mbtn tg-primary" data-a="go" type="button">كمّل اللعب</button></div>`,s=>{s.querySelector('[data-a=go]').addEventListener('click',cb);});}
  toast(t,kind=''){const el=$(`<div class="tg-toast ${kind}"></div>`);el.textContent=t;this.toasts.appendChild(el);setTimeout(()=>el.classList.add('out'),2600);setTimeout(()=>el.remove(),3200);while(this.toasts.children.length>4)this.toasts.firstChild.remove();}
  setPrompt(t){if(t){this.prompt.hidden=false;this.prompt.textContent=t;}else this.prompt.hidden=true;}
  setHint(t){this.hint.textContent=t||'';}
  damage(kind){this.flash.className='tg-flash '+kind;void this.flash.offsetWidth;this.flash.classList.add('go');}
  clear(){if(this.screen){this.screen.remove();this.screen=null;}}
  show(html,bind){this.clear();this.marker.hidden=true;const s=$(`<div class="tg-screen">${html}</div>`);this.root.appendChild(s);this.screen=s;if(bind)bind(s);return s;}
  loading(){return this.show(`<div class="tg-logo">TERRA GENESIS</div><div class="tg-sub">تيرا جينيسس</div><div class="tg-loadbar"><div class="tg-loadfill"></div></div><div class="tg-loadtxt">جاري تكوين العالم...</div>`);}
  setLoad(p,t){if(!this.screen)return;const f=this.screen.querySelector('.tg-loadfill');if(f)f.style.width=Math.round(p*100)+'%';if(t){const x=this.screen.querySelector('.tg-loadtxt');if(x)x.textContent=t;}}
  menu(hasSave){
    this.show(`<div class="tg-logo">TERRA GENESIS</div><div class="tg-sub">من الحجر للحضارة</div>
      <div class="tg-story">بعد «الصمت العظيم» اختفت الحضارة. أنت لوحدك على جزيرة تيرا. ابدأ من عصا وحجر... وابني العالم من جديد.</div>
      <div class="tg-menu-btns">
      ${hasSave?'<button class="tg-mbtn tg-primary" data-a="cont" type="button">متابعة اللعب</button>':''}
      <button class="tg-mbtn ${hasSave?'':'tg-primary'}" data-a="new" type="button">${hasSave?'لعبة جديدة':'ابدأ اللعب'}</button>
      <button class="tg-mbtn" data-a="settings" type="button">الإعدادات</button>
      <button class="tg-mbtn" data-a="help" type="button">طريقة اللعب</button></div>
      <div class="tg-ver">المرحلة 9: المهام والبوصلة والكنوز</div>`,s=>{
      s.querySelectorAll('[data-a]').forEach(b=>b.addEventListener('click',()=>this.cb.menuAction(b.dataset.a)));});
  }
  pauseMenu(){this.show(`<div class="tg-title2">متوقف مؤقتاً</div><div class="tg-menu-btns">
    <button class="tg-mbtn tg-primary" data-a="resume" type="button">استئناف</button>
    <button class="tg-mbtn" data-a="bag" type="button">الحقيبة</button>
    <button class="tg-mbtn" data-a="settings" type="button">الإعدادات</button>
    <button class="tg-mbtn" data-a="help" type="button">طريقة اللعب</button>
    <button class="tg-mbtn" data-a="save" type="button">حفظ الآن</button></div>`,s=>{s.querySelectorAll('[data-a]').forEach(b=>b.addEventListener('click',()=>this.cb.pauseAction(b.dataset.a)));});}
  help(back){this.show(`<div class="tg-title2">طريقة اللعب</div><div class="tg-help">
    <p>• الجويستيك على الشمال للحركة، واسحب على اليمين لتحريك الكاميرا.</p>
    <p>• المهام 📋 فوق على اليمين بترشدك خطوة بخطوة من أول عصاية لحد منارة الأمل. اضغط عليها تشوف القائمة كلها.</p>
    <p>• البوصلة فوق في النص بتوريك الاتجاهات (ش/ق/ج/غ) وأماكن مهمة: 🏚 قرية مهجورة، ⛏ كهف، 🔥 موقدك.</p>
    <p>• صناديق الكنز 📦 في القرى المهجورة وجوّه الكهوف — فيها غنائم جاهزة.</p>
    <p>• الأرانب سريعة وسهلة للصيد الأول. خد بالك من الدببة في المرتفعات — قوية بس غنيمتها كبيرة.</p>
    <p>• زر «هجوم» الأحمر شغال دايماً: اضرب بإيدك الأشجار والصخور والحيوانات من غير أي أداة. السهم ▼ الأخضر على الشاشة بيدلك على أقرب حاجة تجمعها.</p>
    <p>• زر «قفز» و«ركض» (اضغط للتثبيت). الجري بيستهلك طاقة.</p>
    <p>• قرب من العصي والحجارة والألياف وشجيرات التوت واضغط «تفاعل».</p>
    <p>• اشرب من البحر القريب أو النهر (قف على الشاطئ واضغط «تفاعل»). مية البحر مالحة وبتتعبك، اشرب من النهر أو البئر.</p>
    <p>• بعد ما تجمع عصي وحجارة وألياف: «صناعة» ← فأس ومعول. بالفأس اقطع الأشجار أسرع وبالمعول اكسر الصخور أسرع.</p>
    <p>• «بناء»: اختار قطعة (أرضية، جدار، باب، سقف، موقد)، لف بالشخصية لتحديد المكان، «تدوير» للجدران، وبعدين «ضع». زر «هدم» يفكك أقرب قطعة ويرجعها للحقيبة.</p>
    <p>• الصيد: اصنع رمح أو سيف أو قوس من «صناعة»، جهّزه من «الحقيبة». الغزال بيهرب، الخنزير بيهجم لو قربت منه، والذئاب بتصطاد بالليل.</p>
    <p>• النار بتحميك: الذئاب بتخاف تيجي جنب الموقد. اشوي اللحم النيء على الموقد (قرب منه واضغط «تفاعل»).</p>
    <p>• اللحم النيء خطر على صحتك، المشوي بيشبع أكتر. اصنع درع جلدي من جلود الصيد عشان تقلل ضرر الهجمات.</p>
    <p>• الترويض: لو معاك 2 لحم نيء وقربت من ذئب أو خنزير مش هجومي، هتقدر تروّضه — هيتبعك ويدافع عنك.</p>
    <p>• الكهوف: في الجبال كهوف فيها كريستالات مضيئة. بس خد بالك: في كهف بيحرسه غول أسطوري ضخم. قتله صعب، جهّز سلاح ودرع وأكل.</p>
    <p>• التعدين: صخور النحاس (برتقالية) في المرتفعات وصخور الحديد (غامقة) جنب الكهوف. اكسرها بالمعول، ابني «فرن صهر»، واصهر الخام بخشب.</p>
    <p>• ابني «طاولة عمل» وجنبها تقدر تصنع السيف والمعول الحديدي من السبايك.</p>
    <p>• بعد ما تقتل غول الكهف وتاخد «قلب الجبل»: ابني «معمل» واصنع موتوسيكل أو عربية، انشرها من الحقيبة واركبها بزر «تفاعل».</p>
    <p>• جنب المعمل تقدر تصنع «مولد كهربا» و«عمود نور» بينور بالليل. الهدف الأخير: «منارة الأمل» — ابنيها وتبدأ الحضارة من جديد.</p>
    <p>• راقب تقدمك في شريط الحالة فوق: من العصر الحجري لفجر الحضارة.</p>
    <p>• راقب القلوب ❤ والأكل والمية والطاقة تحت. لو الجوع أو العطش وصلوا صفر، الصحة هتقل.</p>
    <p>• ادخل القرى المهجورة، فيها أوراق بتحكي القصة.</p>
    <p>• على الكمبيوتر: WASD حركة، مسافة قفز، Shift ركض، E تفاعل، Q هجوم.</p></div>
    <div class="tg-menu-btns"><button class="tg-mbtn tg-primary" data-a="back" type="button">رجوع</button></div>`,s=>s.querySelector('[data-a=back]').addEventListener('click',back));}
  settings(st,change,back,reset){
    const q=st.quality;this.show(`<div class="tg-title2">الإعدادات</div><div class="tg-set">
     <div class="tg-row"><label>جودة الرسوم</label><div class="tg-seg" data-k="quality"><button type="button" data-v="low" class="${q==='low'?'on':''}">منخفضة</button><button type="button" data-v="medium" class="${q==='medium'?'on':''}">متوسطة</button><button type="button" data-v="high" class="${q==='high'?'on':''}">عالية</button></div></div>
     <div class="tg-row"><label>حد الإطارات</label><div class="tg-seg" data-k="fps"><button type="button" data-v="30" class="${st.fps==30?'on':''}">30</button><button type="button" data-v="60" class="${st.fps==60?'on':''}">60</button></div></div>
     <div class="tg-row"><label>حجم الأزرار</label><input type="range" min="70" max="140" value="${Math.round(st.uiScale*100)}" data-k="uiScale"></div>
     <div class="tg-row"><label>حساسية الكاميرا</label><input type="range" min="40" max="200" value="${Math.round(st.sens*100)}" data-k="sens"></div>
     <div class="tg-row"><label>الصوت</label><div class="tg-seg" data-k="sound"><button type="button" data-v="1" class="${st.sound!==false?'on':''}">شغال</button><button type="button" data-v="0" class="${st.sound===false?'on':''}">مقفول</button></div></div>
    </div><div class="tg-menu-btns"><button class="tg-mbtn tg-primary" data-a="back" type="button">رجوع</button>${reset?'<button class="tg-mbtn tg-danger" data-a="reset" type="button">مسح الحفظ</button>':''}</div>`,s=>{
      s.querySelectorAll('.tg-seg').forEach(seg=>seg.querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>{seg.querySelectorAll('button').forEach(x=>x.classList.remove('on'));b.classList.add('on');const k=seg.dataset.k;change(k,k==='fps'?+b.dataset.v:k==='sound'?b.dataset.v==='1':b.dataset.v);})));
      s.querySelectorAll('input[type=range]').forEach(r=>r.addEventListener('input',()=>change(r.dataset.k,+r.value/100)));
      s.querySelector('[data-a=back]').addEventListener('click',back);
      const rs=s.querySelector('[data-a=reset]');if(rs){let armed=false;rs.addEventListener('click',()=>{if(!armed){armed=true;rs.textContent='اضغط تاني للتأكيد';setTimeout(()=>{armed=false;rs.textContent='مسح الحفظ';},3000);}else{reset();}});}
    });}
  slot(k,n,name,extra=''){return `<div class="tg-slot2 ${n>0?'':'dim'}" ${extra}>${iconImg(RES_ICON[k]||k)}<b>${n}</b><span>${name}</span></div>`;}
  bag(inv,equip,cb){
    const resKeys=Object.keys(RES_NAMES);
    const rows=resKeys.filter(k=>(inv[k]||0)>0||['wood','stick','stone','fiber'].includes(k)).map(k=>this.slot(k,inv[k]||0,RES_NAMES[k])).join('');
    const tools=Object.keys(TOOL_ICONS).filter(k=>inv[k]>0).map(k=>`<div class="tg-slot2">${iconImg(k)}<span>${TOOL_ICONS[k]}</span></div>`).join('')||'<div class="tg-sub dim-t">مفيش أدوات لسه — اصنع من «صناعة»</div>';
    const pl=Object.entries(inv.place||{}).filter(([k,v])=>v>0).map(([k,v])=>`<div class="tg-slot2">${iconImg(k)}<b>${v}</b><span>${PIECE_NAMES[k]}</span></div>`).join('');
    const wpns=Object.keys(WPN).filter(k=>inv[k]>0).map(k=>`<div class="tg-rec"><div class="tg-rec-ic">${iconImg(k)}</div><div><b>${WPN[k]}</b><small>${k==='bow'?`السهام: ${inv.arrow||0}`:''}</small></div><button type="button" class="tg-mbtn ${equip===k?'':'tg-primary'}" data-eq="${k}">${equip===k?'مجهّز':'جهّز'}</button></div>`).join('');
    const food=[];
    if((inv.meatCooked||0)>0)food.push(`<div class="tg-rec"><div class="tg-rec-ic">${iconImg('meatCooked')}</div><div><b>لحم مشوي ×${inv.meatCooked}</b><small>+40 جوع</small></div><button type="button" class="tg-mbtn tg-primary" data-eat="meatCooked">كل</button></div>`);
    if((inv.meatRaw||0)>0)food.push(`<div class="tg-rec"><div class="tg-rec-ic">${iconImg('meatRaw')}</div><div><b>لحم نيء ×${inv.meatRaw}</b><small>+8 جوع، -4 صحة (خطر)</small></div><button type="button" class="tg-mbtn" data-eat="meatRaw">كل</button></div>`);
    this.show(`<div class="tg-title2">🎒 الحقيبة</div><div class="tg-bag">${rows}</div><div class="tg-sub">الأدوات</div><div class="tg-bag">${tools}</div>
      ${wpns?'<div class="tg-sub">الأسلحة</div><div class="tg-reclist">'+wpns+'</div>':''}
      ${food.length?'<div class="tg-sub">الأكل</div><div class="tg-reclist">'+food.join('')+'</div>':''}
      ${(inv.moto>0||inv.car>0)?'<div class="tg-sub">المركبات</div><div class="tg-reclist">'+[inv.moto>0?`<div class="tg-rec"><div class="tg-rec-ic">${iconImg('moto')}</div><div><b>موتوسيكل</b></div><button type="button" class="tg-mbtn tg-primary" data-dep="moto">انشر</button></div>`:'',inv.car>0?`<div class="tg-rec"><div class="tg-rec-ic">${iconImg('car')}</div><div><b>عربية</b></div><button type="button" class="tg-mbtn tg-primary" data-dep="car">انشر</button></div>`:''].filter(Boolean).join('')+'</div>':''}
      ${pl?'<div class="tg-sub">قطع للبناء</div><div class="tg-bag">'+pl+'</div>':''}
      <div class="tg-menu-btns"><button class="tg-mbtn tg-primary" data-a="back" type="button">رجوع</button></div>`,s=>{
      s.querySelector('[data-a=back]').addEventListener('click',cb.back);
      s.querySelectorAll('[data-eq]').forEach(b=>b.addEventListener('click',()=>cb.onEquip(b.dataset.eq)));
      s.querySelectorAll('[data-eat]').forEach(b=>b.addEventListener('click',()=>cb.onEat(b.dataset.eat)));
      s.querySelectorAll('[data-dep]').forEach(b=>b.addEventListener('click',()=>cb.onDeploy(b.dataset.dep)));});}
  craft(recipes,inv,onCraft,back,nearBench,nearLab){
    const chip=(k,v)=>`<span class="tg-chip ${(inv[k]||0)>=v?'ok':'no'}">${iconImg(RES_ICON[k]||k)}<i>${inv[k]||0}/${v}</i></span>`;
    const rows=recipes.map(r=>{const ok=r.can(inv);const have=r.once&&r.owned(inv);const benchBlock=(r.bench&&!nearBench)||(r.lab&&!nearLab);
      const req=Object.entries(r.cost).map(([k,v])=>chip(k,v)).join('');
      return `<div class="tg-rec"><div class="tg-rec-ic">${iconImg(r.id)}</div><div class="tg-rec-tx"><b>${r.name}</b><small>${r.desc}</small><div class="tg-req">${req}</div>${benchBlock?`<div class="tg-req"><span class="no">⚒ محتاج تكون جنب ${r.lab?'المعمل':'طاولة عمل'}</span></div>`:''}</div><button type="button" class="tg-mbtn ${ok&&!have&&!benchBlock?'tg-primary':'is-off'}" data-id="${r.id}">${have?'معاك':'اصنع'}</button></div>`;}).join('');
    this.show(`<div class="tg-title2">🛠 الصناعة</div><div class="tg-reclist">${rows}</div><div class="tg-menu-btns"><button class="tg-mbtn" data-a="back" type="button">رجوع</button></div>`,s=>{
      s.querySelectorAll('[data-id]').forEach(b=>b.addEventListener('click',()=>{if(b.classList.contains('is-off'))return;onCraft(b.dataset.id);}));
      s.querySelector('[data-a=back]').addEventListener('click',back);});}
  buildBar(on,inv,sel,pick,demo){this.bb.hidden=!on;if(!on)return;const box=this.bb.querySelector('.tg-bb-pieces');box.innerHTML='';
    for(const t of ['floor','wall','door','roof','campfire','furnace','workbench','lab','generator','lamp','beacon']){const n=(inv.place&&inv.place[t])||0;const b=document.createElement('button');b.type='button';b.className=(t===sel&&!demo?'on ':'')+(n?'':'empty');b.innerHTML=`${iconImg(t)}<i>${n}</i>`;b.title=PIECE_NAMES[t];b.addEventListener('click',()=>pick(t));box.appendChild(b);}this.bb.querySelector('[data-a=dem]').className=demo?'on dem':'';}
  note(n,back){this.show(`<div class="tg-title2">${n.title}</div><div class="tg-note">${n.text}</div><div class="tg-menu-btns"><button class="tg-mbtn tg-primary" data-a="back" type="button">تمام</button></div>`,s=>s.querySelector('[data-a=back]').addEventListener('click',back));}
  dead(again){this.show(`<div class="tg-title2">انتهت رحلتك</div><div class="tg-sub">البقاء صعب. ارجع وجرب تاني.</div><div class="tg-menu-btns"><button class="tg-mbtn tg-primary" data-a="again" type="button">حاول مرة تانية</button></div>`,s=>s.querySelector('[data-a=again]').addEventListener('click',again));}
}
