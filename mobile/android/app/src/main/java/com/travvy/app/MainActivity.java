package com.travvy.app;

import android.app.DownloadManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.view.WindowManager;
import android.webkit.CookieManager;
import android.webkit.JavascriptInterface;
import android.webkit.URLUtil;
import android.webkit.WebBackForwardList;
import android.webkit.WebHistoryItem;
import android.webkit.WebView;
import android.widget.Toast;
import androidx.activity.OnBackPressedCallback;
import com.getcapacitor.BridgeActivity;

/** Shows the Travvy site, plus the few things a web page can't do itself on Android. */
public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        if (bridge == null) return; // no WebView on this phone
        WebView web = bridge.getWebView();

        // Back goes to the previous page, and leaves the app from home, sign-in and the first page.
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                WebBackForwardList pages = web.copyBackForwardList();
                WebHistoryItem previous = pages.getCurrentIndex() > 0 ? pages.getItemAtIndex(pages.getCurrentIndex() - 1) : null;
                // the opening screen would only open the site again
                boolean opening = previous == null || bridge.getHost().equals(Uri.parse(previous.getUrl()).getHost());
                String path = web.getUrl() == null ? null : Uri.parse(web.getUrl()).getPath();
                boolean top = "/app".equals(path) || "/login".equals(path);
                if (opening || top) moveTaskToBack(true);
                else web.goBack();
            }
        });

        web.addJavascriptInterface(new PageTools(), "TravvyAndroid");
        web.setDownloadListener((url, agent, disposition, type, length) -> download(url, agent, disposition, type));
    }

    /** What the site can call as window.TravvyAndroid. Only our own site is ever opened in this WebView. */
    private class PageTools {

        /** Keeps the screen on while guiding someone to a place. */
        @JavascriptInterface
        public void keepAwake(boolean on) {
            runOnUiThread(() -> {
                if (on) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            });
        }
    }

    private void download(String url, String agent, String disposition, String type) {
        if (!URLUtil.isHttpsUrl(url)) return;
        String name = URLUtil.guessFileName(url, disposition, type);
        DownloadManager.Request request = new DownloadManager.Request(Uri.parse(url))
            .setTitle(name)
            .setMimeType(type)
            .addRequestHeader("User-Agent", agent)
            .setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED);
        String cookies = CookieManager.getInstance().getCookie(url);
        if (cookies != null) request.addRequestHeader("Cookie", cookies);
        // the shared Downloads folder needs a storage permission before Android 10
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) request.setDestinationInExternalPublicDir(Environment.DIRECTORY_DOWNLOADS, name);
        else request.setDestinationInExternalFilesDir(this, Environment.DIRECTORY_DOWNLOADS, name);
        getSystemService(DownloadManager.class).enqueue(request);
        Toast.makeText(this, R.string.downloading, Toast.LENGTH_SHORT).show();
    }
}
