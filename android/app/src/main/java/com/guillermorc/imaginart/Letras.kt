package com.guillermorc.imaginart

import android.content.Context
import android.graphics.Typeface
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import org.json.JSONObject
import java.io.File

/** Las letras descargadas (TTF/OTF), para la pantalla de inicio de ImaginArt. */
object Letras {
    private fun carpeta(c: Context) = File(c.filesDir, "letras").apply { mkdirs() }
    private fun archivo(c: Context, familia: String) = File(carpeta(c), familia.replace(Regex("[^A-Za-z0-9 _-]"), "").trim().ifBlank { "letra" } + ".ttf")

    suspend fun instalar(c: Context, familia: String, url: String): JSONObject = withContext(Dispatchers.IO) {
        val f = archivo(c, familia)
        if (!f.exists() || f.length() == 0L) f.writeBytes(Red.bytes(c, url, 30L * 1024 * 1024))
        // Comprueba que Android la puede usar
        runCatching { Typeface.createFromFile(f) }.getOrElse { f.delete(); throw IllegalStateException("Android no puede usar esa letra") }
        JSONObject().put("ok", true).put("tam", f.length())
    }

    /** La letra (o null: la del sistema). */
    fun tipo(c: Context, familia: String?): Typeface? = familia?.takeIf { it.isNotBlank() }?.let { archivo(c, it) }?.takeIf { it.exists() }
        ?.let { runCatching { Typeface.createFromFile(it) }.getOrNull() }
}
