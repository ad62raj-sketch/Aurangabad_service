export async function resizeImageFileToDataUrl(file: File, maxDimension = 760): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please choose a valid image file (JPG, PNG, or WebP).');
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the selected image file.'));
    reader.onload = () => {
      const result = reader.result;
      if (typeof result !== 'string') {
        reject(new Error('Invalid image data.'));
        return;
      }

      const img = new Image();
      img.onerror = () => reject(new Error('Failed to load selected image.'));
      img.onload = () => {
        let dimension = maxDimension;
        let quality = 0.8;

        for (let attempt = 0; attempt < 4; attempt++) {
          const { width, height } = img;
          let targetWidth = width;
          let targetHeight = height;

          if (width > dimension || height > dimension) {
            if (width >= height) {
              targetWidth = dimension;
              targetHeight = Math.round((height / width) * dimension);
            } else {
              targetHeight = dimension;
              targetWidth = Math.round((width / height) * dimension);
            }
          }

          const canvas = document.createElement('canvas');
          canvas.width = targetWidth;
          canvas.height = targetHeight;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve(result.slice(0, 290000));
            return;
          }
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, targetWidth, targetHeight);
          ctx.drawImage(img, 0, 0, targetWidth, targetHeight);
          const compressed = canvas.toDataURL('image/jpeg', quality);
          if (compressed.length <= 260000) {
            resolve(compressed);
            return;
          }
          dimension = Math.round(dimension * 0.78);
          quality = Math.max(0.5, quality - 0.12);
        }

        reject(new Error('Image is too large even after compression. Please pick a smaller photo.'));
      };
      img.src = result;
    };
    reader.readAsDataURL(file);
  });
}
