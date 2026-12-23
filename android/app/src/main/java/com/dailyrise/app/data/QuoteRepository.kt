package com.dailyrise.app.data

import android.content.Context
import org.json.JSONArray
import java.time.LocalDate

data class NextPick(
    val quote: Quote,
    val style: ImageStyle,
    val nextInterestCursor: Int,
    val nextStyleCursor: Int,
    val updatedShownIds: Set<String>
)

class QuoteRepository(private val context: Context) {

    @Volatile
    private var cachedQuotes: List<Quote>? = null

    fun getAllQuotes(): List<Quote> {
        cachedQuotes?.let { return it }
        val json = context.assets.open("quotes.json").bufferedReader().use { it.readText() }
        val array = JSONArray(json)
        val parsed = buildList(array.length()) {
            for (i in 0 until array.length()) {
                val obj = array.getJSONObject(i)
                val hlArray = obj.optJSONArray("highlightWords") ?: JSONArray()
                val highlights = List(hlArray.length()) { idx -> hlArray.getString(idx) }
                val interestsArray = obj.optJSONArray("interests") ?: JSONArray()
                val interests = buildList {
                    for (j in 0 until interestsArray.length()) {
                        Interest.fromJsonLabel(interestsArray.getString(j))?.let(::add)
                    }
                }
                val rawAuthor = if (obj.isNull("author")) null else obj.optString("author").takeIf { it.isNotBlank() }
                add(
                    Quote(
                        id = obj.getString("id"),
                        text = obj.getString("text"),
                        highlightWords = highlights,
                        author = rawAuthor,
                        interests = interests
                    )
                )
            }
        }
        cachedQuotes = parsed
        return parsed
    }

    /**
     * Rotates round-robin between the user's selected interests without repeating
     * until every matching quote in the selected interests pool has been shown.
     */
    fun pickNext(prefs: UserPreferences, state: DailyState): NextPick {
        val all = getAllQuotes()
        val interestList = prefs.interests.toList().ifEmpty { listOf(Interest.STUDENT) }
        val styleList = prefs.imageStyles.toList().ifEmpty { listOf(ImageStyle.MINIMAL_DARK) }

        val matchingPool = all.filter { q -> q.interests.any { it in interestList } }.ifEmpty { all }
        val poolIds = matchingPool.map { it.id }.toSet()

        var shown = state.shownQuoteIds.toMutableSet()
        if (matchingPool.none { it.id !in shown }) {
            // Reset only the current matching pool once exhausted
            shown.removeAll(poolIds)
        }

        var chosen: Quote? = null
        var nextInterestCursor = state.interestCursor

        for (offset in interestList.indices) {
            val idx = (state.interestCursor + offset) % interestList.size
            val targetInterest = interestList[idx]
            val unseen = matchingPool.filter { targetInterest in it.interests && it.id !in shown && it.id != state.currentQuoteId }
            val fallback = matchingPool.filter { targetInterest in it.interests && it.id !in shown }
            val candidates = unseen.ifEmpty { fallback }
            if (candidates.isNotEmpty()) {
                val pickIdx = (shown.size + idx * 7) % candidates.size
                chosen = candidates[pickIdx]
                nextInterestCursor = (idx + 1) % interestList.size
                break
            }
        }

        val finalQuote = chosen ?: matchingPool.firstOrNull { it.id !in shown } ?: matchingPool.first()
        val nextStyle = styleList[state.styleCursor % styleList.size]
        val nextStyleCursor = (state.styleCursor + 1) % styleList.size
        shown.add(finalQuote.id)

        return NextPick(
            quote = finalQuote,
            style = nextStyle,
            nextInterestCursor = nextInterestCursor,
            nextStyleCursor = nextStyleCursor,
            updatedShownIds = shown
        )
    }

    fun findById(id: String?): Quote? = id?.let { target -> getAllQuotes().firstOrNull { it.id == target } }

    companion object {
        fun todayIso(): String = LocalDate.now().toString()
    }
}
