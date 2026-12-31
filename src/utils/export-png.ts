export function exportChartCardAsPng(options: {
  filename: string;
  title: string;
  subtitle: string;
  anonymized: boolean;
  themeBg: string;
  themeSurface: string;
  themeInk: string;
  themeMuted: string;
  themeAccent: string;
  rows: Array<{ label: string; value: string }>;
  footerNote: string;
}) {
  const width = 1200;
  const rowHeight = 56;
  const height = 270 + options.rows.length * rowHeight + 70;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.fillStyle = options.themeBg;
  ctx.fillRect(0, 0, width, height);

  ctx.strokeStyle = options.themeAccent;
  ctx.lineWidth = 2;
  ctx.strokeRect(36, 36, width - 72, height - 72);

  ctx.fillStyle = options.themeAccent;
  ctx.font = '600 18px Georgia, serif';
  ctx.fillText('MINH KÍNH · ĐÔNG TÂY HUYỀN HỌC', 72, 86);

  ctx.fillStyle = options.themeInk;
  ctx.font = '700 40px Georgia, serif';
  ctx.fillText(options.title, 72, 140);

  ctx.fillStyle = options.themeMuted;
  ctx.font = '400 20px sans-serif';
  ctx.fillText(
    options.anonymized ? 'Chế độ Ẩn danh (Đã che thông tin định danh cá nhân)' : options.subtitle,
    72,
    178,
  );

  ctx.strokeStyle = options.themeMuted;
  ctx.globalAlpha = 0.25;
  ctx.beginPath();
  ctx.moveTo(72, 206);
  ctx.lineTo(width - 72, 206);
  ctx.stroke();
  ctx.globalAlpha = 1;

  let y = 248;
  for (const row of options.rows) {
    ctx.fillStyle = options.themeSurface;
    ctx.fillRect(72, y - 30, width - 144, 44);

    ctx.fillStyle = options.themeMuted;
    ctx.font = '600 17px sans-serif';
    ctx.fillText(row.label, 92, y - 2);

    ctx.fillStyle = options.themeInk;
    ctx.font = '500 18px sans-serif';
    ctx.fillText(row.value.slice(0, 82), 360, y - 2);
    y += rowHeight;
  }

  ctx.fillStyle = options.themeMuted;
  ctx.font = 'italic 15px sans-serif';
  ctx.fillText(options.footerNote, 72, height - 56);

  const link = document.createElement('a');
  link.download = `${options.filename}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}

export function downloadSvgString(svgMarkup: string, filename: string): void {
  const blob = new Blob([svgMarkup], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.download = filename.endsWith('.svg') ? filename : `${filename}.svg`;
  link.href = url;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function exportSvgStringAsPng(
  svgMarkup: string,
  filename: string,
  width: number,
  height: number,
  scale = 2,
  bgColor = '#FFFFFF',
): Promise<void> {
  const svgBlob = new Blob([svgMarkup], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(svgBlob);

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = (err) => reject(err);
      image.src = url;
    });

    const canvas = document.createElement('canvas');
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.scale(scale, scale);
    ctx.drawImage(img, 0, 0, width, height);

    const pngUrl = canvas.toDataURL('image/png');
    const link = document.createElement('a');
    link.download = filename.endsWith('.png') ? filename : `${filename}.png`;
    link.href = pngUrl;
    link.click();
  } finally {
    URL.revokeObjectURL(url);
  }
}
