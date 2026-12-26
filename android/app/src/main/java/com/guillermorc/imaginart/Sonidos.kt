package com.guillermorc.imaginart

import android.content.ContentValues
import android.content.Context
import android.content.Intent
import android.media.RingtoneManager
import android.net.Uri
import android.os.Build
import android.provider.MediaStore
import android.provider.Settings
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import org.json.JSONObject

/**
 * Tonos de llamada, notificaciones y alarma. El sonido se guarda en la carpeta de tonos del móvil (Ringtones,
 * Notifications o Alarms › ImaginArt) y se pone por defecto. Antes de cambiarlo se apunta el que había, para volver a él.
 * Android pide a la persona el permiso «Modificar ajustes del sistema» una vez.
 */
object Sonidos {
    private fun tipo(t: String) = when (t) { "llamada" -> RingtoneManager.TYPE_RINGTONE; "alarma" -> RingtoneManager.TYPE_ALARM; else -> RingtoneManager.TYPE_NOTIFICATION }
    private fun prefs(c: Context) = c.getSharedPreferences("sonidos", Context.MODE_PRIVATE)

    fun permiso(c: Context) = Settings.System.canWrite(c)

    suspend fun actuales(c: Context): JSONObject = withContext(Dispatchers.IO) {
        val r = JSONObject().put("permiso", permiso(c))
        for (t in listOf("llamada", "notificacion", "alarma")) {
            val u = RingtoneManager.getActualDefaultRingtoneUri(c, tipo(t))
            val nombre = u?.let { runCatching { RingtoneManager.getRingtone(c, it)?.getTitle(c) }.getOrNull() } ?: "Silencio"
            r.put(t, JSONObject().put("nombre", nombre).put("uri", u?.toString() ?: "").put("cambiado", prefs(c).contains("original_$t")))
        }
        r
    }

    suspend fun poner(c: Context, url: String, t: String, nombre: String): JSONObject = withContext(Dispatchers.IO) {
        if (!permiso(c)) {
            withContext(Dispatchers.Main) {
                runCatching { c.startActivity(Intent(Settings.ACTION_MANAGE_WRITE_SETTINGS, Uri.parse("package:${c.packageName}")).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) }
            }
            return@withContext JSONObject().put("permiso", false)
        }
        val bytes = Red.bytes(c, url, 15L * 1024 * 1024)
        val ext = Regex("\\.(mp3|ogg|oga|wav|m4a|flac|opus)(\\?|$)", RegexOption.IGNORE_CASE).find(url)?.groupValues?.get(1)?.lowercase() ?: "mp3"
        val mime = mapOf("mp3" to "audio/mpeg", "ogg" to "audio/ogg", "oga" to "audio/ogg", "wav" to "audio/wav", "m4a" to "audio/mp4", "flac" to "audio/flac", "opus" to "audio/ogg")[ext] ?: "audio/mpeg"
        val carpeta = when (t) { "llamada" -> "Ringtones"; "alarma" -> "Alarms"; else -> "Notifications" }
        val titulo = nombre.replace(Regex("[^\\p{L}\\p{N} ._-]"), "").take(60).ifBlank { "ImaginArt" }
        val valores = ContentValues().apply {
            put(MediaStore.MediaColumns.DISPLAY_NAME, "$titulo.$ext")
            put(MediaStore.MediaColumns.TITLE, titulo)
            put(MediaStore.MediaColumns.MIME_TYPE, mime)
            put(MediaStore.Audio.AudioColumns.IS_RINGTONE, t == "llamada")
            put(MediaStore.Audio.AudioColumns.IS_NOTIFICATION, t == "notificacion")
            put(MediaStore.Audio.AudioColumns.IS_ALARM, t == "alarma")
            put(MediaStore.Audio.AudioColumns.IS_MUSIC, false)
            if (Build.VERSION.SDK_INT >= 29) { put(MediaStore.MediaColumns.RELATIVE_PATH, "$carpeta/ImaginArt"); put(MediaStore.MediaColumns.IS_PENDING, 1) }
        }
        val coleccion = if (Build.VERSION.SDK_INT >= 29) MediaStore.Audio.Media.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY) else MediaStore.Audio.Media.EXTERNAL_CONTENT_URI
        val uri = c.contentResolver.insert(coleccion, valores) ?: throw IllegalStateException("No se pudo guardar el sonido")
        c.contentResolver.openOutputStream(uri)!!.use { it.write(bytes) }
        if (Build.VERSION.SDK_INT >= 29) c.contentResolver.update(uri, ContentValues().apply { put(MediaStore.MediaColumns.IS_PENDING, 0) }, null, null)
        // El que había antes de ImaginArt (también si entre medias lo cambiaste tú)
        val p = prefs(c); val ahora = RingtoneManager.getActualDefaultRingtoneUri(c, tipo(t))?.toString() ?: ""
        if (!p.contains("original_$t") || (p.contains("puesto_$t") && p.getString("puesto_$t", "") != ahora)) p.edit().putString("original_$t", ahora).apply()
        RingtoneManager.setActualDefaultRingtoneUri(c, tipo(t), uri)
        p.edit().putString("puesto_$t", uri.toString()).apply()
        JSONObject().put("ok", true).put("uri", uri.toString())
    }

    suspend fun restaurar(c: Context): JSONObject = withContext(Dispatchers.IO) {
        val p = prefs(c)
        if (!permiso(c) && p.all.keys.any { it.startsWith("original_") }) {
            withContext(Dispatchers.Main) { runCatching { c.startActivity(Intent(Settings.ACTION_MANAGE_WRITE_SETTINGS, Uri.parse("package:${c.packageName}")).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) } }
            return@withContext JSONObject().put("permiso", false)
        }
        var n = 0
        for (t in listOf("llamada", "notificacion", "alarma")) {
            val o = p.getString("original_$t", null) ?: continue
            RingtoneManager.setActualDefaultRingtoneUri(c, tipo(t), o.takeIf { it.isNotBlank() }?.let { Uri.parse(it) })
            p.edit().remove("original_$t").remove("puesto_$t").apply(); n++
        }
        JSONObject().put("ok", true).put("n", n)
    }
}
