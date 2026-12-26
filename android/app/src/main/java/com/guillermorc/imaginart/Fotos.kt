package com.guillermorc.imaginart

import android.content.Context
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.net.Uri
import android.os.Build
import android.util.Base64
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import org.json.JSONObject
import java.io.ByteArrayOutputStream
import java.io.File

/**
 * Las fotos de la gente: se copian enteras (sin perder calidad) a la carpeta de la app y la página las ve en
 * https://appassets.androidplatform.net/local/fotos/… Para compartir un tema se preparan en WebP de alta calidad.
 */
object Fotos {
    fun carpeta(c: Context) = File(c.filesDir, "local").apply { mkdirs() }
    private fun fotos(c: Context) = File(carpeta(c), "fotos").apply { mkdirs() }
    private const val BASE = "https://appassets.androidplatform.net/local/"

    suspend fun guardar(c: Context, uri: Uri): JSONObject = withContext(Dispatchers.IO) {
        val tipo = c.contentResolver.getType(uri) ?: "image/jpeg"
        val ext = when { "png" in tipo -> "png"; "webp" in tipo -> "webp"; "heic" in tipo || "heif" in tipo -> "heic"; else -> "jpg" }
        val id = "f${System.currentTimeMillis().toString(36)}"
        var archivo = File(fotos(c), "$id.$ext")
        c.contentResolver.openInputStream(uri)!!.use { e -> archivo.outputStream().use { e.copyTo(it) } }
        // HEIC: el WebView no siempre lo enseña, se pasa a JPEG de máxima calidad
        if (ext == "heic") {
            val b = BitmapFactory.decodeFile(archivo.path) ?: throw IllegalStateException("No se pudo leer la foto")
            val j = File(fotos(c), "$id.jpg"); j.outputStream().use { b.compress(Bitmap.CompressFormat.JPEG, 97, it) }; archivo.delete(); archivo = j
        }
        val op = BitmapFactory.Options().apply { inJustDecodeBounds = true }
        BitmapFactory.decodeFile(archivo.path, op)
        if (op.outWidth <= 0) { archivo.delete(); throw IllegalStateException("Eso no es una foto") }
        val (w, h) = orientada(archivo, op.outWidth, op.outHeight)
        JSONObject().put("id", archivo.name).put("url", BASE + "fotos/" + archivo.name).put("ancho", w).put("alto", h)
            .put("miniatura", miniaturaDe(cargar(archivo.readBytes(), 700, 700, archivo), 700))
    }

    /** Ancho y alto como se ve la foto (girada según su EXIF). */
    private fun orientada(f: File, w: Int, h: Int): Pair<Int, Int> {
        val o = runCatching { android.media.ExifInterface(f.path).getAttributeInt(android.media.ExifInterface.TAG_ORIENTATION, 1) }.getOrDefault(1)
        return if (o in 5..8) h to w else w to h
    }

    /** Decodifica sin pasarse de memoria: al menos minW × minH (si la foto llega), girada según su EXIF. */
    fun cargar(bytes: ByteArray, minW: Int, minH: Int, archivo: File? = null): Bitmap {
        val op = BitmapFactory.Options().apply { inJustDecodeBounds = true }
        BitmapFactory.decodeByteArray(bytes, 0, bytes.size, op)
        if (op.outWidth <= 0) throw IllegalStateException("No es una imagen")
        var s = 1
        while (op.outWidth / (s * 2) >= minW && op.outHeight / (s * 2) >= minH) s *= 2
        val b = BitmapFactory.decodeByteArray(bytes, 0, bytes.size, BitmapFactory.Options().apply { inSampleSize = s; inPreferredConfig = Bitmap.Config.ARGB_8888 })
            ?: throw IllegalStateException("No se pudo leer la imagen")
        val o = runCatching { (archivo?.let { android.media.ExifInterface(it.path) } ?: android.media.ExifInterface(bytes.inputStream()))
            .getAttributeInt(android.media.ExifInterface.TAG_ORIENTATION, 1) }.getOrDefault(1)
        val grados = when (o) { 6 -> 90f; 3 -> 180f; 8 -> 270f; else -> 0f }
        return if (grados == 0f) b else Bitmap.createBitmap(b, 0, 0, b.width, b.height, android.graphics.Matrix().apply { postRotate(grados) }, true)
    }

