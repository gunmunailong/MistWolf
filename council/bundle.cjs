// Keep the offline HTML self-contained. Run after changing any policy.
const fs=require('node:fs'),path=require('node:path')
const file=path.join(__dirname,'../index.html'),html=fs.readFileSync(file,'utf8')
const start='// BEGIN COUNCIL MODULES',end='// END COUNCIL MODULES'
const a=html.indexOf(start),b=html.indexOf(end)
if(a<0||b<a)throw Error('Missing council module markers')
const code=['public','sage','villagers','inference','wolves','engine'].map(name=>{
 const source=fs.readFileSync(path.join(__dirname,name+'.js'),'utf8')
 if(/<\/script/i.test(source))throw Error('Invalid embedded source')
 return '// council/'+name+'.js\n'+source
}).join('\n')
const out=html.slice(0,a)+start+'\n'+code+html.slice(b)
if(process.argv.includes('--check')){
 if(out!==html)throw Error('Run node council/bundle.cjs before building')
}else fs.writeFileSync(file,out)
