import { useCallback, useEffect, useRef, useState } from 'react';
import { v4 as uuidv4 } from 'uuid';

interface WorkerMessage {
  type: string;
  payload: any;
  id: string;
}

interface WorkerResponse {
  success: boolean;
  data?: any;
  error?: string;
  id: string;
}

interface PendingRequest {
  resolve: (value: any) => void;
  reject: (reason: any) => void;
  timestamp: number;
}

export function useWorker<T = any>(
  workerFactory: () => Worker,
  timeout: number = 30000
) {
  const workerRef = useRef<Worker | null>(null);
  const pendingRequests = useRef<Map<string, PendingRequest>>(new Map());
  const [isReady, setIsReady] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    try {
      const worker = workerFactory();
      
      worker.onmessage = (e: MessageEvent<WorkerResponse>) => {
        const { id, success, data, error: errorMsg } = e.data;
        const request = pendingRequests.current.get(id);
        
        if (request) {
          pendingRequests.current.delete(id);
          
          if (success) {
            request.resolve(data);
          } else {
            request.reject(new Error(errorMsg || 'Worker error'));
          }
        }
      };

      worker.onerror = (e) => {
        console.error('Worker error:', e);
        setError(new Error(`Worker error: ${e.message}`));
      };

      workerRef.current = worker;
      setIsReady(true);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e : new Error('Failed to create worker'));
      setIsReady(false);
    }

    return () => {
      if (workerRef.current) {
        workerRef.current.terminate();
        workerRef.current = null;
        setIsReady(false);
      }
      
      pendingRequests.current.forEach((request) => {
        request.reject(new Error('Worker terminated'));
      });
      pendingRequests.current.clear();
    };
  }, [workerFactory]);

  const sendMessage = useCallback((type: string, payload: any): Promise<T> => {
    return new Promise((resolve, reject) => {
      if (!workerRef.current || !isReady) {
        reject(new Error('Worker not ready'));
        return;
      }

      const id = uuidv4();
      
      const timeoutId = setTimeout(() => {
        const request = pendingRequests.current.get(id);
        if (request) {
          pendingRequests.current.delete(id);
          reject(new Error('Worker request timeout'));
        }
      }, timeout);

      pendingRequests.current.set(id, {
        resolve: (value) => {
          clearTimeout(timeoutId);
          resolve(value);
        },
        reject: (reason) => {
          clearTimeout(timeoutId);
          reject(reason);
        },
        timestamp: Date.now()
      });

      workerRef.current.postMessage({
        type,
        payload,
        id
      } as WorkerMessage);
    });
  }, [isReady, timeout]);

  const terminate = useCallback(() => {
    if (workerRef.current) {
      workerRef.current.terminate();
      workerRef.current = null;
      setIsReady(false);
    }
    
    pendingRequests.current.forEach((request) => {
      request.reject(new Error('Worker terminated'));
    });
    pendingRequests.current.clear();
  }, []);

  return {
    isReady,
    error,
    sendMessage,
    terminate
  };
}

