package com.guillermorc.imaginart

import android.annotation.SuppressLint
import android.content.ClipData
import android.content.ClipboardManager
import android.content.Intent
import android.graphics.Color
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.provider.Settings
import android.webkit.JavascriptInterface
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.activity.ComponentActivity
import androidx.activity.OnBackPressedCallback
import androidx.activity.enableEdgeToEdge
import androidx.activity.result.PickVisualMediaRequest
import androidx.activity.result.contract.ActivityResultContracts
import androidx.browser.customtabs.CustomTabsIntent
import androidx.core.view.ViewCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.lifecycle.lifecycleScope
import androidx.webkit.WebViewAssetLoader
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import org.json.JSONArray
import org.json.JSONObject
import java.io.File
import java.net.HttpURLConnection
import java.net.URL

/**
 * ImaginArt para Android: la pantalla (carpeta web/ del repositorio) dentro de un WebView, servida desde la APK con
 * WebViewAssetLoader (https://appassets.androidplatform.net). Las fotos guardadas en el móvil se sirven en /local/.
 * La app hace lo que la página no puede: entrar con Google, peticiones sin CORS, actualizarse, y todo lo que cambia
 * el móvil: fondo de pantalla, sonidos, iconos (pantalla de inicio de ImaginArt y accesos directos) y letras.
 */
class MainActivity : ComponentActivity() {
    private lateinit var web: WebView
    private var margenes = ""
    private val inicio = "https://appassets.androidplatform.net/assets/web/index.html"
    private var listo = false
    private val alCargar = mutableListOf<String>()

    // Elegir una foto de la galería (sin pedir permisos: el selector de Android)
    private var fotoPedida: String? = null
    private val elegirFoto = registerForActivityResult(ActivityResultContracts.PickVisualMedia()) { uri ->
        val id = fotoPedida ?: return@registerForActivityResult
        fotoPedida = null
        if (uri == null) { responder(id, JSONObject().put("error", "Sin foto")); return@registerForActivityResult }
        lifecycleScope.launch { responder(id, runCatching { Fotos.guardar(this@MainActivity, uri) }.getOrElse { JSONObject().put("error", it.message ?: "No se pudo leer la foto") }) }
    }

    // Usar la pantalla de inicio de ImaginArt: la pregunta de Android, sin salir de la app
    private var inicioPedido: String? = null
    private var pedidoEn = 0L
    private val rolInicio = registerForActivityResult(ActivityResultContracts.StartActivityForResult()) {
        val si = Movil.inicioActual(this) == packageName; val nada = System.currentTimeMillis() - pedidoEn < 700
        // Hay móviles que no enseñan la pregunta: entonces, el ajuste
        if (!si && nada) Movil.elegirInicio(this)
        inicioPedido?.let { id -> inicioPedido = null; responder(id, JSONObject().put("ok", si).put("ajustes", !si && nada)) }
    }
    private fun pedirInicio(id: String) {
        Movil.prepararInicio(this)
        val rol = if (Build.VERSION.SDK_INT >= 29) getSystemService(android.app.role.RoleManager::class.java) else null
        if (Build.VERSION.SDK_INT >= 29 && rol != null && rol.isRoleAvailable(android.app.role.RoleManager.ROLE_HOME) && !rol.isRoleHeld(android.app.role.RoleManager.ROLE_HOME)) {
            inicioPedido = id; pedidoEn = System.currentTimeMillis()
            // Un momento: Android tiene que enterarse de que ImaginArt ya se ofrece como pantalla de inicio
            web.postDelayed({ runCatching { rolInicio.launch(rol.createRequestRoleIntent(android.app.role.RoleManager.ROLE_HOME)) }.onFailure { inicioPedido = null; Movil.elegirInicio(this); responder(id, JSONObject().put("ok", false).put("ajustes", true)) } }, 350)
        } else { Movil.elegirInicio(this); responder(id, JSONObject().put("ok", false).put("ajustes", true)) }
    }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        enableEdgeToEdge()
        super.onCreate(savedInstanceState)
        Actualizador.limpiar(this)
        tokenPendiente = tokenDe(intent)
        if (savedInstanceState == null) compartido(intent)

