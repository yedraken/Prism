package app.prism.study;

import android.Manifest;
import android.app.Activity;
import android.app.NotificationManager;
import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.SharedPreferences;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyProperties;
import android.speech.RecognitionListener;
import android.speech.RecognizerIntent;
import android.speech.SpeechRecognizer;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import android.util.Base64;
import android.view.WindowInsets;
import android.view.WindowManager;
import android.view.WindowInsetsController;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.Toast;

import androidx.webkit.WebViewAssetLoader;
import androidx.webkit.WebViewCompat;
import androidx.webkit.WebViewFeature;
import androidx.webkit.JavaScriptReplyProxy;
import java.util.Collections;

import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.io.Reader;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.security.KeyStore;
import java.util.ArrayList;
import java.util.Iterator;
import java.util.Locale;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

import javax.crypto.Cipher;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;

/** Hosts the PRISM web app and gives it the Android features a WebView lacks. */
public class MainActivity extends Activity {
    private static final String HOME = "https://appassets.androidplatform.net/assets/index.html";
    private static final String APP_HOST = "appassets.androidplatform.net";
    private static final int PICK_SYNC = 42;
    private JavaScriptReplyProxy pendingLink;
    private static final int PICK_FILES = 1;
    private static final int SAVE_FILE = 2;
    private static final int MIC_PERMISSION = 3;
    private static final int DAILY_PERMISSION = 21;
    private static final int MAX_BODY = 12 * 1024 * 1024;
    private static final String KEY_ALIAS = "prism_api_keys";

