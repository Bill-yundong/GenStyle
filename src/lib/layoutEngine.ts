import type { DesignLayer, LayoutConstraints } from '@/types';
import { v4 as uuidv4 } from 'uuid';

export interface LayoutResult {
  layers: DesignLayer[];
  metadata: {
    algorithm: string;
    executionTime: number;
    adjustments: number;
  };
}

export interface LayoutAlgorithm {
  name: string;
  description: string;
  execute(layers: DesignLayer[], constraints: LayoutConstraints): LayoutResult;
}

class AutoLayoutAlgorithm implements LayoutAlgorithm {
  name = 'Auto Layout';
  description = '自动布局算法，根据约束条件智能调整图层位置和大小';

  execute(layers: DesignLayer[], constraints: LayoutConstraints): LayoutResult {
    const startTime = performance.now();
    let adjustments = 0;
    
    const sortedLayers = [...layers].sort((a, b) => a.zIndex - b.zIndex);
    const visibleLayers = sortedLayers.filter(l => l.visible && !l.locked);
    
    if (visibleLayers.length === 0) {
      return {
        layers,
        metadata: {
          algorithm: this.name,
          executionTime: performance.now() - startTime,
          adjustments: 0
        }
      };
    }
    
    const availableWidth = constraints.width - constraints.padding.left - constraints.padding.right;
    const availableHeight = constraints.height - constraints.padding.top - constraints.padding.bottom;
    
    const resultLayers = layers.map(layer => {
      if (!visibleLayers.includes(layer)) return layer;
      
      let newLayer = { ...layer };
      
      if (newLayer.metadata?.constraints) {
        const constraints = newLayer.metadata.constraints;
        
        if (constraints.horizontal === 'scale') {
          newLayer.width = availableWidth;
          adjustments++;
        }
        if (constraints.vertical === 'scale') {
          newLayer.height = availableHeight;
          adjustments++;
        }
      }
      
      return newLayer;
    });
    
    return {
      layers: resultLayers,
      metadata: {
        algorithm: this.name,
        executionTime: performance.now() - startTime,
        adjustments
      }
    };
  }
}

class GridLayoutAlgorithm implements LayoutAlgorithm {
  name = 'Grid Layout';
  description = '网格布局算法，将图层均匀排列在网格中';

  execute(layers: DesignLayer[], constraints: LayoutConstraints): LayoutResult {
    const startTime = performance.now();
    let adjustments = 0;
    
    const sortedLayers = [...layers].sort((a, b) => a.zIndex - b.zIndex);
    const visibleLayers = sortedLayers.filter(l => l.visible && !l.locked);
    
    if (visibleLayers.length === 0) {
      return {
        layers,
        metadata: {
          algorithm: this.name,
          executionTime: performance.now() - startTime,
          adjustments: 0
        }
      };
    }
    
    const availableWidth = constraints.width - constraints.padding.left - constraints.padding.right;
    const availableHeight = constraints.height - constraints.padding.top - constraints.padding.bottom;
    
    const itemCount = visibleLayers.length;
    const cols = Math.ceil(Math.sqrt(itemCount * (availableWidth / availableHeight)));
    const rows = Math.ceil(itemCount / cols);
    
    const cellWidth = (availableWidth - constraints.spacing * (cols - 1)) / cols;
    const cellHeight = (availableHeight - constraints.spacing * (rows - 1)) / rows;
    
    const resultLayers = layers.map(layer => {
      if (!visibleLayers.includes(layer)) return layer;
      
      const index = visibleLayers.indexOf(layer);
      const col = index % cols;
      const row = Math.floor(index / cols);
      
      const newLayer = {
        ...layer,
        x: constraints.padding.left + col * (cellWidth + constraints.spacing),
        y: constraints.padding.top + row * (cellHeight + constraints.spacing),
        width: Math.min(layer.width, cellWidth),
        height: Math.min(layer.height, cellHeight)
      };
      
      adjustments += 4;
      
      return newLayer;
    });
    
    return {
      layers: resultLayers,
      metadata: {
        algorithm: this.name,
        executionTime: performance.now() - startTime,
        adjustments
      }
    };
  }
}

class FlexLayoutAlgorithm implements LayoutAlgorithm {
  name = 'Flex Layout';
  description = '弹性布局算法，支持水平和垂直方向的弹性排列';

  private direction: 'horizontal' | 'vertical' = 'vertical';

  constructor(direction: 'horizontal' | 'vertical' = 'vertical') {
    this.direction = direction;
  }

