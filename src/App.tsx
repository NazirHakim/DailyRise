import { ChangeEvent, useEffect, useMemo, useState } from 'react';
import {
  Bell,
  Bookmark,
  Check,
  Code2,
  Eye,
  Heart,
  Image as ImageIcon,
  Pause,
  RefreshCw,
  RotateCcw,
  Settings as SettingsIcon,
  Share2,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  ALL_INTERESTS,
  DailyState,
  ImageStyle,
  Interest,
  Quote,
  STYLE_MAP,
  STYLE_OPTIONS,
  UserPreferences,
  WallpaperTarget,
  formatTime12h,
  targetLabel,
} from './types/dailyrise';
import {
  getCycleProgress,
  getNextScheduledLabel,
  loadDailyState,
  loadPreferences,
  pickNextQuote,
  saveDailyState,
  savePreferences,
  todayDateString,
} from './lib/storage';
import { exportWallpaperBlob } from './lib/wallpaperRenderer';
import { WallpaperCanvas } from './components/WallpaperCanvas';
import { OnboardingFlow } from './components/OnboardingFlow';
import { ApplyConfirmModal } from './components/ApplyConfirmModal';
import { AndroidProjectViewer } from './components/AndroidProjectViewer';

type Tab = 'today' | 'favorites' | 'settings' | 'android';

