package il.streets.kaplan;
import android.app.Activity;
import android.os.Bundle;
import android.view.View;
import android.view.WindowManager;
import android.webkit.*;
import java.io.ByteArrayInputStream;
import java.io.IOException;

public final class Main extends Activity {
    private static final String ENTRY = "https://kaplan.invalid/index.html";
    private WebView city;
    private android.speech.tts.TextToSpeech speaker;
    private volatile boolean hasVoice;
    public final class LocalAudio {
        @JavascriptInterface public boolean ready(){return hasVoice;}
        @JavascriptInterface public boolean busy(){return hasVoice && speaker!=null && speaker.isSpeaking();}
        /** what the test page tells about the phone: the beat of the screen, how warm the phone is, whether it saves power */
        @JavascriptInterface public String phone(){
            StringBuilder s=new StringBuilder();
            try { android.view.Display d=getWindowManager().getDefaultDisplay();s.append("screen ").append(Math.round(d.getRefreshRate())).append(" of");for(android.view.Display.Mode m:d.getSupportedModes())if(m.getPhysicalWidth()==d.getMode().getPhysicalWidth())s.append(' ').append(Math.round(m.getRefreshRate())); } catch(Exception ignored){}
            try { android.os.PowerManager p=(android.os.PowerManager)getSystemService(POWER_SERVICE);if(p.isPowerSaveMode())s.append(", saver on");
                s.append(", heat ").append(android.os.PowerManager.class.getMethod("getCurrentThermalStatus").invoke(p));
                s.append(" ").append(android.os.PowerManager.class.getMethod("getThermalHeadroom",int.class).invoke(p,0)); } catch(Exception ignored){}
            return s.toString();
        }
        /** the commander's own voice: is there a speech service on this phone, and begin or end listening */
        @JavascriptInterface public boolean canHear(){try{return android.speech.SpeechRecognizer.isRecognitionAvailable(Main.this);}catch(Exception e){return false;}}
        @JavascriptInterface public void hear(final boolean on){runOnUiThread(new Runnable(){public void run(){listen(on);}});}
        @JavascriptInterface public void hush(){if(speaker!=null)speaker.stop();}
        @JavascriptInterface public void say(String line){tell(line,1f);}
        /** names of the Hebrew voices the phone offers, the most natural first */
        @JavascriptInterface public String voices(){
            StringBuilder names=new StringBuilder();
            for(android.speech.tts.Voice v:hebrew){if(names.length()>0)names.append('|');names.append(v.getName());if(v.isNetworkConnectionRequired()&&!v.getName().contains("network"))names.append("-network");}
            return names.toString();
        }
        /** read a line into a file; the page is told when it can fetch voice/<id>.wav */
        @JavascriptInterface public boolean make(final String line,final String voice,final float pitch,final float rate,final int id){
            if(!hasVoice || line==null || line.length()>220)return false;
            runOnUiThread(new Runnable(){public void run(){
                boolean ok=false;
                try {
                    if(hasVoice && speaker!=null){
                        for(android.speech.tts.Voice v:hebrew)if(v.getName().equals(voice)||(v.getName()+"-network").equals(voice))speaker.setVoice(v);
                        speaker.setPitch(Math.max(.6f,Math.min(1.8f,pitch)));speaker.setSpeechRate(Math.max(.7f,Math.min(1.5f,rate)));
                        ok=speaker.synthesizeToFile(line,null,wav(id),"f"+id)==android.speech.tts.TextToSpeech.SUCCESS;
                    }
                } catch(Exception ignored){}
                if(!ok)made("f"+id,false);
            }});
            return true;
        }
        @JavascriptInterface public void tell(final String line, final float pitch) {
            if(!hasVoice || line==null || line.length()>220)return;
            runOnUiThread(new Runnable(){public void run(){
                if(hasVoice && speaker!=null && city!=null && ENTRY.equals(city.getUrl()) && hasWindowFocus()){
                    speaker.setPitch(Math.max(.6f,Math.min(1.8f,pitch)));speaker.setSpeechRate(1.04f);
                    speaker.speak(line, android.speech.tts.TextToSpeech.QUEUE_ADD,null,"report");
                }
            }});
        }
    }
    private android.speech.SpeechRecognizer ear;
    private void heard(String kind,String json){if(city!=null && ENTRY.equals(city.getUrl()))city.evaluateJavascript("window.kaplanHeard&&kaplanHeard('"+kind+"',"+json+")",null);}
    /** nothing is recorded or kept: the sound goes to the phone's own speech service, and only the words come back */
    private void listen(boolean on){
        try {
            if(!on){if(ear!=null)ear.stopListening();return;}
            if(checkSelfPermission(android.Manifest.permission.RECORD_AUDIO)!=android.content.pm.PackageManager.PERMISSION_GRANTED){requestPermissions(new String[]{android.Manifest.permission.RECORD_AUDIO},7);return;}
            if(ear==null){
                ear=android.speech.SpeechRecognizer.createSpeechRecognizer(this);
                ear.setRecognitionListener(new android.speech.RecognitionListener(){
                    public void onReadyForSpeech(Bundle b){} public void onBeginningOfSpeech(){} public void onRmsChanged(float v){} public void onBufferReceived(byte[] b){} public void onEndOfSpeech(){} public void onEvent(int k,Bundle b){}
                    public void onError(int code){heard("error",code==android.speech.SpeechRecognizer.ERROR_NETWORK||code==android.speech.SpeechRecognizer.ERROR_NETWORK_TIMEOUT||code==android.speech.SpeechRecognizer.ERROR_SERVER?"'\u05d0\u05d9\u05df \u05d7\u05d9\u05d1\u05d5\u05e8 \u05dc\u05e9\u05d9\u05e8\u05d5\u05ea \u05d4\u05d3\u05d9\u05d1\u05d5\u05e8'":"null");}
                    public void onPartialResults(Bundle b){java.util.ArrayList<String> l=b.getStringArrayList(android.speech.SpeechRecognizer.RESULTS_RECOGNITION);if(l!=null && !l.isEmpty())heard("part",org.json.JSONObject.quote(l.get(0)));}
                    public void onResults(Bundle b){java.util.ArrayList<String> l=b.getStringArrayList(android.speech.SpeechRecognizer.RESULTS_RECOGNITION);heard("final",new org.json.JSONArray(l==null?new java.util.ArrayList<String>():l).toString());}
                });
            }
            android.content.Intent i=new android.content.Intent(android.speech.RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
            i.putExtra(android.speech.RecognizerIntent.EXTRA_LANGUAGE_MODEL,android.speech.RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
            i.putExtra(android.speech.RecognizerIntent.EXTRA_LANGUAGE,"he-IL");i.putExtra(android.speech.RecognizerIntent.EXTRA_LANGUAGE_PREFERENCE,"he-IL");
            i.putExtra(android.speech.RecognizerIntent.EXTRA_PARTIAL_RESULTS,true);i.putExtra(android.speech.RecognizerIntent.EXTRA_MAX_RESULTS,5);
            i.putExtra(android.speech.RecognizerIntent.EXTRA_CALLING_PACKAGE,getPackageName());ear.startListening(i);
        } catch(Exception e){heard("denied","null");}
    }
    @Override public void onRequestPermissionsResult(int code,String[] names,int[] results){
        if(code==7)heard(results.length>0 && results[0]==android.content.pm.PackageManager.PERMISSION_GRANTED?"allowed":"denied","null");immersive();
    }
    private final java.util.ArrayList<android.speech.tts.Voice> hebrew=new java.util.ArrayList<>();
    private java.io.File wav(int id){java.io.File d=new java.io.File(getCacheDir(),"voice");d.mkdirs();return new java.io.File(d,id+".wav");}
    private void made(final String key,final boolean ok){
        if(key==null || !key.startsWith("f"))return;
        runOnUiThread(new Runnable(){public void run(){if(city!=null)city.evaluateJavascript("window.kaplanVoice&&kaplanVoice("+Integer.parseInt(key.substring(1))+","+ok+")",null);}});
    }
    private void startSpeech(){
        java.io.File[] old=new java.io.File(getCacheDir(),"voice").listFiles();if(old!=null)for(java.io.File f:old)f.delete();
        try {
            speaker=new android.speech.tts.TextToSpeech(this,new android.speech.tts.TextToSpeech.OnInitListener(){ public void onInit(int status){
                if(status!=android.speech.tts.TextToSpeech.SUCCESS || speaker==null)return;
                try {
                    for(android.speech.tts.Voice v:speaker.getVoices()){
                        String lang=v.getLocale().getLanguage();
                        if(("he".equals(lang)||"iw".equals(lang))
                            && (v.isNetworkConnectionRequired() || !v.getFeatures().contains("notInstalled")) && speaker.setVoice(v)==0)hebrew.add(v);
                    }
                    // the most natural voices first; the ones that live on the phone stay as a spare for when there is no connection
                    java.util.Collections.sort(hebrew,new java.util.Comparator<android.speech.tts.Voice>(){public int compare(android.speech.tts.Voice a,android.speech.tts.Voice b){return b.getQuality()-a.getQuality();}});
                    for(android.speech.tts.Voice v:hebrew)if(!v.isNetworkConnectionRequired()){speaker.setVoice(v);break;}
                    speaker.setSpeechRate(1.06f);
                    speaker.setOnUtteranceProgressListener(new android.speech.tts.UtteranceProgressListener(){
                        @Override public void onStart(String key){}
                        @Override public void onDone(String key){made(key,true);}
                        @Override public void onError(String key){made(key,false);}
                        @Override public void onStop(String key,boolean interrupted){made(key,false);}
                    });
                    hasVoice=!hebrew.isEmpty();
                } catch(Exception ignored){}
            }});
            city.addJavascriptInterface(new LocalAudio(),"KaplanAudio");
        }catch(Exception ignored){}
    }
    /** the fastest beat of the screen: the game then has more moments to choose from, and a late picture is less late */
    private void quick(){
        try {
            android.view.Display d=getWindowManager().getDefaultDisplay();android.view.Display.Mode now=d.getMode(),best=now;
            for(android.view.Display.Mode m:d.getSupportedModes())if(m.getPhysicalWidth()==now.getPhysicalWidth() && m.getPhysicalHeight()==now.getPhysicalHeight() && m.getRefreshRate()>best.getRefreshRate() && m.getRefreshRate()<121f)best=m;
            WindowManager.LayoutParams l=getWindow().getAttributes();l.preferredDisplayModeId=best.getModeId();getWindow().setAttributes(l);
            View.class.getMethod("setRequestedFrameRate",float.class).invoke(city,best.getRefreshRate());      // Android 15 and later slow the screen down for windows that ask for nothing
        } catch(Throwable ignored){}
    }
    private void immersive() {
        getWindow().getDecorView().setSystemUiVisibility(
          View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_FULLSCREEN |
          View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_STABLE);
    }
    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        city = new WebView(this);
        city.setBackgroundColor(0xff0b1b29);
        city.setOverScrollMode(View.OVER_SCROLL_NEVER);
        WebSettings prefs = city.getSettings();
        prefs.setJavaScriptEnabled(true);
        prefs.setDomStorageEnabled(true);
        prefs.setAllowFileAccess(false);
        prefs.setAllowContentAccess(false);
        prefs.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        prefs.setCacheMode(WebSettings.LOAD_NO_CACHE);
        prefs.setTextZoom(100);
        prefs.setSupportZoom(false);
        city.setWebViewClient(new WebViewClient(){
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest req) {
                return !ENTRY.equals(req.getUrl().toString());
            }
            @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest req) {
                if(ENTRY.equals(req.getUrl().toString())) {
                    try { return new WebResourceResponse("text/html","UTF-8",getAssets().open("index.html")); }
                    catch(IOException ex) { throw new IllegalStateException(ex); }
                }
                String path=req.getUrl().getPath();
                if("kaplan.invalid".equals(req.getUrl().getHost()) && path!=null && path.matches("/voice/\\d{1,9}\\.wav")){
                    java.io.File f=wav(Integer.parseInt(path.substring(7,path.length()-4)));
                    try { java.io.InputStream in=new java.io.FileInputStream(f);f.delete();return new WebResourceResponse("audio/wav",null,in); }
                    catch(IOException ignored){}
                }
                return new WebResourceResponse("text/plain","UTF-8",new ByteArrayInputStream(new byte[0]));
            }
        });
        startSpeech();setContentView(city);quick();
        immersive();
        city.loadUrl(ENTRY);
    }
    @Override public void onWindowFocusChanged(boolean focused) { super.onWindowFocusChanged(focused); if(focused) immersive(); }
    @Override protected void onPause(){if(ear!=null)ear.cancel();if(speaker!=null)speaker.stop();city.onPause();super.onPause();}
    @Override protected void onResume(){super.onResume();if(city!=null)city.onResume();}
    @Override protected void onDestroy(){hasVoice=false;if(ear!=null){ear.destroy();ear=null;}if(speaker!=null){speaker.shutdown();speaker=null;}if(city!=null){city.destroy();city=null;}super.onDestroy();}
    @Override public void onBackPressed(){
        city.evaluateJavascript("(function(){return !!(window.androidBack&&window.androidBack());})()", new ValueCallback<String>(){public void onReceiveValue(String result){if(!"true".equals(result))finish();}});
    }
}
