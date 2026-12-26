package com.guillermorc.imaginart

import android.app.WallpaperManager
import android.content.Context
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.ColorMatrix
import android.graphics.ColorMatrixColorFilter
import android.graphics.Paint
import android.graphics.Rect
import android.content.Intent
import android.graphics.drawable.BitmapDrawable
import android.os.Build
import android.os.Environment
import android.provider.Settings
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import org.json.JSONObject
import java.io.File

/**
 * El fondo de pantalla: la imagen se descarga en su calidad original, se recorta justo a la pantalla de este móvil
 * (por el punto que se eligió), se escala con filtrado de alta calidad y se le aplica el filtro de la versión del tema
 * (vivo, noche, pastel, duotono). Antes de cambiarlo se guarda una copia del que había.
 */
object Fondos {
    private fun original(c: Context, cual: String) = File(c.filesDir, "original/fondo-$cual.png")

    suspend fun poner(c: Context, m: JSONObject): JSONObject = withContext(Dispatchers.IO) {
        val url = m.getString("url")
        val donde = m.optString("donde", "ambos")
        val (w, h) = Movil.pantalla(c)
        val bytes = Red.bytes(c, url)
        val zoom = m.optDouble("zoom", 1.0).coerceIn(1.0, 4.0)
        val img = Fotos.cargar(bytes, (w * zoom).toInt(), (h * zoom).toInt(), if (Red.esLocal(url)) Red.archivoLocal(c, url) else null)
        val foco = m.optJSONObject("foco")
        val listo = recortar(img, w, h, foco?.optDouble("x", 0.5) ?: 0.5, foco?.optDouble("y", 0.5) ?: 0.5, zoom)
        val final = m.optJSONObject("filtro")?.let { filtrar(listo, it) } ?: listo
        val wm = WallpaperManager.getInstance(c)
        runCatching { wm.suggestDesiredDimensions(w, h) }
        val cual = when (donde) { "inicio" -> WallpaperManager.FLAG_SYSTEM; "bloqueo" -> WallpaperManager.FLAG_LOCK; else -> WallpaperManager.FLAG_SYSTEM or WallpaperManager.FLAG_LOCK }
        wm.setBitmap(final, null, true, cual)
        apuntarMio(c, when (donde) { "inicio" -> listOf("inicio"); "bloqueo" -> listOf("bloqueo"); else -> listOf("inicio", "bloqueo") })
        JSONObject().put("ok", true).put("ancho", w).put("alto", h).put("original", "${img.width}x${img.height}")
    }

