package com.guillermorc.imaginart

import android.app.Activity
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.graphics.Color
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.net.Uri
import android.os.Bundle
import android.provider.AlarmClock
import android.provider.Settings
import android.text.Editable
import android.text.TextWatcher
import android.view.Gravity
import android.view.View
import android.view.ViewGroup
import android.widget.BaseAdapter
import android.widget.EditText
import android.widget.FrameLayout
import android.widget.GridView
import android.widget.ImageView
import android.widget.LinearLayout
import android.widget.PopupMenu
import android.widget.TextView
import androidx.core.view.ViewCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import org.json.JSONObject
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

/** Los ajustes de la pantalla de inicio (los manda la página: colores, letra, columnas…). */
object Inicio {
    private fun prefs(c: Context) = c.getSharedPreferences("inicio", Context.MODE_PRIVATE)
    fun guardarAjustes(c: Context, json: String) { prefs(c).edit().putString("ajustes", json).putLong("cambio", System.currentTimeMillis()).apply() }
    fun ajustes(c: Context): JSONObject = runCatching { JSONObject(prefs(c).getString("ajustes", "{}") ?: "{}") }.getOrDefault(JSONObject())
    fun cambio(c: Context) = prefs(c).getLong("cambio", 0)
    fun avisar(c: Context) { prefs(c).edit().putLong("cambio", System.currentTimeMillis()).apply() }
    fun abierta(c: Context, paquete: String) { val p = prefs(c); p.edit().putInt("usos_$paquete", p.getInt("usos_$paquete", 0) + 1).apply() }
    fun usos(c: Context, paquete: String) = prefs(c).getInt("usos_$paquete", 0)
}

/**
 * La pantalla de inicio de ImaginArt: el fondo de pantalla, la hora con la letra del tema, y todas las apps con los
 * iconos del pack (o los suyos si no hay pack). Funciona igual en cualquier marca: es la forma de ver los iconos y la
 * letra del tema en todo el móvil. Se elige en Ajustes › Aplicaciones › Pantalla de inicio (y se quita igual).
 */
class InicioActivity : Activity() {
    private data class App(val paquete: String, val actividad: String, val nombre: String)
    private var apps = listOf<App>()
    private var filtradas = listOf<App>()
    private var visto = -1L
    private val iconos = HashMap<String, android.graphics.Bitmap?>()
    private lateinit var reloj: TextView
    private lateinit var fecha: TextView
    private lateinit var rejilla: GridView
    private lateinit var buscar: EditText
    private lateinit var dock: LinearLayout
    private var letra: Typeface? = null
    private var colorTexto = Color.WHITE
    private var columnas = 4
    private var nombres = true
    private var tamano = 1.0
    private val dp get() = resources.displayMetrics.density

