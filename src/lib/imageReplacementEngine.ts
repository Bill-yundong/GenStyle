import type { DesignLayer, ImageStyle } from '@/types';
import { v4 as uuidv4 } from 'uuid';

export interface ImageReplacementResult {
  layers: DesignLayer[];
  replacedImages: {
    layerId: string;
    oldImage: string;
    newImage: string;
  }[];
  metadata: {
    imagesReplaced: number;
    layersModified: number;
  };
}

export interface ImageSearchOptions {
  width?: number;
  height?: number;
  aspectRatio?: string;
  keywords?: string[];
  style?: string;
}

export class ImageReplacementEngine {
  private placeholderImages = [
    'https://picsum.photos/seed/{seed}/{width}/{height}',
    'https://source.unsplash.com/random/{width}x{height}?{keywords}'
  ];

  generatePlaceholder(options: ImageSearchOptions = {}): string {
    const seed = uuidv4().slice(0, 8);
    const width = options.width || 800;
    const height = options.height || 600;
    const keywords = options.keywords || ['design', 'creative'];

    return `https://picsum.photos/seed/${seed}/${width}/${height}`;
  }

  replaceSingleImage(
    layers: DesignLayer[],
    layerId: string,
    newImageUrl: string
  ): ImageReplacementResult {
    const replacedImages: ImageReplacementResult['replacedImages'] = [];

    const replaceInLayer = (layers: DesignLayer[]): DesignLayer[] => {
      return layers.map(layer => {
        if (layer.id === layerId && layer.style.image) {
          replacedImages.push({
            layerId: layer.id,
            oldImage: layer.style.image.src,
            newImage: newImageUrl
          });

          return {
            ...layer,
            style: {
              ...layer.style,
              image: {
                ...layer.style.image,
                src: newImageUrl
              }
            }
          };
        }

        if (layer.children) {
          return {
            ...layer,
            children: replaceInLayer(layer.children)
          };
        }

        return layer;
      });
    };

    const newLayers = replaceInLayer(layers);

    return {
      layers: newLayers,
      replacedImages,
      metadata: {
        imagesReplaced: replacedImages.length,
        layersModified: replacedImages.length
      }
    };
  }

  replaceAllImages(
    layers: DesignLayer[],
    imageGenerator: (originalImage: string, index: number) => string
  ): ImageReplacementResult {
    const replacedImages: ImageReplacementResult['replacedImages'] = [];
    let imageIndex = 0;

    const replaceInLayer = (layers: DesignLayer[]): DesignLayer[] => {
      return layers.map(layer => {
        if (layer.style.image) {
          const newImage = imageGenerator(layer.style.image.src, imageIndex);
          
          replacedImages.push({
            layerId: layer.id,
            oldImage: layer.style.image.src,
            newImage: newImage
          });

          imageIndex++;

          return {
            ...layer,
            style: {
              ...layer.style,
              image: {
                ...layer.style.image,
                src: newImage
              }
            }
          };
        }

        if (layer.children) {
          return {
            ...layer,
            children: replaceInLayer(layer.children)
          };
        }

        return layer;
      });
    };

    const newLayers = replaceInLayer(layers);

    return {
      layers: newLayers,
      replacedImages,
      metadata: {
        imagesReplaced: replacedImages.length,
        layersModified: replacedImages.length
      }
    };
  }

  replaceImagesByTag(
    layers: DesignLayer[],
    tag: string,
    newImageUrl: string
  ): ImageReplacementResult {
    const replacedImages: ImageReplacementResult['replacedImages'] = [];

    const replaceInLayer = (layers: DesignLayer[]): DesignLayer[] => {
      return layers.map(layer => {
        const hasTag = layer.metadata?.tags?.includes(tag);
        
        if (hasTag && layer.style.image) {
          replacedImages.push({
            layerId: layer.id,
            oldImage: layer.style.image.src,
            newImage: newImageUrl
          });

          return {
            ...layer,
            style: {
              ...layer.style,
              image: {
                ...layer.style.image,
                src: newImageUrl
              }
            }
          };
        }

        if (layer.children) {
          return {
            ...layer,
            children: replaceInLayer(layer.children)
          };
        }

        return layer;
      });
    };

    const newLayers = replaceInLayer(layers);

    return {
      layers: newLayers,
      replacedImages,
      metadata: {
        imagesReplaced: replacedImages.length,
        layersModified: replacedImages.length
      }
    };
  }

