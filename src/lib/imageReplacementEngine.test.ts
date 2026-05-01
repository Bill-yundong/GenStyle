import { describe, it, expect, beforeEach, vi } from 'vitest';
import { ImageReplacementEngine, imageReplacementEngine } from './imageReplacementEngine';
import type { DesignLayer } from '@/types';

describe('ImageReplacementEngine', () => {
  let engine: ImageReplacementEngine;

  beforeEach(() => {
    engine = new ImageReplacementEngine();
  });

  const createTestImageLayer = (id: string, imageSrc: string, tags?: string[]): DesignLayer => ({
    id,
    type: 'image',
    name: `Image ${id}`,
    x: 0,
    y: 0,
    width: 200,
    height: 150,
    rotation: 0,
    opacity: 1,
    visible: true,
    locked: false,
    zIndex: 0,
    style: {
      image: {
        src: imageSrc,
        objectFit: 'cover'
      }
    },
    metadata: tags ? { tags } : undefined
  });

  const createTestRectangleLayer = (id: string): DesignLayer => ({
    id,
    type: 'rectangle',
    name: `Rectangle ${id}`,
    x: 0,
    y: 0,
    width: 100,
    height: 100,
    rotation: 0,
    opacity: 1,
    visible: true,
    locked: false,
    zIndex: 0,
    style: {
      fill: '#ff0000'
    }
  });

  describe('generatePlaceholder', () => {
    it('应该生成有效的占位图像 URL', () => {
      const url = engine.generatePlaceholder();
      
      expect(url).toContain('picsum.photos');
    });

    it('应该使用指定的尺寸', () => {
      const url = engine.generatePlaceholder({ width: 400, height: 300 });
      
      expect(url).toContain('/400/300');
    });

    it('每次调用应该生成不同的图像', () => {
      const url1 = engine.generatePlaceholder();
      const url2 = engine.generatePlaceholder();
      
      expect(url1).not.toBe(url2);
    });
  });

  describe('replaceSingleImage', () => {
    it('应该替换指定图层的图像', () => {
      const originalImage = 'https://example.com/old.jpg';
      const newImage = 'https://example.com/new.jpg';
      
      const layers = [
        createTestImageLayer('img1', originalImage),
        createTestRectangleLayer('rect1')
      ];
      
      const result = engine.replaceSingleImage(layers, 'img1', newImage);
      
      expect(result.layers[0].style.image?.src).toBe(newImage);
      expect(result.metadata.imagesReplaced).toBe(1);
      expect(result.metadata.layersModified).toBe(1);
      expect(result.replacedImages.length).toBe(1);
      expect(result.replacedImages[0].oldImage).toBe(originalImage);
      expect(result.replacedImages[0].newImage).toBe(newImage);
    });

    it('不应该影响其他图层', () => {
      const layers = [
        createTestImageLayer('img1', 'https://example.com/img1.jpg'),
        createTestImageLayer('img2', 'https://example.com/img2.jpg')
      ];
      
      const result = engine.replaceSingleImage(layers, 'img1', 'https://example.com/new.jpg');
      
      expect(result.layers[0].style.image?.src).toBe('https://example.com/new.jpg');
      expect(result.layers[1].style.image?.src).toBe('https://example.com/img2.jpg');
    });

    it('对不存在的图层 ID 应该不进行任何替换', () => {
      const layers = [
        createTestImageLayer('img1', 'https://example.com/old.jpg')
      ];
      
      const result = engine.replaceSingleImage(layers, 'non-existent', 'https://example.com/new.jpg');
      
      expect(result.layers[0].style.image?.src).toBe('https://example.com/old.jpg');
      expect(result.metadata.imagesReplaced).toBe(0);
    });

    it('应该在嵌套的子图层中查找并替换', () => {
      const layers: DesignLayer[] = [
        {
          id: 'group',
          type: 'group',
          name: 'Group',
          x: 0,
          y: 0,
          width: 200,
          height: 200,
          rotation: 0,
          opacity: 1,
          visible: true,
          locked: false,
          zIndex: 0,
          style: {},
          children: [
            createTestImageLayer('nested-img', 'https://example.com/old.jpg')
          ]
        }
      ];
      
      const result = engine.replaceSingleImage(layers, 'nested-img', 'https://example.com/new.jpg');
      
      expect((result.layers[0] as any).children[0].style.image?.src).toBe('https://example.com/new.jpg');
      expect(result.metadata.imagesReplaced).toBe(1);
    });
  });

  describe('replaceAllImages', () => {
    it('应该替换所有图像图层', () => {
      const layers = [
        createTestImageLayer('img1', 'https://example.com/img1.jpg'),
        createTestImageLayer('img2', 'https://example.com/img2.jpg'),
        createTestRectangleLayer('rect1')
      ];
      
      const result = engine.replaceAllImages(layers, (_, index) => `https://example.com/new-${index}.jpg`);
      
      expect(result.layers[0].style.image?.src).toBe('https://example.com/new-0.jpg');
      expect(result.layers[1].style.image?.src).toBe('https://example.com/new-1.jpg');
      expect(result.metadata.imagesReplaced).toBe(2);
    });

    it('应该将索引传递给生成器函数', () => {
      const layers = [
        createTestImageLayer('img1', 'old1.jpg'),
        createTestImageLayer('img2', 'old2.jpg'),
        createTestImageLayer('img3', 'old3.jpg')
      ];
      
      const generator = vi.fn((_, index) => `new-${index}.jpg`);
      engine.replaceAllImages(layers, generator);
      
      expect(generator).toHaveBeenCalledTimes(3);
      expect(generator).toHaveBeenNthCalledWith(1, 'old1.jpg', 0);
      expect(generator).toHaveBeenNthCalledWith(2, 'old2.jpg', 1);
      expect(generator).toHaveBeenNthCalledWith(3, 'old3.jpg', 2);
    });
  });

  describe('replaceImagesByTag', () => {
    it('应该替换具有指定标签的图像', () => {
      const layers = [
        createTestImageLayer('img1', 'https://example.com/bg.jpg', ['background']),
        createTestImageLayer('img2', 'https://example.com/product.jpg', ['product']),
        createTestImageLayer('img3', 'https://example.com/bg2.jpg', ['background'])
      ];
      
      const result = engine.replaceImagesByTag(layers, 'background', 'https://example.com/new-bg.jpg');
      
      expect(result.layers[0].style.image?.src).toBe('https://example.com/new-bg.jpg');
      expect(result.layers[1].style.image?.src).toBe('https://example.com/product.jpg');
      expect(result.layers[2].style.image?.src).toBe('https://example.com/new-bg.jpg');
      expect(result.metadata.imagesReplaced).toBe(2);
    });

    it('对没有匹配标签的图层应该不进行任何替换', () => {
      const layers = [
        createTestImageLayer('img1', 'https://example.com/img.jpg', ['product'])
      ];
      
      const result = engine.replaceImagesByTag(layers, 'background', 'https://example.com/new.jpg');
      
      expect(result.layers[0].style.image?.src).toBe('https://example.com/img.jpg');
      expect(result.metadata.imagesReplaced).toBe(0);
    });
  });

  describe('extractAllImageLayers', () => {
    it('应该提取所有图像图层', () => {
      const layers = [
        createTestImageLayer('img1', 'https://example.com/img1.jpg'),
        createTestRectangleLayer('rect1'),
        createTestImageLayer('img2', 'https://example.com/img2.jpg')
      ];
      
      const imageLayers = engine.extractAllImageLayers(layers);
      
      expect(imageLayers.length).toBe(2);
      expect(imageLayers[0].id).toBe('img1');
      expect(imageLayers[1].id).toBe('img2');
    });

    it('应该从嵌套图层中提取图像', () => {
      const layers: DesignLayer[] = [
        createTestRectangleLayer('rect1'),
        {
          id: 'group',
          type: 'group',
          name: 'Group',
          x: 0,
          y: 0,
          width: 200,
          height: 200,
          rotation: 0,
          opacity: 1,
          visible: true,
          locked: false,
          zIndex: 0,
          style: {},
          children: [
            createTestImageLayer('nested-img', 'https://example.com/nested.jpg')
          ]
        }
      ];
      
      const imageLayers = engine.extractAllImageLayers(layers);
      
      expect(imageLayers.length).toBe(1);
      expect(imageLayers[0].id).toBe('nested-img');
    });

    it('对空图层数组应该返回空数组', () => {
      const imageLayers = engine.extractAllImageLayers([]);
      expect(imageLayers.length).toBe(0);
    });
  });

  describe('createReplacementVariations', () => {
    it('应该生成多个图像变体', () => {
      const variations = engine.createReplacementVariations('https://example.com/original.jpg');
      
      expect(variations.length).toBe(5);
      variations.forEach(url => {
        expect(url).toContain('picsum.photos');
      });
    });

    it('所有变体应该是唯一的', () => {
      const variations = engine.createReplacementVariations('test.jpg');
      const uniqueUrls = new Set(variations);
      
      expect(uniqueUrls.size).toBe(variations.length);
    });

    it('应该使用指定的尺寸', () => {
      const variations = engine.createReplacementVariations('test.jpg', {
        width: 500,
        height: 400
      });
      
      variations.forEach(url => {
        expect(url).toContain('/500/400');
      });
    });
  });

  describe('batchUpdateImageStyles', () => {
    it('应该批量更新所有图像的样式', () => {
      const layers = [
        createTestImageLayer('img1', 'https://example.com/img1.jpg'),
        createTestImageLayer('img2', 'https://example.com/img2.jpg')
      ];
      
      const result = engine.batchUpdateImageStyles(layers, {
        objectFit: 'contain'
      });
      
      expect(result.layers[0].style.image?.objectFit).toBe('contain');
      expect(result.layers[1].style.image?.objectFit).toBe('contain');
      expect(result.metadata.imagesReplaced).toBe(2);
    });

    it('不应该更改图像源', () => {
      const originalUrl = 'https://example.com/img.jpg';
      const layers = [createTestImageLayer('img1', originalUrl)];
      
      const result = engine.batchUpdateImageStyles(layers, {
        objectFit: 'fill'
      });
      
      expect(result.layers[0].style.image?.src).toBe(originalUrl);
    });
  });

  describe('autoAdjustImageLayer', () => {
    it('应该根据目标尺寸自动调整图层', () => {
      const layer = createTestImageLayer('img1', 'https://example.com/img.jpg');
      layer.width = 200;
      layer.height = 200;
      layer.x = 50;
      layer.y = 50;
      
      const result = engine.autoAdjustImageLayer(layer, 'https://example.com/new.jpg', 150, 100);
      
      expect(result.style.image?.src).toBe('https://example.com/new.jpg');
    });

    it('应该保持宽高比', () => {
      const layer = createTestImageLayer('img1', 'test.jpg');
      layer.width = 400;
      layer.height = 200;
      
      const result = engine.autoAdjustImageLayer(layer, 'new.jpg', 200, 150);
      
      const originalRatio = 400 / 200;
      const newRatio = result.width / result.height;
      
      expect(newRatio).toBeCloseTo(originalRatio);
    });
  });

  describe('单例实例', () => {
    it('应该导出预配置的单例实例', () => {
      expect(imageReplacementEngine).toBeInstanceOf(ImageReplacementEngine);
    });
  });
});
