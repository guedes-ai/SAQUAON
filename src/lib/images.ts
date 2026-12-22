export const isStockPhoto = (url?: string | null): boolean => !!url && url.includes('//images.unsplash.com/');

export function sized(url: string | null | undefined, width: number, quality = 70): string {
  if (!url) return '';
  try {
    const u = new URL(url);
    if (u.hostname === 'images.unsplash.com') {
      u.searchParams.set('auto', 'format');
      u.searchParams.set('fit', 'crop');
      u.searchParams.set('w', String(width));
      u.searchParams.set('q', String(quality));
      return u.toString();
    }
  } catch {}
  return url;
}
