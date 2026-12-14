/**
 * Reads the colours of a figure's pictures in the browser (R-9 step 3): each picture is drawn
 * small on a canvas and handed to domain/colours.ts. Nothing is stored; the result is kept in
 * memory per file while the app is open.
 */
import { useEffect, useState } from 'react';
import { imageColours, mergeImageColours } from '../../domain/colours';
import type { ImageColour } from '../../domain/colours';
import type { Id } from '../../domain/types';
import { useGetFileUrl } from '../../ui/components';

/** The longest side the picture is shrunk to before its pixels are read. */
const SIDE = 64;
/** At most this many pictures are read per figure. */
export const MAX_PICTURES = 8;

const cache = new Map<Id, Promise<ImageColour[]>>();

async function read(url: string): Promise<ImageColour[]> {
  const img = new Image();
  img.src = url;
  await img.decode();
  const scale = Math.min(1, SIDE / Math.max(img.naturalWidth, img.naturalHeight, 1));
  const w = Math.max(1, Math.round(img.naturalWidth * scale)), h = Math.max(1, Math.round(img.naturalHeight * scale));
  const canvas = document.createElement('canvas');
  canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return [];
  ctx.drawImage(img, 0, 0, w, h);
  return imageColours(ctx.getImageData(0, 0, w, h).data, w, h);
}

/** The colours of the pictures together, or null while they are read. A picture that cannot be read counts as none. */
export function useImageColours(fileIds: Id[]): ImageColour[] | null {
  const getFileUrl = useGetFileUrl();
  const ids = fileIds.slice(0, MAX_PICTURES);
  const key = ids.join(',');
  const [state, setState] = useState<{ key: string; colours: ImageColour[] } | null>(null);
  useEffect(() => {
    let live = true;
    const one = (id: Id) => {
      let p = cache.get(id);
      if (!p) {
        p = getFileUrl(id).then((url) => (url ? read(url) : [])).catch(() => []);
        cache.set(id, p);
      }
      return p;
    };
    void Promise.all(key ? key.split(',').map(one) : []).then((lists) => {
      if (live) setState({ key, colours: mergeImageColours(lists) });
    });
    return () => { live = false; };
  }, [key, getFileUrl]);
  return state?.key === key ? state.colours : null;
}
