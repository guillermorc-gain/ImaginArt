package com.guillermorc.imaginart

import android.content.Context
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.RectF
import android.graphics.Typeface
import android.os.Build
import android.view.View
import java.text.SimpleDateFormat
import java.util.Calendar
import java.util.Date
import java.util.Locale
import kotlin.math.cos
import kotlin.math.min
import kotlin.math.sin

/**
 * El reloj de la pantalla de inicio. Pinta los mismos estilos que la muestra de la app (web/js/reloj.js y app.css), con
 * las mismas medidas: u es una centésima del ancho de la pantalla (lo que allí es 1cqw).
 */
class Reloj(c: Context) : View(c) {
    var estilo = "lineas"; var color = Color.WHITE; var letra: Typeface? = null; var adorno: Bitmap? = null
    /** Más pequeño cuando el escritorio está lleno de apps. */
    var escala = 1f

    private val p = Paint(Paint.ANTI_ALIAS_FLAG); private val f = Paint(Paint.ANTI_ALIAS_FLAG)
    private val caja = RectF()
    private var u = 1f

    fun actualizar() {
        val h = Calendar.getInstance()
        contentDescription = "${h.get(Calendar.HOUR_OF_DAY)}:${"%02d".format(h.get(Calendar.MINUTE))}, ${fecha()}"
        requestLayout(); invalidate()
    }

    private fun fecha() = SimpleDateFormat("EEEE, d 'de' MMMM", Locale("es")).format(Date())
    private fun peso(n: Int): Typeface { val b = letra ?: Typeface.SANS_SERIF
        return if (Build.VERSION.SDK_INT >= 28) Typeface.create(b, n, false) else Typeface.create(b, if (n >= 600) Typeface.BOLD else Typeface.NORMAL) }

    /** Tamaño de la hora (en u), grosor, separación entre letras y alto de cada renglón. */
    private data class Medida(val t: Float, val peso: Int, val sep: Float = 0f, val renglon: Float = 1f)
    private fun medida() = when (estilo) {
        "fino" -> Medida(25f, 200, -0.02f); "grueso" -> Medida(29f, 800, -0.04f); "vertical" -> Medida(30f, 700, 0f, 0.88f); "contorno" -> Medida(27f, 800)
        "cursiva" -> Medida(25f, 800); "tecno" -> Medida(19f, 600, 0.06f); "palabras" -> Medida(11.5f, 700, 0f, 1.08f); "pastilla" -> Medida(17f, 700); else -> Medida(23f, 400)
    }
    private fun renglones(): List<String> {
        val c = Calendar.getInstance(); val h = c.get(Calendar.HOUR_OF_DAY); val m = c.get(Calendar.MINUTE); val mm = "%02d".format(m)
        return when (estilo) { "vertical" -> listOf("%02d".format(h), mm); "palabras" -> enPalabras(h, m); else -> listOf("$h:$mm") }
    }
    private fun altoAdorno() = if (adorno != null) 13f else 0f
    /** Alto de la hora sola, sin adorno ni fecha (en u). */
    private fun altoHora(): Float { val m = medida()
        return when (estilo) { "analogico" -> 40f; "vertical" -> 2 * m.t * m.renglon; "palabras" -> m.t * m.renglon * 2.6f; "tecno" -> m.t + 7.6f; "cursiva" -> m.t + 3f; "pastilla" -> 30f; else -> m.t } }

    override fun onMeasure(w: Int, h: Int) {
        val ancho = MeasureSpec.getSize(w); val pantalla = resources.displayMetrics
        u = min(min(pantalla.widthPixels, pantalla.heightPixels).toFloat(), 480 * pantalla.density) / 100f * escala
        setMeasuredDimension(ancho, ((altoAdorno() + altoHora() + (if (estilo == "pastilla") 0f else 8f)) * u).toInt())
    }