    private final ExecutorService pool = Executors.newCachedThreadPool();
    /* AI requests still running, so the page can cancel one. */
    private final ConcurrentHashMap<String, HttpURLConnection> liveAI = new ConcurrentHashMap<>();
    private final Set<String> cancelledAI = ConcurrentHashMap.newKeySet();
    private FrameLayout root;
    private WebView web;
    private boolean pageReady;
    private String[] pendingShare;
    private ValueCallback<Uri[]> fileCallback;
    private String pendingSave;
    private String pendingDaily;
    private TextToSpeech tts;
    private boolean ttsReady;
    private SpeechRecognizer recognizer;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        root = new FrameLayout(this);
        web = new WebView(this);
        root.addView(web, new FrameLayout.LayoutParams(-1, -1));
        setContentView(root);
        applyInsets();
        setUpWebView();
        tts = new TextToSpeech(this, status -> {
            ttsReady = status == TextToSpeech.SUCCESS;
            if (ttsReady) tts.setLanguage(Locale.getDefault());
        });
        tts.setOnUtteranceProgressListener(new UtteranceProgressListener() {
            @Override public void onStart(String id) { }
            @Override public void onDone(String id) { js("window.__prismSpoke&&window.__prismSpoke()"); }
            @Override public void onError(String id) { js("window.__prismSpoke&&window.__prismSpoke()"); }
        });
        readShare(getIntent());
        readDaily(getIntent());
        if (state == null) web.loadUrl(HOME); else web.restoreState(state);
    }

    @Override
    protected void onSaveInstanceState(Bundle out) {
        super.onSaveInstanceState(out);
        web.saveState(out);
    }

    /* Keeps content clear of the status bar, navigation bar, camera cut-out and keyboard. */
    private void applyInsets() {
        if (Build.VERSION.SDK_INT >= 30) {
            getWindow().setDecorFitsSystemWindows(false);
            root.setOnApplyWindowInsetsListener((view, insets) -> {
                android.graphics.Insets i = insets.getInsets(WindowInsets.Type.systemBars()
                        | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                view.setPadding(i.left, i.top, i.right, i.bottom);
                return WindowInsets.CONSUMED;
            });
        }
    }

    private void setUpWebView() {
        final WebViewAssetLoader loader = new WebViewAssetLoader.Builder()
                .addPathHandler("/assets/", new WebViewAssetLoader.AssetsPathHandler(this))
                .build();
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(true);
        s.setSupportZoom(false);
        s.setSupportMultipleWindows(false);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_COMPATIBILITY_MODE);
        web.addJavascriptInterface(new Bridge(), "PrismNative");
        if (WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER)) {
            WebViewCompat.addWebMessageListener(web, "PrismDrive",
                    Collections.singleton("https://" + APP_HOST), (view, message, origin, main, reply) -> {
                if (!main || !HOME.equals(view.getUrl())) return;
                handleDrive(message.getData(), reply);
            });
        }
        web.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                return loader.shouldInterceptRequest(request.getUrl());
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri url = request.getUrl();
                if (APP_HOST.equals(url.getHost())) return false;
                try {
                    startActivity(new Intent(Intent.ACTION_VIEW, url));
                } catch (ActivityNotFoundException e) {
                    Toast.makeText(MainActivity.this, "No app can open that link", Toast.LENGTH_SHORT).show();
                }
                return true;
            }

            @Override
            public void onPageFinished(WebView view, String url) {
                pageReady = true;
                deliverShare();
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
                if (fileCallback != null) fileCallback.onReceiveValue(null);
                fileCallback = callback;
                Intent pick = new Intent(Intent.ACTION_GET_CONTENT);
                pick.addCategory(Intent.CATEGORY_OPENABLE);
                pick.setType("*/*");
                if (params.getMode() == FileChooserParams.MODE_OPEN_MULTIPLE) {
                    pick.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true);
                }
                try {
                    startActivityForResult(Intent.createChooser(pick, "Choose a file"), PICK_FILES);
                } catch (ActivityNotFoundException e) {
                    fileCallback = null;
                    return false;
                }
                return true;
            }
        });
    }

    /* Runs JavaScript on the page from any thread. */
    private void js(String code) {
        runOnUiThread(() -> web.evaluateJavascript(code, null));
    }

    @Override
    public void onBackPressed() {
        web.evaluateJavascript("window.__prismBack?window.__prismBack():false", result -> {
            if (!"true".equals(result)) moveTaskToBack(true);
        });
    }

    /* Sharing text to PRISM from another app. */
    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        readShare(intent);
        readDaily(intent);
        deliverShare();
    }

    /* Opened from the daily reminder or the widget. Reopening PRISM from the recent apps list doesn't count. */
    private void readDaily(Intent intent) {
        if (intent != null && Daily.OPEN.equals(intent.getAction())
                && (intent.getFlags() & Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY) == 0)
            pendingDaily = String.valueOf(intent.getStringExtra(Daily.TEXT));
    }

    private void readShare(Intent intent) {
        if (intent != null && Intent.ACTION_SEND.equals(intent.getAction())) {
            String text = intent.getStringExtra(Intent.EXTRA_TEXT);
            if (text != null) {
                String subject = intent.getStringExtra(Intent.EXTRA_SUBJECT);
                pendingShare = new String[] { text, subject == null ? "" : subject };
            }
        }
    }

    private void deliverShare() {
        if (pageReady && pendingDaily != null) {
            js("window.__prismDaily&&window.__prismDaily(" + JSONObject.quote(pendingDaily) + ")");
            pendingDaily = null;
        }
        if (!pageReady || pendingShare == null) return;
        js("window.__prismShare(" + JSONObject.quote(pendingShare[0]) + "," + JSONObject.quote(pendingShare[1]) + ")");
        pendingShare = null;
    }

    @Override
    protected void onActivityResult(int request, int result, Intent data) {
        super.onActivityResult(request, result, data);
        if (request == PICK_SYNC && pendingLink != null) {
            JavaScriptReplyProxy reply = pendingLink;
            pendingLink = null;
            if (result != RESULT_OK || data == null || data.getData() == null) {
                reply.postMessage("!Selection cancelled.");
                return;
            }
            Uri uri = data.getData();
            int flags = Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_WRITE_URI_PERMISSION;
            try {
                if (!"content".equals(uri.getScheme()) || (data.getFlags() & flags) != flags)
                    throw new SecurityException();
                getContentResolver().takePersistableUriPermission(uri, flags);
                String old = drivePrefs().getString("uri", "");
                drivePrefs().edit().putString("uri", uri.toString()).apply();
                if (!old.equals(uri.toString())) releaseDrive(old);
                reply.postMessage("+linked");
            } catch (Exception ex) {
                reply.postMessage("!Choose a file that permits persistent read and write access.");
            }
            return;
        }
        if (request == PICK_FILES && fileCallback != null) {
            ArrayList<Uri> uris = new ArrayList<>();
            if (result == RESULT_OK && data != null) {
                ClipData clip = data.getClipData();
                if (clip != null) {
                    for (int i = 0; i < clip.getItemCount(); i++) uris.add(clip.getItemAt(i).getUri());
                } else if (data.getData() != null) {
                    uris.add(data.getData());
                }
            }
            fileCallback.onReceiveValue(uris.isEmpty() ? null : uris.toArray(new Uri[0]));
            fileCallback = null;
        } else if (request == SAVE_FILE) {
            final String text = pendingSave;
            pendingSave = null;
            if (result != RESULT_OK || data == null || data.getData() == null || text == null) return;
            final Uri target = data.getData();
            pool.execute(() -> {
                boolean ok = false;
                try (OutputStream out = getContentResolver().openOutputStream(target)) {
                    if (out != null) {
                        int comma = text.indexOf(',');
                        // A picture arrives as a data address, and is written as the picture itself.
                        if (text.startsWith("data:image/") && text.lastIndexOf(";base64", comma) > 0)
                            out.write(Base64.decode(text.substring(comma + 1), Base64.DEFAULT));
                        else out.write(text.getBytes(StandardCharsets.UTF_8));
                        ok = true;
                    }
                } catch (Exception ignored) {
                }
                final String message = ok ? "File saved" : "Couldn't save that file";
                runOnUiThread(() -> Toast.makeText(this, message, Toast.LENGTH_SHORT).show());
            });
        }
    }

    @Override
    public void onRequestPermissionsResult(int request, String[] names, int[] grants) {
        super.onRequestPermissionsResult(request, names, grants);
        if (request != MIC_PERMISSION) return;
        if (grants.length > 0 && grants[0] == PackageManager.PERMISSION_GRANTED) startListening();
        else js("window.__prismMicErr&&window.__prismMicErr('not-allowed')");
    }

    private void startListening() {
        if (checkSelfPermission(Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) {
            requestPermissions(new String[] { Manifest.permission.RECORD_AUDIO }, MIC_PERMISSION);
            return;
        }
        if (!SpeechRecognizer.isRecognitionAvailable(this)) {
            js("window.__prismMicErr&&window.__prismMicErr('no-service')");
            return;
        }
        if (recognizer == null) {
            recognizer = SpeechRecognizer.createSpeechRecognizer(this);
            recognizer.setRecognitionListener(new RecognitionListener() {
                @Override public void onResults(Bundle results) {
                    ArrayList<String> heard = results.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
                    if (heard != null && !heard.isEmpty()) {
                        js("window.__prismHeard&&window.__prismHeard(" + JSONObject.quote(heard.get(0)) + ")");
                    }
                    js("window.__prismMicEnd&&window.__prismMicEnd()");
                }
                @Override public void onError(int error) {
                    if (error == SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS) {
                        js("window.__prismMicErr&&window.__prismMicErr('not-allowed')");
                    } else {
                        js("window.__prismMicEnd&&window.__prismMicEnd()");
                    }
                }
                @Override public void onReadyForSpeech(Bundle params) { }
                @Override public void onBeginningOfSpeech() { }
                @Override public void onRmsChanged(float value) { }
                @Override public void onBufferReceived(byte[] buffer) { }
                @Override public void onEndOfSpeech() { }
                @Override public void onPartialResults(Bundle partial) { }
                @Override public void onEvent(int type, Bundle params) { }
            });
        }
        Intent listen = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
        listen.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
        listen.putExtra(RecognizerIntent.EXTRA_LANGUAGE, Locale.getDefault().toLanguageTag());
        recognizer.startListening(listen);
    }

    /* API keys are encrypted with a key held by the Android Keystore. */
    private SecretKey secretKey() throws Exception {
        KeyStore store = KeyStore.getInstance("AndroidKeyStore");
        store.load(null);
        if (!store.containsAlias(KEY_ALIAS)) {
            KeyGenerator generator = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, "AndroidKeyStore");
            generator.init(new KeyGenParameterSpec.Builder(KEY_ALIAS,
                    KeyProperties.PURPOSE_ENCRYPT | KeyProperties.PURPOSE_DECRYPT)
                    .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
                    .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
                    .build());
            generator.generateKey();
        }
        return ((KeyStore.SecretKeyEntry) store.getEntry(KEY_ALIAS, null)).getSecretKey();
    }

    private SharedPreferences securePrefs() {
        return getSharedPreferences("prism_secure", MODE_PRIVATE);
    }

    /* Opens a request and sends its body. Shared by normal and streaming calls. */
    private HttpURLConnection open(String url, String method, String headers, String body) throws Exception {
        Uri parsed = Uri.parse(url);
        if (!"https".equals(parsed.getScheme()) && !"http".equals(parsed.getScheme())) {
            throw new IllegalArgumentException("Unsupported address");
        }
        HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
        c.setConnectTimeout(20000);
        c.setReadTimeout(180000);
        c.setRequestMethod(method);
        JSONObject h = new JSONObject(headers);
        Iterator<String> names = h.keys();
        while (names.hasNext()) {
            String name = names.next();
            c.setRequestProperty(name, h.getString(name));
        }
        if (!body.isEmpty()) {
            byte[] bytes = body.getBytes(StandardCharsets.UTF_8);
            c.setDoOutput(true);
            c.setFixedLengthStreamingMode(bytes.length);
            try (OutputStream out = c.getOutputStream()) {
                out.write(bytes);
            }
        }
        return c;
    }

    /* Sends one event about an AI request to the page. Events for one request leave a single thread in order,
       and runOnUiThread keeps that order. U+2028 and U+2029 are escaped because older WebViews end a string at them. */
    private void aiEvent(String quotedId, String kind, String payload) {
        String text = JSONObject.quote(payload).replace("\u2028", "\\u2028").replace("\u2029", "\\u2029");
        js("window.__prismAI&&window.__prismAI(" + quotedId + "," + JSONObject.quote(kind) + "," + text + ")");
    }

    /* Everything the page can ask Android to do. */
    private SharedPreferences drivePrefs() {
        return getSharedPreferences("prism_link", MODE_PRIVATE);
    }
    private void releaseDrive(String old) {
        if (old.isEmpty()) return;
        try {
            getContentResolver().releasePersistableUriPermission(Uri.parse(old),
                Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_WRITE_URI_PERMISSION);
        } catch (Exception ignored) {}
    }
    private String readDrive(Uri uri) throws Exception {
        try (InputStream in = getContentResolver().openInputStream(uri);
             ByteArrayOutputStream buffer = new ByteArrayOutputStream()) {
            if (in == null) throw new java.io.IOException();
            byte[] block = new byte[16384];
            int count;
            while ((count = in.read(block)) != -1) {
                if (buffer.size() + count > MAX_BODY) throw new java.io.IOException();
                buffer.write(block, 0, count);
            }
            return buffer.toString("UTF-8");
        }
    }
    private void handleDrive(String raw, JavaScriptReplyProxy reply) {
        try {
            JSONObject msg = new JSONObject(raw);
            String op = msg.getString("op");
            String address = drivePrefs().getString("uri", "");
            if ("status".equals(op)) {
                reply.postMessage(address.isEmpty() ? "+" : "+linked"); return;
            }
            if ("forget".equals(op)) {
                releaseDrive(address);
                drivePrefs().edit().clear().apply();
                reply.postMessage("+"); return;
            }
            if ("create".equals(op) || "open".equals(op)) {
                boolean create = "create".equals(op);
                Intent intent = new Intent(create ? Intent.ACTION_CREATE_DOCUMENT : Intent.ACTION_OPEN_DOCUMENT);
                intent.addCategory(Intent.CATEGORY_OPENABLE);
                intent.setType(create ? "application/json" : "*/*");
                intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_WRITE_URI_PERMISSION
                        | Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION);
                if (create) intent.putExtra(Intent.EXTRA_TITLE, "Prism-study.json");
                pendingLink = reply;
                startActivityForResult(intent, PICK_SYNC);
                return;
            }
            if (address.isEmpty()) { reply.postMessage("!Link a study file first."); return; }
            Uri uri = Uri.parse(address);
            pool.execute(() -> {
                try {
                    String current = readDrive(uri);
                    if ("read".equals(op)) {
                        runOnUiThread(() -> reply.postMessage("+" + current)); return;
                    }
                    if (!"write".equals(op) || !current.equals(msg.getString("before"))) {
                        runOnUiThread(() -> reply.postMessage("!The file changed. Sync again.")); return;
                    }
                    String next = msg.getString("next");
                    byte[] bytes = next.getBytes(StandardCharsets.UTF_8);
                    if (bytes.length > MAX_BODY || !"prism-drive-v1".equals(new JSONObject(next).getString("format")))
                        throw new java.io.IOException();
                    try (OutputStream out = getContentResolver().openOutputStream(uri, "wt")) {
                        if (out == null) throw new java.io.IOException();
                        out.write(bytes);
                    }
                    runOnUiThread(() -> reply.postMessage("+saved"));
                } catch (Exception ex) {
                    runOnUiThread(() -> reply.postMessage("!Cannot access the study file. Check Drive, permissions and the 12 MB limit."));
                }
            });
        } catch (Exception ex) {
            pendingLink = null;
            reply.postMessage("!Unable to open the document picker.");
        }
    }

    private class Bridge {
        /* AI requests are sent from here, so browser rules such as CORS don't apply. The page gets "status" as
           "code|content-type", then "data" text chunks as they arrive, then "done", or "error" with a message. */
        @JavascriptInterface
        public void aiRequest(final String id, final String url, final String headersJson, final String bodyJson) {
            pool.execute(() -> {
                String quoted = JSONObject.quote(id);
                HttpURLConnection c = null;
                try {
                    String scheme = Uri.parse(url).getScheme();
                    if (!"https".equals(scheme) && !"http".equals(scheme)) throw new IllegalArgumentException("Only http and https addresses are allowed");
                    String body = bodyJson == null ? "" : bodyJson;
                    c = open(url, body.isEmpty() ? "GET" : "POST", headersJson == null || headersJson.isEmpty() ? "{}" : headersJson, body);
                    liveAI.put(id, c);
                    if (cancelledAI.contains(id)) return;
                    int status = c.getResponseCode();
                    String type = c.getContentType();
                    aiEvent(quoted, "status", status + "|" + (type == null ? "" : type));
                    InputStream in = status >= 400 ? c.getErrorStream() : c.getInputStream();
                    if (in != null) {
                        // The reader decodes UTF-8 across chunk boundaries, so no character is ever split.
                        try (Reader reader = new InputStreamReader(in, StandardCharsets.UTF_8)) {
                            char[] buffer = new char[4096];
                            int n;
                            while ((n = reader.read(buffer)) > 0) {
                                if (cancelledAI.contains(id)) return;
                                aiEvent(quoted, "data", new String(buffer, 0, n));
                            }
                        }
                    }
                    if (!cancelledAI.contains(id)) aiEvent(quoted, "done", "");
                } catch (Exception e) {
                    if (!cancelledAI.contains(id)) aiEvent(quoted, "error", e.getClass().getSimpleName() + ": " + e.getMessage());
                } finally {
                    liveAI.remove(id);
                    cancelledAI.remove(id);
                    if (c != null) c.disconnect();
                }
            });
        }

        /* Stops a running AI request. Closing the connection ends a read that is waiting for data. */
        @JavascriptInterface
        public void aiAbort(final String id) {
            cancelledAI.add(id);
            final HttpURLConnection c = liveAI.remove(id);
            if (c != null) pool.execute(c::disconnect);
        }

        /* Network requests go through here because browser cross-site rules would block many AI providers. */
        @JavascriptInterface
        public void http(final String id, final String url, final String method, final String headers, final String body) {
            pool.execute(() -> {
                HttpURLConnection c = null;
                try {
                    c = open(url, method, headers, body);
                    int status = c.getResponseCode();
                    InputStream in = status >= 400 ? c.getErrorStream() : c.getInputStream();
                    ByteArrayOutputStream data = new ByteArrayOutputStream();
                    if (in != null) {
                        try (InputStream stream = in) {
                            byte[] buffer = new byte[16384];
                            int n;
                            while ((n = stream.read(buffer)) > 0 && data.size() < MAX_BODY) data.write(buffer, 0, n);
                        }
                    }
                    String b64 = Base64.encodeToString(data.toByteArray(), Base64.NO_WRAP);
                    js("window.__prismHttp(" + JSONObject.quote(id) + "," + status + ",'" + b64 + "')");
                } catch (Exception e) {
                    js("window.__prismHttp(" + JSONObject.quote(id) + ",0,''," + JSONObject.quote(String.valueOf(e.getMessage())) + ")");
                } finally {
                    if (c != null) c.disconnect();
                }
            });
        }

        /* Same as http, but passes the reply to the page piece by piece. */
        @JavascriptInterface
        public void httpStream(final String id, final String url, final String method, final String headers, final String body) {
            pool.execute(() -> {
                HttpURLConnection c = null;
                String quoted = JSONObject.quote(id);
                try {
                    c = open(url, method, headers, body);
                    int status = c.getResponseCode();
                    js("window.__prismHead(" + quoted + "," + status + ")");
                    InputStream in = status >= 400 ? c.getErrorStream() : c.getInputStream();
                    if (in != null) {
                        try (InputStream stream = in) {
                            byte[] buffer = new byte[8192];
                            int n;
                            while ((n = stream.read(buffer)) > 0) {
                                String b64 = Base64.encodeToString(buffer, 0, n, Base64.NO_WRAP);
                                js("window.__prismChunk(" + quoted + ",'" + b64 + "')");
                            }
                        }
                    }
                    js("window.__prismEnd(" + quoted + ")");
                } catch (Exception e) {
                    js("window.__prismHttp(" + quoted + ",0,''," + JSONObject.quote(String.valueOf(e.getMessage())) + ")");
                } finally {
                    if (c != null) c.disconnect();
                }
            });
        }

        @JavascriptInterface
        public void secureSet(String value) {
            try {
                Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
                cipher.init(Cipher.ENCRYPT_MODE, secretKey());
                byte[] sealed = cipher.doFinal(value.getBytes(StandardCharsets.UTF_8));
                String saved = Base64.encodeToString(cipher.getIV(), Base64.NO_WRAP) + ":"
                        + Base64.encodeToString(sealed, Base64.NO_WRAP);
                securePrefs().edit().putString("keys", saved).apply();
            } catch (Exception e) {
                runOnUiThread(() -> Toast.makeText(MainActivity.this, "Couldn't save your key securely", Toast.LENGTH_LONG).show());
            }
        }

        @JavascriptInterface
        public String secureGet() {
            String saved = securePrefs().getString("keys", null);
            if (saved == null) return "";
            try {
                String[] parts = saved.split(":");
                Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
                cipher.init(Cipher.DECRYPT_MODE, secretKey(), new GCMParameterSpec(128, Base64.decode(parts[0], Base64.NO_WRAP)));
                return new String(cipher.doFinal(Base64.decode(parts[1], Base64.NO_WRAP)), StandardCharsets.UTF_8);
            } catch (Exception e) {
                return "";
            }
        }

        @JavascriptInterface
        public void speak(String text) {
            if (!ttsReady) {
                js("window.__prismSpoke&&window.__prismSpoke()");
                return;
            }
            tts.speak(text, TextToSpeech.QUEUE_FLUSH, null, "prism");
        }

        /* Speaks with a pitch and rate, so a second voice can argue the other side. */
        @JavascriptInterface
        public void speakAs(String text, float pitch, float rate) {
            if (!ttsReady) {
                js("window.__prismSpoke&&window.__prismSpoke()");
                return;
            }
            tts.setPitch(Math.max(0.5f, Math.min(2f, pitch)));
            tts.setSpeechRate(Math.max(0.5f, Math.min(2f, rate)));
            tts.speak(text, TextToSpeech.QUEUE_FLUSH, null, "prism");
        }

        @JavascriptInterface
        public void stopSpeaking() {
            if (ttsReady) tts.stop();
        }

        @JavascriptInterface
        public void listen(final boolean on) {
            runOnUiThread(() -> {
                if (on) startListening();
                else if (recognizer != null) recognizer.stopListening();
            });
        }

        /* The daily reminder and the widget. json holds the time and the next two weeks of lines. */
        @JavascriptInterface
        public void setDaily(final String json) {
            runOnUiThread(() -> {
                Daily.store(MainActivity.this, json);
                if (Build.VERSION.SDK_INT >= 33 && json.contains("\"ask\":true")
                        && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED)
                    requestPermissions(new String[] { Manifest.permission.POST_NOTIFICATIONS }, DAILY_PERMISSION);
            });
        }

        @JavascriptInterface
        public String dailyState() {
            NotificationManager all = getSystemService(NotificationManager.class);
            return all != null && all.areNotificationsEnabled() ? "ok" : "blocked";
        }

        /* False if this home screen can't take a widget from inside an app. */
        @JavascriptInterface
        public boolean addWidget() {
            AppWidgetManager all = AppWidgetManager.getInstance(MainActivity.this);
            return all != null && all.isRequestPinAppWidgetSupported()
                    && all.requestPinAppWidget(new ComponentName(MainActivity.this, DailyWidget.class), null, null);
        }

        @JavascriptInterface
        public void saveFile(final String name, final String type, final String text) {
            runOnUiThread(() -> {
                pendingSave = text;
                Intent save = new Intent(Intent.ACTION_CREATE_DOCUMENT);
                save.addCategory(Intent.CATEGORY_OPENABLE);
                save.setType(type);
                save.putExtra(Intent.EXTRA_TITLE, name);
                startActivityForResult(save, SAVE_FILE);
            });
        }

        /* Keeps the screen on while a lecture is being written. A minute-long request is cut off when the screen sleeps. */
        @JavascriptInterface
        public void keepAwake(final boolean on) {
            runOnUiThread(() -> {
                if (on) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            });
        }

        @JavascriptInterface
        public void setBars(final boolean dark) {
            runOnUiThread(() -> {
                root.setBackgroundColor(Color.parseColor(dark ? "#1B1C29" : "#F1F1F7"));
                if (Build.VERSION.SDK_INT >= 30) {
                    int light = WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS
                            | WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS;
                    WindowInsetsController bars = getWindow().getInsetsController();
                    if (bars != null) bars.setSystemBarsAppearance(dark ? 0 : light, light);
                }
            });
        }
    }

    @Override
    protected void onDestroy() {
        if (recognizer != null) recognizer.destroy();
        if (tts != null) tts.shutdown();
        pool.shutdown();
        web.destroy();
        super.onDestroy();
    }
}
