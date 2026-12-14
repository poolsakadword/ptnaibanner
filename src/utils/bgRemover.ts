import { removeBackground } from '@imgly/background-removal';

/**
 * ลบพื้นหลังด้วย AI (@imgly/background-removal) รันในเบราว์เซอร์ฟรี 100%
 */
export async function removeBackgroundWithAi(
  imageSrc: string,
  onProgress?: (percent: number, stageLabel: string) => void,
): Promise<string> {
  const blob = await removeBackground(imageSrc, {
    progress: (key, current, total) => {
      if (!onProgress || !total) return;
      const pct = Math.min(100, Math.round((current / total) * 100));
      const label = key.includes('fetch')
        ? 'กำลังโหลดโมเดล AI (ครั้งแรก)...'
        : 'กำลังตัดพื้นหลังด้วย AI...';
      onProgress(pct, label);
    },
  });

  return blobToDataUrl(blob);
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('ไม่สามารถอ่านไฟล์ผลลัพธ์ได้'));
    reader.readAsDataURL(blob);
  });
}

/**
 * ลบพื้นหลังสีพื้นฝั่ง Browser โดยสุ่มสีพื้นหลังจากขอบทั้ง 4 มุม
 * แล้วทำ Flood-fill จากขอบภาพพร้อม Feather ขอบให้เนียนตา
 */
export async function removeSolidBackground(
  imageSrc: string,
  tolerance = 36,
): Promise<string> {
  const img = await loadImage(imageSrc);
  const canvas = document.createElement('canvas');
  canvas.width = img.naturalWidth || img.width;
  canvas.height = img.naturalHeight || img.height;

  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('ไม่สามารถสร้าง Canvas Context ได้');

  ctx.drawImage(img, 0, 0);
  const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const { data, width, height } = imageData;

  // สุ่มสีพื้นหลังจาก 4 มุม
  const corners = [
    0,
    (width - 1) * 4,
    (height - 1) * width * 4,
    ((height - 1) * width + (width - 1)) * 4,
  ];

  let bgR = 0;
  let bgG = 0;
  let bgB = 0;
  let count = 0;

  for (const idx of corners) {
    if (data[idx + 3] > 200) {
      bgR += data[idx];
      bgG += data[idx + 1];
      bgB += data[idx + 2];
      count++;
    }
  }

  if (count === 0) {
    // รูปโปร่งใสอยู่แล้ว
    return canvas.toDataURL('image/png');
  }

  bgR = Math.round(bgR / count);
  bgG = Math.round(bgG / count);
  bgB = Math.round(bgB / count);

  const visited = new Uint8Array(width * height);
  const queue = new Int32Array(width * height);
  let head = 0;
  let tail = 0;

  const colorDist = (pixelIdx: number): number => {
    const i = pixelIdx * 4;
    const dr = data[i] - bgR;
    const dg = data[i + 1] - bgG;
    const db = data[i + 2] - bgB;
    return Math.sqrt(dr * dr + dg * dg + db * db);
  };

  const softLimit = tolerance * 1.45;

  const tryEnqueue = (x: number, y: number) => {
    if (x < 0 || x >= width || y < 0 || y >= height) return;
    const p = y * width + x;
    if (visited[p]) return;
    const dist = colorDist(p);
    if (dist <= softLimit) {
      visited[p] = 1;
      queue[tail++] = p;
    }
  };

  // เริ่ม Flood-fill จากขอบทั้ง 4 ด้าน
  for (let x = 0; x < width; x++) {
    tryEnqueue(x, 0);
    tryEnqueue(x, height - 1);
  }
  for (let y = 1; y < height - 1; y++) {
    tryEnqueue(0, y);
    tryEnqueue(width - 1, y);
  }

  while (head < tail) {
    const p = queue[head++];
    const dist = colorDist(p);
    const i = p * 4;

    if (dist <= tolerance) {
      data[i + 3] = 0;
    } else {
      // Feather ขอบให้เนียน
      const ratio = (dist - tolerance) / (softLimit - tolerance);
      data[i + 3] = Math.min(data[i + 3], Math.round(255 * ratio));
    }

    const x = p % width;
    const y = (p - x) / width;

    // เฉพาะพิกเซลที่ใกล้พื้นหลังมากๆ ค่อยขยายต่อ เพื่อไม่ให้กินเข้าไปในตัวสินค้า
    if (dist <= tolerance * 1.15) {
      tryEnqueue(x + 1, y);
      tryEnqueue(x - 1, y);
      tryEnqueue(x, y + 1);
      tryEnqueue(x, y - 1);
    }
  }

  ctx.putImageData(imageData, 0, 0);
  return canvas.toDataURL('image/png');
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('ไม่สามารถโหลดรูปภาพได้'));
    img.src = src;
  });
}
