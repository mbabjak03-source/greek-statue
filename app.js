import {openStore} from './store.js';
import {parseMeal,combine,mealName} from './foods.js';
import {lookup,ean,digits,readCode,liveScan} from './barcode.js';
import {openSync} from './sync.js';
import {estimate,getKey,getModel,setKey} from './claude.js';

const $=i=>document.getElementById(i);
const el=(t,p={},...k)=>{const e=document.createElement(t);for(const a in p)a in e?e[a]=p[a]:e.setAttribute(a,p[a]);e.append(...k);return e};
const pad=n=>String(n).padStart(2,'0');
const iso=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const dt=s=>{const[a,b,c]=s.split('-');return new Date(+a,b-1,+c,12)};
const today=()=>iso(new Date());
const shift=(s,n)=>{const d=dt(s);d.setDate(d.getDate()+n);return iso(d)};
const days=(a,b)=>Math.round((dt(b)-dt(a))/864e5);
const num=v=>{const n=parseFloat(String(v??'').replace(',','.'));return Number.isFinite(n)&&n>=0?n:0};
const r1=n=>Math.round(n*10)/10,fmt=n=>Math.round(n).toLocaleString('en-GB');
const long=s=>dt(s).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'});
const uid=()=>'i'+Date.now().toString(36)+Math.random().toString(36).slice(2,7);

// ---- state ----
const store=openStore(()=>toast('Storage is full or blocked, so that was not saved.'));
const db=store;
const S={day:null,tab:'food',range:'all',all:false,days:{},weights:{},foods:{},set:{}};
let review=null,ctl=null;
const day=()=>S.day||today();
const live=d=>Object.entries(S.days[d]?.items||{}).filter(([,i])=>!i.gone).sort((a,b)=>String(a[1].at).localeCompare(String(b[1].at)));
const sum=d=>live(d).reduce((t,[,i])=>{for(const k of['kcal','p','c','f'])t[k]+=num(i[k]);return t},{kcal:0,p:0,c:0,f:0});
const wlist=()=>Object.values(S.weights).filter(w=>/^\d{4}-\d\d-\d\d$/.test(w.date)&&num(w.kg)).sort((a,b)=>a.date.localeCompare(b.date));

// ---- saving: one write at a time, merged so two open tabs don't overwrite each other ----
let chain=Promise.resolve();
const queue=f=>{const p=chain.then(f);chain=p.catch(()=>{});return p};
const put=(path,data)=>queue(async()=>{const ref=db.doc(path);
  try{await ref.update(data)}catch(e){if(e.code!=='invalid_argument')throw e;const s=await ref.get();if(s.exists)throw e;await ref.set(data)}});
const saveFail=e=>toast(e?.code==='quota_exceeded'?'Storage is full, so that was not saved.':'That was not saved. Try again.');

let tt;
function toast(msg,undo){const t=$('toast');t.firstChild.textContent=msg;t.lastChild.hidden=!undo;t.lastChild.onclick=()=>{t.hidden=true;undo?.()};t.hidden=false;clearTimeout(tt);tt=setTimeout(()=>t.hidden=true,undo?8000:5000)}
function status(msg,stop){const s=$('status');s.hidden=!msg;s.firstElementChild.textContent=msg||'';$('stop').textContent=stop?'Stop':'OK'}

