package com.dailyrise.app.data

import android.content.Context
import androidx.datastore.preferences.core.booleanPreferencesKey
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.core.intPreferencesKey
import androidx.datastore.preferences.core.stringPreferencesKey
import androidx.datastore.preferences.core.stringSetPreferencesKey
import androidx.datastore.preferences.preferencesDataStore
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.flow.map

private val Context.dataStore by preferencesDataStore(name = "dailyrise_prefs")

class PreferencesRepository(private val context: Context) {

    private object Keys {
        val ONBOARDING_COMPLETE = booleanPreferencesKey("onboarding_complete")
        val INTERESTS = stringSetPreferencesKey("interests")
        val IMAGE_STYLES = stringSetPreferencesKey("image_styles")
        val WALLPAPER_TARGET = stringPreferencesKey("wallpaper_target")
        val UPDATE_HOUR = intPreferencesKey("update_hour")
        val UPDATE_MINUTE = intPreferencesKey("update_minute")
        val NOTIFICATIONS_ENABLED = booleanPreferencesKey("notifications_enabled")
        val DAILY_PAUSED = booleanPreferencesKey("daily_paused")

        val CURRENT_QUOTE_ID = stringPreferencesKey("current_quote_id")
        val CURRENT_STYLE = stringPreferencesKey("current_style")
        val SHOWN_QUOTE_IDS = stringSetPreferencesKey("shown_quote_ids")
        val FAVORITE_QUOTE_IDS = stringSetPreferencesKey("favorite_quote_ids")
        val INTEREST_CURSOR = intPreferencesKey("interest_cursor")
        val STYLE_CURSOR = intPreferencesKey("style_cursor")
        val LAST_NOTIFICATION_DATE = stringPreferencesKey("last_notification_date")
        val LAST_UPDATED_DATE = stringPreferencesKey("last_updated_date")
    }

    val preferencesFlow: Flow<UserPreferences> = context.dataStore.data.map { p ->
        val interests = p[Keys.INTERESTS]
            ?.mapNotNull { name -> Interest.entries.firstOrNull { it.name == name } }
            ?.toSet()
            ?.takeIf { it.isNotEmpty() }
            ?: setOf(Interest.STUDENT, Interest.DEVELOPER, Interest.GYM)

        val styles = p[Keys.IMAGE_STYLES]
            ?.mapNotNull { folder -> ImageStyle.entries.firstOrNull { it.folder == folder } }
            ?.toSet()
            ?.takeIf { it.isNotEmpty() }
            ?: setOf(ImageStyle.NATURE, ImageStyle.CITY, ImageStyle.MINIMAL_DARK)

        UserPreferences(
            onboardingComplete = p[Keys.ONBOARDING_COMPLETE] ?: false,
            interests = interests,
            imageStyles = styles,
            wallpaperTarget = WallpaperTarget.fromName(p[Keys.WALLPAPER_TARGET]),
            updateHour = p[Keys.UPDATE_HOUR] ?: 7,
            updateMinute = p[Keys.UPDATE_MINUTE] ?: 0,
            notificationsEnabled = p[Keys.NOTIFICATIONS_ENABLED] ?: false,
            dailyPaused = p[Keys.DAILY_PAUSED] ?: false
        )
    }

    val dailyStateFlow: Flow<DailyState> = context.dataStore.data.map { p ->
        DailyState(
            currentQuoteId = p[Keys.CURRENT_QUOTE_ID],
            currentStyle = ImageStyle.fromFolder(p[Keys.CURRENT_STYLE] ?: ImageStyle.NATURE.folder),
            shownQuoteIds = p[Keys.SHOWN_QUOTE_IDS] ?: emptySet(),
            favoriteQuoteIds = p[Keys.FAVORITE_QUOTE_IDS] ?: emptySet(),
            interestCursor = p[Keys.INTEREST_CURSOR] ?: 0,
            styleCursor = p[Keys.STYLE_CURSOR] ?: 0,
            lastNotificationDate = p[Keys.LAST_NOTIFICATION_DATE] ?: "",
            lastUpdatedDate = p[Keys.LAST_UPDATED_DATE] ?: ""
        )
    }

    suspend fun getPreferences(): UserPreferences = preferencesFlow.first()
    suspend fun getDailyState(): DailyState = dailyStateFlow.first()

    suspend fun savePreferences(prefs: UserPreferences) {
        context.dataStore.edit { p ->
            p[Keys.ONBOARDING_COMPLETE] = prefs.onboardingComplete
            p[Keys.INTERESTS] = prefs.interests.map { it.name }.toSet()
            p[Keys.IMAGE_STYLES] = prefs.imageStyles.map { it.folder }.toSet()
            p[Keys.WALLPAPER_TARGET] = prefs.wallpaperTarget.name
            p[Keys.UPDATE_HOUR] = prefs.updateHour
            p[Keys.UPDATE_MINUTE] = prefs.updateMinute
            p[Keys.NOTIFICATIONS_ENABLED] = prefs.notificationsEnabled
            p[Keys.DAILY_PAUSED] = prefs.dailyPaused
        }
    }

    suspend fun saveDailyState(state: DailyState) {
        context.dataStore.edit { p ->
            if (state.currentQuoteId != null) {
                p[Keys.CURRENT_QUOTE_ID] = state.currentQuoteId
            }
            p[Keys.CURRENT_STYLE] = state.currentStyle.folder
            p[Keys.SHOWN_QUOTE_IDS] = state.shownQuoteIds
            p[Keys.FAVORITE_QUOTE_IDS] = state.favoriteQuoteIds
            p[Keys.INTEREST_CURSOR] = state.interestCursor
            p[Keys.STYLE_CURSOR] = state.styleCursor
            p[Keys.LAST_NOTIFICATION_DATE] = state.lastNotificationDate
            p[Keys.LAST_UPDATED_DATE] = state.lastUpdatedDate
        }
    }

    suspend fun toggleFavorite(quoteId: String): Boolean {
        var added = false
        context.dataStore.edit { p ->
            val current = (p[Keys.FAVORITE_QUOTE_IDS] ?: emptySet()).toMutableSet()
            added = if (current.contains(quoteId)) {
                current.remove(quoteId)
                false
            } else {
                current.add(quoteId)
                true
            }
            p[Keys.FAVORITE_QUOTE_IDS] = current
        }
        return added
    }

    suspend fun markNotificationSentToday(dateIso: String) {
        context.dataStore.edit { p ->
            p[Keys.LAST_NOTIFICATION_DATE] = dateIso
        }
    }
}
