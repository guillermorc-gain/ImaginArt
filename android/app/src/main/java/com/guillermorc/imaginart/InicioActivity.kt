package com.guillermorc.imaginart

import android.annotation.SuppressLint
import android.app.Activity
import android.app.AlertDialog
import android.appwidget.AppWidgetHost
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProviderInfo
import android.content.BroadcastReceiver
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.graphics.Bitmap
import android.graphics.Color
import android.graphics.Typeface
import android.graphics.drawable.ColorDrawable
import android.graphics.drawable.GradientDrawable
import android.net.Uri
import android.os.Bundle
import android.provider.AlarmClock
import android.provider.MediaStore
import android.provider.Settings
import android.provider.Telephony
import android.text.Editable
import android.text.TextWatcher
import android.view.GestureDetector
import android.view.Gravity
import android.view.HapticFeedbackConstants
import android.view.MotionEvent
import android.view.View
import android.view.ViewConfiguration
import android.view.ViewGroup
import android.view.inputmethod.InputMethodManager
import android.widget.BaseAdapter
import android.widget.EditText
import android.widget.FrameLayout
import android.widget.GridView
import android.widget.HorizontalScrollView
import android.widget.ImageView
import android.widget.LinearLayout
import android.widget.NumberPicker
import android.widget.PopupMenu
import android.widget.TextView
import android.widget.Toast
import androidx.core.view.ViewCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import org.json.JSONArray
import org.json.JSONObject
import kotlin.math.abs
import kotlin.math.ceil
import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt

/** Los ajustes de la pantalla de inicio (los manda la página: colores, letra, columnas…). */
object Inicio {
    private fun prefs(c: Context) = c.getSharedPreferences("inicio", Context.MODE_PRIVATE)
    fun guardarAjustes(c: Context, json: String) { prefs(c).edit().putString("ajustes", json).putLong("cambio", System.currentTimeMillis()).apply() }
    fun ajustes(c: Context): JSONObject = runCatching { JSONObject(prefs(c).getString("ajustes", "{}") ?: "{}") }.getOrDefault(JSONObject())
    fun cambio(c: Context) = prefs(c).getLong("cambio", 0)
    fun avisar(c: Context) { prefs(c).edit().putLong("cambio", System.currentTimeMillis()).apply() }
}

/** Algo puesto en el escritorio: una app o un widget, en su página y su sitio (en casillas). */
data class Pieza(val tipo: String, val paquete: String, val actividad: String, val nombre: String, val widget: Int, var pagina: Int, var x: Int, var y: Int, var w: Int, var h: Int) {
    fun json(): JSONObject = JSONObject().put("tipo", tipo).put("paquete", paquete).put("actividad", actividad).put("nombre", nombre).put("widget", widget)
        .put("pagina", pagina).put("x", x).put("y", y).put("w", w).put("h", h)
    companion object {
        fun de(j: JSONObject) = Pieza(j.optString("tipo", "app"), j.optString("paquete"), j.optString("actividad"), j.optString("nombre"), j.optInt("widget", -1),
            j.optInt("pagina"), j.optInt("x"), j.optInt("y"), j.optInt("w", 1), j.optInt("h", 1))
    }
}

/**
 * Lo que hay en el escritorio y en la barra de abajo. Se guarda aparte de los ajustes del tema: aplicar un tema, unos
 * iconos o una letra no lo toca nunca. Solo cambia cuando la persona añade, mueve o quita algo.
 * Hay uno por cada forma de tener las apps (modo: 'escritorio' todas a la vista, 'cajon' escondidas, 'ambos'), cada uno
 * con lo suyo: al pasar de una a otra y volver, todo sigue donde estaba.
 */
class Escritorio(private val c: Context, val modo: String) {
    val piezas = mutableListOf<Pieza>()
    val dock = mutableListOf<Pieza>()
    var paginas = 1
    private val prefs = c.getSharedPreferences("escritorio", Context.MODE_PRIVATE)
    private val clave = if (modo == "ambos") "datos" else "datos_$modo"
    /** Con todas las apps en el escritorio: las que la persona ha quitado (no se vuelven a poner solas). */
    val ocultas = mutableSetOf<String>()
    val nuevo get() = !prefs.contains(clave)

    init {
        runCatching {
            val d = JSONObject(prefs.getString(clave, null) ?: "{}")
            d.optJSONArray("ocultas")?.let { l -> for (i in 0 until l.length()) ocultas += l.getString(i) }
            d.optJSONArray("piezas")?.let { l -> for (i in 0 until l.length()) piezas += Pieza.de(l.getJSONObject(i)) }
            d.optJSONArray("dock")?.let { l -> for (i in 0 until l.length()) dock += Pieza.de(l.getJSONObject(i)) }
            paginas = max(d.optInt("paginas", 1), (piezas.maxOfOrNull { it.pagina } ?: 0) + 1)
        }
    }

    fun guardar() = prefs.edit().putString(clave, JSONObject().put("paginas", paginas).put("ocultas", JSONArray(ocultas.toList()))
        .put("piezas", JSONArray().also { l -> piezas.forEach { l.put(it.json()) } })
        .put("dock", JSONArray().also { l -> dock.forEach { l.put(it.json()) } }).toString()).apply()

    fun libre(pagina: Int, x: Int, y: Int, w: Int, h: Int, columnas: Int, sin: Pieza? = null) = x >= 0 && y >= 0 && x + w <= columnas && y + h <= FILAS &&
        piezas.none { it !== sin && it.pagina == pagina && x < it.x + it.w && it.x < x + w && y < it.y + it.h && it.y < y + h }

