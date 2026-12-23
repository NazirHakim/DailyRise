package com.dailyrise.app.ui.theme

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Typography
import androidx.compose.material3.darkColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.sp

val CanvasDark = Color(0xFF0B0D11)
val SurfaceDark = Color(0xFF13161C)
val SurfaceHighDark = Color(0xFF1B1F27)
val InkPrimary = Color(0xFFF2EDE4)
val InkMuted = Color(0xFF98A0AD)
val SunriseAmber = Color(0xFFE8A855)
val OutlineSubtle = Color(0x1FF2EDE4)

private val DailyRiseColors = darkColorScheme(
    primary = SunriseAmber,
    onPrimary = CanvasDark,
    background = CanvasDark,
    onBackground = InkPrimary,
    surface = SurfaceDark,
    onSurface = InkPrimary,
    surfaceVariant = SurfaceHighDark,
    onSurfaceVariant = InkMuted,
    outline = OutlineSubtle
)

private val DailyRiseTypography = Typography(
    headlineLarge = TextStyle(fontSize = 30.sp, fontWeight = FontWeight.Bold, color = InkPrimary, lineHeight = 36.sp),
    headlineMedium = TextStyle(fontSize = 24.sp, fontWeight = FontWeight.Bold, color = InkPrimary, lineHeight = 30.sp),
    titleMedium = TextStyle(fontSize = 16.sp, fontWeight = FontWeight.SemiBold, color = InkPrimary),
    bodyMedium = TextStyle(fontSize = 14.sp, fontWeight = FontWeight.Normal, color = InkMuted, lineHeight = 20.sp),
    labelMedium = TextStyle(fontSize = 12.sp, fontWeight = FontWeight.Medium, color = InkMuted)
)

@Composable
fun DailyRiseTheme(content: @Composable () -> Unit) {
    MaterialTheme(
        colorScheme = DailyRiseColors,
        typography = DailyRiseTypography,
        content = content
    )
}
