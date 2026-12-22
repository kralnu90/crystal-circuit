package com.kralnugames.crystalcircuit;

import android.graphics.Color;
import android.os.Bundle;
import android.view.View;
import android.view.ViewGroup;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;

/**
 * Crystal Circuit for Android: the whole game runs from the APK (Capacitor), so it plays offline.
 * Full screen: the status bar and navigation bar are hidden (swipe from an edge to see them for a moment).
 * A camera notch or punch-hole is kept clear by padding the game away from it, so nothing ends up under it.
 * That padding is painted the game's navy (1.21.1), so it reads as part of the game rather than a grey bar.
 */
public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(UpdaterPlugin.class); // the game's own updater (see index.html, kg-update)
        super.onCreate(savedInstanceState);
        // The strip kept clear of a camera notch is painted the game's own top colour (index.html theme-color), not the theme's grey
        int edge = Color.parseColor("#0B1040");
        getWindow().getDecorView().setBackgroundColor(edge);
        getWindow().setStatusBarColor(edge);
        getWindow().setNavigationBarColor(Color.parseColor("#05061A"));
        View web = bridge.getWebView();
        if (web.getParent() instanceof View) ((View) web.getParent()).setBackgroundColor(edge);
        View content = findViewById(android.R.id.content);
        if (content != null) content.setBackgroundColor(edge);
        ViewCompat.setOnApplyWindowInsetsListener(web, (v, insets) -> {
            Insets cut = insets.getInsets(WindowInsetsCompat.Type.displayCutout());
            ViewGroup.MarginLayoutParams lp = (ViewGroup.MarginLayoutParams) v.getLayoutParams();
            if (lp.leftMargin != cut.left || lp.topMargin != cut.top || lp.rightMargin != cut.right || lp.bottomMargin != cut.bottom) {
                lp.setMargins(cut.left, cut.top, cut.right, cut.bottom);
                v.setLayoutParams(lp);
            }
            return WindowInsetsCompat.CONSUMED;
        });
        fullScreen();
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) fullScreen(); // back to full screen after a dialog, the installer or the notification shade
    }

    private void fullScreen() {
        WindowCompat.setDecorFitsSystemWindows(getWindow(), false);
        WindowInsetsControllerCompat c = WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView());
        c.hide(WindowInsetsCompat.Type.systemBars());
        c.setSystemBarsBehavior(WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
    }
}
