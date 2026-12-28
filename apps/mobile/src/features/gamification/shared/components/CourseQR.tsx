import { memo } from 'react';
import Svg, { Path, Rect } from 'react-native-svg';

// Use the workspace-locked QR encoder without its terminal renderer.
const Encoder = require('qrcode-terminal/vendor/QRCode') as new (version: number, level: number) => {
  addData(value: string): void;
  make(): void;
  modules: boolean[][];
};

export const CourseQR = memo(function CourseQR({ url, size }: { url: string; size: number }) {
  const qr = new Encoder(-1, 0); // automatic version, medium error correction
  qr.addData(url);
  qr.make();
  const side = qr.modules.length + 8;
  const d = qr.modules.map((row, y) => row.map((dark, x) =>
    dark ? `M${x + 4} ${y + 4}h1v1h-1z` : '').join('')).join('');
  return <Svg width={size} height={size} viewBox={`0 0 ${side} ${side}`}>
    <Rect width={side} height={side} fill="#fff" />
    <Path d={d} fill="#102c32" />
  </Svg>;
});
