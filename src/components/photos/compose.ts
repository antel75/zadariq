export type Format = 'mobile' | 'desktop';
export type Choice = Format | 'both';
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
  author: string, format: Format, crop: Crop, preview = false) {
  const { width, height, imageWidth, imageHeight } = frameBox(image, format, crop.zoom);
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
  const sw = Math.min(image.naturalWidth, image.naturalWidth * width / imageWidth);
  const sh = Math.min(image.naturalHeight, image.naturalHeight * height / imageHeight);
  ctx.drawImage(image, (image.naturalWidth - sw) * crop.x, (image.naturalHeight - sh) * crop.y, sw, sh, 0, 0, w, h);
  if (!logo) return;
  const mobile = format === 'mobile';
  const right = crop.side === 'right';
  const limit = w * (mobile ? .31 : .165);
  const scale = Math.min(limit / logo.naturalWidth, h * (mobile ? .062 : .088) / logo.naturalHeight);
  const lw = logo.naturalWidth * scale;
  const lh = logo.naturalHeight * scale;
  const edge = w * (mobile ? .074 : .048);
  const bottom = h * (mobile ? .862 : .906);
  const font = w * (mobile ? .029 : .015);
  const anchor = right ? w - edge : edge;
  ctx.shadowColor = 'rgba(0,0,0,.94)';
  ctx.shadowBlur = font * .4;
  ctx.shadowOffsetY = font * .06;
  ctx.drawImage(logo, right ? anchor - lw : anchor, bottom - lh, lw, lh);
  ctx.font = 'bold ' + font + 'px Arial, sans-serif';
  ctx.textAlign = right ? 'right' : 'left';
  ctx.textBaseline = 'top';
  ctx.fillStyle = 'white';
  ctx.fillText('© ' + author, anchor, bottom + font * .38, limit * 1.22);
}

export async function makeWallpapers(image: HTMLImageElement, logo: HTMLImageElement, author: string,
  crops: Record<Format, Crop>, choice: Choice) {
  if (!logo || !author.trim()) throw Error('Za potpis trebamo tvoj logo i ime.');
  async function encode(format: Format) {
    if (choice !== 'both' && choice !== format) return null;
    const canvas = document.createElement('canvas');
    try {
      renderFrame(canvas, image, logo, author, format, crops[format]);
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
