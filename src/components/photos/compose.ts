export type Format = 'mobile' | 'desktop';
export type Choice = Format | 'both';
export type Mark = 'classic' | 'script' | 'minimal' | 'logo' | 'existing';
export type Crop = { x: number; y: number; zoom: number; side: 'left' | 'right' };
export const centered = (): Crop => ({ x: .5, y: .5, zoom: 1, side: 'right' });
export const targets = {
  mobile: { width: 1440, height: 3200, label: 'Mobitel 2K' },
  desktop: { width: 3840, height: 2160, label: 'Računalo 4K' },
} as const;

export function availableFormats(image: HTMLImageElement): Choice | null {
  const fits = ({width,height}: typeof targets[Format]) => image.naturalWidth >= width && image.naturalHeight >= height;
  const desktop = fits(targets.desktop);
  const mobile = fits(targets.mobile);
  return desktop && mobile ? 'both' : desktop ? 'desktop' : mobile ? 'mobile' : null;
}

export function frameBox(image: HTMLImageElement, format: Format, zoom: number) {
  const { naturalWidth: w, naturalHeight: h } = image;
  const {width, height, label} = targets[format];
  const nativeZoom = Math.min(w / width, h / height);
  if (nativeZoom < 1) throw Error(`${label} traži najmanje ${width} × ${height} px.`);
  // Limit zoom to a native pixel per output pixel. The export always keeps its target dimensions.
  const maxZoom = Math.floor(nativeZoom * 100) / 100;
  const ratio = Math.max(1, Math.min(zoom, maxZoom)) / nativeZoom;
  return { width, height, maxZoom, imageWidth: w * ratio, imageHeight: h * ratio };
}

// The selector, preview and download all address the same part of the source image.
export function cropRect(image: HTMLImageElement, format: Format, crop: Crop) {
  const box = frameBox(image, format, crop.zoom);
  const width = Math.min(1, box.width / box.imageWidth);
  const height = Math.min(1, box.height / box.imageHeight);
  return {
    x: (1 - width) * Math.max(0, Math.min(1, crop.x)),
    y: (1 - height) * Math.max(0, Math.min(1, crop.y)),
    width, height,
  };
}

export async function decodeImage(file: File, logo: boolean) {
  if (!['image/jpeg','image/webp','image/png'].includes(file.type)) {
    throw Error('Odaberi JPG, PNG ili WebP. Za HEIC i RAW prvo izvezi fotografiju kao JPG.');
  }
  if (file.size > (logo ? 5 : 45) * 1_000_000) {
    throw Error(logo ? 'Odaberi logo do 5 MB.' : 'Odaberi fotografiju do 45 MB.');
  }
  const image = new Image();
  const url = URL.createObjectURL(file);
  try {
    image.src = url;
    await image.decode().catch(() => { throw Error('Slika se ne može otvoriti. Odaberi drugu datoteku.'); });
    if (logo) {
      // Reject fully transparent exports before stamping them onto both views.
      const probe = document.createElement('canvas');
      probe.width = probe.height = 96;
      const ctx = probe.getContext('2d');
      if (!ctx) throw Error('Preglednik ne može pripremiti logo.');
      ctx.drawImage(image, 0, 0, 96, 96);
      if (!ctx.getImageData(0, 0, 96, 96).data.some((a, i) => i % 4 === 3 && a > 30)) {
        throw Error('Logo je proziran. Odaberi datoteku s vidljivim potpisom.');
      }
    } else if (!availableFormats(image)) {
      throw Error(`Fotografija ima ${image.naturalWidth} × ${image.naturalHeight} px. Odaberi veću fotografiju za mobitel (najmanje 1440 × 3200 px) ili računalo (najmanje 3840 × 2160 px).`);
    }
    return image;
  } finally {
    URL.revokeObjectURL(url);
  }
}

