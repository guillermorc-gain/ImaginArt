package com.guillermorc.imaginart

import android.content.Context
import android.content.Intent
import android.content.pm.ApplicationInfo
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.drawable.AdaptiveIconDrawable
import android.graphics.drawable.Drawable
import android.os.Build
import android.util.Base64
import androidx.core.content.pm.ShortcutInfoCompat
import androidx.core.content.pm.ShortcutManagerCompat
import androidx.core.graphics.drawable.IconCompat
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.delay
import kotlinx.coroutines.withContext
import org.json.JSONArray
import org.json.JSONObject
import java.io.ByteArrayOutputStream
import java.io.File

/**
 * Los iconos: la lista de apps instaladas (con su icono, para que la página dibuje el pack), los iconos del pack
 * guardados para la pantalla de inicio de ImaginArt, y los accesos directos con el icono nuevo en cualquier otra.
 */
object Iconos {
    fun carpeta(c: Context) = File(c.filesDir, "iconos").apply { mkdirs() }
    fun pack(c: Context): String? = c.getSharedPreferences("inicio", Context.MODE_PRIVATE).getString("pack", null)
    /** El icono del pack para una app (o null: la de siempre). */
    fun icono(c: Context, paquete: String): Bitmap? = pack(c)?.let { File(File(carpeta(c), it), "$paquete.png") }?.takeIf { it.exists() }?.let { BitmapFactory.decodeFile(it.path) }

    private fun categoria(i: ApplicationInfo): String = when (i.category) {
        ApplicationInfo.CATEGORY_GAME -> "juego"; ApplicationInfo.CATEGORY_AUDIO -> "audio"; ApplicationInfo.CATEGORY_VIDEO -> "video"
        ApplicationInfo.CATEGORY_IMAGE -> "imagen"; ApplicationInfo.CATEGORY_SOCIAL -> "social"; ApplicationInfo.CATEGORY_NEWS -> "noticias"
        ApplicationInfo.CATEGORY_MAPS -> "mapas"; ApplicationInfo.CATEGORY_PRODUCTIVITY -> "productividad"; ApplicationInfo.CATEGORY_ACCESSIBILITY -> "accesibilidad"
        else -> ""
    }

