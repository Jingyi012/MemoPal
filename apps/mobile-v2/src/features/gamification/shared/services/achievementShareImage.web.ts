import * as Clipboard from 'expo-clipboard';
import { resolveMediaUrl } from '@/utils/mediaUrl';
import { achievementShareTheme } from '../achievementShareTheme';
import type { AchievementImageOptions } from './achievementShareImage.types';

export async function shareAchievementText(title: string, message: string) {
  if (typeof navigator.share === 'function') {
    try {
      await navigator.share({ title, text: message });
      return false;
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') return false;
    }
  }
  if (!await Clipboard.setStringAsync(message)) throw new Error('Clipboard unavailable');
  return true;
}

function loadImage(source: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.crossOrigin = 'anonymous';
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('Share illustration could not load'));
    image.src = source;
  });
}

export async function exportAchievementImage({ copy, view }: AchievementImageOptions) {
  await document.fonts?.ready;
  const renderedMascot = (view as unknown as HTMLElement).querySelector('img');
  if (!renderedMascot) throw new Error('Share mascot unavailable');
  const [room, mascot] = await Promise.all([
    // The preview's Expo image is already in the browser cache without CORS mode.
    // A unique URL forces the canvas-safe request to reach the API with CORS enabled.
    loadImage(`${resolveMediaUrl('/assets/palace-scenes/cozy-living-room.webp')}?share-export=${Date.now()}`),
    renderedMascot.complete && renderedMascot.naturalWidth
      ? renderedMascot : loadImage(renderedMascot.currentSrc || renderedMascot.src),
  ]);
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1350;
  const pen = canvas.getContext('2d');
  if (!pen) throw new Error('Image rendering unavailable');
  pen.scale(3, 3);

  const gradient = pen.createLinearGradient(0, 0, 360, 450);
  gradient.addColorStop(0, achievementShareTheme.paper);
  gradient.addColorStop(1, achievementShareTheme.gradientEnd);
  pen.fillStyle = gradient;
  pen.fillRect(0, 0, 360, 450);

  const titleFont = achievementShareTheme.text.title.fontFamily ?? 'sans-serif';
  const bodyFont = achievementShareTheme.text.label.fontFamily ?? 'sans-serif';
  const text = (value: string, x: number, y: number, font: string, color: string = achievementShareTheme.ink, align: CanvasTextAlign = 'center') => {
    pen.font = font;
    pen.fillStyle = color;
    pen.textAlign = align;
    pen.fillText(value, x, y, 324);
  };
  pen.drawImage(mascot, 279, 14, 65, 65);
  pen.drawImage(room, 94, 81, 172, 190);
  text(copy.heading, 180, 295, `27px ${titleFont}, sans-serif`);
  const metric = (value: string, label: string, x: number) => {
    text(value, x, 336, `23px ${titleFont}, sans-serif`, achievementShareTheme.action);
    text(label.toUpperCase(), x, 357, `11px ${bodyFont}, sans-serif`, achievementShareTheme.muted);
  };
  metric(copy.ratio, copy.metricLabel, copy.xp === undefined ? 180 : 123);
  if (copy.xp !== undefined) metric(String(copy.xp), 'XP', 237);
  pen.fillStyle = achievementShareTheme.badge;
  pen.beginPath();
  pen.arc(180, 393, 22, 0, Math.PI * 2);
  pen.fill();
  text('★', 180, 402, '28px sans-serif', achievementShareTheme.badgeInk);
  text(copy.madeWith, 180, 434, `12px ${bodyFont}, sans-serif`, achievementShareTheme.badgeInk);

  const link = document.createElement('a');
  link.href = canvas.toDataURL('image/png');
  link.download = 'memopal-achievement.png';
  document.body.appendChild(link);
  link.click();
  link.remove();
  return 'saved' as const;
}