  batchUpdateImageStyles(
    layers: DesignLayer[],
    styleUpdates: Partial<ImageStyle>
  ): ImageReplacementResult {
    const replacedImages: ImageReplacementResult['replacedImages'] = [];

    const updateInLayer = (layers: DesignLayer[]): DesignLayer[] => {
      return layers.map(layer => {
        if (layer.style.image) {
          replacedImages.push({
            layerId: layer.id,
            oldImage: layer.style.image.src,
            newImage: layer.style.image.src
          });

          return {
            ...layer,
            style: {
              ...layer.style,
              image: {
                ...layer.style.image,
                ...styleUpdates
              }
            }
          };
        }

        if (layer.children) {
          return {
            ...layer,
            children: updateInLayer(layer.children)
          };
        }

        return layer;
      });
    };

    const newLayers = updateInLayer(layers);

    return {
      layers: newLayers,
      replacedImages,
      metadata: {
        imagesReplaced: replacedImages.length,
        layersModified: replacedImages.length
      }
    };
  }

  extractAllImageLayers(layers: DesignLayer[]): DesignLayer[] {
    const imageLayers: DesignLayer[] = [];

    const extractFromLayers = (layers: DesignLayer[]): void => {
      layers.forEach(layer => {
        if (layer.type === 'image' || layer.style.image) {
          imageLayers.push(layer);
        }
        if (layer.children) {
          extractFromLayers(layer.children);
        }
      });
    };

    extractFromLayers(layers);
    return imageLayers;
  }

  async loadImage(url: string): Promise<HTMLImageElement> {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error(`Failed to load image: ${url}`));
      img.src = url;
    });
  }

  async getImageDimensions(url: string): Promise<{ width: number; height: number }> {
    const img = await this.loadImage(url);
    return {
      width: img.width,
      height: img.height
    };
  }

  async preloadImages(urls: string[]): Promise<Map<string, HTMLImageElement>> {
    const loadedImages = new Map<string, HTMLImageElement>();
    const promises = urls.map(async (url) => {
      try {
        const img = await this.loadImage(url);
        loadedImages.set(url, img);
      } catch (error) {
        console.warn(`Failed to preload image: ${url}`);
      }
    });

    await Promise.all(promises);
    return loadedImages;
  }

  createReplacementVariations(
    originalImage: string,
    options: ImageSearchOptions = {}
  ): string[] {
    const variations: string[] = [];
    const seed = uuidv4().slice(0, 4);

    for (let i = 0; i < 5; i++) {
      const width = options.width || 800;
      const height = options.height || 600;
      const variationSeed = `${seed}-${i}`;
      
      variations.push(
        `https://picsum.photos/seed/${variationSeed}/${width}/${height}`
      );
    }

    return variations;
  }

  autoAdjustImageLayer(
    layer: DesignLayer,
    newImageUrl: string,
    targetWidth: number,
    targetHeight: number
  ): DesignLayer {
    const currentWidth = layer.width;
    const currentHeight = layer.height;
    const currentRatio = currentWidth / currentHeight;
    const targetRatio = targetWidth / targetHeight;

    let newWidth: number;
    let newHeight: number;
    let newX: number;
    let newY: number;

    if (currentRatio > targetRatio) {
      newHeight = targetHeight;
      newWidth = newHeight * currentRatio;
    } else {
      newWidth = targetWidth;
      newHeight = newWidth / currentRatio;
    }

    newX = layer.x + (currentWidth - newWidth) / 2;
    newY = layer.y + (currentHeight - newHeight) / 2;

    return {
      ...layer,
      x: newX,
      y: newY,
      width: newWidth,
      height: newHeight,
      style: {
        ...layer.style,
        image: {
          ...layer.style.image,
          src: newImageUrl
        }
      }
    };
  }
}

export const imageReplacementEngine = new ImageReplacementEngine();
