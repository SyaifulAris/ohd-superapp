package com.syaifularis.ohdsuperapp;

import android.Manifest;
import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.ContentValues;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.hardware.Sensor;
import android.hardware.SensorEvent;
import android.hardware.SensorEventListener;
import android.hardware.SensorManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.print.PrintAttributes;
import android.print.PrintManager;
import android.provider.MediaStore;
import android.util.Base64;
import android.webkit.GeolocationPermissions;
import android.webkit.JavascriptInterface;
import android.webkit.PermissionRequest;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;
import androidx.core.content.FileProvider;
import androidx.webkit.WebViewAssetLoader;
import java.io.File;
import java.io.FileOutputStream;
import java.io.OutputStream;
import java.util.ArrayList;
import java.util.List;

public class MainActivity extends Activity implements SensorEventListener {
    private static final String HOST = "appassets.androidplatform.net", HOME = "https://" + HOST + "/www/index.html";
    private WebView web, printer;
    private ValueCallback<Uri[]> chooser;
    private PermissionRequest media;
    private GeolocationPermissions.Callback geo;
    private String geoOrigin;
    private SensorManager sensors;
    private boolean luxOn;

    @SuppressLint("SetJavaScriptEnabled")
    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        sensors = (SensorManager) getSystemService(Context.SENSOR_SERVICE);
        final WebViewAssetLoader loader = new WebViewAssetLoader.Builder().addPathHandler("/", new WebViewAssetLoader.AssetsPathHandler(this)).build();
        web = new WebView(this);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true); s.setGeolocationEnabled(true);
        s.setAllowFileAccess(false); s.setAllowContentAccess(false); s.setMediaPlaybackRequiresUserGesture(false);
        web.addJavascriptInterface(new Bridge(), "OHDNative");
        web.setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) { return loader.shouldInterceptRequest(r.getUrl()); }
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                Uri u = r.getUrl();
                if (HOST.equals(u.getHost())) return false;
                if ("https".equals(u.getScheme()) || "tel".equals(u.getScheme()) || "mailto".equals(u.getScheme())) try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (Exception ignored) { }
                return true;
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override public void onPermissionRequest(final PermissionRequest r) {
                runOnUiThread(() -> {
                    if (!HOST.equals(r.getOrigin().getHost())) { r.deny(); return; }
                    List<String> need = new ArrayList<>();
                    for (String x : r.getResources()) {
                        if (PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(x) && !has(Manifest.permission.RECORD_AUDIO)) need.add(Manifest.permission.RECORD_AUDIO);
                        if (PermissionRequest.RESOURCE_VIDEO_CAPTURE.equals(x) && !has(Manifest.permission.CAMERA)) need.add(Manifest.permission.CAMERA);
                    }
                    if (need.isEmpty()) grant(r); else { media = r; requestPermissions(need.toArray(new String[0]), 1); }
                });
            }
            @Override public void onGeolocationPermissionsShowPrompt(String origin, GeolocationPermissions.Callback cb) {
                if (has(Manifest.permission.ACCESS_COARSE_LOCATION)) cb.invoke(origin, true, false);
                else { geo = cb; geoOrigin = origin; requestPermissions(new String[]{Manifest.permission.ACCESS_COARSE_LOCATION, Manifest.permission.ACCESS_FINE_LOCATION}, 2); }
            }
            @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
                if (chooser != null) chooser.onReceiveValue(null);
                chooser = cb;
                try { startActivityForResult(new Intent(Intent.ACTION_GET_CONTENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*"), 3); return true; }
                catch (Exception e) { chooser = null; return false; }
            }
        });
        setContentView(web);
        if (state == null || web.restoreState(state) == null) web.loadUrl(HOME);
    }

    private boolean has(String p) { return checkSelfPermission(p) == PackageManager.PERMISSION_GRANTED; }
    private void grant(PermissionRequest r) {
        List<String> ok = new ArrayList<>();
        for (String x : r.getResources()) {
            if (PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(x) && has(Manifest.permission.RECORD_AUDIO)) ok.add(x);
            if (PermissionRequest.RESOURCE_VIDEO_CAPTURE.equals(x) && has(Manifest.permission.CAMERA)) ok.add(x);
        }
        if (ok.isEmpty()) r.deny(); else r.grant(ok.toArray(new String[0]));
    }
    @Override public void onRequestPermissionsResult(int code, String[] p, int[] g) {
        if (code == 1 && media != null) { grant(media); media = null; }
        if (code == 2 && geo != null) { geo.invoke(geoOrigin, has(Manifest.permission.ACCESS_COARSE_LOCATION), false); geo = null; }
    }
    @Override protected void onActivityResult(int code, int res, Intent d) {
        if (code == 3 && chooser != null) { chooser.onReceiveValue(res == RESULT_OK && d != null && d.getData() != null ? new Uri[]{d.getData()} : null); chooser = null; }
    }
    @Override protected void onSaveInstanceState(Bundle b) { super.onSaveInstanceState(b); web.saveState(b); }
    @SuppressWarnings("deprecation")
    @Override public void onBackPressed() { web.evaluateJavascript("window.__ohdBack?window.__ohdBack():false", v -> { if (!"true".equals(v)) finish(); }); }

    @Override protected void onResume() { super.onResume(); if (luxOn) listen(); }
    @Override protected void onPause() { super.onPause(); sensors.unregisterListener(this); }
    @Override protected void onDestroy() { web.destroy(); super.onDestroy(); }
    private void listen() { Sensor l = sensors.getDefaultSensor(Sensor.TYPE_LIGHT); if (l != null) sensors.registerListener(this, l, SensorManager.SENSOR_DELAY_UI); }
    @Override public void onSensorChanged(SensorEvent e) { web.evaluateJavascript("window.__ohdLux&&window.__ohdLux(" + Math.max(0f, e.values[0]) + ")", null); }
    @Override public void onAccuracyChanged(Sensor s, int a) { }

    private void say(final String m) { runOnUiThread(() -> Toast.makeText(this, m, Toast.LENGTH_LONG).show()); }

    private class Bridge {
        @JavascriptInterface public boolean hasLux() { return sensors.getDefaultSensor(Sensor.TYPE_LIGHT) != null; }
        @JavascriptInterface public void startLux() { runOnUiThread(() -> { luxOn = true; listen(); }); }
        @JavascriptInterface public void stopLux() { runOnUiThread(() -> { luxOn = false; sensors.unregisterListener(MainActivity.this); }); }
        @JavascriptInterface public void share(String title, String text) {
            runOnUiThread(() -> startActivity(Intent.createChooser(new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_SUBJECT, title).putExtra(Intent.EXTRA_TEXT, text), title)));
        }
        /* target: whatsapp | email | any. PDF dilampirkan melalui FileProvider. */
        @JavascriptInterface public void sendFile(String target, String name, String data, String subject, String text, String email) {
            try {
                File dir = new File(getCacheDir(), "share");
                dir.mkdirs();
                File[] old = dir.listFiles();
                if (old != null) for (File x : old) x.delete();
                File f = new File(dir, name.replaceAll("[^A-Za-z0-9._-]", "_"));
                try (OutputStream o = new FileOutputStream(f)) { o.write(Base64.decode(data, Base64.DEFAULT)); }
                Uri u = FileProvider.getUriForFile(MainActivity.this, getPackageName() + ".files", f);
                Intent i = new Intent(Intent.ACTION_SEND).setType("application/pdf").putExtra(Intent.EXTRA_STREAM, u).putExtra(Intent.EXTRA_SUBJECT, subject).putExtra(Intent.EXTRA_TEXT, text).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                i.setClipData(ClipData.newRawUri(name, u));
                if ("email".equals(target)) {
                    if (!email.isEmpty()) i.putExtra(Intent.EXTRA_EMAIL, new String[]{email});
                    i.setSelector(new Intent(Intent.ACTION_SENDTO, Uri.parse("mailto:")));
                }
                runOnUiThread(() -> {
                    if ("whatsapp".equals(target)) for (String p : new String[]{"com.whatsapp", "com.whatsapp.w4b"}) try { startActivity(new Intent(i).setPackage(p)); return; } catch (ActivityNotFoundException ignored) { }
                    if ("email".equals(target)) try { startActivity(i); return; } catch (ActivityNotFoundException e) { i.setSelector(null); }
                    startActivity(Intent.createChooser(i, subject));
                });
            } catch (Exception e) { say("Gagal hantar / Could not send"); }
        }
        @JavascriptInterface public void saveFile(String name, String mime, String data) {
            try {
                byte[] b = Base64.decode(data, Base64.DEFAULT);
                name = name.replaceAll("[^A-Za-z0-9._-]", "_");
                if (Build.VERSION.SDK_INT >= 29) {
                    ContentValues v = new ContentValues();
                    v.put(MediaStore.Downloads.DISPLAY_NAME, name); v.put(MediaStore.Downloads.MIME_TYPE, mime);
                    Uri u = getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, v);
                    try (OutputStream o = getContentResolver().openOutputStream(u)) { o.write(b); }
                    say("Muat turun: " + name);
                } else {
                    File f = new File(getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS), name);
                    try (OutputStream o = new FileOutputStream(f)) { o.write(b); }
                    say(f.getAbsolutePath());
                }
            } catch (Exception e) { say("Gagal simpan / Save failed"); }
        }
        @JavascriptInterface public void printHtml(final String title, final String html) {
            runOnUiThread(() -> {
                printer = new WebView(MainActivity.this);   // tanpa JavaScript
                printer.setWebViewClient(new WebViewClient() {
                    @Override public void onPageFinished(WebView v, String u) {
                        ((PrintManager) getSystemService(PRINT_SERVICE)).print(title, v.createPrintDocumentAdapter(title), new PrintAttributes.Builder().setMediaSize(PrintAttributes.MediaSize.ISO_A4).build());
                    }
                });
                printer.loadDataWithBaseURL(null, html, "text/html", "utf-8", null);
            });
        }
    }
}
