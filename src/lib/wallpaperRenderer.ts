import {
  BackgroundSourceMode,
  ImageStyle,
  Quote,
  STYLE_MAP,
} from '../types/dailyrise';

export interface RenderWallpaperOptions {
  quote: Quote;
  style: ImageStyle;
  backgroundMode: BackgroundSourceMode;
  customImageUrl?: string | null;
  width?: number;
  height?: number;
  showClockMock?: boolean;
  showSafeZones?: boolean;
  target?: 'lock' | 'home' | 'both';
}

const imageCache = new Map<string, HTMLImageElement>();

function loadImage(src: string): Promise<HTMLImageElement | null> {
  const existing = imageCache.get(src);
  if (existing && existing.complete && existing.naturalWidth > 0) {
    return Promise.resolve(existing);
  }
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      imageCache.set(src, img);
      resolve(img);
    };
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function drawCenterCrop(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  w: number,
  h: number
): void {
  const imgRatio = img.naturalWidth / img.naturalHeight;
  const canvasRatio = w / h;
  let drawW = w;
  let drawH = h;
  let offsetX = 0;
  let offsetY = 0;

  if (imgRatio > canvasRatio) {
    drawH = h;
    drawW = h * imgRatio;
    offsetX = (w - drawW) / 2;
  } else {
    drawW = w;
    drawH = w / imgRatio;
    offsetY = (h - drawH) / 2;
  }
  ctx.drawImage(img, offsetX, offsetY, drawW, drawH);
}

/**
 * Generates rich dark gradient + subtle geometric artwork in code for each style.
 * Mirrors the procedural Canvas renderer in the Android Kotlin project.
 */