    private val cambios = object : BroadcastReceiver() {
        override fun onReceive(c: Context, i: Intent) { cargarApps(); pintar() }
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        WindowCompat.setDecorFitsSystemWindows(window, false)
        val raiz = FrameLayout(this)
        val col = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL }
        reloj = TextView(this).apply { textSize = 64f; gravity = Gravity.CENTER; setShadowLayer(12f, 0f, 2f, 0x66000000)
            setOnClickListener { runCatching { startActivity(Intent(AlarmClock.ACTION_SHOW_ALARMS)) } } }
        fecha = TextView(this).apply { textSize = 15f; gravity = Gravity.CENTER; setShadowLayer(8f, 0f, 1f, 0x66000000) }
        buscar = EditText(this).apply {
            hint = "Buscar apps"; textSize = 15f; setSingleLine(); setPadding((18 * dp).toInt(), (10 * dp).toInt(), (18 * dp).toInt(), (10 * dp).toInt())
            addTextChangedListener(object : TextWatcher {
                override fun beforeTextChanged(s: CharSequence?, a: Int, b: Int, d: Int) {}
                override fun onTextChanged(s: CharSequence?, a: Int, b: Int, d: Int) {}
                override fun afterTextChanged(s: Editable?) { filtrar() }
            })
        }
        rejilla = GridView(this).apply { verticalSpacing = (14 * dp).toInt(); clipToPadding = false; selector = android.graphics.drawable.ColorDrawable(Color.TRANSPARENT) }
        dock = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL; gravity = Gravity.CENTER; setPadding((10 * dp).toInt(), (10 * dp).toInt(), (10 * dp).toInt(), (10 * dp).toInt()) }
        val m = (16 * dp).toInt()
        col.addView(reloj, LinearLayout.LayoutParams(-1, -2).apply { topMargin = (36 * dp).toInt() })
        col.addView(fecha, LinearLayout.LayoutParams(-1, -2).apply { bottomMargin = (18 * dp).toInt() })
        col.addView(buscar, LinearLayout.LayoutParams(-1, -2).apply { setMargins(m, 0, m, (14 * dp).toInt()) })
        col.addView(rejilla, LinearLayout.LayoutParams(-1, 0, 1f))
        col.addView(dock, LinearLayout.LayoutParams(-1, -2).apply { setMargins(m, (8 * dp).toInt(), m, (8 * dp).toInt()) })
        raiz.addView(col, FrameLayout.LayoutParams(-1, -1))
        // Botón de ImaginArt (arriba a la derecha): abre la app para cambiar de tema
        val ajustes = TextView(this).apply { text = "🎨"; textSize = 20f; setPadding(m, m, m, m); setOnClickListener { abrirImaginArt() } }
        raiz.addView(ajustes, FrameLayout.LayoutParams(-2, -2, Gravity.END or Gravity.TOP))
        setContentView(raiz)
        ViewCompat.setOnApplyWindowInsetsListener(raiz) { v, ins ->
            val b = ins.getInsets(WindowInsetsCompat.Type.systemBars())
            col.setPadding(b.left, b.top, b.right, b.bottom); ajustes.translationY = b.top.toFloat(); ins
        }
        rejilla.setOnItemClickListener { _, _, i, _ -> abrir(filtradas[i]) }
        rejilla.setOnItemLongClickListener { _, v, i, _ -> menu(v, filtradas[i]); true }
        registerReceiver(cambios, IntentFilter().apply { addAction(Intent.ACTION_PACKAGE_ADDED); addAction(Intent.ACTION_PACKAGE_REMOVED); addAction(Intent.ACTION_PACKAGE_CHANGED); addDataScheme("package") })
        cargarApps()
    }

    override fun onDestroy() { runCatching { unregisterReceiver(cambios) }; super.onDestroy() }

    override fun onResume() {
        super.onResume()
        if (Inicio.cambio(this) != visto) { visto = Inicio.cambio(this); leerAjustes(); iconos.clear(); pintar() }
        actualizarHora()
    }

    @Deprecated("Deprecated in Java")
    override fun onBackPressed() { buscar.setText("") } // la pantalla de inicio no se cierra

    override fun onNewIntent(intent: Intent) { super.onNewIntent(intent); buscar.setText(""); rejilla.smoothScrollToPosition(0) }

    private fun actualizarHora() {
        reloj.text = SimpleDateFormat("HH:mm", Locale.getDefault()).format(Date())
        fecha.text = SimpleDateFormat("EEEE, d 'de' MMMM", Locale.getDefault()).format(Date()).replaceFirstChar { it.uppercase() }
        reloj.removeCallbacks(tic); reloj.postDelayed(tic, 60_000 - System.currentTimeMillis() % 60_000)
    }
    private val tic = Runnable { actualizarHora() }

    private fun leerAjustes() {
        val a = Inicio.ajustes(this)
        val c = a.optJSONObject("colores")
        colorTexto = c?.optString("texto")?.let { runCatching { Color.parseColor(it) }.getOrNull() }?.takeIf { c.optString("modo") == "claro" } ?: Color.WHITE
        letra = Letras.tipo(this, a.optString("letra").takeIf { !a.isNull("letra") })
        columnas = a.optInt("columnas", 4).coerceIn(3, 7)
        nombres = a.optBoolean("nombres", true)
        tamano = a.optDouble("tamano", 1.0).coerceIn(0.7, 1.5)
        val sup = c?.optString("superficie")?.let { runCatching { Color.parseColor(it) }.getOrNull() } ?: Color.BLACK
        for (t in listOf(reloj, fecha)) { t.setTextColor(colorTexto); t.typeface = letra ?: Typeface.create("sans-serif-light", Typeface.NORMAL) }
        buscar.setTextColor(colorTexto); buscar.setHintTextColor((colorTexto and 0x00FFFFFF) or 0x99000000.toInt()); buscar.typeface = letra
        buscar.background = GradientDrawable().apply { cornerRadius = 999f; setColor((sup and 0x00FFFFFF) or 0x66000000) }
        dock.background = GradientDrawable().apply { cornerRadius = 28 * dp; setColor((sup and 0x00FFFFFF) or 0x55000000) }
        dock.visibility = if (a.optBoolean("dock", true)) View.VISIBLE else View.GONE
        rejilla.numColumns = columnas
    }

    private fun cargarApps() {
        apps = Iconos.lanzables(this).map { App(it.activityInfo.packageName, it.activityInfo.name, it.loadLabel(packageManager).toString()) }
            .sortedBy { it.nombre.lowercase() }
        iconos.clear(); filtrar()
    }

    private fun filtrar() {
        val q = buscar.text?.toString()?.trim()?.lowercase().orEmpty()
        filtradas = if (q.isEmpty()) apps else apps.filter { it.nombre.lowercase().contains(q) }
        (rejilla.adapter as? BaseAdapter)?.notifyDataSetChanged() ?: run { rejilla.adapter = Adaptador() }
    }

    private fun pintar() {
        (rejilla.adapter as? BaseAdapter)?.notifyDataSetChanged() ?: run { rejilla.adapter = Adaptador() }
        dock.removeAllViews()
        apps.sortedByDescending { Inicio.usos(this, it.paquete) }.take(4).forEach { a ->
            dock.addView(celda(a, sinNombre = true).apply { setOnClickListener { abrir(a) }; setOnLongClickListener { menu(it, a); true } }, LinearLayout.LayoutParams(0, -2, 1f))
        }
    }

    private fun icono(a: App): android.graphics.Bitmap? = iconos.getOrPut(a.paquete) {
        Iconos.icono(this, a.paquete) ?: runCatching { Iconos.aBitmap(packageManager.getActivityIcon(android.content.ComponentName(a.paquete, a.actividad)), (96 * dp).toInt()) }.getOrNull()
    }

    private fun celda(a: App, sinNombre: Boolean = false): View {
        val t = (54 * dp * tamano).toInt()
        return LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL; gravity = Gravity.CENTER_HORIZONTAL
            addView(ImageView(context).apply { setImageBitmap(icono(a)); scaleType = ImageView.ScaleType.FIT_CENTER }, LinearLayout.LayoutParams(t, t))
            if (nombres && !sinNombre) addView(TextView(context).apply {
                text = a.nombre; textSize = 12f; maxLines = 1; ellipsize = android.text.TextUtils.TruncateAt.END; gravity = Gravity.CENTER
                setTextColor(colorTexto); typeface = letra; setShadowLayer(6f, 0f, 1f, if (colorTexto == Color.WHITE) 0x88000000.toInt() else 0)
                setPadding((4 * dp).toInt(), (4 * dp).toInt(), (4 * dp).toInt(), 0)
            }, LinearLayout.LayoutParams(-1, -2))
        }
    }

    private inner class Adaptador : BaseAdapter() {
        override fun getCount() = filtradas.size
        override fun getItem(p: Int) = filtradas[p]
        override fun getItemId(p: Int) = p.toLong()
        override fun getView(p: Int, v: View?, g: ViewGroup?) = celda(filtradas[p])
    }

    private fun abrir(a: App) {
        Inicio.abierta(this, a.paquete)
        if (a.paquete == packageName) { abrirImaginArt(); return }
        runCatching { startActivity(Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER).setClassName(a.paquete, a.actividad).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_RESET_TASK_IF_NEEDED)) }
        buscar.setText("")
    }

    private fun abrirImaginArt() = startActivity(Intent(this, MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))

    private fun menu(v: View, a: App) {
        PopupMenu(this, v).apply {
            menu.add("Información de la app").setOnMenuItemClickListener { runCatching { startActivity(Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:${a.paquete}"))) }; true }
            menu.add("Desinstalar").setOnMenuItemClickListener { runCatching { startActivity(Intent(Intent.ACTION_DELETE, Uri.parse("package:${a.paquete}"))) }; true }
            menu.add("Cambiar tema (ImaginArt)").setOnMenuItemClickListener { abrirImaginArt(); true }
            menu.add("Volver a la pantalla de inicio del móvil").setOnMenuItemClickListener { runCatching { startActivity(Intent(Settings.ACTION_HOME_SETTINGS)) }; true }
            show()
        }
    }
}
