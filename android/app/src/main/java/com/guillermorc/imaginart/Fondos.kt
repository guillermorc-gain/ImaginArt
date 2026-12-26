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
        apuntarHuella(c, final)
        // Para ponerlo a mano si la marca no deja (ponerAMano)
        File(c.cacheDir, "compartir").apply { mkdirs() }.let { d -> File(d, "fondo.jpg").outputStream().use { final.compress(Bitmap.CompressFormat.JPEG, 97, it) } }
        // Uno y luego otro: hay móviles (Samsung) que, pidiendo los dos a la vez, solo cambian el de inicio
        val inicio = if (donde != "bloqueo") cambiar(c, "inicio") { wm.setBitmap(final, null, true, WallpaperManager.FLAG_SYSTEM) } else null
        val bloqueo = if (donde != "inicio") cambiar(c, "bloqueo") { wm.setBitmap(final, null, true, WallpaperManager.FLAG_LOCK) }
            // Otra vez, por el otro camino que tiene Android
            || cambiar(c, "bloqueo") { File(c.cacheDir, "compartir/fondo.jpg").inputStream().use { wm.setStream(it, null, true, WallpaperManager.FLAG_LOCK) } } else null
        if (inicio == false && bloqueo != true) throw IllegalStateException("Android no ha dejado cambiar el fondo")
        apuntarMio(c, listOfNotNull("inicio".takeIf { inicio == true }, "bloqueo".takeIf { bloqueo == true }))
        JSONObject().put("ok", true).put("ancho", w).put("alto", h).put("original", "${img.width}x${img.height}").put("inicio", inicio ?: JSONObject.NULL).put("bloqueo", bloqueo ?: JSONObject.NULL)
    }

    /** Cambia uno de los dos fondos y mira si ha cambiado de verdad (Android le da un número nuevo a cada fondo). */
    private suspend fun cambiar(c: Context, parte: String, f: () -> Unit): Boolean {
        val antes = numero(c, parte)
        if (runCatching(f).isFailure) return false
        repeat(12) { val n = numero(c, parte); if (n > 0 && n != antes) return true; kotlinx.coroutines.delay(120) }
        return false
    }

    /**
     * El último fondo, a la pantalla de Android (la de cada marca) para ponerlo a mano en inicio o en bloqueo: sirve en
     * todos los móviles, también cuando la marca no deja que lo cambie una app.
     */
    fun ponerAMano(a: android.app.Activity): Boolean {
        val f = File(a.cacheDir, "compartir/fondo.jpg"); if (!f.exists()) return false
        val uri = androidx.core.content.FileProvider.getUriForFile(a, "${a.packageName}.archivos", f)
        val i = Intent(Intent.ACTION_ATTACH_DATA).setDataAndType(uri, "image/jpeg").putExtra("mimeType", "image/jpeg").addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
        i.clipData = android.content.ClipData.newRawUri("fondo", uri)
        return runCatching { a.startActivity(Intent.createChooser(i, "Poner de fondo con…")) }.isSuccess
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
    // Cada vez que ImaginArt va a cambiar el fondo se guarda el que hay, si no es suyo. Las copias no se pisan: se guardan
    // las últimas y siempre la primera, y al volver se puede elegir. Una copia: { id, en, inicio: 'foto' | 'vivo:…',
    // bloqueo: 'foto' | 'igual', de_inicio, de_bloqueo } y sus archivos original/<id>-inicio y original/<id>-bloqueo.
    // Es de ImaginArt si tiene el número que le dio Android al ponerlo o si la imagen es una de las que ha puesto (hay
    // marcas que le cambian el número después).
    private const val MAXIMO = 6
    private fun prefs(c: Context) = c.getSharedPreferences("fondos", Context.MODE_PRIVATE)
    private fun flag(p: String) = if (p == "inicio") WallpaperManager.FLAG_SYSTEM else WallpaperManager.FLAG_LOCK
    private fun numero(c: Context, p: String) = runCatching { WallpaperManager.getInstance(c).getWallpaperId(flag(p)) }.getOrDefault(-1)
    private fun esMio(c: Context, p: String) = prefs(c).let { it.contains("mio_$p") && it.getInt("mio_$p", -1) == numero(c, p) }
    private fun apuntarMio(c: Context, partes: List<String>) = prefs(c).edit().apply { partes.forEach { putInt("mio_$it", numero(c, it)) } }.apply()
    private fun archivo(c: Context, id: String, parte: String) = File(c.filesDir, "original/$id-$parte").apply { parentFile?.mkdirs() }

    /** La imagen en 8 × 16 grises: basta para saber si dos fondos son el mismo aunque cambien de tamaño o de formato. */
    private fun huella(b: Bitmap): IntArray {
        val m = Bitmap.createScaledBitmap(Bitmap.createScaledBitmap(b, 64, 128, true), 8, 16, true); val r = IntArray(128)
        for (y in 0 until 16) for (x in 0 until 8) { val p = m.getPixel(x, y); r[y * 8 + x] = (android.graphics.Color.red(p) * 30 + android.graphics.Color.green(p) * 59 + android.graphics.Color.blue(p) * 11) / 100 }
        return r
    }
    private fun huellas(c: Context) = prefs(c).getString("huellas", "").orEmpty().split(';').filter { it.isNotBlank() }
    private fun apuntarHuella(c: Context, b: Bitmap) = prefs(c).edit().putString("huellas", (listOf(huella(b).joinToString(",")) + huellas(c)).distinct().take(40).joinToString(";")).apply()
    private fun loPusoImaginArt(c: Context, f: File) = runCatching {
        val h = huella(Fotos.cargar(f.readBytes(), 200, 400, f))
        huellas(c).any { t -> val o = t.split(','); o.size == h.size && h.indices.sumOf { kotlin.math.abs(h[it] - o[it].toInt()) } / h.size < 7 }
    }.getOrDefault(false)

    private fun copias(c: Context): MutableList<JSONObject> {
        val p = prefs(c)
        // La copia única de las versiones anteriores
        if (!p.contains("copias")) {
            val viejo = File(c.filesDir, "original/fondo-inicio.png"); val que = p.getString("antes_inicio", null) ?: if (viejo.exists()) "foto" else null
            val l = org.json.JSONArray()
            if (que != null && (que != "foto" || viejo.exists())) {
                viejo.takeIf { it.exists() }?.renameTo(archivo(c, "c0", "inicio"))
                val otro = File(c.filesDir, "original/fondo-bloqueo.png").takeIf { it.exists() }?.renameTo(archivo(c, "c0", "bloqueo")) == true
                l.put(JSONObject().put("id", "c0").put("en", System.currentTimeMillis()).put("inicio", que).put("bloqueo", if (otro) "foto" else "igual").put("de_inicio", p.getInt("de_inicio", -2)).put("de_bloqueo", p.getInt("de_bloqueo", -2)))
            }
            p.edit().putString("copias", l.toString()).commit()
        }
        val a = org.json.JSONArray(p.getString("copias", "[]")); return MutableList(a.length()) { a.getJSONObject(it) }
    }
    private fun guardarCopias(c: Context, l: List<JSONObject>) {
        // La más nueva, delante. La primera de todas (la última de la lista) no se borra nunca
        val quedan = if (l.size <= MAXIMO) l else l.take(MAXIMO - 1) + l.last()
        (l - quedan.toSet()).forEach { x -> listOf("inicio", "bloqueo").forEach { archivo(c, x.getString("id"), it).delete() } }
        prefs(c).edit().putString("copias", org.json.JSONArray(quedan).toString()).commit()
    }

    /** ¿Deja Android leer el fondo? Desde Android 13, solo con «Acceso a todos los archivos». */
    fun puedeLeer(c: Context) = if (Build.VERSION.SDK_INT >= 33) Environment.isExternalStorageManager()
        else c.checkSelfPermission(android.Manifest.permission.READ_EXTERNAL_STORAGE) == android.content.pm.PackageManager.PERMISSION_GRANTED

    private fun leer(c: Context, parte: String, destino: File): Boolean {
        val wm = WallpaperManager.getInstance(c)
        // El archivo tal cual, sin perder calidad; si la marca no lo da, lo que se ve
        @Suppress("MissingPermission")
        val ok = runCatching { wm.getWallpaperFile(flag(parte))?.let { d -> android.os.ParcelFileDescriptor.AutoCloseInputStream(d).use { e -> destino.outputStream().use { e.copyTo(it) } }; destino.length() > 0 } ?: false }.getOrDefault(false)
            || (Build.VERSION.SDK_INT >= 34 || parte == "inicio") && runCatching {
                @Suppress("MissingPermission", "DEPRECATION")
                val d = if (Build.VERSION.SDK_INT >= 34) wm.getDrawable(flag(parte)) else wm.drawable
                (d as? BitmapDrawable)?.bitmap?.let { b -> destino.outputStream().use { b.compress(Bitmap.CompressFormat.PNG, 100, it) }; true } ?: false
            }.getOrDefault(false)
        if (!ok) destino.delete()
        return ok
    }

    /**
     * Guarda el fondo que hay, si no lo puso ImaginArt. listo: ya se puede cambiar. Si no: permiso dice si falta el de
     * Android; con permiso y sin copia, es que la marca no deja leerlo y hay que elegir la foto.
     */
    suspend fun guardarAntes(c: Context): JSONObject = withContext(Dispatchers.IO) {
        val wm = WallpaperManager.getInstance(c); val l = copias(c)
        if (esMio(c, "inicio") && esMio(c, "bloqueo")) return@withContext estado(c).put("listo", true)
        val nI = numero(c, "inicio"); val nB = numero(c, "bloqueo")
        if (l.any { it.optInt("de_inicio", -2) == nI && it.optInt("de_bloqueo", -2) == nB }) return@withContext estado(c).put("listo", true)
        // Un fondo animado no es una foto: se apunta cuál era
        val vivo = runCatching { wm.wallpaperInfo?.component?.flattenToString() }.getOrNull()
        val id = "c${System.currentTimeMillis().toString(36)}"; val fI = archivo(c, id, "inicio"); val fB = archivo(c, id, "bloqueo")
        val lee = puedeLeer(c)
        val hayI = vivo != null || (lee && leer(c, "inicio", fI)); val hayB = nB > 0 && lee && leer(c, "bloqueo", fB)
        val mioI = esMio(c, "inicio") || (fI.exists() && loPusoImaginArt(c, fI)); val mioB = esMio(c, "bloqueo") || (fB.exists() && loPusoImaginArt(c, fB)) || (nB < 0 && mioI)
        if (mioI && mioB) { fI.delete(); fB.delete(); apuntarMio(c, listOf("inicio", "bloqueo")); return@withContext estado(c).put("listo", true) }
        // Uno es de ImaginArt y el otro no: del suyo vale el de la copia de antes
        val otra = l.firstOrNull()
        if (mioI) { fI.delete(); otra?.let { archivo(c, it.getString("id"), "inicio").takeIf { f -> f.exists() }?.copyTo(fI, true) } }
        // El de inicio ya es de ImaginArt y no hay copia, pero el de bloqueo sigue siendo el tuyo: ese vale para los dos
        if (mioI && otra == null && fB.exists() && !mioB) fB.copyTo(fI, true)
        if (mioB) { fB.delete(); otra?.let { archivo(c, it.getString("id"), "bloqueo").takeIf { f -> f.exists() }?.copyTo(fB, true) } }
        val inicio = if (mioI) (otra?.optString("inicio") ?: "foto").takeIf { it.startsWith("vivo:") || fI.exists() } else if (vivo != null) "vivo:$vivo" else if (hayI) "foto" else null
        if (inicio == null || (nB > 0 && !hayB && !mioB)) {
            // Sin copia de alguno de los dos no se sigue sin preguntar
            fI.delete(); fB.delete()
            return@withContext estado(c).put("listo", false).put("permiso", lee)
        }
        l.add(0, JSONObject().put("id", id).put("en", System.currentTimeMillis()).put("inicio", inicio).put("bloqueo", if (fB.exists()) "foto" else "igual").put("de_inicio", nI).put("de_bloqueo", nB))
        guardarCopias(c, l)
        estado(c).put("listo", true).put("permiso", lee)
    }

    /** El fondo de antes, elegido a mano (una foto de la galería), para inicio y bloqueo. */
    suspend fun elegirAntes(c: Context, url: String): JSONObject = withContext(Dispatchers.IO) {
        val l = copias(c); val id = "c${System.currentTimeMillis().toString(36)}"; archivo(c, id, "inicio").writeBytes(Red.bytes(c, url))
        l.add(0, JSONObject().put("id", id).put("en", System.currentTimeMillis()).put("inicio", "foto").put("bloqueo", "igual").put("de_inicio", numero(c, "inicio")).put("de_bloqueo", numero(c, "bloqueo")))
        guardarCopias(c, l); estado(c)
    }

    /** Las copias que hay: { copias: [{ id, en, inicio, bloqueo, vista_inicio, vista_bloqueo }], puedeLeer }. */
    suspend fun estado(c: Context): JSONObject = withContext(Dispatchers.IO) {
        val a = org.json.JSONArray()
        for (x in copias(c)) {
            val r = JSONObject().put("id", x.getString("id")).put("en", x.optLong("en"))
            for (parte in listOf("inicio", "bloqueo")) {
                r.put(parte, x.optString(parte).substringBefore(':'))
                val f = archivo(c, x.getString("id"), parte); if (!f.exists()) continue
                runCatching {
                    val b = Fotos.cargar(f.readBytes(), 200, 400, f); val s = java.io.ByteArrayOutputStream()
                    Bitmap.createScaledBitmap(b, 200, (b.height * 200f / b.width).toInt().coerceAtLeast(1), true).compress(Bitmap.CompressFormat.JPEG, 80, s)
                    r.put("vista_$parte", "data:image/jpeg;base64," + android.util.Base64.encodeToString(s.toByteArray(), android.util.Base64.NO_WRAP))
                }
            }
            a.put(r)
        }
        JSONObject().put("copias", a).put("puedeLeer", puedeLeer(c)).put("mio", esMio(c, "inicio") || esMio(c, "bloqueo"))
    }

    /**
     * Vuelve al fondo de una copia (id; si no se dice, la última). Sin copias no toca nada y lo dice ({ sinCopia }): el de
     * fábrica solo se pone si se pide. Responde si ha cambiado de verdad cada uno ({ inicio, bloqueo }).
     */
    suspend fun restaurar(c: Context, fabrica: Boolean, id: String = ""): JSONObject = withContext(Dispatchers.IO) {
        val wm = WallpaperManager.getInstance(c); val p = prefs(c); val l = copias(c)
        if (fabrica) { runCatching { wm.clear(WallpaperManager.FLAG_SYSTEM) }; runCatching { wm.clear(WallpaperManager.FLAG_LOCK) }; p.edit().remove("mio_inicio").remove("mio_bloqueo").apply(); return@withContext JSONObject().put("ok", true).put("deFabrica", true) }
        val x = l.firstOrNull { it.getString("id") == id } ?: l.firstOrNull() ?: return@withContext JSONObject().put("ok", false).put("sinCopia", true)
        val vivo = x.optString("inicio").takeIf { it.startsWith("vivo:") }?.removePrefix("vivo:")
        val fI = archivo(c, x.getString("id"), "inicio"); val fB = archivo(c, x.getString("id"), "bloqueo").takeIf { it.exists() } ?: fI
        if (vivo == null && !fI.exists()) return@withContext JSONObject().put("ok", false).put("sinCopia", true)
        suspend fun poner(f: File, parte: String) = cambiar(c, parte) { f.inputStream().use { wm.setStream(it, null, true, flag(parte)) } }
            || cambiar(c, parte) { val (w, h) = Movil.pantalla(c); wm.setBitmap(Fotos.cargar(f.readBytes(), w, h, f), null, true, flag(parte)) }
        val inicio = vivo != null || poner(fI, "inicio"); val bloqueo = if (fB.exists()) poner(fB, "bloqueo") else true
        // Por si hay que ponerlo a mano
        fB.takeIf { it.exists() }?.let { f -> runCatching { File(c.cacheDir, "compartir").mkdirs(); File(c.cacheDir, "compartir/fondo.jpg").outputStream().use { s -> val (w, h) = Movil.pantalla(c); Fotos.cargar(f.readBytes(), w, h, f).compress(Bitmap.CompressFormat.JPEG, 97, s) } } }
        // Lo que hay ahora vuelve a ser lo tuyo
        x.put("de_inicio", numero(c, "inicio")).put("de_bloqueo", numero(c, "bloqueo")); guardarCopias(c, l)
        p.edit().remove("mio_inicio").remove("mio_bloqueo").apply()
        // Un fondo animado solo lo puede poner la persona: se abre el suyo, con el botón de Android
        if (vivo != null) withContext(Dispatchers.Main) { runCatching {
            c.startActivity(Intent(WallpaperManager.ACTION_CHANGE_LIVE_WALLPAPER).putExtra(WallpaperManager.EXTRA_LIVE_WALLPAPER_COMPONENT, android.content.ComponentName.unflattenFromString(vivo)).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) } }
        JSONObject().put("ok", inicio || bloqueo).put("inicio", inicio).put("bloqueo", bloqueo).put("vivo", vivo != null)
    }

    /** Abre el permiso de Android para poder leer el fondo que hay. */
    fun pedirPermiso(a: MainActivity) {
        if (Build.VERSION.SDK_INT >= 33) runCatching { a.startActivity(Intent(Settings.ACTION_MANAGE_APP_ALL_FILES_ACCESS_PERMISSION, android.net.Uri.parse("package:${a.packageName}"))) }
            .onFailure { runCatching { a.startActivity(Intent(Settings.ACTION_MANAGE_ALL_FILES_ACCESS_PERMISSION)) } }
        else a.requestPermissions(arrayOf(android.Manifest.permission.READ_EXTERNAL_STORAGE), 7)
    }
}
