'use strict';
const fs=require('node:fs');
const crypto=require('node:crypto').webcrypto;
const {inflateRawSync}=require('node:zlib');
const bytes=(...n)=>new Uint8Array(n),enc=s=>new TextEncoder().encode(s),str=a=>new TextDecoder('utf-8',{fatal:true}).decode(a);
function join(...parts){let b=new Uint8Array(parts.reduce((n,p)=>n+p.length,0)),o=0;for(let p of parts){b.set(p,o);o+=p.length}return b}
const word=v=>bytes(v,v>>>8),dword=v=>bytes(v,v>>>8,v>>>16,v>>>24),quad=v=>join(dword(v),dword(0)),field=b=>join(dword(b.length),b);
const w=(b,i)=>b[i]|b[i+1]<<8,d=(b,i)=>(w(b,i)|w(b,i+2)<<16)>>>0;
function must(v,s='מבנה הקובץ אינו מתאים לגרסה 9'){if(!v)throw Error(s)}
let lut=Array.from({length:256},(_,q)=>{for(let i=0;i<8;i++)q=q&1?(q>>>1)^0xedb88320:q>>>1;return q>>>0});
function crc(b){let v=-1;for(let i=0;i<b.length;i++)v=v>>>8^lut[(b[i]^v)&255];return (~v)>>>0}
function directory(b){
 let e=b.length-22;while(e>0&&e>b.length-65558&&d(b,e)!==0x06054b50)e--;
 must(e>0&&d(b,e)===0x06054b50&&e+22+w(b,e+20)===b.length);
 let pos=d(b,e+16),n=w(b,e+10),a=[],names=new Set(),total=0;
 must(n>0&&n<=1024&&pos+d(b,e+12)===e);
 for(let j=0;j<n;j++){
  must(d(b,pos)===0x02014b50);
  const method=w(b,pos+10),size=d(b,pos+24),compressed=d(b,pos+20),nl=w(b,pos+28),name=str(b.subarray(pos+46,pos+46+nl)),offset=d(b,pos+42),check=d(b,pos+16);
  must(!names.has(name)&&!name.startsWith('/')&&!name.includes('..')&&!name.includes('\\')&&!name.includes('\0'));
  names.add(name);total+=size;
  must(total<80000000&&!(w(b,pos+8)&1)&&[0,8].includes(method)&&d(b,offset)===0x04034b50);
  let start=offset+30+w(b,offset+26)+w(b,offset+28);
  must(start+compressed<=d(b,e+16)&&str(b.subarray(offset+30,offset+30+w(b,offset+26)))===name);
  a.push({name,size,check,method,data:b.subarray(start,start+compressed),start});
  pos+=46+nl+w(b,pos+30)+w(b,pos+32)
 }
 must(pos===e);
 return a
}
async function extract(o){
 let raw=o.data;
 if(o.method===8){
  raw=new Uint8Array(inflateRawSync(raw,{maxOutputLength:o.size||1}))
 }
 must(raw.length===o.size&&crc(raw)===o.check,'אחד מקובצי המשחק פגום. יש לבחור את המקור ששמור בספרייה.');
 return raw
}
function makeZip(items){
 let parts=[],cd=[],offset=0;
 for(let {name,raw} of items){
  let label=enc(name),sz=dword(raw.length),pad=(4-(offset+30+label.length)%4)%4;
  let ext=pad?join(word(0xcafe),word(pad),new Uint8Array(pad)):bytes();
  const info=join(word(20),word(0x800),word(0),word(0),word(0x5d91),dword(crc(raw)),sz,sz,word(label.length));
  const loc=join(dword(0x04034b50),info,word(ext.length),label,ext);
  cd.push(join(dword(0x02014b50),word(20),info,new Uint8Array(12),dword(offset),label));
  parts.push(loc,raw);offset+=loc.length+raw.length
 }
 let files=join(...parts),central=join(...cd),end=join(dword(0x06054b50),dword(0),word(items.length),word(items.length),dword(central.length),dword(offset),word(0));
 return [files,central,end]
}
function xmlTable(b){
 must(w(b,0)===3&&d(b,4)===b.length);
 let start=w(b,2),end=start+d(b,start+4),n=d(b,start+8),at=start+d(b,start+20),base=start+w(b,start+2),utf8=!!(d(b,start+16)&256);
 must(w(b,start)===1&&!d(b,start+12)&&base+4*n===at&&n<8192&&end<=b.length);
 let strings=[];
 for(let i=0;i<n;i++){
  let o=at+d(b,base+i*4);must(o<end);
  if(utf8){
   let len=()=>{let v=b[o++];return v&128?(v&127)*256+b[o++]:v};
   len();let l=len();strings.push(str(b.subarray(o,o+l)))
  }else{
   let l=w(b,o);must(l<32768&&o+2+l*2<=end);let a='';
   for(let j=0;j<l;j++)a+=String.fromCharCode(w(b,o+2+j*2));strings.push(a)
  }
 }
 let attrs=[];
 for(let o=end;o<b.length;){
  let size=d(b,o+4);must(size>=8&&o+size<=b.length);
  if(w(b,o)===0x102){
   let s=o+w(b,o+2),tag=strings[d(b,s+4)],p=s+w(b,s+8),step=w(b,s+10);
   must(step>=20);
   for(let i=0;i<w(b,s+12);i++,p+=step){
    must(p+20<=o+size);
    attrs.push({tag,name:strings[d(b,p+4)],type:b[p+15],val:strings[d(b,p+16)],p})
   }
  }
  o+=size
 }
 return {start,end,n,at,base,utf8,attrs,strings}
}
function identity(src){
 const b=src.slice(),{start,end,n,at,base,utf8,attrs}=xmlTable(b);
 let pkg=attrs.find(a=>a.tag==='manifest'&&a.name==='package'),app=attrs.find(a=>a.tag==='application'&&a.name==='label');
 must(pkg&&pkg.type===3&&/^[A-Za-z][a-zA-Z0-9_.]+$/.test(pkg.val)&&attrs.some(a=>a.tag==='activity'&&a.name==='name'),'לא זוהתה מעטפת המשחק');
 const newID=pkg.val+'.preview10';
 let extra=[],ids=[],off=end-at,mini=l=>l<128?bytes(l):bytes(128|(l>>8),l);
 function add(a,s){
   let t=enc(s),u=utf8?join(mini(s.length),mini(t.length),t,bytes(0)):join(word(s.length),...s.split('').map(c=>word(c.charCodeAt(0))),word(0));
   let idx=n+ids.length;ids.push(dword(off));extra.push(u);off+=u.length;
   b.set(dword(idx),a.p+8);b[a.p+15]=3;b.set(dword(idx),a.p+16)
 }
 for(let a of attrs){
   if(a===pkg)add(a,newID);
   if(['application','activity','activity-alias'].includes(a.tag)&&a.name==='label')add(a,'קפלן 10 • בדיקה');
   if(['application','activity','activity-alias','service','receiver','provider'].includes(a.tag)&&['name','targetActivity'].includes(a.name)&&a.type===3&&a.val){
    if(a.val.startsWith('.'))add(a,pkg.val+a.val);
    else if(!a.val.includes('.'))add(a,pkg.val+'.'+a.val)
   }
   if(a.tag==='manifest'&&a.name==='versionCode'&&(a.type===16||a.type===17))b.set(dword(10),a.p+16);
   if(a.tag==='manifest'&&a.name==='versionName')add(a,'10.0-test')
 }
 let append=join(...extra,new Uint8Array((4-off%4)%4)),diff=ids.length*4+append.length;
 b.set(dword(b.length+diff),4);b.set(dword(end-start+diff),start+4);b.set(dword(n+ids.length),start+8);
 b.set(dword(d(b,start+16)&~1),start+16);b.set(dword(at-start+4*ids.length),start+20);
 const out=join(b.subarray(0,at),...ids,b.subarray(at,end),append,b.subarray(end));
 const test=xmlTable(out);must(test.attrs.some(a=>a.tag==='manifest'&&a.name==='package'&&a.val===newID));
 return {out,newID}
}
function der(t,...items){
 const a=join(...items),n=a.length;
 return join(bytes(t),n<128?bytes(n):n<256?bytes(129,n):bytes(130,n>>>8,n),a)
}
const seq=(...v)=>der(48,...v),alg=seq(der(6,bytes(42,134,72,134,247,13,1,1,11)),der(5));
async function digest(b){return new Uint8Array(await crypto.subtle.digest('SHA-256',b))}
async function calculate(sections){
 const all=[];
 for(const a of sections){
  for(let i=0;i<a.length;i+=1048576){
   const part=a.subarray(i,i+1048576);
   all.push(await digest(join(bytes(165),field(part))))
  }
 }
 return digest(join(bytes(90),dword(all.length),...all))
}
function identical(a,b){return a.length===b.length&&a.every((x,i)=>x===b[i])}
async function signTest(sections){
 must(crypto?.subtle,'החתימה המקומית דורשת דפדפן עם Web Crypto');
 const rsa='RSASSA-PKCS1-v1_5',key=await crypto.subtle.generateKey({name:rsa,modulusLength:2048,publicExponent:bytes(1,0,1),hash:'SHA-256'},false,['sign','verify']);
 const sign=async b=>new Uint8Array(await crypto.subtle.sign(rsa,key.privateKey,b));
 const pk=new Uint8Array(await crypto.subtle.exportKey('spki',key.publicKey));
 const subject=seq(der(49,seq(der(6,bytes(85,4,3)),der(12,enc('Kaplan 10 Local Preview')))));
 const tbs=seq(der(160,der(2,bytes(2))),der(2,bytes(10)),alg,subject,seq(der(23,enc('240101000000Z')),der(23,enc('480101000000Z'))),subject,pk);
 const certsig=await sign(tbs);must(await crypto.subtle.verify(rsa,key.publicKey,certsig,tbs));
 const certificate=seq(tbs,alg,der(3,bytes(0),certsig));
 const hash=await calculate(sections),id=dword(0x103);
 const data=join(field(field(join(id,field(hash)))),field(field(certificate)),dword(0));
 const sig=await sign(data),signer=join(field(data),field(field(join(id,field(sig)))),field(pk));
 const pair=join(dword(0x7109871a),field(field(signer))),size=quad(8+pair.length+24);
 const block=join(size,quad(pair.length),pair,size,enc('APK Sig Block 42'));
 const [files,cd,orig]=sections,end=orig.slice();end.set(dword(files.length+block.length),16);
 const apk=join(files,block,cd,end);
 const zipEnd=apk.length-22,cdStart=d(apk,zipEnd+16),start=cdStart-d(apk,cdStart-24)-8;
 must(start===files.length&&d(apk,start)===cdStart-start-8&&d(apk,start+16)===0x7109871a&&str(apk.subarray(cdStart-16,cdStart))==='APK Sig Block 42');
 const take=(a,i)=>{const end=i+4+d(a,i);must(end<=a.length);return a.subarray(i+4,end)};
 const one=take(take(apk,start+20),0),body=take(one,0),record=take(take(one,4+body.length),0);
 const ds=take(take(body,0),0),tail=apk.slice(zipEnd);tail.set(dword(start),16);
 const actual=await calculate([apk.subarray(0,start),apk.subarray(cdStart,zipEnd),tail]);
 must(d(ds,0)===259&&d(record,0)===259&&identical(take(ds,4),actual)&&await crypto.subtle.verify(rsa,key.publicKey,take(record,4),body),'בדיקת החתימה המקומית נכשלה');
 return apk
}
async function main(){
 const original=fs.readFileSync(__dirname+'/../android/Kaplan-V9.apk');
 const hash=require('node:crypto').createHash('sha256').update(original).digest('hex');
 must(hash==='e0e9f0d54166583178c407645f11b88323c326478dd88eac6a2ad7a4374c72da','Unexpected Android template');
 const html=fs.readFileSync(__dirname+'/../dist/Kaplan-Mobile-V10.html');
 const entries=directory(original);
 let m=entries.find(o=>o.name==='AndroidManifest.xml'),dx=entries.find(o=>o.name==='classes.dex'),h=entries.find(o=>/^assets\/.*\.html?$/i.test(o.name)&&o.size>15500000);
 must(m&&dx&&h,'לא זוהה המשחק בתוך החבילה. ניתן לנסות את קובץ הדפדפן מגרסה 9.');
  const manifest=identity(await extract(m));
  let items=[],total=0;
  for(const a of entries){
   if(a.name.startsWith("META-INF/")||a.name.endsWith('/'))continue;
   must(!a.name.startsWith('lib/')&&!/^classes\d+\.dex/.test(a.name),'מעטפת המשחק מכילה רכיב נוסף שאינו נתמך');
   const raw=a===m?manifest.out:a===h?html:await extract(a);
   if(a===dx)must(str(raw.subarray(0,4))==='dex\n'&&new TextDecoder().decode(raw).includes("Kaplan"),'לא זוהתה מעטפת קפלן');
   total+=raw.length;items.push({name:a.name,raw})
  }
  console.log('בונה חבילת בדיקה עם מזהה נפרד');
  const parts=makeZip(items);
  console.log('יוצר חתימה זמנית ובודק את תוכן החבילה');
  const apk=await signTest(parts),check=directory(apk);
  must(check.length===items.length&&check.every(e=>e.start%4===0&&e.check===crc(e.data))&&identical(check.find(e=>e.name===h.name).data,html));

 fs.writeFileSync(__dirname+'/../dist/Kaplan-V10-Test.apk',apk);
 console.log('Local test build',manifest.newID);
}
main().catch(err=>{console.error(err);process.exitCode=1});