export default function App() {
  const [quotes, setQuotes] = useState<Quote[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [prefs, setPrefs] = useState<UserPreferences>(() => loadPreferences());
  const [dailyState, setDailyState] = useState<DailyState>(() => loadDailyState());
  const [activeTab, setActiveTab] = useState<Tab>('today');
  const [showOnboarding, setShowOnboarding] = useState(false);

  // Preview controls on Today screen
  const [showClockMock, setShowClockMock] = useState(true);
  const [showSafeZones, setShowSafeZones] = useState(false);
  const [applyModalOpen, setApplyModalOpen] = useState(false);
  const [applyModalQuote, setApplyModalQuote] = useState<Quote | null>(null);
  const [notificationPreview, setNotificationPreview] = useState<Quote | null>(null);
  const [favFilter, setFavFilter] = useState<Interest | 'All'>('All');
  const [toast, setToast] = useState<string | null>(null);

  const notify = (msg: string) => {
    setToast(msg);
  };

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(t);
  }, [toast]);

  // Load bundled offline quotes.json
  useEffect(() => {
    let active = true;
    fetch('/assets/quotes.json')
      .then((res) => {
        if (!res.ok) throw new Error('Unable to read assets/quotes.json');
        return res.json() as Promise<Quote[]>;
      })
      .then((data) => {
        if (!active) return;
        setQuotes(data);

        const currentPrefs = loadPreferences();
        const currentState = loadDailyState();

        setPrefs(currentPrefs);
        if (!currentPrefs.onboardingComplete) {
          setShowOnboarding(true);
        }

        const today = todayDateString();
        const hasCurrent =
          currentState.currentQuoteId &&
          data.some((q) => q.id === currentState.currentQuoteId);

        if (!hasCurrent || (!currentPrefs.dailyPaused && currentState.lastUpdatedDate !== today)) {
          const picked = pickNextQuote(data, currentPrefs, currentState);
          saveDailyState(picked.nextState);
          setDailyState(picked.nextState);
        } else {
          setDailyState(currentState);
        }
      })
      .catch((err: unknown) => {
        if (!active) return;
        setLoadError(err instanceof Error ? err.message : 'Failed to load offline quotes.');
      });

    return () => {
      active = false;
    };
  }, []);

  const currentQuote = useMemo<Quote | null>(() => {
    if (quotes.length === 0) return null;
    return quotes.find((q) => q.id === dailyState.currentQuoteId) ?? quotes[0];
  }, [quotes, dailyState.currentQuoteId]);

  const activeStyle: ImageStyle = useMemo(() => {
    if (prefs.imageStyles.includes(dailyState.currentStyle)) {
      return dailyState.currentStyle;
    }
    return prefs.imageStyles[0] ?? 'minimal_dark';
  }, [prefs.imageStyles, dailyState.currentStyle]);

  const cycleProgress = useMemo(
    () => getCycleProgress(quotes, prefs, dailyState),
    [quotes, prefs, dailyState]
  );

  const favoriteQuotes = useMemo(() => {
    const favSet = new Set(dailyState.favoriteQuoteIds);
    const list = quotes.filter((q) => favSet.has(q.id));
    if (favFilter === 'All') return list;
    return list.filter((q) => q.interests.includes(favFilter));
  }, [quotes, dailyState.favoriteQuoteIds, favFilter]);

  const updatePrefs = (updater: (prev: UserPreferences) => UserPreferences) => {
    setPrefs((prev) => {
      const next = updater(prev);
      savePreferences(next);
      return next;
    });
  };

  const updateDailyState = (updater: (prev: DailyState) => DailyState) => {
    setDailyState((prev) => {
      const next = updater(prev);
      saveDailyState(next);
      return next;
    });
  };

  const handleNextQuote = () => {
    if (quotes.length === 0) return;
    const picked = pickNextQuote(quotes, prefs, dailyState);
    saveDailyState(picked.nextState);
    setDailyState(picked.nextState);
  };

  const handleToggleFavorite = (quoteId: string) => {
    const exists = dailyState.favoriteQuoteIds.includes(quoteId);
    updateDailyState((prev) => ({
      ...prev,
      favoriteQuoteIds: exists
        ? prev.favoriteQuoteIds.filter((id) => id !== quoteId)
        : [quoteId, ...prev.favoriteQuoteIds],
    }));
    notify(exists ? 'Removed from Favorites.' : 'Saved to Favorites.');
  };

  const handleShare = async (quote: Quote, style: ImageStyle) => {
    const textLine = quote.author ? `"${quote.text}" — ${quote.author}` : `"${quote.text}"`;
    const blob = await exportWallpaperBlob(
      quote,
      style,
      prefs.backgroundMode,
      prefs.customBackgrounds[style] ?? null
    );

    if (navigator.share) {
      try {
        if (blob) {
          const file = new File([blob], `dailyrise-${quote.id}.png`, {
            type: 'image/png',
          });
          if (navigator.canShare && navigator.canShare({ files: [file] })) {
            await navigator.share({
              title: 'DailyRise',
              text: textLine,
              files: [file],
            });
            notify('Shared wallpaper.');
            return;
          }
        }
        await navigator.share({ title: 'DailyRise', text: textLine });
        notify('Shared quote.');
        return;
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') return;
      }
    }

    try {
      await navigator.clipboard.writeText(textLine);
      notify('Quote copied to clipboard.');
    } catch {
      notify('Unable to share from this browser.');
    }
  };

  const handleConfirmApply = async (target: WallpaperTarget, downloadPng: boolean) => {
    const q = applyModalQuote ?? currentQuote;
    if (!q) return;

    if (downloadPng) {
      const blob = await exportWallpaperBlob(
        q,
        activeStyle,
        prefs.backgroundMode,
        prefs.customBackgrounds[activeStyle] ?? null
      );
      if (blob) {
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `dailyrise-${activeStyle}-${q.id}.png`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
      }
    }

    updatePrefs((prev) => ({ ...prev, wallpaperTarget: target }));
    updateDailyState((prev) => ({
      ...prev,
      appliedCount: prev.appliedCount + 1,
      lastAppliedAt: new Date().toLocaleTimeString('en-US', {
        hour: 'numeric',
        minute: '2-digit',
      }),
      lastAppliedTarget: target,
    }));

    setApplyModalOpen(false);
    setApplyModalQuote(null);
    notify(
      downloadPng
        ? `Saved 1080×1920 wallpaper for ${targetLabel(target)}.`
        : `Confirmed for ${targetLabel(target)}. On Android, WallpaperManager updates it directly.`
    );
  };

  const handleOnboardingComplete = (newPrefs: UserPreferences, applyImmediately: boolean) => {
    savePreferences(newPrefs);
    setPrefs(newPrefs);
    setShowOnboarding(false);

    if (quotes.length > 0) {
      const picked = pickNextQuote(quotes, newPrefs, {
        ...dailyState,
        currentQuoteId: null,
        interestCursor: 0,
        styleCursor: 0,
      });
      const updatedState: DailyState = applyImmediately
        ? {
            ...picked.nextState,
            appliedCount: picked.nextState.appliedCount + 1,
            lastAppliedAt: new Date().toLocaleTimeString('en-US', {
              hour: 'numeric',
              minute: '2-digit',
            }),
            lastAppliedTarget: newPrefs.wallpaperTarget,
          }
        : picked.nextState;
      saveDailyState(updatedState);
      setDailyState(updatedState);
    }

    if (applyImmediately) {
      notify(`DailyRise ready · Applied to ${targetLabel(newPrefs.wallpaperTarget)}.`);
    } else {
      notify('Preferences saved. Tap Apply now whenever you are ready.');
    }
  };

  const handleToggleNotificationsSetting = async (enable: boolean) => {
    updatePrefs((prev) => ({ ...prev, notificationsEnabled: enable }));
    if (!enable) {
      notify('Daily notifications turned off.');
      return;
    }

    if (typeof window !== 'undefined' && 'Notification' in window) {
      if (Notification.permission === 'default') {
        try {
          const result = await Notification.requestPermission();
          if (result === 'granted') {
            notify('Daily notifications allowed.');
          } else {
            notify('Permission declined. In-app preview still works.');
          }
          return;
        } catch {
          notify('Daily notifications enabled (Android 13+ requests permission here).');
          return;
        }
      }
    }
    notify('Daily notifications enabled (max one per day).');
  };

  const handlePreviewNotification = () => {
    if (!currentQuote) return;
    setNotificationPreview(currentQuote);
    const today = todayDateString();
    updateDailyState((prev) => ({ ...prev, lastNotificationDate: today }));

    if (
      prefs.notificationsEnabled &&
      typeof window !== 'undefined' &&
      'Notification' in window &&
      Notification.permission === 'granted'
    ) {
      try {
        const n = new Notification('DailyRise', {
          body: currentQuote.author
            ? `${currentQuote.text} — ${currentQuote.author}`
            : currentQuote.text,
        });
        n.onclick = () => {
          window.focus();
          setActiveTab('today');
          n.close();
        };
      } catch {
        // Fallback to in-app preview banner already displayed
      }
    }
  };

  const handleCustomBgUpload = (styleId: ImageStyle, event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        updatePrefs((prev) => ({
          ...prev,
          backgroundMode: 'hybrid',
          customBackgrounds: {
            ...prev.customBackgrounds,
            [styleId]: reader.result as string,
          },
        }));
        updateDailyState((prev) => ({ ...prev, currentStyle: styleId }));
        notify(`Custom image loaded for ${STYLE_MAP[styleId].label}.`);
      }
    };
    reader.readAsDataURL(file);
    event.target.value = '';
  };

  const handleResetCycle = () => {
    updateDailyState((prev) => ({
      ...prev,
      shownQuoteIds: currentQuote ? [currentQuote.id] : [],
      interestCursor: 0,
      styleCursor: 0,
    }));
    notify('Quote cycle reset. All 300 quotes are fresh again.');
  };

  if (loadError) {
    return (
      <div className="min-h-screen bg-[#0B0D11] text-[#F2EDE4] flex items-center justify-center p-6">
        <div className="max-w-md bg-[#13161C] border border-[#F2EDE4]/10 rounded-2xl p-6 text-center">
          <h1 className="font-display text-xl font-bold">Could not load quotes</h1>
          <p className="mt-2 text-sm text-[#98A0AD]">{loadError}</p>
        </div>
      </div>
    );
  }

  if (!currentQuote) {
    return (
      <div className="min-h-screen bg-[#0B0D11] text-[#98A0AD] flex items-center justify-center text-sm">
        Loading offline library…
      </div>
    );
  }

  if (showOnboarding) {
    return (
      <OnboardingFlow
        initialPreferences={prefs}
        previewQuote={currentQuote}
        onComplete={handleOnboardingComplete}
      />
    );
  }

  const isFavorite = dailyState.favoriteQuoteIds.includes(currentQuote.id);
  const nextScheduleLabel = getNextScheduledLabel(prefs.dailyTime, prefs.dailyPaused);

  return (
    <div className="min-h-screen bg-[#0B0D11] text-[#F2EDE4] flex flex-col">
      {/* Top Bar Contract: 3 clean zones on desktop, compact bar on mobile */}
      <header className="sticky top-0 z-30 bg-[#0B0D11]/90 backdrop-blur-md border-b border-[#F2EDE4]/8">
        <div className="max-w-6xl mx-auto px-5 h-16 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => setActiveTab('today')}
            className="font-display text-lg font-bold tracking-tight text-[#F2EDE4] whitespace-nowrap shrink-0 cursor-pointer"
          >
            DailyRise
          </button>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium">
            {(
              [
                { id: 'today' as Tab, label: 'Today' },
                { id: 'favorites' as Tab, label: 'Favorites' },
                { id: 'settings' as Tab, label: 'Settings' },
                { id: 'android' as Tab, label: 'Android Code' },
              ]
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer border-b ${
                  activeTab === item.id
                    ? 'text-[#F2EDE4] border-[#E8A855]'
                    : 'text-[#98A0AD] border-transparent hover:text-[#F2EDE4]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => {
                setApplyModalQuote(currentQuote);
                setApplyModalOpen(true);
              }}
              className="px-4 py-2 rounded-xl bg-[#E8A855] hover:bg-[#F0BA73] text-[#0B0D11] text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Apply now
            </button>
          </div>
        </div>
      </header>

      {/* Optional simulated daily notification toast banner (tapping opens Today) */}
      {notificationPreview && (
        <div className="max-w-6xl w-full mx-auto px-5 pt-4">
          <button
            type="button"
            onClick={() => {
              setActiveTab('today');
              setNotificationPreview(null);
            }}
            className="w-full text-left bg-[#171A22] hover:bg-[#1E222D] border border-[#E8A855]/35 rounded-2xl px-4 py-3 flex items-start justify-between gap-4 transition-colors cursor-pointer"
          >
            <div className="flex items-start gap-3">
              <Bell className="w-4 h-4 text-[#E8A855] mt-0.5 shrink-0" />
              <div>
                <div className="text-xs font-medium text-[#E8A855]">
                  DailyRise · {formatTime12h(prefs.dailyTime)} notification preview
                </div>
                <div className="text-sm text-[#F2EDE4] mt-0.5">
                  {notificationPreview.text}
                  {notificationPreview.author ? ` — ${notificationPreview.author}` : ''}
                </div>
              </div>
            </div>
            <span className="text-[11px] text-[#98A0AD] shrink-0 mt-0.5">Dismiss</span>
          </button>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-5 py-8 md:py-10 pb-28 md:pb-12">
        {activeTab === 'today' && (
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
            {/* Left / Center: Live Phone Wallpaper Preview */}
            <div className="lg:col-span-5 flex flex-col items-center">
              <div className="w-full max-w-[330px] aspect-[9/16] rounded-[38px] p-2.5 bg-[#151820] border border-[#F2EDE4]/10 shadow-2xl">
                <div className="w-full h-full rounded-[29px] overflow-hidden relative bg-[#0B0D11]">
                  <WallpaperCanvas
                    quote={currentQuote}
                    style={activeStyle}
                    backgroundMode={prefs.backgroundMode}
                    customImageUrl={prefs.customBackgrounds[activeStyle] ?? null}
                    showClockMock={showClockMock}
                    showSafeZones={showSafeZones}
                    target={prefs.wallpaperTarget}
                  />
                </div>
              </div>

              {/* Clean preview toggles below phone */}
              <div className="mt-5 flex items-center gap-4 text-xs text-[#98A0AD]">
                <button
                  type="button"
                  onClick={() => setShowClockMock((v) => !v)}
                  className={`inline-flex items-center gap-1.5 py-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                    showClockMock ? 'text-[#F2EDE4]' : 'text-[#98A0AD] hover:text-[#F2EDE4]'
                  }`}
                >
                  <Eye className="w-3.5 h-3.5" />
                  {showClockMock ? 'Hide clock overlay' : 'Show clock overlay'}
                </button>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={() => setShowSafeZones((v) => !v)}
                  className={`py-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                    showSafeZones ? 'text-[#E8A855]' : 'text-[#98A0AD] hover:text-[#F2EDE4]'
                  }`}
                >
                  {showSafeZones ? 'Hide safe zones' : 'Show safe zones'}
                </button>
              </div>
            </div>

            {/* Right: Quote details & primary actions */}
            <div className="lg:col-span-7 flex flex-col justify-center lg:pt-6">
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#98A0AD]">
                <span>{currentQuote.interests[0]}</span>
                <span aria-hidden="true">·</span>
                <span>{STYLE_MAP[activeStyle].label}</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">
                  {cycleProgress.shown} of {cycleProgress.total} shown
                </span>
              </div>

              <h1 className="mt-4 font-display text-3xl sm:text-4xl lg:text-[42px] font-bold tracking-tight leading-[1.15] text-balance text-[#F2EDE4]">
                {currentQuote.text}
              </h1>

              {currentQuote.author && (
                <p className="mt-4 text-base text-[#98A0AD]">— {currentQuote.author}</p>
              )}

              {/* Primary + secondary action row */}
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setApplyModalQuote(currentQuote);
                    setApplyModalOpen(true);
                  }}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 min-h-[48px] rounded-2xl bg-[#E8A855] hover:bg-[#F0BA73] text-[#0B0D11] text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
                >
                  Apply now
                </button>
                <button
                  type="button"
                  onClick={handleNextQuote}
                  className="inline-flex items-center justify-center gap-2 px-5 py-3 min-h-[48px] rounded-2xl bg-[#13161C] hover:bg-[#1B1F27] border border-[#F2EDE4]/10 text-[#F2EDE4] text-sm font-medium transition-colors cursor-pointer whitespace-nowrap"
                >
                  <RefreshCw className="w-4 h-4" />
                  Next quote
                </button>
                <button
                  type="button"
                  onClick={() => handleToggleFavorite(currentQuote.id)}
                  aria-pressed={isFavorite}
                  className={`inline-flex items-center justify-center gap-2 px-5 py-3 min-h-[48px] rounded-2xl border text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    isFavorite
                      ? 'bg-[#1D1B17] border-[#E8A855]/70 text-[#E8A855]'
                      : 'bg-[#13161C] hover:bg-[#1B1F27] border-[#F2EDE4]/10 text-[#F2EDE4]'
                  }`}
                >
                  <Heart className={`w-4 h-4 ${isFavorite ? 'fill-current' : ''}`} />
                  {isFavorite ? 'Favorited' : 'Favorite'}
                </button>
                <button
                  type="button"
                  onClick={() => void handleShare(currentQuote, activeStyle)}
                  className="inline-flex items-center justify-center gap-2 px-5 py-3 min-h-[48px] rounded-2xl bg-[#13161C] hover:bg-[#1B1F27] border border-[#F2EDE4]/10 text-[#F2EDE4] text-sm font-medium transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Share2 className="w-4 h-4" />
                  Share
                </button>
              </div>

              {/* Quick backdrop switcher */}
              <div className="mt-10 pt-8 border-t border-[#F2EDE4]/8">
                <div className="flex items-center justify-between gap-4 mb-4">
                  <h2 className="font-display text-sm font-semibold text-[#F2EDE4]">
                    Backdrop style
                  </h2>
                  <button
                    type="button"
                    onClick={() =>
                      updatePrefs((prev) => ({
                        ...prev,
                        backgroundMode:
                          prev.backgroundMode === 'hybrid' ? 'procedural' : 'hybrid',
                      }))
                    }
                    className="text-xs text-[#98A0AD] hover:text-[#F2EDE4] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    {prefs.backgroundMode === 'hybrid'
                      ? 'Using photo + fallback'
                      : 'Using procedural art only'}
                  </button>
                </div>

                <div className="flex flex-wrap gap-2">
                  {STYLE_OPTIONS.map((style) => {
                    const selected = activeStyle === style.id;
                    return (
                      <button
                        key={style.id}
                        type="button"
                        onClick={() =>
                          updateDailyState((prev) => ({ ...prev, currentStyle: style.id }))
                        }
                        className={`px-3.5 py-2 rounded-xl text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                          selected
                            ? 'bg-[#1D1B17] border-[#E8A855]/80 text-[#E8A855]'
                            : 'bg-[#13161C] border-[#F2EDE4]/8 text-[#98A0AD] hover:text-[#F2EDE4]'
                        }`}
                      >
                        {style.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Quiet schedule summary */}
              <dl className="mt-8 pt-6 border-t border-[#F2EDE4]/8 grid grid-cols-2 sm:grid-cols-3 gap-6 text-sm">
                <div>
                  <dt className="text-xs text-[#98A0AD]">Next update</dt>
                  <dd className="mt-1 font-medium text-[#F2EDE4] font-mono tabular-nums text-xs sm:text-sm">
                    {prefs.dailyPaused ? 'Paused' : formatTime12h(prefs.dailyTime)}
                  </dd>
                  <dd className="text-xs text-[#98A0AD] mt-0.5">{nextScheduleLabel}</dd>
                </div>
                <div>
                  <dt className="text-xs text-[#98A0AD]">Target screen</dt>
                  <dd className="mt-1 font-medium text-[#F2EDE4]">
                    {targetLabel(prefs.wallpaperTarget)}
                  </dd>
                  <dd className="text-xs text-[#98A0AD] mt-0.5 tabular-nums">
                    {dailyState.lastAppliedAt
                      ? `Last set ${dailyState.lastAppliedAt}`
                      : 'Not applied yet'}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#98A0AD]">Offline library</dt>
                  <dd className="mt-1 font-medium text-[#F2EDE4] tabular-nums">
                    {quotes.length} quotes
                  </dd>
                  <dd className="text-xs text-[#98A0AD] mt-0.5 tabular-nums">
                    {prefs.interests.length} active topics
                  </dd>
                </div>
              </dl>
            </div>
          </section>
        )}

        {activeTab === 'favorites' && (
          <section className="space-y-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <h1 className="font-display text-2xl md:text-3xl font-bold tracking-tight">
                  Favorites
                </h1>
                <p className="mt-1 text-sm text-[#98A0AD] tabular-nums">
                  {dailyState.favoriteQuoteIds.length} saved offline
                </p>
              </div>

              {dailyState.favoriteQuoteIds.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {(['All', ...ALL_INTERESTS] as const).map((topic) => (
                    <button
                      key={topic}
                      type="button"
                      onClick={() => setFavFilter(topic)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                        favFilter === topic
                          ? 'bg-[#E8A855] text-[#0B0D11] border-[#E8A855]'
                          : 'bg-[#13161C] text-[#98A0AD] border-[#F2EDE4]/8 hover:text-[#F2EDE4]'
                      }`}
                    >
                      {topic}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {favoriteQuotes.length === 0 ? (
              <div className="bg-[#13161C] border border-[#F2EDE4]/8 rounded-3xl p-12 text-center">
                <Bookmark className="w-8 h-8 text-[#98A0AD]/60 mx-auto mb-4" />
                <h2 className="font-display text-lg font-semibold text-[#F2EDE4]">
                  No favorites yet
                </h2>
                <p className="mt-2 text-sm text-[#98A0AD] max-w-sm mx-auto">
                  Tap Favorite on any quote on the Today screen to keep it close for quick wallpaper switches.
                </p>
                <button
                  type="button"
                  onClick={() => setActiveTab('today')}
                  className="mt-6 px-5 py-2.5 rounded-xl bg-[#E8A855] text-[#0B0D11] text-sm font-semibold cursor-pointer"
                >
                  Browse Today
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {favoriteQuotes.map((q) => (
                  <article
                    key={q.id}
                    className="bg-[#13161C] border border-[#F2EDE4]/8 rounded-2xl p-5 flex flex-col justify-between gap-5"
                  >
                    <div>
                      <div className="text-xs text-[#98A0AD]">
                        {q.interests[0]}
                      </div>
                      <h3 className="mt-3 font-display text-xl font-bold leading-snug text-[#F2EDE4]">
                        {q.text}
                      </h3>
                      {q.author && (
                        <p className="mt-2 text-xs text-[#98A0AD]">— {q.author}</p>
                      )}
                    </div>

                    <div className="pt-4 border-t border-[#F2EDE4]/8 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            updateDailyState((prev) => ({ ...prev, currentQuoteId: q.id }));
                            setApplyModalQuote(q);
                            setApplyModalOpen(true);
                          }}
                          className="px-3.5 py-2 rounded-lg bg-[#E8A855] hover:bg-[#F0BA73] text-[#0B0D11] text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
                        >
                          Apply
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleShare(q, activeStyle)}
                          className="px-3 py-2 rounded-lg bg-[#1B1F27] hover:bg-[#252A35] text-[#F2EDE4] text-xs font-medium transition-colors cursor-pointer"
                        >
                          Share
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleToggleFavorite(q.id)}
                        aria-label="Remove favorite"
                        className="p-2 rounded-lg text-[#98A0AD] hover:text-[#F2EDE4] hover:bg-[#1B1F27] transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        )}

        {activeTab === 'settings' && (
          <section className="max-w-3xl space-y-8">
            <div>
              <h1 className="font-display text-2xl md:text-3xl font-bold tracking-tight">
                Settings
              </h1>
              <p className="mt-1 text-sm text-[#98A0AD]">
                All preferences stay on this device. No account, ads, or network required.
              </p>
            </div>

            {/* Schedule & Notifications */}
            <div className="bg-[#13161C] border border-[#F2EDE4]/8 rounded-2xl divide-y divide-[#F2EDE4]/8">
              <div className="p-5 flex items-center justify-between gap-4">
                <div>
                  <div className="font-medium text-sm text-[#F2EDE4] flex items-center gap-2">
                    <Bell className="w-4 h-4 text-[#E8A855]" />
                    Daily notification
                  </div>
                  <p className="text-xs text-[#98A0AD] mt-1">
                    At most one notification per day showing the quote. Android 13+ permission is requested only when enabled.
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={prefs.notificationsEnabled}
                  onClick={() =>
                    void handleToggleNotificationsSetting(!prefs.notificationsEnabled)
                  }
                  className={`w-12 h-7 rounded-full p-1 transition-colors shrink-0 cursor-pointer ${
                    prefs.notificationsEnabled ? 'bg-[#E8A855]' : 'bg-[#252A35]'
                  }`}
                >
                  <span
                    className={`block w-5 h-5 rounded-full bg-[#0B0D11] transition-transform ${
                      prefs.notificationsEnabled ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              <div className="p-5 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="font-medium text-sm text-[#F2EDE4] flex items-center gap-2">
                    <Pause className="w-4 h-4 text-[#98A0AD]" />
                    Pause daily changes
                  </div>
                  <p className="text-xs text-[#98A0AD] mt-1">
                    Keep your current wallpaper until you turn automatic rotation back on.
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={prefs.dailyPaused}
                  onClick={() => {
                    updatePrefs((prev) => ({ ...prev, dailyPaused: !prev.dailyPaused }));
                    notify(!prefs.dailyPaused ? 'Daily changes paused.' : 'Daily changes resumed.');
                  }}
                  className={`w-12 h-7 rounded-full p-1 transition-colors shrink-0 cursor-pointer ${
                    prefs.dailyPaused ? 'bg-[#E8A855]' : 'bg-[#252A35]'
                  }`}
                >
                  <span
                    className={`block w-5 h-5 rounded-full bg-[#0B0D11] transition-transform ${
                      prefs.dailyPaused ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              <div className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="font-medium text-sm text-[#F2EDE4]">Daily update time</div>
                  <p className="text-xs text-[#98A0AD] mt-1">
                    WorkManager runs once daily near this time and survives device reboots.
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <input
                    type="time"
                    value={prefs.dailyTime}
                    onChange={(e) =>
                      updatePrefs((prev) => ({ ...prev, dailyTime: e.target.value || '07:00' }))
                    }
                    className="bg-[#0B0D11] border border-[#F2EDE4]/15 rounded-xl px-3.5 py-2 text-sm font-mono tabular-nums text-[#F2EDE4]"
                  />
                  <button
                    type="button"
                    onClick={handlePreviewNotification}
                    className="px-3.5 py-2 rounded-xl bg-[#1B1F27] hover:bg-[#252A35] text-xs font-medium text-[#F2EDE4] border border-[#F2EDE4]/10 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    Preview alert
                  </button>
                </div>
              </div>

              <div className="p-5">
                <div className="font-medium text-sm text-[#F2EDE4] mb-3">
                  Wallpaper target
                </div>
                <div className="inline-flex flex-wrap gap-2">
                  {(['lock', 'home', 'both'] as WallpaperTarget[]).map((target) => (
                    <button
                      key={target}
                      type="button"
                      onClick={() => updatePrefs((prev) => ({ ...prev, wallpaperTarget: target }))}
                      className={`px-4 py-2 rounded-xl text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                        prefs.wallpaperTarget === target
                          ? 'bg-[#E8A855] text-[#0B0D11] border-[#E8A855] font-semibold'
                          : 'bg-[#0B0D11] text-[#98A0AD] border-[#F2EDE4]/10 hover:text-[#F2EDE4]'
                      }`}
                    >
                      {targetLabel(target)}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Interests editor */}
            <div className="bg-[#13161C] border border-[#F2EDE4]/8 rounded-2xl p-5">
              <div className="flex items-center justify-between gap-4 mb-4">
                <div>
                  <h2 className="font-display text-base font-semibold text-[#F2EDE4]">
                    Interests
                  </h2>
                  <p className="text-xs text-[#98A0AD] mt-0.5 tabular-nums">
                    {prefs.interests.length} selected · 30 quotes per interest
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                {ALL_INTERESTS.map((item) => {
                  const selected = prefs.interests.includes(item);
                  return (
                    <button
                      key={item}
                      type="button"
                      onClick={() =>
                        updatePrefs((prev) => {
                          const next = prev.interests.includes(item)
                            ? prev.interests.length > 1
                              ? prev.interests.filter((x) => x !== item)
                              : prev.interests
                            : [...prev.interests, item];
                          return { ...prev, interests: next };
                        })
                      }
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                        selected
                          ? 'bg-[#1D1B17] border-[#E8A855]/80 text-[#E8A855]'
                          : 'bg-[#0B0D11] border-[#F2EDE4]/10 text-[#98A0AD] hover:text-[#F2EDE4]'
                      }`}
                    >
                      {selected && <Check className="w-3.5 h-3.5" />}
                      {item}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Image styles & custom local backgrounds */}
            <div className="bg-[#13161C] border border-[#F2EDE4]/8 rounded-2xl p-5 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-base font-semibold text-[#F2EDE4] flex items-center gap-2">
                    <ImageIcon className="w-4 h-4 text-[#E8A855]" />
                    Image styles & custom backgrounds
                  </h2>
                  <p className="text-xs text-[#98A0AD] mt-0.5">
                    Select styles to rotate, or attach your own local image matching assets/backgrounds/&lt;style&gt;/.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    updatePrefs((prev) => ({
                      ...prev,
                      backgroundMode:
                        prev.backgroundMode === 'hybrid' ? 'procedural' : 'hybrid',
                    }))
                  }
                  className="text-xs text-[#E8A855] hover:underline whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-center"
                >
                  {prefs.backgroundMode === 'hybrid'
                    ? 'Mode: Photos + procedural'
                    : 'Mode: Procedural only'}
                </button>
              </div>

              <div className="divide-y divide-[#F2EDE4]/8">
                {STYLE_OPTIONS.map((style) => {
                  const selected = prefs.imageStyles.includes(style.id);
                  const hasCustom = Boolean(prefs.customBackgrounds[style.id]);
                  return (
                    <div
                      key={style.id}
                      className="py-3 flex items-center justify-between gap-4"
                    >
                      <button
                        type="button"
                        onClick={() =>
                          updatePrefs((prev) => {
                            const next = prev.imageStyles.includes(style.id)
                              ? prev.imageStyles.length > 1
                                ? prev.imageStyles.filter((x) => x !== style.id)
                                : prev.imageStyles
                              : [...prev.imageStyles, style.id];
                            return { ...prev, imageStyles: next };
                          })
                        }
                        className="flex items-center gap-3 text-left cursor-pointer min-w-0"
                      >
                        <span
                          className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 ${
                            selected
                              ? 'bg-[#E8A855] text-[#0B0D11]'
                              : 'border border-[#F2EDE4]/25'
                          }`}
                        >
                          {selected && <Check className="w-3.5 h-3.5 stroke-[2.5]" />}
                        </span>
                        <div className="min-w-0">
                          <div className="text-sm font-medium text-[#F2EDE4]">
                            {style.label}
                          </div>
                          <div className="text-xs text-[#98A0AD] truncate">
                            {hasCustom ? 'Custom image attached' : style.description}
                          </div>
                        </div>
                      </button>

                      <div className="flex items-center gap-2 shrink-0">
                        {hasCustom && (
                          <button
                            type="button"
                            onClick={() =>
                              updatePrefs((prev) => {
                                const copy = { ...prev.customBackgrounds };
                                delete copy[style.id];
                                return { ...prev, customBackgrounds: copy };
                              })
                            }
                            className="text-xs text-[#98A0AD] hover:text-[#F2EDE4] px-2 py-1 cursor-pointer"
                          >
                            Clear
                          </button>
                        )}
                        <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1B1F27] hover:bg-[#252A35] border border-[#F2EDE4]/10 text-xs text-[#F2EDE4] cursor-pointer whitespace-nowrap">
                          <Upload className="w-3.5 h-3.5" />
                          <span>Add image</span>
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => handleCustomBgUpload(style.id, e)}
                          />
                        </label>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Maintenance actions */}
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleResetCycle}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#13161C] hover:bg-[#1B1F27] border border-[#F2EDE4]/10 text-xs font-medium text-[#F2EDE4] transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset shown-quote cycle
              </button>
              <button
                type="button"
                onClick={() => setShowOnboarding(true)}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#13161C] hover:bg-[#1B1F27] border border-[#F2EDE4]/10 text-xs font-medium text-[#F2EDE4] transition-colors cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                Replay onboarding
              </button>
            </div>
          </section>
        )}

        {activeTab === 'android' && <AndroidProjectViewer />}
      </main>

      {/* Mobile Fixed Bottom Navigation (thumb zone, compact height) */}
      <nav
        aria-label="Primary navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-16 bg-[#0B0D11]/95 backdrop-blur-md border-t border-[#F2EDE4]/8 grid grid-cols-4 items-center px-2"
      >
        {(
          [
            { id: 'today' as Tab, label: 'Today', icon: Eye },
            { id: 'favorites' as Tab, label: 'Favorites', icon: Heart },
            { id: 'settings' as Tab, label: 'Settings', icon: SettingsIcon },
            { id: 'android' as Tab, label: 'Android', icon: Code2 },
          ]
        ).map(({ id, label, icon: Icon }) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              className={`min-h-[48px] flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer ${
                active ? 'text-[#E8A855]' : 'text-[#98A0AD]'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[10px] font-medium tracking-tight">{label}</span>
            </button>
          );
        })}
      </nav>

      {/* Explicit Apply Confirmation Modal */}
      <ApplyConfirmModal
        open={applyModalOpen}
        quote={applyModalQuote ?? currentQuote}
        style={activeStyle}
        backgroundMode={prefs.backgroundMode}
        customImageUrl={prefs.customBackgrounds[activeStyle] ?? null}
        defaultTarget={prefs.wallpaperTarget}
        onClose={() => {
          setApplyModalOpen(false);
          setApplyModalQuote(null);
        }}
        onConfirmApply={handleConfirmApply}
      />

      {/* Subtle transient toast message */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-xl bg-[#1D1B17] border border-[#E8A855]/40 text-xs font-medium text-[#F2EDE4] shadow-2xl whitespace-nowrap max-w-[92vw] truncate"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
