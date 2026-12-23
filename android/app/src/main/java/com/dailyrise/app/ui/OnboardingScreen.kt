package com.dailyrise.app.ui

import android.Manifest
import android.app.TimePickerDialog
import android.content.pm.PackageManager
import android.graphics.Bitmap
import android.os.Build
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.FilterChip
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.dp
import androidx.core.content.ContextCompat
import com.dailyrise.app.data.ImageStyle
import com.dailyrise.app.data.Interest
import com.dailyrise.app.data.Quote
import com.dailyrise.app.data.UserPreferences
import com.dailyrise.app.data.WallpaperTarget
import com.dailyrise.app.ui.theme.CanvasDark
import com.dailyrise.app.ui.theme.InkMuted
import com.dailyrise.app.ui.theme.InkPrimary
import com.dailyrise.app.ui.theme.OutlineSubtle
import com.dailyrise.app.ui.theme.SunriseAmber
import com.dailyrise.app.ui.theme.SurfaceDark
import com.dailyrise.app.wallpaper.WallpaperRenderer
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import java.util.Locale

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun OnboardingScreen(
    initialPreferences: UserPreferences,
    previewQuote: Quote,
    onFinish: (UserPreferences, Boolean) -> Unit
) {
    val context = LocalContext.current
    var step by remember { mutableIntStateOf(1) }
    var interests by remember { mutableStateOf(initialPreferences.interests) }
    var styles by remember { mutableStateOf(initialPreferences.imageStyles) }
    var target by remember { mutableStateOf(initialPreferences.wallpaperTarget) }
    var hour by remember { mutableIntStateOf(initialPreferences.updateHour) }
    var minute by remember { mutableIntStateOf(initialPreferences.updateMinute) }
    var notifications by remember { mutableStateOf(initialPreferences.notificationsEnabled) }
    var previewBitmap by remember { mutableStateOf<Bitmap?>(null) }

    // Android 13+ notification permission requested strictly when the user turns it ON
    val permissionLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.RequestPermission()
    ) { granted ->
        notifications = granted
    }

    LaunchedEffect(step, styles, previewQuote) {
        if (step == 6) {
            val activeStyle = styles.firstOrNull() ?: ImageStyle.MINIMAL_DARK
            previewBitmap = withContext(Dispatchers.Default) {
                WallpaperRenderer.render(context, previewQuote, activeStyle, 540, 960)
            }
        }
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(CanvasDark)
            .padding(20.dp)
    ) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Text("DailyRise", style = MaterialTheme.typography.titleMedium)
            Text("Step $step of 6", style = MaterialTheme.typography.labelMedium)
        }
        Spacer(Modifier.height(12.dp))
        LinearProgressIndicator(
            progress = { step / 6f },
            modifier = Modifier.fillMaxWidth(),
            color = SunriseAmber,
            trackColor = SurfaceDark
        )
        Spacer(Modifier.height(24.dp))

        Column(
            modifier = Modifier
                .weight(1f)
                .verticalScroll(rememberScrollState())
        ) {
            when (step) {
                1 -> {
                    Text("What drives your days?", style = MaterialTheme.typography.headlineLarge)
                    Spacer(Modifier.height(8.dp))
                    Text("Select one or more interests. You can change these anytime in Settings.", style = MaterialTheme.typography.bodyMedium)
                    Spacer(Modifier.height(20.dp))
                    FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        Interest.entries.forEach { item ->
                            val selected = item in interests
                            FilterChip(
                                selected = selected,
                                onClick = {
                                    interests = if (selected && interests.size > 1) interests - item else interests + item
                                },
                                label = { Text(item.label) }
                            )
                        }
                    }
                }
                2 -> {
                    Text("Choose image styles", style = MaterialTheme.typography.headlineLarge)
                    Spacer(Modifier.height(8.dp))
                    Text("Each style includes a procedural background and loads any custom images inside assets/backgrounds/<style>/.", style = MaterialTheme.typography.bodyMedium)
                    Spacer(Modifier.height(20.dp))
                    FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        ImageStyle.entries.forEach { style ->
                            val selected = style in styles
                            FilterChip(
                                selected = selected,
                                onClick = {
                                    styles = if (selected && styles.size > 1) styles - style else styles + style
                                },
                                label = { Text(style.label) }
                            )
                        }
                    }
                }
                3 -> {
                    Text("Wallpaper target", style = MaterialTheme.typography.headlineLarge)
                    Spacer(Modifier.height(8.dp))
                    Text("Choose where your daily quote wallpaper should appear.", style = MaterialTheme.typography.bodyMedium)
                    Spacer(Modifier.height(20.dp))
                    WallpaperTarget.entries.forEach { option ->
                        val selected = target == option
                        Box(
                            modifier = Modifier
                                .fillMaxWidth()
                                .padding(vertical = 6.dp)
                                .clip(RoundedCornerShape(16.dp))
                                .background(if (selected) SurfaceDark else CanvasDark)
                                .border(1.dp, if (selected) SunriseAmber else OutlineSubtle, RoundedCornerShape(16.dp))
                                .clickable { target = option }
                                .padding(18.dp)
                        ) {
                            Text(option.label, style = MaterialTheme.typography.titleMedium)
                        }
                    }
                }
                4 -> {
                    Text("Daily update time", style = MaterialTheme.typography.headlineLarge)
                    Spacer(Modifier.height(8.dp))
                    Text("WorkManager updates once per day near this time and survives reboot.", style = MaterialTheme.typography.bodyMedium)
                    Spacer(Modifier.height(24.dp))
                    val formatted = String.format(Locale.US, "%02d:%02d", hour, minute)
                    OutlinedButton(onClick = {
                        TimePickerDialog(context, { _, h, m ->
                            hour = h
                            minute = m
                        }, hour, minute, false).show()
                    }) {
                        Text("Selected time: $formatted")
                    }
                }
                5 -> {
                    Text("Daily notification", style = MaterialTheme.typography.headlineLarge)
                    Spacer(Modifier.height(8.dp))
                    Text("At most one quiet quote notification per day. Permission is requested only if you turn this on.", style = MaterialTheme.typography.bodyMedium)
                    Spacer(Modifier.height(24.dp))
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clip(RoundedCornerShape(16.dp))
                            .background(SurfaceDark)
                            .padding(16.dp),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text("Enable daily quote alert", style = MaterialTheme.typography.titleMedium)
                        Switch(
                            checked = notifications,
                            onCheckedChange = { wantOn ->
                                if (wantOn && Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                                    val granted = ContextCompat.checkSelfPermission(
                                        context,
                                        Manifest.permission.POST_NOTIFICATIONS
                                    ) == PackageManager.PERMISSION_GRANTED
                                    if (granted) {
                                        notifications = true
                                    } else {
                                        permissionLauncher.launch(Manifest.permission.POST_NOTIFICATIONS)
                                    }
                                } else {
                                    notifications = wantOn
                                }
                            }
                        )
                    }
                }
                6 -> {
                    Text("Preview & confirm", style = MaterialTheme.typography.headlineLarge)
                    Spacer(Modifier.height(8.dp))
                    Text("DailyRise asks before replacing your current wallpaper.", style = MaterialTheme.typography.bodyMedium)
                    Spacer(Modifier.height(16.dp))
                    previewBitmap?.let { bmp ->
                        Box(
                            modifier = Modifier
                                .fillMaxWidth(0.68f)
                                .aspectRatio(9f / 16f)
                                .clip(RoundedCornerShape(24.dp))
                                .align(Alignment.CenterHorizontally)
                        ) {
                            Image(
                                bitmap = bmp.asImageBitmap(),
                                contentDescription = "Wallpaper preview",
                                contentScale = ContentScale.Crop,
                                modifier = Modifier.fillMaxSize()
                            )
                        }
                    }
                    Spacer(Modifier.height(16.dp))
                    Text("Target: ${target.label}  ·  ${String.format(Locale.US, "%02d:%02d", hour, minute)}", color = InkMuted)
                }
            }
        }

        Spacer(Modifier.height(16.dp))
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            TextButton(onClick = { if (step > 1) step-- }, enabled = step > 1) {
                Text("Back")
            }
            if (step < 6) {
                Button(
                    onClick = { step++ },
                    colors = ButtonDefaults.buttonColors(containerColor = SunriseAmber, contentColor = CanvasDark)
                ) {
                    Text("Continue")
                }
            } else {
                val finalPrefs = initialPreferences.copy(
                    onboardingComplete = true,
                    interests = interests,
                    imageStyles = styles,
                    wallpaperTarget = target,
                    updateHour = hour,
                    updateMinute = minute,
                    notificationsEnabled = notifications
                )
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    OutlinedButton(onClick = { onFinish(finalPrefs, false) }) {
                        Text("Later")
                    }
                    Button(
                        onClick = { onFinish(finalPrefs, true) },
                        colors = ButtonDefaults.buttonColors(containerColor = SunriseAmber, contentColor = CanvasDark)
                    ) {
                        Text("Apply now", color = CanvasDark)
                    }
                }
            }
        }
    }
}
