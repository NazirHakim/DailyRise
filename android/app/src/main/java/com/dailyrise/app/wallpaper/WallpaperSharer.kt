package com.dailyrise.app.wallpaper

import android.content.Context
import android.content.Intent
import android.graphics.Bitmap
import androidx.core.content.FileProvider
import com.dailyrise.app.data.ImageStyle
import com.dailyrise.app.data.Quote
import java.io.File
import java.io.FileOutputStream

object WallpaperSharer {

    fun shareWallpaper(context: Context, quote: Quote, style: ImageStyle) {
        val bitmap = WallpaperRenderer.render(context, quote, style, 1080, 1920)
        val dir = File(context.cacheDir, "shared").apply { mkdirs() }
        val file = File(dir, "dailyrise-${quote.id}.png")
        FileOutputStream(file).use { out ->
            bitmap.compress(Bitmap.CompressFormat.PNG, 95, out)
        }
        bitmap.recycle()

        val uri = FileProvider.getUriForFile(
            context,
            "${context.packageName}.fileprovider",
            file
        )
        val shareText = quote.author?.let { "\"${quote.text}\" — $it" } ?: "\"${quote.text}\""
        val intent = Intent(Intent.ACTION_SEND).apply {
            type = "image/png"
            putExtra(Intent.EXTRA_STREAM, uri)
            putExtra(Intent.EXTRA_TEXT, shareText)
            addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
        }
        context.startActivity(Intent.createChooser(intent, "Share DailyRise quote"))
    }
}
