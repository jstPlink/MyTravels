package com.mytravels.album;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.BitmapShader;
import android.graphics.Canvas;
import android.graphics.Matrix;
import android.graphics.Paint;
import android.graphics.RectF;
import android.graphics.Shader;
import android.net.Uri;
import android.os.Build;
import android.view.View;
import android.widget.RemoteViews;

import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;

/**
 * Icona di un album in Home: la foto di copertina tonda con il nome sotto.
 * E' un widget 1x1 perche' alle scorciatoie Android aggiunge sempre il logo dell'app.
 */
public class AlbumWidget extends AppWidgetProvider {

    static final String ACTION_PINNED = "com.mytravels.album.WIDGET_PINNED";
    private static final String PREFS = "album_widgets";
    /** Per quanto tempo un widget appena aggiunto viene collegato all'album appena richiesto. */
    private static final long PENDING_MS = 3 * 60 * 1000;
    private static final int ICON_SIZE = 288;
    /** Quanto del posto disponibile occupa il cerchio, in percentuale. */
    static final int MIN_SCALE = 60;
    static final int MAX_SCALE = 100;

    private static SharedPreferences prefs(Context context) {
        return context.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    }

    private static File iconFile(Context context, String albumId) {
        File dir = new File(context.getFilesDir(), "widget_icons");
        dir.mkdirs();
        return new File(dir, albumId.replaceAll("[^A-Za-z0-9_-]", "") + ".png");
    }

    private static int[] allIds(Context context) {
        return AppWidgetManager.getInstance(context).getAppWidgetIds(new ComponentName(context, AlbumWidget.class));
    }

    /** Conserva nome e immagine dell'album, usati per disegnare il widget. */
    static void saveAlbum(Context context, String albumId, String name, Bitmap source) throws IOException {
        try (FileOutputStream out = new FileOutputStream(iconFile(context, albumId))) {
            round(source).compress(Bitmap.CompressFormat.PNG, 100, out);
        }
        prefs(context).edit().putString("name." + albumId, name).apply();
    }

    static int getScale(Context context) {
        return prefs(context).getInt("scale", MAX_SCALE);
    }

    /** La grandezza vale per tutte le icone: ogni launcher le mostra in modo un po' diverso. */
    static void setScale(Context context, int scale) {
        prefs(context).edit().putInt("scale", Math.max(MIN_SCALE, Math.min(MAX_SCALE, scale))).apply();
        refreshAll(context);
    }

    static void expect(Context context, String albumId) {
        prefs(context).edit()
                .putString("pending", albumId)
                .putLong("pendingAt", System.currentTimeMillis())
                .apply();
    }

    static boolean isPinned(Context context, String albumId) {
        for (int id : allIds(context)) {
            if (albumId.equals(prefs(context).getString("widget." + id, null))) return true;
        }
        return false;
    }

    static void refreshAll(Context context) {
        AppWidgetManager manager = AppWidgetManager.getInstance(context);
        for (int id : allIds(context)) render(context, manager, id);
    }

    /** L'app non puo' togliere un widget dalla Home: resta un segnaposto da rimuovere a mano. */
    static void forget(Context context, String albumId) {
        SharedPreferences.Editor editor = prefs(context).edit().remove("name." + albumId);
        for (int id : allIds(context)) {
            if (albumId.equals(prefs(context).getString("widget." + id, null))) editor.remove("widget." + id);
        }
        if (albumId.equals(prefs(context).getString("pending", null))) editor.remove("pending");
        editor.apply();
        iconFile(context, albumId).delete();
        refreshAll(context);
    }

