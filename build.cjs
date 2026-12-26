const fs=require('node:fs')
process.chdir(__dirname)
const read=f=>fs.readFileSync(f,'utf8').trim()
const font=fs.readFileSync('vendor/manrope.woff2').toString('base64')
const css=['app','rules','drive','free','driving','mirrors','seat','living','inspector','parking4','school','career','district'].map(x=>read('src/'+x+'.css')).join('\n').replace('@@FONT@@',()=>font)
// Reject stale generated files or any catalogue that differs from our simulation.
require('node:child_process').execFileSync(process.execPath,['tools/simulate.cjs','--check'],{stdio:'inherit'})
const cars=JSON.parse(read('data/cars.json')),thumbs=JSON.parse(read('data/thumbs.json'))

const sounds=['low','pull'].map(name=>fs.readFileSync('audio/'+name+'.wav').toString('base64'))
const data=Object.entries({CARS:cars,SOUNDS:sounds,SHOTS:thumbs,TRACKS:JSON.parse(read('data/tracks.json')),BLOCKS:JSON.parse(read('data/blocks.json')),BERLIN:JSON.parse(read('data/berlin.json'))}).map(([k,v])=>'window.'+k+'='+JSON.stringify(v).replaceAll('<','\\u003c')+';').join('\n')
const code=['cars','studio','dynamics','signals','mirrors','interiors','wheel','displays','cabin','seat','driver','parking','park-ui','audio','drive','rules','roads','landmarks','junctions','climate','motorists','people','living','journey','blocks','transit','city','free','showdoors','showinside','showpanels','cargo','inspectscene','inspector','school','career','district','main'].map(x=>read('src/'+x+'.js')).join('\n;\n')
new Function(code)
const license='/*\n'+read('vendor/THREE-LICENSE.txt')+'\n'+read('vendor/FONT-LICENSE.txt')+'\n*/\n'
const parts={CSS:css,THREE:license+read('vendor/three.min.js'),VENDOR:'(()=>{\n'+read('vendor/RoundedBox.js')+'\n})();',DATA:data,CODE:code}
const out=read('src/base.html').replace(/\/\*([A-Z]+)\*\//g,(_,k)=>parts[k])
const models=new Set(cars.map(c=>c.brand+' '+c.model))
if(cars.length!==new Set(cars.map(c=>c.id)).size||cars.some(c=>c.simulated!==true||!c.id.startsWith('sim-')||!Number.isFinite(c.price)||c.price<=0||c.price>35000))throw Error('Catalogue check failed')
for(const m of models)if(!thumbs[m])throw Error('Missing thumbnail '+m)
fs.writeFileSync('index.html',out)
console.log(cars.length,'versions,',models.size,'models,',new Set(cars.map(c=>c.brand)).size,'makes.',Math.ceil(Buffer.byteLength(out)/1024)+' KiB')
