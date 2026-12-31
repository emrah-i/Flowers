import { isPhoto } from '../shared/photo';

/** Makes a photo small enough to email. Drawing it again also drops hidden details, such as where it was taken. */
export async function shrinkPhoto(file: File) {
  const picture = await createImageBitmap(file, { imageOrientation: 'from-image' });
  try {
    const canvas = document.createElement('canvas');
    const paint = canvas.getContext('2d')!;
    for (const [longest, quality] of [[1600, .82], [1600, .68], [1200, .7], [900, .65]]) {
      const scale = Math.min(1, longest / Math.max(picture.width, picture.height));
      canvas.width = Math.max(1, Math.round(picture.width * scale));
      canvas.height = Math.max(1, Math.round(picture.height * scale));
      // JPEG has no transparency, so see-through parts turn white instead of black.
      paint.fillStyle = '#fff';
      paint.fillRect(0, 0, canvas.width, canvas.height);
      paint.drawImage(picture, 0, 0, canvas.width, canvas.height);
      const data = canvas.toDataURL('image/jpeg', quality).split(',')[1];
      if (isPhoto(data)) return data;
    }
  } finally { picture.close(); }
  throw new Error('Too large');
}
