package com.dailyrise.app.ui

import android.graphics.Bitmap
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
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
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Favorite
import androidx.compose.material.icons.outlined.FavoriteBorder
import androidx.compose.material.icons.outlined.Refresh
import androidx.compose.material.icons.outlined.Share
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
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
import com.dailyrise.app.data.ImageStyle
import com.dailyrise.app.data.Quote
import com.dailyrise.app.data.WallpaperTarget
import com.dailyrise.app.ui.theme.CanvasDark
import com.dailyrise.app.ui.theme.InkMuted
import com.dailyrise.app.ui.theme.SunriseAmber
import com.dailyrise.app.wallpaper.WallpaperRenderer
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

@Composable
fun TodayScreen(
    quote: Quote,
    style: ImageStyle,
    target: WallpaperTarget,
    isFavorite: Boolean,
    onApplyConfirmed: () -> Unit,
    onNextQuote: () -> Unit,
    onToggleFavorite: () -> Unit,
    onShare: () -> Unit
) {
    val context = LocalContext.current
    var preview by remember { mutableStateOf<Bitmap?>(null) }
    var confirmOpen by remember { mutableStateOf(false) }

    LaunchedEffect(quote.id, style) {
        preview = withContext(Dispatchers.Default) {
            WallpaperRenderer.render(context, quote, style, 540, 960)
        }
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(CanvasDark)
            .verticalScroll(rememberScrollState())
            .padding(20.dp),
        horizontalAlignment = Alignment.CenterHorizontally
    ) {
        Text(
            text = "${quote.interests.firstOrNull()?.label ?: "Daily"} · ${style.label}",
            style = MaterialTheme.typography.labelMedium,
            color = InkMuted,
            modifier = Modifier.align(Alignment.Start)
        )
        Spacer(Modifier.height(14.dp))

        Box(
            modifier = Modifier
                .fillMaxWidth(0.76f)
                .aspectRatio(9f / 16f)
                .clip(RoundedCornerShape(28.dp))
        ) {
            preview?.let { bmp ->
                Image(
                    bitmap = bmp.asImageBitmap(),
                    contentDescription = "Today's wallpaper preview",
                    contentScale = ContentScale.Crop,
                    modifier = Modifier.fillMaxSize()
                )
            }
        }

        Spacer(Modifier.height(20.dp))

        Button(
            onClick = { confirmOpen = true },
            modifier = Modifier
                .fillMaxWidth()
                .height(52.dp),
            shape = RoundedCornerShape(16.dp),
            colors = ButtonDefaults.buttonColors(containerColor = SunriseAmber, contentColor = CanvasDark)
        ) {
            Text("Apply now (${target.label})")
        }

        Spacer(Modifier.height(12.dp))

        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            OutlinedButton(
                onClick = onNextQuote,
                modifier = Modifier.weight(1f)
            ) {
                Icon(Icons.Outlined.Refresh, contentDescription = null)
                Spacer(Modifier.height(0.dp))
                Text(" Next")
            }
            OutlinedButton(
                onClick = onToggleFavorite,
                modifier = Modifier.weight(1f)
            ) {
                Icon(
                    imageVector = if (isFavorite) Icons.Filled.Favorite else Icons.Outlined.FavoriteBorder,
                    contentDescription = null,
                    tint = if (isFavorite) SunriseAmber else MaterialTheme.colorScheme.onSurface
                )
                Text(if (isFavorite) " Saved" else " Save")
            }
            OutlinedButton(
                onClick = onShare,
                modifier = Modifier.weight(1f)
            ) {
                Icon(Icons.Outlined.Share, contentDescription = null)
                Text(" Share")
            }
        }
    }

    if (confirmOpen) {
        AlertDialog(
            onDismissRequest = { confirmOpen = false },
            title = { Text("Replace wallpaper?") },
            text = { Text("Apply today's quote wallpaper to your ${target.label.lowercase()}.") },
            confirmButton = {
                TextButton(onClick = {
                    confirmOpen = false
                    onApplyConfirmed()
                }) {
                    Text("Apply", color = SunriseAmber)
                }
            },
            dismissButton = {
                TextButton(onClick = { confirmOpen = false }) {
                    Text("Cancel")
                }
            }
        )
    }
}
