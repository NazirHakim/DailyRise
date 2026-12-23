package com.dailyrise.app

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.AutoAwesome
import androidx.compose.material.icons.outlined.FavoriteBorder
import androidx.compose.material.icons.outlined.Settings
import androidx.compose.material3.Icon
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.Scaffold
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import com.dailyrise.app.data.ApplyResult
import com.dailyrise.app.data.DailyState
import com.dailyrise.app.data.PreferencesRepository
import com.dailyrise.app.data.Quote
import com.dailyrise.app.data.QuoteRepository
import com.dailyrise.app.data.UserPreferences
import com.dailyrise.app.ui.FavoritesScreen
import com.dailyrise.app.ui.OnboardingScreen
import com.dailyrise.app.ui.SettingsScreen
import com.dailyrise.app.ui.TodayScreen
import com.dailyrise.app.ui.theme.DailyRiseTheme
import com.dailyrise.app.ui.theme.SurfaceDark
import com.dailyrise.app.wallpaper.WallpaperApplier
import com.dailyrise.app.wallpaper.WallpaperRenderer
import com.dailyrise.app.wallpaper.WallpaperSharer
import com.dailyrise.app.worker.DailyScheduler
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext

private enum class AppTab(val label: String) {
    TODAY("Today"),
    FAVORITES("Favorites"),
    SETTINGS("Settings")
}

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()

        val prefsRepo = PreferencesRepository(this)
        val quoteRepo = QuoteRepository(this)

        setContent {
            DailyRiseTheme {
                DailyRiseRoot(
                    prefsRepo = prefsRepo,
                    quoteRepo = quoteRepo,
                    onApplyWallpaper = { quote, style, target ->
                        withContext(Dispatchers.Default) {
                            val bmp = WallpaperRenderer.render(this@MainActivity, quote, style)
                            val result = WallpaperApplier.apply(this@MainActivity, bmp, target)
                            bmp.recycle()
                            result
                        }
                    },
                    onShareWallpaper = { quote, style ->
                        WallpaperSharer.shareWallpaper(this@MainActivity, quote, style)
                    },
                    onReschedule = { prefs ->
                        DailyScheduler.scheduleNext(this@MainActivity, prefs)
                    }
                )
            }
        }
    }
}