// A fresh canvas for each export flattens the signature and omits the camera's EXIF metadata.
export function renderFrame(canvas: HTMLCanvasElement, image: HTMLImageElement, logo: HTMLImageElement | null,
  author: string, format: Format, crop: Crop, preview = false, mark: Mark = 'logo') {
  const source = cropRect(image, format, crop);
  const { width, height } = targets[format];
  // Render the same crop in a smaller preview so dragging does not reallocate a 4K canvas.
  const w = preview ? width / 2 : width;
  const h = preview ? height / 2 : height;
  if (canvas.width !== w) canvas.width = w;
  if (canvas.height !== h) canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw Error('Nije moguće prikazati kadar u ovom pregledniku.');
  ctx.shadowColor = 'transparent';
  ctx.imageSmoothingQuality = 'high';
  ctx.fillStyle = '#142724';
  ctx.fillRect(0, 0, w, h);
  const { naturalWidth, naturalHeight } = image;
  ctx.drawImage(image, source.x * naturalWidth, source.y * naturalHeight,
    source.width * naturalWidth, source.height * naturalHeight, 0, 0, w, h);
  if (mark === 'existing') return;

  const mobile = format === 'mobile';
  const right = crop.side === 'right';
  const edge = w * (mobile ? .106 : .062);
  const anchor = right ? w - edge : edge;
  const font = w * (mobile ? .029 : .015) * 1.2;
  const name = author.trim().normalize('NFC');
  ctx.textAlign = crop.side;
  ctx.letterSpacing = '0px';
  ctx.fillStyle = 'white';
  ctx.shadowColor = 'rgba(0,0,0,.9)';
  ctx.shadowOffsetY = font * .06;

  if (mark !== 'logo') {
    // Both the preview and the exported wallpaper use the same baseline.
    const baseline = h * .96;
    const limit = w * (mobile ? .48 : .28);
    ctx.textBaseline = 'alphabetic';
    ctx.shadowBlur = font * .16;
    if (mark === 'script') {
      ctx.font = `italic ${font * 1.32}px "Snell Roundhand", "Segoe Script", "Apple Chancery", "URW Chancery L", Georgia, serif`;
    } else if (mark === 'classic') {
      ctx.font = `${font}px Georgia, "Times New Roman", serif`;
    } else {
      ctx.font = `600 ${font * .72}px Arial, sans-serif`;
      ctx.letterSpacing = `${font * .72 * .12}px`;
    }
    ctx.fillText('© ' + (mark === 'minimal' ? name.toLocaleUpperCase('hr') : name), anchor, baseline, limit);
    return;
  }

  if (!logo) return;
  const limit = w * (mobile ? .31 : .165);
  const scale = Math.min(limit / logo.naturalWidth, h * (mobile ? .062 : .088) / logo.naturalHeight);
  const lw = logo.naturalWidth * scale;
  const lh = logo.naturalHeight * scale;
  const bottom = h * (mobile ? .933 : .915);
  ctx.shadowBlur = font * .4;
  ctx.drawImage(logo, right ? anchor - lw : anchor, bottom - lh, lw, lh);
  ctx.font = 'bold ' + font + 'px Arial, sans-serif';
  ctx.textBaseline = 'top';
  ctx.fillText('© ' + name, anchor, bottom + font * .38, limit * 1.22);
}

export async function makeWallpapers(image: HTMLImageElement, logo: HTMLImageElement | null, author: string,
  crops: Record<Format, Crop>, choice: Choice, mark: Mark | Record<Format, Mark> = 'logo') {
  if (!author.trim()) throw Error('Za potpis trebamo tvoje ime.');
  async function encode(format: Format) {
    if (choice !== 'both' && choice !== format) return null;
    const style = typeof mark === 'string' ? mark : mark[format];
    if (!style || (style === 'logo' && (!logo?.naturalWidth || !logo.naturalHeight))) {
      throw Error('Dodaj svoj logo ili odaberi drugi potpis.');
    }
    const canvas = document.createElement('canvas');
    try {
      renderFrame(canvas, image, logo, author, format, crops[format], false, style);
      for (const quality of [.94, .88, .81, .74, .66, .55]) {
        const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/jpeg', quality));
        if (blob?.type === 'image/jpeg' && blob.size > 0 && blob.size <= 1_350_000) return blob;
      }
      throw Error(`Potpisana fotografija za ${format === 'mobile' ? 'mobitel' : 'računalo'} prevelika je za slanje. Pokušaj s drugim kadrom ili drugom fotografijom.`);
    } finally {
      canvas.width = canvas.height = 0;
    }
  }
  // Serialize full-resolution canvases to keep peak memory down on mobile.
  return {mobile: await encode('mobile'), desktop: await encode('desktop')};
}
