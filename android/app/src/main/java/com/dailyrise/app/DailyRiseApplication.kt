package com.dailyrise.app

import android.app.Application
import com.dailyrise.app.worker.DailyUpdateWorker

class DailyRiseApplication : Application() {
    override fun onCreate() {
        super.onCreate()
        DailyUpdateWorker.ensureChannel(this)
    }
}
