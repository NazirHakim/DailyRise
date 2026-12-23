package com.dailyrise.app.worker

import android.content.Context
import androidx.work.ExistingWorkPolicy
import androidx.work.OneTimeWorkRequestBuilder
import androidx.work.WorkManager
import com.dailyrise.app.data.UserPreferences
import java.time.Duration
import java.time.ZonedDateTime
import java.util.concurrent.TimeUnit

object DailyScheduler {
    private const val UNIQUE_WORK_NAME = "dailyrise_daily_update"

    /**
     * Schedules exactly one daily update near the user's chosen time.
     * Chaining a unique OneTimeWorkRequest keeps drift tight around the chosen hour
     * while surviving device reboots cleanly via WorkManager + BootReceiver.
     */
    fun scheduleNext(context: Context, prefs: UserPreferences) {
        val workManager = WorkManager.getInstance(context)
        if (!prefs.onboardingComplete || prefs.dailyPaused) {
            workManager.cancelUniqueWork(UNIQUE_WORK_NAME)
            return
        }

        val now = ZonedDateTime.now()
        var next = now
            .withHour(prefs.updateHour)
            .withMinute(prefs.updateMinute)
            .withSecond(0)
            .withNano(0)

        if (!next.isAfter(now)) {
            next = next.plusDays(1)
        }

        val delayMillis = Duration.between(now, next).toMillis().coerceAtLeast(60_000L)

        val request = OneTimeWorkRequestBuilder<DailyUpdateWorker>()
            .setInitialDelay(delayMillis, TimeUnit.MILLISECONDS)
            .build()

        workManager.enqueueUniqueWork(
            UNIQUE_WORK_NAME,
            ExistingWorkPolicy.REPLACE,
            request
        )
    }
}
