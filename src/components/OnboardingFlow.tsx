import { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bell,
  Check,
  Clock,
  Lock,
  Layers,
  Smartphone,
} from 'lucide-react';
import {
  ALL_INTERESTS,
  INTEREST_DESCRIPTIONS,
  ImageStyle,
  Interest,
  Quote,
  STYLE_OPTIONS,
  UserPreferences,
  WallpaperTarget,
  formatTime12h,
  targetLabel,
} from '../types/dailyrise';
import { WallpaperCanvas } from './WallpaperCanvas';

interface OnboardingFlowProps {
  initialPreferences: UserPreferences;
  previewQuote: Quote;
  onComplete: (prefs: UserPreferences, applyImmediately: boolean) => void;
}

const TOTAL_STEPS = 6;

export function OnboardingFlow({
  initialPreferences,
  previewQuote,
  onComplete,
}: OnboardingFlowProps) {
  const [step, setStep] = useState(1);
  const [interests, setInterests] = useState<Interest[]>(initialPreferences.interests);
  const [imageStyles, setImageStyles] = useState<ImageStyle[]>(
    initialPreferences.imageStyles
  );
  const [wallpaperTarget, setWallpaperTarget] = useState<WallpaperTarget>(
    initialPreferences.wallpaperTarget
  );
  const [dailyTime, setDailyTime] = useState(initialPreferences.dailyTime);
  const [notificationsEnabled, setNotificationsEnabled] = useState(
    initialPreferences.notificationsEnabled
  );
  const [notificationHint, setNotificationHint] = useState<string | null>(null);
  const [showSafeZones, setShowSafeZones] = useState(true);

  const toggleInterest = (item: Interest) => {
    setInterests((prev) =>
      prev.includes(item)
        ? prev.length > 1
          ? prev.filter((x) => x !== item)
          : prev
        : [...prev, item]
    );
  };

  const toggleStyle = (id: ImageStyle) => {
    setImageStyles((prev) =>
      prev.includes(id)
        ? prev.length > 1
          ? prev.filter((x) => x !== id)
          : prev
        : [...prev, id]
    );
  };

  const handleToggleNotifications = async (enable: boolean) => {
    setNotificationsEnabled(enable);
    setNotificationHint(null);
    if (!enable) return;

    if (typeof window !== 'undefined' && 'Notification' in window) {
      if (Notification.permission === 'default') {
        try {
          const result = await Notification.requestPermission();
          if (result === 'granted') {
            setNotificationHint('Daily notifications allowed.');
          } else {
            setNotificationHint(
              'Permission declined. You can still use in-app previews anytime.'
            );
          }
        } catch {
          setNotificationHint('Notification prompt unavailable in this preview frame.');
        }
      } else if (Notification.permission === 'granted') {
        setNotificationHint('Notifications already allowed on this device.');
      } else {
        setNotificationHint(
          'Notifications are blocked in browser settings. On Android 13+, POST_NOTIFICATIONS is requested here only when turned on.'
        );
      }
    } else {
      setNotificationHint(
        'On Android 13+, the system notification permission is requested only when enabled.'
      );
    }
  };

  const previewStyle = imageStyles[0] ?? 'minimal_dark';

  const buildPrefs = (): UserPreferences => ({
    ...initialPreferences,
    onboardingComplete: true,
    interests,
    imageStyles,
    wallpaperTarget,
    dailyTime,
    notificationsEnabled,
  });

  return (
    <div className="min-h-screen bg-[#0B0D11] text-[#F2EDE4] flex flex-col">
      {/* Subtle top bar */}
      <header className="px-6 py-5 border-b border-[#F2EDE4]/8">
        <div className="max-w-4xl mx-auto flex items-center justify-between gap-4">
          <span className="font-display text-lg font-bold tracking-tight text-[#F2EDE4]">
            DailyRise
          </span>
          <div className="flex items-center gap-3 text-xs text-[#98A0AD] tabular-nums">
            <span>Step {step} of {TOTAL_STEPS}</span>
          </div>
        </div>
        {/* Progress rail */}
        <div className="max-w-4xl mx-auto mt-4 h-1 bg-[#1B1F27] rounded-full overflow-hidden">
          <div
            className="h-full bg-[#E8A855] transition-all duration-200"
            style={{ width: `${(step / TOTAL_STEPS) * 100}%` }}
          />
        </div>
      </header>

      <main className="flex-1 px-6 py-8 md:py-12">
        <div className="max-w-4xl mx-auto">
          {step === 1 && (
            <section>
              <p className="text-xs text-[#98A0AD] mb-2">Personalization · Editable anytime in Settings</p>
              <h1 className="font-display text-3xl md:text-4xl font-bold tracking-tight text-balance">
                What drives your days?
              </h1>
              <p className="mt-3 text-[#98A0AD] max-w-xl leading-relaxed">
                Pick one or more focus areas. DailyRise rotates between them without repeating a quote until the whole pool has been shown.
              </p>

              <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {ALL_INTERESTS.map((item) => {
                  const selected = interests.includes(item);
                  return (
                    <button
                      key={item}
                      type="button"
                      onClick={() => toggleInterest(item)}
                      className={`text-left p-4 rounded-2xl border transition-colors min-h-[76px] flex items-start justify-between gap-3 cursor-pointer ${
                        selected
                          ? 'bg-[#1D1B17] border-[#E8A855]/70 text-[#F2EDE4]'
                          : 'bg-[#13161C] border-[#F2EDE4]/8 text-[#F2EDE4]/90 hover:border-[#F2EDE4]/20'
                      }`}
                    >
                      <div>
                        <div className="font-display font-semibold text-base">{item}</div>
                        <div className="text-xs text-[#98A0AD] mt-1">
                          {INTEREST_DESCRIPTIONS[item]}
                        </div>
                      </div>
                      <span
                        className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
                          selected
                            ? 'bg-[#E8A855] text-[#0B0D11]'
                            : 'border border-[#F2EDE4]/20'
                        }`}
                      >
                        {selected && <Check className="w-3.5 h-3.5 stroke-[2.5]" />}
                      </span>
                    </button>
                  );
                })}
              </div>
              <p className="mt-4 text-xs text-[#98A0AD] tabular-nums">
                {interests.length} selected · {interests.length * 30} offline quotes ready
              </p>
            </section>
          )}

          {step === 2 && (
            <section>
              <p className="text-xs text-[#98A0AD] mb-2">Background style · 100% offline</p>
              <h1 className="font-display text-3xl md:text-4xl font-bold tracking-tight text-balance">
                Choose your backdrop styles
              </h1>
              <p className="mt-3 text-[#98A0AD] max-w-xl leading-relaxed">
                Select the visual moods to rotate through. Every style has a built-in procedural renderer and supports custom local images.
              </p>

              <div className="mt-8 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5">
                {STYLE_OPTIONS.map((style) => {
                  const selected = imageStyles.includes(style.id);
                  return (
                    <button
                      key={style.id}
                      type="button"
                      onClick={() => toggleStyle(style.id)}
                      className={`group text-left rounded-2xl overflow-hidden border transition-colors cursor-pointer ${
                        selected
                          ? 'border-[#E8A855]/80 bg-[#1B1F27]'
                          : 'border-[#F2EDE4]/8 bg-[#13161C] hover:border-[#F2EDE4]/20'
                      }`}
                    >
                      <div className="relative aspect-[3/4] w-full overflow-hidden">
                        {style.assetPath ? (
                          <img
                            src={style.assetPath}
                            alt={style.label}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                          />
                        ) : (
                          <div
                            className="w-full h-full"
                            style={{
                              background: `linear-gradient(180deg, ${style.gradient[0]}, ${style.gradient[1]}, ${style.gradient[2]})`,
                            }}
                          />
                        )}
                        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                        <div className="absolute top-3 right-3">
                          <span
                            className={`w-6 h-6 rounded-full flex items-center justify-center ${
                              selected
                                ? 'bg-[#E8A855] text-[#0B0D11]'
                                : 'bg-black/45 border border-white/25'
                            }`}
                          >
                            {selected && <Check className="w-3.5 h-3.5 stroke-[2.5]" />}
                          </span>
                        </div>
                        <div className="absolute bottom-3 left-3 right-3">
                          <div className="font-display font-semibold text-sm text-[#F2EDE4]">
                            {style.label}
                          </div>
                          <div className="text-[11px] text-[#F2EDE4]/70 mt-0.5 line-clamp-1">
                            {style.description}
                          </div>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {step === 3 && (
            <section>
              <p className="text-xs text-[#98A0AD] mb-2">Placement</p>
              <h1 className="font-display text-3xl md:text-4xl font-bold tracking-tight text-balance">
                Where should your quote appear?
              </h1>
              <p className="mt-3 text-[#98A0AD] max-w-xl leading-relaxed">
                Text is automatically positioned inside the safe zone, clear of the lock screen clock and bottom shortcuts.
              </p>

              <div className="mt-8 grid grid-cols-1 sm:grid-cols-3 gap-4 max-w-2xl">
                {(
                  [
                    {
                      id: 'lock' as WallpaperTarget,
                      title: 'Lock screen',
                      desc: 'Fresh motivation each time you wake your phone.',
                      icon: Lock,
                    },
                    {
                      id: 'home' as WallpaperTarget,
                      title: 'Home screen',
                      desc: 'A quiet backdrop behind your daily apps.',
                      icon: Smartphone,
                    },
                    {
                      id: 'both' as WallpaperTarget,
                      title: 'Both screens',
                      desc: 'Keep lock and home screen unified every day.',
                      icon: Layers,
                    },
                  ]
                ).map(({ id, title, desc, icon: Icon }) => {
                  const selected = wallpaperTarget === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setWallpaperTarget(id)}
                      className={`text-left p-5 rounded-2xl border transition-colors cursor-pointer ${
                        selected
                          ? 'bg-[#1D1B17] border-[#E8A855]/80'
                          : 'bg-[#13161C] border-[#F2EDE4]/8 hover:border-[#F2EDE4]/20'
                      }`}
                    >
                      <Icon
                        className={`w-5 h-5 mb-4 ${
                          selected ? 'text-[#E8A855]' : 'text-[#98A0AD]'
                        }`}
                      />
                      <div className="font-display font-semibold text-base text-[#F2EDE4]">
                        {title}
                      </div>
                      <p className="text-xs text-[#98A0AD] mt-1.5 leading-relaxed">
                        {desc}
                      </p>
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {step === 4 && (
            <section>
              <p className="text-xs text-[#98A0AD] mb-2">Daily schedule</p>
              <h1 className="font-display text-3xl md:text-4xl font-bold tracking-tight text-balance">
                When should DailyRise update?
              </h1>
              <p className="mt-3 text-[#98A0AD] max-w-xl leading-relaxed">
                On Android, WorkManager runs once a day near your chosen time and survives device reboots without draining battery.
              </p>

              <div className="mt-8 max-w-sm bg-[#13161C] border border-[#F2EDE4]/8 rounded-2xl p-6">
                <label
                  htmlFor="onboarding-time"
                  className="flex items-center gap-2 text-sm text-[#98A0AD] mb-4"
                >
                  <Clock className="w-4 h-4 text-[#E8A855]" />
                  Daily update time
                </label>
                <input
                  id="onboarding-time"
                  type="time"
                  value={dailyTime}
                  onChange={(e) => setDailyTime(e.target.value || '07:00')}
                  className="w-full bg-[#0B0D11] border border-[#F2EDE4]/15 rounded-xl px-4 py-3 text-2xl font-mono tabular-nums text-[#F2EDE4] focus:border-[#E8A855]"
                />
                <div className="mt-4 flex flex-wrap gap-2">
                  {['06:00', '07:00', '08:30', '21:00'].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setDailyTime(preset)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-mono tabular-nums border transition-colors cursor-pointer ${
                        dailyTime === preset
                          ? 'bg-[#E8A855] text-[#0B0D11] border-[#E8A855] font-semibold'
                          : 'bg-[#1B1F27] text-[#F2EDE4]/80 border-[#F2EDE4]/10 hover:border-[#F2EDE4]/25'
                      }`}
                    >
                      {formatTime12h(preset)}
                    </button>
                  ))}
                </div>
              </div>
            </section>
          )}

          {step === 5 && (
            <section>
              <p className="text-xs text-[#98A0AD] mb-2">Optional reminder</p>
              <h1 className="font-display text-3xl md:text-4xl font-bold tracking-tight text-balance">
                Daily quote notification
              </h1>
              <p className="mt-3 text-[#98A0AD] max-w-xl leading-relaxed">
                At most one quiet notification per day showing the quote. Tapping it opens DailyRise. On Android 13+, permission is requested only if you turn this on.
              </p>

              <div className="mt-8 max-w-md space-y-3">
                <button
                  type="button"
                  onClick={() => void handleToggleNotifications(true)}
                  className={`w-full text-left p-5 rounded-2xl border flex items-center justify-between gap-4 transition-colors cursor-pointer ${
                    notificationsEnabled
                      ? 'bg-[#1D1B17] border-[#E8A855]/80'
                      : 'bg-[#13161C] border-[#F2EDE4]/8 hover:border-[#F2EDE4]/20'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <Bell
                      className={`w-5 h-5 mt-0.5 shrink-0 ${
                        notificationsEnabled ? 'text-[#E8A855]' : 'text-[#98A0AD]'
                      }`}
                    />
                    <div>
                      <div className="font-display font-semibold text-base">
                        Turn on daily notification
                      </div>
                      <div className="text-xs text-[#98A0AD] mt-1">
                        One message at {formatTime12h(dailyTime)} with today’s line.
                      </div>
                    </div>
                  </div>
                  <span
                    className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 ${
                      notificationsEnabled
                        ? 'bg-[#E8A855] text-[#0B0D11]'
                        : 'border border-[#F2EDE4]/25'
                    }`}
                  >
                    {notificationsEnabled && <Check className="w-3.5 h-3.5 stroke-[2.5]" />}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => void handleToggleNotifications(false)}
                  className={`w-full text-left p-5 rounded-2xl border flex items-center justify-between gap-4 transition-colors cursor-pointer ${
                    !notificationsEnabled
                      ? 'bg-[#1D1B17] border-[#E8A855]/80'
                      : 'bg-[#13161C] border-[#F2EDE4]/8 hover:border-[#F2EDE4]/20'
                  }`}
                >
                  <div>
                    <div className="font-display font-semibold text-base">
                      Keep silent for now
                    </div>
                    <div className="text-xs text-[#98A0AD] mt-1">
                      Only update the wallpaper without sending alerts.
                    </div>
                  </div>
                  <span
                    className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 ${
                      !notificationsEnabled
                        ? 'bg-[#E8A855] text-[#0B0D11]'
                        : 'border border-[#F2EDE4]/25'
                    }`}
                  >
                    {!notificationsEnabled && <Check className="w-3.5 h-3.5 stroke-[2.5]" />}
                  </span>
                </button>

                {notificationHint && (
                  <p className="text-xs text-[#98A0AD] pt-2 leading-relaxed">
                    {notificationHint}
                  </p>
                )}
              </div>
            </section>
          )}

          {step === 6 && (
            <section className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
              <div className="md:col-span-5 flex justify-center">
                <div className="w-[260px] sm:w-[290px] aspect-[9/16] rounded-[34px] p-2 bg-[#1B1F27] shadow-2xl border border-[#F2EDE4]/10">
                  <div className="w-full h-full rounded-[26px] overflow-hidden">
                    <WallpaperCanvas
                      quote={previewQuote}
                      style={previewStyle}
                      backgroundMode={initialPreferences.backgroundMode}
                      customImageUrl={initialPreferences.customBackgrounds[previewStyle] ?? null}
                      showClockMock={true}
                      showSafeZones={showSafeZones}
                      target={wallpaperTarget}
                    />
                  </div>
                </div>
              </div>

              <div className="md:col-span-7">
                <p className="text-xs text-[#98A0AD] mb-2">Final confirmation</p>
                <h1 className="font-display text-3xl md:text-4xl font-bold tracking-tight text-balance">
                  Ready to replace your wallpaper?
                </h1>
                <p className="mt-3 text-[#98A0AD] leading-relaxed">
                  DailyRise never changes your screen silently before you confirm. Review your setup below.
                </p>

                <dl className="mt-6 divide-y divide-[#F2EDE4]/8 border-t border-b border-[#F2EDE4]/8 text-sm">
                  <div className="py-3 flex justify-between gap-4">
                    <dt className="text-[#98A0AD]">Interests</dt>
                    <dd className="text-right text-[#F2EDE4]">
                      {interests.join(', ')}
                    </dd>
                  </div>
                  <div className="py-3 flex justify-between gap-4">
                    <dt className="text-[#98A0AD]">Backdrop styles</dt>
                    <dd className="text-right text-[#F2EDE4]">
                      {imageStyles
                        .map((id) => STYLE_OPTIONS.find((s) => s.id === id)?.label ?? id)
                        .join(', ')}
                    </dd>
                  </div>
                  <div className="py-3 flex justify-between gap-4">
                    <dt className="text-[#98A0AD]">Target</dt>
                    <dd className="text-[#F2EDE4]">{targetLabel(wallpaperTarget)}</dd>
                  </div>
                  <div className="py-3 flex justify-between gap-4">
                    <dt className="text-[#98A0AD]">Daily update</dt>
                    <dd className="text-[#F2EDE4] font-mono tabular-nums">
                      {formatTime12h(dailyTime)}
                    </dd>
                  </div>
                  <div className="py-3 flex justify-between gap-4">
                    <dt className="text-[#98A0AD]">Notification</dt>
                    <dd className="text-[#F2EDE4]">
                      {notificationsEnabled ? 'On' : 'Off'}
                    </dd>
                  </div>
                </dl>

                <div className="mt-5 flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setShowSafeZones((v) => !v)}
                    className="text-xs text-[#98A0AD] hover:text-[#F2EDE4] underline underline-offset-4 cursor-pointer"
                  >
                    {showSafeZones ? 'Hide safe zones' : 'Show safe zones'}
                  </button>
                </div>

                <div className="mt-6 flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => onComplete(buildPrefs(), true)}
                    className="px-6 py-3 rounded-xl bg-[#E8A855] hover:bg-[#F0BA73] text-[#0B0D11] font-semibold text-sm transition-colors cursor-pointer whitespace-nowrap"
                  >
                    Confirm & Apply Wallpaper
                  </button>
                  <button
                    type="button"
                    onClick={() => onComplete(buildPrefs(), false)}
                    className="px-5 py-3 rounded-xl bg-[#1B1F27] hover:bg-[#252A35] text-[#F2EDE4] font-medium text-sm border border-[#F2EDE4]/10 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    Save without applying yet
                  </button>
                </div>
              </div>
            </section>
          )}
        </div>
      </main>

      {/* Footer nav */}
      <footer className="px-6 py-5 border-t border-[#F2EDE4]/8">
        <div className="max-w-4xl mx-auto flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => setStep((s) => Math.max(1, s - 1))}
            disabled={step === 1}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium text-[#98A0AD] hover:text-[#F2EDE4] disabled:opacity-30 disabled:pointer-events-none transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Back
          </button>

          {step < TOTAL_STEPS && (
            <button
              type="button"
              onClick={() => setStep((s) => Math.min(TOTAL_STEPS, s + 1))}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#E8A855] hover:bg-[#F0BA73] text-[#0B0D11] text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              Continue
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </footer>
    </div>
  );
}