    override fun onDraw(c: Canvas) {
        val m = medida(); val cx = width / 2f; var y = 0f; val izq = estilo == "palabras"; val margen = 6 * u
        adorno?.let { b -> val an = 37 * u; val al = an * b.height / b.width; val x = if (izq) margen else cx - an / 2
            p.reset(); p.isAntiAlias = true; p.isFilterBitmap = true; c.drawBitmap(b, null, caja.apply { set(x, 0f, x + an, al) }, p); y = altoAdorno() * u }
        p.reset(); p.isAntiAlias = true; p.color = color; p.typeface = peso(m.peso); p.letterSpacing = m.sep; p.textSize = m.t * u; p.textAlign = if (izq) Paint.Align.LEFT else Paint.Align.CENTER
        val l = renglones()
        // Una letra muy ancha se encoge para que quepa la hora entera
        val mas = l.maxOf { p.measureText(it) }; val cabe = width - 2 * margen - (if (estilo == "tecno" || estilo == "pastilla") 14 * u else 0f); if (mas > cabe && mas > 0) p.textSize *= cabe / mas
        val sombra = { if (estilo != "pastilla" && estilo != "contorno") p.setShadowLayer(3 * u, 0f, 0.6f * u, 0x73000000) }
        // Centra cada renglón por la altura de sus números, que es lo que hace que se vea derecho con cualquier letra
        fun base(arriba: Float, alto: Float): Float { val r = android.graphics.Rect(); p.getTextBounds("0", 0, 1, r); return arriba + alto / 2 + r.height() / 2f }
        when (estilo) {
            "analogico" -> { agujas(c, cx, y + 20 * u); y += 40 * u }
            "vertical" -> { sombra(); for (r in l) { c.drawText(r, cx, base(y, m.t * m.renglon * u), p); y += m.t * m.renglon * u } }
            "palabras" -> { sombra(); val t = p.textSize
                l.forEachIndexed { i, r -> p.textSize = if (i == 0) t * 0.6f else t; p.alpha = if (i == 0) 190 else 255; val al = m.t * m.renglon * u * (if (i == 0) 0.6f else 1f); c.drawText(r, margen, y + al * 0.8f, p); y += al } }
            "contorno" -> { p.style = Paint.Style.STROKE; p.strokeWidth = 0.7f * u; p.strokeJoin = Paint.Join.ROUND; c.drawText(l[0], cx, base(y, m.t * u), p); y += m.t * u }
            "cursiva" -> { sombra(); p.textSkewX = -0.18f; c.drawText(l[0], cx, base(y, m.t * u), p); val an = min(mas, cabe) / 2; y += m.t * u; c.drawRect(cx - an, y + 0.4f * u, cx + an, y + 1.8f * u, p); y += 3 * u }
            "tecno" -> { val an = min(mas, cabe) / 2 + 5.5f * u; val al = (m.t + 6.8f) * u; caja.set(cx - an, y + 0.4f * u, cx + an, y + al)
                f.style = Paint.Style.FILL; f.color = 0x47000000; c.drawRoundRect(caja, 4 * u, 4 * u, f); f.style = Paint.Style.STROKE; f.strokeWidth = 0.8f * u; f.color = color; c.drawRoundRect(caja, 4 * u, 4 * u, f)
                sombra(); c.drawText(l[0], cx, base(y, al), p); y += (m.t + 7.6f) * u }
            "pastilla" -> { val fe = fecha(); letraFecha(3.7f); val an = maxOf(min(mas, cabe), f.measureText(fe)) / 2 + 7 * u; caja.set(cx - an, y, cx + an, y + 29 * u)
                val g = Paint(Paint.ANTI_ALIAS_FLAG).apply { this.color = 0x57000000 }; c.drawRoundRect(caja, 12 * u, 12 * u, g)
                c.drawText(l[0], cx, base(y + 3 * u, 17 * u), p); c.drawText(fe, cx, y + 24.6f * u, f); return }
            else -> { sombra(); c.drawText(l[0], cx, base(y, m.t * u), p); y += m.t * u }
        }
        val deporte = estilo == "cursiva"
        letraFecha(if (deporte) 3.4f else 4.2f); f.setShadowLayer(3 * u, 0f, 0.6f * u, 0x73000000)
        if (deporte) f.letterSpacing = 0.12f; if (izq) f.textAlign = Paint.Align.LEFT
        c.drawText(if (deporte) fecha().uppercase() else fecha(), if (izq) margen else cx, y + 6 * u, f)
    }
    private fun letraFecha(t: Float) { f.reset(); f.isAntiAlias = true; f.color = Color.WHITE; f.textSize = t * u; f.typeface = Typeface.create("sans-serif-medium", Typeface.NORMAL); f.textAlign = Paint.Align.CENTER }

    private fun agujas(c: Canvas, x: Float, y: Float) {
        val e = 0.4f * u // la esfera mide 100 en la muestra y aquí 40u
        f.reset(); f.isAntiAlias = true; f.color = 0x47000000; c.drawCircle(x, y, 47 * e, f)
        f.style = Paint.Style.STROKE; f.strokeCap = Paint.Cap.ROUND; f.color = color; f.strokeWidth = 2.5f * e; c.drawCircle(x, y, 47 * e, f)
        fun raya(grados: Double, de: Float, a: Float, grueso: Float) { val s = sin(Math.toRadians(grados)).toFloat(); val k = cos(Math.toRadians(grados)).toFloat(); f.strokeWidth = grueso * e; c.drawLine(x + de * e * s, y - de * e * k, x + a * e * s, y - a * e * k, f) }
        for (i in 0 until 12) raya(i * 30.0, if (i % 3 == 0) 37f else 40f, 42f, if (i % 3 == 0) 3f else 1.6f)
        val t = Calendar.getInstance(); val m = t.get(Calendar.MINUTE)
        raya(t.get(Calendar.HOUR) * 30 + m / 2.0, 0f, 22f, 5f); raya(m * 6.0, 0f, 33f, 3.4f)
        f.style = Paint.Style.FILL; c.drawCircle(x, y, 3.6f * e, f)
    }

    private companion object {
        val HORAS = listOf("doce", "una", "dos", "tres", "cuatro", "cinco", "seis", "siete", "ocho", "nueve", "diez", "once")
        val MINUTOS = listOf("en punto", "uno", "dos", "tres", "cuatro", "cinco", "seis", "siete", "ocho", "nueve", "diez", "once", "doce", "trece", "catorce", "quince", "dieciséis", "diecisiete", "dieciocho", "diecinueve",
            "veinte", "veintiuno", "veintidós", "veintitrés", "veinticuatro", "veinticinco", "veintiséis", "veintisiete", "veintiocho", "veintinueve")
        val DECENAS = mapOf(3 to "treinta", 4 to "cuarenta", 5 to "cincuenta")
        fun enPalabras(h: Int, m: Int) = listOf(if (h % 12 == 1) "Es la" else "Son las", HORAS[h % 12] + (if (m > 0) " y" else ""),
            if (m < 30) MINUTOS[m] else DECENAS[m / 10] + (if (m % 10 > 0) " y ${MINUTOS[m % 10]}" else ""))
    }
}
