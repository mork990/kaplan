from pathlib import Path
from PIL import Image
Path('tmp.bin').write_bytes(Image.open('traffic.png').convert('RGBA').tobytes())
s=Path('ready').read_text();r=Path('campaign.js').read_text()
Path('routecheck.js').write_text("const pixels=require('fs').readFileSync('tmp.bin');"+s[s.index('const gradeData'):s.index(' let opt=')].replace('function floorAt(px,py,ref){','function floorAt(px,py,ref){if(fixtures(px,py))return NaN;')+r[:r.index('const units')]+Path('path.js').read_text()+"""
console.log(hq,dispatchBase)
for(let p of points){
 let end=[p.u,p.v,p.w];let samples=[hq,...dispatchBase].map(a=>{
 let start=Date.now();let path=roadPath(a,end);let rt=Date.now()-start;
 return Math.round(lengthOf(path))+'m/'+rt
 });console.log(p.name,samples.join(' '))
}
""")
