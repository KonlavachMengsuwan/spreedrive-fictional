const fs=require('fs')
const {chromium}=require('playwright')
const read=f=>fs.readFileSync(f,'utf8')
const rows=JSON.parse(read('data/cars.json'))
const set=new Map()
for(const x of rows)if(!set.has(x.brand+' '+x.model))set.set(x.brand+' '+x.model,x)
;(async()=>{
let b=await chromium.launch({executablePath:process.env.CHROME_BIN || undefined,headless:true,args:['--enable-unsafe-swiftshader']})
try{
 let p=await b.newPage({viewport:{width:420,height:220}});p.on('pageerror',e=>console.log(e.message))
 await p.setContent('<style>canvas{display:block;width:380px;height:185px}</style><canvas id="car"></canvas>')
 for(const f of ['vendor/three.min.js','vendor/RoundedBox.js','src/cars.js','src/studio.js'])await p.addScriptTag({content:read(f)})
 await p.evaluate(()=>{window.st=new Studio(document.getElementById('car'),true)})
 let o={},j=0
 for(const [name,spec] of set){
  o[name]=await p.evaluate(c=>{st.show(c,initialColor(c));return document.getElementById('car').toDataURL('image/webp',.88)},spec)
  if(++j%25===0)console.log(j)
 }
 fs.writeFileSync('data/thumbs.json',JSON.stringify(o))
}finally{await b.close()}
})()