    /** El trozo de la imagen con la forma de la pantalla, centrado en el foco, a la medida exacta. */
    private fun recortar(b: Bitmap, w: Int, h: Int, fx: Double, fy: Double, zoom: Double): Bitmap {
        val k = maxOf(w.toDouble() / b.width, h.toDouble() / b.height) * zoom
        val cw = (w / k).toInt().coerceAtMost(b.width); val ch = (h / k).toInt().coerceAtMost(b.height)
        val x = ((b.width - cw) * fx).toInt().coerceIn(0, b.width - cw)
        val y = ((b.height - ch) * fy).toInt().coerceIn(0, b.height - ch)
        val res = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888)
        Canvas(res).drawBitmap(b, Rect(x, y, x + cw, y + ch), Rect(0, 0, w, h), Paint(Paint.FILTER_BITMAP_FLAG or Paint.ANTI_ALIAS_FLAG or Paint.DITHER_FLAG))
        return res
    }

    /** El mismo filtro que la vista previa de la página (saturación, contraste, brillo, oscurecer y duotono). */
    private fun filtrar(b: Bitmap, f: JSONObject): Bitmap {
        val cm = ColorMatrix()
        if (f.has("duotono")) {
            val d = f.getJSONArray("duotono")
            val a = android.graphics.Color.parseColor(d.getString(0)); val z = android.graphics.Color.parseColor(d.getString(1))
            // Gris (luminancia) y de ahí, en línea recta, del color oscuro al claro: c = a + (z − a) · gris
            val r = (android.graphics.Color.red(z) - android.graphics.Color.red(a)) / 255f
            val g = (android.graphics.Color.green(z) - android.graphics.Color.green(a)) / 255f
            val bl = (android.graphics.Color.blue(z) - android.graphics.Color.blue(a)) / 255f
            cm.set(floatArrayOf(
                0.3f * r, 0.59f * r, 0.11f * r, 0f, android.graphics.Color.red(a).toFloat(),
                0.3f * g, 0.59f * g, 0.11f * g, 0f, android.graphics.Color.green(a).toFloat(),
                0.3f * bl, 0.59f * bl, 0.11f * bl, 0f, android.graphics.Color.blue(a).toFloat(),
                0f, 0f, 0f, 1f, 0f))
        } else {
            if (f.has("saturacion")) cm.postConcat(ColorMatrix().apply { setSaturation(f.getDouble("saturacion").toFloat()) })
            if (f.has("contraste")) { val k = f.getDouble("contraste").toFloat(); val t = 128f * (1 - k)
                cm.postConcat(ColorMatrix(floatArrayOf(k, 0f, 0f, 0f, t, 0f, k, 0f, 0f, t, 0f, 0f, k, 0f, t, 0f, 0f, 0f, 1f, 0f))) }
            var brillo = if (f.has("brillo")) f.getDouble("brillo").toFloat() else 1f
            if (f.has("oscurecer")) brillo *= (1 - f.getDouble("oscurecer").toFloat())
            if (brillo != 1f) cm.postConcat(ColorMatrix().apply { setScale(brillo, brillo, brillo, 1f) })
        }
        val res = Bitmap.createBitmap(b.width, b.height, Bitmap.Config.ARGB_8888)
        Canvas(res).drawBitmap(b, 0f, 0f, Paint(Paint.FILTER_BITMAP_FLAG).apply { colorFilter = ColorMatrixColorFilter(cm) })
        return res
    }

    // ---------- El fondo de antes ----------
    // Se guarda el que hay justo antes de que ImaginArt lo cambie, también si entre medias lo cambiaste tú: el número que
    // Android le da a cada fondo dice si el de ahora lo puso ImaginArt.
    private fun prefs(c: Context) = c.getSharedPreferences("fondos", Context.MODE_PRIVATE)
    private fun flag(p: String) = if (p == "inicio") WallpaperManager.FLAG_SYSTEM else WallpaperManager.FLAG_LOCK
    private fun numero(c: Context, p: String) = runCatching { WallpaperManager.getInstance(c).getWallpaperId(flag(p)) }.getOrDefault(-1)
    private fun esMio(c: Context, p: String) = prefs(c).let { it.contains("mio_$p") && it.getInt("mio_$p", -1) == numero(c, p) }
    private fun apuntarMio(c: Context, partes: List<String>) = prefs(c).edit().apply { partes.forEach { putInt("mio_$it", numero(c, it)) } }.apply()

    /** ¿Deja Android leer el fondo? Desde Android 13, solo con «Acceso a todos los archivos». */
    fun puedeLeer(c: Context) = if (Build.VERSION.SDK_INT >= 33) Environment.isExternalStorageManager()
        else c.checkSelfPermission(android.Manifest.permission.READ_EXTERNAL_STORAGE) == android.content.pm.PackageManager.PERMISSION_GRANTED

    private fun leer(c: Context, p: String): Boolean {
        val wm = WallpaperManager.getInstance(c); val destino = original(c, p).apply { parentFile?.mkdirs() }
        val nuevo = File(destino.path + ".nuevo")
        // El archivo tal cual, sin perder calidad; si la marca no lo da, lo que se ve
        @Suppress("MissingPermission")
        val ok = runCatching { wm.getWallpaperFile(flag(p))?.let { d -> android.os.ParcelFileDescriptor.AutoCloseInputStream(d).use { e -> nuevo.outputStream().use { e.copyTo(it) } }; nuevo.length() > 0 } ?: false }.getOrDefault(false)
            || (p == "inicio" && runCatching {
                @Suppress("MissingPermission", "DEPRECATION")
                (wm.drawable as? BitmapDrawable)?.bitmap?.let { b -> nuevo.outputStream().use { b.compress(Bitmap.CompressFormat.PNG, 100, it) }; true } ?: false
            }.getOrDefault(false))
        if (ok) { destino.delete(); nuevo.renameTo(destino) } else nuevo.delete()
        return ok
    }

    /**
     * Guarda el fondo que hay, si no lo puso ImaginArt. Responde qué falta: { listo } o { permiso: false } (Android no
     * deja leerlo todavía: la página lo pide o deja elegir la foto a mano).
     */
    suspend fun guardarAntes(c: Context): JSONObject = withContext(Dispatchers.IO) {
        val wm = WallpaperManager.getInstance(c); val p = prefs(c)
        if (esMio(c, "inicio") && esMio(c, "bloqueo")) return@withContext estado(c).put("listo", true)
        // Un fondo animado no es una foto: se apunta cuál era
        val vivo = runCatching { wm.wallpaperInfo?.component?.flattenToString() }.getOrNull()
        var falta = false
        for (parte in listOf("inicio", "bloqueo")) {
            if (esMio(c, parte)) continue
            val n = numero(c, parte)
            // Ya está guardado (o elegido a mano) el que hay ahora
            if (p.getString("antes_$parte", null) != null && p.getInt("de_$parte", -2) == n) continue
            val que = when {
                parte == "bloqueo" && n < 0 -> "igual" // el mismo que el de inicio
                parte == "inicio" && vivo != null -> "vivo:$vivo"
                puedeLeer(c) && leer(c, parte) -> "foto"
                else -> { falta = true; continue }
            }
            p.edit().putString("antes_$parte", que).putInt("de_$parte", n).apply()
        }
        if (falta && puedeLeer(c)) falta = false // con permiso y aun así no se deja: no se insiste
        estado(c).put("listo", !falta).put("permiso", puedeLeer(c))
    }

    /** El fondo de antes, elegido a mano (una foto de la galería), para inicio y bloqueo. */
    suspend fun elegirAntes(c: Context, url: String): JSONObject = withContext(Dispatchers.IO) {
        original(c, "inicio").apply { parentFile?.mkdirs() }.writeBytes(Red.bytes(c, url)); original(c, "bloqueo").delete()
        prefs(c).edit().putString("antes_inicio", "foto").putString("antes_bloqueo", "igual").putInt("de_inicio", numero(c, "inicio")).putInt("de_bloqueo", numero(c, "bloqueo")).apply()
        estado(c)
    }

    /** Lo que hay guardado: { inicio: 'foto' | 'vivo' | '', bloqueo, vista (en pequeño) }. */
    suspend fun estado(c: Context): JSONObject = withContext(Dispatchers.IO) {
        // La copia de las primeras versiones
        if (!prefs(c).contains("antes_inicio") && original(c, "inicio").exists()) prefs(c).edit().putString("antes_inicio", "foto").putString("antes_bloqueo", if (original(c, "bloqueo").exists()) "foto" else "igual").apply()
        val r = JSONObject()
        for (parte in listOf("inicio", "bloqueo")) {
            r.put(parte, prefs(c).getString("antes_$parte", "").orEmpty().substringBefore(':'))
            val f = original(c, parte)
            if (f.exists()) runCatching {
                val b = Fotos.cargar(f.readBytes(), 300, 600, f); val k = 300f / b.width
                val s = java.io.ByteArrayOutputStream(); Bitmap.createScaledBitmap(b, 300, (b.height * k).toInt().coerceAtLeast(1), true).compress(Bitmap.CompressFormat.JPEG, 82, s)
                r.put("vista_$parte", "data:image/jpeg;base64," + android.util.Base64.encodeToString(s.toByteArray(), android.util.Base64.NO_WRAP))
            }
        }
        r.put("puedeLeer", puedeLeer(c)).put("mio", esMio(c, "inicio") || esMio(c, "bloqueo"))
    }

    /**
     * Vuelve al fondo que había antes de ImaginArt. Si no se guardó no toca nada y lo dice ({ sinCopia }): el de fábrica
     * solo se pone si se pide (fabrica).
     */
    suspend fun restaurar(c: Context, fabrica: Boolean): JSONObject = withContext(Dispatchers.IO) {
        val wm = WallpaperManager.getInstance(c); val p = prefs(c); estado(c)
        val partes = listOf("inicio", "bloqueo")
        if (fabrica) { runCatching { wm.clear(WallpaperManager.FLAG_SYSTEM) }; runCatching { wm.clear(WallpaperManager.FLAG_LOCK) }; p.edit().remove("mio_inicio").remove("mio_bloqueo").apply(); return@withContext JSONObject().put("ok", true).put("deFabrica", true) }
        val antes = partes.associateWith { p.getString("antes_$it", "").orEmpty() }
        if (antes["inicio"].isNullOrEmpty()) return@withContext JSONObject().put("ok", false).put("sinCopia", true)
        val vivo = antes["inicio"]!!.takeIf { it.startsWith("vivo:") }?.removePrefix("vivo:")
        val otro = antes["bloqueo"] == "foto" && original(c, "bloqueo").exists()
        // Si el de bloqueo era el mismo, la misma foto en los dos (quitarlo pondría en algunas marcas el de fábrica)
        if (vivo == null) original(c, "inicio").inputStream().use { wm.setStream(it, null, true, if (otro) WallpaperManager.FLAG_SYSTEM else WallpaperManager.FLAG_SYSTEM or WallpaperManager.FLAG_LOCK) }
        if (otro) original(c, "bloqueo").inputStream().use { wm.setStream(it, null, true, WallpaperManager.FLAG_LOCK) }
        // Lo que hay ahora vuelve a ser lo tuyo
        p.edit().remove("mio_inicio").remove("mio_bloqueo").putInt("de_inicio", numero(c, "inicio")).putInt("de_bloqueo", numero(c, "bloqueo")).apply()
        // Un fondo animado solo lo puede poner la persona: se abre el suyo, con el botón de Android
        if (vivo != null) withContext(Dispatchers.Main) { runCatching {
            c.startActivity(Intent(WallpaperManager.ACTION_CHANGE_LIVE_WALLPAPER).putExtra(WallpaperManager.EXTRA_LIVE_WALLPAPER_COMPONENT, android.content.ComponentName.unflattenFromString(vivo)).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) } }
        JSONObject().put("ok", true).put("vivo", vivo != null)
    }

    /** Abre el permiso de Android para poder leer el fondo que hay. */
    fun pedirPermiso(a: MainActivity) {
        if (Build.VERSION.SDK_INT >= 33) runCatching { a.startActivity(Intent(Settings.ACTION_MANAGE_APP_ALL_FILES_ACCESS_PERMISSION, android.net.Uri.parse("package:${a.packageName}"))) }
            .onFailure { runCatching { a.startActivity(Intent(Settings.ACTION_MANAGE_ALL_FILES_ACCESS_PERMISSION)) } }
        else a.requestPermissions(arrayOf(android.Manifest.permission.READ_EXTERNAL_STORAGE), 7)
    }
}
