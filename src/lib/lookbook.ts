import { PlacedFurniture, RoomDimensions, WallColors } from '@/types/studio';
import { floorArea } from './roomLayout';
import { getFinish } from './finishes';
import QRCode from 'qrcode';

export interface LookbookEntry {
  name: string;
  finishLabel: string | null;
  price: number;
  image: string | null;
}

export interface LookbookParams {
  /** Captured hero render of the room (PNG data URL). */
  hero: string;
  title: string;
  room: RoomDimensions;
  wallColors: WallColors;
  flooringColor: string;
  rugColors: string[];
  furniture: PlacedFurniture[];
  entries: LookbookEntry[];
  /** Public share link — renders a QR code on the card when present. */
  shareUrl?: string | null;
}

const IVORY = '#f7f3ec';
const INK = '#2b2620';
const MUTED = '#8a8074';

/** "15 × 20 ft · 300 sq ft" subtitle for the card. */
export function lookbookDimensionsLabel(room: RoomDimensions): string {
  const area = floorArea(room);
  const dims = `${Math.round(room.width)} × ${Math.round(room.depth)} ft`;
  return area ? `${dims} · ${area.toLocaleString('en-US')} sq ft` : dims;
}

/** Derived material palette: walls, floor, rug colours and furniture finishes. */
export function deriveScenePalette(
  wallColors: WallColors,
  flooringColor: string,
  rugColors: string[],
  furniture: PlacedFurniture[],
  max = 8,
): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  const push = (c?: string | null) => {
    if (!c) return;
    const key = c.trim().toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    out.push(c.trim());
  };
  Object.values(wallColors).forEach(push);
  push(flooringColor);
  rugColors.forEach(push);
  furniture.forEach((f) => push(getFinish(f.finish)?.color));
  return out.slice(0, max);
}

/** Loads an image for canvas drawing; resolves null when it cannot load (keeps the canvas clean of taint). */
function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function drawCover(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
) {
  const scale = Math.max(w / img.width, h / img.height);
  const iw = img.width * scale;
  const ih = img.height * scale;
  ctx.drawImage(img, x + (w - iw) / 2, y + (h - ih) / 2, iw, ih);
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/**
 * Composites an editorial lookbook card: hero render on top, room title,
 * dimensions and palette swatches in the middle, itemized product grid at the
 * bottom with a QR code linking to the shared design. Returns a PNG data URL.
 */
export async function buildLookbookCard(params: LookbookParams): Promise<string> {
  const W = 1200;
  const H = 1600;
  const PAD = 64;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');

  // Card background
  ctx.fillStyle = IVORY;
  ctx.fillRect(0, 0, W, H);

  // Hero render, 3:2 crop with a soft shadow frame
  ctx.save();
  ctx.shadowColor = 'rgba(43, 38, 32, 0.18)';
  ctx.shadowBlur = 28;
  ctx.shadowOffsetY = 10;
  roundRect(ctx, PAD, PAD, W - PAD * 2, 760, 24);
  ctx.fillStyle = '#ddd5c8';
  ctx.fill();
  ctx.restore();
  ctx.save();
  roundRect(ctx, PAD, PAD, W - PAD * 2, 760, 24);
  ctx.clip();
  const hero = await loadImage(params.hero);
  if (hero) drawCover(ctx, hero, PAD, PAD, W - PAD * 2, 760);
  ctx.restore();

  // Title block
  let y = PAD + 760 + 72;
  ctx.fillStyle = INK;
  ctx.font = '600 52px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  ctx.fillText(params.title, PAD, y + 40);
  ctx.fillStyle = MUTED;
  ctx.font = '26px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  ctx.fillText(lookbookDimensionsLabel(params.room), PAD, y + 84);

  // Palette swatches
  const palette = deriveScenePalette(params.wallColors, params.flooringColor, params.rugColors, params.furniture);
  const swY = y + 118;
  palette.forEach((c, i) => {
    ctx.beginPath();
    ctx.arc(PAD + 22 + i * 52, swY, 20, 0, Math.PI * 2);
    ctx.fillStyle = c;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(43, 38, 32, 0.12)';
    ctx.stroke();
  });

  // Itemized grid
  y = swY + 44;
  const MAX_ITEMS = 8;
  const shown = params.entries.slice(0, MAX_ITEMS);
  const rowH = 76;
  const colW = (W - PAD * 2) / 2;
  for (let i = 0; i < shown.length; i++) {
    const e = shown[i];
    const col = i % 2;
    const row = Math.floor(i / 2);
    const x = PAD + col * colW;
    const ry = y + row * rowH;
    // thumbnail
    ctx.save();
    roundRect(ctx, x, ry, 56, 56, 12);
    ctx.fillStyle = '#e9e2d5';
    ctx.fill();
    ctx.clip();
    if (e.image) {
      const img = await loadImage(e.image);
      if (img) drawCover(ctx, img, x, ry, 56, 56);
    }
    ctx.restore();
    // text
    ctx.fillStyle = INK;
    ctx.font = '500 21px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.fillText(e.name, x + 72, ry + 24, colW - 180);
    ctx.fillStyle = MUTED;
    ctx.font = '17px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.fillText(e.finishLabel ?? 'Standard finish', x + 72, ry + 48, colW - 180);
    ctx.fillStyle = INK;
    ctx.font = '600 20px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.fillText(`$${Math.round(e.price).toLocaleString('en-US')}`, x + colW - 100, ry + 34, 100);
  }
  if (params.entries.length > MAX_ITEMS) {
    ctx.fillStyle = MUTED;
    ctx.font = '19px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.fillText(`+ ${params.entries.length - MAX_ITEMS} more pieces`, PAD, y + Math.ceil(shown.length / 2) * rowH + 10);
  }

  // Footer: QR to the shared design + wordmark
  const footY = H - PAD - 20;
  ctx.fillStyle = MUTED;
  ctx.font = '500 22px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  ctx.fillText('Roomly · 3D Room Studio', PAD, footY);
  if (params.shareUrl) {
    const qr = await QRCode.toDataURL(params.shareUrl, { margin: 1, width: 200 });
    const img = await loadImage(qr);
    if (img) ctx.drawImage(img, W - PAD - 130, footY - 130, 130, 130);
    ctx.fillStyle = MUTED;
    ctx.font = '16px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.fillText('Scan to open in 3D', W - PAD - 130, footY + 4);
  }

  return canvas.toDataURL('image/png');
}