// ---- drawing ----
function drawDay(){
  const d=day(),t=sum(d),goal=num(S.set.kcal),prot=num(S.set.protein);
  $('dayname').textContent=d===today()?'Today':d===shift(today(),-1)?'Yesterday':dt(d).toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short'});
  $('next').disabled=d>=today();
  $('eaten').textContent=fmt(t.kcal);
  const left=goal-t.kcal;
  $('left').textContent=!goal?'kcal eaten':left>=0?`kcal eaten, ${fmt(left)} left`:`kcal eaten, ${fmt(-left)} past ${fmt(goal)}`;
  $('macro').replaceChildren(...[['Protein',t.p,prot],['Carbs',t.c],['Fat',t.f]].map(([n,v,g])=>el('div',{},el('b',{textContent:Math.round(v)+(g?'/'+g:'')+' g'}),el('span',{textContent:n}))));
  $('fill').setAttribute('y',224-208*Math.min(1,goal?t.kcal/goal:0));
  const L=live(d);
  $('none').hidden=L.length>0;$('items').hidden=!L.length;
  $('items').replaceChildren(...L.map(([id,i])=>el('li',{},
    el('button',{className:'item',onclick:()=>openReview({day:d,id,items:[{...i}]})},
      el('b',{textContent:i.n}),el('b',{textContent:fmt(num(i.kcal))}),
      el('small',{textContent:[i.q,num(i.g)?fmt(i.g)+' g':'',{label:'from the label',web:'Open Food Facts',estimate:'estimate'}[i.src]].filter(Boolean).join(', ')}),
      el('small',{textContent:Math.round(num(i.p))+' g protein'})),
    el('button',{className:'bare',textContent:'✕','aria-label':'Remove '+i.n,onclick:()=>remove(d,id,i.n)}))));
  drawWeek();drawChips();
}
function drawWeek(){
  const goal=num(S.set.kcal),T=today(),D=[...Array(7)].map((_,i)=>shift(T,i-6)),V=D.map(d=>sum(d).kcal),max=Math.max(goal*1.25,...V,1);
  $('week').replaceChildren(...D.map((d,i)=>{
    const bar=el('i',{},el('s',{style:`height:${V[i]/max*100}%`}));if(goal)bar.append(el('u',{style:`bottom:${goal/max*100}%`}));
    return el('button',{onclick:()=>{S.day=d===T?null:d;drawDay();scrollTo(0,0)}},el('span',{textContent:V[i]?fmt(V[i]):'–'}),bar,el('span',{textContent:dt(d).toLocaleDateString('en-GB',{weekday:'short'})}))}));
  $('learn').textContent=learn();
}
// Real maintenance = average intake minus energy equivalent of the weight trend (7,700 kcal per kg).
function burn(){
  const T=today(),from=shift(T,-28);
  const eat=Object.keys(S.days).filter(d=>d>=from&&d<T).map(d=>sum(d).kcal).filter(k=>k>=1000);
  const w=wlist().filter(x=>x.date>=from).map(x=>[days(from,x.date),num(x.kg)]);
  const out={eat:eat.length,w:w.length};
  if(eat.length<12||w.length<5||w.at(-1)[0]-w[0][0]<12)return out;
  const mx=w.reduce((s,a)=>s+a[0],0)/w.length,my=w.reduce((s,a)=>s+a[1],0)/w.length;
  const slope=w.reduce((s,a)=>s+(a[0]-mx)*(a[1]-my),0)/w.reduce((s,a)=>s+(a[0]-mx)**2,0);
  out.kcal=Math.round((eat.reduce((a,b)=>a+b)/eat.length-slope*7700)/10)*10;out.week=slope*7;return out;
}
function learn(){const b=burn();
  if(b.kcal)return `Going by your last four weeks, you burn about ${fmt(b.kcal)} kcal a day and your weight is moving ${b.week>=0?'+':'−'}${Math.abs(b.week).toFixed(2)} kg a week. For ${num(S.set.pace)||0.25} kg down a week, aim for about ${fmt(b.kcal-(num(S.set.pace)||0.25)*1100)}.`;
  if(!num(S.set.kcal))return 'Set a daily calorie target under Settings and it shows here as a dashed line.';
  return `The dashed line is your target. Your real daily burn shows here after 12 full days of food and 5 weigh-ins. So far: ${b.eat} and ${b.w}.`}

