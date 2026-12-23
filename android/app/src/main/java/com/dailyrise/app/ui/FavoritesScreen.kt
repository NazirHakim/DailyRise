package com.dailyrise.app.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.unit.dp
import com.dailyrise.app.data.Quote
import com.dailyrise.app.ui.theme.CanvasDark
import com.dailyrise.app.ui.theme.InkMuted
import com.dailyrise.app.ui.theme.SunriseAmber
import com.dailyrise.app.ui.theme.SurfaceDark

@Composable
fun FavoritesScreen(
    favorites: List<Quote>,
    onApply: (Quote) -> Unit,
    onShare: (Quote) -> Unit,
    onRemove: (Quote) -> Unit
) {
    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(CanvasDark)
            .padding(20.dp)
    ) {
        Text("Favorites", style = MaterialTheme.typography.headlineLarge)
        Spacer(Modifier.height(4.dp))
        Text("${favorites.size} saved offline", style = MaterialTheme.typography.bodyMedium)
        Spacer(Modifier.height(16.dp))

        if (favorites.isEmpty()) {
            Text(
                "Tap Save on any quote from Today to keep it here.",
                style = MaterialTheme.typography.bodyMedium,
                color = InkMuted
            )
        } else {
            LazyColumn(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                items(favorites, key = { it.id }) { quote ->
                    Column(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clip(RoundedCornerShape(16.dp))
                            .background(SurfaceDark)
                            .padding(16.dp)
                    ) {
                        Text(quote.interests.firstOrNull()?.label ?: "", style = MaterialTheme.typography.labelMedium)
                        Spacer(Modifier.height(6.dp))
                        Text(quote.text, style = MaterialTheme.typography.titleMedium)
                        quote.author?.let {
                            Spacer(Modifier.height(4.dp))
                            Text("— $it", style = MaterialTheme.typography.bodyMedium)
                        }
                        Spacer(Modifier.height(12.dp))
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            Button(
                                onClick = { onApply(quote) },
                                colors = ButtonDefaults.buttonColors(containerColor = SunriseAmber, contentColor = CanvasDark)
                            ) {
                                Text("Apply")
                            }
                            OutlinedButton(onClick = { onShare(quote) }) {
                                Text("Share")
                            }
                            TextButton(onClick = { onRemove(quote) }) {
                                Text("Remove")
                            }
                        }
                    }
                }
            }
        }
    }
}
