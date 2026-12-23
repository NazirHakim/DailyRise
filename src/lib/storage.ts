import {
  DEFAULT_DAILY_STATE,
  DEFAULT_PREFERENCES,
  DailyState,
  ImageStyle,
  Interest,
  Quote,
  UserPreferences,
} from '../types/dailyrise';

const PREFS_KEY = 'dailyrise_preferences_v1';
const STATE_KEY = 'dailyrise_state_v1';

export function todayDateString(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function loadPreferences(): UserPreferences {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return { ...DEFAULT_PREFERENCES };
    const parsed = JSON.parse(raw) as Partial<UserPreferences>;
    return {
      ...DEFAULT_PREFERENCES,
      ...parsed,
      interests:
        Array.isArray(parsed.interests) && parsed.interests.length > 0
          ? parsed.interests
          : DEFAULT_PREFERENCES.interests,
      imageStyles:
        Array.isArray(parsed.imageStyles) && parsed.imageStyles.length > 0
          ? parsed.imageStyles
          : DEFAULT_PREFERENCES.imageStyles,
      customBackgrounds:
        parsed.customBackgrounds && typeof parsed.customBackgrounds === 'object'
          ? parsed.customBackgrounds
          : {},
    };
  } catch {
    return { ...DEFAULT_PREFERENCES };
  }
}

export function savePreferences(prefs: UserPreferences): void {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function loadDailyState(): DailyState {
  try {
    const raw = localStorage.getItem(STATE_KEY);
    if (!raw) return { ...DEFAULT_DAILY_STATE };
    const parsed = JSON.parse(raw) as Partial<DailyState>;
    return {
      ...DEFAULT_DAILY_STATE,
      ...parsed,
      shownQuoteIds: Array.isArray(parsed.shownQuoteIds) ? parsed.shownQuoteIds : [],
      favoriteQuoteIds: Array.isArray(parsed.favoriteQuoteIds) ? parsed.favoriteQuoteIds : [],
    };
  } catch {
    return { ...DEFAULT_DAILY_STATE };
  }
}

export function saveDailyState(state: DailyState): void {
  try {
    localStorage.setItem(STATE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

/**
 * Picks the next quote rotating round-robin between the user's selected interests.
 * Guarantees no repeats until all matching quotes across selected interests have been shown.
 */
export function pickNextQuote(
  allQuotes: Quote[],
  prefs: UserPreferences,
  state: DailyState
): { quote: Quote; style: ImageStyle; interest: Interest; nextState: DailyState } {
  const interests: Interest[] =
    prefs.interests.length > 0 ? prefs.interests : ['Student'];
  const styles: ImageStyle[] =
    prefs.imageStyles.length > 0 ? prefs.imageStyles : ['minimal_dark'];

  const matchingPool = allQuotes.filter((q) =>
    q.interests.some((tag) => interests.includes(tag))
  );
  const pool = matchingPool.length > 0 ? matchingPool : allQuotes;

  let shownSet = new Set(state.shownQuoteIds);
  const poolIds = new Set(pool.map((q) => q.id));

  // If every matching quote has already been shown, reset only the matching cycle
  const unseenInPool = pool.filter((q) => !shownSet.has(q.id));
  if (unseenInPool.length === 0) {
    shownSet = new Set([...shownSet].filter((id) => !poolIds.has(id)));
  }

  let chosenQuote: Quote | null = null;
  let chosenInterest: Interest = interests[state.interestCursor % interests.length];
  let nextInterestCursor = state.interestCursor;

  for (let offset = 0; offset < interests.length; offset++) {
    const idx = (state.interestCursor + offset) % interests.length;
    const candidateInterest = interests[idx];
    const candidates = pool.filter(
      (q) =>
        q.interests.includes(candidateInterest) &&
        !shownSet.has(q.id) &&
        q.id !== state.currentQuoteId
    );
    const fallbackCandidates = pool.filter(
      (q) => q.interests.includes(candidateInterest) && !shownSet.has(q.id)
    );
    const list = candidates.length > 0 ? candidates : fallbackCandidates;

    if (list.length > 0) {
      // Deterministic-feeling pick inside unseen pool for this interest
      const pickIdx = (shownSet.size + idx * 7) % list.length;
      chosenQuote = list[pickIdx];
      chosenInterest = candidateInterest;
      nextInterestCursor = (idx + 1) % interests.length;
      break;
    }
  }

  if (!chosenQuote) {
    const fallback = pool.filter((q) => !shownSet.has(q.id));
    chosenQuote = fallback[0] ?? pool[0];
    chosenInterest = chosenQuote.interests[0] ?? interests[0];
    nextInterestCursor = (state.interestCursor + 1) % interests.length;
  }

  const nextStyle = styles[state.styleCursor % styles.length];
  const nextStyleCursor = (state.styleCursor + 1) % styles.length;

  shownSet.add(chosenQuote.id);

  const nextState: DailyState = {
    ...state,
    currentQuoteId: chosenQuote.id,
    currentStyle: nextStyle,
    currentInterest: chosenInterest,
    shownQuoteIds: Array.from(shownSet),
    interestCursor: nextInterestCursor,
    styleCursor: nextStyleCursor,
    lastUpdatedDate: todayDateString(),
  };

  return {
    quote: chosenQuote,
    style: nextStyle,
    interest: chosenInterest,
    nextState,
  };
}

export function getCycleProgress(
  allQuotes: Quote[],
  prefs: UserPreferences,
  state: DailyState
): { shown: number; total: number } {
  const interests = prefs.interests.length > 0 ? prefs.interests : ['Student'];
  const matching = allQuotes.filter((q) =>
    q.interests.some((tag) => interests.includes(tag))
  );
  const pool = matching.length > 0 ? matching : allQuotes;
  const shownSet = new Set(state.shownQuoteIds);
  const shown = pool.filter((q) => shownSet.has(q.id)).length;
  return { shown, total: pool.length };
}

export function getNextScheduledLabel(dailyTime: string, paused: boolean): string {
  if (paused) return 'Daily updates paused';
  const [hStr, mStr] = dailyTime.split(':');
  const hour = Number.parseInt(hStr ?? '7', 10);
  const minute = Number.parseInt(mStr ?? '0', 10);
  const now = new Date();
  const next = new Date(now);
  next.setHours(hour, minute, 0, 0);
  if (next.getTime() <= now.getTime()) {
    next.setDate(next.getDate() + 1);
  }
  const diffMs = next.getTime() - now.getTime();
  const totalMins = Math.max(1, Math.round(diffMs / 60000));
  const hrs = Math.floor(totalMins / 60);
  const mins = totalMins % 60;
  const dayLabel = next.getDate() === now.getDate() ? 'Today' : 'Tomorrow';
  if (hrs === 0) return `${dayLabel} · in ${mins}m`;
  return `${dayLabel} · in ${hrs}h ${mins}m`;
}