function known(){ // earlier foods, newest first, one per name
  const m=new Map();
  for(const d of Object.keys(S.days).sort().reverse())for(const[,i]of live(d).reverse()){const k=i.n.toLowerCase();if(!m.has(k))m.set(k,i)}
  for(const f of Object.values(S.foods)){const k=String(f.n).toLowerCase();if(!m.has(k))m.set(k,fromFood(f))}
  return[...m.values()];
}
const fromFood=f=>{const g=num(f.serve)||100;return{n:String(f.n),q:'',g,kcal:Math.round(num(f.kcal)*g/100),p:r1(num(f.p)*g/100),c:r1(num(f.c)*g/100),f:r1(num(f.f)*g/100),src:f.src||'label',bc:f.bc||''}};
function drawChips(){
  const q=$('what').value.trim().toLowerCase();
  const L=known().filter(i=>!q||i.n.toLowerCase().includes(q)).slice(0,12);
  $('chips').hidden=!L.length;
  $('chips').replaceChildren(...L.map(i=>el('button',{textContent:`${i.n}, ${fmt(num(i.kcal))}`,onclick:()=>{const{at,gone,...c}=i;if(q)$('what').value='';openReview({day:day(),items:[c]})}})));
}

function drawWeight(){
  const W=wlist(),last=W.at(-1),lo=num(S.set.goalLow),hi=num(S.set.goalHigh);
  const f=[];
  if(last){f.push([last.kg.toFixed(1),'kg on '+dt(last.date).toLocaleDateString('en-GB',{day:'numeric',month:'short'})]);
    if(hi)f.push(last.kg>hi?[(last.kg-hi).toFixed(1),`kg to reach ${hi}`]:last.kg<lo?[(lo-last.kg).toFixed(1),`kg under ${lo}`]:['In range',`${lo} to ${hi} kg`]);
    const min=W.reduce((a,b)=>b.kg<a.kg?b:a);f.push([min.kg.toFixed(1),'lowest, '+dt(min.date).toLocaleDateString('en-GB',{month:'short',year:'numeric'})])}
  $('facts').replaceChildren(...f.map(([a,b])=>el('div',{},el('b',{textContent:a}),el('small',{textContent:b}))));
  for(const b of $('seg').children)b.setAttribute('aria-pressed',b.dataset.r===S.range);
  const R=[...W].reverse(),show=S.all?R:R.slice(0,6);
  $('more').hidden=S.all||R.length<=6;
  $('wlist').replaceChildren(...show.map(w=>el('li',{},el('span',{textContent:long(w.date),style:'flex:1'}),el('b',{textContent:w.kg.toFixed(1)+' kg'}),
    el('button',{className:'bare',textContent:'✕','aria-label':'Remove weigh-in '+long(w.date),onclick:()=>{const c={...w};queue(()=>db.doc('weights/'+w.date).delete()).then(()=>toast('Weigh-in removed',()=>put('weights/'+c.date,c).catch(saveFail)),saveFail)}}))));
  drawChart(W,lo,hi);
}
function drawChart(W,lo,hi){
  const svg=$('chart'),w=svg.clientWidth,h=290;if(!w)return;
  svg.replaceChildren();svg.setAttribute('viewBox',`0 0 ${w} ${h}`);
  const N=(t,a,txt)=>{const e=document.createElementNS('http://www.w3.org/2000/svg',t);for(const k in a)e.setAttribute(k,a[k]);if(txt)e.textContent=txt;svg.append(e)};
  const ps=S.set.planStart,pk=num(S.set.planKg),pace=num(S.set.pace),mid=(lo+hi)/2;
  let plan=null;if(ps&&pk&&pace&&hi&&pk>mid)plan=[[ps,pk],[shift(ps,Math.round((pk-mid)/pace*7)),mid]];
  let P=W;if(S.range==='plan'&&ps)P=W.filter(x=>x.date>=ps);
  if(!P.length&&!plan){N('text',{x:w/2,y:h/2,'text-anchor':'middle'},'Your first weigh-in starts the chart');return}
  const xs=[...P.map(p=>p.date),...(plan?plan.map(p=>p[0]):[])].sort(),a=xs[0],b=xs.at(-1),span=Math.max(days(a,b),7);
  const ys=[...P.map(p=>p.kg),...(plan?[pk,mid]:[]),...(hi?[lo,hi]:[])],y0=Math.floor(Math.min(...ys)-.5),y1=Math.ceil(Math.max(...ys)+.8);
  const X=d=>34+days(a,d)/span*(w-52),Y=v=>14+(y1-v)/(y1-y0)*(h-44);
  if(hi){N('rect',{x:34,width:w-34,y:Y(hi),height:Y(lo)-Y(hi),fill:'var(--clay)',opacity:.28})}
  const st=y1-y0>8?3:y1-y0>4?2:1;
  for(let v=Math.ceil(y0/st)*st;v<=y1;v+=st){N('line',{x1:34,x2:w,y1:Y(v),y2:Y(v),stroke:'var(--line)'});N('text',{x:0,y:Y(v)+4},v)}
  const every=[1,2,3,6,12].find(m=>span/30.4/m<=w/72)||12;
  for(let d=dt(a.slice(0,8)+'01');d<=dt(b);d.setMonth(d.getMonth()+1)){const s=iso(d);if(s<a||d.getMonth()%every)continue;
    const x=X(s);if(x>w-26)continue;N('text',{x,y:h-6,'text-anchor':x<50?'start':'middle'},d.toLocaleDateString('en-GB',every>=6?{month:'short',year:'2-digit'}:{month:'short'}))}
  if(plan)N('line',{x1:X(plan[0][0]),y1:Y(plan[0][1]),x2:X(plan[1][0]),y2:Y(plan[1][1]),stroke:'var(--mark)','stroke-width':2.5,'stroke-dasharray':'2 7','stroke-linecap':'round'});
  P.forEach((p,i)=>{const q=P[i-1];if(q){const gap=days(q.date,p.date)>100;N('line',{x1:X(q.date),y1:Y(q.kg),x2:X(p.date),y2:Y(p.kg),stroke:gap?'var(--soft)':'var(--ink)','stroke-width':gap?1.5:2.5,'stroke-linecap':'round',...(gap?{'stroke-dasharray':'5 6'}:{})})}});
  if(P.length<40)P.forEach(p=>N('circle',{cx:X(p.date),cy:Y(p.kg),r:3,fill:'var(--ink)'}));
  const L=P.at(-1);if(L){const x=X(L.date);N('circle',{cx:x,cy:Y(L.kg),r:6,fill:'var(--mark)',stroke:'var(--bg)','stroke-width':2});N('text',{class:'now',x:Math.min(Math.max(x,56),w-22),y:Y(L.kg)-12,'text-anchor':'middle'},L.kg.toFixed(1))}
}
function drawTab(){document.querySelector('main').dataset.tab=S.tab;$('tabfood').setAttribute('aria-pressed',S.tab==='food');$('tabweight').setAttribute('aria-pressed',S.tab==='weight');if(S.tab==='weight')drawWeight()}