    @Override
    public void onReceive(Context context, Intent intent) {
        super.onReceive(context, intent);
        if (!ACTION_PINNED.equals(intent.getAction())) return;
        String albumId = intent.getStringExtra(HomeShortcutsPlugin.EXTRA_ALBUM_ID);
        int widgetId = intent.getIntExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, AppWidgetManager.INVALID_APPWIDGET_ID);
        if (albumId == null || widgetId == AppWidgetManager.INVALID_APPWIDGET_ID) return;
        prefs(context).edit().putString("widget." + widgetId, albumId).remove("pending").apply();
        render(context, AppWidgetManager.getInstance(context), widgetId);
    }

    @Override
    public void onUpdate(Context context, AppWidgetManager manager, int[] ids) {
        for (int id : ids) {
            // Alcuni launcher non confermano l'aggiunta: si usa l'album appena richiesto.
            SharedPreferences p = prefs(context);
            String pending = p.getString("pending", null);
            if (!p.contains("widget." + id) && pending != null
                    && System.currentTimeMillis() - p.getLong("pendingAt", 0) < PENDING_MS) {
                p.edit().putString("widget." + id, pending).apply();
            }
            render(context, manager, id);
        }
    }

    @Override
    public void onDeleted(Context context, int[] ids) {
        SharedPreferences.Editor editor = prefs(context).edit();
        for (int id : ids) editor.remove("widget." + id);
        editor.apply();
    }

    private static void render(Context context, AppWidgetManager manager, int widgetId) {
        String albumId = prefs(context).getString("widget." + widgetId, null);
        Bitmap icon = albumId == null ? null : BitmapFactory.decodeFile(iconFile(context, albumId).getPath());
        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.widget_album);

        Intent open = new Intent(context, MainActivity.class)
                .setAction(Intent.ACTION_VIEW)
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        if (icon != null) {
            // L'indirizzo rende diverso l'intent di ogni widget.
            open.setData(Uri.parse("mytravels://widget/" + widgetId))
                    .putExtra(HomeShortcutsPlugin.EXTRA_ALBUM_ID, albumId);
            views.setImageViewBitmap(R.id.widget_icon, resized(icon, getScale(context)));
            views.setTextViewText(R.id.widget_name, prefs(context).getString("name." + albumId, "Album"));
        } else {
            views.setImageViewResource(R.id.widget_icon, R.mipmap.ic_launcher_round);
            views.setTextViewText(R.id.widget_name, "MyTravels");
        }
        views.setViewVisibility(R.id.widget_name, View.VISIBLE);
        int flags = PendingIntent.FLAG_UPDATE_CURRENT
                | (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M ? PendingIntent.FLAG_IMMUTABLE : 0);
        views.setOnClickPendingIntent(R.id.widget_root, PendingIntent.getActivity(context, widgetId, open, flags));
        manager.updateAppWidget(widgetId, views);
    }

    /** Aggiunge un margine trasparente: cosi' l'icona rimpicciolisce senza mai essere tagliata. */
    private static Bitmap resized(Bitmap icon, int scale) {
        if (scale >= MAX_SCALE) return icon;
        Bitmap out = Bitmap.createBitmap(ICON_SIZE, ICON_SIZE, Bitmap.Config.ARGB_8888);
        float margin = ICON_SIZE * (MAX_SCALE - scale) / 200f;
        new Canvas(out).drawBitmap(icon, null, new RectF(margin, margin, ICON_SIZE - margin, ICON_SIZE - margin),
                new Paint(Paint.ANTI_ALIAS_FLAG | Paint.FILTER_BITMAP_FLAG));
        return out;
    }

    /** Ritaglia la copertina quadrata in un cerchio. */
    private static Bitmap round(Bitmap source) {
        Bitmap out = Bitmap.createBitmap(ICON_SIZE, ICON_SIZE, Bitmap.Config.ARGB_8888);
        BitmapShader shader = new BitmapShader(source, Shader.TileMode.CLAMP, Shader.TileMode.CLAMP);
        Matrix matrix = new Matrix();
        matrix.setScale((float) ICON_SIZE / source.getWidth(), (float) ICON_SIZE / source.getHeight());
        shader.setLocalMatrix(matrix);
        Paint paint = new Paint(Paint.ANTI_ALIAS_FLAG | Paint.FILTER_BITMAP_FLAG);
        paint.setShader(shader);
        float radius = ICON_SIZE / 2f;
        new Canvas(out).drawCircle(radius, radius, radius, paint);
        return out;
    }
}
