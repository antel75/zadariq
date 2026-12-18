import { afterEach, describe, expect, it, vi } from 'vitest';
import { centered, cropRect, makeWallpapers, renderFrame, targets } from './compose';

const image = { naturalWidth: 5472, naturalHeight: 3648 } as HTMLImageElement;
const logo = { naturalWidth: 560, naturalHeight: 220 } as HTMLImageElement;
const author = 'Đurđa Šimić';
const crops = { mobile: centered(), desktop: centered() };

function canvasMock() {
  const context = { drawImage: vi.fn(), fillRect: vi.fn(), fillText: vi.fn() };
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(context as unknown as CanvasRenderingContext2D);
  vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation(cb => cb(new Blob(['JPG'], { type: 'image/jpeg' })));
  return context;
}

afterEach(() => vi.restoreAllMocks());

describe('Izrez za pozadinu', () => {
  it('na vodoravnom izvorniku dopušta pomicanje uspravnog kadra od ruba do ruba', () => {
    const left = cropRect(image, 'mobile', { ...centered(), x: -1 });
    const right = cropRect(image, 'mobile', { ...centered(), x: 2 });
    expect(left).toMatchObject({ x: 0, y: 0, height: 1 });
    expect(left.width).toBeCloseTo(.3);
    expect(right.x + right.width).toBeCloseTo(1);
    expect(right.width).toBe(left.width);
  });

  it.each(['mobile', 'desktop'] as const)('okvir na izvorniku, pregled i izvoz se podudaraju · %s', format => {
    const { drawImage } = canvasMock();
    const canvas = document.createElement('canvas');
    const crop = { ...centered(), x: .87, y: .32, zoom: 1.09 };
    const { x, y, width, height } = cropRect(image, format, crop);
    const source = [x * image.naturalWidth, y * image.naturalHeight, width * image.naturalWidth, height * image.naturalHeight];
    expect(source[2] / source[3]).toBeCloseTo(targets[format].width / targets[format].height);
    expect(source[2]).toBeGreaterThanOrEqual(targets[format].width);
    expect(source[3]).toBeGreaterThanOrEqual(targets[format].height);
    for (const preview of [true, false]) {
      renderFrame(canvas, image, null, author, format, crop, preview, 'existing');
      expect(drawImage).toHaveBeenLastCalledWith(image, ...source, 0, 0, canvas.width, canvas.height);
    }
  });
});

describe('Potpis fotografa', () => {
  it.each([
    ['classic', '© Đurđa Šimić', 'Georgia'],
    ['script', '© Đurđa Šimić', 'Snell Roundhand'],
    ['minimal', '© ĐURĐA ŠIMIĆ', 'Arial'],
  ] as const)('zadržava dijakritike i položaj potpisa u oba formata · %s', (mark, label, family) => {
    const context = canvasMock();
    const canvas = document.createElement('canvas');
    for (const format of ['mobile', 'desktop'] as const) {
      for (const side of ['right', 'left'] as const) {
        const crop = { ...centered(), side };
        renderFrame(canvas, image, logo, author, format, crop, true, mark);
        const [, px, py, pw] = context.fillText.mock.lastCall!;
        renderFrame(canvas, image, logo, author, format, crop, false, mark);
        const [text, x, y, limit] = context.fillText.mock.lastCall!;
        expect(context).toMatchObject({ font: expect.stringContaining(family), textAlign: side, fillStyle: 'white' });
        expect(text).toBe(label);
        expect([x, y, limit]).toEqual([2 * px, 2 * py, 2 * pw]);
        const ratio=mark==='script' ? 1.32 : mark==='minimal' ? .72 : 1;
        const font=(context as typeof context & {font:string}).font;
        expect(Number(font.match(/([\d.]+)px/)![1])).toBeCloseTo(canvas.width*(format==='mobile' ? .029 : .015)*1.2*ratio);
        expect(y / canvas.height).toBeCloseTo(.96);
        const inset=(side === 'right' ? canvas.width - x : x) / canvas.width;
        expect(inset).toBeCloseTo(format==='mobile' ? .106 : .062);
        expect(side === 'right' ? x - limit : canvas.width - x - limit).toBeGreaterThan(0);
      }
    }
    expect(context.drawImage).toHaveBeenCalledTimes(8);
  });

  it('dodaje potpis samo uspravnom kadru kad izvorni ostaje na računalu', async () => {
    const { drawImage, fillText } = canvasMock();
    const result = await makeWallpapers(image, null, author, crops, 'both', { mobile: 'classic', desktop: 'existing' });
    expect(result).toEqual({ mobile: expect.any(Blob), desktop: expect.any(Blob) });
    expect(drawImage).toHaveBeenCalledTimes(2);
    expect(fillText).toHaveBeenCalledTimes(1);
    expect(fillText.mock.calls[0][0]).toBe('© ' + author);
  });

  it('ne dodaje drugi potpis i zanemaruje postavke formata koji se ne šalje', async () => {
    const { drawImage, fillText } = canvasMock();
    const result = await makeWallpapers(image, null, author, crops, 'desktop', { mobile: 'logo', desktop: 'existing' });
    expect(result).toEqual({ desktop: expect.any(Blob), mobile: null });
    expect(drawImage).toHaveBeenCalledTimes(1);
    expect(fillText).not.toHaveBeenCalled();
  });

  it('zaustavlja izvoz bez imena ili potrebnog logotipa', async () => {
    await expect(makeWallpapers(image, null, '  ', crops, 'mobile', 'script')).rejects.toThrow('ime');
    await expect(makeWallpapers(image, null, author, crops, 'desktop')).rejects.toThrow('logo');
    await expect(makeWallpapers(image, null, author, crops, 'mobile', { mobile: 'logo', desktop: 'existing' })).rejects.toThrow('logo');
  });
});
