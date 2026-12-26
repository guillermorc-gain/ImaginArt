package com.guillermorc.imaginart

import android.app.Activity
import android.app.WallpaperManager
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import android.provider.Settings
import android.view.WindowManager
import org.json.JSONObject

/** Este móvil: marca, modelo, pantalla y lo que deja cambiar; y abrir los ajustes de temas y letras de cada marca. */
object Movil {
    // Las apps de temas de cada marca (la primera que esté instalada)
    private val TIENDAS = listOf(
        "com.samsung.android.themestore", "com.android.thememanager", "com.huawei.android.thememanager", "com.hihonor.android.thememanager",
        "com.heytap.themestore", "com.oplus.themestore", "com.nearme.themespace", "com.bbk.theme", "com.motorola.personalize",
        "com.google.android.apps.wallpaper", "com.samsung.android.goodlock",
    )

    /** Tamaño real de la pantalla en píxeles (lado corto × lado largo). */
    fun pantalla(c: Context): Pair<Int, Int> {
        val wm = c.getSystemService(WindowManager::class.java)
        val (w, h) = if (Build.VERSION.SDK_INT >= 30) wm.maximumWindowMetrics.bounds.let { it.width() to it.height() }
        else android.util.DisplayMetrics().also { @Suppress("DEPRECATION") wm.defaultDisplay.getRealMetrics(it) }.let { it.widthPixels to it.heightPixels }
        return minOf(w, h) to maxOf(w, h)
    }