export function useRecolorWorker() {
  const { isReady, error, sendMessage, terminate } = useWorker(
    () => {
      if (typeof window !== 'undefined') {
        try {
          return new Worker(new URL('@/workers/recolorWorker', import.meta.url));
        } catch (e) {
          console.warn('Worker loading failed, using inline worker');
          const workerCode = `
            interface ColorMap {
              [originalColor: string]: string;
            }
            
            interface RecolorOptions {
              tolerance: number;
              preserveOpacity: boolean;
              preserveBrightness: boolean;
            }
            
            interface WorkerMessage {
              type: string;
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
            
            function hexToRgb(hex: string) {
              const result = /^#?([a-f\\d]{2})([a-f\\d]{2})([a-f\\d]{2})$/i.exec(hex);
              return result
                ? {
                    r: parseInt(result[1], 16),
                    g: parseInt(result[2], 16),
                    b: parseInt(result[3], 16)
                  }
                : null;
            }
            
            function rgbToHex(r: number, g: number, b: number) {
              return '#' + [r, g, b].map(x => {
                const hex = Math.round(Math.max(0, Math.min(255, x))).toString(16);
                return hex.length === 1 ? '0' + hex : hex;
              }).join('');
            }
            
            function getColorDistance(color1, color2) {
              const rDiff = color1.r - color2.r;
              const gDiff = color1.g - color2.g;
              const bDiff = color1.b - color2.b;
              return Math.sqrt(rDiff * rDiff + gDiff * gDiff + bDiff * bDiff);
            }
            
            function getBrightness(rgb) {
              return (rgb.r * 299 + rgb.g * 587 + rgb.b * 114) / 1000;
            }
            
            function adjustColorBrightness(rgb, targetBrightness) {
              const currentBrightness = getBrightness(rgb);
              const brightnessRatio = targetBrightness / (currentBrightness || 1);
              
              return {
                r: Math.min(255, Math.max(0, Math.round(rgb.r * brightnessRatio))),
                g: Math.min(255, Math.max(0, Math.round(rgb.g * brightnessRatio))),
                b: Math.min(255, Math.max(0, Math.round(rgb.b * brightnessRatio)))
              };
            }
            
            function recolorImageData(imageData, colorMap, options) {
              const { data, width, height } = imageData;
              const newData = new Uint8ClampedArray(data);
              const tolerance = options.tolerance || 30;
              
              const rgbColorMap = new Map();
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
                    matched = true;
                    break;
                  }
                }
              }
              
              return { data: newData, width, height };
            }
            
            function generateColorPalette(baseColor, paletteType, count) {
              const baseRgb = hexToRgb(baseColor);
              if (!baseRgb) return [];
              
              const hsl = rgbToHsl(baseRgb.r, baseRgb.g, baseRgb.b);
              const colors = [];
              
              for (let i = 0; i < count; i++) {
                const lightness = 0.2 + i * (0.7 / count);
                const monoHsl = { ...hsl, l: lightness };
                const monoRgb = hslToRgb(monoHsl.h, monoHsl.s, monoHsl.l);
                colors.push(rgbToHex(monoRgb.r, monoRgb.g, monoRgb.b));
              }
              
              return colors;
            }
            
            function rgbToHsl(r, g, b) {
              r /= 255;
              g /= 255;
              b /= 255;
              
              const max = Math.max(r, g, b);
              const min = Math.min(r, g, b);
              let h = 0, s = 0;
              const l = (max + min) / 2;
              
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
            
            function hslToRgb(h, s, l) {
              let r, g, b;
              
              if (s === 0) {
                r = g = b = l;
              } else {
                const hue2rgb = (p, q, t) => {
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
            
            ctx.addEventListener('message', (e) => {
              const { type, payload, id } = e.data;
              
              try {
                switch (type) {
                  case 'RECOLOR': {
                    const { imageData, colorMap, options } = payload;
                    const result = recolorImageData(
                      new ImageData(new Uint8ClampedArray(imageData.data), imageData.width, imageData.height),
                      colorMap,
                      options
                    );
                    
                    ctx.postMessage({
                      success: true,
                      data: {
                        imageData: {
                          data: Array.from(result.data),
                          width: result.width,
                          height: result.height
                        }
                      },
                      id
                    });
                    break;
                  }
                  
                  case 'GENERATE_PALETTE': {
                    const { baseColor, paletteType, count } = payload;
                    const colors = generateColorPalette(baseColor, paletteType, count);
                    
                    ctx.postMessage({
                      success: true,
                      data: { colors },
                      id
                    });
                    break;
                  }
                  
                  default:
                    ctx.postMessage({
                      success: false,
                      error: 'Unknown message type',
                      id
                    });
                }
              } catch (error) {
                ctx.postMessage({
                  success: false,
                  error: error instanceof Error ? error.message : 'Unknown error',
                  id
                });
              }
            });
          `;
          
          const blob = new Blob([workerCode], { type: 'application/javascript' });
          const url = URL.createObjectURL(blob);
          return new Worker(url);
        }
      }
      throw new Error('Window not available');
    },
    60000
  );

  const recolorImage = useCallback(async (
    canvas: HTMLCanvasElement,
    colorMap: Record<string, string>,
    options: {
      tolerance?: number;
      preserveOpacity?: boolean;
      preserveBrightness?: boolean;
    } = {}
  ): Promise<HTMLCanvasElement> => {
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas context not available');

    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    
    const result = await sendMessage('RECOLOR', {
      imageData: {
        data: Array.from(imageData.data),
        width: imageData.width,
        height: imageData.height
      },
      colorMap,
      options: {
        tolerance: options.tolerance || 30,
        preserveOpacity: options.preserveOpacity ?? true,
        preserveBrightness: options.preserveBrightness ?? false
      }
    });

    const resultImageData = new ImageData(
      new Uint8ClampedArray(result.imageData.data),
      result.imageData.width,
      result.imageData.height
    );

    const resultCanvas = document.createElement('canvas');
    resultCanvas.width = result.imageData.width;
    resultCanvas.height = result.imageData.height;
    const resultCtx = resultCanvas.getContext('2d');
    if (!resultCtx) throw new Error('Result canvas context not available');
    
    resultCtx.putImageData(resultImageData, 0, 0);

    return resultCanvas;
  }, [sendMessage]);

  const generatePalette = useCallback(async (
    baseColor: string,
    paletteType: 'complementary' | 'analogous' | 'triadic' | 'monochromatic' = 'monochromatic',
    count: number = 6
  ): Promise<string[]> => {
    const result = await sendMessage('GENERATE_PALETTE', {
      baseColor,
      paletteType,
      count
    });
    return result.colors;
  }, [sendMessage]);

  return {
    isReady,
    error,
    recolorImage,
    generatePalette,
    terminate
  };
}
