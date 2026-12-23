package com.dailyrise.app.wallpaper

import android.content.Context
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.LinearGradient
import android.graphics.Paint
import android.graphics.Path
import android.graphics.RadialGradient
import android.graphics.RectF
import android.graphics.Shader
import android.graphics.Typeface
import android.text.Layout
import android.text.SpannableString
import android.text.Spanned
import android.text.StaticLayout
import android.text.TextPaint
import android.text.style.ForegroundColorSpan
import com.dailyrise.app.data.ImageStyle
import com.dailyrise.app.data.Quote
import kotlin.math.PI
import kotlin.math.min
import kotlin.math.sin

object WallpaperRenderer {

    /**
     * Renders a crisp wallpaper Bitmap on-device:
     * 1) Center-crops any image inside assets/backgrounds/<style>/ (if present),
     *    otherwise generates a rich gradient + geometric background in code.
     * 2) Applies a measured dark gradient scrim overlay.
     * 3) Draws large bold quote text with highlightWords in accent color and author below,
     *    positioned clear of the lock screen clock (top 28%) and bottom shortcuts (bottom 22%).
     */
    fun render(
        context: Context,
        quote: Quote,
        style: ImageStyle,
        width: Int = 1080,
        height: Int = 1920
    ): Bitmap {
        val bitmap = Bitmap.createBitmap(width, height, Bitmap.Config.ARGB_8888)
        val canvas = Canvas(bitmap)

        val assetBitmap = loadRandomStyleAsset(context, style)
        if (assetBitmap != null) {
            drawCenterCrop(canvas, assetBitmap, width, height)
            assetBitmap.recycle()
        } else {
            drawProceduralBackground(canvas, style, width, height)
        }

        // Measured dark gradient overlay for strong contrast on every backdrop
        val scrimPaint = Paint().apply {
            shader = LinearGradient(
                0f, 0f, 0f, height.toFloat(),
                intArrayOf(
                    Color.argb(184, 6, 8, 12),
                    Color.argb(145, 6, 8, 12),
                    Color.argb(196, 6, 8, 12),
                    Color.argb(160, 6, 8, 12),
                    Color.argb(220, 6, 8, 12)
                ),
                floatArrayOf(0f, 0.28f, 0.50f, 0.76f, 1f),
                Shader.TileMode.CLAMP
            )
        }
        canvas.drawRect(0f, 0f, width.toFloat(), height.toFloat(), scrimPaint)

        val accentColor = style.accentHex.toInt()
        val sidePadding = width * 0.10f
        val safeTop = height * 0.28f
        val safeBottom = height * 0.78f
        val safeHeight = safeBottom - safeTop
        val textWidth = (width - sidePadding * 2).toInt()

        val spannable = buildHighlightedSpan(quote.text, quote.highlightWords, accentColor)

        var textSize = width * 0.078f
        val minSize = width * 0.050f
        var layout: StaticLayout

        while (true) {
            val paint = TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
                color = Color.parseColor("#F6F2EA")
                this.textSize = textSize
                typeface = Typeface.create(Typeface.SANS_SERIF, Typeface.BOLD)
                setShadowLayer(width * 0.022f, 0f, height * 0.002f, Color.argb(140, 0, 0, 0))
            }
            layout = StaticLayout.Builder
                .obtain(spannable, 0, spannable.length, paint, textWidth)
                .setAlignment(Layout.Alignment.ALIGN_NORMAL)
                .setLineSpacing(0f, 1.2f)
                .setIncludePad(false)
                .build()

            if (layout.height <= safeHeight * 0.72f || textSize <= minSize) {
                break
            }
            textSize -= width * 0.004f
        }

