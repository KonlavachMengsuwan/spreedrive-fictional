/* Life in Berlin. A lap is a series of checkpoints, all tied to the same car. */
;(()=>{
'use strict'
const missions=[
 {id:'weekend',title:'Berlin Weekend Challenge',type:'Weekend',symbol:'bags',goal:'Four friends, one car and €35,000. Pack for the weekend, drive to Tiergarten and reverse into the bay.',load:'2 large suitcases and 1 cabin case. All four travellers need seats.',cargo:['large','large','cabin'],upright:true,seats:4,route:[4,2],hour:17.75,kind:'clear',traffic:1,park:0,car:'sim-ostmere-takt-kiez',hint:'The Takt has a tall boot. A large number of litres alone doesn’t guarantee a fit.'},
 {id:'bus',title:'At the bus stop',symbol:'bus',type:'Street school',school:'bus',goal:'Read the warning lights, look out for passengers and give the bus space to leave.',hint:'Watch the animated scene before you decide. Aim for three correct first choices.'},
 {id:'bike',title:'Share the street',symbol:'bike',type:'Street school',school:'bike',goal:'Follow riders through a narrow street, judge passing room and check the cycle lane before turning.',hint:'Follow the cyclist through each scene. Aim for three correct first choices.'},
 {id:'commute',title:'Morning commute',symbol:'sun',type:'Easy',goal:'Get to Alexanderplatz at rush hour. Stay within the speed limit and watch the crossings.',route:[5,0],kind:'clear',hour:8,traffic:2},
 {id:'groceries',title:'Grocery run',type:'Easy',symbol:'bag',goal:'Load three shopping bags and the backpack, then practise reversing into a supermarket space.',cargo:['groceries','groceries','groceries','pack'],load:'3 shopping bags and 1 backpack. Leave the back seats up.',upright:true,park:0,training:true,car:'sim-brannic-kabel-kiez'},
 {id:'rain',title:'Rainy evening',symbol:'rain',type:'Intermediate',goal:'Bring everyone home from the Brandenburg Gate in heavy rain. Ease off early at junctions.',route:[1,3],hour:19.5,kind:'storm',traffic:1,min:65},
 {id:'shelf',title:'A new flat',symbol:'box',type:'Intermediate',goal:'Collect a flat-pack shelf and a folded stroller. Make room in the boot, then drive across Mitte.',load:'1 flat-pack shelf and 1 folded stroller. Fold the rear seats if needed.',cargo:['flat','buggy'],route:[0,5],kind:'clear',hour:13,traffic:1,car:'sim-ostmere-takt-kiez'},
 {id:'works',title:'Construction zone',symbol:'cone',type:'Street school',school:'works',goal:'Read the roadworks, spot the closing lane and decide when to merge.',hint:'Study the lane markings before choosing. Aim for two correct first choices.'},
 {id:'parallel',title:'Kreuzberg squeeze',symbol:'park',type:'Hard',goal:'Parallel park at the kerb in a fixed 6.90 m space. Finish without contact.',park:1,clean:true,min:65},
 {id:'winter',title:'Winter morning',symbol:'snow',type:'Hard',goal:'Follow the snowy route to the gate. Keep a safe gap and avoid sudden braking.',route:[2,1],kind:'snow',hour:8.5,traffic:1,min:70},
 {id:'exam',title:'Berlin final drive',symbol:'flag',type:'Expert',goal:'Steer manually, finish the route, signal your turns and check your shoulders. Finish with a clean tight bay.',route:[1,3],kind:'clear',hour:11,traffic:1,park:2,min:75,clean:true,manual:true,unlock:4,hint:'Game challenge only. This is a simplified route, not a driving qualification.'}
]
const paints=[['Spree mint','#11c4ab',100],['Neon coral','#ff6068',200],['U-Bahn gold','#ec912c',300]]
const ranks=[['New arrival',0],['Neighbour',120],['City regular',350],['Route planner',650],['Berlin local',1000],['City champion',1450]]
const tones=['#ffbd82','#ffda68','#8ee4cc','#9fe8ff','#bde888','#a0baff','#ffd89d','#ffaa72','#cdbafb','#bce7ff','#e1ff80']
const glyphs={
 bags:'M9 10V6h6v4M5 10h14v11H5zM8 10v11m8-11v11M3 16H2v4h1m18-4h1v4h-1',
 bus:'M5 19V5q0-2 7-2t7 2v14zM5 7h14M5 13h14M8 16h1m6 0h1M7 19v2m10-2v2M3 8v3m18-3v3',
 bike:'M9 16a4 4 0 1 1-8 0 4 4 0 1 1 8 0m14 0a4 4 0 1 1-8 0 4 4 0 1 1 8 0M5 16l4-8 4 8H5m8 0 4-8H9m-2-2h3m9 10L16 4h-3',
 sun:'M2 17h20M6 17a6 6 0 1 1 12 0M4 21h16M12 3v3M4 7l2 2m14-2-2 2',
 bag:'M5 7h14l2 14H3L5 7zm4 3V6a3 3 0 0 1 6 0v4',
 rain:'M6 15a4 4 0 0 1 0-8 6 6 0 0 1 12 1 3.5 3.5 0 0 1 0 7M9 13l-2 6m6-4-2 6m6-8-2 6',
 box:'M2 7l10-5 10 5v10l-10 5-10-5zM2 7l10 5 10-5m-10 5v10M7 4.5l10 5v5',
 cone:'M3 21h18M5 21 11 3h2l6 18M9 9h6M7 15h10',
 park:'M4 3h16v18H4zM10 17V7h3a3 3 0 0 1 0 6h-3',
 snow:'M12 2v20M3 7l18 10M3 17 21 7M9 4l3 3 3-3M9 20l3-3 3 3M3 10l4-1-1-4m0 14 1-4-4-1m18-4-4-1 1-4m0 14-1-4 4-1',
 flag:'M5 22V3m0 1c6-5 8 5 16 0v10c-7 5-10-5-16 0'
}
const glyph=k=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="'+glyphs[k]+'"/></svg>'
// Hand-drawn skyline. All geometry and textures stay inside the offline build.
function scenery(id){
 let blocks='',windows=''
 for(let i=0;i<38;i++){
  const x=i*27,h=22+(i*29%61)
  blocks+='<path d="M'+x+' 224v-'+h+'h26v'+h+'Z"/>'
  for(let n=0;n<6;n++)if((i+n*3)%5<2&&n*10+12<h)windows+='<path d="M'+(x+4+n%3*7)+' '+(215-n*9)+'h4v4h-4Z"/>'
 }
 return '<svg class="life-scene" viewBox="0 0 1000 300" preserveAspectRatio="'+(id==='front'?'xMaxYMid meet':'xMaxYMid slice')+'"  aria-hidden="true">'+
 '<defs><linearGradient id="sky'+id+'" x2="0" y2="1"><stop stop-color="#293b68"/><stop offset=".48" stop-color="#b66b87"/><stop offset=".72" stop-color="#ffa571"/><stop offset="1" stop-color="#ffc16e"/></linearGradient><linearGradient id="shade'+id+'"><stop stop-color="#132237"/><stop offset=".54" stop-color="#18263d" stop-opacity=".83"/><stop offset=".84" stop-color="#192441" stop-opacity=".02"/></linearGradient></defs>'+
 '<path fill="url(#sky'+id+')" d="M0 0h1000v300H0z"/><circle cx="835" cy="152" r="79" fill="#ffe1a6"/>'+
 '<path stroke="#ffe0bf" stroke-linecap="round" stroke-width="3" opacity=".37" d="M650 119h94m73-32h118m-28 9h63M589 149h240m90-9h80"/>'+
 '<path fill="#624660" d="M502 220v-66h48v28h27v-36h22v-12h6v10h42v40h63v-76h43v61h117v-55h23v10h9v42h17v-39h32v39h36v-45h22v124Z"/>'+
 '<g fill="#28314d">'+blocks+'<path d="M783 226l6-122h-5V83h5V51h2V24h3v27h2v32h4v21h-5l6 122Z"/><circle cx="792" cy="93" r="17"/><path d="M877 225v-74l12-5a34 34 0 0 1 68 0l11 6v71h-91M920 145V86h5v61M873 216v-66h-6l9-21 8 21h-6v66m89 0v-66h-6l9-21 8 21h-6v66"/></g>'+
 '<path stroke="#e69178" stroke-width="3" d="M776 91h32m-31 6h30M791 40h4m-4 9h4"/><g fill="#ffc888">'+windows+'</g>'+
 '<path fill="#142335" d="M0 221h1000v79H0z"/><path stroke="#665c6c" stroke-width="3" d="M0 245h1000M0 275h1000"/><path stroke="#f1b176" stroke-dasharray="48 20" stroke-width="3" d="M0 259h1000"/>'+
 '<g transform="translate(686 183)"><path d="M0 5Q0 0 6 0h146q6 0 8 8l3 31H0Z" fill="#fcb646"/><path fill="#1e3348" d="M4 5h150l5 18H4zM25 25h10v13H25zm79 0h11v13h-11Z"/><path stroke="#ffce76" stroke-width="2" d="M26 5v20M48 5v20M70 5v20M92 5v20M114 5v20m24-20v19"/><path stroke="#fff1a7" stroke-width="4" d="M157 30h6"/><path stroke="#ff815b" stroke-width="5" d="M0 29h5"/><g fill="#a5a4a7" stroke="#0f182a" stroke-width="6"><circle cx="20" cy="38" r="7"/><circle cx="136" cy="38" r="7"/></g></g>'+
 '<g transform="translate(879 177)"><path stroke="#ccc" stroke-width="3" d="M0 0v55"/><circle r="12" fill="#ffdb4f" stroke="#1b886b" stroke-width="3"/><path stroke="#1b7055" stroke-width="3" d="M-4-6V6M4-6V6M-4 0h8"/></g>'+
 '<g fill="none" stroke="#0a1a2e" stroke-width="3" transform="translate(927 225)"><circle cy="10" r="10"/><circle cx="30" cy="10" r="10"/><path stroke="#abf0cd" d="M0 10 10-5 17 10H0M17 10l8-16 5 16"/><circle fill="#142236" cx="21" cy="-22" r="4"/><path stroke-width="5" d="M18-17 9-7l10 6-4 12M18-16l4 7 6 1"/></g>'+
 '<path fill="url(#shade'+id+')" d="M0 0h1000v300H0z"/></svg>'
}
const luggage='<svg aria-hidden="true" class="life-luggage" viewBox="0 0 200 155">'+
 '<ellipse cx="101" cy="142" rx="86" ry="7" fill="#351e37" opacity=".53"/>'+
 '<g transform="rotate(7 130 134)"><path d="M92 59V12h34v47" stroke="#ded5ce" fill="none" stroke-width="5"/><path stroke-linecap="round" stroke="#302a41" stroke-width="9" d="M92 12h34"/>'+
 '<g fill="#28273d"><circle cx="87" cy="141" r="6"/><circle cx="147" cy="138" r="6"/></g>'+
 '<rect x="68" y="46" width="95" height="92" rx="13" fill="#ae5033"/><rect x="68" y="44" width="79" height="94" rx="13" fill="#fcaf53"/>'+
 '<path d="M81 57v68m14-68v68m14-68v68m14-68v68m12-68v68" fill="none" stroke="#e28547" stroke-width="5" stroke-linecap="round"/>'+
 '<path d="M69 68h94M68 113h95" stroke="#663948" stroke-width="8"/><path d="M103 44l-11 20" stroke="#fff2bc" stroke-width="2"/><rect x="85" y="60" width="15" height="24" rx="3" fill="#fff2bc" transform="rotate(22 92 65)"/></g>'+
 '<path d="M45 86V71h24v15" stroke="#2b2838" fill="none" stroke-width="6"/><g fill="#242136"><circle cx="32" cy="140" r="5"/><circle cx="90" cy="140" r="5"/></g>'+
 '<rect x="20" y="81" width="83" height="57" rx="9" fill="#235863"/><rect x="20" y="81" width="69" height="57" rx="9" fill="#5ed5ca"/>'+
 '<path stroke="#318687" stroke-width="6" d="M33 81v57m43-57v57"/><circle cx="55" cy="108" r="13" fill="#194358"/><path stroke="#83e9ce" fill="none" stroke-width="3" d="M49 103h12l-12 10h12"/></svg>'
const byId=id=>missions.find(q=>q.id===id)
const stages=m=>[m.cargo&&'pack',m.school&&'school',m.route&&'drive',m.park!=null&&'park'].filter(Boolean)
const label={pack:'Pack the boot',drive:'Drive the route',park:'Park the car',school:'Start lesson'}
const medals=s=>s>=95?3:s>=80?2:1
const stars=n=>'<span class="life-stars" aria-label="'+n+' of 3 stars">'+[1,2,3].map(i=>'<i class="'+(i<=n?'earned':'')+'">★</i>').join('')+'</span>'
const totals=save=>{
 const completed=missions.filter(m=>save.best[m.id])
 const count=completed.length,n=completed.reduce((v,m)=>v+medals(save.best[m.id].score),0)
 const xp=count*80+n*25
 const credits=n*50+count*50-paints.reduce((v,p,i)=>v+(save.paid.includes(i)?p[2]:0),0)
 const rank=ranks.filter(r=>r[1]<=xp).at(-1),next=ranks[ranks.indexOf(rank)+1]
 return {count,n,xp,credits,rank:rank[0],next,pct:next?100*(xp-rank[1])/(next[1]-rank[1]):100}
}
function outcome(m,stage,r){
 if(!r)return {fail:'You left this stage. Your earlier checkpoints are saved.'}
 if(stage==='school'&&(!r.passed||r.school!==m.school))return {fail:'Review the decisions and try again. '+m.hint}
 if(stage==='pack'&&!r.packed)return {fail:'Check your load before moving on.'}
 if(stage==='drive'){
  if(!r.arrived||r.destination!==m.route[1]||r.origin!==m.route[0])return {fail:'Reach the marked destination to finish this stage.'}
  if(r.score==null)return {fail:'This run is still provisional. Complete the full marked route.'}
  if(r.serious)return {fail:'Try again without a missed stop line, side conflict or unsafe pass.'}
  if(m.manual&&(r.support!=='Manual'||r.turns<2||r.signals<r.turns||r.looks<r.turns))return {fail:'Use manual steering, signal and check your shoulder on every turn. Make at least two turns.'}
 }
 if(stage==='park'&&(!r.parking||r.exercise!==m.park||!!r.realistic===!!m.training))return {fail:'Finish inside the marked space, then hold the brake.'}
 if(stage==='park'&&m.clean&&r.contacts)return {fail:'Park without touching a car or kerb.'}
 if((stage==='park'||stage==='drive')&&r.score<(m.min||55))return {fail:'You need '+(m.min||55)+' points. Check the feedback and try again.'}
 return {score:r.score}
}
function record(save,m,car,steps){
 const scores=steps.filter(s=>s.score!=null).map(s=>s.score)
 const score=Math.round(scores.reduce((a,b)=>a+b,0)/scores.length)
 const run={car:car.id,score,steps},before=totals(save)
 const best=save.best[m.id]
 if(!best||best.score<score)save.best[m.id]=run
 const hist=save.runs[m.id]||[]
 save.runs[m.id]=[run,...hist.filter(v=>v.car!==car.id)].slice(0,4)
 delete save.active[m.id]
 const after=totals(save)
 return {score,xp:after.xp-before.xp,credits:after.credits-before.credits,rank:before.rank!==after.rank?after.rank:null}
}
window.BerlinCareer={missions,stages,totals,outcome,record,create}
function create(api){
 const {root,all,model,e,photo,showroom,open,launch,store,data,paints:paintNames,notice}=api
 const bank=data.life4??={best:{},runs:{},active:{},paid:[]}
 const pass=()=>totals(bank)
 let selected=null,focusCar=null
 const deck=()=>[...all.values()]
 const title=c=>e(model(c)+' · '+c.trim)
 const price=c=>'€'+c.price.toLocaleString('en-GB')
 const link=(key,text,cl='btn',attr='')=>'<button class="'+cl+'" data-life="'+key+'" '+attr+'>'+text+'</button>'
 const vehicle=id=>all.get(id)||api.current()
 const eligible=(m,c)=>c.price<=35000&&(!m.seats||c.seats>=m.seats)&&(!m.cargo||c.seats>2)
 const unlocked=(m,c)=>!m.cargo||c.trim!=='Nacht'||pass().count>=2
 function unlockPaint(){
  for(const i of bank.paid){
   const item=paints[i]
   if(item&&!PAINTS.includes(item[1])){PAINTS.push(item[1]);paintNames.push(item[0])}
  }
 }
 unlockPaint()
 function teaser(){
  const s=pass()
  document.getElementById('life-promo').innerHTML='<button data-go="career" class="life-banner">'+scenery('front')+'<span><small>CAREER &nbsp; / &nbsp; 11 MISSIONS</small><strong>Life in Berlin</strong></span><span class="life-fast">'+(s.count?s.n+' ★ &nbsp; · &nbsp; '+s.xp+' XP':'Start a mission')+' <b>→</b></span></button>'
 }
 function hub(){
  selected=null;open()
  const t=pass()
  const card=m=>{
   const n=missions.indexOf(m),best=bank.best[m.id],active=bank.active[m.id],locked=m.unlock>t.count
   const info=m.school?'3D decisions':m.route?BerlinRoads.distLabel(BerlinRoads.guide(...m.route).dist)+' · '+(m.park!=null?'Drive + park':m.cargo?'Load + drive':m.kind==='storm'?'Heavy rain':m.kind==='snow'?'Snow':'Rush hour'):m.cargo?'Load + park':'Fixed bay'
   return link('open/'+m.id,(n===0?luggage:'')+'<span class="life-card-head"><i>'+glyph(m.symbol)+'</i><span>'+m.type+'</span>'+stars(best?medals(best.score):0)+'</span><strong>'+m.title+'</strong><span class="life-card-sub">'+(locked?'Finish '+m.unlock+' missions to unlock':active?'Resume · '+label[stages(m)[active.index]]:best?'Best '+best.score+'/100 · Replay':info)+'<b>'+(locked?'◇':'→')+'</b></span>', 'life-card'+(n===0?' hi':''),'style="--tone:'+tones[n]+'"'+(locked?' disabled':''))
  }
  root.innerHTML='<section class="life"><div class="life-hero">'+scenery('main')+'<div><div class="life-kicker">CAREER &nbsp; / &nbsp; '+t.count+' OF '+missions.length+' COMPLETE</div><h1>Life in Berlin</h1><p>'+t.rank+' &nbsp; · &nbsp; '+t.xp+' XP</p><div class="life-meter"><i style="width:'+t.pct+'%"></i></div><small>'+(t.next?(t.next[1]-t.xp)+' XP to '+t.next[0]:'Top rank reached')+'</small></div></div>'+
   '<div class="life-line"><h2>Missions</h2><span class="life-balance">'+t.n+' ★ &nbsp; · &nbsp; '+t.credits+' credits</span>'+link('garage','Paint shop')+'</div><div class="life-grid">'+missions.map(card).join('')+'</div>'+
   '<p class="note">Win stars for your best score in each mission. Complete two missions to unlock Nacht trims for cargo runs and four to unlock the final drive. The showroom stays open to every car. '+(api.stored()?'Progress saves on this device.':'Storage unavailable. Progress lasts until you close this page.')+'</p></section>'
 }
 function garage(){
  open()
  const t=pass()
  root.innerHTML='<section class="life">'+link('return','← Missions','txt accent')+'<div class="life-line"><h2>Paint shop</h2><span class="life-balance">'+t.credits+' credits</span></div><p>Earn 50 credits for your first finish in each mission and 50 more for every new star. Unlock a finish once to use it on any car in the showroom.</p><div class="life-grid">'+paints.map(([name,color,cost],i)=>{
    const paid=bank.paid.includes(i)
    return link((paid?'use/':'buy/')+i,'<span class="life-lacquer"></span><strong>'+name+'</strong><span class="life-card-sub">'+(paid?'Apply to '+title(api.current()):'Unlock for '+cost+' credits')+' →</span>','life-card','style="--tone:'+color+'"'+(!paid&&t.credits<cost?' disabled':''))
  }).join('')+'</div><p class="note">Credits are in-game rewards only. They are separate from the €35,000 challenge budget.</p></section>'
 }

 function description(m,phase,c){
  if(phase==='pack')return m.load
  if(phase==='school')return 'Watch the scene, choose an action and review the explanation.'
  if(phase==='park'){
   const dims=parkingBay(c,m.park,!m.training)
   return (m.training?'Training':'Realistic')+' · '+['Reverse','Parallel','Tight forward'][m.park]+' · '+dims.length.toFixed(2)+' × '+dims.width.toFixed(2)+' m · '+(m.min||55)+'+ points'+(m.clean?' · No contact':'')
  }
  return m.route.map(i=>BerlinRoads.places[i].label).join(' → ')+' · '+BerlinRoads.distLabel(BerlinRoads.guide(...m.route).dist)+' · '+String(Math.floor(m.hour)).padStart(2,'0')+':'+String((m.hour%1)*60).padStart(2,'0')+' · '+({clear:'Clear',storm:'Heavy rain',snow:'Snow'})[m.kind]+' · '+(m.min||55)+'+ points · No serious incidents'
 }
 function brief(m,id,feedback='',win=null){
  if(!m||m.unlock>pass().count)return hub()
  selected=m
  const run=bank.active[m.id],phase=stages(m),index=run?.index||0,prev=bank.runs[m.id]||[]
  const c=vehicle(run?.car||id||m.car||api.current().id)
  const ready=eligible(m,c)&&unlocked(m,c)
  focusCar=c;open()
  const fleet=deck().filter(x=>eligible(m,x))
  const options=[...new Set([c,...[m.car,api.current().id,...data.compare,...data.favs].filter(Boolean).map(vehicle),...fleet.sort((a,b)=>model(a).localeCompare(model(b))||a.price-b.price)])].filter(v=>v===c||eligible(m,v))
  const activity=phase.map((key,i)=>'<div class="life-step '+(win||i<index?'done':i===index?'now':'')+'"><i>'+(win||i<index?'✓':i+1)+'</i><div><strong>'+label[key]+'</strong><p>'+description(m,key,c)+'</p></div></div>').join('')
  const cars=m.school?'':'<div class="life-car">'+photo(c)+'<div><strong>'+title(c)+'</strong><p>'+c.seats+' seats · '+c.boot+' L · '+c.length+' m</p><p>'+price(c)+' · €'+(35000-c.price).toLocaleString('en-GB')+' left</p></div></div>'+
   (run&&index>0?'<p class="note">This checkpoint uses the same car. Restart to switch.</p>':'<label class="field">Choose your car · simulated values<select id="life-car">'+options.map(v=>'<option value="'+v.id+'" '+(v===c?'selected ':'')+(unlocked(m,v)?'':'disabled')+'>'+title(v)+' · '+price(v)+(unlocked(m,v)?'':' · Locked')+'</option>').join('')+'</select></label>')+
   (!ready?'<p class="life-caution">'+(!eligible(m,c)?'Choose a car with enough seats.':'Complete two missions to use Nacht in cargo challenges.')+'</p>':'')
  const history=prev.length?'<div class="life-history"><h3>'+(m.school?'Latest lesson':'Recent runs by car')+'</h3>'+prev.map(r=>'<div><span>'+title(vehicle(r.car))+'<small>'+r.steps.map(q=>e(q.detail)).join(' · ')+'</small></span><b>'+r.score+' / 100</b></div>').join('')+'</div>':''
  const next=missions.find(v=>!bank.best[v.id]&&!(v.unlock>pass().count))
  const headline=win?'<div class="life-win">'+stars(medals(win.score))+'<h2>Mission complete</h2><p>'+win.score+' / 100 &nbsp; · &nbsp; +'+win.xp+' XP &nbsp; · &nbsp; +'+win.credits+' credits</p><small>'+(win.rank?'New rank · '+win.rank:win.xp?'Best score saved':'Personal best kept')+'</small></div>':''
  root.innerHTML='<section class="life life-detail">'+link('return','← Missions','txt accent')+
   headline+'<div class="life-columns"><section class="life-brief" style="--tone:'+tones[missions.indexOf(m)]+'"><div class="life-kicker">'+glyph(m.symbol)+' '+m.type+'</div><h1>'+m.title+'</h1><p>'+m.goal+'</p>'+
   (m.route?'<div class="trip-map"><canvas id="life-map" width="1150" height="390" aria-label="Mission route in Berlin"></canvas>'+BerlinRoads.credit+'</div>':'')+activity+'</section>'+
   '<section class="life-setup">'+(feedback?'<div class="life-feedback" role="status">'+e(feedback)+'</div>':'')+
   (win?link(next?'open/'+next.id:'return',next?'Next · '+next.title:'All missions','cta'):'')+cars+
   (m.hint?'<p class="note">'+m.hint+'</p>':'')+
   (m.route&&!m.manual?'<label class="life-assist"><input type="checkbox" id="life-assist" '+(run?.assist===false?'':'checked')+'> Start with steering assistance</label>':'')+
   link('play',win?'Replay mission':label[phase[index]]+' →',win?'btn':'cta',ready?'':'disabled')+
   (index?link('restart','Restart from first stage','btn'):'')+
   (m.school?'':'<p class="note">All vehicle specs and prices are fictional. Use the same mission to compare different cars.</p>')+
   '</section></div>'+history+'</section>'
  const map=root.querySelector('#life-map')
  if(map){
   const g=BerlinRoads.guide(...m.route)
   const points=g.path.map(p=>[p.x,p.z]).concat([g.point]),x=points.map(p=>p[0]),z=points.map(p=>p[1])
   const [x0,x1,z0,z1]=[Math.min(...x),Math.max(...x),Math.min(...z),Math.max(...z)]
   BerlinRoads.drawMap(map,(x0+x1)/2,(z0+z1)/2,Math.max(1800,(x1-x0)*1.28,(z1-z0)*3.95),g.path,g.s,0,true,m.route[1],m.route[0])
  }
  const opts=root.querySelector('#life-car')
  if(opts)opts.onchange=()=>{delete bank.active[m.id];store();brief(m,opts.value)}
 }
 function play(){
  const m=selected,c=focusCar
  if(!m||!eligible(m,c)||!unlocked(m,c))return
  const assist=!m.manual&&!!root.querySelector('#life-assist')?.checked
  const run=bank.active[m.id]??={index:0,car:c.id,steps:[]}
  run.assist=assist
  const phase=stages(m),stage=phase[run.index]
  store()
  launch(c,m,stage,assist,r=>{
   const verdict=outcome(m,stage,r)
   if(verdict.fail){brief(m,c.id,(r?.summary?r.summary+' · ':'')+verdict.fail);return}
   const detail=stage==='pack'?'Packed':stage==='park'?'Parking '+r.score+' · '+r.contacts+' contacts':stage==='school'?r.correct+' / '+r.total+' first try':r.support+' '+r.score+' · '+r.turns+' turns'
   run.steps.push({score:verdict.score,detail})
   run.index++
   const win=run.index===phase.length?record(bank,m,c,run.steps):null
   store();teaser();brief(m,c.id,win?'':'Checkpoint saved · '+detail,win)
  })
 }
 root.addEventListener('click',ev=>{
  const btn=ev.target.closest('[data-life]')
  if(!btn||btn.disabled)return
  const [k,v]=btn.dataset.life.split('/')
  if(k==='open')brief(byId(v))
  if(k==='return')hub()
  if(k==='play')play()
  if(k==='restart'){delete bank.active[selected.id];store();brief(selected,focusCar.id)}
  if(k==='garage')garage()
  if(k==='buy'&&!bank.paid.includes(+v)&&paints[v]&&pass().credits>=paints[v][2]){
   bank.paid.push(+v);store();unlockPaint();garage();teaser();notice('Paint unlocked · '+paints[v][0])
  }
  if(k==='use'&&bank.paid.includes(+v)){data.colors[api.current().id]=paints[v][1];store();showroom(api.current().id)}
 })
 return {hub,teaser,lesson:k=>brief(byId(k))}
}
})()
