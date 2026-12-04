package dz.ibnbadis.app.security;

import android.app.Activity;
import android.os.Build;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;

/**
 * IBN BADIS EDUCATIONAL PLATFORM — NATIVE ANDROID FLAG_SECURE BRIDGE
 * 
 * Enforces hardware-level screen capture prevention across Android OS:
 * 1. Blocks Mobizen, AZ Screen Recorder, and all 3rd-party recording applications.
 * 2. Blocks system screenshots (Power + VolumeDown / 3-finger swipe).
 * 3. Hides protected window preview in Recent Apps task switcher.
 * 4. Prevents HDMI / Miracast screen projection without HDCP.
 */
public class AndroidSecurityBridge {
    private final Activity activity;

    public AndroidSecurityBridge(Activity activity) {
        this.activity = activity;
    }

    /**
     * Called from Web JavaScript when student opens a protected video or PDF
     */
    @JavascriptInterface
    public void enableFlagSecure() {
        activity.runOnUiThread(new Runnable() {
            @Override
            public void run() {
                try {
                    activity.getWindow().setFlags(
                        WindowManager.LayoutParams.FLAG_SECURE,
                        WindowManager.LayoutParams.FLAG_SECURE
                    );
                } catch (Exception e) {
                    e.printStackTrace();
                }
            }
        });
    }

    /**
     * Called from Web JavaScript when modal is closed
     */
    @JavascriptInterface
    public void disableFlagSecure() {
        activity.runOnUiThread(new Runnable() {
            @Override
            public void run() {
                try {
                    activity.getWindow().clearFlags(WindowManager.LayoutParams.FLAG_SECURE);
                } catch (Exception e) {
                    e.printStackTrace();
                }
            }
        });
    }

    @JavascriptInterface
    public boolean isNativeApp() {
        return true;
    }
}

