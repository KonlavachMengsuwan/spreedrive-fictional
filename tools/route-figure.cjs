// Rebuild the static README map with the same road graph and GPS as Free Drive.
// Run node tools/route-figure.cjs from any directory. No browser or extra packages.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm')
const root=path.join(__dirname,'..')
const map=require('../data/berlin.json')
const context={window:{},BERLIN:map}
vm.runInNewContext(fs.readFileSync(path.join(root,'src/roads.js'),'utf8'),context)
const {guide,places,distLabel,links}=context.window.BerlinRoads
const routes=[
 [4,2,'A','#d3f579'],
 [1,3,'B','#ffb47c'],
 [5,0,'C','#6de2fa']
].map(([from,to,id,color])=>{
 const {path,point,dist}=guide(from,to)
 if(path.at(-1).b!==places[to].target)throw Error('Missing destination for '+id)
 return {id,color,from:places[from].label,to:places[to].label,distance:distLabel(dist),
  course:[point,...path.map(e=>[e.X,e.Z])]}
})
const [left,top,right,bottom]=map.bounds
const W=900,scale=W/(right-left),H=Math.round((bottom-top)*scale),height=H+285
const pixel=([x,z])=>[(x-left)*scale,(z-top)*scale]
const rounded=p=>pixel(p).map(n=>Math.round(n*10)/10)
const pair=p=>rounded(p).join(' ')
const poly=(points,closed=false)=>'M'+points.map(pair).join(' ')+(closed?'Z':'')
const ink='#0e171f'
const svg=[
 `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${height}" viewBox="0 0 ${W} ${height}" role="img" aria-labelledby="title description">`,
 '<title id="title">Three Free Drive routes in central Berlin</title>',
 '<desc id="description">'+routes.map(r=>r.id+' from '+r.from+' to '+r.to+' ('+r.distance+')').join('. ')+'. Distances use the in-game route planner. Map data © OpenStreetMap contributors.</desc>',
 `<defs><clipPath id="frame"><rect width="${W}" height="${H}"/></clipPath></defs>`,
 '<g font-family="Arial, Helvetica, sans-serif">',
 `<rect width="${W}" height="${height}" fill="${ink}"/>`,
 '<g clip-path="url(#frame)" stroke-linejoin="round" stroke-linecap="round">'
]
const draw=s=>svg.push(s)
const text=(x,y,message,size,color='#eff5fa',anchor='start',weight=700,attrs='')=>draw(
 `<text x="${x}" y="${y}" text-anchor="${anchor}" font-weight="${weight}" font-size="${size}" fill="${color}" ${attrs}>${message}</text>`)
// Ignore small traffic islands and planting beds that disappear at README scale.
function area(p){
 let sum=0
 p.forEach(([x,z],i)=>{const [u,v]=p[(i+1)%p.length];sum+=x*v-u*z})
 return Math.abs(sum)*.5
}
draw(`<path fill="#183c33" d="${map.parks.filter(p=>area(p)>1700).map(p=>poly(p,true)).join('')}"/>`)
for(const water of map.water)draw(`<path fill="#245370" fill-rule="evenodd" d="${water.map(p=>poly(p,true)).join('')}"/>`)
const streets=[['#263b4a',1.45],['#354e5f',1.55],['#496270',1.85],['#567180',2.2]]
streets.forEach(([stroke,width],j)=>{
 const d=links.filter(e=>e.rank===j).map(e=>poly([[e.x,e.z],[e.X,e.Z]])).join('')
 draw(`<path fill="none" stroke="${stroke}" stroke-width="${width}" d="${d}"/>`)
})
// Each route uses its exact start and arrival from the game, including any loop.
for(const {id,color,course} of routes){
 const d=poly(course)
 draw(`<path d="${d}" stroke="${ink}" stroke-width="14" fill="none"/><path d="${d}" stroke="${color}" stroke-width="8" fill="none"/>`)
 const [x,y]=rounded(course[0]),[u,v]=rounded(course.at(-1))
 draw(`<circle cx="${u}" cy="${v}" r="14" fill="${ink}"/><circle cx="${u}" cy="${v}" r="8" stroke="${color}" fill="${ink}" stroke-width="5"/>`)
 draw(`<circle cx="${x}" cy="${y}" r="22.5" fill="${color}" stroke="${ink}" stroke-width="4"/>`)
 text(x,y+9.3,id,26,ink,'middle')
}
const label=(x,y,name)=>text(x,y,name,28,'#f8fafc','middle',700,'paint-order="stroke" stroke="#0e171f" stroke-width="8"')
label(254,154,routes[0].to)
label(598,327,routes[1].to)
label(625,43,routes[2].to)
draw('<rect x="18" y="16" width="56" height="93" rx="26" fill="#0e171f" fill-opacity=".92"/>')
text(46,49,'N',25,'#eff5fa','middle')
draw('<path d="M46 57L31 92L46 84Z" fill="#fff"/><path d="M46 57L61 92L46 84Z" fill="#92adba"/>')
draw('</g>')
draw(`<path d="M0 ${H}H${W}" stroke="#3b5567" stroke-width="2"/>`)
// Fix each column's text length for consistent spacing with fallback fonts.
const lengthAttr=n=>'textLength="'+n+'" lengthAdjust="spacingAndGlyphs"'
for(const [i,{id,color,from,to,distance}] of routes.entries()){
 const y=H+41+i*68
 draw(`<circle cx="46" cy="${y}" r="22" fill="${color}"/>`)
 text(46,y+9,id,26,ink,'middle')
 text(86,y+10,from,30,'#eff5fa','start',700,lengthAttr([293,272,206][i]))
 draw(`<path d="M401 ${y}h34m-11 -11l11 11-11 11" stroke="${color}" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round" fill="none"/>`)
 text(462,y+10,to,30,'#eff5fa','start',700,lengthAttr([145,274,213][i]))
 text(873,y+10,distance,30,color,'end',700,lengthAttr(94))
}
const base=H+255
draw(`<path d="M26 ${H+217}H874" stroke="#30424f" stroke-width="2"/>`)
text(27,base+8,'© OpenStreetMap contributors',28,'#bdcfdb','start',400)
const bar=1000*scale
draw(`<path d="M${788-bar} ${base-10}v14h${bar}v-14m-${bar/2} 7v7" stroke="#bdcfdb" stroke-width="3" fill="none"/>`)
text(872,base+8,'1 km',27,'#bdcfdb','end')
draw('</g></svg>')
const out=path.join(root,'images/berlin-network.svg')
fs.mkdirSync(path.dirname(out),{recursive:true})
fs.writeFileSync(out,svg.join('\n')+'\n')
console.log('Berlin route map',links.length,'road segments,',fs.statSync(out).size,'bytes')
