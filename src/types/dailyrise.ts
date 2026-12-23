export type Interest =
  | 'Student'
  | 'Gym'
  | 'Job/Career'
  | 'Developer'
  | 'Doctor'
  | 'Engineer'
  | 'Gamer'
  | 'Actor'
  | 'YouTuber/Creator'
  | 'Senior';

export type ImageStyle =
  | 'city'
  | 'nature'
  | 'aesthetic'
  | 'gym_sports'
  | 'tech'
  | 'ai'
  | 'minimal_dark';

export type WallpaperTarget = 'lock' | 'home' | 'both';

export type BackgroundSourceMode = 'hybrid' | 'procedural';

export interface Quote {
  id: string;
  text: string;
  highlightWords: string[];
  author: string | null;
  interests: Interest[];
}

export interface StyleOption {
  id: ImageStyle;
  label: string;
  description: string;
  accent: string;
  assetPath: string | null;
  gradient: [string, string, string];
}

export interface UserPreferences {
  onboardingComplete: boolean;
  interests: Interest[];
  imageStyles: ImageStyle[];
  wallpaperTarget: WallpaperTarget;
  dailyTime: string; // "HH:mm"
  notificationsEnabled: boolean;
  dailyPaused: boolean;
  backgroundMode: BackgroundSourceMode;
  customBackgrounds: Partial<Record<ImageStyle, string>>;
}

export interface DailyState {
  currentQuoteId: string | null;
  currentStyle: ImageStyle;
  currentInterest: Interest | null;
  shownQuoteIds: string[];
  favoriteQuoteIds: string[];
  interestCursor: number;
  styleCursor: number;
  lastUpdatedDate: string | null; // YYYY-MM-DD
  lastNotificationDate: string | null; // YYYY-MM-DD
  appliedCount: number;
  lastAppliedAt: string | null;
  lastAppliedTarget: WallpaperTarget | null;
}

export const ALL_INTERESTS: Interest[] = [
  'Student',
  'Gym',
  'Job/Career',
  'Developer',
  'Doctor',
  'Engineer',
  'Gamer',
  'Actor',
  'YouTuber/Creator',
  'Senior',
];

export const INTEREST_DESCRIPTIONS: Record<Interest, string> = {
  Student: 'Focus, memory, steady study',
  Gym: 'Strength, form, consistency',
  'Job/Career': 'Craft, calm leadership, clarity',
  Developer: 'Simple code, patience, shipping',
  Doctor: 'Compassion, presence, rest',
  Engineer: 'Precision, margins, systems',
  Gamer: 'Timing, composure, growth',
  Actor: 'Truth, stillness, courage',
  'YouTuber/Creator': 'Consistency, voice, value',
  Senior: 'Wisdom, gentle pace, gratitude',
};

export const STYLE_OPTIONS: StyleOption[] = [
  {
    id: 'city',
    label: 'City',
    description: 'Blue-hour skyline and amber light',
    accent: '#F0B35B',
    assetPath: '/backgrounds/city/default.jpg',
    gradient: ['#0C111B', '#182436', '#2B231D'],
  },
  {
    id: 'nature',
    label: 'Nature',
    description: 'Misty ridges and quiet dawn horizon',
    accent: '#E6A874',
    assetPath: '/backgrounds/nature/default.jpg',
    gradient: ['#0D1318', '#1C2830', '#2D211B'],
  },
  {
    id: 'aesthetic',
    label: 'Aesthetic',
    description: 'Sculpted stone, shadows, warm rim',
    accent: '#E8BE84',
    assetPath: '/backgrounds/aesthetic/default.jpg',
    gradient: ['#0A0C10', '#1A1F28', '#2A231E'],
  },
  {
    id: 'gym_sports',
    label: 'Gym/Sports',
    description: 'Brutalist concrete and morning beam',
    accent: '#EDAE5E',
    assetPath: '/backgrounds/gym_sports/default.jpg',
    gradient: ['#0E0D0C', '#221E1A', '#31251B'],
  },
  {
    id: 'tech',
    label: 'Tech',
    description: 'Anodized louvers and clean geometry',
    accent: '#8FBCE6',
    assetPath: '/backgrounds/tech/default.jpg',
    gradient: ['#0A0E14', '#16202C', '#223040'],
  },
  {
    id: 'ai',
    label: 'AI',
    description: 'Obsidian glass curves and soft refraction',
    accent: '#E8A855',
    assetPath: '/backgrounds/ai/default.jpg',
    gradient: ['#0C0E14', '#1A1E29', '#2A2118'],
  },
  {
    id: 'minimal_dark',
    label: 'Minimal Dark',
    description: 'Procedural matte gradient & arcs',
    accent: '#E8A855',
    assetPath: null,
    gradient: ['#090B0E', '#141820', '#1E1A16'],
  },
];

export const STYLE_MAP: Record<ImageStyle, StyleOption> = STYLE_OPTIONS.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<ImageStyle, StyleOption>
);

export const DEFAULT_PREFERENCES: UserPreferences = {
  onboardingComplete: false,
  interests: ['Student', 'Developer', 'Gym'],
  imageStyles: ['nature', 'city', 'minimal_dark'],
  wallpaperTarget: 'lock',
  dailyTime: '07:00',
  notificationsEnabled: false,
  dailyPaused: false,
  backgroundMode: 'hybrid',
  customBackgrounds: {},
};

export const DEFAULT_DAILY_STATE: DailyState = {
  currentQuoteId: null,
  currentStyle: 'nature',
  currentInterest: null,
  shownQuoteIds: [],
  favoriteQuoteIds: [],
  interestCursor: 0,
  styleCursor: 0,
  lastUpdatedDate: null,
  lastNotificationDate: null,
  appliedCount: 0,
  lastAppliedAt: null,
  lastAppliedTarget: null,
};

export function targetLabel(target: WallpaperTarget): string {
  if (target === 'lock') return 'Lock screen';
  if (target === 'home') return 'Home screen';
  return 'Both screens';
}

export function formatTime12h(hhmm: string): string {
  const [hStr, mStr] = hhmm.split(':');
  const h = Number.parseInt(hStr ?? '7', 10);
  const m = Number.parseInt(mStr ?? '0', 10);
  const period = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${String(m).padStart(2, '0')} ${period}`;
}
