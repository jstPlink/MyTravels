package com.mytravels.album;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.net.Uri;
import android.os.Build;
import android.util.Base64;

import androidx.core.content.pm.ShortcutManagerCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.io.IOException;
import java.util.Collections;

/** Icone degli album in Home, schermo intero e condivisione dei link. */
@CapacitorPlugin(name = "HomeShortcuts")
public class HomeShortcutsPlugin extends Plugin {

    public static final String EXTRA_ALBUM_ID = "albumId";
    /** Prefisso delle vecchie scorciatoie, create fino alla versione 0.1.0. */
    private static final String OLD_PREFIX = "album_";

    private String pendingAlbumId;

    @Override
    public void load() {
        pendingAlbumId = readAlbumId(getActivity().getIntent());
    }

    @Override
    protected void handleOnNewIntent(Intent intent) {
        super.handleOnNewIntent(intent);
        String id = readAlbumId(intent);
        if (id != null) {
            pendingAlbumId = id;
            notifyListeners("openAlbum", new JSObject());
        }
    }

    private String readAlbumId(Intent intent) {
        if (intent == null) return null;
        // Riaprendo l'app dalle "recenti" Android ripropone il vecchio intent: va ignorato.
        if ((intent.getFlags() & Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY) != 0) return null;
        String id = intent.getStringExtra(EXTRA_ALBUM_ID);
        intent.removeExtra(EXTRA_ALBUM_ID);
        return id;
    }

    /** Restituisce (una sola volta) l'album richiesto toccando un'icona in Home. */
    @PluginMethod
    public void consumeLaunchAlbum(PluginCall call) {
        JSObject result = new JSObject();
        result.put("albumId", pendingAlbumId);
        pendingAlbumId = null;
        call.resolve(result);
    }

    @PluginMethod
    public void isPinned(PluginCall call) {
        JSObject result = new JSObject();
        result.put("pinned", AlbumWidget.isPinned(getContext(), call.getString("id", "")));
        call.resolve(result);
    }

    @PluginMethod
    public void pin(PluginCall call) {
        String albumId = saveIcon(call);
        if (albumId == null) return;
        AlbumWidget.expect(getContext(), albumId);
        AppWidgetManager manager = AppWidgetManager.getInstance(getContext());
        if (!manager.isRequestPinAppWidgetSupported()) {
            call.reject("Aggiungi l'icona dal menu \"Widget\" della Home, scegliendo MyTravels.");
            return;
        }
        Intent confirm = new Intent(getContext(), AlbumWidget.class)
                .setAction(AlbumWidget.ACTION_PINNED)
                .setData(Uri.parse("mytravels://pin/" + Uri.encode(albumId)))
                .putExtra(EXTRA_ALBUM_ID, albumId);
        // Modificabile: Android vi aggiunge il numero del widget creato.
        int flags = PendingIntent.FLAG_UPDATE_CURRENT
                | (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S ? PendingIntent.FLAG_MUTABLE : 0);
        PendingIntent callback = PendingIntent.getBroadcast(getContext(), 0, confirm, flags);
        if (manager.requestPinAppWidget(new ComponentName(getContext(), AlbumWidget.class), null, callback)) {
            call.resolve();
        } else {
            call.reject("Impossibile aggiungere l'icona.");
        }
    }

    /** Aggiorna nome e immagine di un'icona gia' presente in Home. */
    @PluginMethod
    public void update(PluginCall call) {
        if (saveIcon(call) == null) return;
        AlbumWidget.refreshAll(getContext());
        call.resolve();
    }

    @PluginMethod
    public void remove(PluginCall call) {
        String id = call.getString("id", "");
        AlbumWidget.forget(getContext(), id);
        try {
            ShortcutManagerCompat.disableShortcuts(getContext(), Collections.singletonList(OLD_PREFIX + id), "Album eliminato");
        } catch (Exception ignored) {
            // La vecchia scorciatoia puo' non esistere.
        }
        call.resolve();
    }

    @PluginMethod
    public void getIconScale(PluginCall call) {
        JSObject result = new JSObject();
        result.put("scale", AlbumWidget.getScale(getContext()));
        call.resolve(result);
    }

    @PluginMethod
    public void setIconScale(PluginCall call) {
        AlbumWidget.setScale(getContext(), call.getInt("scale", AlbumWidget.MAX_SCALE));
        call.resolve();
    }

    @PluginMethod
    public void setImmersive(PluginCall call) {
        final boolean on = Boolean.TRUE.equals(call.getBoolean("on", false));
        getActivity().runOnUiThread(() -> {
            WindowInsetsControllerCompat controller =
                    WindowCompat.getInsetsController(getActivity().getWindow(), getActivity().getWindow().getDecorView());
            if (on) {
                controller.setSystemBarsBehavior(WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
                controller.hide(WindowInsetsCompat.Type.systemBars());
            } else {
                controller.show(WindowInsetsCompat.Type.systemBars());
            }
            call.resolve();
        });
    }

    /** Menu di condivisione di Android, per inviare il link di un album. */
    @PluginMethod
    public void shareText(PluginCall call) {
        Intent send = new Intent(Intent.ACTION_SEND)
                .setType("text/plain")
                .putExtra(Intent.EXTRA_TEXT, call.getString("text", ""))
                .putExtra(Intent.EXTRA_SUBJECT, call.getString("title", "MyTravels"));
        getActivity().startActivity(Intent.createChooser(send, call.getString("title", "MyTravels")));
        call.resolve();
    }

    /** Salva i dati dell'icona e restituisce l'id dell'album, oppure null in caso di errore. */
    private String saveIcon(PluginCall call) {
        String albumId = call.getString("id");
        String name = call.getString("name", "Album");
        String icon = call.getString("icon");
        if (albumId == null || icon == null) {
            call.reject("Dati mancanti");
            return null;
        }
        byte[] bytes = Base64.decode(icon.substring(icon.indexOf(',') + 1), Base64.DEFAULT);
        Bitmap source = BitmapFactory.decodeByteArray(bytes, 0, bytes.length);
        if (source == null) {
            call.reject("Immagine non valida");
            return null;
        }
        try {
            AlbumWidget.saveAlbum(getContext(), albumId, name, source);
        } catch (IOException e) {
            call.reject("Non riesco a salvare l'icona");
            return null;
        }
        return albumId;
    }
}