@Composable
private fun DailyRiseRoot(
    prefsRepo: PreferencesRepository,
    quoteRepo: QuoteRepository,
    onApplyWallpaper: suspend (Quote, com.dailyrise.app.data.ImageStyle, com.dailyrise.app.data.WallpaperTarget) -> ApplyResult,
    onShareWallpaper: (Quote, com.dailyrise.app.data.ImageStyle) -> Unit,
    onReschedule: (UserPreferences) -> Unit
) {
    val prefs by prefsRepo.preferencesFlow.collectAsState(initial = UserPreferences())
    val state by prefsRepo.dailyStateFlow.collectAsState(initial = DailyState())
    val scope = rememberCoroutineScope()
    val snackbarHostState = remember { SnackbarHostState() }
    var activeTab by remember { mutableStateOf(AppTab.TODAY) }

    val allQuotes = remember { quoteRepo.getAllQuotes() }
    val currentQuote = remember(state.currentQuoteId, allQuotes) {
        quoteRepo.findById(state.currentQuoteId) ?: allQuotes.first()
    }
    val favoriteQuotes = remember(state.favoriteQuoteIds, allQuotes) {
        allQuotes.filter { it.id in state.favoriteQuoteIds }
    }

    if (!prefs.onboardingComplete) {
        OnboardingScreen(
            initialPreferences = prefs,
            previewQuote = currentQuote,
            onFinish = { newPrefs, applyNow ->
                scope.launch {
                    prefsRepo.savePreferences(newPrefs)
                    val pick = quoteRepo.pickNext(newPrefs, state.copy(currentQuoteId = null))
                    val nextState = state.copy(
                        currentQuoteId = pick.quote.id,
                        currentStyle = pick.style,
                        shownQuoteIds = pick.updatedShownIds,
                        interestCursor = pick.nextInterestCursor,
                        styleCursor = pick.nextStyleCursor,
                        lastUpdatedDate = QuoteRepository.todayIso()
                    )
                    prefsRepo.saveDailyState(nextState)
                    onReschedule(newPrefs)

                    if (applyNow) {
                        val result = onApplyWallpaper(pick.quote, pick.style, newPrefs.wallpaperTarget)
                        val msg = when (result) {
                            is ApplyResult.Success -> result.message
                            is ApplyResult.Failure -> result.message
                        }
                        snackbarHostState.showSnackbar(msg)
                    }
                }
            }
        )
        return
    }

    Scaffold(
        snackbarHost = { SnackbarHost(snackbarHostState) },
        bottomBar = {
            NavigationBar(containerColor = SurfaceDark) {
                NavigationBarItem(
                    selected = activeTab == AppTab.TODAY,
                    onClick = { activeTab = AppTab.TODAY },
                    icon = { Icon(Icons.Outlined.AutoAwesome, contentDescription = null) },
                    label = { Text(AppTab.TODAY.label) }
                )
                NavigationBarItem(
                    selected = activeTab == AppTab.FAVORITES,
                    onClick = { activeTab = AppTab.FAVORITES },
                    icon = { Icon(Icons.Outlined.FavoriteBorder, contentDescription = null) },
                    label = { Text(AppTab.FAVORITES.label) }
                )
                NavigationBarItem(
                    selected = activeTab == AppTab.SETTINGS,
                    onClick = { activeTab = AppTab.SETTINGS },
                    icon = { Icon(Icons.Outlined.Settings, contentDescription = null) },
                    label = { Text(AppTab.SETTINGS.label) }
                )
            }
        }
    ) { padding ->
        Box(modifier = Modifier.fillMaxSize().padding(padding)) {
            when (activeTab) {
                AppTab.TODAY -> TodayScreen(
                    quote = currentQuote,
                    style = state.currentStyle,
                    target = prefs.wallpaperTarget,
                    isFavorite = currentQuote.id in state.favoriteQuoteIds,
                    onApplyConfirmed = {
                        scope.launch {
                            val result = onApplyWallpaper(currentQuote, state.currentStyle, prefs.wallpaperTarget)
                            val msg = when (result) {
                                is ApplyResult.Success -> result.message
                                is ApplyResult.Failure -> result.message
                            }
                            snackbarHostState.showSnackbar(msg)
                        }
                    },
                    onNextQuote = {
                        scope.launch {
                            val pick = quoteRepo.pickNext(prefs, state)
                            prefsRepo.saveDailyState(
                                state.copy(
                                    currentQuoteId = pick.quote.id,
                                    currentStyle = pick.style,
                                    shownQuoteIds = pick.updatedShownIds,
                                    interestCursor = pick.nextInterestCursor,
                                    styleCursor = pick.nextStyleCursor
                                )
                            )
                        }
                    },
                    onToggleFavorite = {
                        scope.launch {
                            val added = prefsRepo.toggleFavorite(currentQuote.id)
                            snackbarHostState.showSnackbar(if (added) "Saved to Favorites." else "Removed from Favorites.")
                        }
                    },
                    onShare = {
                        onShareWallpaper(currentQuote, state.currentStyle)
                    }
                )
                AppTab.FAVORITES -> FavoritesScreen(
                    favorites = favoriteQuotes,
                    onApply = { q ->
                        scope.launch {
                            val result = onApplyWallpaper(q, state.currentStyle, prefs.wallpaperTarget)
                            val msg = when (result) {
                                is ApplyResult.Success -> result.message
                                is ApplyResult.Failure -> result.message
                            }
                            snackbarHostState.showSnackbar(msg)
                        }
                    },
                    onShare = { q -> onShareWallpaper(q, state.currentStyle) },
                    onRemove = { q -> scope.launch { prefsRepo.toggleFavorite(q.id) } }
                )
                AppTab.SETTINGS -> SettingsScreen(
                    prefs = prefs,
                    onUpdatePrefs = { updated ->
                        scope.launch {
                            prefsRepo.savePreferences(updated)
                            onReschedule(updated)
                        }
                    }
                )
            }
        }
    }
}