// ---- checking and adding ----
const FIELDS=[['g','Grams'],['kcal','kcal'],['p','Protein'],['c','Carbs'],['f','Fat']];
function openReview(r){review={note:'',...r};drawReview();if(!$('review').open)$('review').showModal()}
function drawReview(){
  const r=review;$('rtitle').textContent=r.id?'Edit entry':'Check and add';$('rnote').textContent=r.note||'';$('rnote').hidden=!r.note;
  $('fixbox').hidden=!r.asked;$('another').hidden=!!r.id;
  const total=()=>{const w=r.day===today()?'today':dt(r.day).toLocaleDateString('en-GB',{weekday:'long'});$('add').textContent=r.id?'Save':`Add ${fmt(r.items.reduce((s,i)=>s+num(i.kcal),0))} kcal to ${w}`};
  $('rows').replaceChildren(...r.items.map((it,ix)=>{
    const ins={};
    const name=el('input',{id:'n'+ix,value:it.n||'','aria-label':'Food',placeholder:'Food',oninput:e=>it.n=e.target.value});
    const nums=el('div',{className:'nums'},...FIELDS.map(([k,l])=>{
      ins[k]=el('input',{id:k+ix,inputMode:'decimal',value:it[k]?String(r1(num(it[k]))):'',placeholder:'0',oninput:e=>{
        const old=num(it[k]),v=num(e.target.value);
        if(k==='g'){const b=it._b||(it._b=old?{g:old,kcal:it.kcal,p:it.p,c:it.c,f:it.f}:null);
          it.g=v;if(b&&v){for(const z of['kcal','p','c','f']){it[z]=r1(num(b[z])*v/b.g);ins[z].value=z==='kcal'?Math.round(it[z]):it[z]}it.q=''}}
        else{it[k]=v;delete it._b}
        total()}});
      return el('label',{},l,ins[k])}));
    return el('div',{className:'edit'},el('div',{className:'row',style:'flex-wrap:nowrap'},name,...(r.items.length>1?[el('button',{type:'button',className:'bare',textContent:'✕','aria-label':'Remove line',onclick:()=>{r.items.splice(ix,1);drawReview()}})]:[])),
      ...(it.q?[el('small',{textContent:it.q})]:[]),nums)}));
  total();
}
const clean=i=>({n:String(i.n||'').trim().slice(0,120)||'Food',q:String(i.q||'').slice(0,80),g:r1(num(i.g)),kcal:Math.round(num(i.kcal)),p:r1(num(i.p)),c:r1(num(i.c)),f:r1(num(i.f)),src:String(i.src||'manual'),bc:String(i.bc||'')});
$('rform').onsubmit=async e=>{e.preventDefault();
  const r=review,items=r.items.filter(i=>num(i.kcal)||String(i.n||'').trim());
  if(!items.length){toast('Add a food or its calories first.');return}
  const out={};items.forEach((i,k)=>{const id=r.id||uid()+k;out[id]={...clean(i),at:i.at||new Date(Date.now()+k).toISOString(),gone:false}});
  $('add').disabled=true;
  try{await put('days/'+r.day,{date:r.day,items:out});
    if(r.product)await put('foods/'+(r.product.bc||uid()),r.product);
    for(const i of items){const g=num(i.g);if(i.bc&&!r.product&&g&&num(i.kcal)&&!S.foods[i.bc]){const k=100/g;await put('foods/'+i.bc,{n:clean(i).n,bc:i.bc,kcal:r1(i.kcal*k),p:r1(num(i.p)*k),c:r1(num(i.c)*k),f:r1(num(i.f)*k),serve:g,src:'label'})}}
    $('review').close();review=null;
    toast(r.id?'Saved':'Added',r.id?null:()=>{const g={};for(const k in out)g[k]={gone:true};put('days/'+r.day,{items:g}).catch(saveFail)});
    if(r.typed&&$('what').value.trim()===r.typed){$('what').value='';drawChips()}
  }catch(x){saveFail(x)}finally{$('add').disabled=false}};
