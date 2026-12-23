package com.dailyrise.app.ui

import android.Manifest
import android.app.TimePickerDialog
import android.content.pm.PackageManager
import android.os.Build
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.FilterChip
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.dp
import androidx.core.content.ContextCompat
import com.dailyrise.app.data.ImageStyle
import com.dailyrise.app.data.Interest
import com.dailyrise.app.data.UserPreferences
import com.dailyrise.app.data.WallpaperTarget
import com.dailyrise.app.ui.theme.CanvasDark
import com.dailyrise.app.ui.theme.SurfaceDark
import java.util.Locale

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun SettingsScreen(
    prefs: UserPreferences,
    onUpdatePrefs: (UserPreferences) -> Unit
) {
    val context = LocalContext.current

    val notificationLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.RequestPermission()
    ) { granted ->
        onUpdatePrefs(prefs.copy(notificationsEnabled = granted))
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(CanvasDark)
            .verticalScroll(rememberScrollState())
            .padding(20.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp)
    ) {
        Text("Settings", style = MaterialTheme.typography.headlineLarge)

        Column(
            modifier = Modifier
                .fillMaxWidth()
                .clip(RoundedCornerShape(16.dp))
                .background(SurfaceDark)
                .padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp)
        ) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Column(modifier = Modifier.weight(1f)) {
                    Text("Daily notification", style = MaterialTheme.typography.titleMedium)
                    Text("Max one alert per day", style = MaterialTheme.typography.bodyMedium)
                }
                Switch(
                    checked = prefs.notificationsEnabled,
                    onCheckedChange = { enable ->
                        if (enable && Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                            val granted = ContextCompat.checkSelfPermission(
                                context,
                                Manifest.permission.POST_NOTIFICATIONS
                            ) == PackageManager.PERMISSION_GRANTED
                            if (granted) {
                                onUpdatePrefs(prefs.copy(notificationsEnabled = true))
                            } else {
                                notificationLauncher.launch(Manifest.permission.POST_NOTIFICATIONS)
                            }
                        } else {
                            onUpdatePrefs(prefs.copy(notificationsEnabled = enable))
                        }
                    }
                )
            }

            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Column(modifier = Modifier.weight(1f)) {
                    Text("Pause daily changes", style = MaterialTheme.typography.titleMedium)
                    Text("Keep current wallpaper", style = MaterialTheme.typography.bodyMedium)
                }
                Switch(
                    checked = prefs.dailyPaused,
                    onCheckedChange = { paused ->
                        onUpdatePrefs(prefs.copy(dailyPaused = paused))
                    }
                )
            }

            val formattedTime = String.format(Locale.US, "%02d:%02d", prefs.updateHour, prefs.updateMinute)
            OutlinedButton(onClick = {
                TimePickerDialog(context, { _, h, m ->
                    onUpdatePrefs(prefs.copy(updateHour = h, updateMinute = m))
                }, prefs.updateHour, prefs.updateMinute, false).show()
            }) {
                Text("Daily update time: $formattedTime")
            }
        }

        Column(
            modifier = Modifier
                .fillMaxWidth()
                .clip(RoundedCornerShape(16.dp))
                .background(SurfaceDark)
                .padding(16.dp)
        ) {
            Text("Wallpaper target", style = MaterialTheme.typography.titleMedium)
            Spacer(Modifier.height(10.dp))
            FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                WallpaperTarget.entries.forEach { target ->
                    FilterChip(
                        selected = prefs.wallpaperTarget == target,
                        onClick = { onUpdatePrefs(prefs.copy(wallpaperTarget = target)) },
                        label = { Text(target.label) }
                    )
                }
            }
        }

        Column(
            modifier = Modifier
                .fillMaxWidth()
                .clip(RoundedCornerShape(16.dp))
                .background(SurfaceDark)
                .padding(16.dp)
        ) {
            Text("Interests", style = MaterialTheme.typography.titleMedium)
            Spacer(Modifier.height(10.dp))
            FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Interest.entries.forEach { interest ->
                    val selected = interest in prefs.interests
                    FilterChip(
                        selected = selected,
                        onClick = {
                            val next = if (selected && prefs.interests.size > 1) prefs.interests - interest else prefs.interests + interest
                            onUpdatePrefs(prefs.copy(interests = next))
                        },
                        label = { Text(interest.label) }
                    )
                }
            }
        }

        Column(
            modifier = Modifier
                .fillMaxWidth()
                .clip(RoundedCornerShape(16.dp))
                .background(SurfaceDark)
                .padding(16.dp)
        ) {
            Text("Image styles", style = MaterialTheme.typography.titleMedium)
            Spacer(Modifier.height(10.dp))
            FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                ImageStyle.entries.forEach { style ->
                    val selected = style in prefs.imageStyles
                    FilterChip(
                        selected = selected,
                        onClick = {
                            val next = if (selected && prefs.imageStyles.size > 1) prefs.imageStyles - style else prefs.imageStyles + style
                            onUpdatePrefs(prefs.copy(imageStyles = next))
                        },
                        label = { Text(style.label) }
                    )
                }
            }
        }
    }
}
