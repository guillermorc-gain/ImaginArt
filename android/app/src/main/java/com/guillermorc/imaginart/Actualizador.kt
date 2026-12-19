package com.guillermorc.imaginart

import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.pm.PackageInstaller
import android.net.Uri
import android.os.Build
import android.provider.Settings
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import java.io.File
import java.net.HttpURLConnection
import java.net.URL

/** Actualizar desde la app: descarga la APK nueva (enlace del servicio de actualizaciones) y la instala. */
object Actualizador {
    suspend fun actualizar(c: Context, url: String, nombre: String, progreso: (String) -> Unit) {
        val app = c.applicationContext
        if (Build.VERSION.SDK_INT >= 26 && !app.packageManager.canRequestPackageInstalls()) {
            progreso("Permite «Instalar apps desconocidas» para ImaginArt y vuelve a pulsar Actualizar.")
            c.startActivity(Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:${app.packageName}")))
            return
        }
        try {
            val apk = descargar(app, url) { p -> progreso("Descargando $nombre… $p %") }
            progreso("Instalando $nombre…")
            withContext(Dispatchers.IO) { instalar(app, apk) }
        } catch (e: Exception) {
            progreso("No se pudo actualizar: ${e.message}")
        }
    }

    private suspend fun descargar(c: Context, url0: String, progreso: (Int) -> Unit): File = withContext(Dispatchers.IO) {
        val dir = File(c.cacheDir, "actualizacion").apply { deleteRecursively(); mkdirs() }
        val destino = File(dir, "ImaginArt.apk")
        var url = URL(url0)
        repeat(6) {
            val con = url.openConnection() as HttpURLConnection
            con.instanceFollowRedirects = false
            con.connectTimeout = 15_000; con.readTimeout = 30_000
            val codigo = con.responseCode
            if (codigo in 300..399) { url = URL(url, con.getHeaderField("Location")); con.disconnect(); return@repeat }
            if (codigo != 200) throw IllegalStateException("HTTP $codigo")
            val total = con.contentLengthLong
            var leido = 0L; var ultimo = -1
            con.inputStream.use { e -> destino.outputStream().use { s ->
                val buf = ByteArray(64 * 1024)
                while (true) {
                    val n = e.read(buf); if (n < 0) break
                    s.write(buf, 0, n); leido += n
                    val p = if (total > 0) (leido * 100 / total).toInt() else 0
                    if (p >= ultimo + 10) { ultimo = p; withContext(Dispatchers.Main) { progreso(p) } }
                }
            } }
            return@withContext destino
        }
        throw IllegalStateException("Demasiadas redirecciones")
    }

    private fun instalar(c: Context, apk: File) {
        val inst = c.packageManager.packageInstaller
        val params = PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL).apply {
            setAppPackageName(c.packageName)
            if (Build.VERSION.SDK_INT >= 31) setRequireUserAction(PackageInstaller.SessionParams.USER_ACTION_NOT_REQUIRED)
        }
        val id = inst.createSession(params)
        inst.openSession(id).use { s ->
            s.openWrite("ImaginArt.apk", 0, apk.length()).use { out -> apk.inputStream().use { it.copyTo(out) }; s.fsync(out) }
            val aviso = PendingIntent.getBroadcast(c, id, Intent(c, Instalacion::class.java), PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_MUTABLE)
            s.commit(aviso.intentSender)
        }
    }

    fun limpiar(c: Context) { File(c.cacheDir, "actualizacion").deleteRecursively() }
}

/** El instalador de Android: si pide tu confirmación, se enseña encima de la app. */
class Instalacion : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        if (intent.getIntExtra(PackageInstaller.EXTRA_STATUS, -1) == PackageInstaller.STATUS_PENDING_USER_ACTION) {
            @Suppress("DEPRECATION")
            val confirmar = if (Build.VERSION.SDK_INT >= 33) intent.getParcelableExtra(Intent.EXTRA_INTENT, Intent::class.java) else intent.getParcelableExtra(Intent.EXTRA_INTENT)
            confirmar?.let { context.startActivity(it.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) }
        }
    }
}