function remove(d,id,n){put('days/'+d,{items:{[id]:{gone:true}}}).then(()=>toast(n+' removed',()=>put('days/'+d,{items:{[id]:{gone:false}}}).catch(saveFail)),saveFail)}
$('cancel').onclick=()=>{$('review').close();review=null};
$('another').onclick=()=>{review.items.push({n:'',src:'manual'});drawReview()};
$('manual').onclick=()=>{openReview({day:day(),items:[{n:$('what').value.trim(),src:'manual'}],typed:$('what').value.trim()})};

// ---- working out a meal: Claude if a key is set, else the built-in food list ----
const busy=on=>{for(const i of['ask','snap','redo','scanbtn'])$(i).disabled=on};
async function askClaude({text='',image=null,before=null,code=''}){
  if(ctl)return;
  const d=review?.day||day();ctl=new AbortController();
  status(image?'Reading the photo…':'Working it out…',true);busy(true);
  try{
    const a=await estimate({text,image,before,signal:ctl.signal});status('');
    const src=a.source==='label'?'label':'estimate';
    const items=(a.items||[]).slice(0,20).map(i=>clean({n:i.name,q:i.amount,g:i.grams,kcal:i.kcal,p:i.protein,c:i.carbs,f:i.fat,src}));
    if(!items.length){status(String(a.note||"I couldn't tell what that is. Add a few words or try another photo.").slice(0,240));return}
    const p=a.product;let product=null;
    if(p&&num(p.kcal100)&&(src==='label'||!code))product={n:String(p.name||items[0].n).slice(0,120),bc:code,kcal:num(p.kcal100),p:num(p.protein100),c:num(p.carbs100),f:num(p.fat100),serve:num(p.serving_g)||items[0].g||100,src};
    if(product?.bc){items[0].bc=code;photoCode=''}
    openReview({day:d,items:combine(items,mealName(before?before.map(b=>b.name).join(', '):text)),note:String(a.note||'').slice(0,240),asked:text||items.map(i=>i.n).join(', '),product,typed:text});$('fix').value='';
  }catch(e){status(e.name==='AbortError'||ctl?.signal.aborted?'':e.message||'Claude could not be reached. Try again.')}
  finally{ctl=null;busy(false)}
}
$('ask').onclick=()=>{const t=$('what').value.trim();if(!t){$('what').focus();return}
  if(getKey()&&navigator.onLine){askClaude({text:t});return}
  const items=parseMeal(t,known()),miss=items.filter(i=>i.unknown).map(i=>i.n);
  if(!items.length){toast('Write what you ate, like 2 eggs and toast.');return}
  openReview({day:day(),items:combine(items,mealName(t)),typed:t,note:!miss.length?'Typical portions. Change the grams and the rest follows.':`I don't know ${miss.join(' or ')}, so ${miss.length>1?'they are':'it is'} not counted. Correct the numbers once and I'll remember this meal.`})};
