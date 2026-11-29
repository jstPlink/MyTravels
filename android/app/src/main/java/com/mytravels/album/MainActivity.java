package com.mytravels.album;

import android.os.Bundle;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(HomeShortcutsPlugin.class);
        super.onCreate(savedInstanceState);
        // Il testo di sistema ingrandito non deve scombinare l'impaginazione delle pagine.
        getBridge().getWebView().getSettings().setTextZoom(100);
    }
}
