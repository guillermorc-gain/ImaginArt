package com.guillermorc.imaginart

import android.app.WallpaperManager
import android.content.Context
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.ColorMatrix
import android.graphics.ColorMatrixColorFilter
import android.graphics.Paint
import android.graphics.Rect
import android.graphics.drawable.BitmapDrawable
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import org.json.JSONObject
import java.io.File

/**
 * El fondo de pantalla: la imagen se descarga en su calidad original, se recorta justo a la pantalla de este móvil
 * (por el punto que se eligió), se escala con filtrado de alta calidad y se le aplica el filtro de la versión del tema
 * (vivo, noche, pastel, duotono). Antes de cambiarlo por primera vez se guarda una copia del que había.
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

    /**
     * Copia del fondo que hay ahora (para volver a él). Android 13 o más no deja leerlo a las apps: entonces se volverá
     * al fondo de fábrica de la marca.
     */
    suspend fun guardarOriginal(c: Context): JSONObject = withContext(Dispatchers.IO) {
        val wm = WallpaperManager.getInstance(c)
        var ok = false
        for ((cual, flag) in listOf("inicio" to WallpaperManager.FLAG_SYSTEM, "bloqueo" to WallpaperManager.FLAG_LOCK)) {
            runCatching {
                @Suppress("MissingPermission", "DEPRECATION")
                val d = (if (android.os.Build.VERSION.SDK_INT >= 34) wm.getDrawable(flag) else if (flag == WallpaperManager.FLAG_SYSTEM) wm.drawable else null) as? BitmapDrawable
                d?.bitmap?.let { b -> original(c, cual).apply { parentFile?.mkdirs() }.outputStream().use { b.compress(Bitmap.CompressFormat.PNG, 100, it) }; ok = true }
            }
        }
        JSONObject().put("ok", ok)
    }

    /** Vuelve al fondo de antes (si se guardó) o al de fábrica. */
    suspend fun restaurar(c: Context, donde: String): JSONObject = withContext(Dispatchers.IO) {
        val wm = WallpaperManager.getInstance(c)
        val partes = when (donde) { "inicio" -> listOf("inicio"); "bloqueo" -> listOf("bloqueo"); else -> listOf("inicio", "bloqueo") }
        var deFabrica = false
        for (p in partes) {
            val flag = if (p == "inicio") WallpaperManager.FLAG_SYSTEM else WallpaperManager.FLAG_LOCK
            val f = original(c, p)
            if (f.exists()) android.graphics.BitmapFactory.decodeFile(f.path)?.let { wm.setBitmap(it, null, true, flag) }
            else if (p == "bloqueo" && original(c, "inicio").exists()) android.graphics.BitmapFactory.decodeFile(original(c, "inicio").path)?.let { wm.setBitmap(it, null, true, flag) }
            else { wm.clear(flag); deFabrica = true }
        }
        JSONObject().put("ok", true).put("deFabrica", deFabrica)
    }
}