        val cargador = WebViewAssetLoader.Builder()
            .addPathHandler("/assets/", WebViewAssetLoader.AssetsPathHandler(this))
            .addPathHandler("/local/", WebViewAssetLoader.InternalStoragePathHandler(this, Fotos.carpeta(this)))
            .build()
        web = WebView(this).apply {
            setBackgroundColor(Color.TRANSPARENT)
            settings.javaScriptEnabled = true
            settings.domStorageEnabled = true
            settings.mediaPlaybackRequiresUserGesture = false
            settings.allowFileAccess = false
            settings.allowContentAccess = false
            webViewClient = object : WebViewClient() {
                override fun onPageFinished(view: WebView, url: String?) {
                    listo = true
                    if (margenes.isNotEmpty()) view.evaluateJavascript(margenes, null)
                    tokenPendiente?.let { t -> tokenPendiente = null; entregarToken(t) }
                    alCargar.forEach { view.evaluateJavascript(it, null) }; alCargar.clear()
                }

                override fun shouldInterceptRequest(view: WebView, request: WebResourceRequest): WebResourceResponse? =
                    cargador.shouldInterceptRequest(request.url)

                override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
                    if (request.url.host == "appassets.androidplatform.net") return false
                    abrirFuera(request.url.toString())
                    return true
                }
            }
            addJavascriptInterface(Puente(), "ManagerApp")
        }
        setContentView(web)
        ViewCompat.setOnApplyWindowInsetsListener(web) { v, ins ->
            val b = ins.getInsets(WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.displayCutout())
            val teclado = ins.getInsets(WindowInsetsCompat.Type.ime()).bottom
            val d = resources.displayMetrics.density
            fun px(n: Int) = "${(n / d).toInt()}px"
            margenes = "(function(s){s.setProperty('--arriba','${px(b.top)}');s.setProperty('--abajo','${px(maxOf(b.bottom, teclado))}');" +
                "s.setProperty('--izq','${px(b.left)}');s.setProperty('--der','${px(b.right)}')})(document.documentElement.style)"
            (v as WebView).evaluateJavascript(margenes, null)
            ins
        }
        if (savedInstanceState != null) web.restoreState(savedInstanceState) else web.loadUrl(inicio)

        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                web.evaluateJavascript("window.managerAtras && window.managerAtras()") { r ->
                    if (r != "true") { isEnabled = false; onBackPressedDispatcher.onBackPressed(); isEnabled = true }
                }
            }
        })
    }

    // La vuelta del navegador al entrar con Google (si no se pudo en el propio móvil)
    private var tokenPendiente: String? = null
    private fun tokenDe(i: Intent?): String? = i?.data?.takeIf { it.scheme == "imaginart" && it.host == "entrar" }?.getQueryParameter("g")
    private fun entregarToken(t: String) = js("window.managerGoogle && window.managerGoogle(${JSONObject.quote(t)})")

    /** Una foto o un texto compartido con ImaginArt desde otra app. */
    private fun compartido(i: Intent?) {
        if (i?.action != Intent.ACTION_SEND) return
        @Suppress("DEPRECATION")
        val uri = if (Build.VERSION.SDK_INT >= 33) i.getParcelableExtra(Intent.EXTRA_STREAM, Uri::class.java) else i.getParcelableExtra(Intent.EXTRA_STREAM)
        val texto = i.getStringExtra(Intent.EXTRA_TEXT)
        lifecycleScope.launch {
            val d = when {
                uri != null -> runCatching { JSONObject().put("foto", Fotos.guardar(this@MainActivity, uri)) }.getOrNull()
                !texto.isNullOrBlank() -> JSONObject().put("texto", texto)
                else -> null
            } ?: return@launch
            val codigo = "window.managerCompartido && window.managerCompartido(${d})"
            if (listo) js(codigo) else alCargar.add(codigo)
        }
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        tokenDe(intent)?.let { entregarToken(it) }
        compartido(intent)
        intent.getStringExtra("ir")?.let { js("window.managerIr && window.managerIr(${JSONObject.quote(it)})") }
    }

    override fun onResume() {
        super.onResume()
        // Al volver (p. ej. de elegir la pantalla de inicio o de dar un permiso): la página lo vuelve a mirar
        if (::web.isInitialized) web.evaluateJavascript("window.managerVuelve && window.managerVuelve()", null)
    }

    override fun onSaveInstanceState(outState: Bundle) {
        super.onSaveInstanceState(outState)
        web.saveState(outState)
    }

    private fun js(codigo: String) = runOnUiThread { web.evaluateJavascript(codigo, null) }
    private fun responder(id: String, datos: JSONObject) = js("window.__nativo(${JSONObject.quote(id)}, ${JSONObject.quote(datos.toString())})")
    private fun abrirFuera(url: String) = runCatching { startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(url))) }
    /** Hace algo en segundo plano y responde a la página con lo que dé (o con el error). */
    private fun tarea(id: String, f: suspend () -> JSONObject) = lifecycleScope.launch {
        responder(id, try { f() } catch (e: kotlinx.coroutines.CancellationException) { throw e } catch (e: Throwable) { JSONObject().put("error", e.message ?: e.javaClass.simpleName) })
    }

    /** Lo que la página pide: window.ManagerApp.llamar(JSON). */
    inner class Puente {
        @JavascriptInterface
        fun llamar(json: String) {
            val m = runCatching { JSONObject(json) }.getOrNull() ?: return
            val id = m.optString("id")
            when (m.optString("accion")) {
                "entrarGoogle" -> lifecycleScope.launch {
                    val token = Entrar.conGoogle(this@MainActivity)
                    if (token == "") js("window.managerGoogleError && window.managerGoogleError('')")
                    else if (token != null) entregarToken(token)
                    else {
                        // Sin la cuenta de Google en el propio móvil (o sin configurar): en el navegador
                        js("window.managerEsperandoNavegador && window.managerEsperandoNavegador()")
                        runCatching { CustomTabsIntent.Builder().build().launchUrl(this@MainActivity, Uri.parse(ENTRAR)) }.onFailure { abrirFuera(ENTRAR) }
                    }
                }
                "salirGoogle" -> lifecycleScope.launch { Entrar.salir(this@MainActivity) }
                "pedir" -> tarea(id) { pedir(m) }
                "abrir" -> abrirFuera(m.optString("url"))
                "copiar" -> runOnUiThread { getSystemService(ClipboardManager::class.java).setPrimaryClip(ClipData.newPlainText("ImaginArt", m.optString("texto"))) }
                "compartir" -> runOnUiThread {
                    runCatching { startActivity(Intent.createChooser(Intent(Intent.ACTION_SEND).setType("text/plain")
                        .putExtra(Intent.EXTRA_TEXT, listOf(m.optString("texto"), m.optString("url")).filter { it.isNotBlank() }.joinToString("\n")), "Compartir")) }
                }
                "vibrar" -> runCatching { getSystemService(android.os.Vibrator::class.java)?.vibrate(android.os.VibrationEffect.createOneShot(18, 80)) }
                "version" -> {
                    val nombre = runCatching { Settings.Global.getString(contentResolver, Settings.Global.DEVICE_NAME) }.getOrNull()?.takeIf { it.isNotBlank() } ?: Build.MODEL
                    responder(id, JSONObject().put("version", BuildConfig.VERSION_NAME).put("numero", BuildConfig.VERSION_CODE).put("plataforma", "android").put("dispositivo", nombre))
                }
                "actualizar" -> lifecycleScope.launch {
                    Actualizador.actualizar(this@MainActivity, m.optString("url"), m.optString("nombre")) { texto ->
                        js("window.managerActualizando && window.managerActualizando(${JSONObject.quote(texto)})")
                    }
                }
                "tema" -> runOnUiThread {
                    val oscuro = m.optBoolean("oscuro")
                    WindowCompat.getInsetsController(window, web).isAppearanceLightNavigationBars = !oscuro
                    WindowCompat.getInsetsController(window, web).isAppearanceLightStatusBars = !oscuro
                }
                // El móvil: marca, modelo, pantalla y lo que deja cambiar
                "movil" -> tarea(id) { Movil.datos(this@MainActivity) }
                "miniatura" -> tarea(id) { JSONObject().put("datos", Fotos.miniatura(this@MainActivity, m.optString("url"), m.optInt("lado", 160))) }
                // Fondo de pantalla
                "ponerFondo" -> tarea(id) { Fondos.poner(this@MainActivity, m) }
                "restaurarFondo" -> tarea(id) { Fondos.restaurar(this@MainActivity, m.optBoolean("fabrica"), m.optString("copia")) }
                "fondoAMano" -> tarea(id) { JSONObject().put("ok", withContext(Dispatchers.Main) { Fondos.ponerAMano(this@MainActivity) }) }
                "abrirPaleta" -> tarea(id) { JSONObject().put("ok", withContext(Dispatchers.Main) { Movil.abrirEstilo(this@MainActivity, paleta = true) }) }
                "abrirBloqueo" -> tarea(id) { JSONObject().put("ok", withContext(Dispatchers.Main) { Movil.abrirEstilo(this@MainActivity, paleta = false) }) }
                "vista" -> tarea(id) { JSONObject().put("url", Fotos.vista(this@MainActivity, m.getString("url"), m.optInt("lado", 900))) }
                "guardarAntes" -> tarea(id) { Fondos.guardarAntes(this@MainActivity) }
                "elegirAntes" -> tarea(id) { Fondos.elegirAntes(this@MainActivity, m.optString("url")) }
                "estadoAntes" -> tarea(id) { Fondos.estado(this@MainActivity) }
                "permisoFondo" -> runOnUiThread { Fondos.pedirPermiso(this@MainActivity) }
                // Sonidos
                "sonidos" -> tarea(id) { Sonidos.actuales(this@MainActivity) }
                "ponerSonido" -> tarea(id) { Sonidos.poner(this@MainActivity, m.optString("url"), m.optString("tipo"), m.optString("nombre")) }
                "restaurarSonidos" -> tarea(id) { Sonidos.restaurar(this@MainActivity) }
                // Iconos y pantalla de inicio
                "apps" -> tarea(id) { JSONObject().put("apps", Iconos.apps(this@MainActivity)) }
                "guardarIconos" -> tarea(id) { Iconos.guardar(this@MainActivity, m.optString("pack"), m.optJSONObject("iconos") ?: JSONObject()) }
                "quitarIconos" -> tarea(id) { Iconos.quitar(this@MainActivity) }
                "ajustesInicio" -> Inicio.guardarAjustes(this@MainActivity, m.optString("ajustes"))
                "volverInicio" -> tarea(id) { withContext(Dispatchers.Main) { Movil.volverInicio(this@MainActivity) }; JSONObject().put("ok", true) }
                "elegirInicio" -> runOnUiThread { pedirInicio(id) }
                // Letras
                "instalarLetra" -> tarea(id) { Letras.instalar(this@MainActivity, m.optString("familia"), m.optString("url")) }
                "abrirLetrasSistema" -> tarea(id) { JSONObject().put("ok", withContext(Dispatchers.Main) { Movil.abrirLetras(this@MainActivity) }) }
                "abrirTemasMarca" -> tarea(id) { JSONObject().put("ok", withContext(Dispatchers.Main) { Movil.abrirTemas(this@MainActivity) }) }
                // Fotos del móvil
                "elegirFoto" -> runOnUiThread {
                    fotoPedida = id
                    elegirFoto.launch(PickVisualMediaRequest(ActivityResultContracts.PickVisualMedia.ImageOnly))
                }
                "fotoParaSubir" -> tarea(id) { Fotos.paraSubir(this@MainActivity, m.optString("id")) }
                "guardarImagen" -> tarea(id) { Fotos.descargar(this@MainActivity, m.optString("url")) }
            }
        }
    }

    /** Petición HTTP hecha por la app (sin CORS). */
    private suspend fun pedir(m: JSONObject): JSONObject = withContext(Dispatchers.IO) {
        try {
            val c = URL(m.getString("url")).openConnection() as HttpURLConnection
            c.requestMethod = m.optString("method", "GET")
            c.connectTimeout = 15_000
            c.readTimeout = 60_000
            c.instanceFollowRedirects = true
            c.setRequestProperty("User-Agent", AGENTE)
            m.optJSONObject("headers")?.let { h -> h.keys().forEach { k -> c.setRequestProperty(k, h.getString(k)) } }
            val cuerpo = if (m.isNull("body")) null else m.optString("body")
            if (cuerpo != null) { c.doOutput = true; c.outputStream.use { it.write(cuerpo.toByteArray()) } }
            val codigo = c.responseCode
            val texto = (if (codigo >= 400) c.errorStream else c.inputStream)?.bufferedReader()?.use { it.readText() } ?: ""
            c.disconnect()
            JSONObject().put("status", codigo).put("texto", texto)
        } catch (e: Exception) {
            JSONObject().put("error", "Sin conexión: ${e.message ?: e.javaClass.simpleName}")
        }
    }

    companion object {
        // Página del servicio de Manager Dev que entra con Google y vuelve a la app con imaginart://entrar?g=…
        const val ENTRAR = "https://manager-dev-actualizaciones.vercel.app/entrar/imaginart"
        /** Wikimedia pide que las apps digan quiénes son (sin datos de nadie). */
        val AGENTE = "ImaginArt/${BuildConfig.VERSION_NAME} (Android; temas para el movil)"
    }
}

