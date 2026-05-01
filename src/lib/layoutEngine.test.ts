import { describe, it, expect, beforeEach } from 'vitest';
import { LayoutEngine, layoutEngine } from './layoutEngine';
import type { DesignLayer, LayoutConstraints } from '@/types';

describe('LayoutEngine', () => {
  let engine: LayoutEngine;

  beforeEach(() => {
    engine = new LayoutEngine();
  });

  const createTestLayer = (id: string, x: number, y: number, width: number, height: number): DesignLayer => ({
    id,
    type: 'rectangle',
    name: `Layer ${id}`,
    x, y, width, height,
    rotation: 0, opacity: 1, visible: true, locked: false, zIndex: 0,
    style: {}
  });

  const defaultConstraints: LayoutConstraints = {
    width: 800,
    height: 600,
    padding: { top: 20, right: 20, bottom: 20, left: 20 },
    spacing: 16,
    alignment: 'center'
  };

  describe('getAvailableAlgorithms', () => {
    it('应该返回所有可用的算法', () => {
      const algorithms = engine.getAvailableAlgorithms();
      
      expect(algorithms.length).toBeGreaterThan(0);
      expect(algorithms.some(a => a.name === 'Auto Layout')).toBe(true);
      expect(algorithms.some(a => a.name === 'Grid Layout')).toBe(true);
      expect(algorithms.some(a => a.name === 'Flex Layout')).toBe(true);
    });
  });

  describe('registerAlgorithm', () => {
    it('应该能够注册新的算法', () => {
      const customAlgorithm = {
        name: 'Custom Test Algorithm',
        description: '测试用的自定义算法',
        execute: (layers: DesignLayer[], constraints: LayoutConstraints) => ({
          layers,
          metadata: {
            algorithm: 'Custom Test Algorithm',
            executionTime: 0,
            adjustments: 0
          }
        })
      };

      engine.registerAlgorithm(customAlgorithm);
      
      const algorithms = engine.getAvailableAlgorithms();
      expect(algorithms.some(a => a.name === 'Custom Test Algorithm')).toBe(true);
    });
  });

  describe('execute', () => {
    it('应该执行默认的 auto 布局', () => {
      const layers = [createTestLayer('1', 0, 0, 100, 100)];
      const result = engine.execute(layers, defaultConstraints);
      
      expect(result.layers.length).toBe(1);
      expect(result.metadata.algorithm).toBe('Auto Layout');
      expect(result.metadata.executionTime).toBeGreaterThanOrEqual(0);
    });

    it('应该对空图层数组不进行任何调整', () => {
      const result = engine.execute([], defaultConstraints);
      
      expect(result.layers.length).toBe(0);
      expect(result.metadata.adjustments).toBe(0);
    });

    it('应该忽略不可见和锁定的图层', () => {
      const layers: DesignLayer[] = [
        { ...createTestLayer('1', 0, 0, 100, 100), visible: false },
        { ...createTestLayer('2', 0, 0, 100, 100), locked: true }
      ];
      
      const result = engine.execute(layers, defaultConstraints);
      
      expect(result.layers[0].x).toBe(0);
      expect(result.layers[1].x).toBe(0);
    });

    it('对不存在的算法应该使用默认算法', () => {
      const layers = [createTestLayer('1', 0, 0, 100, 100)];
      const result = engine.execute(layers, defaultConstraints, 'non-existent-algorithm');
      
      expect(result.metadata.algorithm).toBe('Auto Layout');
    });
  });

  describe('GridLayoutAlgorithm', () => {
    it('应该将图层排列在网格中', () => {
      const layers = [
        createTestLayer('1', 0, 0, 100, 100),
        createTestLayer('2', 0, 0, 100, 100),
        createTestLayer('3', 0, 0, 100, 100),
        createTestLayer('4', 0, 0, 100, 100)
      ];
      
      const result = engine.execute(layers, defaultConstraints, 'grid');
      
      expect(result.metadata.algorithm).toBe('Grid Layout');
      expect(result.metadata.adjustments).toBeGreaterThan(0);
    });

    it('应该考虑 padding 和 spacing', () => {
      const layers = [
        createTestLayer('1', 0, 0, 50, 50),
        createTestLayer('2', 0, 0, 50, 50)
      ];
      
      const customConstraints: LayoutConstraints = {
        width: 200,
        height: 100,
        padding: { top: 10, right: 10, bottom: 10, left: 10 },
        spacing: 10,
        alignment: 'center'
      };
      
      const result = engine.execute(layers, customConstraints, 'grid');
      
      expect(result.layers[0].x).toBeGreaterThanOrEqual(10);
      expect(result.layers[0].y).toBeGreaterThanOrEqual(10);
    });
  });

  describe('FlexLayoutAlgorithm - Vertical', () => {
    it('应该将图层垂直排列', () => {
      const layers = [
        createTestLayer('1', 0, 0, 200, 50),
        createTestLayer('2', 0, 0, 200, 50),
        createTestLayer('3', 0, 0, 200, 50)
      ];
      
      const result = engine.execute(layers, defaultConstraints, 'flex-vertical');
      
      expect(result.metadata.algorithm).toBe('Flex Layout');
      
      expect(result.layers[1].y).toBeGreaterThan(result.layers[0].y);
      expect(result.layers[2].y).toBeGreaterThan(result.layers[1].y);
    });

    it('应该在居中对齐时将图层水平居中', () => {
      const layers = [
        { ...createTestLayer('1', 0, 0, 100, 50), zIndex: 0 }
      ];
      
      const customConstraints: LayoutConstraints = {
        ...defaultConstraints,
        alignment: 'center'
      };
      
      const result = engine.execute(layers, customConstraints, 'flex-vertical');
      
      const availableWidth = customConstraints.width - customConstraints.padding.left - customConstraints.padding.right;
      const expectedX = customConstraints.padding.left + (availableWidth - 100) / 2;
      
      expect(result.layers[0].x).toBeCloseTo(expectedX);
    });

    it('应该在左对齐时将图层左对齐', () => {
      const layers = [
        { ...createTestLayer('1', 0, 0, 100, 50), zIndex: 0 }
      ];
      
      const customConstraints: LayoutConstraints = {
        ...defaultConstraints,
        alignment: 'left'
      };
      
      const result = engine.execute(layers, customConstraints, 'flex-vertical');
      
      expect(result.layers[0].x).toBe(customConstraints.padding.left);
    });
  });

  describe('FlexLayoutAlgorithm - Horizontal', () => {
    it('应该将图层水平排列', () => {
      const layers = [
        createTestLayer('1', 0, 0, 50, 100),
        createTestLayer('2', 0, 0, 50, 100),
        createTestLayer('3', 0, 0, 50, 100)
      ];
      
      const result = engine.execute(layers, defaultConstraints, 'flex-horizontal');
      
      expect(result.metadata.algorithm).toBe('Flex Layout');
      
      expect(result.layers[1].x).toBeGreaterThan(result.layers[0].x);
      expect(result.layers[2].x).toBeGreaterThan(result.layers[1].x);
    });

    it('应该在居中对齐时将图层垂直居中', () => {
      const layers = [
        { ...createTestLayer('1', 0, 0, 50, 100), zIndex: 0 }
      ];
      
      const customConstraints: LayoutConstraints = {
        ...defaultConstraints,
        alignment: 'center'
      };
      
      const result = engine.execute(layers, customConstraints, 'flex-horizontal');
      
      const availableHeight = customConstraints.height - customConstraints.padding.top - customConstraints.padding.bottom;
      const expectedY = customConstraints.padding.top + (availableHeight - 100) / 2;
      
      expect(result.layers[0].y).toBeCloseTo(expectedY);
    });
  });

  describe('smartLayout', () => {
    it('对单个图层应该使用 auto 布局', () => {
      const layers = [createTestLayer('1', 0, 0, 100, 100)];
      const result = engine.smartLayout(layers, defaultConstraints);
      
      expect(result.metadata.algorithm).toBe('Auto Layout');
    });

    it('对多个相似尺寸的图层应该使用 grid 布局', () => {
      const layers = [
        { ...createTestLayer('1', 0, 0, 100, 100), zIndex: 0 },
        { ...createTestLayer('2', 0, 0, 105, 100), zIndex: 1 },
        { ...createTestLayer('3', 0, 0, 100, 95), zIndex: 2 },
        { ...createTestLayer('4', 0, 0, 100, 100), zIndex: 3 }
      ];
      
      const result = engine.smartLayout(layers, defaultConstraints);
      
      expect(result.metadata.algorithm).toBe('Grid Layout');
    });

    it('对尺寸差异大的图层应该使用 flex 布局', () => {
      const layers = [
        { ...createTestLayer('1', 0, 0, 200, 50), zIndex: 0 },
        { ...createTestLayer('2', 0, 0, 300, 100), zIndex: 1 }
      ];
      
      const result = engine.smartLayout(layers, defaultConstraints);
      
      expect(result.metadata.algorithm).toBe('Flex Layout');
    });
  });

  describe('单例实例', () => {
    it('应该导出预配置的单例实例', () => {
      expect(layoutEngine).toBeInstanceOf(LayoutEngine);
      
      const algorithms = layoutEngine.getAvailableAlgorithms();
      expect(algorithms.length).toBeGreaterThan(0);
    });
  });

  describe('performance', () => {
    it('应该在合理时间内执行布局', () => {
      const layers = Array.from({ length: 100 }, (_, i) => 
        createTestLayer(`layer-${i}`, Math.random() * 100, Math.random() * 100, 50, 50)
      );
      
      const result = engine.execute(layers, defaultConstraints, 'grid');
      
      expect(result.metadata.executionTime).toBeLessThan(100);
    });
  });
});
