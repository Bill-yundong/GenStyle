import { describe, it, expect, beforeEach } from 'vitest';
import { LayerAnalyzer, layerAnalyzer } from './layerAnalyzer';
import type { DesignLayer } from '@/types';

describe('LayerAnalyzer', () => {
  let analyzer: LayerAnalyzer;

  beforeEach(() => {
    analyzer = new LayerAnalyzer();
  });

  const createTestLayer = (overrides: Partial<DesignLayer> = {}): DesignLayer => ({
    id: 'layer-' + Math.random().toString(36).substr(2, 9),
    type: 'rectangle',
    name: 'Test Layer',
    x: 0,
    y: 0,
    width: 100,
    height: 100,
    rotation: 0,
    opacity: 1,
    visible: true,
    locked: false,
    zIndex: 0,
    style: {},
    ...overrides
  });

  describe('analyzeLayer', () => {
    it('应该正确分析基础图层属性', () => {
      const layer = createTestLayer({
        id: 'test-layer',
        name: 'My Test Layer',
        type: 'text',
        x: 50,
        y: 60,
        width: 200,
        height: 50,
        zIndex: 5
      });

      const analysis = analyzer.analyzeLayer(layer);

      expect(analysis.layerId).toBe('test-layer');
      expect(analysis.layerName).toBe('My Test Layer');
      expect(analysis.layerType).toBe('text');
      expect(analysis.depth).toBe(0);
      expect(analysis.zIndex).toBe(5);
      expect(analysis.boundingBox).toEqual({
        x: 50,
        y: 60,
        width: 200,
        height: 50
      });
    });

    it('应该正确识别样式特征', () => {
      const layerWithAllFeatures = createTestLayer({
        style: {
          fill: '#ff0000',
          stroke: '#00ff00',
          strokeWidth: 2,
          shadows: [{ x: 2, y: 2, blur: 4, spread: 0, color: '#000000', inset: false }],
          text: {
            fontFamily: 'Arial',
            fontSize: 16,
            fontWeight: 400,
            lineHeight: 1.5,
            letterSpacing: 0,
            textAlign: 'left',
            color: '#000000',
            content: 'Test'
          }
        }
      });

      const analysis = analyzer.analyzeLayer(layerWithAllFeatures);

      expect(analysis.styleFeatures.hasFill).toBe(true);
      expect(analysis.styleFeatures.hasStroke).toBe(true);
      expect(analysis.styleFeatures.hasShadow).toBe(true);
      expect(analysis.styleFeatures.hasText).toBe(true);
      expect(analysis.styleFeatures.hasImage).toBe(false);
    });

    it('应该正确计算视觉权重', () => {
      const smallLayer = createTestLayer({ width: 10, height: 10 });
      const largeLayer = createTestLayer({ width: 1000, height: 1000 });

      const smallAnalysis = analyzer.analyzeLayer(smallLayer);
      const largeAnalysis = analyzer.analyzeLayer(largeLayer);

      expect(largeAnalysis.visualWeight).toBeGreaterThan(smallAnalysis.visualWeight);
    });

    it('应该正确推断设计意图 - 大标题', () => {
      const headingLayer = createTestLayer({
        type: 'text',
        style: {
          text: {
            fontFamily: 'Arial',
            fontSize: 48,
            fontWeight: 700,
            lineHeight: 1.2,
            letterSpacing: 0,
            textAlign: 'left',
            color: '#000000',
            content: 'Main Title'
          }
        }
      });

      const analysis = analyzer.analyzeLayer(headingLayer);
      expect(analysis.inferredIntent).toBe('heading');
    });

    it('应该正确推断设计意图 - CTA按钮', () => {
      const ctaLayer = createTestLayer({
        type: 'text',
        style: {
          text: {
            fontFamily: 'Arial',
            fontSize: 16,
            fontWeight: 600,
            lineHeight: 1.5,
            letterSpacing: 0,
            textAlign: 'center',
            color: '#ffffff',
            content: '点击了解更多'
          }
        }
      });

      const analysis = analyzer.analyzeLayer(ctaLayer);
      expect(analysis.inferredIntent).toBe('cta');
    });

    it('应该正确推断设计意图 - 图像', () => {
      const imageLayer = createTestLayer({
        type: 'image',
        width: 600,
        height: 600,
        style: {
          image: {
            src: 'https://example.com/image.jpg',
            objectFit: 'cover'
          }
        }
      });

      const analysis = analyzer.analyzeLayer(imageLayer);
      expect(analysis.inferredIntent).toBe('hero-image');
    });
  });

  describe('analyzeAllLayers', () => {
    it('应该分析所有图层', () => {
      const layers = [
        createTestLayer({ id: 'layer1' }),
        createTestLayer({ id: 'layer2' }),
        createTestLayer({ id: 'layer3' })
      ];

      const analyses = analyzer.analyzeAllLayers(layers);

      expect(analyses.length).toBe(3);
      expect(analyses[0].layerId).toBe('layer1');
      expect(analyses[1].layerId).toBe('layer2');
      expect(analyses[2].layerId).toBe('layer3');
    });

    it('应该正确识别兄弟图层关系', () => {
      const layers = [
        createTestLayer({ id: 'sibling1' }),
        createTestLayer({ id: 'sibling2' }),
        createTestLayer({ id: 'sibling3' })
      ];

      const analyses = analyzer.analyzeAllLayers(layers);

      const firstAnalysis = analyses.find(a => a.layerId === 'sibling1')!;
      expect(firstAnalysis.relationships.siblings).toContain('sibling2');
      expect(firstAnalysis.relationships.siblings).toContain('sibling3');
      expect(firstAnalysis.relationships.siblings).not.toContain('sibling1');
    });

    it('应该正确分析嵌套图层结构', () => {
      const layers = [
        {
          ...createTestLayer({ id: 'parent' }),
          children: [
            createTestLayer({ id: 'child1' }),
            createTestLayer({ id: 'child2' })
          ]
        }
      ];

      const analyses = analyzer.analyzeAllLayers(layers);

      expect(analyses.length).toBe(3);

      const parentAnalysis = analyses.find(a => a.layerId === 'parent')!;
      expect(parentAnalysis.depth).toBe(0);
      expect(parentAnalysis.relationships.children).toContain('child1');
      expect(parentAnalysis.relationships.children).toContain('child2');

      const childAnalysis = analyses.find(a => a.layerId === 'child1')!;
      expect(childAnalysis.depth).toBe(1);
      expect(childAnalysis.relationships.parentId).toBe('parent');
    });
  });

  describe('analyzeDesign', () => {
    it('应该返回完整的设计分析', () => {
      const layers = [
        createTestLayer({ id: 'layer1', visible: true }),
        createTestLayer({ id: 'layer2', visible: true }),
        createTestLayer({ id: 'layer3', visible: false })
      ];

      const analysis = analyzer.analyzeDesign(layers);

      expect(analysis.totalLayers).toBe(3);
      expect(analysis.visibleLayers).toBe(2);
      expect(analysis.visualHierarchy.length).toBe(3);
    });

    it('应该正确识别单图层布局模式', () => {
      const layer = createTestLayer({ id: 'single-layer' });
      const analysis = analyzer.analyzeDesign([layer]);

      expect(analysis.layoutPattern).toBe('single');
    });

    it('应该正确估计设计用途 - Hero Section', () => {
      const layers = [
        createTestLayer({
          id: 'hero-image',
          type: 'image',
          width: 800,
          height: 400,
          style: {
            image: { src: 'https://example.com/hero.jpg', objectFit: 'cover' }
          }
        })
      ];

      const analysis = analyzer.analyzeDesign(layers);
      expect(analysis.estimatedPurpose).toBe('Hero Section');
    });
  });

  describe('getLayerByIntent', () => {
    it('应该根据意图查找图层', () => {
      const layers = [
        createTestLayer({
          id: 'heading',
          type: 'text',
          style: {
            text: {
              fontFamily: 'Arial',
              fontSize: 48,
              fontWeight: 700,
              lineHeight: 1.2,
              letterSpacing: 0,
              textAlign: 'left',
              color: '#000000',
              content: 'Title'
            }
          }
        }),
        createTestLayer({
          id: 'body',
          type: 'text',
          style: {
            text: {
              fontFamily: 'Arial',
              fontSize: 16,
              fontWeight: 400,
              lineHeight: 1.5,
              letterSpacing: 0,
              textAlign: 'left',
              color: '#000000',
              content: 'Body text'
            }
          }
        })
      ];

      const headingLayers = analyzer.getLayerByIntent(layers, 'heading');
      const bodyLayers = analyzer.getLayerByIntent(layers, 'body-text');

      expect(headingLayers.length).toBe(1);
      expect(headingLayers[0].id).toBe('heading');
      expect(bodyLayers.length).toBe(1);
      expect(bodyLayers[0].id).toBe('body');
    });
  });

  describe('suggestImprovements', () => {
    it('应该对多层设计建议使用图层组', () => {
      const layers = Array.from({ length: 15 }, (_, i) => 
        createTestLayer({ id: `layer-${i}` })
      );

      const analysis = analyzer.analyzeDesign(layers);
      const suggestions = analyzer.suggestImprovements(analysis);

      expect(suggestions.some(s => s.includes('图层组'))).toBe(true);
    });

    it('应该对多颜色设计建议统一配色', () => {
      const layers = [
        createTestLayer({ style: { fill: '#ff0000' } }),
        createTestLayer({ style: { fill: '#00ff00' } }),
        createTestLayer({ style: { fill: '#0000ff' } }),
        createTestLayer({ style: { fill: '#ffff00' } }),
        createTestLayer({ style: { fill: '#ff00ff' } }),
        createTestLayer({ style: { fill: '#00ffff' } }),
        createTestLayer({ style: { fill: '#880000' } }),
        createTestLayer({ style: { fill: '#008800' } }),
        createTestLayer({ style: { fill: '#000088' } })
      ];

      const analysis = analyzer.analyzeDesign(layers);
      const suggestions = analyzer.suggestImprovements(analysis);

      expect(suggestions.some(s => s.includes('配色方案'))).toBe(true);
    });

    it('应该对自由布局建议使用网格或列表', () => {
      const layers = [
        createTestLayer({ id: 'layer1', x: 10, y: 20, width: 100, height: 80 }),
        createTestLayer({ id: 'layer2', x: 150, y: 30, width: 120, height: 90 }),
        createTestLayer({ id: 'layer3', x: 50, y: 200, width: 80, height: 100 }),
        createTestLayer({ id: 'layer4', x: 200, y: 180, width: 150, height: 70 })
      ];

      const analysis = analyzer.analyzeDesign(layers);
      const suggestions = analyzer.suggestImprovements(analysis);

      expect(suggestions.some(s => s.includes('网格或列表'))).toBe(true);
    });
  });

  describe('单例实例', () => {
    it('应该导出预配置的单例实例', () => {
      expect(layerAnalyzer).toBeInstanceOf(LayerAnalyzer);
    });
  });
});
