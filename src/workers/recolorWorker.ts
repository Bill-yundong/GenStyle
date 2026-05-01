interface ColorMap {
  [originalColor: string]: string;
}

interface RecolorOptions {
  tolerance: number;
  preserveOpacity: boolean;
  preserveBrightness: boolean;
}

interface WorkerMessage {
  type: 'RECOLOR' | 'GENERATE_PALETTE' | 'GET_COLOR_STATS' | 'CANCEL';
  payload: any;
  id: string;
}

interface WorkerResponse {
  success: boolean;
  data?: any;
  error?: string;
  id: string;
}

const ctx: Worker = self as any;

function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return result
    ? {
        r: parseInt(result[1], 16),
        g: parseInt(result[2], 16),
        b: parseInt(result[3], 16)
      }
    : null;
}

function rgbToHex(r: number, g: number, b: number): string {
  return '#' + [r, g, b].map(x => {
    const hex = Math.round(Math.max(0, Math.min(255, x))).toString(16);
    return hex.length === 1 ? '0' + hex : hex;
  }).join('');
}

function getColorDistance(
  color1: { r: number; g: number; b: number },
  color2: { r: number; g: number; b: number }
): number {
  const rDiff = color1.r - color2.r;
  const gDiff = color1.g - color2.g;
  const bDiff = color1.b - color2.b;
  return Math.sqrt(rDiff * rDiff + gDiff * gDiff + bDiff * bDiff);
}

function getBrightness(rgb: { r: number; g: number; b: number }): number {
  return (rgb.r * 299 + rgb.g * 587 + rgb.b * 114) / 1000;
}

function adjustColorBrightness(
  rgb: { r: number; g: number; b: number },
  targetBrightness: number
): { r: number; g: number; b: number } {
  const currentBrightness = getBrightness(rgb);
  const brightnessRatio = targetBrightness / (currentBrightness || 1);
  
  return {
    r: Math.min(255, Math.max(0, Math.round(rgb.r * brightnessRatio))),
    g: Math.min(255, Math.max(0, Math.round(rgb.g * brightnessRatio))),
    b: Math.min(255, Math.max(0, Math.round(rgb.b * brightnessRatio)))
  };
}

function recolorImageData(
  imageData: ImageData,
  colorMap: ColorMap,
  options: RecolorOptions
): ImageData {
  const { data, width, height } = imageData;
  const newData = new Uint8ClampedArray(data);

  const rgbColorMap: Map<string, { r: number; g: number; b: number; brightness: number }> = new Map();
  const tolerance = options.tolerance || 30;

  for (const [originalColor, newColor] of Object.entries(colorMap)) {
    const originalRgb = hexToRgb(originalColor);
    const newRgb = hexToRgb(newColor);
    
    if (originalRgb && newRgb) {
      rgbColorMap.set(originalColor.toLowerCase(), {
        ...newRgb,
        brightness: getBrightness(originalRgb)
      });
    }
  }

  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const a = data[i + 3];

    if (a === 0) continue;

    const currentPixel = { r, g, b };
    let matched = false;

    for (const [originalColor, newColorInfo] of rgbColorMap) {
      const originalRgb = hexToRgb(originalColor);
      if (!originalRgb) continue;

      const distance = getColorDistance(currentPixel, originalRgb);
      
      if (distance <= tolerance) {
        let finalColor = { r: newColorInfo.r, g: newColorInfo.g, b: newColorInfo.b };

        if (options.preserveBrightness) {
          const currentBrightness = getBrightness(currentPixel);
          finalColor = adjustColorBrightness(finalColor, currentBrightness);
        }

        newData[i] = finalColor.r;
        newData[i + 1] = finalColor.g;
        newData[i + 2] = finalColor.b;
        
        if (!options.preserveOpacity) {
          newData[i + 3] = a;
        }
        
        matched = true;
        break;
      }
    }
  }

  return {
    data: newData,
    width,
    height
  };
}

function extractColorsFromImageData(imageData: ImageData, maxColors: number = 16): { color: string; count: number; percentage: number }[] {
  const { data } = imageData;
  const colorCounts: Map<string, number> = new Map();
  const totalPixels = data.length / 4;

  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const a = data[i + 3];

    if (a === 0) continue;

    const quantizedR = Math.round(r / 32) * 32;
    const quantizedG = Math.round(g / 32) * 32;
    const quantizedB = Math.round(b / 32) * 32;

    const colorKey = `${quantizedR},${quantizedG},${quantizedB}`;
    colorCounts.set(colorKey, (colorCounts.get(colorKey) || 0) + 1);
  }

  const sortedColors = Array.from(colorCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, maxColors)
    .map(([key, count]) => {
      const [r, g, b] = key.split(',').map(Number);
      return {
        color: rgbToHex(r, g, b),
        count,
        percentage: count / totalPixels
      };
    });

  return sortedColors;
}