$('stop').onclick=()=>{ctl?.abort();status('')};
$('redo').onclick=()=>{const f=$('fix').value.trim();if(!f||!review)return;const r=review;$('review').close();
  askClaude({text:r.asked+'. Correction: '+f,code:r.product?.bc||'',before:r.items.map(({n,q,g,kcal,p,c,f})=>({name:n,amount:q,grams:g,kcal,protein:p,carbs:c,fat:f}))}).then(()=>{if(!$('review').open&&review===r)$('review').showModal();else if(review)review.typed=r.typed})};
function showPhoto(){$('snap').hidden=!getKey()}
let photoCode='',photoCodeAt=0; // a barcode that wasn't found, waiting for a photo of its label
$('snap').onclick=()=>$('photo').click();
$('photo').onchange=e=>{const f=e.target.files[0];e.target.value='';if(f)askClaude({text:$('what').value.trim(),image:f,code:Date.now()-photoCodeAt<3e5?photoCode:''})};

// ---- barcodes ----
async function gotCode(code){
  if(S.foods[code]){openReview({day:day(),items:[fromFood(S.foods[code])],note:'You have logged this product before. Set the grams you ate.'});return}
  status('Looking up '+code+'…');busy(true);
  let r;try{r=await lookup(code)}catch{status('');blank(code,'','Open Food Facts could not be reached.');return}finally{busy(false)}
  status('');
  if(r?.kcal)openReview({day:day(),items:[fromFood(r)],product:r,note:'Set the grams you ate. Figures come from Open Food Facts, so check them against the pack.'});
  else blank(code,r?.n||'',r?'This product has no calories listed.':'This barcode is not in Open Food Facts.');
}
function blank(code,n,why){
  openReview({day:day(),items:[{n,g:100,bc:code,src:'label'}],note:why+' Copy the values for 100 g from the label, then change the grams to what you ate. Next time the scan will know it.'+(getKey()?' Or cancel and photograph the label.':'')});photoCode=code;photoCodeAt=Date.now()}
