package com.dailyrise.app.worker

import android.Manifest
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.content.ContextCompat
import androidx.work.CoroutineWorker
import androidx.work.WorkerParameters
import com.dailyrise.app.MainActivity
import com.dailyrise.app.data.PreferencesRepository
import com.dailyrise.app.data.Quote
import com.dailyrise.app.data.QuoteRepository
import com.dailyrise.app.wallpaper.WallpaperApplier
import com.dailyrise.app.wallpaper.WallpaperRenderer

class DailyUpdateWorker(
    appContext: Context,
    workerParams: WorkerParameters
) : CoroutineWorker(appContext, workerParams) {

    override suspend fun doWork(): Result {
        val prefsRepo = PreferencesRepository(applicationContext)
        val quoteRepo = QuoteRepository(applicationContext)

        val prefs = prefsRepo.getPreferences()
        if (!prefs.onboardingComplete || prefs.dailyPaused) {
            DailyScheduler.scheduleNext(applicationContext, prefs)
            return Result.success()
        }

        val state = prefsRepo.getDailyState()
        val today = QuoteRepository.todayIso()

        val pick = quoteRepo.pickNext(prefs, state)
        val newState = state.copy(
            currentQuoteId = pick.quote.id,
            currentStyle = pick.style,
            shownQuoteIds = pick.updatedShownIds,
            interestCursor = pick.nextInterestCursor,
            styleCursor = pick.nextStyleCursor,
            lastUpdatedDate = today
        )
        prefsRepo.saveDailyState(newState)

        val bitmap = WallpaperRenderer.render(applicationContext, pick.quote, pick.style)
        WallpaperApplier.apply(applicationContext, bitmap, prefs.wallpaperTarget)
        bitmap.recycle()

        // Enforce at most ONE notification per day
        if (prefs.notificationsEnabled && state.lastNotificationDate != today) {
            showQuoteNotification(pick.quote)
            prefsRepo.markNotificationSentToday(today)
        }

        DailyScheduler.scheduleNext(applicationContext, prefs)
        return Result.success()
    }

    private fun showQuoteNotification(quote: Quote) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            val granted = ContextCompat.checkSelfPermission(
                applicationContext,
                Manifest.permission.POST_NOTIFICATIONS
            ) == PackageManager.PERMISSION_GRANTED
            if (!granted) return
        }

        ensureChannel(applicationContext)

        val openAppIntent = Intent(applicationContext, MainActivity::class.java).apply {
            flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
        }
        val pendingIntent = PendingIntent.getActivity(
            applicationContext,
            1001,
            openAppIntent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        val body = quote.author?.let { "${quote.text} — $it" } ?: quote.text
        val notification = NotificationCompat.Builder(applicationContext, CHANNEL_ID)
            .setSmallIcon(android.R.drawable.ic_menu_day)
            .setContentTitle("DailyRise")
            .setContentText(body)
            .setStyle(NotificationCompat.BigTextStyle().bigText(body))
            .setContentIntent(pendingIntent)
            .setAutoCancel(true)
            .setPriority(NotificationCompat.PRIORITY_DEFAULT)
            .build()

        NotificationManagerCompat.from(applicationContext).notify(NOTIFICATION_ID, notification)
    }

    companion object {
        const val CHANNEL_ID = "dailyrise_quote_channel"
        private const val NOTIFICATION_ID = 7001

        fun ensureChannel(context: Context) {
            val channel = NotificationChannel(
                CHANNEL_ID,
                "Daily Quotes",
                NotificationManager.IMPORTANCE_DEFAULT
            ).apply {
                description = "At most one quiet motivational quote each day."
            }
            val nm = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
            nm.createNotificationChannel(channel)
        }
    }
}