function generateColorPalette(baseColor: string, paletteType: string, count: number = 6): string[] {
  const baseRgb = hexToRgb(baseColor);
  if (!baseRgb) return [];

  const hsl = rgbToHsl(baseRgb.r, baseRgb.g, baseRgb.b);
  const colors: string[] = [];

  switch (paletteType) {
    case 'complementary':
      colors.push(baseColor);
      const compHsl = { ...hsl, h: (hsl.h + 0.5) % 1 };
      const compRgb = hslToRgb(compHsl.h, compHsl.s, compHsl.l);
      colors.push(rgbToHex(compRgb.r, compRgb.g, compRgb.b));
      
      for (let i = 1; i <= (count - 2) / 2; i++) {
        const lightComp = hslToRgb(compHsl.h, compHsl.s * 0.7, Math.min(1, compHsl.l + i * 0.15));
        const lightBase = hslToRgb(hsl.h, hsl.s * 0.7, Math.min(1, hsl.l + i * 0.15));
        colors.push(rgbToHex(lightComp.r, lightComp.g, lightComp.b));
        colors.push(rgbToHex(lightBase.r, lightBase.g, lightBase.b));
      }
      break;

    case 'analogous':
      for (let i = -Math.floor(count / 2); i <= Math.floor(count / 2); i++) {
        const analogHsl = { ...hsl, h: (hsl.h + i * 0.083 + 1) % 1 };
        const analogRgb = hslToRgb(analogHsl.h, analogHsl.s, analogHsl.l);
        colors.push(rgbToHex(analogRgb.r, analogRgb.g, analogRgb.b));
      }
      break;

    case 'triadic':
      for (let i = 0; i < count; i++) {
        const triadHsl = { ...hsl, h: (hsl.h + (i % 3) * 0.333) % 1 };
        const lightness = hsl.l + Math.floor(i / 3) * 0.15;
        const triadRgb = hslToRgb(triadHsl.h, triadHsl.s, Math.min(0.9, lightness));
        colors.push(rgbToHex(triadRgb.r, triadRgb.g, triadRgb.b));
      }
      break;

    case 'monochromatic':
    default:
      for (let i = 0; i < count; i++) {
        const lightness = 0.2 + i * (0.7 / count);
        const monoHsl = { ...hsl, l: lightness };
        const monoRgb = hslToRgb(monoHsl.h, monoHsl.s, monoHsl.l);
        colors.push(rgbToHex(monoRgb.r, monoRgb.g, monoRgb.b));
      }
      break;
  }

  return colors.slice(0, count);
}

function rgbToHsl(r: number, g: number, b: number): { h: number; s: number; l: number } {
  r /= 255;
  g /= 255;
  b /= 255;

  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h: number = 0, s: number = 0;
  const l: number = (max + min) / 2;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);

    switch (max) {
      case r: h = ((g - b) / d + (g < b ? 6 : 0)) / 6; break;
      case g: h = ((b - r) / d + 2) / 6; break;
      case b: h = ((r - g) / d + 4) / 6; break;
    }
  }

  return { h, s, l };
}

function hslToRgb(h: number, s: number, l: number): { r: number; g: number; b: number } {
  let r: number, g: number, b: number;

  if (s === 0) {
    r = g = b = l;
  } else {
    const hue2rgb = (p: number, q: number, t: number) => {
      if (t < 0) t += 1;
      if (t > 1) t -= 1;
      if (t < 1 / 6) return p + (q - p) * 6 * t;
      if (t < 1 / 2) return q;
      if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
      return p;
    };

    const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
    const p = 2 * l - q;
    r = hue2rgb(p, q, h + 1 / 3);
    g = hue2rgb(p, q, h);
    b = hue2rgb(p, q, h - 1 / 3);
  }

  return {
    r: Math.round(r * 255),
    g: Math.round(g * 255),
    b: Math.round(b * 255)
  };
}

ctx.addEventListener('message', (e: MessageEvent<WorkerMessage>) => {
  const { type, payload, id } = e.data;

  try {
    switch (type) {
      case 'RECOLOR': {
        const { imageData, colorMap, options } = payload;
        
        const startTime = performance.now();
        const result = recolorImageData(
          new ImageData(new Uint8ClampedArray(imageData.data), imageData.width, imageData.height),
          colorMap,
          options
        );
        const processingTime = performance.now() - startTime;

        ctx.postMessage({
          success: true,
          data: {
            imageData: {
              data: Array.from(result.data),
              width: result.width,
              height: result.height
            },
            processingTime,
            pixelsProcessed: result.data.length / 4
          },
          id
        } as WorkerResponse);
        break;
      }

      case 'GENERATE_PALETTE': {
        const { baseColor, paletteType, count } = payload;
        const colors = generateColorPalette(baseColor, paletteType, count);
        
        ctx.postMessage({
          success: true,
          data: { colors },
          id
        } as WorkerResponse);
        break;
      }

      case 'GET_COLOR_STATS': {
        const { imageData, maxColors } = payload;
        const colorStats = extractColorsFromImageData(
          new ImageData(new Uint8ClampedArray(imageData.data), imageData.width, imageData.height),
          maxColors || 16
        );
        
        ctx.postMessage({
          success: true,
          data: { colorStats },
          id
        } as WorkerResponse);
        break;
      }

      default:
        ctx.postMessage({
          success: false,
          error: `Unknown message type: ${type}`,
          id
        } as WorkerResponse);
    }
  } catch (error) {
    ctx.postMessage({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
      id
    } as WorkerResponse);
  }
});

export {};