let stopScan=null;
const endScan=()=>{stopScan?.();stopScan=null;if($('scan').open)$('scan').close()};
$('scanbtn').onclick=async()=>{$('codein').value='';$('scan').showModal();
  try{const s=await liveScan($('cam'),c=>{endScan();navigator.vibrate?.(60);gotCode(c)});if($('scan').open)stopScan=s;else s()}
  catch(e){if($('scan').open)toast(e?.name==='NotAllowedError'?'The camera is blocked for this site. Use a photo or type the number.':'No camera here. Use a photo or type the number.')}};
$('scan').onclose=()=>{stopScan?.();stopScan=null};
$('scanx').onclick=endScan;
$('scanphoto').onclick=()=>{endScan();$('codephoto').click()};
$('scan').querySelector('form').onsubmit=e=>{e.preventDefault();const c=digits($('codein').value);if(!ean(c)){toast('That is not a full barcode number. Check the digits.');return}endScan();gotCode(c)};
$('codephoto').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;status('Reading the barcode…');const c=await readCode(f);status(c?'':'No barcode found in that photo. Get closer and keep it flat.');if(c)gotCode(c)};

// ---- weight, targets, files ----
const saveW=(date,kg)=>put('weights/'+date,{date,kg});
$('wform').onsubmit=async e=>{e.preventDefault();const kg=r1(num($('kg').value)*1),date=$('wdate').value||today();
  if(kg<30||kg>300){toast('Enter a weight in kg, like 80.4.');return}if(date>today()){toast('That date is in the future.');return}
  const old=S.weights[date]?.kg;
  try{await saveW(date,kg);$('kg').value='';$('wdate').value='';toast(kg.toFixed(1)+' kg saved',()=>(old?saveW(date,old):queue(()=>db.doc('weights/'+date).delete())).catch(saveFail))}catch(x){saveFail(x)}};
$('imp').onclick=async()=>{const L=[...$('csv').value.matchAll(/(\d{4}-\d\d-\d\d)\s*[,;\t]\s*(\d{2,3}(?:[.,]\d+)?)/g)].map(m=>[m[1],num(m[2])]).filter(([d,k])=>k>=30&&k<=300&&d<=today()&&S.weights[d]?.kg!==k);
  if(!L.length){toast('No new weigh-ins found in that text.');return}
  $('imp').disabled=true;let n=0;try{for(const[d,k]of L){await saveW(d,k);n++}$('csv').value='';toast(n+' weigh-ins imported')}catch(x){toast(`${n} of ${L.length} imported. Press Import again for the rest.`)}finally{$('imp').disabled=false}};
const cell=v=>{v=String(v??'');if(/^[=+@-]/.test(v)&&isNaN(v))v="'"+v;return/[",\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v};
const file=(name,text,type)=>{const a=el('a',{href:URL.createObjectURL(new Blob([text],{type})),download:name});document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),6e4)};
const save=(name,rows)=>file(name,rows.map(r=>r.map(cell).join(',')).join('\n'),'text/csv');
$('bksave').onclick=()=>file('food-weight-backup-'+today()+'.json',JSON.stringify({app:'food-weight-log',version:1,data:store.dump()}),'application/json');
$('bkload').onclick=()=>$('bkfile').click();
$('bkfile').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;
  try{const b=JSON.parse(await f.text());if(b.app!=='food-weight-log')throw 0;const n=store.load(b.data);toast(n+' entries loaded')}catch{toast('That file is not a backup from this app.')}};
