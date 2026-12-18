export type Format = 'mobile' | 'desktop';
export type Crop = { x: number; y: number; zoom: number; side: 'left' | 'right' };
export const centered = (): Crop => ({ x: .5, y: .5, zoom: 1, side: 'right' });

export function frameBox(image: HTMLImageElement, format: Format, zoom: number) {
  const { naturalWidth: w, naturalHeight: h } = image;
  const [tw, th] = format === 'mobile' ? [1080, 2340] : [1920, 1080];
  const scale = Math.min(1, w / tw / zoom, h / th / zoom);
  const width = Math.max(1, Math.floor(tw * scale));
  const height = Math.max(1, Math.floor(th * scale));
  const ratio = Math.max(width / w, height / h) * zoom;
  return { width, height, imageWidth: w * ratio, imageHeight: h * ratio };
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
    } else if (Math.min(image.naturalWidth, image.naturalHeight) < 300) {
      throw Error('Odaberi veću fotografiju. Kraća stranica treba imati barem 300 piksela.');
    }
    return image;
  } finally {
    URL.revokeObjectURL(url);
  }
}

// A fresh canvas for each export flattens the signature and omits the camera's EXIF metadata.
export function renderFrame(canvas: HTMLCanvasElement, image: HTMLImageElement, logo: HTMLImageElement | null,
  author: string, format: Format, crop: Crop) {
  const {width:w, height:h, imageWidth, imageHeight} = frameBox(image, format, crop.zoom);
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw Error('Nije moguće prikazati kadar u ovom pregledniku.');
  ctx.imageSmoothingQuality = 'high';
  ctx.fillStyle = '#142724';
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(image, (w - imageWidth) * crop.x, (h - imageHeight) * crop.y, imageWidth, imageHeight);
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

export async function makeSignedPair(image: HTMLImageElement, logo: HTMLImageElement, author: string,
  crops: Record<Format, Crop>) {
  async function encode(format: Format) {
    const canvas = document.createElement('canvas');
    try {
      renderFrame(canvas, image, logo, author, format, crops[format]);
      for (const quality of [.94, .88, .81, .74, .66, .55]) {
        const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/jpeg', quality));
        if (blob?.type === 'image/jpeg' && blob.size > 0 && blob.size <= 1_350_000) return blob;
      }
      throw Error('Fotografija je prevelika za slanje. Pokušaj s manjom verzijom.');
    } finally {
      canvas.width = canvas.height = 0;
    }
  }
  // Serialize full-resolution canvases to keep peak memory down on mobile.
  return {mobile: await encode('mobile'), desktop: await encode('desktop')};
}
