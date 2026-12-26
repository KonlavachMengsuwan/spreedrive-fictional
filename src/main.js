;(()=>{
'use strict'
const $=id=>document.getElementById(id)
const e=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const paths={
flag:'M5 22V3M5 4c6-5 8 5 16 0v10c-7 5-10-5-16 0',
door:'M3 19V9l6-6h10a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5q-2 0-2-2ZM3 11h18m-6 4h3',
car:'M3 16v3h3v-2h12v2h3v-7l-2-2-2-5H7l-2 5-2 2zM5 10h14M6 13h2m8 0h2',
steer:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M3 10h18M12 14v8M6 10l6 5 6-5',
grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
compare:'M3 4h7v16H3zM14 4h7v16h-7zM6 8h1m10 0h1',
book:'M12 6Q7 3 2 5v15q5-2 10 1 5-3 10-1V5q-5-2-10 1v15',
heart:'M20 5.7a5 5 0 0 0-7.1 0l-.9.9-.9-.9A5 5 0 0 0 4 13l8 7.3L20 13a5 5 0 0 0 0-7.3Z',
info:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 11v5m0-9v.4',
bolt:'M14 2L4 14h7l-1 8 10-12h-7z',
fuel:'M3 21h12m-10 0V4h9v17M5 11h9m0 1h2q1 0 1 2v3a2 2 0 0 0 4 0V8l-3-3m3 6h-2V8',
expand:'M4 10V4h6m4 0h6v6m0 4v6h-6m-4 0H4v-6',
close:'M5 5l14 14M19 5L5 19',plus:'M4 12h16M12 4v16',minus:'M4 12h16',
reset:'M4 4v6h6M4 10a8.6 8.6 0 1 1 1 7',
down:'M5 9l7 7 7-7',right:'M9 5l7 7-7 7',back:'M19 12H5l7-7M5 12l7 7',
tick:'M4 12l5 6L20 6',
external:'M6 18L18 6M6 6h12v12',
speed:'M4 18a10 10 0 1 1 16 0H4M12 14l4-6M5 11h1m6-6v1m6 5h1',
time:'M20 14a8 8 0 1 1-16 0 8 8 0 1 1 16 0M12 14l3-4M9 2h6m-3 0v4m5 2l2-2',
range:'M18 10a6 6 0 1 0-12 0c0 4 6 11 6 11s6-7 6-11M14 10a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
boot:'M4 7h16q2 0 2 2v9q0 2-2 2H4q-2 0-2-2V9q0-2 2-2M9 7V4h6v3m-8 0v13m10-13v13',
search:'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0m-2 5.5 5 5',
filter:'M3 6h4m4 0h10M3 17h10m4 0h4M11 6a2 2 0 1 1-4 0 2 2 0 1 1 4 0m6 11a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
cam:'M3 7h5l1-3h6l1 3h5v13H3zM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
download:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',
road:'M7 3 2 21M17 3l5 18M12 4v3m0 4v3m0 4v3',
pin:'M12 21c-3-3-8-7-8-12a8 8 0 0 1 16 0c0 5-5 9-8 12M15 9a3 3 0 1 1-6 0 3 3 0 0 1 6 0'
}
const icon=(k,n=19,fill='none')=>'<svg width="'+n+'" height="'+n+'" viewBox="0 0 24 24" fill="'+fill+'" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+paths[k]+'"/></svg>'
const b=(act,s,cls='',title='')=>'<button type="button" data-go="'+act+'" class="'+cls+'" '+(title?'aria-label="'+e(title)+'" title="'+e(title)+'"':'')+'>'+s+'</button>'
const a=(href,text)=>'<a target="_blank" rel="noopener noreferrer" href="'+e(href)+'">'+text+'</a>'
const money=n=>'€'+Number(n).toLocaleString('en-GB',{maximumFractionDigits:0})
const val=(v,unit='')=>v===undefined||v===null||v===''?'—':e(v)+unit
const trim=c=>e(c.trim),model=c=>c.brand+' '+c.model,name=c=>e(model(c)),key=c=>c.id
const cars=window.CARS,shots=window.SHOTS
const all=new Map(cars.map(c=>[c.id,c]))
const groups=new Map()
for(const c of cars){if(!groups.has(model(c)))groups.set(model(c),[]);groups.get(model(c)).push(c)}
const brands=[...new Set(cars.map(c=>c.brand))].sort((a,b)=>a.localeCompare(b))
const eq={ac:'Air conditioning',park:'Parking aid',acc:'Adaptive cruise',phone:'Phone integration',nav:'Navigation',led:'LED headlights',alloy:'Alloy wheels',lane:'Lane keeping',blind:'Lane change assist',isofix:'Child seat anchors',aeb:'Emergency braking',rain:'Rain sensor',usb:'Wireless charging',heat:'Heat pump',dab:'DAB radio',paintPrice:'Metallic paint',hill:'Hill start assist',citybrake:'City emergency braking',walker:'Pedestrian detection',signs:'Sign recognition',crash:'Collision warning',ccsCable:'AC station cable',houseCable:'Domestic charging cable',v2l:'Vehicle-to-load',v2g:'Vehicle-to-grid',beam:'High beam assist',limit:'Speed limiter',foldseats:'Folding rear seats'}
const storeKey='spree.fiction.41'
let data={journeys:{},favs:[],compare:[],colors:{},notes:{},reports:{},cost:{km:12000,electric:.35,petrol:1.8,diesel:1.7,lpg:1.05,fee:0}}
let stored=true
try{const q=JSON.parse(localStorage.getItem(storeKey));if(q)Object.assign(data,q)}catch{stored=false}
const save=()=>{try{localStorage.setItem(storeKey,JSON.stringify(data))}catch{stored=false}}
for(let k of ['favs','compare'])data[k]=data[k].filter(id=>all.has(id))
const baseFilters=()=>({q:'',brand:'',fuel:'',sort:'order',single:false,max:35000,body:'',gear:'',seats:'',boot:'',minrange:'',feature:'',saved:false})
let f=baseFilters(),count=16,page='home',current=all.get(data.current)||groups.get('Lumori Fenn')?.[0]||cars[0],studio,timer,disposeDrive=null,full=false
const paints=['Solar yellow','Flame red','Atlantic blue','Olive green','Pearl white','Slate silver','Graphite','Champagne gold','Iris']
const color=c=>data.colors[c.id]||initialColor(c)
const fav=c=>data.favs.includes(c.id),picked=c=>data.compare.includes(c.id)
const badge=c=>'<span class="badge b-'+c.fuel.split(' ')[0]+'">'+icon(/Electric|ybrid/.test(c.fuel)?'bolt':'fuel',13)+c.fuel+'</span>'
const firstThumb=new Map([...groups].map(([m,list])=>[m,list[0]]))
const variantsCache=new Map()
let booth=null,snapshot
function thumb(c){
 const fallback=shots[model(c)]
 if(c===firstThumb.get(model(c))&&color(c)===initialColor(c))return fallback
 if(!(picked(c)||fav(c)||data.colors[c.id])||!studio||booth===false)return fallback
 const k=c.id+'/'+color(c)
 if(variantsCache.has(k))return variantsCache.get(k)
 try{
  if(!booth){
   snapshot=document.createElement('canvas')
   snapshot.style.cssText='position:fixed;left:-600px;top:0;width:380px;height:185px;visibility:hidden;pointer-events:none'
   document.body.appendChild(snapshot)
   booth=new Studio(snapshot,true)
  }
  booth.show(c,color(c))
  const item=snapshot.toDataURL('image/webp',.88)
  if(variantsCache.size>=32)variantsCache.delete(variantsCache.keys().next().value)
  if(item.length>900){variantsCache.set(k,item);return item}
 }catch{booth=false}
 return fallback
}
const photo=c=>'<img alt="" loading="lazy" src="'+thumb(c)+'">'
const compareBtn=(c,mini=false)=>b('compare:'+c.id,icon(picked(c)?'tick':'plus',17)+(mini?'':picked(c)?'Added':'Compare'),(mini?'square':'btn')+(picked(c)?' in':''),(picked(c)?'Remove from comparison':'Add to comparison')+' · '+model(c))
const heart=c=>b('fav:'+c.id,icon('heart',19,fav(c)?'currentColor':'none'),'like '+(fav(c)?'liked':''),(fav(c)?'Unsave':'Save')+' '+model(c))
const power=c=>val(c.power,' kW')
const energy=c=>val(c.use,['Electric','Plug-in hybrid'].includes(c.fuel)?' kWh':' L')
const featured=['Lumori Fenn','Brannic Kabel','Ostmere Takt','Talveri Kip','Kielwen Wolke','Polvane Kamm','Jorven Arie','Notenau Fluss']
const shapeLabel={city:'City car',hatch:'Hatchback',suv:'SUV',coupe:'Coupé / convertible',saloon:'Saloon',estate:'Estate',van:'Van',mpv:'MPV'}
const monthly=c=>{
 const r=data.cost
 if(!c.use||c.fuel==='Plug-in hybrid'&&!c.extra)return null
 const unit=c.fuel==='Diesel'?r.diesel:c.fuel==='LPG'?r.lpg:/Electric|Plug-in/.test(c.fuel)?r.electric:r.petrol
 return (unit*c.use+(c.fuel==='Plug-in hybrid'?c.extra*r.petrol:0))*r.km/1200
}
function notice(s){clearTimeout(timer);$('toast').hidden=false;$('toast').textContent=s;timer=setTimeout(()=>$('toast').hidden=true,2600)}
function nav(){
 $('nav').innerHTML=[['home','car','Showroom'],['career','flag','Career'],['browse','grid','Catalogue'],['versus','compare','Compare'],['rules','book','Road rules']].map(([id,k,t])=>b(id,icon(k,18)+t+(id==='versus'?'<b class="'+(data.compare.length?'filled':'')+'">'+data.compare.length+'</b>':''),page===id?'on':'')).join('')
 $('actions').innerHTML=b('saved',icon('heart',18)+'<span>Saved</span><b>'+data.favs.length+'</b>',f.saved&&page==='browse'?'on':'','Saved cars')+b('about',icon('info'),'circle','About SpreeDrive, credits and sources')
}
function modal(title,content,big=false){
 const m=$('modal')
 m.className=big?'big':''
 m.innerHTML='<div class="modalbar"><h2 id="modalTitle">'+title+'</h2>'+b('dismiss',icon('close'),'square','Close')+'</div><div class="sheet">'+content+'</div>'
 m.setAttribute('aria-labelledby','modalTitle')
 if(!m.open)m.showModal()
 m.scrollTop=0
}
function close(){if($('modal').open)$('modal').close()}
function expand(on){
 full=on;document.body.classList.toggle('fullscreen',full);$('stage').classList.toggle('full',full)
 sceneUI()
}
function sceneUI(){
 const c=current
 $('title').innerHTML='<h1 class="'+(model(c).length>14?'long':'')+'">'+name(c)+'</h1><div class="tagline">'+badge(c)+'<span>'+shapeLabel[c.body]+' &nbsp;·&nbsp; '+c.seats+' seats</span></div>'
 $('stagebuttons').innerHTML=(full?b('inspect:'+c.id,icon('door',16)+'Inspect','inview'):'')+heart(c)+b('expand',icon(full?'close':'expand'),'',full?'Close full screen':'Full screen')
 $('finish').innerHTML='<small>Paint preview &nbsp;·&nbsp; '+e(paints[PAINTS.indexOf(color(c))])+'</small>'+PAINTS.map((col,i)=>i>=9&&color(c)!==col||i===8&&PAINTS.indexOf(color(c))>=9?'':b('paint:'+i,'','swatch '+(color(c)===col?'on':''),paints[i]).replace('<button','<button style="--paint:'+col+'"')).join('')
 $('views').innerHTML=b('inside:'+c.id,icon('steer',17)+'Interior','inside','Sit inside and drive')+b('views',icon('cam',17)+'View','orient','Choose camera')+b('minus',icon('minus',16),'','Zoom out')+b('plus',icon('plus',16),'','Zoom in')+b('reset',icon('reset',18),'','Reset view')
}
function config(){
 const c=current,options=groups.get(model(c)),stat=(symbol,label,value)=>'<div>'+icon(symbol,21)+'<small>'+label+'</small><b>'+value+'</b></div>'
 const delta=35000-data.cost.fee-c.price
 $('config').innerHTML='<div class="pricebar"><div><div class="tiny">Game price</div><div class="price">'+money(c.price)+'</div></div><div class="stamp '+(delta<0?'over':'')+'">'+icon(delta>=0?'tick':'info',15)+money(Math.abs(delta))+(delta<0?' over':' left')+'</div></div>'+
 b('variants','<span><small>Version &nbsp;·&nbsp; '+options.length+' choices</small><b>'+trim(c)+'</b></span>'+icon('down'),'variant','Select a version')+
 '<div class="nums">'+stat('speed','Power',power(c)+' <small>/ '+val(c.ps,' PS')+'</small>')+stat('time','0–100 km/h',val(c.zero,' s'))+
 (c.range?stat('range','EV range',c.range+' km'):stat('fuel','Per 100 km',energy(c)))+stat('boot','Boot space',val(c.boot,' L'))+'</div>'+
 '<div class="detailrow">'+b('detail:'+c.id,'All specifications '+icon('right',15),'txt accent')+b('expenses','Budget & costs','txt')+'</div>'+
 '<div class="show-actions">'+b('inspect:'+c.id,icon('door',19)+'Inspect car','show-open','Open doors, bonnet and boot')+b('pack:'+c.id,icon('boot',18)+'Luggage test','show-pack','Try packing the boot')+'</div>'+
 '<div class="controls">'+b('drive:'+c.id,icon('steer',20)+'Test drive','cta')+compareBtn(c)+'</div>'+
 '<p class="hint">Game budget €35,000 · '+(data.cost.fee?money(data.cost.fee)+' reserved for extras':'Fictional car stats')+'</p>'
}
function show(c){
 current=c;data.current=c.id;save();sceneUI();config()
 try{
  if(!studio)studio=Studio($('showcar'))
  studio.show(c,color(c))
 }catch(err){
  console.warn('Static preview',err.message)
  $('showcar').style.background='url("'+shots[model(c)]+'") center 55% / 80% auto no-repeat'
  $('views').innerHTML='<small>3D unavailable</small>'
  $('finish').hidden=true
 }
}
function filterCars(){
 const raw=fold(f.q).trim().replace(/\s+/g,' ')
 const query=raw.split(' ').filter(Boolean)
 const exact=[...groups.keys()].some(s=>fold(s)===raw)
 const match=c=>exact?(fold(model(c))===raw||fold(model(c)).startsWith(raw+' ')):query.every(s=>fold([model(c),c.trim,c.edition,c.fuel,c.ps,c.gear,c.fuel==='Hybrid'?'petrol':'',shapeLabel[c.body]].join(' ')).includes(s))
 const test=c=>(!f.saved||fav(c))&&(!f.fuel||f.fuel===c.fuel)&&(!f.brand||f.brand===c.brand)&&(!f.body||f.body===c.body)&&
 (f.saved&&f.max===35000||c.price+data.cost.fee<=f.max)&&(!f.gear||(f.gear==='manual')===(c.gear==='Manual'))&&(!f.feature||c[f.feature]==='Standard')&&(!f.boot||c.boot>=+f.boot)&&(!f.seats||c.seats>=+f.seats)&&(!f.minrange||c.range>=+f.minrange)&&match(c)
 const order=(x,y)=>{const a=featured.indexOf(model(x)),d=featured.indexOf(model(y));return (a<0?100:a)-(d<0?100:d)||model(x).localeCompare(model(y))||x.price-y.price}
 const rank=c=>monthly(c)??Infinity
 const sorter={order,monthly:(x,y)=>rank(x)-rank(y),five:(x,y)=>x.price+60*rank(x)-y.price-60*rank(y),alpha:(x,y)=>model(x).localeCompare(model(y))||x.price-y.price,price:(x,y)=>x.price-y.price,high:(x,y)=>y.price-x.price,length:(x,y)=>(x.length||20)-(y.length||20)}[f.sort]||((x,y)=>(y[f.sort]||0)-(x[f.sort]||0))
 const result=cars.filter(test).sort(sorter),out=new Map()
 for(const c of result){
  const k=f.saved||f.single?c.id:model(c)
  if(!out.has(k))out.set(k,[])
  out.get(k).push(c)
 }
 return [...out.values()]
}
function fold(s){return String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[.\-]/g,'')}
function browse(){
 const lists=filterCars(),n=lists.reduce((a,g)=>a+g.length,0)
 const nGroups=new Set(lists.map(arr=>model(arr[0]))).size
 $('results').textContent=f.saved?n+' saved version'+(n===1?'':'s'):nGroups+' model'+(nGroups===1?'':'s')+' · '+n+' version'+(n===1?'':'s')
 $('viewOptions').innerHTML=f.saved?'':b('group','Models',f.single?'':'active')+b('ungroup','Versions',f.single?'active':'')
 $('filters').innerHTML=icon('filter',17)+'Filters'
 $('chips').innerHTML=['','Electric','Petrol','Hybrid','Plug-in hybrid','Diesel','LPG'].map(t=>b('fuel:'+t,t||'All fuels',f.fuel===t?'on':'')).join('')
 $('sort').value=f.sort;if($('query').value!==f.q)$('query').value=f.q
 const moneySort=['monthly','five'].includes(f.sort)
 const tags=[moneySort?(f.sort==='monthly'?'Monthly energy':'Price, extras and five years of energy')+' at '+data.cost.km.toLocaleString('en-GB')+' km/year':'',f.saved?'Saved only':'',f.brand,shapeLabel[f.body],f.gear,f.max!==35000?'Up to '+money(f.max):'',f.seats?f.seats+'+ seats':'',f.boot?f.boot+'+ L':'',f.minrange?f.minrange+'+ km':'',eq[f.feature],data.cost.fee&&!f.saved?'Includes '+money(data.cost.fee)+' extra':f.saved&&data.cost.fee?'All saved versions, including any over budget':''].filter(Boolean)
 $('filterstate').innerHTML=tags.length?'<span>'+e(tags.join('  ·  '))+'</span><div class="row">'+(data.cost.fee||moneySort?b('expenses','Budget & costs','txt'):'')+b('clear','Clear filters','txt accent')+'</div>':''
 $('cards').innerHTML=lists.slice(0,count).map(list=>{
  let c=list[0],cost=f.sort==='price'||f.sort==='order'||f.sort==='alpha'
  let extra=f.single||f.saved
  let stat={range:c.range?c.range+' km range':'—',power:power(c),length:val(c.length,' m'),boot:val(c.boot,' L boot'),monthly:costper(c)+'/month',five:monthly(c)===null?'—':money(c.price+data.cost.fee+monthly(c)*60)+' over 5 yr'}[f.sort]||power(c)
  let desc=extra?'<span class="caption trimline">'+trim(c)+'</span><span class="caption">'+stat+' · '+c.doors+' doors</span>':'<span class="caption">'+stat+' · '+list.length+(list.length===1?' version':' versions')+'</span>'
  return '<article class="card '+(current.id===c.id?'chosen':'')+'">'+b('select:'+c.id,'<span class="photo">'+photo(c)+badge(c)+'</span><span class="copy"><strong>'+name(c)+'</strong>'+desc+'</span>','choose','View '+model(c)+' '+c.trim)+heart(c)+'<div class="detailrow"><div>'+(cost&&list.length>1?'<small>From </small>':'')+money(c.price)+'</div>'+compareBtn(c,true)+'</div></article>'
 }).join('')||'<div class="empty"><h3>'+(f.saved&&!data.favs.length?'Save a version with the heart icon':'No matches')+'</h3>Try a different search or budget.<br>'+b('clear','Show all cars','btn')+'</div>'
 $('more').innerHTML=lists.length>count?b('more','Show more cars '+icon('down',16),'btn'):''
}
function select(id){
 close();if(full)expand(false);page='home';$('home').hidden=false;$('page').hidden=true;$('page').onclick=null;nav();show(all.get(id));browse();window.scrollTo(0,0)
}
function catalogue(){
 close();if(full)expand(false);page='browse';$('home').hidden=false;$('page').hidden=true;$('page').onclick=null;nav();browse();$('catalogue').scrollIntoView()
}
function field(key,title,options,first,val){
 return '<label class="field">'+title+'<select id="'+key+'">'+[[null,first],...options.map(x=>typeof x==='string'||typeof x==='number'?[x,x]:x)].map(([v,s])=>'<option value="'+e(v)+'" '+(String(v??'')===String(val)?'selected':'')+'>'+e(s)+'</option>').join('')+'</select></label>'
}
function number(id,label,n,min,max,step=1){return '<label class="field">'+label+'<input type="number" id="'+id+'" inputmode="decimal" min="'+min+'" max="'+max+'" step="'+step+'" required value="'+n+'"></label>'}
function filters(){
 modal('Find a car','<form id="filtersForm"><p class="muted">Fictional prices and specs · '+brands.length+' makes. '+(data.cost.fee?money(data.cost.fee)+' reserved for extra costs.':'Game prices only.')+'</p><div class="form">'+
 field('make','Make',brands,'Any make',f.brand)+number('max','Game budget (€)',f.max,1,35000)+
 field('body','Body style',Object.entries(shapeLabel),'All styles',f.body)+field('gear','Transmission',[['manual','Manual'],['auto','Automatic / electric']],'Either',f.gear)+
 field('seats','Minimum seats',[4,5,6,7],'Any',f.seats)+field('boot','Minimum boot (L)',[250,300,350,400,450,500,600],'Any',f.boot)+field('minrange','Min. EV range (km)',[100,200,250,300,350,400,450,500],'Any',f.minrange)+field('feature','Standard equipment',Object.entries(eq).filter(([k])=>cars.some(c=>c[k]==='Standard')),'Any',f.feature)+'</div><div class="stick">'+b('clear','Reset','btn')+'<button type="submit" class="cta">Apply filters</button></div></form>')
 $('filtersForm').onsubmit=event=>{event.preventDefault();for(let k of ['body','gear','seats','boot','minrange','feature'])f[k]=$(k).value;f.max=+$('max').value;f.brand=$('make').value;count=16;catalogue()}
}
const formatted=(c,k)=>typeof c[k]==='number'?money(c[k])+' option':val(c[k])
const row=(s,k,u='')=>[s,c=>val(c[k],u)]
const mm=(label,k)=>[label,c=>c[k]?Math.round(c[k]*1000)+' mm':'—']
const consume=(label,k)=>[label,c=>val(c[k],/Electric|Plug-in/.test(c.fuel)?' kWh/100 km':' L/100 km')]
const costper=(c,scale=1)=>monthly(c)===null?'—':money(monthly(c)*scale)
const specs=[
 ['Simulated costs',[
  ['Game price',c=>money(c.price)],['Including extras',c=>money(c.price+data.cost.fee)],
  ['Room to €35,000',c=>{let left=35000-c.price-data.cost.fee;return left<0?money(-left)+' over':money(left)}],
  ['Energy / month',c=>costper(c)],['Energy / year',c=>costper(c,12)],['Price + 5 years of energy¹',c=>monthly(c)===null?'—':money(c.price+data.cost.fee+monthly(c)*60)]
 ]],
 ['Body & trim',[
  row('Edition','edition'),['Body',c=>shapeLabel[c.body]],row('Doors','doors'),row('Seats','seats')
 ]],
 ['Engine & performance',[
  ['Powertrain',c=>c.fuel],row('Drive','drive'),row('Gearbox','gear'),row('Gears','gears'),row('Power','power',' kW'),row('Metric horsepower','ps',' PS'),row('Torque','torque',' Nm'),row('0–100 km/h','zero',' s'),row('Top speed','speed',' km/h'),row('Displacement','cc',' cm³'),row('Cylinders','cyl'),row('Tank','tank',' L')
 ]],
 ['Energy & charging',[
  consume('Combined','use'),row('Plug-in petrol','extra',' L/100 km'),row('Battery depleted','depleted',' L/100 km'),
  consume('City','city'),consume('Suburban','suburban'),consume('Country road','rural'),consume('Motorway','fast'),
  row('Electric range','range',' km'),row('City EV range','urban',' km'),row('Battery net','net',' kWh'),row('Battery gross','gross',' kWh'),row('Charging (kW)','charge')
 ]],
 ['Simulated dimensions',[
  mm('Length','length'),mm('Width','width'),mm('With mirrors','mirror'),mm('Height','height'),mm('Wheelbase','wheelbase'),row('Turning circle','turn',' m'),row('Boot space','boot',' L'),row('Seats down, to roof','fold',' L'),row('Kerb weight','mass',' kg'),row('Payload','payload',' kg'),row('Max. mass','maxmass',' kg'),row('Tyres','tyre')
 ]],
 ['Game equipment',Object.entries(eq).map(([k,label])=>[label,c=>formatted(c,k)])]
]
const explain=()=>'<p class="note">¹ Five years of simulated energy use at '+data.cost.km.toLocaleString('en-GB')+' km/year, plus the game price and '+money(data.cost.fee)+' for extras. All vehicle values are fictional. A dash means a value is missing or does not apply.</p>'
const note=c=>'<label class="field">My notes<textarea data-note="'+c.id+'" maxlength="1000" placeholder="How did it feel to drive, park or pack?">'+e(data.notes[c.id])+'</textarea></label>'
function versions(){
 const list=groups.get(model(current)),base=list[0],allowed=new Set(filterCars().flat().map(c=>c.id))
 modal(name(current)+' · '+list.length+(list.length===1?' version':' versions'),'<p>Choose a fictional trim. Each price difference and equipment change is relative to the least expensive version in the game.</p>'+
 list.map(c=>{
  const add=Object.keys(eq).filter(k=>c[k]==='Standard'&&base[k]!=='Standard').map(k=>eq[k])
  const removed=Object.keys(eq).filter(k=>base[k]==='Standard'&&c[k]!==undefined&&c[k]!=='Standard').map(k=>eq[k])
  const line=[c.fuel,power(c),c.gear,c.doors+' doors',c.range?c.range+' km range':(c.use?energy(c)+'/100 km':''),c.zero?c.zero+' s to 100':''].filter(Boolean).join(' · ')
  const mark=picked(c)?'In Compare':''
  return b('select:'+c.id,'<span><b>'+trim(c)+'</b><small>'+line+'</small>'+(add.length?'<small class="diff">Standard · '+add.join(', ')+'</small>':'')+(removed.length?'<small>No longer standard · '+removed.join(', ')+'</small>':'')+(!allowed.has(c.id)?'<small class="warn">Outside your current filters</small>':'')+'</span><span class="right"><b>'+money(c.price)+'</b><small>'+(c===base?'Base':'+'+money(c.price-base.price))+'</small><small class="diff">'+mark+'</small></span>','pick'+(current===c?' on':''))
 }).join(''),true)
}
function insideButton(c){
 return b('inside:'+c.id,icon('steer',16)+'Interior','txt accent','Sit inside '+model(c))
}
function cabinNote(c){
 return '<div class="cab-note"><div class="row between wrapline"><b>From the driver’s seat</b>'+insideButton(c)+'</div><small>Original game interior · '+trim(c)+'</small></div>'
}
function details(c){
 modal(name(c),'<p><b>'+trim(c)+'</b> · Fictional prices and specifications</p><div class="row between wrapline">'+b('compare:'+c.id,icon(picked(c)?'tick':'plus',17)+(picked(c)?'Added':'Compare'),'btn'+(picked(c)?' in':''))+'</div>'+
 cabinNote(c)+specs.map(([heading,rows])=>'<h3>'+heading+'</h3><dl>'+rows.filter(([,fn])=>fn(c)!=='—').map(([label,fn])=>'<div><dt>'+label+'</dt><dd>'+fn(c)+'</dd></div>').join('')+'</dl>').join('')+
 explain()+note(c)+'<div class="stick">'+b('expenses','Budget & costs','btn')+b('drive:'+c.id,icon('steer')+'Test drive','cta')+'</div>',true)
}
function expenses(){
 const r=data.cost
 modal('Budget & energy costs','<form id="costForm"><p class="muted">See how changing the rates or distance affects your game budget. The catalogue adds your extras to each fictional price before filtering.</p><div class="form">'+
 number('fee','Extras per car (€)',r.fee,0,35000)+number('km','Kilometres per year',r.km,0,200000)+number('electric','Electricity (€/kWh)',r.electric,0,9,.001)+number('petrol','Petrol (€/L)',r.petrol,0,10,.001)+number('diesel','Diesel (€/L)',r.diesel,0,10,.001)+number('lpg','LPG (€/L)',r.lpg,0,10,.001)+'</div><p class="note">The game multiplies simulated consumption per kilometre by distance and the rates above. Plug-in hybrids use both electricity and petrol. Rates are examples. Other running costs are excluded.</p><div class="stick">'+b('dismiss','Cancel','btn')+'<button type="submit" class="cta">Update estimates</button></div></form>')
 $('costForm').onsubmit=ev=>{
  ev.preventDefault();for(const k of Object.keys(r))r[k]=+$(k).value
  save();close();config();browse();if(page==='versus')versus()
  notice(page==='versus'?'Comparison updated':model(current)+' · '+costper(current)+' energy per month')
 }
}
function subpage(k){
 close();if(full)expand(false);page=k;$('home').hidden=true;$('page').hidden=false;$('page').innerHTML='';$('page').onclick=null;nav();window.scrollTo(0,0)
}
let different=false
const comparison=()=>data.compare.map(id=>all.get(id))
function versus(){
 const list=comparison()
 subpage('versus')
 const title='<div class="comparehead"><div><h2>Compare cars <span>'+list.length+' / 4</span></h2><p class="muted">Compare fictional trims, specs and costs side by side.</p></div><div class="row wrapline">'+(list.length?b('csv',icon('download',16)+'CSV','btn','Save comparison as CSV')+b('expenses','Budget & costs','btn'):'')+b('browse',icon('plus',17)+'Find cars','cta')+'</div></div>'
 if(!list.length){$('page').innerHTML=title+'<div class="empty"><h3>Choose your first car</h3>Use the plus on a catalogue card or select Compare in the showroom.<br>'+b('compare:'+current.id,'Add '+name(current),'btn')+'</div>';return}
 if(list.length<2)different=false
 const ths=list.map(c=>'<th scope="col"><div class="row between"><button data-go="select:'+c.id+'">'+name(c)+'</button>'+b('compare:'+c.id,icon('close',17),'remove','Remove '+model(c))+'</div><small>'+trim(c)+'</small></th>').join('')
 const group=(title,rows)=>rows?'<tr class="category"><th scope="rowgroup">'+title+'</th>'+list.map(()=>'<td></td>').join('')+'</tr>'+rows:''
 const tr=(label,values,cls='')=>'<tr class="'+cls+'"><th scope="row">'+label+'</th>'+values.map(v=>'<td>'+v+'</td>').join('')+'</tr>'
 const overview=tr('Showroom',list.map(c=>b('select:'+c.id,photo(c),'comparepic','Open in showroom')+b('drive:'+c.id,icon('steer',16)+'Test drive','txt accent')))
 const loading=tr('Practicality',list.map(c=>b('inspect:'+c.id,icon('door',16)+'Inspect car','txt accent')+'<br>'+b('pack:'+c.id,icon('boot',16)+'Luggage test','txt')))
 const interiors=tr('Driver view',list.map(c=>insideButton(c)+'<br><small>'+({integrated:'Embedded screen',tablet:'Raised screen',panorama:'Panoramic panel',island:'Central instruments',tower:'Portrait screen',joined:'Linked displays',high:'High instruments'}[interiorProfile(c).layout]||'')+' · simulated</small>'))
 const table=specs.map(([heading,rows])=>group(heading,rows.map(([label,fn])=>{
  const cells=list.map(fn),diff=new Set(cells).size>1
  if(!diff&&(different||cells[0]==='—'))return ''
  return tr(label,cells,diff?'different':'')
 }).join(''))).join('')
 const bottom=tr('Last practice',list.map(c=>e(data.reports[c.id]?.summary||'—')))+tr('Notes',list.map(note))
 $('page').innerHTML=title+'<div class="diffbar">'+(list.length>1?'<label><input id="diff" type="checkbox" '+(different?'checked':'')+'> Differences only</label>':'')+'<span class="note">'+data.cost.km.toLocaleString('en-GB')+' km/year · '+money(data.cost.fee)+' reserved for extras</span></div><div class="tablewrap" tabindex="0" aria-label="Comparison table, scroll for more"><table class="comparison"><thead><tr><th>Game versions</th>'+ths+'</tr></thead><tbody>'+overview+loading+interiors+table+bottom+'</tbody></table></div>'+explain()
 if($('diff'))$('diff').onchange=ev=>{different=ev.target.checked;versus()}
}
function csv(){
 const list=comparison(),rows=[['SpreeDrive 4.1',...list.map(()=>'Fictional trims, prices, specs and costs')],['Vehicle',...list.map(model)],['Trim',...list.map(c=>c.trim)],['Distance per year (km)',...list.map(()=>data.cost.km)],['Extras (€)',...list.map(()=>data.cost.fee)]]
 for(const [section,fields] of specs)for(const [label,fn] of fields)rows.push([section+' / '+label,...list.map(fn)])
 rows.push(['My notes',...list.map(c=>data.notes[c.id]||'')])
 rows.push(['SpreeDrive',...list.map(()=>'Independent non-commercial game by Konlavach Mengsuwan. No sales offer or manufacturer endorsement.')])
 const q=v=>{let s=String(v).replaceAll('&amp;','&').replaceAll('&quot;','"').replaceAll('&lt;','<').replaceAll('&gt;','>');if(/^[\s]*[=+@-]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"'}
 const url=URL.createObjectURL(new Blob(['\uFEFF'+rows.map(r=>r.map(q).join(';')).join('\r\n')],{type:'text/csv;charset=utf-8'}))
 const link=document.createElement('a');link.href=url;link.download='SpreeDrive-4.1.csv';link.click();setTimeout(()=>URL.revokeObjectURL(url),2000)
}
function about(){
 const maker=a('https://github.com/KonlavachMengsuwan',e($('game-maker').textContent)+icon('external',16))
 modal('About SpreeDrive 4.1','<div class="maker-credit"><span class="tiny">Game maker</span>'+maker+'</div>'+
 $('disclaimer').innerHTML+
 '<p>Explore '+cars.length+' versions across '+groups.size+' model families and '+brands.length+' makes. Select a car, drag to rotate, pinch or zoom to inspect it, and choose a version for the comparison table.</p>'+
 '<h3>Life in Berlin</h3><p>Open Career to play 11 missions. Each challenge has checkpoints. Your best score earns one star, two at 80 and three at 95. New stars add 25 XP and 50 paint credits each. Your first win in each mission adds 80 XP and 50 credits. Free Drive scores start after 250 m and two observed turns, lane changes or controlled crossings.</p>'+
 '<h3>Street school</h3><p>Try animated lessons on buses, cycling and roadworks. Bus stops and road markings are fictional. Coach prompts, distance estimates and automated braking are simplified game aids. Read the current rules and learn with a qualified instructor.</p>'+
 '<h3>Play with a €35,000 budget</h3><p>Choose Kiez, Spree or Nacht to try different versions of a car. The game generates each trim’s price, dimensions, equipment and performance. Choose Budget & costs to change the energy rates or set aside money for extras.</p>'+
 '<h3>What the 3D preview shows</h3><p>Body templates combine stylised design cues with fictional dimensions and tyre sizes. Pick a paint colour and use Interior to sit inside. Try another trim to compare the cabin palette, console and instrumentation.</p>'+
 '<h3>Inspect car and luggage test</h3><p>Tap the markers or panel controls. Drag to orbit and pinch to zoom. Luggage test opens a top view. Add bags, drag them within the outlined area, rotate them or fold the rear seats. The rectangular loading area uses simulated dimensions and boot capacity. Opening shapes, hinge paths, under-bonnet layouts, seat mechanisms and interiors are illustrative. On seven-seat cars the third row is shown stowed. Check the actual vehicle before loading it.</p>'+
 '<h3>Driving controls</h3><p>Drive with WASD. Hold the arrow keys to look left, right, up or down. Release to return or press Home to recenter immediately. Use Q or E for the left or right indicator and H for hazards. Press V to cycle through mirror views or tap the mirror icon. A moving dot under the controls shows the front wheel angle. With a standard gamepad, use the left stick for steering, right trigger for drive and left trigger for brake. The shoulder buttons operate the indicators. Press I in Driver view to adjust eye height, distance and view. B cycles the in-car screen and U toggles the focus view. The steering returns to centre when released and becomes less sensitive at speed. The model estimates grip, braking and power delivery. All cars use simplified D and R controls, including manual models.</p>'+
 '<h3>Parking practice</h3><p>Choose Test drive → Parking. Start in the indicated gear, then hold W to move. Brake to a stop with S before changing direction with R. Use the green bay arrow for orientation and the moving guides to estimate your path. Finish with all four corners inside, within 8° of straight, and hold the brake. The exercises use a fictional car park, a rectangular body footprint excluding mirrors, and simulated aids for every car regardless of equipment.</p>'+
 '<h3>Living Berlin</h3><p>Choose Test drive → Berlin streets. Use the clock or T for time, weather and rush hours. The weather icon cycles through seven scenes. Amber eye buttons indicate a vehicle or cyclist near your side. Check over your shoulder with Z or X. These aids are simulated on every car. Press J to inspect your trip, then use Last journey in the route planner to revisit it. Reports track the on-screen head turns you perform and include assisted driving.</p>'+
 '<h3>Berlin Free Drive</h3><p>Choose a start and destination or explore without GPS. Steering assist follows the suggested route and you can request turns with A or D. Switch to manual steering with F. Open the map with M and tap a street to set your destination. Drag in Chase or High view to look around. Use R for reverse while stopped and C to switch views. These selected streets have simplified junctions, simulated signals and traffic. They omit some access rules, turn restrictions, construction and road details. Use this map only for play.</p><p>'+BerlinRoads.credit+' · '+a('https://opendatacommons.org/licenses/odbl/1-0/','ODbL 1.0')+' · '+a('https://download.geofabrik.de/europe/germany/berlin/','Geofabrik Berlin')+' extract dated 24 December 2026. '+b('osm','Save map data','txt accent')+'</p><h3>Guided practice</h3><p>Drive 800 m through a fictional city route with bend assistance and emergency stopping. Use WASD to drive and the arrow keys to look around, Space for hard braking, C for camera and P to pause. Touch controls are available on phones. Vehicle performance and weather effects are simulated. Choose C for the driver’s seat. Drag to look around or down, I adjusts the driving position, B switches displays and U reduces overlays. The 3D interiors interpret model-family layouts using shared components. Buttons and displays are illustrative and individual trim equipment may differ.</p>'+
 '<p>Road rules includes 13 illustrated situations and links to the '+a('https://www.gesetze-im-internet.de/stvo_2013/','German traffic code')+'. This game is a study aid. Follow current law, signs and professional instruction on the road.</p>'+
 '<h3>Saved on this device</h3><p>Favourites, parking scores, seat settings, selected paint, comparisons, latest drive notes and cost settings use local browser storage when available. Moving the HTML file or clearing storage may reset them. Export your comparison to CSV to keep a copy.</p>'+
 '<h3>Play and share</h3><p>Share the '+a('https://konlavachmengsuwan.github.io/spreedrive-fictional/','game link')+' with friends on phones and laptops. For offline play, extract the ZIP and open SpreeDrive-4.1.html in a WebGL browser. The website and offline file keep separate saves.</p>'+
 '<p class="note">Built with Three.js and Manrope. Roads, tram tracks and buildings © '+a('https://www.openstreetmap.org/copyright','OpenStreetMap contributors')+' · ODbL 1.0. Stop placement is approximate. Vehicle behaviour and schedules are simulated.</p>')
}
let realBay=false
function parkingChoices(c){
 const car=drivePhysics(c)
 const plans=[
  ['Reverse bay','Reverse right and finish facing the aisle.','M112 24H92Q56 24 56 56V76','M50 68l6 8 6-8'],
  ['Parallel parking','Reverse between two cars beside the kerb.','M123 24H114C80 24 93 66 59 66H49','M57 60l-8 6 8 6'],
  ['Tight forward bay','Swing right into a narrower space. Finish nose in.','M15 24H33Q70 24 70 61V76','M64 68l6 8 6-8']
 ]
 const graphics=i=>{
  const along=i===1,rect=along?'x="37" y="51" width="56" height="30"':'x="'+(i===0?39:53)+'" y="39" width="34" height="50"'
  const bays=along?'M0 85H133M33 51V84M97 51V84':'M'+(i===0?34:48)+' 39v54h44V39'
  return '<svg viewBox="0 0 132 102" aria-hidden="true"><path d="M2 25h128" stroke="#718090" stroke-dasharray="7 7"/><path d="'+bays+'" fill="none" stroke="#738798" stroke-width="2"/><rect '+rect+' rx="4" fill="#d3f57921" stroke="#d3f579"/><path d="'+plans[i][2]+'" stroke="#d3f579" fill="none" stroke-width="2.7" stroke-dasharray="4 3"/><path d="'+plans[i][3]+'" fill="none" stroke="#d3f579" stroke-width="3"/><g transform="translate('+(i===2?18:111)+',24)"><rect x="-16" y="-8" width="32" height="16" rx="4" fill="#bde2ed"/><rect x="-8" y="-6" width="16" height="12" rx="3" fill="#507182"/><path d="M10 -6v12" stroke="white" stroke-width="2"/></g></svg>'
 }
 return '<div id="park-choices" hidden><div class="life-modes">'+[false,true].map(f=>b(f?'realistic':'training',f?'Realistic':'Training',realBay===f?'on':'').replace('<button','<button aria-pressed="'+(realBay===f)+'"')).join('')+'</div><p class="note">'+(realBay?'Fixed bays for all cars. Projected path starts off.':'Adaptive bays with the projected path on. Select Realistic to compare different vehicles in the same space.')+'</p><div class="pk-spec"><strong>'+name(c)+'</strong><span>Game dimensions · '+Number(c.length||4.25).toFixed(2)+' m long · '+Number(c.width||1.81).toFixed(2)+' m wide · '+(c.turn?'':'~')+car.diameter.toFixed(1)+' m turning circle</span></div>'+
 '<div class="pk-cards">'+plans.map(([title,desc],i)=>{
  const record=parkingBest(c.id,i,realBay),bay=parkingBay(c,i,realBay)
  return b('park'+i+':'+c.id,graphics(i)+'<div><small>0'+(i+1)+(record?' &nbsp; · &nbsp; BEST '+record+'/100':'')+'</small><strong>'+title+'</strong><span>'+bay.length.toFixed(2)+' × '+bay.width.toFixed(2)+' m · '+desc+'</span><b>Start '+icon('right',15)+'</b></div>','pk-choice')
 }).join('')+'</div><p class="note">Use W to move, S to brake and A or D to steer. Hold the arrow keys to look around. Switch between D and R with R while stopped. Tap the gear on touchscreens. Hold the brake inside the green lines to finish. C changes camera, V changes mirrors. Turn sound on for proximity beeps.</p><p class="note">Fictional practice area · Simulated aids on all cars. Training spaces scale for longer or wider cars. Body width excludes mirrors.</p></div>'
}
function showReport(c,record=data.journeys[c.id]){
 if(!record)return
 modal('Journey report','<p><b>'+name(c)+'</b> · '+trim(c)+'</p><div class="jr-panel"></div><div class="stick">'+b('dismiss','Done','btn')+b('drive:'+c.id,icon('steer')+'Test drive','cta')+'</div>')
 berlinJourney.display($('modal').querySelector('.jr-panel'),record)
 if(record.arrived&&record.origin<6&&record.destination<6){
  const list=[...new Set([c,current,...comparison(),...data.favs.map(id=>all.get(id)),...cars])]
  $('modal').querySelector('.jr-panel').insertAdjacentHTML('afterend','<section class="life-rematch"><label class="field">Replay this route and conditions<select id="life-rematch">'+list.map(x=>'<option value="'+x.id+'">'+name(x)+' · '+trim(x)+'</option>').join('')+'</select></label><button class="btn" id="life-repeat">Drive again</button></section>')
  $('life-repeat').onclick=()=>drive(all.get($('life-rematch').value),true,-1,false,null,{replay:record})
 }
}
let trip={start:0,dest:1,assist:true}
function chooseTrip(c){
 const {places,drawMap,guide,distLabel,credit}=BerlinRoads
 const opts=places.slice(0,6).map(q=>'<option value="'+q.id+'">'+e(q.label)+'</option>').join('')
 modal('Test drive','<div class="pk-tabs"><button id="pk-road" aria-pressed="true">'+icon('road',17)+'Berlin streets</button><button id="pk-tab" aria-pressed="false"><i>P</i> Parking</button></div>'+parkingChoices(c)+'<div id="pk-berlin"><div class="trip-card"><div class="trip-head"><div class="row"><i>'+icon('road',22)+'</i><h3>Living Berlin</h3></div><b id="routeDist"></b></div>'+
 '<div class="trip-map"><canvas width="1320" height="540" id="tripCanvas" aria-label="Map of Berlin and selected route"></canvas>'+credit+'</div>'+
 '<div class="trip-f"><label class="field">Start near<select id="tripFrom">'+opts+'</select></label>'+b('swap',icon('back',15)+icon('external',15),'square','Swap start and destination')+'<label class="field">Destination<select id="tripTo"><option value="-1">Explore without GPS</option>'+opts+'</select></label></div>'+
 '<div class="trip-footer"><label><input id="assist" type="checkbox" checked> Steering assist</label>'+b('explore:'+c.id,'Start Free Drive '+icon('right',17),'cta')+'</div><p class="note" id="assistDesc"></p>'+(data.journeys[c.id]?b('journal:'+c.id,'Last journey · '+e(data.journeys[c.id].summary)+icon('right',16),'lv-latest'):'')+'</div>'+
 '<div class="life-school">'+b('school:bus','Bus stops','btn')+b('school:bike','Cycling','btn')+b('school:works','Roadworks','btn')+'</div>'+
 '<div class="trip-course"><div><h3>Guided practice</h3><p class="note">800 m · Rehearse signals, crossings and priority with coaching.</p></div>'+b('learn:'+c.id,'Start lesson','btn')+'</div>'+
 '<p class="note trip-note">'+name(c)+' · '+trim(c)+'. Tap the map to pin a nearby street. The map uses selected OpenStreetMap roads. Traffic, lane layouts, restrictions and scenery are simplified for play.</p></div>',true)
 for(const road of [true,false])$(road?'pk-road':'pk-tab').onclick=()=>{
  $('pk-road').setAttribute('aria-pressed',String(road));$('pk-tab').setAttribute('aria-pressed',String(!road))
  $('park-choices').hidden=road;$('pk-berlin').hidden=!road
 }
 const from=$('tripFrom'),to=$('tripTo')
 if(places[6])to.add(new Option('Pin · '+places[6].label,'6'))
 from.value=trip.start;to.value=trip.dest;$('assist').checked=trip.assist
 function refresh(){
  if(from.value===to.value)to.value=-1
  for(let opt of to.options)opt.disabled=opt.value===from.value
  trip={start:+from.value,dest:+to.value,assist:$('assist').checked}
  const g=guide(trip.start,trip.dest)
  $('routeDist').textContent=trip.dest<0?'Open map':distLabel(g.dist)
  $('assistDesc').textContent=trip.assist?'A / D request a turn. Press F to steer manually, Q / E to signal, Z / X to check each side. T changes conditions and J opens your report.':'Steer with A / D. Q / E signal, Z / X check each side, T changes conditions, J opens your report. Press F for assist.'
  $('modal').querySelector('[data-go="swap"]').disabled=trip.dest<0||trip.dest===6
  drawMap($('tripCanvas'),-455,130,7700,trip.dest<0?[]:g.path,g.s,0,true,trip.dest,trip.start)
 }
 $('modal').querySelector('[data-go="swap"]').onclick=()=>{const tmp=from.value;from.value=to.value;to.value=tmp;refresh()}
 BerlinRoads.allowPin($('tripCanvas'),to,refresh)
 from.onchange=to.onchange=$('assist').onchange=refresh;refresh()
}
function drive(c,free=false,exercise=-1,inside=false,inspection=null,opts={}){
 const {mission,stage,replay,done}=opts
 close();if(full)expand(false)
 if(disposeDrive)return
 clearTimeout(timer);$('toast').hidden=true
 const d=$('drive')
 d.hidden=false;document.body.classList.add('fullscreen')
 document.querySelectorAll('.mast,main').forEach(el=>el.inert=true)
 const finish=(report,next=-1)=>{
  disposeDrive?.();disposeDrive=null;d.innerHTML='';d.hidden=true;document.body.classList.remove('fullscreen')
  document.querySelectorAll('.mast,main').forEach(el=>el.inert=false)
  if(report?.journey&&report.score!=null)data.journeys[c.id]=report
  if(report&&!report.school&&!report.packed&&(!report.journey||report.score!=null)){
   data.reports[c.id]=report.journey?{distance:report.distance,summary:report.summary}:report
   save()
   if(page==='versus')versus()
  }
  if(done){done(report);return}
  if(report?.journey)showReport(c,report)
  else if(report)notice(report.summary)
  if(next>=0)drive(c,true,next)
 }
 try{
  if(stage==='school'){
   disposeDrive=window.streetSchool(d,c,color(c),mission.school,finish)
   return
  }
  if(inspection){
   const prior=document.activeElement
   disposeDrive=window.openInspector(d,c,color(c),inspection==='pack',action=>{
    finish(action==='loaded'?{packed:true}:null)
    if(mission)return
    if(action==='sit')drive(c,true,-1,true)
    else prior?.focus({preventScroll:true})
   },{icon,e,mission})
   return
  }
  const route=mission?.route?{start:mission.route[0],dest:mission.route[1],assist:opts.assist}:
   replay?{start:replay.origin,dest:replay.destination,assist:replay.assistance,replay}:trip
  disposeDrive=free?window.startBerlin(d,c,color(c),finish,{...route,exercise,inside,realistic:opts.bay??(mission?!mission.training:realBay),mission}):window.startDrive(d,c,color(c),finish)}
 catch(err){console.error(err);finish(null);notice('Could not start 3D. Check WebGL and reload.')}
}
function toggle(k,id){
 const arr=data[k],i=arr.indexOf(id)
 if(i>=0)arr.splice(i,1)
 else if(k==='compare'&&arr.length>=4){close();notice('Compare holds four versions. Remove one to add another.');return}
 else arr.push(id)
 save();nav();sceneUI();config();browse()
 if(k==='compare'){
  close()
  if(page==='versus')versus()
 }
 const action=k==='compare'?(i>=0?'Removed from Compare':'Added to Compare'):(i>=0?'Removed from Saved':'Saved')
 if(page!=='versus')notice(action+' · '+model(all.get(id)))
}
function views(){
 modal('Camera angle','<p>Drag the car or use the arrow keys to rotate. Pinch or use the zoom buttons to inspect a detail.</p><div class="row wrapline">'+['Front','Side','Rear','Top','Reset'].map(t=>b('angle:'+t.toLowerCase(),t,'btn')).join('')+'</div>')
}
document.addEventListener('click',ev=>{
 const btn=ev.target.closest('button[data-go]')
 if(!btn||disposeDrive)return
 const [k,v]=btn.dataset.go.split(':')
 switch(k){
 case 'home':select(current.id);break
 case 'career':career.hub();break
 case 'school':career.lesson(v);break
 case 'training':case 'realistic':{
  realBay=k==='realistic'
  const id=$('park-choices').querySelector('[data-go^="park0:"]').dataset.go.split(':')[1]
  $('park-choices').outerHTML=parkingChoices(all.get(id))
  $('park-choices').hidden=false
  $('park-choices').querySelector('[data-go="'+k+'"]').focus({preventScroll:true});break
 }
 case 'browse':if(f.saved){f.saved=false;count=16}catalogue();break
 case 'versus':versus();break
 case 'rules':subpage('rules');renderRules($('page'))
  $('page').insertAdjacentHTML('afterbegin','<div class="life-school">'+b('school:bus','Bus stops · 3D','btn')+b('school:bike','Cycling · 3D','btn')+b('school:works','Roadworks · 3D','btn')+'</div>');break
 case 'saved':f=baseFilters();f.saved=true;count=16;catalogue();break
 case 'about':about();break
 case 'filters':filters();break
 case 'fuel':f.fuel=v;count=16;browse();break
 case 'group':case 'ungroup':f.single=k==='ungroup';count=16;browse();break
 case 'more':count+=f.single?32:16;browse();break
 case 'clear':f=baseFilters();count=16;catalogue();break
 case 'select':select(v);break
 case 'variants':versions();break
 case 'detail':details(all.get(v));break
 case 'compare':toggle('compare',v);break
 case 'fav':toggle('favs',v);break
 case 'expenses':expenses();break
 case 'csv':csv();break
 case 'osm':{
  const blob=URL.createObjectURL(new Blob([JSON.stringify({...BERLIN,blocks:BLOCKS,tracks:TRACKS})],{type:'application/json'}))
  const link=document.createElement('a');link.download='berlin-odbl.json';link.href=blob;link.click();setTimeout(()=>URL.revokeObjectURL(blob),4000);break
 }
 case 'journal':showReport(all.get(v));break
 case 'inspect':case 'pack':drive(all.get(v),false,-1,false,k);break
 case 'inside':drive(all.get(v),true,-1,true);break
 case 'drive':chooseTrip(all.get(v));break
 case 'learn':drive(all.get(v));break
 case 'park0':case 'park1':case 'park2':drive(all.get(v),true,Number(k.at(-1)));break
 case 'explore':drive(all.get(v),true);break
 case 'dismiss':close();break
 case 'expand':expand(!full);if(!full)browse();break
 case 'paint':data.colors[current.id]=PAINTS[+v];save();sceneUI();studio?.paint(color(current));if(!full)browse();break
 case 'plus':studio?.zoom(.16);break
 case 'minus':studio?.zoom(-.16);break
 case 'views':views();break
 case 'angle':close();studio?.view(v);break
 case 'reset':studio?.view('reset');break
 }
})
document.addEventListener('input',ev=>{const id=ev.target.dataset.note;if(id){data.notes[id]=ev.target.value;save()}})
document.addEventListener('keydown',ev=>{if(full&&ev.key==='Escape'&&!$('modal').open)expand(false)})
$('modal').addEventListener('click',ev=>{
 if(ev.target!==$('modal'))return
 let r=ev.target.getBoundingClientRect()
 if(ev.clientX<r.left||ev.clientX>r.right||ev.clientY<r.top||ev.clientY>r.bottom)close()
})
$('query').oninput=ev=>{f.q=ev.target.value;count=16;browse()}
$('sort').onchange=ev=>{f.sort=ev.target.value;count=16;browse()}
$('lens').innerHTML=icon('search',18)
$('footer').innerHTML='<p>SpreeDrive 4.1 · '+brands.length+' makes · All prices, equipment and performance figures are fictional.</p>'+b('about','Disclaimer & sources '+icon('info',15),'txt')
const career=BerlinCareer.create({root:$('page'),all,model,e,photo,showroom:select,open:()=>subpage('career'),store:save,data,paints,notice,stored:()=>stored,current:()=>current,
 launch:(c,mission,stage,assist,done)=>drive(c,true,stage==='park'?mission.park:-1,false,stage==='pack'?'pack':null,{mission,stage,assist,done})
})
BerlinDistrict.create({data,save,current:()=>current,modal,close,drive,showLesson:k=>career.lesson(k)})
career.teaser()
nav();show(current);browse()
if(!stored)notice('Local storage unavailable. Export your comparison to keep it.')
})()