    /** El primer hueco desde una página (si no hay, en una página nueva: nunca se quita ni se mueve lo que hay). */
    fun hueco(desde: Int, w: Int, h: Int, columnas: Int): Triple<Int, Int, Int> {
        for (p in desde until paginas) for (y in 0..FILAS - h) for (x in 0..columnas - w) if (libre(p, x, y, w, h, columnas)) return Triple(p, x, y)
        paginas++
        return Triple(paginas - 1, 0, 0)
    }
    companion object { const val FILAS = 6; const val DOCK = 5; val MODOS = listOf("ambos", "cajon", "escritorio") }
}

/**
 * La pantalla de inicio de ImaginArt: un escritorio con páginas (apps y widgets donde los ponga la persona), la barra
 * de abajo y el cajón con todas las apps (deslizando hacia arriba). La persona elige dónde están las apps: todas en el
 * escritorio, como en un iPhone; escondidas en el cajón; o las suyas en el escritorio y todas en el cajón. Nada se mueve ni se quita solo: se hace manteniendo pulsado. Se elige en
 * Ajustes › Aplicaciones › Pantalla de inicio (y se quita igual).
 */
class InicioActivity : Activity() {
    private data class App(val paquete: String, val actividad: String, val nombre: String)
    private var apps = listOf<App>()
    private var filtradas = listOf<App>()
    private var visto = -1L
    private val iconos = HashMap<String, Bitmap?>()
    private lateinit var escritorio: Escritorio
    private lateinit var host: AppWidgetHost
    private lateinit var gestor: AppWidgetManager

    private lateinit var raiz: Raiz
    private lateinit var casa: LinearLayout
    private lateinit var cabecera: LinearLayout
    private lateinit var reloj: Reloj
    private lateinit var paginas: Paginas
    private lateinit var tira: LinearLayout
    private lateinit var puntos: TextView
    private lateinit var dock: LinearLayout
    private lateinit var aviso: TextView
    private lateinit var cajon: LinearLayout
    private lateinit var rejilla: GridView
    private lateinit var buscar: EditText
    private lateinit var volver: TextView

    private var letra: Typeface? = null
    private var letraNombres: Typeface? = null
    private var colorTexto = Color.WHITE
    private var superficie = Color.BLACK
    private var columnas = 4
    private var nombres = true
    private var tamano = 1.0
    private var moviendo: Pieza? = null
    private var alElegir: ((App) -> Unit)? = null // el cajón abierto para elegir una app (escritorio o barra)
    private var widgetPendiente = -1
    private val dp get() = resources.displayMetrics.density
    private fun px(n: Int) = (n * dp).toInt()
    private fun decir(t: String) = Toast.makeText(this, t, Toast.LENGTH_LONG).show()
    /** Las columnas del escritorio: las elegidas, o más si algo ya puesto las necesita (así no hay que moverlo). */
    private val cols get() = max(columnas, escritorio.piezas.maxOfOrNull { it.x + it.w } ?: 0)

    private val cambios = object : BroadcastReceiver() {
        override fun onReceive(c: Context, i: Intent) {
            // Se quita del escritorio solo si la persona ha desinstalado la app (no al actualizarse)
            if (i.action == Intent.ACTION_PACKAGE_REMOVED && !i.getBooleanExtra(Intent.EXTRA_REPLACING, false)) {
                val p = i.data?.schemeSpecificPart
                for (m in Escritorio.MODOS) if (m != escritorio.modo) Escritorio(this@InicioActivity, m).apply { if (!nuevo) { piezas.removeAll { it.paquete == p && it.tipo == "app" }; dock.removeAll { it.paquete == p }; guardar() } }
                escritorio.piezas.removeAll { it.paquete == p && it.tipo == "app" }; escritorio.dock.removeAll { it.paquete == p }; escritorio.guardar()
            }
            cargarApps(); completar(); pintar()
        }
    }

    // ---------- Vistas ----------
    /** Toda la pantalla: detecta deslizar hacia arriba (abre el cajón) y hacia abajo en el cajón (lo cierra). */
    private inner class Raiz(c: Context) : FrameLayout(c) {
        private var x0 = 0f; private var y0 = 0f; private val margen = ViewConfiguration.get(c).scaledTouchSlop * 3
        override fun onInterceptTouchEvent(e: MotionEvent): Boolean {
            if (e.actionMasked == MotionEvent.ACTION_DOWN) { x0 = e.x; y0 = e.y }
            if (e.actionMasked != MotionEvent.ACTION_MOVE || moviendo != null) return false
            val dy = e.y - y0; if (abs(dy) < margen || abs(dy) < 2 * abs(e.x - x0)) return false
            if (cajon.visibility != View.VISIBLE) { if (dy < 0 && escritorio.modo != "escritorio") { abrirCajon(); return true } }
            else if (dy > 0 && !rejilla.canScrollVertically(-1)) { cerrarCajon(); return true }
            return false
        }
        @SuppressLint("ClickableViewAccessibility") override fun onTouchEvent(e: MotionEvent): Boolean { onInterceptTouchEvent(e); return true } // empezando en un hueco también vale
    }

