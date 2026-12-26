// The same game in a browser: on a computer the mouse looks and the keys walk; on a phone the picture fills the screen; nowhere does the screen go dark.
const inApp=!!window.KaplanAudio,computer=!inApp&&matchMedia('(hover:hover) and (pointer:fine)').matches,alone=()=>matchMedia('(display-mode:standalone),(display-mode:fullscreen)').matches||navigator.standalone===true;
const canFull=()=>!inApp&&!alone()&&!!(document.fullscreenEnabled&&document.documentElement.requestFullscreen);
async function goFull(){if(inApp)return;try{if(canFull()&&!document.fullscreenElement)await document.documentElement.requestFullscreen({navigationUI:'hide'});await screen.orientation?.lock?.('landscape')}catch{}}
// the game is played sideways. Held upright it waits behind a page that asks to turn the phone, and turns the picture itself where the browser lets it
{const held=matchMedia('(orientation:portrait) and (pointer:coarse)'),turnEl=$('turn'),b=turnEl.querySelector('button'),look_=()=>{document.body.classList.toggle('upright',held.matches);reset();dirty=true};held.addEventListener('change',look_);look_();b.hidden=!screen.orientation?.lock||!(canFull()||alone());b.onclick=()=>goFull()}
let awake=null;
async function stayAwake(){if(inApp||document.hidden||awake&&!awake.released)return;try{awake=await navigator.wakeLock?.request('screen')}catch{}}
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&mode!=='home')stayAwake()});
for(const id of ['start','hard','tour'])$(id).addEventListener('click',()=>{stayAwake();if(!computer)goFull();else keysShow(13000)});
// ---- the mouse is caught by the street and let go by a page, the tablet or the radio
const mouse11={want:false,refused:false,aim:0};const caught=()=>document.pointerLockElement===cv,streetOn=()=>(mode==='play'||mode==='tour')&&!tablet.up&&!handset.open&&!(horn11.open&&!micEl.hidden)&&!paused()&&!ride;
function grab(){if(!computer||mouse11.refused||caught()||!streetOn())return;try{const p=cv.requestPointerLock();p?.catch?.(e=>{if(e.name!=='SecurityError'&&e.name!=='AbortError')mouse11.refused=true})}catch{mouse11.refused=true}}
document.addEventListener('pointerlockchange',()=>{const on=caught();mouse11.want=on||mouse11.want&&!streetOn();document.body.classList.toggle('caught',on);touch11.tap=null;look=null;if(!on)k={}});
document.addEventListener('pointerlockerror',()=>{mouse11.fails=(mouse11.fails||0)+1;if(mouse11.fails>1)mouse11.refused=true});
if(computer){
 document.body.classList.add('desk');
 cv.addEventListener('mousemove',e=>{if(!caught())return;const s=(opt.reverseLook?-1:1)*.0021*zoomNow();yaw+=clamp(e.movementX,-220,220)*s;pitch=clamp(pitch-clamp(e.movementY,-220,220)*s,-1.2,1.3);dirty=true});
 cv.addEventListener('mousedown',e=>{if(!caught()){if(e.button===0&&streetOn()&&!mouse11.refused){touch11.tap=null;grab()}return}if(e.button===2)scope(!scope11);else if(e.button===0)touchWorld(innerWidth/2,innerHeight/2)});
 cv.addEventListener('contextmenu',e=>e.preventDefault());
 cv.addEventListener('wheel',e=>{if(streetOn()&&nowGame()&&(e.deltaY<0)!==scope11)scope(e.deltaY<0)},{passive:true});
}
// ---- keys that answer, choose and open. They go before the walking keys
const keysEl=document.createElement('div');keysEl.id='keys';keysEl.innerHTML=[['W A S D','הליכה'],['Shift','ריצה'],['עכבר','מבט'],['E','לדבר עם מי שמולך'],['1–4','לענות'],['M','טאבלט'],['R','קשר'],['G','מגפון'],['B','משקפת'],['F','מסך מלא'],['H','המקשים']].map(([a,b])=>`<span><kbd>${a}</kbd>${b}</span>`).join('');document.body.append(keysEl);
const aimEl=document.createElement('div');aimEl.id='aim';document.body.append(aimEl);
let keysTimer=0;function keysShow(ms){keysEl.classList.add('on');clearTimeout(keysTimer);keysTimer=setTimeout(()=>keysEl.classList.remove('on'),ms)}
window.addEventListener('keydown',e=>{
 if(inApp||e.repeat||e.ctrlKey||e.metaKey||e.altKey)return;const n=['Digit1','Digit2','Digit3','Digit4','Digit5'].indexOf(e.code),eat=()=>{e.preventDefault();e.stopImmediatePropagation()};
 if(e.code==='KeyF'){eat();if(canFull()||document.fullscreenElement)toggleFull();return}
 if(e.code==='KeyH'){eat();keysEl.classList.contains('on')?keysEl.classList.remove('on'):keysShow(9000);return}
 if(paused()||mode==='home')return;
 if(horn11.open){if(n>=0){eat();$('mic').querySelectorAll('.lines button')[n]?.click()}return}
 if(handset.open){if(n>=0){eat();$('mic').querySelectorAll('.lines button')[n]?.click()}else if(['ArrowLeft','ArrowRight','KeyQ','KeyE'].includes(e.code)){eat();const d=['ArrowLeft','KeyE'].includes(e.code)?1:-1;handset.turn((handset.ch+d+CHANNELS.length)%CHANNELS.length)}return}
 if(tablet.up){const l=[...document.querySelectorAll('#card [data-ask],#card [data-open]')];if(n>=0){eat();if(l.length)l[n]?.click();else document.querySelectorAll('#tabDock button')[n]?.click()}else if(e.code==='Enter'){eat();document.querySelector('#card [data-do=send]:not([disabled])')?.click()}return}
 if(e.code==='KeyE'||e.code==='Enter'&&caught()){eat();touchWorld(innerWidth/2,innerHeight/2)}
},true);
// a caught mouse is given back when something needs a finger, and caught again when you are back in the street
function deskStep(now){
 if(!computer)return;const on=caught();if(on&&!streetOn()){mouse11.want=true;document.exitPointerLock();return}
 if(!on&&mouse11.want&&streetOn()&&document.hasFocus()){mouse11.want=false;grab()}
 if(on&&now-mouse11.aim>140){mouse11.aim=now;const p=!scope11&&night>.3&&crowd?.touch([x,y,z],castRay(innerWidth/2,innerHeight/2),9);aimEl.className=p?bodyTeam.has(p.i)?'cop':'man':''}
}
// one more button on the opening page: the whole screen; and where the browser offers it, a place among the apps
if(canFull()){const b=document.createElement('button');b.id='full';b.textContent='מסך מלא';b.onclick=()=>toggleFull();document.querySelector('#home .links').append(b)}
let putIn=null;window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();putIn=e;if($('put'))return;const b=document.createElement('button');b.id='put';b.textContent='התקנה במסך הבית';b.onclick=async()=>{try{await putIn.prompt()}catch{}b.remove()};document.querySelector('#home .links').append(b)});
// the hints speak of keys to whoever has them
if(computer)tablet.teach({raise:'M מרים את הטאבלט',walk:'WASD הולכים · לחיצה על הרחוב תופסת את העכבר למבט',radio:'R פותח את מכשיר הקשר. אפשר גם להחזיק V ולדבר בקול שלך',team:'להסתכל על שוטר וללחוץ E. הצוות שלו מחכה לפקודה',zoom:'B או גלגלת העכבר מרימים את המשקפת. לחיצה על אדם מסמנת אותו'});
