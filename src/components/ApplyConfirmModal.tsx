import { useEffect, useState } from 'react';
import { Download, Lock, Layers, Smartphone, X } from 'lucide-react';
import {
  BackgroundSourceMode,
  ImageStyle,
  Quote,
  STYLE_MAP,
  WallpaperTarget,
  targetLabel,
} from '../types/dailyrise';
import { WallpaperCanvas } from './WallpaperCanvas';

interface ApplyConfirmModalProps {
  open: boolean;
  quote: Quote;
  style: ImageStyle;
  backgroundMode: BackgroundSourceMode;
  customImageUrl?: string | null;
  defaultTarget: WallpaperTarget;
  onClose: () => void;
  onConfirmApply: (target: WallpaperTarget, downloadPng: boolean) => Promise<void>;
}

export function ApplyConfirmModal({
  open,
  quote,
  style,
  backgroundMode,
  customImageUrl,
  defaultTarget,
  onClose,
  onConfirmApply,
}: ApplyConfirmModalProps) {
  const [selectedTarget, setSelectedTarget] = useState<WallpaperTarget>(defaultTarget);
  const [applying, setApplying] = useState(false);

  useEffect(() => {
    setSelectedTarget(defaultTarget);
  }, [defaultTarget, open]);

  if (!open) return null;

  const handleConfirm = async (downloadPng: boolean) => {
    setApplying(true);
    try {
      await onConfirmApply(selectedTarget, downloadPng);
    } finally {
      setApplying(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="apply-modal-title"
    >
      <div className="w-full max-w-lg rounded-3xl bg-[#13161C] border border-[#F2EDE4]/10 p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="apply-modal-title" className="font-display text-xl font-bold text-[#F2EDE4]">
              Confirm wallpaper update
            </h2>
            <p className="text-xs text-[#98A0AD] mt-1">
              {STYLE_MAP[style].label} style · 1080 × 1920 PNG · Safe zones verified
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="w-9 h-9 rounded-full flex items-center justify-center text-[#98A0AD] hover:text-[#F2EDE4] hover:bg-[#1B1F27] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="mt-5 flex flex-col sm:flex-row gap-5 items-center">
          <div className="w-[160px] aspect-[9/16] rounded-2xl overflow-hidden shrink-0 border border-[#F2EDE4]/10">
            <WallpaperCanvas
              quote={quote}
              style={style}
              backgroundMode={backgroundMode}
              customImageUrl={customImageUrl}
              showClockMock={true}
              target={selectedTarget}
            />
          </div>

          <div className="flex-1 w-full">
            <div className="text-xs text-[#98A0AD] mb-2">Apply to</div>
            <div className="space-y-2">
              {(
                [
                  { id: 'lock' as WallpaperTarget, label: 'Lock screen', icon: Lock },
                  { id: 'home' as WallpaperTarget, label: 'Home screen', icon: Smartphone },
                  { id: 'both' as WallpaperTarget, label: 'Both screens', icon: Layers },
                ]
              ).map(({ id, label, icon: Icon }) => {
                const active = selectedTarget === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setSelectedTarget(id)}
                    className={`w-full px-3.5 py-2.5 rounded-xl border flex items-center gap-3 text-sm transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#1D1B17] border-[#E8A855]/80 text-[#F2EDE4]'
                        : 'bg-[#0B0D11] border-[#F2EDE4]/8 text-[#98A0AD] hover:text-[#F2EDE4]'
                    }`}
                  >
                    <Icon className={`w-4 h-4 ${active ? 'text-[#E8A855]' : ''}`} />
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>

            <p className="mt-4 text-[11px] leading-relaxed text-[#98A0AD]">
              In this web preview, applying updates your DailyRise preview history and can save the exact 1080×1920 image. On Android, WallpaperManager applies directly with FLAG_LOCK / FLAG_SYSTEM.
            </p>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl text-sm text-[#98A0AD] hover:text-[#F2EDE4] transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={applying}
            onClick={() => void handleConfirm(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#1B1F27] hover:bg-[#252A35] border border-[#F2EDE4]/10 text-sm font-medium text-[#F2EDE4] transition-colors cursor-pointer disabled:opacity-50"
          >
            <Download className="w-4 h-4" />
            Save PNG
          </button>
          <button
            type="button"
            disabled={applying}
            onClick={() => void handleConfirm(false)}
            className="px-5 py-2.5 rounded-xl bg-[#E8A855] hover:bg-[#F0BA73] text-[#0B0D11] text-sm font-semibold transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap"
          >
            Apply to {targetLabel(selectedTarget)}
          </button>
        </div>
      </div>
    </div>
  );
}