function drawProceduralBackground(
  ctx: CanvasRenderingContext2D,
  style: ImageStyle,
  w: number,
  h: number
): void {
  const meta = STYLE_MAP[style];
  const [c0, c1, c2] = meta.gradient;

  // Base vertical gradient
  const bgGrad = ctx.createLinearGradient(0, 0, 0, h);
  bgGrad.addColorStop(0, c0);
  bgGrad.addColorStop(0.55, c1);
  bgGrad.addColorStop(1, c2);
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, w, h);

  // Subtle ambient radial glow
  const glow = ctx.createRadialGradient(
    w * 0.5,
    h * (style === 'nature' ? 0.62 : 0.72),
    w * 0.04,
    w * 0.5,
    h * (style === 'nature' ? 0.62 : 0.72),
    w * 0.9
  );
  glow.addColorStop(0, `${meta.accent}24`);
  glow.addColorStop(0.5, `${meta.accent}0C`);
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);

  ctx.save();
  if (style === 'city') {
    // Minimal architectural skyline silhouettes near bottom
    const baseY = h * 0.98;
    const towers = [
      [0.02, 0.09, 0.2],
      [0.12, 0.07, 0.27],
      [0.2, 0.1, 0.17],
      [0.31, 0.08, 0.31],
      [0.41, 0.09, 0.22],
      [0.52, 0.07, 0.29],
      [0.6, 0.11, 0.2],
      [0.72, 0.08, 0.26],
      [0.81, 0.09, 0.18],
      [0.91, 0.09, 0.23],
    ];
    towers.forEach(([xf, wf, hf], idx) => {
      const tx = xf * w;
      const tw = wf * w;
      const th = hf * h;
      ctx.fillStyle = idx % 2 === 0 ? '#070A10' : '#0B1018';
      ctx.fillRect(tx, baseY - th, tw, th + h * 0.05);
      // Warm distant windows
      ctx.fillStyle = 'rgba(240, 179, 91, 0.18)';
      const cols = 3;
      const rows = Math.floor(th / (w * 0.045));
      for (let r = 1; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          if ((r * 7 + c * 13 + idx * 3) % 5 === 0) {
            ctx.fillRect(
              tx + tw * (0.2 + c * 0.26),
              baseY - th + r * (w * 0.036),
              tw * 0.09,
              w * 0.012
            );
          }
        }
      }
    });
  } else if (style === 'nature') {
    // Layered misty mountain ridges
    const drawRidge = (
      offsetY: number,
      amp: number,
      freq: number,
      phase: number,
      color: string
    ) => {
      ctx.beginPath();
      ctx.moveTo(0, h);
      for (let x = 0; x <= w; x += w / 64) {
        const t = x / w;
        const y =
          h * offsetY -
          Math.sin(t * Math.PI * freq + phase) * amp -
          Math.sin(t * Math.PI * freq * 2.1 + phase * 1.7) * (amp * 0.35);
        ctx.lineTo(x, y);
      }
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();
    };
    drawRidge(0.76, h * 0.055, 1.8, 0.4, 'rgba(34, 46, 56, 0.65)');
    drawRidge(0.83, h * 0.045, 2.2, 2.1, 'rgba(21, 29, 36, 0.85)');
    drawRidge(0.91, h * 0.03, 2.8, 4.0, 'rgba(10, 14, 18, 0.96)');
  } else if (style === 'aesthetic') {
    // Sculptural arched lines & warm horizon line
    ctx.strokeStyle = 'rgba(232, 190, 132, 0.14)';
    ctx.lineWidth = Math.max(1.5, w * 0.0022);
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.arc(w * 0.5, h * 0.56, w * (0.28 + i * 0.09), Math.PI, 0);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(w * 0.12, h * 0.56);
    ctx.lineTo(w * 0.88, h * 0.56);
    ctx.strokeStyle = 'rgba(232, 190, 132, 0.10)';
    ctx.stroke();
  } else if (style === 'gym_sports') {
    // Dramatic diagonal light shaft & angled athletic lines
    ctx.beginPath();
    ctx.moveTo(w * 0.65, 0);
    ctx.lineTo(w * 1.05, 0);
    ctx.lineTo(w * 0.35, h);
    ctx.lineTo(0, h * 0.72);
    ctx.closePath();
    const beam = ctx.createLinearGradient(w * 0.85, 0, w * 0.25, h * 0.75);
    beam.addColorStop(0, 'rgba(237, 174, 94, 0.14)');
    beam.addColorStop(1, 'rgba(237, 174, 94, 0.0)');
    ctx.fillStyle = beam;
    ctx.fill();

    ctx.strokeStyle = 'rgba(242, 237, 228, 0.05)';
    ctx.lineWidth = Math.max(1, w * 0.0018);
    for (let i = 0; i < 6; i++) {
      const y = h * (0.72 + i * 0.045);
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y - h * 0.08);
      ctx.stroke();
    }
  } else if (style === 'tech') {
    // Fine architectural grid and precision diagonal louvers
    ctx.strokeStyle = 'rgba(143, 188, 230, 0.07)';
    ctx.lineWidth = Math.max(1, w * 0.0015);
    const step = w * 0.085;
    for (let x = -h; x < w + h; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + h * 0.45, h);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(143, 188, 230, 0.13)';
    ctx.strokeRect(w * 0.08, h * 0.08, w * 0.84, h * 0.84);
  } else if (style === 'ai') {
    // Flowing smooth sine wave ribbons
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      for (let x = 0; x <= w; x += w / 64) {
        const t = x / w;
        const y =
          h * (0.58 + i * 0.045) +
          Math.sin(t * Math.PI * 2 + i * 0.7) * (h * 0.045);
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle =
        i % 2 === 0
          ? 'rgba(232, 168, 85, 0.14)'
          : 'rgba(155, 168, 194, 0.10)';
      ctx.lineWidth = Math.max(1.5, w * 0.003);
      ctx.stroke();
    }
  } else {
    // Minimal Dark: whisper-subtle concentric horizon rings
    ctx.strokeStyle = 'rgba(242, 237, 228, 0.055)';
    ctx.lineWidth = Math.max(1, w * 0.0018);
    for (let i = 1; i <= 5; i++) {
      ctx.beginPath();
      ctx.arc(w * 0.5, h * 0.52, w * (0.18 + i * 0.12), 0, Math.PI * 2);
      ctx.stroke();
    }
    // Delicate top/bottom hairline framing
    ctx.beginPath();
    ctx.moveTo(w * 0.36, h * 0.34);
    ctx.lineTo(w * 0.64, h * 0.34);
    ctx.strokeStyle = 'rgba(232, 168, 85, 0.28)';
    ctx.stroke();
  }
  ctx.restore();
}

