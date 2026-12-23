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
        @JavascriptInterface public void say(String line) {
            if(!hasVoice || line==null || line.length()>150)return;
            runOnUiThread(new Runnable(){public void run(){
                if(hasVoice && speaker!=null && city!=null && ENTRY.equals(city.getUrl()) && hasWindowFocus()){
                    speaker.speak(line, android.speech.tts.TextToSpeech.QUEUE_FLUSH,null,"report");
                }
            }});
        }
    }
    private void startSpeech(){
        try {
            speaker=new android.speech.tts.TextToSpeech(this,new android.speech.tts.TextToSpeech.OnInitListener(){ public void onInit(int status){
                if(status!=android.speech.tts.TextToSpeech.SUCCESS || speaker==null)return;
                try {
                    for(android.speech.tts.Voice v:speaker.getVoices()){
                        String lang=v.getLocale().getLanguage();
                        if(("he".equals(lang)||"iw".equals(lang))&&!v.isNetworkConnectionRequired()
                            && !v.getFeatures().contains("notInstalled") && speaker.setVoice(v)==0){
                            speaker.setSpeechRate(1.04f);hasVoice=true;break;
                        }
                    }
                } catch(Exception ignored){}
            }});
            city.addJavascriptInterface(new LocalAudio(),"KaplanAudio");
        }catch(Exception ignored){}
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
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest req) {
                return !ENTRY.equals(req.getUrl().toString());
            }
            @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest req) {
                if(ENTRY.equals(req.getUrl().toString())) {
                    try { return new WebResourceResponse("text/html","UTF-8",getAssets().open("index.html")); }
                    catch(IOException ex) { throw new IllegalStateException(ex); }
                }
                return new WebResourceResponse("text/plain","UTF-8",new ByteArrayInputStream(new byte[0]));
            }
        });
        startSpeech();setContentView(city);
        immersive();
        city.loadUrl(ENTRY);
    }
    @Override public void onWindowFocusChanged(boolean focused) { super.onWindowFocusChanged(focused); if(focused) immersive(); }
    @Override protected void onPause(){if(speaker!=null)speaker.stop();city.onPause();super.onPause();}
    @Override protected void onResume(){super.onResume();if(city!=null)city.onResume();}
    @Override protected void onDestroy(){hasVoice=false;if(speaker!=null){speaker.shutdown();speaker=null;}if(city!=null){city.destroy();city=null;}super.onDestroy();}
    @Override public void onBackPressed(){
        city.evaluateJavascript("(function(){if(window.androidBack&&window.androidBack())return true;var m=document.querySelector('dialog[open]'); if(m){m.close();return true;}var b=document.getElementById('mapmode');if(b&&b.style.display==='grid'){b.click();return true;}return false;})()", new ValueCallback<String>(){public void onReceiveValue(String result){if(!"true".equals(result))finish();}});
    }
}