$('expw').onclick=()=>save('weight.csv',[['Date','Weight'],...wlist().map(w=>[w.date,w.kg])]);
const foodRows=()=>Object.keys(S.days).sort().flatMap(d=>live(d).map(([,i])=>[d,i.n,i.g,i.kcal,i.p,i.c,i.f]));
$('expf').onclick=()=>save('food.csv',[['Date','Food','Grams','kcal','Protein','Carbs','Fat'],...foodRows()]);
const TK=['kcal','protein','goalLow','goalHigh','planStart','planKg','pace'];
$('openset').onclick=()=>{for(const k of TK)$('t_'+k).value=S.set[k]??'';$('ckey').value=getKey();$('cmodel').value=getModel();showSync(sync.state());$('targets').showModal()};
let lastErr='';
function showSync(c){
  $('ghform').hidden=!!c;$('ghgo').textContent=c?'Disconnect':'Connect';$('ghstate').hidden=!c;
  if(c)$('ghstate').textContent=c.err||(c.at?`Connected to ${c.repo}. Last copied ${new Date(c.at).toLocaleString('en-GB',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})}.`:`Connected to ${c.repo}.`);
  if(c?.err&&c.err!==lastErr)toast('Online copy stopped: '+c.err);lastErr=c?.err||''}
const sync=openSync(store,showSync);
$('ghgo').onclick=async()=>{const s=$('ghstate');
  if(sync.state()){sync.disconnect();toast('Disconnected. The copy already on GitHub stays there.');return}
  if(!$('ghrepo').value.trim()||!$('ghkey').value.trim()){s.hidden=false;s.textContent='Fill in both fields first.';return}
  $('ghgo').disabled=true;s.hidden=false;s.textContent='Connecting…';
  try{await sync.connect($('ghrepo').value,$('ghkey').value);$('ghkey').value=''}catch(e){s.hidden=false;s.textContent=e.message}finally{$('ghgo').disabled=false}};
$('tcancel').onclick=()=>$('targets').close();
$('tform').onsubmit=async e=>{e.preventDefault();const o={};for(const k of TK)o[k]=k==='planStart'?$('t_'+k).value:num($('t_'+k).value);
  if(o.goalLow>o.goalHigh)[o.goalLow,o.goalHigh]=[o.goalHigh,o.goalLow];
  try{await put('settings/main',o);setKey($('ckey').value.trim(),$('cmodel').value);showPhoto();$('targets').close();toast('Settings saved')}catch(x){saveFail(x)}};

// ---- moving around ----
$('prev').onclick=()=>{S.day=shift(day(),-1);drawDay()};
$('next').onclick=()=>{const n=shift(day(),1);S.day=n>=today()?null:n;drawDay()};
$('tabfood').onclick=()=>{S.tab='food';drawTab()};$('tabweight').onclick=()=>{S.tab='weight';drawTab()};
$('seg').onclick=e=>{if(e.target.dataset.r){S.range=e.target.dataset.r;drawWeight()}};
$('more').onclick=()=>{S.all=true;drawWeight()};
$('what').oninput=drawChips;
const ro=new ResizeObserver(()=>drawWeight());ro.observe($('chart'));
let seen=today();addEventListener('visibilitychange',()=>{if(!document.hidden&&seen!==today()){seen=today();drawDay()}});

// ---- start ----
const sub=(c,key,draw)=>db.collection(c).onSnapshot(s=>{const o={};for(const d of s.docs)o[d.id]=d.data();S[key]=c==='settings'?o.main||{}:o;draw()});
sub('settings','set',()=>{drawDay();drawWeight()});sub('days','days',drawDay);sub('weights','weights',()=>{drawWeight();drawWeek()});sub('foods','foods',drawChips);
showPhoto();drawTab();
navigator.storage?.persist?.().catch(()=>{});
navigator.serviceWorker?.register('sw.js').catch(()=>{});
