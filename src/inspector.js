;(()=>{
'use strict'
// Retain loads between visits to the comparison table for this page session.
const loads=new Map()
let previous=null,serial=0
const icons={
 bonnet:'M3 16h18l-2-7-7-4-7 4-2 7ZM5 16v3h3v-3m8 0v3h3v-3M5 9h14M6 13h2m8 0h2',
 boot:'M3 16v-6l3-6h12l3 6v6H3ZM6 16v3m12-3v3M4 10h16M9 13h6M2 5l4-3h12l4 3',
 seat:'M5 3l2 9a4 4 0 0 0 4 3h7a2 2 0 0 1 0 4H9q-4 0-5-5L2 4zM10 4q6 0 8 6m-4-1 4 1 1-4',
 rotate:'M4 10h6v10H4zM13 14h7v6h-7M6 7a8 8 0 0 1 13 3m-4-1 4 1 1-4',
 trash:'M3 6h18M9 5V3h6v2M5 6l1 15h12l1-15M10 10v7m4-7v7',
 eye:'M2 12q10-15 20 0-10 15-20 0ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
 stack:'M2 7l10-5 10 5-10 5ZM2 12l10 5 10-5M2 17l10 5 10-5',
 orbit:'M6 14q-4-1-4-4c0-6 20-6 20 0q0 4-9 5m3-4-4 4 4 3'
}
const cm=x=>Math.round(x*100)
const dims=o=>[o.w,o.d,o.h].map(cm).join(' × ')+' cm'
const litres=n=>n?n.toLocaleString('en-GB')+' L':'Unlisted'
const label={fl:'Front left',fr:'Front right',rl:'Rear left',rr:'Rear right',bonnet:'Bonnet',boot:'Boot',seats:'Rear seats'}
window.openInspector=function(host,spec,paint,startPacking,exit,{icon,e,mission}){
 const glyph=(key,n=18)=>icons[key]?'<svg width="'+n+'" height="'+n+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+icons[key]+'"/></svg>':icon(key,n)
 const btn=(act,html,cls='',title='')=>'<button type="button" class="'+cls+'" data-ix="'+act+'"'+(title?' title="'+e(title)+'" aria-label="'+e(title)+'"':'')+'>'+html+'</button>'
 const tool=(name,img,title)=>btn(name,glyph(img),'ix-square',title)
 const model=spec.brand+' '+spec.model
 host.innerHTML='<section class="ix" role="dialog" aria-modal="true" aria-label="Interactive showroom">'+
  '<header>'+btn('back',glyph('back')+'<span>Back</span>','ix-back','Back to showroom')+
  '<div class="ix-name"><h2>'+e(model)+'</h2><p>'+e(spec.trim)+'</p></div>'+
  '<div class="ix-brand">Spree<b>Drive</b> <em>4.1</em></div>'+btn('sit',icon('steer')+'Interior','ix-sit','Sit inside and drive')+'</header>'+
  '<div class="ix-layout"><section class="ix-stage"><div class="ix-picture"><canvas tabindex="0" aria-label="3D car. Drag to turn, pinch to zoom, or use the arrow keys."></canvas><div class="ix-markers"></div></div>'+
  '<div class="ix-float"><div class="ix-angles">'+['home','front','side','rear','top'].map((k,i)=>btn('view-'+k,['3/4','Front','Side','Rear','Top'][i])).join('')+'</div>'+
  '<div class="ix-viewmode">'+btn('overhead',glyph('grid',16)+'Top view')+btn('orbit',glyph('orbit',17)+'3D view')+'</div>'+
  '<div class="ix-zoom">'+tool('hide','eye','Hide markers')+tool('out','minus','Zoom out')+tool('in','plus','Zoom in')+tool('reset','reset','Reset view')+'</div></div>'+
  '<div class="ix-message" role="status" hidden></div><div class="ix-toolbar"><div class="ix-instruction"></div>'+
  '<div class="ix-selected" hidden>'+tool('prev','back','Previous item')+'<div class="ix-item"></div>'+tool('next','right','Next item')+
  '<div class="ix-edit">'+btn('rotate',glyph('rotate')+'<span>Rotate</span>','', 'Rotate 90 degrees')+btn('remove',glyph('trash')+'<span>Remove</span>','','Remove item')+'</div></div></div></section>'+
  '<aside><div class="ix-tabs">'+btn('explore',glyph('door')+'Inspect car')+btn('pack',glyph('boot')+'Luggage test')+'</div>'+
  '<div class="ix-scroll"><div class="ix-walk"></div><div class="ix-packing" hidden></div></div></aside></div></section>'
 const $=s=>host.querySelector(s),all=s=>[...host.querySelectorAll(s)],button=k=>$('[data-ix="'+k+'"]')
 const el=$('.ix'),scroll=$('.ix-scroll'),ui=$('.ix-packing'),walk=$('.ix-walk')
 const scene=inspectScene(el,spec,paint,{select,move,part:k=>command('part-'+k,true)}),{bay,parts}=scene,C=ShowCargo
 const saved=mission?null:loads.get(spec.id)
 let items=saved?.items||[],selected=items.at(-1)?.uid||0,folded=saved?.folded||false
 let packing=false,overhead=false,markers=true,timer,custom=false,showPrevious=!mission&&previous&&previous.id!==spec.id?previous:null
 const panels=Object.fromEntries(parts.map(k=>[k,false]))
 const coach=false
 const area=(down=folded)=>({...bay,d:down?bay.extended:bay.d})
 const foldRow=bay.foldable?btn('fold',glyph('seat',22)+'<span></span><i></i>','ix-fold'):('<p class="ix-sub">'+(spec.seats===2?'Two seats · Fixed boot space':'Rear folding information unavailable.')+'</p>')
 const volumes='<div class="ix-volumes"><div><small>Boot</small><strong>'+litres(spec.boot)+'</strong></div>'+(bay.foldable?'<div><small>Seats folded</small><strong>'+litres(spec.fold)+'</strong></div>':'')+'<div><small>Seats</small><strong>'+spec.seats+'</strong></div></div>'
 const notes=(spec.seats===7?'Third row shown stowed. ':'')+(spec.boot?'':'Boot capacity unavailable. ')
 const keys=['fl','fr','rl','rr','bonnet','boot'].filter(k=>parts.includes(k))
 $('.ix-markers').innerHTML=keys.map(k=>'<button data-ix="part-'+k+'" class="ix-dot" data-marker="'+k+'" hidden></button>').join('')
 const toggle=k=>btn('part-'+k,glyph(k.length===2?'door':k,22)+'<span>'+label[k]+'<small></small></span><i></i>','ix-panel'+(k[1]==='l'?' ix-left':''))
 walk.innerHTML='<div class="ix-heading"><h3>Doors & panels</h3><span class="ix-total"></span></div>'+
  '<div class="ix-doors">'+keys.filter(k=>k.length===2).map(toggle).join('')+'</div><div class="ix-doors">'+toggle('bonnet')+toggle('boot')+'</div>'+
  '<div class="ix-pair">'+btn('open','Open all','cta')+btn('close','Close all','btn')+'</div>'+
  '<div class="ix-heading"><h3>Simulated boot</h3></div>'+volumes+foldRow+btn('pack',glyph('boot')+'Try your luggage '+glyph('right',16),'ix-jump')+
  '<p class="ix-sub">'+notes+'The hinges, seats and powertrain are illustrative. All dimensions are game values.</p>'
 function loadReady(){
  return mission&&(!mission.upright||!folded)&&items.length===mission.cargo.length&&
    items.map(i=>i.id).sort().join('/')===[...mission.cargo].sort().join('/')&&valid(items)
 }
 function buildPacking(){
  if(ui.childElementCount)return
  const pics=scene.thumbnails()
  ui.innerHTML=(mission?'<section class="life-manifest"><strong>'+e(mission.title)+'</strong><span>'+e(mission.load)+'</span><div class="load-progress"></div>'+btn('complete','Confirm load','cta')+'</section>':'')+'<div class="ix-heading"><h3>Simulated space</h3><span class="ix-count"></span></div>'+
   '<div class="ix-metrics"><strong></strong><div class="ix-meter"><i></i></div><p></p></div>'+foldRow+
   (showPrevious?btn('copy',glyph('stack',17)+'Try '+showPrevious.items.length+' from '+e(showPrevious.name),'ix-copy'):'')+
   '<div class="ix-heading ix-add-title"><h3>Add luggage</h3><span>W × D × H in cm</span></div><div class="ix-tray">'+
    C.types.filter(o=>!mission||mission.cargo.includes(o.id)).map(o=>btn('add-'+o.id,'<img alt="" src="'+pics[o.id]+'"><span>'+e(o.name)+'<small>'+(o.id==='custom'?'Set dimensions':dims(o).replaceAll(' ','').replace('cm',''))+'</small></span>'+glyph('plus',14),'ix-add')).join('')+'</div>'+
   '<form class="ix-custom" hidden>'+['Width','Depth','Height'].map((s,i)=>'<label>'+s+'<input type="number" step="1" min="1" max="999" required inputmode="numeric" name="'+'wdh'[i]+'" value="'+[40,40,30][i]+'"></label>').join('')+'<button class="cta" type="submit">Add</button></form>'+
   '<div class="ix-pair">'+btn('arrange',glyph('stack',17)+'Auto-pack','btn')+btn('clear','Clear boot','btn')+'</div>'+volumes+
   '<p class="ix-sub">'+notes+'This game packs rectangular boxes into a fictional boot. Check the opening, wheel arches and payload of a real car before loading it.</p>'
  $('.ix-custom').onsubmit=ev=>{
   ev.preventDefault()
   const [w,d,h]=[...new FormData(ev.target).values()].map(v=>Number(v)/100)
   addItem({...C.types.find(o=>o.id==='custom'),w,d,h})
  }
 }
 function say(msg,warn=false){
  clearTimeout(timer)
  const box=$('.ix-message');box.textContent=msg;box.hidden=!msg;box.classList.toggle('ix-warn',warn)
  if(msg)timer=setTimeout(()=>box.hidden=true,warn?4700:2850)
 }
 function update(){
  $('.ix-total').textContent=Object.values(panels).filter(Boolean).length+' / '+parts.length+' open'
  for(const key of parts){
   const b=walk.querySelector('[data-ix="part-'+key+'"]'),dot=$('[data-marker="'+key+'"]'),on=panels[key]
   b.setAttribute('aria-pressed',on);b.querySelector('small').textContent=on?'Open':'Closed'
   const title=(on?'Close ':'Open ')+label[key].toLowerCase()+(key.length===2?' door':'')
   dot.innerHTML=glyph(on?'minus':'plus',16)
   dot.title=title;dot.setAttribute('aria-label',title);dot.setAttribute('aria-pressed',on)
  }
  for(const b of all('.ix-fold')){
   b.querySelector('span').textContent=folded?'Raise rear seats':'Fold rear seats'
   b.setAttribute('aria-pressed',folded)
  }
  button('open').disabled=parts.every(k=>panels[k])
  button('close').disabled=parts.every(k=>!panels[k])
  for(const [k,on] of [['pack',packing],['explore',!packing],['overhead',overhead],['orbit',!overhead]])button(k).setAttribute('aria-pressed',on)
  $('.ix-zoom').hidden=overhead;button('hide').hidden=packing
  $('.ix-markers').hidden=!markers||packing
  button('hide').title=markers?'Hide markers':'Show markers';button('hide').setAttribute('aria-label',button('hide').title)
  button('hide').setAttribute('aria-pressed',markers)
  const active=items.find(i=>i.uid===selected)
  $('.ix-selected').hidden=!packing||!active
  const hint=$('.ix-instruction');hint.hidden=packing&&!!active
  hint.innerHTML=packing?glyph('boot')+'Choose an item to add it to the boot':glyph('orbit')+'Drag to orbit · Scroll or pinch to zoom'+(markers?' · Tap a panel':'')
  if(packing){
   if(mission){
    const ready=loadReady()
    for(const id of new Set(mission.cargo))button('add-'+id).disabled=items.filter(o=>o.id===id).length>=mission.cargo.filter(k=>k===id).length
    button('complete').disabled=!ready
    button('sit').disabled=!ready
    $('.load-progress').textContent=ready?'Load secured':items.length+' / '+mission.cargo.length+' packed'+(mission.upright?' · Keep seats up':'')
    for(const b of all('.ix-fold'))b.disabled=!!mission.upright
   }
   const a=area(),total=a.w*a.d*a.h,used=items.reduce((v,i)=>v+i.w*i.d*i.h,0),pc=Math.min(100,Math.round(used/total*100))
   $('.ix-count').textContent=items.length+' item'+(items.length===1?'':'s')
   $('.ix-metrics strong').textContent=dims(a)
   $('.ix-meter i').style.width=pc+'%'
   $('.ix-metrics p').textContent='Estimated box · '+Math.round(used*1000)+' of '+Math.round(total*1000)+' L used ('+pc+'%)'
   button('clear').disabled=button('arrange').disabled=!items.length
   if(button('copy'))button('copy').hidden=!!items.length
   if(active){
    $('.ix-item').innerHTML='<b>'+e(active.name)+'</b><small>'+dims(C.size(active))+(overhead?' · Drag to move':'')+'</small>'
    button('prev').disabled=button('next').disabled=items.length<=1
   }
  }
  scene.luggage(items,selected,area())
 }
 function valid(list,b=area()){return list.every(o=>C.fits(b,list,o))}
 function select(uid){selected=uid;update()}
 function move(uid,near){
  const item=items.find(o=>o.uid===uid)
  if(!item)return
  const pos=C.place(area(),items,item,near)
  if(!pos)return
  const list=items.map(o=>o.uid===uid?pos:o)
  if(!valid(list))return
  items=list;scene.luggage(items,selected,area())
 }
 function commit(list,message,uid=list.at(-1)?.uid||0){
  items=list;selected=uid;update();say(message)
 }
 function fold(){
  if(!bay.foldable)return
  const next=area(!folded),dz=(next.d-area().d)/2
  // Preserve coordinates in the actual car when the virtual load floor changes.
  const list=items.map(o=>({...o,z:o.z+dz}))
  if(!valid(list,next)){
   say('The load blocks the seats. Move it towards the boot or remove an item first.',true)
   return
  }
  folded=!folded
  if(!packing){setPart('boot',true);scene.view('seats')}
  scene.animate('seats',folded)
  commit(list,(folded?'Seats folded':'Seats upright')+' · '+cm(next.d)+' cm estimated depth',selected)
 }
 function noFit(list){
  const possible=b=>C.arrange(b,list)
  if(mission?.upright)say('No layout found. Try rearranging, or go back and choose a larger boot.',true)
  else if(!folded&&bay.foldable&&possible(area(true)))say('No space here. Fold the rear seats and try again.',true)
  else if(list.some(o=>o.h>bay.h))say('Too tall for this loading area. Estimated height is '+cm(bay.h)+' cm.',true)
  else if(list.some(o=>!C.place(area(),[],o)&&!C.place(area(),[],{...o,rot:!o.rot})))say('An item exceeds the estimated footprint of '+cm(bay.w)+' × '+cm(area().d)+' cm.',true)
  else say('No layout found. Try moving or removing an item.',true)
 }
 function addItem(o){
  if(items.length>=24){say('This test supports up to 24 items.',true);return}
  const i={...o,uid:++serial,rot:false}
  const pos=C.place(area(),items,i)||C.place(area(),items,{...i,rot:true})
  const list=pos?[...items,pos]:C.arrange(area(),[...items,i])
  if(!list){noFit([...items,i]);return}
  commit(list,(pos?o.name+' added'+(pos.rot?' · Turned 90°':''):'Repacked to fit '+o.name.toLowerCase()),i.uid)
 }
 function edit(k){
  if(!items.length)return
  const i=items.findIndex(o=>o.uid===selected),item=items[i],n=items.length
  if(k==='prev'||k==='next'){select(items[(i+n+(k==='prev'?-1:1))%n].uid);return}
  if(k==='clear'){commit([],'Boot cleared');return}
  if(k==='arrange'){
   const next=C.arrange(area(),items)
   if(next)commit(next,'Repacked '+n+(n===1?' item':' items'),selected)
   else say('No new layout found. Kept your current load.',true)
   return
  }
  if(!item)return
  if(k==='remove'){
   const rest=items.filter(o=>o!==item)
   const list=valid(rest)?rest:C.arrange(area(),rest)
   if(list)commit(list,item.name+' removed')
   else say('Remove the items stacked on top first.',true)
   return
  }
  if(k==='rotate'){
   const pos=C.place(area(),items,{...item,rot:!item.rot},item),list=items.map(o=>o===item?pos:o)
   if(pos&&valid(list))commit(list,'Rotated 90°',selected)
   else say('No room to rotate here. Try moving an item or folding the seats.',true)
  }
 }
 function setPart(key,on,instant=false){
  if(!parts.includes(key))return
  let delay=0
  if(coach&&key==='rr'&&on&&!panels.fr){setPart('fr',true,instant);delay=290}
  if(coach&&key==='fr'&&!on&&panels.rr){setPart('rr',false,instant);delay=290}
  panels[key]=on;scene.animate(key,on,instant,delay)
 }
 function mode(pack,top=true){
  if(pack){
   buildPacking();setPart('boot',true,!packing)
  }
  if(pack!==packing)scroll.scrollTop=0
  say('');packing=pack;overhead=pack&&top
  walk.hidden=pack;ui.hidden=!pack
  $('.ix-viewmode').hidden=!pack;$('.ix-angles').hidden=pack
  el.classList.toggle('ix-plan',overhead)
  $('canvas').setAttribute('aria-label',overhead?'Overhead boot. Drag luggage or use arrow keys to move the selected item.':'Drag to rotate. Pinch or scroll to zoom.')
  scene.mode(pack,top);update()
 }
 function command(k,fromCar=false){
  if(mission&&(k==='complete'||k==='sit')){if(loadReady())exit('loaded');return}
  if(k==='back'||k==='sit'){exit(k);return}
  if(k==='pack'||k==='explore'||k==='overhead'||k==='orbit'){mode(k!=='explore',k!=='orbit');return}
  if(k.startsWith('view-')){scene.view(k.slice(5));return}
  if(k==='reset'){scene.view(packing?'cargo':'home');return}
  if(k==='hide'){markers=!markers;update();return}
  if(k==='out'||k==='in'){scene.magnify(k==='in'?1.17:1/1.17);return}
  if(k==='fold'){fold();return}
  if(k==='open'||k==='close'){
   for(const key of keys)setPart(key,k==='open')
   scene.view(k==='open'?'all':'home');update();return
  }
  if(k.startsWith('part-')){
   const key=k.slice(5),on=!panels[key]
   say('')
   setPart(key,on)
   if(key==='bonnet'||key==='boot')scene.view(on?key:'home')
   else if(!fromCar)scene.view(key[1]==='l'?'side':'right')
   update();return
  }
  if(k==='copy'&&showPrevious){
   const copy=showPrevious.items.map(i=>({...i,uid:++serial})),next=C.arrange(area(),copy)
   if(next)commit(next,'All '+next.length+' items fit the estimate.')
   else noFit(copy)
   return
  }
  if(k.startsWith('add-')){
   const id=k.slice(4)
   if(id==='custom'){
    custom=!custom;$('.ix-custom').hidden=!custom
    button(k).setAttribute('aria-expanded',custom)
    if(custom){$('.ix-custom').scrollIntoView({block:'nearest'});$('.ix-custom input').focus({preventScroll:true})}
   }else addItem(C.types.find(o=>o.id===id))
   return
  }
  edit(k)
 }
 el.onclick=ev=>{const b=ev.target.closest('[data-ix]');if(b&&!b.disabled)command(b.dataset.ix,b.hasAttribute('data-marker'))}
 function keyboard(ev){
  if(ev.key==='Escape'){ev.preventDefault();exit('back');return}
  if(ev.target.tagName==='INPUT'||ev.altKey||ev.ctrlKey||ev.metaKey)return
  const k=ev.key.toLowerCase()
  if(packing&&['delete','backspace','r'].includes(k)){ev.preventDefault();edit(k==='r'?'rotate':'remove')}
 }
 document.addEventListener('keydown',keyboard)
 scene.animate('seats',folded,true)
 if(mission){
  button('sit').textContent='Confirm load'
  button('sit').title='Confirm load';button('sit').setAttribute('aria-label','Confirm load')
  button('back').setAttribute('aria-label','Back to mission')
  $('.ix-tabs').hidden=true
 }
 mode(startPacking);button('back').focus({preventScroll:true})
 return ()=>{
  clearTimeout(timer);document.removeEventListener('keydown',keyboard)
  if(mission){scene.dispose();return}
  if(items.length){
   loads.set(spec.id,{items,folded})
   previous={id:spec.id,name:model,items}
  }else{
   loads.delete(spec.id)
   if(previous?.id===spec.id)previous=null
  }
  scene.dispose()
 }
}
})()