  execute(layers: DesignLayer[], constraints: LayoutConstraints): LayoutResult {
    const startTime = performance.now();
    let adjustments = 0;
    
    const sortedLayers = [...layers].sort((a, b) => a.zIndex - b.zIndex);
    const visibleLayers = sortedLayers.filter(l => l.visible && !l.locked);
    
    if (visibleLayers.length === 0) {
      return {
        layers,
        metadata: {
          algorithm: this.name,
          executionTime: performance.now() - startTime,
          adjustments: 0
        }
      };
    }
    
    const availableWidth = constraints.width - constraints.padding.left - constraints.padding.right;
    const availableHeight = constraints.height - constraints.padding.top - constraints.padding.bottom;
    
    if (this.direction === 'vertical') {
      const totalHeight = visibleLayers.reduce((sum, l) => sum + l.height, 0);
      const totalSpacing = constraints.spacing * (visibleLayers.length - 1);
      const contentHeight = totalHeight + totalSpacing;
      
      let startY = constraints.padding.top + Math.max(0, (availableHeight - contentHeight) / 2);
      
      if (constraints.alignment === 'top') {
        startY = constraints.padding.top;
      } else if (constraints.alignment === 'bottom') {
        startY = constraints.padding.top + Math.max(0, availableHeight - contentHeight);
      }
      
      const resultLayers = layers.map(layer => {
        if (!visibleLayers.includes(layer)) return layer;
        
        let x: number;
        if (constraints.alignment === 'center') {
          x = constraints.padding.left + (availableWidth - layer.width) / 2;
        } else if (constraints.alignment === 'right') {
          x = constraints.padding.left + availableWidth - layer.width;
        } else {
          x = constraints.padding.left;
        }
        
        const newLayer = {
          ...layer,
          x,
          y: startY
        };
        
        startY += layer.height + constraints.spacing;
        adjustments += 2;
        
        return newLayer;
      });
      
      return {
        layers: resultLayers,
        metadata: {
          algorithm: this.name,
          executionTime: performance.now() - startTime,
          adjustments
        }
      };
    } else {
      const totalWidth = visibleLayers.reduce((sum, l) => sum + l.width, 0);
      const totalSpacing = constraints.spacing * (visibleLayers.length - 1);
      const contentWidth = totalWidth + totalSpacing;
      
      let startX = constraints.padding.left + Math.max(0, (availableWidth - contentWidth) / 2);
      
      if (constraints.alignment === 'left') {
        startX = constraints.padding.left;
      } else if (constraints.alignment === 'right') {
        startX = constraints.padding.left + Math.max(0, availableWidth - contentWidth);
      }
      
      const resultLayers = layers.map(layer => {
        if (!visibleLayers.includes(layer)) return layer;
        
        let y: number;
        if (constraints.alignment === 'center') {
          y = constraints.padding.top + (availableHeight - layer.height) / 2;
        } else if (constraints.alignment === 'bottom') {
          y = constraints.padding.top + availableHeight - layer.height;
        } else {
          y = constraints.padding.top;
        }
        
        const newLayer = {
          ...layer,
          x: startX,
          y
        };
        
        startX += layer.width + constraints.spacing;
        adjustments += 2;
        
        return newLayer;
      });
      
      return {
        layers: resultLayers,
        metadata: {
          algorithm: this.name,
          executionTime: performance.now() - startTime,
          adjustments
        }
      };
    }
  }
}

export class LayoutEngine {
  private algorithms: Map<string, LayoutAlgorithm> = new Map();

  constructor() {
    this.algorithms.set('auto', new AutoLayoutAlgorithm());
    this.algorithms.set('grid', new GridLayoutAlgorithm());
    this.algorithms.set('flex-vertical', new FlexLayoutAlgorithm('vertical'));
    this.algorithms.set('flex-horizontal', new FlexLayoutAlgorithm('horizontal'));
  }

  registerAlgorithm(algorithm: LayoutAlgorithm): void {
    this.algorithms.set(algorithm.name.toLowerCase().replace(/\s+/g, '-'), algorithm);
  }

  getAvailableAlgorithms(): { name: string; description: string }[] {
    return Array.from(this.algorithms.values()).map(a => ({
      name: a.name,
      description: a.description
    }));
  }

  execute(
    layers: DesignLayer[],
    constraints: LayoutConstraints,
    algorithm: string = 'auto'
  ): LayoutResult {
    const algo = this.algorithms.get(algorithm);
    
    if (!algo) {
      console.warn(`Algorithm "${algorithm}" not found, using default auto layout`);
      return this.algorithms.get('auto')!.execute(layers, constraints);
    }
    
    return algo.execute(layers, constraints);
  }

  smartLayout(
    layers: DesignLayer[],
    constraints: LayoutConstraints
  ): LayoutResult {
    const visibleLayers = layers.filter(l => l.visible && !l.locked);
    
    if (visibleLayers.length <= 1) {
      return this.execute(layers, constraints, 'auto');
    }
    
    const hasSimilarSizes = this.checkSimilarSizes(visibleLayers);
    
    if (visibleLayers.length >= 4 && hasSimilarSizes) {
      return this.execute(layers, constraints, 'grid');
    }
    
    return this.execute(layers, constraints, 'flex-vertical');
  }

  private checkSimilarSizes(layers: DesignLayer[]): boolean {
    if (layers.length < 2) return true;
    
    const widths = layers.map(l => l.width);
    const heights = layers.map(l => l.height);
    
    const avgWidth = widths.reduce((a, b) => a + b, 0) / widths.length;
    const avgHeight = heights.reduce((a, b) => a + b, 0) / heights.length;
    
    const widthVariance = widths.reduce((sum, w) => sum + Math.pow(w - avgWidth, 2), 0) / widths.length;
    const heightVariance = heights.reduce((sum, h) => sum + Math.pow(h - avgHeight, 2), 0) / heights.length;
    
    const widthStdDev = Math.sqrt(widthVariance);
    const heightStdDev = Math.sqrt(heightVariance);
    
    return widthStdDev / avgWidth < 0.3 && heightStdDev / avgHeight < 0.3;
  }
}

export const layoutEngine = new LayoutEngine();