        val authorPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = Color.argb(190, 242, 237, 228)
            this.textSize = width * 0.036f
            typeface = Typeface.create(Typeface.SANS_SERIF, Typeface.NORMAL)
        }

        val authorExtra = if (quote.author != null) textSize * 1.1f else 0f
        val blockHeight = layout.height + authorExtra
        val startY = (safeTop + safeBottom) / 2f - blockHeight / 2f

        // Minimal accent rule above the quote
        val rulePaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = accentColor
        }
        val ruleHeight = (width * 0.0045f).coerceAtLeast(3f)
        canvas.drawRect(sidePadding, startY - textSize * 0.45f, sidePadding + width * 0.10f, startY - textSize * 0.45f + ruleHeight, rulePaint)

        canvas.save()
        canvas.translate(sidePadding, startY)
        layout.draw(canvas)
        canvas.restore()

        quote.author?.let { author ->
            canvas.drawText(
                "— $author",
                sidePadding,
                startY + layout.height + textSize * 0.75f,
                authorPaint
            )
        }

        return bitmap
    }

    private fun buildHighlightedSpan(text: String, highlights: List<String>, accentColor: Int): SpannableString {
        val span = SpannableString(text)
        val lower = text.lowercase()
        for (phrase in highlights) {
            val needle = phrase.trim().lowercase()
            if (needle.isEmpty()) continue
            var from = 0
            while (from < lower.length) {
                val idx = lower.indexOf(needle, from)
                if (idx == -1) break
                span.setSpan(
                    ForegroundColorSpan(accentColor),
                    idx,
                    (idx + needle.length).coerceAtMost(text.length),
                    Spanned.SPAN_EXCLUSIVE_EXCLUSIVE
                )
                from = idx + needle.length
            }
        }
        return span
    }

    private fun loadRandomStyleAsset(context: Context, style: ImageStyle): Bitmap? {
        return try {
            val dir = "backgrounds/${style.folder}"
            val files = context.assets.list(dir)
                ?.filter { name ->
                    val low = name.lowercase()
                    low.endsWith(".jpg") || low.endsWith(".jpeg") || low.endsWith(".png") || low.endsWith(".webp")
                }
                .orEmpty()
            if (files.isEmpty()) return null
            val chosen = files.random()
            context.assets.open("$dir/$chosen").use { stream ->
                BitmapFactory.decodeStream(stream)
            }
        } catch (_: Exception) {
            null
        }
    }

    private fun drawCenterCrop(canvas: Canvas, bitmap: Bitmap, targetW: Int, targetH: Int) {
        val srcRatio = bitmap.width.toFloat() / bitmap.height.toFloat()
        val dstRatio = targetW.toFloat() / targetH.toFloat()
        val destRect = if (srcRatio > dstRatio) {
            val drawW = targetH * srcRatio
            val left = (targetW - drawW) / 2f
            RectF(left, 0f, left + drawW, targetH.toFloat())
        } else {
            val drawH = targetW / srcRatio
            val top = (targetH - drawH) / 2f
            RectF(0f, top, targetW.toFloat(), top + drawH)
        }
        canvas.drawBitmap(bitmap, null, destRect, Paint(Paint.FILTER_BITMAP_FLAG))
    }

    private fun drawProceduralBackground(canvas: Canvas, style: ImageStyle, w: Int, h: Int) {
        val bgPaint = Paint().apply {
            shader = LinearGradient(
                0f, 0f, 0f, h.toFloat(),
                intArrayOf(style.topHex.toInt(), style.midHex.toInt(), style.bottomHex.toInt()),
                floatArrayOf(0f, 0.55f, 1f),
                Shader.TileMode.CLAMP
            )
        }
        canvas.drawRect(0f, 0f, w.toFloat(), h.toFloat(), bgPaint)

        val accent = style.accentHex.toInt()
        val glowPaint = Paint().apply {
            shader = RadialGradient(
                w * 0.5f, h * 0.68f, w * 0.9f,
                intArrayOf(
                    Color.argb(38, Color.red(accent), Color.green(accent), Color.blue(accent)),
                    Color.TRANSPARENT
                ),
                floatArrayOf(0f, 1f),
                Shader.TileMode.CLAMP
            )
        }
        canvas.drawRect(0f, 0f, w.toFloat(), h.toFloat(), glowPaint)

        val strokePaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            this.style = Paint.Style.STROKE
            color = Color.argb(32, Color.red(accent), Color.green(accent), Color.blue(accent))
            strokeWidth = (w * 0.0022f).coerceAtLeast(1.5f)
        }

        when (style) {
            ImageStyle.CITY -> {
                val fill = Paint().apply { color = Color.parseColor("#080B11") }
                val heights = listOf(0.20f, 0.27f, 0.18f, 0.31f, 0.23f, 0.29f, 0.21f, 0.26f, 0.19f)
                val barW = w / heights.size.toFloat()
                heights.forEachIndexed { idx, hf ->
                    val left = idx * barW
                    canvas.drawRect(left, h * (1f - hf), left + barW * 0.92f, h.toFloat(), fill)
                }
            }
            ImageStyle.NATURE -> {
                listOf(0.76f to "#222E38", 0.84f to "#151D24", 0.91f to "#0A0E12").forEachIndexed { idx, (yf, col) ->
                    val path = Path().apply {
                        moveTo(0f, h.toFloat())
                        for (i in 0..48) {
                            val t = i / 48f
                            val y = h * yf - sin(t * PI * (1.8 + idx * 0.5) + idx).toFloat() * h * 0.045f
                            lineTo(t * w, y)
                        }
                        lineTo(w.toFloat(), h.toFloat())
                        close()
                    }
                    canvas.drawPath(path, Paint(Paint.ANTI_ALIAS_FLAG).apply { color = Color.parseColor(col) })
                }
            }
            ImageStyle.AESTHETIC -> {
                for (i in 0..3) {
                    val r = w * (0.28f + i * 0.09f)
                    canvas.drawArc(
                        RectF(w / 2f - r, h * 0.56f - r, w / 2f + r, h * 0.56f + r),
                        180f, 180f, false, strokePaint
                    )
                }
            }
            ImageStyle.GYM_SPORTS -> {
                val beam = Path().apply {
                    moveTo(w * 0.65f, 0f)
                    lineTo(w.toFloat(), 0f)
                    lineTo(w * 0.35f, h.toFloat())
                    lineTo(0f, h * 0.72f)
                    close()
                }
                canvas.drawPath(beam, Paint(Paint.ANTI_ALIAS_FLAG).apply {
                    shader = LinearGradient(
                        w * 0.85f, 0f, w * 0.2f, h * 0.78f,
                        Color.argb(38, Color.red(accent), Color.green(accent), Color.blue(accent)),
                        Color.TRANSPARENT,
                        Shader.TileMode.CLAMP
                    )
                })
            }
            ImageStyle.TECH -> {
                val step = w * 0.09f
                var x = -h.toFloat()
                while (x < w + h) {
                    canvas.drawLine(x, 0f, x + h * 0.45f, h.toFloat(), strokePaint)
                    x += step
                }
            }
            ImageStyle.AI -> {
                for (i in 0..4) {
                    val path = Path()
                    for (s in 0..48) {
                        val t = s / 48f
                        val px = t * w
                        val py = h * (0.58f + i * 0.045f) + sin(t * PI * 2 + i * 0.7).toFloat() * h * 0.04f
                        if (s == 0) path.moveTo(px, py) else path.lineTo(px, py)
                    }
                    canvas.drawPath(path, strokePaint)
                }
            }
            ImageStyle.MINIMAL_DARK -> {
                val centerR = min(w, h) * 0.22f
                for (i in 0..4) {
                    canvas.drawCircle(w * 0.5f, h * 0.52f, centerR + i * w * 0.11f, strokePaint)
                }
            }
        }
    }
}