    /** Las páginas del escritorio, una al lado de otra: al soltar, se queda en una entera. */
    private inner class Paginas(c: Context) : HorizontalScrollView(c) {
        var actual = 0
        private var x0 = 0
        init { isHorizontalScrollBarEnabled = false; overScrollMode = View.OVER_SCROLL_NEVER }
        override fun onInterceptTouchEvent(e: MotionEvent): Boolean { if (e.actionMasked == MotionEvent.ACTION_DOWN) x0 = scrollX; return super.onInterceptTouchEvent(e) }
        override fun fling(v: Int) { /* de página en página */ }
        @SuppressLint("ClickableViewAccessibility")
        override fun onTouchEvent(e: MotionEvent): Boolean {
            val r = super.onTouchEvent(e)
            if (e.actionMasked == MotionEvent.ACTION_UP || e.actionMasked == MotionEvent.ACTION_CANCEL) {
                val d = scrollX - x0; ir(if (abs(d) > width / 8) actual + (if (d > 0) 1 else -1) else actual)
            }
            return r
        }
        fun ir(p: Int, suave: Boolean = true) {
            actual = p.coerceIn(0, escritorio.paginas - 1)
            if (suave) post { smoothScrollTo(actual * width, 0) } else post { scrollTo(actual * width, 0) }
            pintarPuntos()
        }
        override fun onSizeChanged(w: Int, h: Int, ow: Int, oh: Int) { super.onSizeChanged(w, h, ow, oh); if (w != ow || h != oh) post { pintarEscritorio() } }
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        WindowCompat.setDecorFitsSystemWindows(window, false)
        escritorio = Escritorio(this, modoElegido())
        gestor = AppWidgetManager.getInstance(this)
        host = AppWidgetHost(applicationContext, HOST)
        widgetPendiente = savedInstanceState?.getInt("widget", -1) ?: -1
        val m = px(16)

        reloj = Reloj(this).apply { setOnClickListener { runCatching { startActivity(Intent(AlarmClock.ACTION_SHOW_ALARMS)) } }; setOnLongClickListener { menuEscritorio(this); true } }
        cabecera = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; addView(reloj, LinearLayout.LayoutParams(-1, -2))
            setOnLongClickListener { menuEscritorio(this); true } }
        tira = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL }
        paginas = Paginas(this).apply { addView(tira, FrameLayout.LayoutParams(-2, -1)) }
        puntos = TextView(this).apply { gravity = Gravity.CENTER; textSize = 13f; setPadding(m, px(4), m, px(6)); setShadowLayer(6f, 0f, 1f, 0x88000000.toInt())
            contentDescription = "Abrir todas las apps"; setOnClickListener { abrirCajon() } }
        dock = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL; gravity = Gravity.CENTER; setPadding(px(10), px(10), px(10), px(10)) }
        aviso = TextView(this).apply { gravity = Gravity.CENTER; textSize = 15f; setPadding(m, px(12), m, px(12)); setTextColor(Color.WHITE); visibility = View.GONE
            background = GradientDrawable().apply { cornerRadius = 20 * dp; setColor(0xDD202028.toInt()) }; setOnClickListener { terminarMover() } }
        casa = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            addView(aviso, LinearLayout.LayoutParams(-1, -2).apply { setMargins(m, px(8), m, 0) })
            addView(cabecera, LinearLayout.LayoutParams(-1, -2))
            addView(paginas, LinearLayout.LayoutParams(-1, 0, 1f))
            addView(puntos, LinearLayout.LayoutParams(-1, -2))
            addView(dock, LinearLayout.LayoutParams(-1, -2).apply { setMargins(m, 0, m, px(8)) })
        }

        buscar = EditText(this).apply {
            hint = "Buscar apps"; textSize = 15f; setSingleLine(); setPadding(px(18), px(10), px(18), px(10))
            addTextChangedListener(object : TextWatcher {
                override fun beforeTextChanged(s: CharSequence?, a: Int, b: Int, d: Int) {}
                override fun onTextChanged(s: CharSequence?, a: Int, b: Int, d: Int) {}
                override fun afterTextChanged(s: Editable?) { filtrar() }
            })
        }
        rejilla = GridView(this).apply { verticalSpacing = px(14); clipToPadding = false; selector = ColorDrawable(Color.TRANSPARENT); setPadding(px(6), px(6), px(6), px(20)) }
        volver = TextView(this).apply { text = "↩  Volver al inicio de mi móvil"; textSize = 14f; setPadding(px(20), px(11), px(20), px(11)); setOnClickListener { volverAlMovil() } }
        cajon = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL; visibility = View.GONE; isClickable = true
            addView(buscar, LinearLayout.LayoutParams(-1, -2).apply { setMargins(m, px(14), m, px(14)) })
            addView(rejilla, LinearLayout.LayoutParams(-1, 0, 1f))
            addView(volver, LinearLayout.LayoutParams(-2, -2).apply { gravity = Gravity.CENTER_HORIZONTAL; bottomMargin = px(10) })
        }
        raiz = Raiz(this).apply { addView(casa, FrameLayout.LayoutParams(-1, -1)); addView(cajon, FrameLayout.LayoutParams(-1, -1)) }
        setContentView(raiz)
        ViewCompat.setOnApplyWindowInsetsListener(raiz) { _, ins ->
            val b = ins.getInsets(WindowInsetsCompat.Type.systemBars()); val t = ins.getInsets(WindowInsetsCompat.Type.ime()).bottom
            casa.setPadding(b.left, b.top, b.right, b.bottom); cajon.setPadding(b.left, b.top, b.right, max(b.bottom, t)); ins
        }
        rejilla.setOnItemClickListener { _, _, i, _ ->
            val a = filtradas[i]; val f = alElegir
            if (f != null) { cerrarCajon(); f(a) } else abrir(a)
        }
        rejilla.setOnItemLongClickListener { _, v, i, _ -> if (alElegir == null) menuCajon(v, filtradas[i]); true }
        registerReceiver(cambios, IntentFilter().apply { addAction(Intent.ACTION_PACKAGE_ADDED); addAction(Intent.ACTION_PACKAGE_REMOVED); addAction(Intent.ACTION_PACKAGE_CHANGED); addDataScheme("package") })
        leerAjustes(); visto = Inicio.cambio(this)
        cargarApps()
        if (escritorio.nuevo) sembrar(); completar()
        pintar()
    }

    override fun onStart() { super.onStart(); runCatching { host.startListening() } }
    override fun onStop() { super.onStop(); runCatching { host.stopListening() } }
    override fun onDestroy() { runCatching { unregisterReceiver(cambios) }; reloj.removeCallbacks(tic); super.onDestroy() }
    override fun onSaveInstanceState(o: Bundle) { super.onSaveInstanceState(o); o.putInt("widget", widgetPendiente) }

    override fun onResume() {
        super.onResume()
        if (Inicio.cambio(this) != visto) { visto = Inicio.cambio(this); leerAjustes(); cambiarModo(); iconos.clear(); filtrar(); pintar() }
        actualizarHora()
    }

    @Deprecated("Deprecated in Java")
    override fun onBackPressed() { // la pantalla de inicio no se cierra
        if (cajon.visibility == View.VISIBLE) cerrarCajon() else if (moviendo != null) terminarMover() else paginas.ir(0)
    }

    override fun onNewIntent(intent: Intent) { super.onNewIntent(intent); cerrarCajon(); terminarMover(); paginas.ir(0) }

    private fun actualizarHora() {
        reloj.actualizar()
        reloj.removeCallbacks(tic); reloj.postDelayed(tic, 60_000 - System.currentTimeMillis() % 60_000)
    }
    private val tic = Runnable { actualizarHora() }

    private fun leerAjustes() {
        val a = Inicio.ajustes(this)
        val c = a.optJSONObject("colores")
        fun color(k: String) = c?.optString(k)?.let { runCatching { Color.parseColor(it) }.getOrNull() }
        colorTexto = color("texto")?.takeIf { c?.optString("modo") == "claro" } ?: Color.WHITE
        superficie = color("superficie") ?: Color.BLACK
        letra = Letras.tipo(this, a.optString("letra").takeIf { !a.isNull("letra") })
        // Las letras de adorno, solo en el reloj: los nombres de las apps tienen que leerse
        letraNombres = Letras.tipo(this, a.optString("letraNombres").takeIf { !a.isNull("letraNombres") && it.isNotBlank() })
        columnas = a.optInt("columnas", 4).coerceIn(3, 7)
        nombres = a.optBoolean("nombres", true)
        tamano = a.optDouble("tamano", 1.0).coerceIn(0.7, 1.5)
        val modo = modoElegido()
        reloj.estilo = a.optString("relojEstilo", "lineas"); reloj.letra = letra; reloj.escala = if (modo == "escritorio") 0.62f else 1f
        reloj.color = runCatching { Color.parseColor(a.optString("relojColor")) }.getOrDefault(Color.WHITE)
        reloj.adorno = a.optString("relojAdorno").takeIf { it.startsWith("data:") }?.let { Iconos.deDataUrl(it) }
        cabecera.setPadding(0, px(if (modo == "escritorio") 10 else if (modo == "cajon") 72 else 24), 0, px(8)); reloj.actualizar()
        cabecera.visibility = if (a.optBoolean("reloj", false)) View.VISIBLE else View.GONE
        puntos.setTextColor(colorTexto)
        buscar.setTextColor(colorTexto); buscar.setHintTextColor((colorTexto and 0x00FFFFFF) or 0x99000000.toInt()); buscar.typeface = letraNombres
        buscar.background = GradientDrawable().apply { cornerRadius = 999f; setColor((superficie and 0x00FFFFFF) or 0x99000000.toInt()) }
        volver.setTextColor(colorTexto); volver.background = GradientDrawable().apply { cornerRadius = 999f; setColor((colorTexto and 0x00FFFFFF) or 0x22000000) }
        cajon.setBackgroundColor((superficie and 0x00FFFFFF) or 0xE6000000.toInt())
        dock.background = GradientDrawable().apply { cornerRadius = 28 * dp; setColor((superficie and 0x00FFFFFF) or 0x55000000) }
        dock.visibility = if (a.optBoolean("dock", true)) View.VISIBLE else View.GONE
        rejilla.numColumns = columnas
    }

    private fun cargarApps() {
        apps = Iconos.lanzables(this).map { App(it.activityInfo.packageName, it.activityInfo.name, it.loadLabel(packageManager).toString()) }
            .sortedBy { it.nombre.lowercase() }
        iconos.clear(); filtrar()
    }

    /** La primera vez: teléfono, mensajes, navegador y cámara abajo, y unas pocas apps en el escritorio. Después, solo lo que ponga la persona. */
    private fun sembrar() {
        // Si ya había otro escritorio, se empieza con su barra y sus widgets (y sus apps, si van todas a la vista)
        val otro = Escritorio(this, "ambos")
        if (escritorio.modo != "ambos" && !otro.nuevo) {
            escritorio.dock += otro.dock.map { it.copy() }
            escritorio.piezas += otro.piezas.filter { it.tipo == "widget" || escritorio.modo == "escritorio" }.map { it.copy() }
            escritorio.paginas = max(1, (escritorio.piezas.maxOfOrNull { it.pagina } ?: 0) + 1); escritorio.guardar(); return
        }
        fun deIntent(i: Intent) = i.resolveActivity(packageManager)?.packageName
        val abajo = listOf(deIntent(Intent(Intent.ACTION_DIAL)), runCatching { Telephony.Sms.getDefaultSmsPackage(this) }.getOrNull(),
            deIntent(Intent(Intent.ACTION_VIEW, Uri.parse("https://example.com"))), deIntent(Intent(MediaStore.INTENT_ACTION_STILL_IMAGE_CAMERA)))
            .mapNotNull { p -> apps.find { it.paquete == p } }.distinct()
        abajo.forEach { escritorio.dock += pieza(it) }
        if (escritorio.modo != "ambos") { escritorio.guardar(); return } // limpio, o las pone completar()
        val arriba = listOf("com.whatsapp", "com.google.android.apps.photos", "com.google.android.youtube", "com.google.android.apps.maps", "com.google.android.gm", "com.android.vending", "com.android.settings", packageName)
            .mapNotNull { p -> apps.find { it.paquete == p } }.filter { it !in abajo }
        arriba.forEachIndexed { i, a -> escritorio.piezas += pieza(a).apply { x = i % columnas; y = Escritorio.FILAS - ceil(arriba.size / columnas.toDouble()).toInt() + i / columnas } }
        escritorio.guardar()
    }
    private fun modoElegido() = Inicio.ajustes(this).optString("modo").takeIf { it in Escritorio.MODOS } ?: "ambos"
    /** Otra forma de tener las apps: se pone su escritorio, tal como se dejó. El que había se queda guardado. */
    private fun cambiarModo() {
        val m = modoElegido(); if (m == escritorio.modo) return
        terminarMover(); escritorio = Escritorio(this, m); if (escritorio.nuevo) sembrar(); completar(); paginas.ir(0, suave = false)
    }
    /** Con todas las apps en el escritorio, las que falten (recién instaladas) van al primer hueco. Lo que hay no se mueve. */
    private fun completar() {
        if (escritorio.modo != "escritorio") return
        val puestas = (escritorio.piezas.filter { it.tipo == "app" } + escritorio.dock).map { it.paquete }.toSet() + escritorio.ocultas
        val faltan = apps.filter { it.paquete !in puestas }; if (faltan.isEmpty()) return
        for (a in faltan) { val (p, x, y) = escritorio.hueco(0, 1, 1, cols); escritorio.piezas += pieza(a).apply { pagina = p; this.x = x; this.y = y } }
        escritorio.guardar()
    }
    private fun pieza(a: App) = Pieza("app", a.paquete, a.actividad, a.nombre, -1, 0, 0, 0, 1, 1)
    private fun app(p: Pieza) = apps.find { it.paquete == p.paquete }

    private fun filtrar() {
        val q = buscar.text?.toString()?.trim()?.lowercase().orEmpty()
        filtradas = if (q.isEmpty()) apps else apps.filter { it.nombre.lowercase().contains(q) }
        (rejilla.adapter as? BaseAdapter)?.notifyDataSetChanged() ?: run { rejilla.adapter = Adaptador() }
    }

    private fun pintar() { pintarEscritorio(); pintarDock(); (rejilla.adapter as? BaseAdapter)?.notifyDataSetChanged() }

    private fun pintarPuntos() { puntos.text = (if (escritorio.modo == "escritorio") "⌕  " else "⌃\n") + (0 until escritorio.paginas).joinToString(" ") { if (it == paginas.actual) "●" else "○" } }

    @SuppressLint("ClickableViewAccessibility")
    private fun pintarEscritorio() {
        val ancho = paginas.width; val alto = paginas.height
        if (ancho == 0 || alto == 0) return
        tira.removeAllViews()
        val n = cols; val margen = px(8); val cw = (ancho - 2 * margen) / n; val ch = alto / Escritorio.FILAS
        for (p in 0 until escritorio.paginas) {
            val hoja = FrameLayout(this)
            // Mantener pulsado un hueco: el menú del escritorio. Con algo en movimiento, tocar un hueco lo deja ahí
            val gestos = GestureDetector(this, object : GestureDetector.SimpleOnGestureListener() {
                override fun onDown(e: MotionEvent) = true
                override fun onLongPress(e: MotionEvent) { if (moviendo == null) { hoja.performHapticFeedback(HapticFeedbackConstants.LONG_PRESS); menuEscritorio(cabecera) } }
                override fun onSingleTapUp(e: MotionEvent): Boolean { soltar(p, ((e.x - margen) / cw).toInt(), (e.y / ch).toInt()); return true }
            })
            hoja.setOnTouchListener { _, e -> gestos.onTouchEvent(e) }
            if (moviendo != null) for (y in 0 until Escritorio.FILAS) for (x in 0 until n) if (escritorio.libre(p, x, y, 1, 1, n, moviendo))
                hoja.addView(View(this).apply { background = GradientDrawable().apply { cornerRadius = 16 * dp; setColor(0x22FFFFFF); setStroke(px(1), 0x66FFFFFF) } },
                    FrameLayout.LayoutParams(cw - px(8), ch - px(8)).apply { leftMargin = margen + x * cw + px(4); topMargin = y * ch + px(4) })
            for (z in escritorio.piezas.filter { it.pagina == p }) {
                val v = (if (z.tipo == "widget") vistaWidget(z, cw, ch) else vistaApp(z, ch)) ?: continue
                if (z === moviendo) v.alpha = 0.45f
                hoja.addView(v, FrameLayout.LayoutParams(cw * z.w, ch * z.h).apply { leftMargin = margen + z.x * cw; topMargin = z.y * ch })
            }
            tira.addView(hoja, LinearLayout.LayoutParams(ancho, alto))
        }
        paginas.ir(paginas.actual, suave = false)
    }

    private fun vistaApp(z: Pieza, alto: Int): View {
        val a = app(z)
        val v = celda(a ?: App(z.paquete, z.actividad, z.nombre), maximo = alto - (if (nombres) px(22) else px(4)))
        v.gravity = Gravity.CENTER
        if (a == null) v.alpha = 0.4f // no está instalada ahora: se le guarda el sitio
        v.setOnClickListener { if (moviendo != null) decir("Ese sitio está ocupado") else if (a != null) abrir(a) else decir("${z.nombre} no está instalada") }
        v.setOnLongClickListener { if (moviendo == null) menuPieza(v, z); true }
        return v
    }

    private fun vistaWidget(z: Pieza, cw: Int, ch: Int): View? {
        val info = gestor.getAppWidgetInfo(z.widget)
        val caja = object : FrameLayout(this) {
            private val largo = Runnable { performHapticFeedback(HapticFeedbackConstants.LONG_PRESS); abierto = true; menuPieza(this, z) }
            private var abierto = false; private var x0 = 0f; private var y0 = 0f
            // Los widgets se quedan los toques: mantener pulsado se mira aquí, antes que ellos
            override fun onInterceptTouchEvent(e: MotionEvent): Boolean {
                when (e.actionMasked) {
                    MotionEvent.ACTION_DOWN -> { abierto = false; x0 = e.x; y0 = e.y; if (moviendo != null) return true; postDelayed(largo, ViewConfiguration.getLongPressTimeout().toLong()) }
                    MotionEvent.ACTION_MOVE -> if (abs(e.x - x0) + abs(e.y - y0) > ViewConfiguration.get(context).scaledTouchSlop) removeCallbacks(largo)
                    MotionEvent.ACTION_UP, MotionEvent.ACTION_CANCEL -> removeCallbacks(largo)
                }
                return abierto
            }
            @SuppressLint("ClickableViewAccessibility")
            override fun onTouchEvent(e: MotionEvent): Boolean {
                if (e.actionMasked == MotionEvent.ACTION_UP || e.actionMasked == MotionEvent.ACTION_CANCEL) removeCallbacks(largo)
                if (e.actionMasked == MotionEvent.ACTION_MOVE && abs(e.x - x0) + abs(e.y - y0) > ViewConfiguration.get(context).scaledTouchSlop) removeCallbacks(largo)
                if (e.actionMasked == MotionEvent.ACTION_UP && moviendo != null && !abierto) decir("Ese sitio está ocupado")
                return true
            }
            override fun onDetachedFromWindow() { removeCallbacks(largo); super.onDetachedFromWindow() }
        }
        if (info == null) {
            caja.addView(TextView(this).apply { text = "${z.nombre}\n(widget no disponible)"; gravity = Gravity.CENTER; setTextColor(Color.WHITE)
                background = GradientDrawable().apply { cornerRadius = 18 * dp; setColor(0x66202028) } }, FrameLayout.LayoutParams(-1, -1).apply { setMargins(px(4), px(4), px(4), px(4)) })
            return caja
        }
        val w = (cw * z.w / dp).toInt(); val h = (ch * z.h / dp).toInt()
        val v = runCatching { host.createView(applicationContext, z.widget, info) }.getOrNull() ?: return caja
        @Suppress("DEPRECATION") runCatching { v.updateAppWidgetSize(null, w, h, w, h) }
        caja.addView(v, FrameLayout.LayoutParams(-1, -1))
        return caja
    }

    private fun pintarDock() {
        dock.removeAllViews()
        escritorio.dock.forEach { z ->
            val a = app(z) ?: App(z.paquete, z.actividad, z.nombre)
            dock.addView(celda(a, sinNombre = true).apply {
                if (app(z) == null) alpha = 0.4f
                setOnClickListener { abrir(a) }; setOnLongClickListener { menuDock(this, z); true }
            }, LinearLayout.LayoutParams(0, -2, 1f))
        }
        if (escritorio.dock.isEmpty()) dock.addView(TextView(this).apply { text = "＋ Añadir apps"; setTextColor(colorTexto); gravity = Gravity.CENTER; setPadding(0, px(14), 0, px(14)); setOnClickListener { anadirAlDock() } }, LinearLayout.LayoutParams(-1, -2))
    }

    /** El icono de una app: el del pack o, si no tiene, el suyo. */
    private fun icono(a: App): Bitmap? = iconos.getOrPut(a.paquete) {
        Iconos.icono(this, a.paquete) ?: runCatching { Iconos.aBitmap(packageManager.getActivityIcon(ComponentName(a.paquete, a.actividad)), px(96)) }.getOrNull()
    }

    private fun celda(a: App, sinNombre: Boolean = false, maximo: Int = Int.MAX_VALUE): LinearLayout {
        val t = min((54 * dp * tamano).toInt(), max(px(28), maximo))
        return LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL; gravity = Gravity.CENTER_HORIZONTAL; contentDescription = a.nombre
            addView(ImageView(context).apply { setImageBitmap(icono(a)); scaleType = ImageView.ScaleType.FIT_CENTER }, LinearLayout.LayoutParams(t, t))
            if (nombres && !sinNombre) addView(TextView(context).apply {
                text = a.nombre; textSize = 12f; maxLines = 1; ellipsize = android.text.TextUtils.TruncateAt.END; gravity = Gravity.CENTER
                setTextColor(colorTexto); typeface = letraNombres; setShadowLayer(6f, 0f, 1f, if (colorTexto == Color.WHITE) 0xAA000000.toInt() else 0)
                setPadding(px(4), px(3), px(4), 0)
            }, LinearLayout.LayoutParams(-1, -2))
        }
    }

    private inner class Adaptador : BaseAdapter() {
        override fun getCount() = filtradas.size
        override fun getItem(p: Int) = filtradas[p]
        override fun getItemId(p: Int) = p.toLong()
        override fun getView(p: Int, v: View?, g: ViewGroup?): View = celda(filtradas[p])
    }

    // ---------- Cajón ----------
    private fun abrirCajon(elegir: ((App) -> Unit)? = null) {
        alElegir = elegir; buscar.hint = if (elegir != null) "Elige una app" else "Buscar apps"
        if (cajon.visibility == View.VISIBLE) return
        cajon.visibility = View.VISIBLE; cajon.alpha = 0f; cajon.translationY = 60 * dp
        cajon.animate().alpha(1f).translationY(0f).setDuration(180).withEndAction(null).start(); casa.animate().alpha(0f).setDuration(120).start()
    }
    private fun cerrarCajon() {
        alElegir = null; casa.animate().alpha(1f).setDuration(160).start()
        if (cajon.visibility != View.VISIBLE) return
        getSystemService(InputMethodManager::class.java)?.hideSoftInputFromWindow(buscar.windowToken, 0)
        buscar.setText(""); buscar.clearFocus(); rejilla.setSelection(0)
        cajon.animate().alpha(0f).translationY(60 * dp).setDuration(140).withEndAction { cajon.visibility = View.GONE }.start()
    }

    private fun abrir(a: App) {
        if (a.paquete == packageName) { abrirImaginArt(); return }
        runCatching { startActivity(Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER).setClassName(a.paquete, a.actividad).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_RESET_TASK_IF_NEEDED)) }
            .onFailure { decir("No se puede abrir ${a.nombre}") }
    }
    private fun abrirImaginArt() = startActivity(Intent(this, MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))

    // ---------- Menús (mantener pulsado) ----------
    private fun menuDe(v: View, vararg ops: Pair<String, () -> Unit>) =
        PopupMenu(this, v, Gravity.CENTER_HORIZONTAL).apply { ops.forEach { (t, f) -> menu.add(t).setOnMenuItemClickListener { f(); true } }; show() }
    private fun informacion(p: String) { runCatching { startActivity(Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:$p"))) } }
    private fun desinstalar(p: String) { runCatching { startActivity(Intent(Intent.ACTION_DELETE, Uri.parse("package:$p"))) } }

    private fun menuEscritorio(v: View) = menuDe(v,
        "Añadir una app" to { abrirCajon { ponerEnEscritorio(it) } },
        "Añadir un widget" to { elegirWidget() },
        "Añadir una página" to { escritorio.paginas++; escritorio.guardar(); pintarEscritorio(); paginas.ir(escritorio.paginas - 1) },
        "Quitar esta página (si está vacía)" to { quitarPagina() },
        "Cambiar tema (ImaginArt)" to { abrirImaginArt() },
        "Volver al inicio de mi móvil" to { volverAlMovil() })

    private fun volverAlMovil() {
        AlertDialog.Builder(this, android.R.style.Theme_DeviceDefault_Dialog_Alert).setTitle("¿Volver al inicio de tu móvil?")
            .setMessage("La encontrarás tal como la dejaste. Lo que tienes en esta también se guarda, por si vuelves.")
            .setPositiveButton("Volver") { _, _ -> runCatching { Movil.volverInicio(this) }.onFailure { runCatching { startActivity(Intent(Settings.ACTION_HOME_SETTINGS)) } } }
            .setNeutralButton("Todo como lo tenía antes") { _, _ -> startActivity(Intent(this, MainActivity::class.java).putExtra("ir", "volver").addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) }
            .setNegativeButton("Cancelar", null).show()
    }

    private fun menuPieza(v: View, z: Pieza) {
        val ops = mutableListOf<Pair<String, () -> Unit>>("Mover" to { empezarMover(z) })
        if (z.tipo == "widget") ops += "Cambiar tamaño" to { tamanoWidget(z) }
        ops += (if (z.tipo == "widget") "Quitar el widget" else "Quitar del escritorio") to {
            escritorio.piezas.remove(z); 
            // El mismo widget puede estar en el escritorio de otra forma de tener las apps: ahí se queda
            if (z.tipo == "widget") { if (Escritorio.MODOS.none { m -> m != escritorio.modo && Escritorio(this, m).piezas.any { it.widget == z.widget } }) host.deleteAppWidgetId(z.widget) }
            else if (escritorio.modo == "escritorio") { escritorio.ocultas += z.paquete; decir("La tienes en «⌕», abajo, por si la quieres volver a poner") }
            escritorio.guardar(); pintarEscritorio()
        }
        if (z.tipo == "app") { ops += "Información de la app" to { informacion(z.paquete) }; ops += "Desinstalar" to { desinstalar(z.paquete) } }
        menuDe(v, *ops.toTypedArray())
    }
    private fun menuCajon(v: View, a: App) = menuDe(v,
        "Poner en el escritorio" to { cerrarCajon(); ponerEnEscritorio(a) },
        "Poner en la barra de abajo" to { cerrarCajon(); ponerEnDock(a) },
        "Información de la app" to { informacion(a.paquete) }, "Desinstalar" to { desinstalar(a.paquete) })
    private fun menuDock(v: View, z: Pieza) = menuDe(v,
        "Cambiar por otra app" to { abrirCajon { a -> val i = escritorio.dock.indexOf(z); if (i >= 0) { escritorio.dock[i] = pieza(a); escritorio.guardar(); pintarDock() } } },
        "Añadir otra app" to { anadirAlDock() },
        "Quitar de la barra" to { escritorio.dock.remove(z); escritorio.guardar(); pintarDock() })

    private fun anadirAlDock() = abrirCajon { ponerEnDock(it) }
    private fun ponerEnDock(a: App) {
        if (escritorio.dock.any { it.paquete == a.paquete }) return decir("Ya está en la barra")
        if (escritorio.dock.size >= Escritorio.DOCK) return decir("La barra está llena: mantén pulsada una app para cambiarla")
        escritorio.dock += pieza(a); escritorio.guardar(); pintarDock()
    }
    private fun ponerEnEscritorio(a: App) { escritorio.ocultas -= a.paquete; colocar(pieza(a)) }
    private fun colocar(z: Pieza) {
        val n = cols; z.w = min(z.w, n); z.h = min(z.h, Escritorio.FILAS)
        val (p, x, y) = escritorio.hueco(paginas.actual, z.w, z.h, n)
        z.pagina = p; z.x = x; z.y = y; escritorio.piezas += z; escritorio.guardar(); pintarEscritorio(); paginas.ir(p)
    }
    private fun quitarPagina() {
        val p = paginas.actual
        if (escritorio.paginas < 2) return decir("Tiene que quedar una página")
        if (escritorio.piezas.any { it.pagina == p }) return decir("Esta página tiene cosas: quítalas o muévelas antes")
        escritorio.piezas.forEach { if (it.pagina > p) it.pagina-- }; escritorio.paginas--; escritorio.guardar(); pintarEscritorio(); paginas.ir(p - 1)
    }

    private fun empezarMover(z: Pieza) { moviendo = z; aviso.text = "Toca el sitio donde quieres poner «${z.nombre}»  ·  ✕ Cancelar"; aviso.visibility = View.VISIBLE; pintarEscritorio() }
    private fun terminarMover() { if (moviendo == null) return; moviendo = null; aviso.visibility = View.GONE; pintarEscritorio() }
    private fun soltar(p: Int, x: Int, y: Int) {
        val z = moviendo ?: return; val n = cols
        val x2 = x.coerceIn(0, max(0, n - z.w)); val y2 = y.coerceIn(0, Escritorio.FILAS - z.h)
        if (!escritorio.libre(p, x2, y2, z.w, z.h, n, z)) return decir("Ahí no cabe: elige otro hueco")
        z.pagina = p; z.x = x2; z.y = y2; escritorio.guardar(); terminarMover()
    }

    // ---------- Widgets ----------
    private fun elegirWidget() {
        val pm = packageManager
        val lista = gestor.installedProviders.map { i -> Triple(i, runCatching { pm.getApplicationLabel(pm.getApplicationInfo(i.provider.packageName, 0)).toString() }.getOrDefault(i.provider.packageName), i.loadLabel(pm).orEmpty()) }
            .sortedWith(compareBy({ it.second.lowercase() }, { it.third.lowercase() }))
        if (lista.isEmpty()) return decir("No hay widgets en este móvil")
        AlertDialog.Builder(this, android.R.style.Theme_DeviceDefault_Dialog_Alert).setTitle("Añadir un widget")
            .setItems(lista.map { (i, app, nombre) -> val (w, h) = casillas(i); "${if (nombre == app || nombre.isBlank()) app else "$app · $nombre"}  ($w×$h)" }.toTypedArray()) { _, i -> pedirWidget(lista[i].first) }
            .setNegativeButton("Cancelar", null).show()
    }
    private fun casillas(i: AppWidgetProviderInfo): Pair<Int, Int> {
        val cw = max(1, (paginas.width - px(16)) / cols); val ch = max(1, paginas.height / Escritorio.FILAS)
        return ceil(i.minWidth / cw.toDouble()).toInt().coerceIn(1, cols) to ceil(i.minHeight / ch.toDouble()).toInt().coerceIn(1, Escritorio.FILAS)
    }
    private fun pedirWidget(i: AppWidgetProviderInfo) {
        val id = host.allocateAppWidgetId(); widgetPendiente = id
        if (runCatching { gestor.bindAppWidgetIdIfAllowed(id, i.profile, i.provider, null) }.getOrDefault(false)) { configurarWidget(id); return }
        // Android pregunta si se deja a ImaginArt mostrar widgets
        runCatching {
            @Suppress("DEPRECATION")
            startActivityForResult(Intent(AppWidgetManager.ACTION_APPWIDGET_BIND).putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, id)
                .putExtra(AppWidgetManager.EXTRA_APPWIDGET_PROVIDER, i.provider).putExtra(AppWidgetManager.EXTRA_APPWIDGET_PROVIDER_PROFILE, i.profile), PERMISO)
        }.onFailure { descartarWidget(); decir("Tu móvil no deja poner widgets aquí") }
    }
    private fun configurarWidget(id: Int) {
        val i = gestor.getAppWidgetInfo(id) ?: return descartarWidget()
        if (i.configure == null) return ponerWidget(id)
        runCatching { host.startAppWidgetConfigureActivityForResult(this, id, 0, CONFIGURAR, null) }.onFailure { ponerWidget(id) }
    }
    private fun ponerWidget(id: Int) {
        val i = gestor.getAppWidgetInfo(id) ?: return descartarWidget()
        val (w, h) = casillas(i); widgetPendiente = -1
        colocar(Pieza("widget", i.provider.packageName, i.provider.className, i.loadLabel(packageManager).orEmpty().ifBlank { "Widget" }, id, 0, 0, 0, w, h))
    }
    private fun descartarWidget() { if (widgetPendiente != -1) host.deleteAppWidgetId(widgetPendiente); widgetPendiente = -1 }

    @Deprecated("Deprecated in Java")
    override fun onActivityResult(codigo: Int, resultado: Int, datos: Intent?) {
        @Suppress("DEPRECATION") super.onActivityResult(codigo, resultado, datos)
        val id = widgetPendiente
        if ((codigo != PERMISO && codigo != CONFIGURAR) || id == -1) return
        if (resultado != RESULT_OK) descartarWidget() else if (codigo == PERMISO) configurarWidget(id) else ponerWidget(id)
    }

    private fun tamanoWidget(z: Pieza) {
        fun numero(v: Int, hasta: Int) = NumberPicker(this).apply { minValue = 1; maxValue = hasta; value = v; wrapSelectorWheel = false }
        val n = cols; val ancho = numero(z.w, n); val alto = numero(z.h, Escritorio.FILAS)
        AlertDialog.Builder(this, android.R.style.Theme_DeviceDefault_Dialog_Alert).setTitle("Tamaño (ancho × alto)")
            .setView(LinearLayout(this).apply { gravity = Gravity.CENTER; addView(ancho); addView(TextView(context).apply { text = "  ×  "; textSize = 20f }); addView(alto) })
            .setPositiveButton("Cambiar") { _, _ ->
                val w = ancho.value; val h = alto.value
                if (escritorio.libre(z.pagina, z.x, z.y, w, h, n, z)) { z.w = w; z.h = h; escritorio.guardar(); pintarEscritorio() }
                else decir("No cabe donde está: muévelo a un hueco más grande y prueba otra vez")
            }.setNegativeButton("Cancelar", null).show()
    }

    private companion object { const val HOST = 1001; const val PERMISO = 21; const val CONFIGURAR = 22 }
}
