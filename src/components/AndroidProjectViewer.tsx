import { useState } from 'react';
import { Check, Copy, FileCode2, Folder } from 'lucide-react';

interface AndroidFileEntry {
  path: string;
  role: string;
  summary: string;
}

const ANDROID_FILES: AndroidFileEntry[] = [
  {
    path: 'android/settings.gradle.kts',
    role: 'Gradle root',
    summary: 'Declares DailyRise project and Google / Maven Central repositories.',
  },
  {
    path: 'android/app/build.gradle.kts',
    role: 'App build',
    summary: 'minSdk 26, Compose BOM, Material 3, WorkManager, DataStore, Navigation Compose, org.json.',
  },
  {
    path: 'android/app/src/main/AndroidManifest.xml',
    role: 'Manifest',
    summary: 'SET_WALLPAPER, POST_NOTIFICATIONS, RECEIVE_BOOT_COMPLETED, MainActivity & BootReceiver.',
  },
  {
    path: 'android/app/src/main/assets/quotes.json',
    role: 'Offline data',
    summary: '300 verified offline quotes (30 per interest, max 90 chars, highlightWords, nullable author).',
  },
  {
    path: 'android/app/src/main/assets/backgrounds/<style>/default.jpg',
    role: 'Assets',
    summary: 'Optional high-resolution vertical photography for city, nature, aesthetic, gym_sports, tech, ai.',
  },
  {
    path: 'android/app/src/main/java/com/dailyrise/app/data/Models.kt',
    role: 'Domain models',
    summary: 'Interest, ImageStyle, WallpaperTarget, Quote, UserPreferences, DailyState.',
  },
  {
    path: 'android/app/src/main/java/com/dailyrise/app/data/QuoteRepository.kt',
    role: 'Quote engine',
    summary: 'Loads assets/quotes.json offline and rotates across selected interests with zero repeats.',
  },
  {
    path: 'android/app/src/main/java/com/dailyrise/app/data/PreferencesRepository.kt',
    role: 'Persistence',
    summary: 'Jetpack DataStore saving preferences, shown quote IDs, favorites, and notification dates.',
  },
  {
    path: 'android/app/src/main/java/com/dailyrise/app/wallpaper/WallpaperRenderer.kt',
    role: 'Canvas renderer',
    summary: 'Center-crops assets/backgrounds/<style>/ or generates procedural gradients + safe-zone bold highlights.',
  },
  {
    path: 'android/app/src/main/java/com/dailyrise/app/wallpaper/WallpaperApplier.kt',
    role: 'System apply',
    summary: 'Applies Bitmap via WallpaperManager with FLAG_LOCK / FLAG_SYSTEM and clear error messages.',
  },
  {
    path: 'android/app/src/main/java/com/dailyrise/app/worker/DailyUpdateWorker.kt',
    role: 'WorkManager',
    summary: 'Runs daily near chosen time, survives reboot via BootReceiver, max one notification per day.',
  },
  {
    path: 'android/app/src/main/java/com/dailyrise/app/ui/theme/Theme.kt',
    role: 'Material 3 dark',
    summary: 'Obsidian canvas, surface tiers, warm sunrise amber accent, clean Compose typography.',
  },
  {
    path: 'android/app/src/main/java/com/dailyrise/app/ui/OnboardingScreen.kt',
    role: 'Compose UI',
    summary: '6-step onboarding with Android 13+ notification permission request and preview confirmation.',
  },
  {
    path: 'android/app/src/main/java/com/dailyrise/app/ui/TodayScreen.kt',
    role: 'Compose UI',
    summary: 'Live preview, Apply now (confirmed), Next quote, Favorite, Share.',
  },
  {
    path: 'android/app/src/main/java/com/dailyrise/app/ui/FavoritesScreen.kt',
    role: 'Compose UI',
    summary: 'Saved quotes with interest filter, quick Apply, Share, and Remove.',
  },
  {
    path: 'android/app/src/main/java/com/dailyrise/app/ui/SettingsScreen.kt',
    role: 'Compose UI',
    summary: 'Notifications, wallpaper target, daily time picker, interests, image styles, pause daily updates.',
  },
];

export function AndroidProjectViewer() {
  const [copiedCmd, setCopiedCmd] = useState(false);

  const handleCopy = async () => {
    const cmd = 'cd android && ./gradlew assembleDebug';
    try {
      await navigator.clipboard.writeText(cmd);
      setCopiedCmd(true);
      setTimeout(() => setCopiedCmd(false), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-2xl md:text-3xl font-bold tracking-tight">
          Native Android Project
        </h1>
        <p className="mt-2 text-sm text-[#98A0AD] max-w-2xl leading-relaxed">
          This web environment previews DailyRise interactively in your browser because Gradle and the Android SDK are not installed in this sandbox. The complete native Kotlin and Jetpack Compose project is generated inside <code className="font-mono text-[#E8A855]">/android/</code>, ready to open and build in Android Studio.
        </p>
      </div>

      <div className="bg-[#13161C] border border-[#F2EDE4]/8 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="text-xs text-[#98A0AD] mb-1">Build in Android Studio or terminal</div>
          <code className="font-mono text-sm text-[#F2EDE4]">
            cd android && ./gradlew assembleDebug
          </code>
        </div>
        <button
          type="button"
          onClick={() => void handleCopy()}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#1B1F27] hover:bg-[#252A35] border border-[#F2EDE4]/10 text-xs font-medium text-[#F2EDE4] transition-colors cursor-pointer whitespace-nowrap shrink-0 self-start sm:self-center"
        >
          {copiedCmd ? (
            <>
              <Check className="w-3.5 h-3.5 text-[#E8A855]" />
              Copied
            </>
          ) : (
            <>
              <Copy className="w-3.5 h-3.5" />
              Copy command
            </>
          )}
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {ANDROID_FILES.map((file) => (
          <div
            key={file.path}
            className="bg-[#13161C] border border-[#F2EDE4]/8 rounded-2xl p-4 flex items-start gap-3"
          >
            {file.path.includes('assets/') ? (
              <Folder className="w-4 h-4 text-[#E8A855] mt-1 shrink-0" />
            ) : (
              <FileCode2 className="w-4 h-4 text-[#98A0AD] mt-1 shrink-0" />
            )}
            <div className="min-w-0">
              <div className="text-xs font-mono text-[#F2EDE4] break-all">
                {file.path}
              </div>
              <div className="text-[11px] text-[#E8A855]/90 mt-1">{file.role}</div>
              <p className="text-xs text-[#98A0AD] mt-1 leading-relaxed">
                {file.summary}
              </p>
            </div>
          </div>
        ))}
      </div>

      <div className="bg-[#13161C] border border-[#F2EDE4]/8 rounded-2xl p-5 space-y-2 text-sm text-[#98A0AD] leading-relaxed">
        <h2 className="font-display text-base font-semibold text-[#F2EDE4]">
          Key Android requirements implemented
        </h2>
        <p>minSdk 26 · targetSdk 35 · Kotlin + Jetpack Compose + Material 3 Dark · 100% offline with zero network permissions.</p>
        <p>WorkManager schedules a single daily update near your chosen time using flexible delay windows and reschedules cleanly after device reboot via BootReceiver.</p>
        <p>Android 13+ POST_NOTIFICATIONS is requested strictly inside Onboarding/Settings only when the user enables daily notifications, with at most one notification per calendar day.</p>
        <p>WallpaperManager uses FLAG_LOCK, FLAG_SYSTEM, or both, catching device/OEM rejections (SecurityException / IOException / unsupported lock wallpaper) with a clear user-facing message.</p>
      </div>
    </div>
  );
}
