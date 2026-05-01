import type { DesignLayer, Shadow, TextStyle, ImageStyle } from '@/types';

interface RenderContext {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  dpr: number;
}

interface LoadedImage {
  image: HTMLImageElement;
  loaded: boolean;
  error: boolean;
}

export class CanvasRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private layers: DesignLayer[] = [];
  private dpr: number;
  private renderCallbacks: Set<() => void> = new Set();
  private imageCache: Map<string, LoadedImage> = new Map();
  private pendingRender: boolean = false;
  private imageLoadCallbacks: Set<() => void> = new Set();

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Unable to get 2D rendering context');
    }
    this.ctx = ctx;
    this.dpr = window.devicePixelRatio || 1;
    this.setupCanvas();
  }

  private setupCanvas(): void {
    const rect = this.canvas.getBoundingClientRect();
    const width = rect.width || 800;
    const height = rect.height || 600;
    
    this.canvas.width = width * this.dpr;
    this.canvas.height = height * this.dpr;
    this.canvas.style.width = `${width}px`;
    this.canvas.style.height = `${height}px`;
    
    this.ctx.scale(this.dpr, this.dpr);
  }

  setLayers(layers: DesignLayer[]): void {
    this.layers = [...layers];
    this.requestRender();
  }

  preloadImages(layers: DesignLayer[]): Promise<void> {
    const imageUrls = this.extractImageUrls(layers);
    
    if (imageUrls.length === 0) {
      return Promise.resolve();
    }

    const promises = imageUrls.map(url => this.loadImage(url));
    return Promise.all(promises).then(() => {});
  }

  private extractImageUrls(layers: DesignLayer[]): string[] {
    const urls: string[] = [];
    
    const extractFromLayers = (layerList: DesignLayer[]): void => {
      for (const layer of layerList) {
        if (layer.style.image?.src) {
          urls.push(layer.style.image.src);
        }
        if (layer.children) {
          extractFromLayers(layer.children);
        }
      }
    };

    extractFromLayers(layers);
    return [...new Set(urls)];
  }

  private loadImage(url: string): Promise<HTMLImageElement> {
    return new Promise((resolve, reject) => {
      const cached = this.imageCache.get(url);
      
      if (cached?.loaded) {
        resolve(cached.image);
        return;
      }
      
      if (cached?.error) {
        reject(new Error(`Failed to load image: ${url}`));
        return;
      }

      const img = new Image();
      img.crossOrigin = 'anonymous';
      
      img.onload = () => {
        this.imageCache.set(url, { image: img, loaded: true, error: false });
        this.notifyImageLoadComplete();
        resolve(img);
      };
      
      img.onerror = () => {
        this.imageCache.set(url, { image: img, loaded: false, error: true });
        this.notifyImageLoadComplete();
        reject(new Error(`Failed to load image: ${url}`));
      };
      
      img.src = url;
    });
  }

  onImagesLoaded(callback: () => void): () => void {
    this.imageLoadCallbacks.add(callback);
    return () => this.imageLoadCallbacks.delete(callback);
  }

  private notifyImageLoadComplete(): void {
    this.imageLoadCallbacks.forEach(cb => cb());
  }

  clearImageCache(): void {
    this.imageCache.clear();
  }

  getLayers(): DesignLayer[] {
    return [...this.layers];
  }

  updateLayer(layerId: string, updates: Partial<DesignLayer>): void {
    const index = this.layers.findIndex(l => l.id === layerId);
    if (index !== -1) {
      this.layers[index] = { ...this.layers[index], ...updates };
      this.requestRender();
    }
  }

  addLayer(layer: DesignLayer): void {
    this.layers.push(layer);
    this.requestRender();
  }

  removeLayer(layerId: string): void {
    const index = this.layers.findIndex(l => l.id === layerId);
    if (index !== -1) {
      this.layers.splice(index, 1);
      this.requestRender();
    }
  }

  onRender(callback: () => void): () => void {
    this.renderCallbacks.add(callback);
    return () => this.renderCallbacks.delete(callback);
  }

  private requestRender(): void {
    requestAnimationFrame(() => this.render());
  }

  private render(): void {
    const width = this.canvas.width / this.dpr;
    const height = this.canvas.height / this.dpr;
    
    this.ctx.clearRect(0, 0, width, height);
    
    const sortedLayers = [...this.layers].sort((a, b) => a.zIndex - b.zIndex);
    
    for (const layer of sortedLayers) {
      if (!layer.visible) continue;
      this.renderLayer(layer);
    }
    
    this.renderCallbacks.forEach(cb => cb());
  }

  private renderLayer(layer: DesignLayer): void {
    this.ctx.save();
    
    const centerX = layer.x + layer.width / 2;
    const centerY = layer.y + layer.height / 2;
    
    this.ctx.translate(centerX, centerY);
    this.ctx.rotate((layer.rotation * Math.PI) / 180);
    this.ctx.translate(-centerX, -centerY);
    
    this.ctx.globalAlpha = layer.opacity;
    
    if (layer.style.shadows && layer.style.shadows.length > 0) {
      this.applyShadows(layer.style.shadows);
    }
    
    switch (layer.type) {
      case 'rectangle':
        this.renderRectangle(layer);
        break;
      case 'text':
        this.renderText(layer);
        break;
      case 'image':
        this.renderImage(layer);
        break;
      case 'group':
        if (layer.children) {
          for (const child of layer.children) {
            if (child.visible) {
              this.renderLayer(child);
            }
          }
        }
        break;
    }
    
    this.ctx.restore();
  }

  private applyShadows(shadows: Shadow[]): void {
    const firstShadow = shadows[0];
    this.ctx.shadowColor = firstShadow.color;
    this.ctx.shadowBlur = firstShadow.blur;
    this.ctx.shadowOffsetX = firstShadow.x;
    this.ctx.shadowOffsetY = firstShadow.y;
  }

  private renderRectangle(layer: DesignLayer): void {
    const { style } = layer;
    const borderRadius = style.borderRadius || 0;
    
    this.ctx.beginPath();
    
    if (borderRadius > 0) {
      this.roundRect(
        layer.x,
        layer.y,
        layer.width,
        layer.height,
        borderRadius
      );
    } else {
      this.ctx.rect(
        layer.x,
        layer.y,
        layer.width,
        layer.height
      );
    }
    
    this.ctx.closePath();
    
    if (style.fill) {
      this.ctx.fillStyle = style.fill;
      this.ctx.fill();
    }
    
    if (style.stroke && style.strokeWidth) {
      this.ctx.strokeStyle = style.stroke;
      this.ctx.lineWidth = style.strokeWidth;
      this.ctx.stroke();
    }
  }

  private renderText(layer: DesignLayer): void {
    const { style } = layer;
    if (!style.text) return;
    
    const textStyle = style.text;
    
    this.ctx.font = `${textStyle.fontWeight} ${textStyle.fontSize}px ${textStyle.fontFamily}`;
    this.ctx.fillStyle = textStyle.color;
    this.ctx.textAlign = textStyle.textAlign;
    this.ctx.textBaseline = 'top';
    
    const lines = textStyle.content.split('\n');
    const lineHeight = textStyle.lineHeight || textStyle.fontSize * 1.2;
    
    let y = layer.y;
    for (const line of lines) {
      let x: number;
      switch (textStyle.textAlign) {
        case 'center':
          x = layer.x + layer.width / 2;
          break;
        case 'right':
          x = layer.x + layer.width;
          break;
        default:
          x = layer.x;
      }
      
      this.ctx.fillText(line, x, y);
      y += lineHeight;
    }
  }

  private renderImage(layer: DesignLayer): void {
    const { style } = layer;
    if (!style.image?.src) return;
    
    const imageStyle = style.image;
    const cached = this.imageCache.get(imageStyle.src);
    
    if (!cached?.loaded) {
      this.ctx.save();
      this.ctx.fillStyle = '#e5e7eb';
      this.ctx.fillRect(layer.x, layer.y, layer.width, layer.height);
      
      this.ctx.fillStyle = '#9ca3af';
      this.ctx.font = '14px Arial';
      this.ctx.textAlign = 'center';
      this.ctx.textBaseline = 'middle';
      this.ctx.fillText('加载中...', layer.x + layer.width / 2, layer.y + layer.height / 2);
      
      this.ctx.restore();
      
      if (!cached) {
        this.loadImage(imageStyle.src)
          .then(() => this.requestRender())
          .catch(() => this.requestRender());
      }
      return;
    }
    
    const img = cached.image;
    
    let drawX = layer.x;
    let drawY = layer.y;
    let drawWidth = layer.width;
    let drawHeight = layer.height;
    
    const imgRatio = img.width / img.height;
    const targetRatio = layer.width / layer.height;
    
    switch (imageStyle.objectFit) {
      case 'cover':
        if (imgRatio > targetRatio) {
          const sourceWidth = img.height * targetRatio;
          const sourceX = (img.width - sourceWidth) / 2;
          this.ctx.drawImage(
            img,
            sourceX, 0, sourceWidth, img.height,
            drawX, drawY, drawWidth, drawHeight
          );
        } else {
          const sourceHeight = img.width / targetRatio;
          const sourceY = (img.height - sourceHeight) / 2;
          this.ctx.drawImage(
            img,
            0, sourceY, img.width, sourceHeight,
            drawX, drawY, drawWidth, drawHeight
          );
        }
        break;
        
      case 'contain':
        if (imgRatio > targetRatio) {
          drawHeight = drawWidth / imgRatio;
          drawY = layer.y + (layer.height - drawHeight) / 2;
        } else {
          drawWidth = drawHeight * imgRatio;
          drawX = layer.x + (layer.width - drawWidth) / 2;
        }
        this.ctx.drawImage(img, drawX, drawY, drawWidth, drawHeight);
        break;
        
      case 'fill':
      default:
        this.ctx.drawImage(img, drawX, drawY, drawWidth, drawHeight);
        break;
    }
  }

  private roundRect(
    x: number,
    y: number,
    width: number,
    height: number,
    radius: number
  ): void {
    const r = Math.min(radius, width / 2, height / 2);
    
    this.ctx.moveTo(x + r, y);
    this.ctx.lineTo(x + width - r, y);
    this.ctx.quadraticCurveTo(x + width, y, x + width, y + r);
    this.ctx.lineTo(x + width, y + height - r);
    this.ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
    this.ctx.lineTo(x + r, y + height);
    this.ctx.quadraticCurveTo(x, y + height, x, y + height - r);
    this.ctx.lineTo(x, y + r);
    this.ctx.quadraticCurveTo(x, y, x + r, y);
  }

  exportToPNG(): Promise<string> {
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve(this.canvas.toDataURL('image/png'));
      }, 100);
    });
  }

  exportToBlob(): Promise<Blob | null> {
    return new Promise((resolve) => {
      setTimeout(() => {
        this.canvas.toBlob(resolve, 'image/png');
      }, 100);
    });
  }

  resize(width: number, height: number): void {
    this.canvas.style.width = `${width}px`;
    this.canvas.style.height = `${height}px`;
    this.canvas.width = width * this.dpr;
    this.canvas.height = height * this.dpr;
    this.ctx.scale(this.dpr, this.dpr);
    this.requestRender();
  }
}