    fun inicioActual(c: Context): String? = c.packageManager.resolveActivity(Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_HOME), PackageManager.MATCH_DEFAULT_ONLY)
        ?.activityInfo?.packageName?.takeIf { it != "android" }

    private fun instalada(c: Context, p: String) = c.packageManager.getLaunchIntentForPackage(p) != null

    fun datos(c: Context): JSONObject {
        val (w, h) = pantalla(c)
        val wm = WallpaperManager.getInstance(c)
        val nombre = runCatching { Settings.Global.getString(c.contentResolver, Settings.Global.DEVICE_NAME) }.getOrNull()?.takeIf { it.isNotBlank() }
        val inicio = inicioActual(c)
        return JSONObject()
            .put("marca", Build.BRAND.replaceFirstChar { it.uppercase() }).put("fabricante", Build.MANUFACTURER).put("modelo", Build.MODEL).put("nombre", nombre ?: Build.MODEL)
            .put("android", Build.VERSION.RELEASE).put("sdk", Build.VERSION.SDK_INT)
            .put("ancho", w).put("alto", h).put("densidad", c.resources.displayMetrics.density.toDouble())
            .put("materialYou", Build.VERSION.SDK_INT >= 31)
            .put("bloqueo", wm.isSetWallpaperAllowed && wm.isWallpaperSupported)
            .put("inicio", inicio ?: "").put("esInicio", inicio == c.packageName).put("inicioAntes", inicioAntes(c))
            .put("datosMoviles", c.getSystemService(android.net.ConnectivityManager::class.java)?.isActiveNetworkMetered == true)
            .put("tiendaTemas", TIENDAS.firstOrNull { instalada(c, it) } ?: JSONObject.NULL)
    }

    /** El nombre de la pantalla de inicio que tenías antes de la de ImaginArt (hay móviles con varias). */
    private fun inicioAntes(c: Context): String = c.getSharedPreferences("movil", Context.MODE_PRIVATE).getString("inicioAntes", null)
        ?.let { p -> runCatching { c.packageManager.getApplicationLabel(c.packageManager.getApplicationInfo(p, 0)).toString() }.getOrNull() } ?: ""

    private fun activarInicio(c: Context, si: Boolean) = c.packageManager.setComponentEnabledSetting(ComponentName(c, InicioActivity::class.java),
        if (si) PackageManager.COMPONENT_ENABLED_STATE_ENABLED else PackageManager.COMPONENT_ENABLED_STATE_DISABLED, PackageManager.DONT_KILL_APP)

    /**
     * Volver a la pantalla de inicio que trae el móvil, sin pasar por los ajustes: ImaginArt deja de ofrecerse como
     * pantalla de inicio y Android usa la otra (si hay varias, pregunta). Lo del escritorio de ImaginArt se guarda.
     */
    fun volverInicio(a: Activity) {
        activarInicio(a, false)
        a.startActivity(Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_HOME).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
    }

    /** Apunta la pantalla de inicio que hay y ofrece la de ImaginArt. */
    fun prepararInicio(a: Activity) {
        inicioActual(a)?.takeIf { it != a.packageName }?.let { a.getSharedPreferences("movil", Context.MODE_PRIVATE).edit().putString("inicioAntes", it).apply() }
        activarInicio(a, true)
    }

    /** La pantalla de Android para elegir la pantalla de inicio (ImaginArt o la del móvil). */
    fun elegirInicio(a: Activity) {
        prepararInicio(a)
        runCatching { a.startActivity(Intent(Settings.ACTION_HOME_SETTINGS)) }.onFailure {
            runCatching { a.startActivity(Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_HOME).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) }
        }
    }

    fun abrirTemas(a: Activity): Boolean {
        TIENDAS.firstOrNull { instalada(a, it) }?.let { p -> return runCatching { a.startActivity(a.packageManager.getLaunchIntentForPackage(p)) }.isSuccess }
        return runCatching { a.startActivity(Intent.createChooser(Intent(Intent.ACTION_SET_WALLPAPER), "Fondo y estilo")) }.isSuccess
    }

    // Las apps de «Fondo y estilo»: ahí están los colores del móvil y el reloj de la pantalla de bloqueo
    private val ESTILO = listOf("com.samsung.android.app.dressroom", "com.google.android.apps.wallpaper", "com.android.wallpaper", "com.motorola.personalize", "com.oplus.wallpapers", "com.oplus.uxdesign", "com.oneplus.wallpaper", "com.android.thememanager", "com.hihonor.android.thememanager", "com.huawei.android.thememanager", "com.bbk.theme")

    /**
     * Abre «Fondo y estilo» de la marca, por la parte de los colores (paleta) o la del bloqueo. Los nombres de sus
     * pantallas cambian con cada versión: se miran las que la app tiene abiertas a las demás y se elige la que toca.
     */
    fun abrirEstilo(a: Activity, paleta: Boolean): Boolean {
        val pm = a.packageManager; val busca = if (paleta) listOf("palette", "colortheme", "themingcolor") else listOf("keyguardeditor", "lockscreeneditor", "lockclock", "clockstyle")
        for (p in ESTILO) {
            val hay = runCatching { pm.getPackageInfo(p, PackageManager.GET_ACTIVITIES).activities }.getOrNull() ?: continue
            val abiertas = hay.filter { it.exported && it.enabled && it.permission == null }
            val orden = abiertas.filter { x -> busca.any { it in x.name.lowercase() } } + abiertas.filter { "wallpapersetting" in it.name.lowercase() }
            for (x in orden) if (runCatching { a.startActivity(Intent().setComponent(ComponentName(p, x.name))) }.isSuccess) return true
            if (runCatching { a.startActivity(Intent(Intent.ACTION_SET_WALLPAPER).setPackage(p)) }.isSuccess) return true
            pm.getLaunchIntentForPackage(p)?.let { i -> if (runCatching { a.startActivity(i) }.isSuccess) return true }
        }
        return listOf(Intent("android.settings.WALLPAPER_SETTINGS"), Intent(Intent.ACTION_SET_WALLPAPER), Intent(Settings.ACTION_DISPLAY_SETTINGS)).any { runCatching { a.startActivity(it) }.isSuccess }
    }

    /** Donde cada marca deja cambiar la letra de todo el móvil. */
    fun abrirLetras(a: Activity): Boolean {
        val marca = "${Build.BRAND} ${Build.MANUFACTURER}".lowercase()
        val intentos = mutableListOf<Intent>()
        if ("samsung" in marca) {
            intentos += Intent().setClassName("com.android.settings", "com.android.settings.Settings\$FontStyleActivity")
            intentos += Intent().setClassName("com.android.settings", "com.samsung.android.settings.display.SecFontStyleActivity")
        }
        // Xiaomi, Huawei, vivo, OPPO…: en su app de temas está la sección de letras
        listOf("com.android.thememanager", "com.huawei.android.thememanager", "com.hihonor.android.thememanager", "com.bbk.theme", "com.heytap.themestore", "com.oplus.themestore", "com.nearme.themespace")
            .forEach { p -> a.packageManager.getLaunchIntentForPackage(p)?.let { intentos += it } }
        intentos += Intent(Settings.ACTION_DISPLAY_SETTINGS)
        for (i in intentos) if (runCatching { a.startActivity(i) }.isSuccess) return true
        return false
    }
}
