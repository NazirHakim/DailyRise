package com.dailyrise.app.wallpaper

import android.app.WallpaperManager
import android.content.Context
import android.graphics.Bitmap
import com.dailyrise.app.data.ApplyResult
import com.dailyrise.app.data.WallpaperTarget
import java.io.IOException

object WallpaperApplier {

    /**
     * Applies a rendered Bitmap using WallpaperManager with FLAG_LOCK and/or FLAG_SYSTEM.
     * Always returns a clear, human-readable message if the device or launcher refuses.
     */
    fun apply(context: Context, bitmap: Bitmap, target: WallpaperTarget): ApplyResult {
        val manager = WallpaperManager.getInstance(context)

        if (!manager.isWallpaperSupported) {
            return ApplyResult.Failure("This device does not allow apps to change wallpapers.")
        }
        if (!manager.isSetWallpaperAllowed) {
            return ApplyResult.Failure("Wallpaper changes are currently restricted by device policy or settings.")
        }

        val flags = when (target) {
            WallpaperTarget.LOCK -> WallpaperManager.FLAG_LOCK
            WallpaperTarget.HOME -> WallpaperManager.FLAG_SYSTEM
            WallpaperTarget.BOTH -> WallpaperManager.FLAG_LOCK or WallpaperManager.FLAG_SYSTEM
        }

        return try {
            manager.setBitmap(bitmap, null, true, flags)
            ApplyResult.Success("Applied to ${target.label.lowercase()}.")
        } catch (_: SecurityException) {
            ApplyResult.Failure("Permission was denied by your device when trying to set the wallpaper.")
        } catch (_: UnsupportedOperationException) {
            ApplyResult.Failure("Your device does not support setting the ${target.label.lowercase()} independently. Try Both screens.")
        } catch (e: IOException) {
            ApplyResult.Failure("Could not write the wallpaper image (${e.localizedMessage ?: "I/O error"}).")
        } catch (e: Exception) {
            ApplyResult.Failure("Unable to set wallpaper: ${e.localizedMessage ?: "unexpected error"}.")
        }
    }
}
