import { useEffect, useRef } from 'react';
import {
  BackgroundSourceMode,
  ImageStyle,
  Quote,
  WallpaperTarget,
} from '../types/dailyrise';
import { renderWallpaperToCanvas } from '../lib/wallpaperRenderer';

interface WallpaperCanvasProps {
  quote: Quote;
  style: ImageStyle;
  backgroundMode: BackgroundSourceMode;
  customImageUrl?: string | null;
  showClockMock?: boolean;
  showSafeZones?: boolean;
  target?: WallpaperTarget;
  resolution?: 'preview' | 'hd';
  className?: string;
}

export function WallpaperCanvas({
  quote,
  style,
  backgroundMode,
  customImageUrl = null,
  showClockMock = false,
  showSafeZones = false,
  target = 'lock',
  resolution = 'preview',
  className = '',
}: WallpaperCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    let active = true;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const w = resolution === 'hd' ? 1080 : 540;
    const h = resolution === 'hd' ? 1920 : 960;

    const run = async () => {
      if (document.fonts && document.fonts.ready) {
        try {
          await document.fonts.ready;
        } catch {
          // Proceed with system fonts if offline
        }
      }
      if (!active || !canvasRef.current) return;
      await renderWallpaperToCanvas(canvasRef.current, {
        quote,
        style,
        backgroundMode,
        customImageUrl,
        width: w,
        height: h,
        showClockMock,
        showSafeZones,
        target,
      });
    };

    void run();

    return () => {
      active = false;
    };
  }, [quote, style, backgroundMode, customImageUrl, showClockMock, showSafeZones, target, resolution]);

  return (
    <canvas
      ref={canvasRef}
      width={resolution === 'hd' ? 1080 : 540}
      height={resolution === 'hd' ? 1920 : 960}
      className={`block w-full h-full object-cover ${className}`}
      aria-label={`DailyRise wallpaper preview: ${quote.text}`}
    />
  );
}