    private fun miniaturaDe(b: Bitmap, lado: Int): String {
        val k = lado.toFloat() / maxOf(b.width, b.height)
        val m = if (k < 1) Bitmap.createScaledBitmap(b, maxOf(1, (b.width * k).toInt()), maxOf(1, (b.height * k).toInt()), true) else b
        val s = ByteArrayOutputStream(); m.compress(Bitmap.CompressFormat.JPEG, 88, s)
        return "data:image/jpeg;base64," + Base64.encodeToString(s.toByteArray(), Base64.NO_WRAP)
    }

    /** Una imagen (de internet o del móvil) en pequeño, para sacar sus colores. */
    suspend fun miniatura(c: Context, url: String, lado: Int): String = withContext(Dispatchers.IO) {
        val bytes = Red.bytes(c, url, 40L * 1024 * 1024)
        miniaturaDe(cargar(bytes, lado, lado, if (Red.esLocal(url)) Red.archivoLocal(c, url) else null), lado)
    }

    /**
     * Una foto de internet a buen tamaño para verla en la app (las miniaturas de algunas páginas son diminutas): se
     * descarga la original, se reduce y se guarda en la caché. Devuelve su dirección en la app.
     */
    suspend fun vista(c: Context, url: String, lado: Int): String = withContext(Dispatchers.IO) {
        val d = File(carpeta(c), "vistas").apply { mkdirs() }
        val nombre = java.security.MessageDigest.getInstance("SHA-1").digest("$url|$lado".toByteArray()).joinToString("") { "%02x".format(it) } + ".jpg"
        val f = File(d, nombre)
        if (f.exists()) f.setLastModified(System.currentTimeMillis()) else {
            val b = cargar(Red.bytes(c, url, 40L * 1024 * 1024), minOf(lado, 1200) / 2, lado); val k = lado.toFloat() / b.height
            val m = if (k < 1) Bitmap.createScaledBitmap(b, maxOf(1, (b.width * k).toInt()), lado, true) else b
            val t = File(d, "$nombre.t"); t.outputStream().use { m.compress(Bitmap.CompressFormat.JPEG, 86, it) }; t.renameTo(f)
            d.listFiles()?.sortedByDescending { it.lastModified() }?.drop(250)?.forEach { it.delete() }
        }
        BASE + "vistas/" + nombre
    }

    /** Una foto lista para subir a la nube: WebP de alta calidad, hasta 3.200 px y unos 3 MB. */
    suspend fun paraSubir(c: Context, id: String): JSONObject = withContext(Dispatchers.IO) {
        val f = File(fotos(c), File(id).name)
        if (!f.exists()) throw IllegalStateException("La foto ya no está en el móvil")
        var b = cargar(f.readBytes(), 1, 1, f)
        val k = 3200f / maxOf(b.width, b.height)
        if (k < 1) b = Bitmap.createScaledBitmap(b, (b.width * k).toInt(), (b.height * k).toInt(), true)
        var calidad = 92; var datos: ByteArray
        do {
            val s = ByteArrayOutputStream()
            @Suppress("DEPRECATION")
            b.compress(if (Build.VERSION.SDK_INT >= 30) Bitmap.CompressFormat.WEBP_LOSSY else Bitmap.CompressFormat.WEBP, calidad, s)
            datos = s.toByteArray(); calidad -= 7
        } while (datos.size > 3_000_000 && calidad > 60)
        JSONObject().put("datos", Base64.encodeToString(datos, Base64.NO_WRAP)).put("tipo", "image/webp").put("ancho", b.width).put("alto", b.height)
    }

    /** Guarda en el móvil una imagen de internet. */
    suspend fun descargar(c: Context, url: String): JSONObject = withContext(Dispatchers.IO) {
        val bytes = Red.bytes(c, url)
        val f = File(fotos(c), "d${System.currentTimeMillis().toString(36)}.jpg"); f.writeBytes(bytes)
        JSONObject().put("id", f.name).put("url", BASE + "fotos/" + f.name)
    }
}
