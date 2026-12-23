'use strict';
const fs=require('node:fs');
const crypto=require('node:crypto').webcrypto;
const {inflateRawSync}=require('node:zlib');
function install10(){
function buildKaplanAssets(){
 const {PI,sin,cos,sqrt,hypot,atan2,max,min,abs,pow}=Math,TAU=2*PI;
 const all={};let V,I,surface,ID,part=0;
 function start(id){ID=id;part=0;V=[];I=[];all[id]={V,I}}
 function sub(a,b){return a.map((f,i)=>f-b[i])}
 function add(a,b){return a.map((f,i)=>f+b[i])}
 function mul(a,b){return a.map(f=>f*b)}
 function norm(a){return mul(a,1/(hypot(...a)||1))}
 function cross([a,b,c],[d,e,f]){return [b*f-c*e,c*d-a*f,a*e-b*d]}
 function tone(c,v){return c.match(/../g).map(x=>Math.min(255,Math.round(parseInt(x,16)*v)).toString(16).padStart(2,'0')).join('')}
 function vertex(p,n,c,m=52){V.push([...p,...norm(n),parseInt(c,16),m,part]);return V.length-1}
 function face(a,b,c,d,col,m=52){
  let n=cross(sub(b,a),sub(c,a)),i=V.length;
  for(let p of [a,b,c,d])vertex(p,n,col,m);I.push(i,i+1,i+2,i,i+2,i+3)
 }
 function box(x,y,z,l,w,h,c,m=52){
  let q=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>[x+a*l/2,y+b*w/2,z-h/2]),r=q.map(p=>add(p,[0,0,h]));
  face(...r,c,m);face(...q.slice().reverse(),c,m);for(let j=0;j<4;j++){let i=(j+1)%4;face(q[j],q[i],r[i],r[j],c,m)}
 }
 function loft(list,col,N=14,axis=2,mat=52){
  const b=V.length;
  function at(j,i){
   let [x,y,z,u,v]=list[j],p=[x,y,z],t=i*TAU/N;
   p[(axis+1)%3]+=u*cos(t);p[(axis+2)%3]+=v*sin(t);return p
  }
  for(let j=0;j<list.length;j++)for(let i=0;i<N;i++){
   const p=at(j,i),q=sub(at(j,i+1),at(j,i-1)),s=sub(at(min(list.length-1,j+1),i),at(max(0,j-1),i));
   let a=vertex(p,cross(q,s),tone(col,list[j][5]||1),mat);
   if(j){let k=i===0?a+N-1:a-1;I.push(k-N,a-N,a,k-N,a,k)}
  }
  for(let k=0;k<2;k++){let a=b+k*N*(list.length-1);for(let j=2;j<N;j++)I.push(a,a+j-k,a+j-1+k)}
 }
 function ell(x,y,z,a,b,c,color,N=10,m=52){
  let pr=[],n=Math.max(5,Math.round(N*.58));
  for(let j=0;j<=n;j++){let v=(j/n-.5)*3.127;pr.push([x,y,z+sin(v)*c,a*cos(v),b*cos(v)])}
  loft(pr,color,N,2,m)
 }
 function rod(a,b,r,c,n=9,s=r,m=52){
  let f=norm(sub(b,a)),g=norm(cross(f,abs(f[2])>.93?[1,0,0]:[0,0,1])),k=cross(f,g),start=V.length;
  for(let i=0;i<n;i++){
   let t=i*TAU/n,e=add(mul(g,cos(t)),mul(k,sin(t)));
   vertex(add(a,mul(e,r)),e,c,m);vertex(add(b,mul(e,s)),e,c,m);
   let h=start+i*2,j=start+((i+1)%n)*2;I.push(h,j,j+1,h,j+1,h+1)
  }
  for(let i=2;i<n;i++){let j=start+i*2;I.push(start,j,j-2,start+1,j-1,j+1)}
 }
 function strap(points,r,c,n=7){for(let j=1;j<points.length;j++)rod(points[j-1],points[j],r,c,n)}
 const black='171b20',silver='b1bfcb',brass='c8ac6f',white='e7ecee',navy='14243b',blue='145db2',mid='324b67',saddle='331f19',boot='16191f';
 function torso(a,b,z,faceColor,highVis){
  let vest=highVis?'a6ab3e':'17283a';
  loft([[a,b,z,.129,.165,.71],[a,b,z+.071,.137,.173],[a,b,z+.172,.134,.161],[a,b,z+.323,.153,.203],[a,b,z+.419,.121,.187],[a,b,z+.465,.081,.089]],mid,16);
  loft([[a,b,z+.059,.144,.168],[a,b,z+.094,.158,.188],[a,b,z+.318,.166,.218],[a,b,z+.402,.144,.196],[a,b,z+.421,.119,.146]],vest,18);
  for(let h of [.104,.342])loft([[a,b,z+h,.165,.219],[a,b,z+h+.021,.163,.219]],'c7d6d7',16);
  loft([[a,b,z-.015,.149,.184],[a,b,z+.044,.15,.185]],black,16);
  for(let d of [-1,1]){
   box(a+.143,b+d*.077,z+.194,.066,.125,.136,'202c3a');box(a+.158,b+d*.077,z+.226,.063,.124,.021,'435365');
   box(a-.157,b,z+.264,.029,.269,.101,navy);
   box(a-.174,b+d*.066,z+.263,.01,.102,.018,'c8d7df');
   box(a+.008,b+d*.177,z+.009,.105,.061,.147,black);
   box(a+.148,b+d*.085,z+.305,.034,.107,.041,'142337');
  }
  box(a+.168,b-.107,z+.369,.078,.059,.116,black);
  for(let j=0;j<5;j++)box(a+.209,b-.108,z+.34+j*.012,.007,.048,.004,silver);
  rod([a+.164,b-.117,z+.408],[a+.151,b-.125,z+.535],.005,black);
  let zz=z+.584;
  ell(a,b,zz-.103,.059,.065,.119,faceColor);
  loft([[a+.057,b,zz-.114,.039,.044],[a+.034,b,zz-.092,.069,.068],[a+.017,b,zz-.043,.083,.08],[a+.008,b,zz+.016,.087,.088],[a,b,zz+.072,.089,.087],[a,b,zz+.105,.07,.057]],faceColor,16);
  ell(a+.098,b,zz-.018,.018,.019,.031,faceColor);
  for(let d of [-1,1]){
   ell(a+.092,b+d*.035,zz+.003,.005,.012,.005,'302728');
   rod([a+.092,b+d*.022,zz+.018],[a+.085,b+d*.055,zz+.022],.004,'4b3225');
   box(a-.005,b+d*.089,zz-.012,.042,.025,.069,black);
   strap([[a-.01,b+d*.103,zz+.046],[a+.017,b+d*.078,zz-.062],[a+.061,b+d*.017,zz-.114]],.009,black)
  }
  box(a+.099,b,zz-.059,.003,.035,.005,'633c31');
  ell(a-.012,b,zz+.064,.121,.113,.112,navy,18,49);
  ell(a+.073,b,zz+.044,.108,.115,.014,black,14);
  box(a+.104,b,zz+.098,.012,.033,.032,brass,50)
 }
 function horse(id,coat,mane,socks,skin,hi){
  start(id);
  loft([[-1,0,1.293,.075,.122],[-.93,0,1.302,.211,.243],[-.81,0,1.31,.306,.315],[-.59,0,1.316,.332,.336],[-.38,0,1.279,.308,.323],[-.143,0,1.246,.326,.362],[.119,0,1.236,.353,.397],[.348,0,1.261,.33,.413],[.55,0,1.289,.309,.406],[.72,0,1.25,.252,.345],[.842,0,1.236,.171,.21],[.889,0,1.282,.09,.13]],coat,24,0);
  loft([[.669,0,1.13,.157,.201,.78],[.633,0,1.33,.282,.235],[.62,0,1.5,.32,.21],[.686,0,1.655,.301,.183],[.781,0,1.78,.261,.167],[.857,0,1.881,.218,.138],[.943,0,1.987,.189,.12],[1.04,0,2.089,.156,.099],[1.076,0,2.162,.089,.074]],coat,22);
  for(let i=0;i<24;i++){
   let t=i/23,a=.321+t*.704,b=1.607+.593*t+.04*sin(t*3.14);
   strap([[a-.024,0,b],[a-.037,-.046,b+.005],[a+.045,-.114,b-.092],[a+.04,-.157+.031*t,b-.21-.023*sin(i*2.5)]],.021,tone(mane,.85+.14*sin(i)),6)
  }
  part=6;
  loft([[1.477,0,1.582,.054,.066,.64],[1.47,0,1.638,.123,.107,.69],[1.43,0,1.697,.142,.106,.9],[1.342,0,1.798,.128,.091],[1.232,0,1.907,.167,.128],[1.153,0,1.988,.19,.144],[1.136,0,2.064,.171,.131],[1.115,0,2.142,.126,.102],[1.092,0,2.177,.079,.074]],coat,20);
  ell(1.471,0,1.638,.128,.108,.081,'423635',16);
  for(let d of [-1,1]){
   ell(1.535,d*.074,1.677,.043,.026,.026,'241b19',10);
   ell(1.209,d*.129,2.017,.051,.018,.038,tone(coat,.56));
   ell(1.219,d*.142,2.018,.026,.012,.017,'180f0e',12,49);
   ell(1.232,d*.152,2.024,.006,.004,.005,'c4b89d',7);
   loft([[1.064,d*.064,2.126,.057,.045],[1.045,d*.084,2.21,.041,.036],[1.07,d*.106,2.298,.028,.022],[1.108,d*.117,2.363,.005,.006]],coat,10);
   rod([1.091,d*.09,2.216],[1.111,d*.11,2.338],.023,mane,7,.006);
   let bit=[1.423,d*.121,1.637];
   strap([[1.02,d*.081,2.166],[1.088,d*.154,2.035],[1.305,d*.126,1.829],bit],.016,'1b1716');
   strap([[1.285,d*.08,2.083],[1.182,d*.143,2.12],[1.055,d*.115,2.146]],.016,black);
   strap([[1.535,0,1.745],[1.46,d*.106,1.74],[1.35,d*.102,1.693],[1.329,0,1.637]],.017,'251d1a');
   ell(...bit,.021,.012,.021,silver,9,50);
   strap([bit,[.95,d*.208,1.72],[.65,d*.226,1.83],[.32,d*.179,1.907]],.008,'191817')
  }
  if(id!==301)strap([[1.29,0,2.091],[1.341,.003,2.012],[1.403,-.006,1.902],[1.5,0,1.753]],id===300?.021:.012,'e4d5b9');
  part=5;
  for(let j=-4;j<=4;j++){
   let y=j*.016;
   strap([[-.905,y,1.499],[-1.036,y,1.391],[-1.119,y,1.102],[-1.152,y*1.37,.807],[-1.186+j*.009,y*1.25,.506],[-1.178+j*.019,y*1.21,.343+.031*sin(j)]],.029,tone(mane,1+.055*j),7)
  }
  for(let d of [-1,1])for(let rear of [0,1]){
   part=1+rear*2+(d>0?1:0);
   let x=rear?-.737:.617,b=d*.199;
   let p=rear?[[.047,.051,.076],[.085,.044,.124],[.147,.055,.188],[.176,.062,.239],[.152,.043,.325],[.102,.05,.48],[.056,.075,.58],[.001,.076,.641],[-.091,.079,.745],[-.177,.105,.899],[-.131,.158,1.029],[.005,.171,1.258],[.076,.124,1.48]]:[[-.068,.051,.076],[-.052,.046,.13],[-.009,.056,.197],[.009,.062,.235],[0,.044,.314],[.008,.046,.469],[.018,.068,.561],[0,.068,.64],[-.019,.083,.739],[-.041,.111,.932],[-.039,.153,1.135],[.005,.152,1.312],[.012,.09,1.479]];
   loft(p.map(([r,w,z])=>[x+r,b,z,w*1.14,w*.86]),coat,13);
   let u=x+(rear?.127:-.042);
   loft([[u+.025,b,.012,.105,.081],[u+.022,b,.046,.104,.08],[u,b,.115,.066,.068]],'322e29',14);
   if(socks||part===2)loft([[u,b,.106,.067,.065],[x+(rear?.158:-.018),b,.19,.069,.061],[x+(rear?.173:.01),b,.244,.078,.059],[x+(rear?.155:0),b,.299,.061,.048]],'e4dacc',12);
   let x1=x+(rear?.134:0);
   rod([x1,b,.329],[x+(rear?.078:.009),b,.489],.058,black,12,.063);
   for(let r of [.35,.454])rod([x1-(rear?(r-.329)*.36:0),b,r],[x1-(rear?(r-.329)*.36:0),b,r+.021],.065,'454950',10)
  }
  part=0;
  ell(-.027,0,1.512,.474,.386,.147,navy,20);
  ell(-.04,0,1.628,.341,.257,.101,saddle,18);
  for(let d of [-1,1]){
   let b=d*.331;
   box(-.093,b,1.402,.626,.041,.357,navy);
   box(-.093,b*1.07,1.259,.62,.017,.033,'bdcad6');
   box(-.288,b*1.08,1.418,.177,.026,.172,'11243e');
   ell(-.109,d*.231,1.619,.207,.099,.16,black,12);
   strap([[-.126,d*.119,1.689],[.144,d*.301,1.419]],.099,navy);
   rod([.146,d*.303,1.426],[-.003,d*.38,1.035],.081,boot,12,.057);
   ell(.046,d*.387,1.018,.15,.065,.054,boot);
   strap([[.032,d*.378,1.461],[.118,d*.431,1.079],[.12,d*.431,.962],[.12,d*.328,.962]],.011,silver);
   rod([-.06,d*.189,2.07],[-.023,d*.261,1.884],.08,mid,13,.059);
   rod([-.023,d*.261,1.884],[.288,d*.178,1.92],.06,navy,11,.041);
   ell(.302,d*.18,1.92,.065,.043,.048,black);
  }
  torso(-.08,0,1.71,skin,hi);
  for(let i=0;i<V.length;i++){let a=V[i];if(a[8]===0&&a[2]>1.685&&a[0]<.31)a[8]=7}
  for(let p of V)if(p[8]>=1&&p[8]<=4&&p[2]<1.07&&p[8]>=3)p[0]+=.12*(1.07-p[2]);
 }
 horse(300,'85492e','281d17',true,'bd835d',false);
 horse(301,'d2cac0','5c5a54',false,'935c41',true);
 horse(302,'4a3228','121316',false,'d0a078',false);

 start(310);part=0;
 let steel='677a89',dark='202831',glass='1b374b';
 box(0,0,.706,7.85,2.286,.321,dark,49);
 box(-.965,0,1.691,5.91,2.361,1.687,white,49);
 box(-.942,0,2.57,5.88,2.256,.14,'bfcad3',50);
 box(2.94,0,1.659,2.174,2.423,1.596,white,49);
 box(2.846,0,2.55,1.948,2.422,.96,white,49);
 box(2.86,0,3.049,2.054,2.37,.121,white,49);
 box(3.997,0,1.563,.059,2.01,.823,black,49);
 box(4.062,0,.75,.25,2.569,.46,'233140',50);
 box(4.119,0,.496,.062,2.401,.092,silver,50);
 box(4.2,0,.712,.016,.535,.129,'edb538',50);
 for(let j=0;j<7;j++)box(4.212,(j-3)*.061,.716,.015,.033,.083,black);
 for(let j=0;j<9;j++)box(4.05,0,1.18+j*.088,.078,1.407,.041,'556578',50);
 for(let d of [-1,1]){
  face([4.044,0,2.106],[4.044,1.104*d,2.106],[3.831,1.104*d,2.959],[3.831,0,2.959],glass,48);
  for(let j=0;j<=7;j++)rod([4.066,.155*d*j,2.11],[3.85,.155*d*j,2.974],.013,black,6);
  for(let j=0;j<=5;j++)rod([4.075-j*.044,0,2.11+j*.17],[4.075-j*.044,1.106*d,2.11+j*.17],.013,'364049',6);
  box(4.082,d*.946,1.254,.138,.428,.323,'2b3644',50);
  for(let a of [.854,1.034])rod([4.127,d*a,1.249],[4.163,d*a,1.249],.081,'ffdfac',18,.081,51);
  box(4.183,d*.974,.817,.042,.322,.092,'f3ac46',51);
  box(2.891,d*1.222,2.548,1.424,.034,.762,glass,48);
  for(let j=0;j<9;j++)box(2.189+j*.174,1.259*d,2.55,.018,.024,.77,steel,50);
  for(let j=0;j<5;j++)box(2.884,1.263*d,2.171+.186*j,1.408,.026,.019,steel,50);
  box(2.889,d*1.239,1.835,1.729,.039,.237,blue,49);
  box(2.393,d*1.256,1.567,.286,.06,.047,dark);
  box(-.97,1.204*d,1.756,5.917,.059,.279,blue,49);
  box(-.97,1.207*d,1.546,5.92,.06,.054,'60b9e0',49);
  box(-.977,1.207*d,2.401,5.89,.047,.05,silver,50);
  for(let j=0;j<4;j++){
   let u=-3.889+j*1.442;
   box(u,1.212*d,1.732,.032,.047,1.555,steel,50);
   box(u+.694,1.239*d,1.34,.292,.061,.043,steel,50);
  }
  for(let j=0;j<10;j++)box(.951,1.202*d,2.004+j*.037,1.31,.044,.017,dark);
  for(let h of [.146,.821])rod([3.419,1.2*d,2.055+h],[3.574,1.537*d,2.055+h],.033,dark);
  box(3.557,1.536*d,2.522,.157,.145,.472,dark,49);
  box(3.468,1.536*d,2.522,.023,.143,.434,glass,48);
  for(let z of [.715,.934,1.163])box(1.665,d*1.225,z,.477,.296,.042,steel,50);
  for(let x of [-2.752,-1.273,2.782]){
   rod([x,d*.934,.632],[x,d*1.292,.632],.622,'12171b',32);
   rod([x,d*1.29,.632],[x,d*1.34,.632],.385,'606b73',30,.383,50);
   rod([x,d*1.339,.632],[x,d*1.373,.632],.295,'23303b',22,.283,50);
   rod([x,d*1.371,.632],[x,d*1.428,.632],.153,'8996a2',16,.153,50);
   for(let k=0;k<10;k++){let f=k*TAU/10;
    rod([x+.224*cos(f),d*1.36,.632+.224*sin(f)],[x+.224*cos(f),d*1.418,.632+.224*sin(f)],.023,'bac5cb',6,.023,50)}
   for(let k=0;k<12;k++){
    let a=k*PI/12,b=a+PI/12;
    rod([x+.699*cos(a),d*1.302,.632+.699*sin(a)],[x+.699*cos(b),d*1.302,.632+.699*sin(b)],.064,'232d38',7)
   }
  }
  for(let j=0;j<6;j++)box(3.146,-.957*d+j*d*.154,3.196,.31,.136,.14,'3088ff',64);
  for(let j=0;j<5;j++)box(-3.938,d*.852,.994+j*.082,.055,.252,.064,j===2?'e3aa4b':'cb3731',51);
  rod([-3.657,d*1.031,2.82],[1.406,d*1.031,2.82],.027,steel);
  for(let a=-3.657;a<1.47;a+=.84)rod([a,d*1.031,2.562],[a,d*1.031,2.829],.026,steel)
 }
 for(let a of [2.083,-2.938]){
  let z=a>0?3.139:2.693;
  rod([a,0,z-.062],[a,0,z+.173],.303,dark,18,.286,49);
  ell(a,0,z+.255,.335,.274,.233,'cfd6dc',14,49);
  rod([a+.164,0,z+.324],[a+.995,0,z+.373],.108,'66747d',14,.066,50);
  rod([a+.945,0,z+.371],[a+1.056,0,z+.376],.086,dark,14,.082);
 }
 box(-3.951,0,.663,.23,2.501,.199,dark);
 for(let d of [-1,1])rod([-4.082,d*.296,.621],[-4.082,d*.296,2.729],.025,silver,8);
 for(let j=0;j<8;j++)rod([-4.082,-.296,.738+j*.272],[-4.082,.296,.738+j*.272],.022,silver,8);
 function lettering(a,b,z,l,h,dir){
  let u=[a+dir*l/2,b,z-h/2],v=[a-dir*l/2,b,z-h/2],w=[v[0],b,z+h/2],q=[u[0],b,z+h/2];
  face(u,v,w,q,white,53)
 }
 for(let d of [-1,1])lettering(-1.252,d*1.237,1.764,1.433,.263,d);
 // Uniformed patrol figures for the scene viewer
 for(let i=0;i<4;i++){
  start(320+i);
  let skin=['b98463','c19276','906045','deaa85'][i];
  torso(0,0,.942,skin,i===1);
  for(let d of [-1,1]){
   let y=d*.114;
   loft([[0,y,.097,.065,.061],[0,y,.225,.074,.073],[.028,y,.415,.084,.074],[.025,y,.52,.09,.08],[.018,y,.743,.101,.092],[0,y,.923,.113,.091],[0,y,.983,.111,.089]],navy,9);
   box(.04,y,.063,.267,.126,.119,boot);rod([0,y,.079],[0,y,.235],.079,boot);
   let a=[0,d*.204,1.317],b=[.017,d*.256,1.088],c=i===1&&d>0?[.156,.166,1.36]:i===3?[.233,d*.06,1.026]:[.095,d*.253,.877];
   rod(a,b,.078,mid,10,.067);ell(...a,.078,.076,.078,mid);
   rod(b,c,.063,mid,10,.039);ell(...c,.046,.038,.068,skin);
  }
 }
 return all
}
function pathHorse(i,t){
 const r=1.26,u=t*.198+i*2.0944;
 return [-40.94+2.85*Math.cos(u),.21+1.86*Math.sin(u),Math.atan2(1.86*Math.cos(u),-2.95*Math.sin(u)),3.03*t+i*2.19]
}
function shiftHoof(x,y,z,k,t){
 if(!k)return [x,y,z+.018*Math.sin(t*2)];
 if(k<=4){
  let r=k>2,ph=t+[0,.5,0,.25,.75][k]*Math.PI*2,f=Math.max(0,Math.min(1,(1.114-z)/.94));
  let u=(ph/(Math.PI*2))%1,step=u<.61?.54-u/.61:Math.sin(((u-.61)/.39-.5)*Math.PI)*.5+.04;
  let up=u<.61?0:Math.sin((u-.61)/.39*Math.PI);
  return [x+step*.291*f+Math.sin(f*3.14)*up*(r?-.125:.131),y,z+.143*up*f+.018*(1-f)*Math.sin(t*2)]
 }
 if(k===5)x+=.108*(1.45-z)*Math.sin(t*.65),y+=.163*(1.45-z)*Math.sin(t*.72);
 if(k===6)z+=.055*Math.sin(t+1)*Math.max(0,(x-.99)*1.75);
 return [x,y,z+(k===7?.027:.018)*Math.sin(t*2)]
}
function createNet(env){
 const queue=[],log=env.log||[];let active=null,until=0,gap=0;
 function send(who,line,at,tag='',priority=0){
  const msg={who,line,at,tag};
  if(tag.startsWith('close')){
   const id=tag.slice(5);
   for(let i=queue.length-1;i>=0;i--)if(['open','cmd','ok','on'].some(s=>queue[i].tag.startsWith(s+id)))queue.splice(i,1)
  }
  if(tag.startsWith('on')){
   const id=tag.slice(2);
   for(let i=queue.length-1;i>=0;i--)if(queue[i].tag==='cmd'+id||queue[i].tag==='ok'+id)queue.splice(i,1)
  }
  if(tag&&log.some(e=>e.tag===tag))return;
  log.push(msg);if(log.length>70)log.shift();
  if(priority)queue.splice(queue.findIndex(m=>!m.priority)<0?queue.length:queue.findIndex(m=>!m.priority),0,{...msg,priority});else queue.push(msg);
  while(queue.length>7){let k=queue.findIndex(m=>!m.priority);queue.splice(k<0?queue.length-1:k,1)}
 }
 function step(t){
  if(active){
   if(t<until||env.speaking()&&t<until+4600)return;
   env.click(false);env.show(null);active=null;gap=t+390;
  }
  if(!active&&queue.length&&t>=gap){
   active=queue.shift();until=t+Math.max(2150,active.line.split(' ').length*398+880);
   env.show(active);env.click(true);env.talk(active)
  }
 }
 return {send,step,log,get current(){return active},reset(){queue.length=0;active=null;env.show(null);env.stop?.()}}
}
function rxClick(ctx,out,on){
 if(!ctx||!out)return;
 let t=ctx.currentTime,source=ctx.createBufferSource(),b=ctx.createBuffer(1,Math.round(ctx.sampleRate*(on?.123:.19)),ctx.sampleRate),v=b.getChannelData(0);
 for(let i=0;i<v.length;i++)v[i]=(Math.random()-.5)*.22*Math.pow(1-i/v.length,1.65);
 source.buffer=b;let filter=ctx.createBiquadFilter();filter.type='bandpass';filter.frequency.value=on?1750:2250;source.connect(filter).connect(out);source.start(t);
 let tone=ctx.createOscillator(),vol=ctx.createGain();tone.frequency.value=on?1140:798;
 vol.gain.setValueAtTime(.001,t);vol.gain.exponentialRampToValueAtTime(.04,t+.006);vol.gain.exponentialRampToValueAtTime(.001,t+.065);tone.connect(vol).connect(out);tone.start(t);tone.stop(t+.08)
}
function hoofBeat(ctx,out,strength,side,index){
 if(!ctx||strength<.025)return;
 let t=ctx.currentTime;const pan=ctx.createStereoPanner();pan.pan.value=Math.max(-1,Math.min(1,side));pan.connect(out);
 for(let j=0;j<2;j++){
  let kick=ctx.createOscillator(),amp=ctx.createGain(),start=t+j*.032;
  kick.frequency.setValueAtTime((j?660:267)+index*12,start);kick.frequency.exponentialRampToValueAtTime(j?302:88,start+.042);
  amp.gain.setValueAtTime(.0001,start);amp.gain.exponentialRampToValueAtTime((j?.036:.11)*strength,start+.004);amp.gain.exponentialRampToValueAtTime(.0001,start+.096);
  kick.connect(amp).connect(pan);kick.start(start);kick.stop(start+.109)
 }
}
function webVoice(m){
 try{
  let engine=window.speechSynthesis,voices=engine.getVoices().filter(v=>/^(he|iw)(-|$)/i.test(v.lang)&&v.localService);
  if(!voices.length)return false;
  let id=m.who.includes('יעל')?0:m.who.includes('מפקד')?1:2;
  let q=new SpeechSynthesisUtterance(m.line);q.lang='he-IL';q.voice=voices[id%voices.length];q.rate=[1.05,.97,1.07][id];q.pitch=[1.02,.86,.93][id];engine.speak(q);return true
 }catch{return false}
}
function attachKaplanMesh(gl){
 const assets=buildKaplanAssets(),draw={};let parts=0;
 const vertexArray=gl.createVertexArray(),previous=gl.getParameter(gl.VERTEX_ARRAY_BINDING),bound=gl.getParameter(gl.ARRAY_BUFFER_BINDING);
 gl.bindVertexArray(vertexArray);
 let total=Object.values(assets).reduce((n,a)=>n+a.V.length,0),vertices=new ArrayBuffer(total*24),dv=new DataView(vertices),indices=[];
 for(let [id,{V,I}] of Object.entries(assets)){
  if(+id>=320)continue;
  let begin=indices.length;
  for(let n of I)indices.push(parts+n);
  draw[id]=[I.length,begin*4];
  let index=0;
  for(let row of V){
   let p=(parts+index)*24;
   for(let j=0;j<3;j++){
    dv.setFloat32(p+4*j,row[j],true);dv.setInt8(p+16+j,Math.round(row[j+3]*127));dv.setUint8(p+20+j,(row[6]>>((2-j)*8))&255)
   }
   dv.setUint8(p+19,row[7]);dv.setInt16(p+12,256*(row[7]===53?[0,1,1,0][index%4]:row[8]),true);dv.setInt16(p+14,256*(row[7]===53&&index%4>=2?1:0),true);
   index++
  }
  parts+=V.length
 }
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,vertices,gl.STATIC_DRAW);
 for(let [i,n,t,o] of [[0,3,gl.FLOAT,0],[1,2,gl.SHORT,12],[2,4,gl.BYTE,16],[3,3,gl.UNSIGNED_BYTE,20],[4,1,gl.UNSIGNED_BYTE,23]]){
  gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,t,false,24,o)
 }
 gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint32Array(indices),gl.STATIC_DRAW);
 gl.bindVertexArray(previous);gl.bindBuffer(gl.ARRAY_BUFFER,bound);
 return {vertexArray,draw}
}
let fleet=null,air=null,beatId=-1;
function extraStreet(visible,tf,pv,ps,axl,squad){
 if(!nowGame())return;
 if(!fleet)fleet=attachKaplanMesh(gl);
 const current=gl.getParameter(gl.VERTEX_ARRAY_BINDING);
 gl.bindVertexArray(fleet.vertexArray);gl.uniform2f(pv,0,0);
 function emit(id,X,Y,rot,t,r){
  let height=grade(X,Y);
  if(!visible(X,Y,height+1.4,r))return;
  let a=Math.cos(rot),b=Math.sin(rot),[count,ptr]=fleet.draw[id];
  gl.uniform4f(tf,a,b,X,Y);
  gl.uniform2f(axl,grade(X+a,Y+b)-height,grade(X-b,Y+a)-height);
  gl.uniform4f(ps,t,id===310?-8:-9,height+.016,0);
  gl.drawElements(gl.TRIANGLES,count,gl.UNSIGNED_INT,ptr)
 }
 emit(310,-32.5,-3.83,Math.PI,0,6.4);
 for(let i=0;i<3;i++)emit(300+i,...pathHorse(i,clock),2.41);
 gl.bindVertexArray(current);
 gl.uniform4f(tf,1,0,0,0);gl.uniform4f(ps,0,0,0,0);
 const line=[[-45,-3.61],[-39,-6.8],[-33,1.3],[-29,-7.4],[-24,9.5],[-17,-12],[6,69],[3,97],[51,-9],[101,-6],[221,-69],[293,-143]];
 for(let j=0;j<line.length;j++){
  let [x0,y0]=line[j],a=j*.34;
  let patrol=j%3===1?1.8*Math.sin(.57*clock+a):0;
  for(let i=0;i<2;i++){
   let u=x0+patrol,v=y0+i*1.05;
   let f=j===11?-10.85:grade(u,v);
   if(!visible(u,v,f+1,2))continue;
   let h=Math.atan2(y-v,x-u);
   let theta=j%3===1?Math.PI*.5*(1-Math.tanh(4*Math.cos(.57*clock+a))):Math.hypot(x-u,y-v)<3?h:a+i*2.4+.19*Math.sin(.56*clock+i+j);
   squad([0,1,3,0,1,4][(i+j)%6],u,v,f,theta,4.29*patrol+i*2,j%3===1?1:0)
  }
 }
}
function extraPublic(visible,squad){
 if(!nowGame()||!opt.gather)return;
 let t=game.t;
 for(let j=0;j<(opt.quality?128:58);j++){
  let u=Math.min(1,(t+18-(j%33)*2.72)/12),v=Math.min(1,Math.max(0,(t-194-j%26)/15));
  if(u<=0||v>=1)continue;
  let b=2.53*j,at=j%3===0;
  let X=at?2+Math.sin(b)*5.6:-12+Math.cos(b)*13.2,Y=at?40+Math.sin(4.77*j)*44:13.6+Math.sin(b*.91)*3.6;
  let d=24*(1-u+v),a=at?.75:2.84;
  let px=X-d*Math.cos(a),py=Y-d*Math.sin(a),walking=u<1||v>0;
  let D=Math.hypot(px-x,py-y),push=clamp((1.62-D)/.94);
  if(D>.001&&D<1.62){px+=push*(px-x)/D*.66;py+=push*(py-y)/D*.66}
  let z0=floorAt(px,py,grade(px,py));if(!Number.isFinite(z0))continue;
  if(Math.hypot(x-px,y-py)>(opt.quality?58:34)||!visible(px,py,z0+1,2))continue;
  let angle=walking?a+(v?Math.PI:0):b+.25*Math.sin(clock*.94+b);
  if(!walking&&D<3.1&&j%3!==0){const da=Math.atan2(y-py,x-px)-angle;angle+=Math.atan2(Math.sin(da),Math.cos(da))*.66*clamp((3.1-D)/1.88)}
  squad(10+(j*5+3)%22,px,py,z0,angle,4.24*(v?d:-d)+b,walking?1:0)
 }
}
const netNames=['רפואה','קהילה','סיור','סיוע בדרכים','ליווי','תחבורה'];
function initRadio(){
 if(air)air.reset();
 let rx=document.getElementById('v10Tx');
 if(!rx){
  rx=document.createElement('button');rx.id='v10Tx';rx.dir='rtl';
  rx.style.cssText='position:absolute;bottom:24%;right:2%;max-width:min(360px,54vw);color:#f2f8ff;text-align:right;background:#0b192af2;border:1px solid #40717b;border-radius:12px;padding:9px 13px;z-index:5;pointer-events:auto;font:14px Arial;display:none';
  $('hud').append(rx);
  let logBtn=document.createElement('button');logBtn.textContent='יומן קשר';logBtn.id='rxlog10';$('tools8').append(logBtn);
  logBtn.onclick=rx.onclick=()=>{
   sheet('קשר  /  תמליל המשמרת','<h2>שידורים אחרונים</h2><div id="allRx10"></div><button class="main" id="endRx10">חזרה למשמרת</button>','log');
   for(let m of air.log.slice(-32).reverse()){
    let a=document.createElement('p');a.textContent=m.at+'  ·  '+m.who+'  /  '+m.line;$('allRx10').append(a)
   }
   $('endRx10').onclick=closeRadio
  }
 }
 air=createNet({
  log:game.netLog||(game.netLog=[]),
  show(m){
   rx.style.display=m?'block':'none';if(!m)return;
   rx.replaceChildren();let header=document.createElement('b');header.style.cssText='display:block;color:#80d8c8;font-size:12px;margin-bottom:4px';header.textContent='▮▮▮  '+m.who+'  ·  '+m.at;
   rx.append(header,document.createTextNode(m.line))
  },
  click(on){if(opt.sound)rxClick(soundCtx,master,on)},
  talk(m){
   if(!opt.sound||!read('voice',true))return;
   try{if(window.KaplanAudio?.ready?.())window.KaplanAudio.say(m.line);else webVoice(m)}catch{}
  },
  speaking(){return !!window.speechSynthesis?.speaking},
  stop(){window.speechSynthesis?.cancel?.()}
 })
}
function tx10(who,line,tag='',urgent=0){
 if(!nowGame())return;if(!air)initRadio();
 air.send(who,line,minutes(game.t),tag,urgent)
}
function listen10(){
 if(!nowGame()||document.hidden)return;
 if(air)air.step(performance.now());
 if(!opt.sound||!soundCtx||paused())return;
 let n=Math.floor(clock*4);
 if(n===beatId)return;beatId=n;
 let [a,b]=pathHorse(n%3,clock),dist=Math.hypot(a-x,b-y);
 hoofBeat(soundCtx,master,Math.exp(-dist*.18),Math.sin(Math.atan2(a-x,b-y)-yaw),n%4)
}
function j10Report(e){
 let p=eventPos(e).name;
 let rows={
 family:'סדרן עם ילד ליד מעבר החצייה. האבא מחפש אותו. מי פנוי לעזור?',
 access:'אישה בכיסא גלגלים לא מצליחה לצאת מהרחבה. מבקשת ליווי.',
 faint:'יש פה בחור שמרגיש לא טוב. חברים שלו איתו ומחכים לצוות רפואי.',
 water:'שתי נשים מדווחות על חולשה. המתנדבים ביקשו עזרה.',
 press:'צוות צילום מדווח על דחיפות. אני בודקת אם מישהו נפגע.',
 driver:'נהג ביקש עזרה ליד הרכב שלו. יש דיווח על שמשה שבורה.',
 march:'המארגנים מבקשים לדבר איתך לפני היציאה לצעדה.',
 ramp:'הגיע דיווח על אנשים ליד נתיב נסיעה. עדיין מחכים לאימות.',
 road:'יש דיווח על חסימה. כמה נהגים פונים אלינו במקביל.',
 rumor:'אנשים חוזרים לאחור. שמעו שהעצרת בוטלה. צריך אישור מהמארגנים.',
 queue:'בכניסה לתחנה מצטבר תור. אנשים שואלים איך חוזרים הביתה.',
 north:'כמה משפחות מבקשות לצאת מהצפיפות. יש ויכוח עם נהגים בסמוך.',
 traffic:'התנועה עומדת. אחד הנציגים מבקש לדבר איתנו.',
 injured:'דיווח על אדם שנפל. אזרחים איתו, מבקשים צוות רפואי.',
 last:'המארגנים מתקפלים. יש כאן כמה אנשים שלא מוצאים את החברים שלהם.',
 smoke:'רואים עשן בסביבה. ממתינים לעדכון מהמקום.'
 };
 tx10('יעל · חפ״ק','מפקד, כאן יעל. דיווח מאזור '+p+'. '+(rows[e.id]||cases[e.id][2]+'. מי מקבל?'),'open'+e.id,['injured','faint','smoke','water','road'].includes(e.id)?1:0)
}
}
const payload=install10.toString(),kaplanPatch=payload.slice(payload.indexOf("{")+1,payload.lastIndexOf("}")),horseGLSL=`if(walkPose.y< -7.){
 float k=round(U.x),t=walkPose.x;
 if(walkPose.y< -8.5){
  float bob=.018*sin(t*2.);
  if(k>0.&&k<=4.){
   float u=fract(t*.159154943+(k==1.?.5:k==2.?0.:k==3.?.25:.75));
   float f=clamp((1.114-P.z)/.94,0.,1.);
   float stride=u<.61?.54-u/.61:sin(((u-.61)/.39-.5)*3.14159)*.5+.04;
   float lift=u<.61?0.:sin((u-.61)/.39*3.14159);
   P.x+=stride*.291*f+sin(f*3.14159)*lift*(k>2.?-.125:.131);
   P.z+=.143*lift*f+bob*(1.-f);
  }else{
   if(k==5.){P.x+=.108*(1.45-P.z)*sin(t*.65);P.y+=.163*(1.45-P.z)*sin(t*.72);}
   if(k==6.)P.z+=.055*sin(t+1.)*max(0.,(P.x-.99)*1.75);
   P.z+=k==7.?.027*sin(t*2.):bob;
  }
 }
 P.z+=walkPose.z+dot(P.xy,axisDir);
}else if(walkPose.y<0.){`;
function updateKaplan9(source){
 let code=source;
 function one(needle,replacement){
  const i=code.indexOf(needle);
  if(i<0)throw Error('חסר רכיב בגרסה 9 · '+needle.slice(0,40));
  code=code.slice(0,i)+replacement+code.slice(i+needle.length)
 }
 if(!code.includes("kaplan09.")||code.includes("function j10Report("))throw Error('יש לבחור את גרסת הדפדפן המקורית של גרסה 9');
 one('if(walkPose.y<0.){',horseGLSL);
 one('function step(now){listen();',kaplanPatch+'\nfunction step(now){listen();listen10();');
 one('if(nowGame()&&idx!==4&&g.busyGuard<=g.t)escorts.forEach','extraStreet(visible,tf,pv,ps,axl,squad);extraPublic(visible,squad);if(nowGame()&&idx!==4&&g.busyGuard<=g.t)escorts.forEach');
 one("if(!game.brief)speak(", "initRadio();if(!game.brief)speak(");
 one('speak(eventPos(e).name+". "+c[2])','j10Report(e)');
 one('game.busy[i]=9999;',"game.busy[i]=9999;tx10('מפקד',netNames[i]+', קיבלתם את הפנייה באזור '+eventPos(e).name+'?','cmd'+id+i);tx10(netNames[i], 'קיבלנו, בדרך ל'+eventPos(e).name+'. נעדכן כשנגיע.','ok'+id+i);");
 one("say(msg,1);speak(msg);","say(msg,1);tx10(netNames[q.n],'כאן צוות '+netNames[q.n]+'. הגענו ל'+eventPos(e).name+', בודקים עם האנשים במקום.','on'+e.id+q.n);");
 one('g.log.push({id:e.id,',"tx10(e.crew.length?netNames[e.crew[0].n]:'יעל · חפ״ק',(ok?'עדכון מ':'מפקד, עדכון מ')+eventPos(e).name+'. '+c[ok?5:6],'close'+e.id);g.log.push({id:e.id,");
 let a=code.indexOf('function speak(line){'),b=code.indexOf('function voiceState(){',a);
 if(a<0||b<a)throw Error('ממשק הקשר שונה');
 code=code.slice(0,a)+"function speak(line){tx10(line.includes('מתנדבים')||line.includes('אפשר רגע')?'מיכל':'יעל · חפ״ק',line)}\n"+code.slice(b);
 one("function home(){","function home(){if(air){air.reset();air=null}");
 one('function fixtures(a,b){','function fixtures(a,b){if(a>-36.73&&a< -28.2&&b> -5.36&&b< -2.28)return true;');
 one('return r||roadPath(a,b)',"if(r&&r.some((p,i)=>i&&((Math.max(p[0],r[i-1][0])>-36.73&&Math.min(p[0],r[i-1][0])< -28.2&&Math.max(p[1],r[i-1][1])>-5.36&&Math.min(p[1],r[i-1][1])< -2.28)&&!Number.isFinite(pass(r[i-1],p)))))r=null;return r||roadPath(a,b)");
 one('kaplan09.','kaplan10.');
 one("const ok=window.KaplanAudio?.ready?.();","const ok=window.KaplanAudio?.ready?.()||window.speechSynthesis?.getVoices?.().some(v=>/^(he|iw)(-|$)/i.test(v.lang)&&v.localService);");
 one("function voiceState(){","window.speechSynthesis?.addEventListener?.('voiceschanged',voiceState);function voiceState(){");
 one("float flash=pow(max(0.,sin(tick*3.35)),6.);",`
    vec2 q10=P.xy-vec2(-32.5,-3.83);
    float flash=pow(max(0.,sin(tick*3.35)),6.);
    if(road||T==2.){
      vec2 edge10=max(abs(q10)-vec2(3.68,1.07),vec2(0.));
      col*=1.-.79*exp(-dot(edge10,edge10)*2.98);
      vec2 beam10=vec2(q10.x+6.1,(abs(q10.y)-.9)*2.15);
      col+=vec3(.41,.35,.245)*exp(-dot(beam10,beam10)*.135)*night;
    }
    vec3 blue10=P-vec3(-35.62,-3.83,3.9);
    col+=vec3(.061,.213,.59)*(.17+.83*flash)*exp(-dot(blue10,blue10)*.115)*night;
 `);
 one('</style>',`#v10Tx{line-height:1.34!important}
 @media(orientation:portrait){#v10Tx{bottom:262px!important;max-width:89vw!important}}
 body.shift.right #v10Tx{left:2%;right:auto!important}
 @media(max-height:430px){#v10Tx{bottom:27%!important;max-width:46vw!important;font-size:12px!important;padding:6px 10px!important}}
 </style>`);
 return code.replace('KAPLAN <b>09','KAPLAN <b>10').replace('לילה בקפלן • מפקד האירוע','לילה בקפלן • 10');
}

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
async function prepareGame(f,step){
 must(f.size===15692329||f.size===15689776||f.size===23078384,'בחר את קובץ המקור של קפלן 9 מהקישור בדף.');
 step(0,'קורא את גרסה 9');
 if(f.size===23078384){
  const game=updateKaplan9(await f.text());
  must(game.includes('function j10Report(e)')&&game.includes('const book=\'kaplan10.'));
  return {html:enc(game)}
 }
 let original=new Uint8Array(await f.arrayBuffer());
 if(f.size===15689776){
  let zip=directory(original),apk=zip.find(e=>e.name.endsWith('.apk')&&e.size===15692329);
  must(apk,'לא נמצא קובץ המשחק בארכיון');original=await extract(apk)
 }
 const entries=directory(original);
 let m=entries.find(o=>o.name==='AndroidManifest.xml'),dx=entries.find(o=>o.name==='classes.dex'),h=entries.find(o=>/^assets\/.*\.html?$/i.test(o.name)&&o.size>15500000);
 must(m&&dx&&h,'לא זוהה המשחק בתוך החבילה. ניתן לנסות את קובץ הדפדפן מגרסה 9.');
 step(1,'משלב את השינויים בקוד המשחק');
 const decode=str(await extract(h));
 must(decode.includes('לילה בקפלן')&&decode.includes('function streetCast(')&&decode.includes('kaplan09.')&&decode.includes('KaplanAudio'),'נדרש המשחק המקורי של קפלן 9');
 const html=enc(updateKaplan9(decode));
 try{
  const manifest=identity(await extract(m));
  let items=[],total=0;
  for(const a of entries){
   if(a.name.startsWith("META-INF/")||a.name.endsWith('/'))continue;
   must(!a.name.startsWith('lib/')&&!/^classes\d+\.dex/.test(a.name),'מעטפת המשחק מכילה רכיב נוסף שאינו נתמך');
   const raw=a===m?manifest.out:a===h?html:await extract(a);
   if(a===dx)must(str(raw.subarray(0,4))==='dex\n'&&new TextDecoder().decode(raw).includes("Kaplan"),'לא זוהתה מעטפת קפלן');
   total+=raw.length;items.push({name:a.name,raw})
  }
  step(2,'בונה חבילת בדיקה עם מזהה נפרד');
  const parts=makeZip(items);
  step(3,'יוצר חתימה זמנית ובודק את תוכן החבילה');
  const apk=await signTest(parts),check=directory(apk);
  must(check.length===items.length&&check.every(e=>e.start%4===0&&e.check===crc(e.data))&&identical(check.find(e=>e.name===h.name).data,html));
  return {apk,html,id:manifest.newID}
 }catch(e){return {html,problem:e.message}}
}

async function run(){
 const source=fs.readFileSync(process.argv[2]||'Kaplan-V9.apk');
 const input={size:source.length,text:async()=>source.toString('utf8'),arrayBuffer:async()=>source};
 const res=await prepareGame(input,(i,msg)=>console.log(i+1,msg));
 if(res.apk)fs.writeFileSync('Kaplan-V10-Test.apk',res.apk,{flag:'wx'});
 if(res.problem)console.error(res.problem);
 fs.writeFileSync('Kaplan-Mobile-V10.html',res.html,{flag:'wx'});
 if(res.problem)process.exitCode=1
}
run().catch(e=>{console.error(e.message);process.exitCode=1});