    fun lanzables(c: Context) = c.packageManager.queryIntentActivities(Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER), 0)
        .distinctBy { it.activityInfo.packageName }

    suspend fun apps(c: Context): JSONArray = withContext(Dispatchers.IO) {
        val pm = c.packageManager
        val res = JSONArray()
        lanzables(c).sortedBy { it.loadLabel(pm).toString().lowercase() }.forEach { r ->
            val i = r.activityInfo.applicationInfo
            // Los iconos adaptables se mandan enteros (sin la forma del móvil): la página les pone la del pack. Y, desde
            // Android 13, también su dibujo de un solo color, si la app lo trae
            val d = runCatching { r.loadIcon(pm) }.getOrNull()
            val adaptable = d as? AdaptiveIconDrawable
            val b = runCatching { if (adaptable != null) capas(listOf(adaptable.background, adaptable.foreground), 128) else d?.let { aBitmap(it, 128) } }.getOrNull()
            val mono = if (Build.VERSION.SDK_INT >= 33) runCatching { adaptable?.monochrome?.let { capas(listOf(it.mutate().apply { setTint(Color.WHITE) }), 128) } }.getOrNull() else null
            res.put(JSONObject().put("paquete", r.activityInfo.packageName).put("nombre", r.loadLabel(pm).toString()).put("categoria", categoria(i))
                .put("icono", b?.let { aDataUrl(it) } ?: "").put("lleno", adaptable != null).put("mono", mono?.let { aDataUrl(it) } ?: ""))
        }
        res
    }

    private fun aDataUrl(b: Bitmap) = "data:image/png;base64," + Base64.encodeToString(ByteArrayOutputStream().also { b.compress(Bitmap.CompressFormat.PNG, 100, it) }.toByteArray(), Base64.NO_WRAP)

    /** Las capas de un icono adaptable: miden 108 y se ven las 72 del centro, así que sobresalen un cuarto por cada lado. */
    private fun capas(l: List<Drawable?>, t: Int): Bitmap {
        val b = Bitmap.createBitmap(t, t, Bitmap.Config.ARGB_8888); val c = Canvas(b); val m = t / 4
        l.filterNotNull().forEach { it.setBounds(-m, -m, t + m, t + m); it.draw(c) }
        return b
    }

    fun aBitmap(d: android.graphics.drawable.Drawable, t: Int): Bitmap {
        val b = Bitmap.createBitmap(t, t, Bitmap.Config.ARGB_8888)
        d.setBounds(0, 0, t, t); d.draw(Canvas(b)); return b
    }

    private fun deDataUrl(s: String): Bitmap? = runCatching { val b = Base64.decode(s.substringAfter(","), Base64.DEFAULT); BitmapFactory.decodeByteArray(b, 0, b.size) }.getOrNull()

    suspend fun guardar(c: Context, pack: String, iconos: JSONObject): JSONObject = withContext(Dispatchers.IO) {
        val nombre = pack.replace(Regex("[^A-Za-z0-9_-]"), "").ifBlank { "pack" }
        carpeta(c).listFiles()?.forEach { if (it.name != nombre) it.deleteRecursively() }
        val dir = File(carpeta(c), nombre).apply { deleteRecursively(); mkdirs() }
        var n = 0
        iconos.keys().forEach { p ->
            val seguro = p.replace(Regex("[^A-Za-z0-9._]"), "")
            deDataUrl(iconos.getString(p))?.let { b -> File(dir, "$seguro.png").outputStream().use { b.compress(Bitmap.CompressFormat.PNG, 100, it) }; n++ }
        }
        c.getSharedPreferences("inicio", Context.MODE_PRIVATE).edit().putString("pack", nombre).apply()
        Inicio.avisar(c)
        JSONObject().put("ok", true).put("n", n)
    }

    suspend fun quitar(c: Context): JSONObject = withContext(Dispatchers.IO) {
        carpeta(c).deleteRecursively()
        c.getSharedPreferences("inicio", Context.MODE_PRIVATE).edit().remove("pack").apply()
        // Los accesos directos que creó ImaginArt también se quitan (los que deje quitar la pantalla de inicio)
        runCatching { ShortcutManagerCompat.removeAllDynamicShortcuts(c) }
        runCatching { val ids = ShortcutManagerCompat.getShortcuts(c, ShortcutManagerCompat.FLAG_MATCH_PINNED).map { it.id }; ShortcutManagerCompat.disableShortcuts(c, ids, "Ya no tiene el icono de ImaginArt") }
        Inicio.avisar(c)
        JSONObject().put("ok", true)
    }

    /** Accesos directos en la pantalla de inicio que se use, con el icono del pack. Android pregunta por cada uno. */
    suspend fun accesos(c: Context, lista: JSONArray): JSONObject {
        if (!ShortcutManagerCompat.isRequestPinShortcutSupported(c)) throw IllegalStateException("Tu pantalla de inicio no deja crear accesos directos")
        var n = 0
        for (i in 0 until lista.length()) {
            val a = lista.getJSONObject(i)
            val abrir = c.packageManager.getLaunchIntentForPackage(a.getString("paquete")) ?: continue
            val b = deDataUrl(a.getString("icono")) ?: continue
            val info = ShortcutInfoCompat.Builder(c, "icono-${a.getString("paquete")}").setShortLabel(a.optString("nombre").ifBlank { "App" })
                .setIcon(IconCompat.createWithBitmap(b)).setIntent(abrir.setAction(Intent.ACTION_MAIN)).build()
            withContext(Dispatchers.Main) { if (ShortcutManagerCompat.requestPinShortcut(c, info, null)) n++ }
            delay(700) // una pregunta detrás de otra
        }
        return JSONObject().put("ok", true).put("n", n)
    }
}