/** Descargar de internet (o leer una foto guardada en el móvil, «/local/…»). */
object Red {
    private const val LOCAL = "https://appassets.androidplatform.net/local/"

    /** Lo que va dentro de la app (los sonidos de web/sonidos). */
    private const val DE_LA_APP = "https://appassets.androidplatform.net/assets/"

    fun esLocal(url: String) = url.startsWith(LOCAL) || url.startsWith("local/")

    fun archivoLocal(c: android.content.Context, url: String): File =
        File(Fotos.carpeta(c), url.removePrefix(LOCAL).removePrefix("local/")).canonicalFile.also {
            require(it.path.startsWith(Fotos.carpeta(c).canonicalPath)) { "Ruta no válida" }
        }

    /** Los bytes de una dirección, con un máximo (para no llenar la memoria con un archivo enorme). */
    fun bytes(c: android.content.Context, url: String, maximo: Long = 80L * 1024 * 1024): ByteArray {
        if (esLocal(url)) return archivoLocal(c, url).readBytes()
        if (url.startsWith(DE_LA_APP)) return c.assets.open(Uri.decode(url.removePrefix(DE_LA_APP).substringBefore('?'))).use { it.readBytes() }
        var u = URL(url)
        repeat(6) {
            val con = u.openConnection() as HttpURLConnection
            con.instanceFollowRedirects = false
            con.connectTimeout = 15_000; con.readTimeout = 60_000
            con.setRequestProperty("User-Agent", MainActivity.AGENTE)
            val codigo = con.responseCode
            if (codigo in 300..399) { u = URL(u, con.getHeaderField("Location")); con.disconnect(); return@repeat }
            if (codigo != 200) { con.disconnect(); throw IllegalStateException("HTTP $codigo") }
            if (con.contentLengthLong > maximo) { con.disconnect(); throw IllegalStateException("El archivo es demasiado grande") }
            return con.inputStream.use { e ->
                val s = java.io.ByteArrayOutputStream()
                val buf = ByteArray(64 * 1024); var total = 0L
                while (true) { val n = e.read(buf); if (n < 0) break; total += n; if (total > maximo) throw IllegalStateException("El archivo es demasiado grande"); s.write(buf, 0, n) }
                s.toByteArray()
            }
        }
        throw IllegalStateException("Demasiadas redirecciones")
    }
}
