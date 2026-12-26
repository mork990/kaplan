function speak(line){tx10('יעל · חפ״ק',line)}
window.speechSynthesis?.addEventListener?.('voiceschanged',voiceState);function voiceState(){
 const ok=window.KaplanAudio?.ready?.()||webVoices().length>0;
 $('voice').textContent='הקראה בעברית · '+(ok?(read('voice',true)?'פעילה':'כבויה'):'אין קול עברי במכשיר');
 $('voice').disabled=!ok;$('netvoice').textContent='קולות · '+(opt.netVoice===false?'רק מהמכשיר':'טבעיים, דרך הרשת');
}
$('netvoice').onclick=()=>{opt.netVoice=opt.netVoice===false;options();phone.names=null;phone.her=[];phone.him=[];phone.made.clear();voiceState();meetVoices().catch(()=>{})};
$('voice').onclick=()=>{write('voice',!read('voice',true));voiceState()};
