package com.dailyrise.app.data

enum class Interest(val label: String, val subtitle: String) {
    STUDENT("Student", "Focus, memory, steady study"),
    GYM("Gym", "Strength, form, consistency"),
    JOB_CAREER("Job/Career", "Craft, calm leadership, clarity"),
    DEVELOPER("Developer", "Simple code, patience, shipping"),
    DOCTOR("Doctor", "Compassion, presence, rest"),
    ENGINEER("Engineer", "Precision, margins, systems"),
    GAMER("Gamer", "Timing, composure, growth"),
    ACTOR("Actor", "Truth, stillness, courage"),
    CREATOR("YouTuber/Creator", "Consistency, voice, value"),
    SENIOR("Senior", "Wisdom, gentle pace, gratitude");

    companion object {
        fun fromJsonLabel(raw: String): Interest? = entries.firstOrNull { it.label == raw }
    }
}

enum class ImageStyle(
    val folder: String,
    val label: String,
    val description: String,
    val accentHex: Long,
    val topHex: Long,
    val midHex: Long,
    val bottomHex: Long
) {
    CITY("city", "City", "Blue-hour skyline and amber light", 0xFFF0B35B, 0xFF0C111B, 0xFF182436, 0xFF2B231D),
    NATURE("nature", "Nature", "Misty ridges and quiet dawn horizon", 0xFFE6A874, 0xFF0D1318, 0xFF1C2830, 0xFF2D211B),
    AESTHETIC("aesthetic", "Aesthetic", "Sculpted stone, shadows, warm rim", 0xFFE8BE84, 0xFF0A0C10, 0xFF1A1F28, 0xFF2A231E),
    GYM_SPORTS("gym_sports", "Gym/Sports", "Brutalist concrete and morning beam", 0xFFEDAE5E, 0xFF0E0D0C, 0xFF221E1A, 0xFF31251B),
    TECH("tech", "Tech", "Anodized louvers and clean geometry", 0xFF8FBCE6, 0xFF0A0E14, 0xFF16202C, 0xFF223040),
    AI("ai", "AI", "Obsidian glass curves and soft refraction", 0xFFE8A855, 0xFF0C0E14, 0xFF1A1E29, 0xFF2A2118),
    MINIMAL_DARK("minimal_dark", "Minimal Dark", "Procedural matte gradient & arcs", 0xFFE8A855, 0xFF090B0E, 0xFF141820, 0xFF1E1A16);

    companion object {
        fun fromFolder(folder: String): ImageStyle =
            entries.firstOrNull { it.folder == folder } ?: MINIMAL_DARK
    }
}

enum class WallpaperTarget(val label: String) {
    LOCK("Lock screen"),
    HOME("Home screen"),
    BOTH("Both screens");

    companion object {
        fun fromName(name: String?): WallpaperTarget =
            entries.firstOrNull { it.name == name } ?: LOCK
    }
}

data class Quote(
    val id: String,
    val text: String,
    val highlightWords: List<String>,
    val author: String?,
    val interests: List<Interest>
)

data class UserPreferences(
    val onboardingComplete: Boolean = false,
    val interests: Set<Interest> = setOf(Interest.STUDENT, Interest.DEVELOPER, Interest.GYM),
    val imageStyles: Set<ImageStyle> = setOf(ImageStyle.NATURE, ImageStyle.CITY, ImageStyle.MINIMAL_DARK),
    val wallpaperTarget: WallpaperTarget = WallpaperTarget.LOCK,
    val updateHour: Int = 7,
    val updateMinute: Int = 0,
    val notificationsEnabled: Boolean = false,
    val dailyPaused: Boolean = false
)

data class DailyState(
    val currentQuoteId: String? = null,
    val currentStyle: ImageStyle = ImageStyle.NATURE,
    val shownQuoteIds: Set<String> = emptySet(),
    val favoriteQuoteIds: Set<String> = emptySet(),
    val interestCursor: Int = 0,
    val styleCursor: Int = 0,
    val lastNotificationDate: String = "",
    val lastUpdatedDate: String = ""
)

sealed interface ApplyResult {
    data class Success(val message: String) : ApplyResult
    data class Failure(val message: String) : ApplyResult
}