interface TextToken {
  text: string;
  highlight: boolean;
}

function tokenizeQuoteWithHighlights(
  text: string,
  highlightWords: string[]
): TextToken[] {
  if (!highlightWords.length) {
    return text.split(/(\s+)/).filter(Boolean).map((t) => ({ text: t, highlight: false }));
  }

  // Mark highlighted character ranges using case-insensitive substring matching
  const mask = new Array<boolean>(text.length).fill(false);
  const lower = text.toLowerCase();

  for (const rawPhrase of highlightWords) {
    const phrase = rawPhrase.trim().toLowerCase();
    if (!phrase) continue;
    let searchFrom = 0;
    while (searchFrom < lower.length) {
      const idx = lower.indexOf(phrase, searchFrom);
      if (idx === -1) break;
      for (let i = idx; i < idx + phrase.length; i++) {
        mask[i] = true;
      }
      searchFrom = idx + phrase.length;
    }
  }

  // Group into word tokens preserving punctuation highlight status cleanly
  const tokens: TextToken[] = [];
  let cursor = 0;
  while (cursor < text.length) {
    if (/\s/.test(text[cursor])) {
      let end = cursor;
      while (end < text.length && /\s/.test(text[end])) end++;
      tokens.push({ text: ' ', highlight: false });
      cursor = end;
    } else {
      let end = cursor;
      while (end < text.length && !/\s/.test(text[end])) end++;
      const word = text.slice(cursor, end);
      let highlightedChars = 0;
      let alphaChars = 0;
      for (let i = cursor; i < end; i++) {
        if (/[a-zA-Z0-9']/.test(text[i])) {
          alphaChars++;
          if (mask[i]) highlightedChars++;
        }
      }
      tokens.push({
        text: word,
        highlight: alphaChars > 0 && highlightedChars >= alphaChars * 0.65,
      });
      cursor = end;
    }
  }
  return tokens;
}

function wrapTokens(
  ctx: CanvasRenderingContext2D,
  tokens: TextToken[],
  maxWidth: number
): TextToken[][] {
  const lines: TextToken[][] = [];
  let current: TextToken[] = [];
  let currentWidth = 0;
  const spaceWidth = ctx.measureText(' ').width;

  for (const token of tokens) {
    if (token.text === ' ') {
      if (current.length > 0) {
        currentWidth += spaceWidth;
        current.push(token);
      }
      continue;
    }
    const wordW = ctx.measureText(token.text).width;
    if (currentWidth + wordW > maxWidth && current.length > 0) {
      // Remove trailing space
      while (current.length > 0 && current[current.length - 1].text === ' ') {
        current.pop();
      }
      lines.push(current);
      current = [token];
      currentWidth = wordW;
    } else {
      current.push(token);
      currentWidth += wordW;
    }
  }
  while (current.length > 0 && current[current.length - 1].text === ' ') {
    current.pop();
  }
  if (current.length > 0) lines.push(current);
  return lines;
}

export async function renderWallpaperToCanvas(
  canvas: HTMLCanvasElement,
  opts: RenderWallpaperOptions
): Promise<void> {
  const w = opts.width ?? 1080;
  const h = opts.height ?? 1920;
  if (canvas.width !== w) canvas.width = w;
  if (canvas.height !== h) canvas.height = h;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const meta = STYLE_MAP[opts.style];
  const candidateSrc =
    opts.backgroundMode === 'hybrid'
      ? opts.customImageUrl || meta.assetPath
      : null;

  let drewPhoto = false;
  if (candidateSrc) {
    const img = await loadImage(candidateSrc);
    if (img) {
      drawCenterCrop(ctx, img, w, h);
      drewPhoto = true;
    }
  }

  if (!drewPhoto) {
    drawProceduralBackground(ctx, opts.style, w, h);
  }

  // Measured dark gradient overlay ensuring crisp WCAG contrast regardless of image brightness
  const overlay = ctx.createLinearGradient(0, 0, 0, h);
  overlay.addColorStop(0, 'rgba(6, 8, 12, 0.72)');
  overlay.addColorStop(0.28, 'rgba(6, 8, 12, 0.56)');
  overlay.addColorStop(0.5, 'rgba(6, 8, 12, 0.76)');
  overlay.addColorStop(0.76, 'rgba(6, 8, 12, 0.62)');
  overlay.addColorStop(1, 'rgba(6, 8, 12, 0.86)');
  ctx.fillStyle = overlay;
  ctx.fillRect(0, 0, w, h);

  // Safe zone geometry:
  // Top 0% - 27% reserved for lock screen clock & date
  // Bottom 80% - 100% reserved for flashlight/camera shortcuts & dock
  const safeTop = h * 0.28;
  const safeBottom = h * 0.78;
  const safeCenterY = (safeTop + safeBottom) / 2;
  const sidePadding = w * 0.1;
  const maxTextWidth = w - sidePadding * 2;

  if (opts.showSafeZones) {
    ctx.save();
    // Shade top clock zone and bottom shortcut zone lightly
    ctx.fillStyle = 'rgba(232, 168, 85, 0.08)';
    ctx.fillRect(0, 0, w, safeTop);
    ctx.fillRect(0, safeBottom, w, h - safeBottom);

    ctx.setLineDash([Math.max(4, w * 0.01), Math.max(4, w * 0.008)]);
    ctx.strokeStyle = 'rgba(232, 168, 85, 0.55)';
    ctx.lineWidth = Math.max(1.5, w * 0.0024);
    ctx.beginPath();
    ctx.moveTo(w * 0.04, safeTop);
    ctx.lineTo(w * 0.96, safeTop);
    ctx.moveTo(w * 0.04, safeBottom);
    ctx.lineTo(w * 0.96, safeBottom);
    ctx.stroke();

    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(242, 237, 228, 0.75)';
    ctx.font = `500 ${Math.round(w * 0.025)}px "DM Sans", system-ui, sans-serif`;
    ctx.textAlign = 'right';
    ctx.fillText('Lock clock zone', w * 0.95, safeTop - h * 0.012);
    ctx.fillText('Bottom shortcuts zone', w * 0.95, safeBottom + h * 0.028);
    ctx.restore();
  }

  // Optional lock-screen clock mockup (never baked into exported image!)
  if (opts.showClockMock) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';

    // Date line
    const now = new Date();
    const dateText = now.toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
    });
    ctx.fillStyle = 'rgba(242, 237, 228, 0.85)';
    ctx.font = `500 ${Math.round(w * 0.036)}px "DM Sans", system-ui, sans-serif`;
    ctx.fillText(dateText, w / 2, h * 0.11);

    // Big clock digits
    const clockText = '07:00';
    ctx.fillStyle = 'rgba(242, 237, 228, 0.92)';
    ctx.font = `600 ${Math.round(w * 0.185)}px "Outfit", system-ui, sans-serif`;
    ctx.fillText(clockText, w / 2, h * 0.215);

    if (opts.target === 'home') {
      // Subtle translucent app icon placeholders at bottom for home-screen preview
      const iconSize = w * 0.115;
      const gap = w * 0.055;
      const totalDockW = iconSize * 4 + gap * 3;
      const startX = (w - totalDockW) / 2;
      const dockY = h * 0.865;
      ctx.fillStyle = 'rgba(242, 237, 228, 0.16)';
      for (let i = 0; i < 4; i++) {
        const ix = startX + i * (iconSize + gap);
        ctx.beginPath();
        ctx.roundRect(ix, dockY, iconSize, iconSize, iconSize * 0.26);
        ctx.fill();
      }
    } else {
      // Lock screen flashlight / camera shortcut rings
      const r = w * 0.056;
      const cy = h * 0.905;
      ctx.fillStyle = 'rgba(11, 13, 17, 0.55)';
      ctx.strokeStyle = 'rgba(242, 237, 228, 0.28)';
      ctx.lineWidth = Math.max(1.5, w * 0.0028);
      for (const cx of [w * 0.145, w * 0.855]) {
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      // Simple flashlight & camera glyphs
      ctx.strokeStyle = 'rgba(242, 237, 228, 0.82)';
      ctx.lineWidth = Math.max(1.5, w * 0.003);
      // Left: minimal lantern bar
      ctx.beginPath();
      ctx.roundRect(w * 0.145 - r * 0.22, cy - r * 0.34, r * 0.44, r * 0.68, r * 0.1);
      ctx.stroke();
      // Right: minimal camera lens
      ctx.beginPath();
      ctx.roundRect(w * 0.855 - r * 0.36, cy - r * 0.24, r * 0.72, r * 0.48, r * 0.1);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(w * 0.855, cy, r * 0.14, 0, Math.PI * 2);
      ctx.stroke();

      // Home gesture pill
      ctx.fillStyle = 'rgba(242, 237, 228, 0.65)';
      ctx.beginPath();
      ctx.roundRect(w * 0.34, h * 0.968, w * 0.32, h * 0.005, 999);
      ctx.fill();
    }
    ctx.restore();
  }

  // Quote typography — dynamically fitted inside safe zone
  const tokens = tokenizeQuoteWithHighlights(
    opts.quote.text,
    opts.quote.highlightWords
  );

  let fontSize = Math.round(w * 0.078);
  const minFontSize = Math.round(w * 0.052);
  let lines: TextToken[][] = [];
  let lineHeight = 0;

  while (fontSize >= minFontSize) {
    ctx.font = `700 ${fontSize}px "Outfit", system-ui, sans-serif`;
    lines = wrapTokens(ctx, tokens, maxTextWidth);
    lineHeight = fontSize * 1.24;
    const totalQuoteH = lines.length * lineHeight;
    if (totalQuoteH <= (safeBottom - safeTop) * 0.74 && lines.length <= 5) {
      break;
    }
    fontSize -= Math.max(2, Math.round(w * 0.004));
  }

  ctx.font = `700 ${fontSize}px "Outfit", system-ui, sans-serif`;
  const authorSpace = opts.quote.author ? fontSize * 1.15 : 0;
  const blockHeight = lines.length * lineHeight + authorSpace;
  const startY = safeCenterY - blockHeight / 2 + fontSize * 0.85;

  // Delicate small hairline above the quote
  ctx.save();
  ctx.fillStyle = meta.accent;
  ctx.fillRect(sidePadding, startY - fontSize * 1.15, w * 0.1, Math.max(2, w * 0.0045));

  // Render quote lines left-aligned with bold highlightWords in accent color
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  const spaceWidth = ctx.measureText(' ').width;

  lines.forEach((line, lineIdx) => {
    let x = sidePadding;
    const y = startY + lineIdx * lineHeight;

    line.forEach((token) => {
      if (token.text === ' ') {
        x += spaceWidth;
        return;
      }
      ctx.fillStyle = token.highlight ? meta.accent : '#F6F2EA';
      ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
      ctx.shadowBlur = w * 0.025;
      ctx.shadowOffsetY = h * 0.002;
      ctx.fillText(token.text, x, y);
      x += ctx.measureText(token.text).width;
    });
  });

  // Author attribution below quote (if provided)
  if (opts.quote.author) {
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;
    ctx.fillStyle = 'rgba(242, 237, 228, 0.74)';
    ctx.font = `500 ${Math.round(w * 0.036)}px "DM Sans", system-ui, sans-serif`;
    const authorY = startY + lines.length * lineHeight + fontSize * 0.35;
    ctx.fillText(`— ${opts.quote.author}`, sidePadding, authorY);
  }
  ctx.restore();
}

export async function exportWallpaperBlob(
  quote: Quote,
  style: ImageStyle,
  backgroundMode: BackgroundSourceMode,
  customImageUrl?: string | null
): Promise<Blob | null> {
  const offscreen = document.createElement('canvas');
  await renderWallpaperToCanvas(offscreen, {
    quote,
    style,
    backgroundMode,
    customImageUrl,
    width: 1080,
    height: 1920,
    showClockMock: false,
    showSafeZones: false,
  });
  return new Promise((resolve) => {
    offscreen.toBlob((blob) => resolve(blob), 'image/png', 0.96);
  });
}
