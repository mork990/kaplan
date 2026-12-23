from pathlib import Path
s=Path('routecheck.js').read_text().split('function route(')[0]
s+="""
let bank={},fail=0;
for(let i=0;i<levelsNav.length;i++)for(let j=i;j<levelsNav.length;j++){
 let a=levelsNav[i],b=levelsNav[j],p=i===j?[a,b]:roadPath(a,b);
 if(!p){console.log('missing',i,j);fail++;continue}
 bank[i+','+j]=p;bank[j+','+i]=p.slice().reverse()
}
console.log(Object.keys(bank).length,'routes',fail,'failed');
require('fs').writeFileSync('bank.js','const routeBank='+JSON.stringify(bank)+';');
"""
Path('bankbuild.js').write_text(s)
