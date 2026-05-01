import type { DesignLayer, LayerMetadata } from '@/types';

export interface LayerAnalysis {
  layerId: string;
  layerName: string;
  layerType: string;
  depth: number;
  zIndex: number;
  boundingBox: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
  metadata?: LayerMetadata;
  inferredIntent?: string;
  visualWeight: number;
  relationships: {
    parentId: string | null;
    siblings: string[];
    children: string[];
  };
  styleFeatures: {
    hasFill: boolean;
    hasStroke: boolean;
    hasShadow: boolean;
    hasText: boolean;
    hasImage: boolean;
  };
}

export interface DesignAnalysis {
  totalLayers: number;
  visibleLayers: number;
  maxDepth: number;
  visualHierarchy: LayerAnalysis[];
  colorSummary: {
    uniqueColors: number;
    dominantColors: string[];
  };
  layoutPattern: 'single' | 'grid' | 'list' | 'freeform';
  estimatedPurpose: string;
}

export class LayerAnalyzer {
  analyzeLayer(layer: DesignLayer, depth: number = 0, parentId: string | null = null): LayerAnalysis {
    const boundingBox = {
      x: layer.x,
      y: layer.y,
      width: layer.width,
      height: layer.height
    };

    const styleFeatures = {
      hasFill: !!layer.style.fill,
      hasStroke: !!layer.style.stroke && !!layer.style.strokeWidth,
      hasShadow: !!(layer.style.shadows && layer.style.shadows.length > 0),
      hasText: !!layer.style.text,
      hasImage: !!layer.style.image
    };

    const visualWeight = this.calculateVisualWeight(layer, styleFeatures);
    const inferredIntent = this.inferDesignIntent(layer, styleFeatures);

    const siblings: string[] = [];
    const children: string[] = layer.children?.map(c => c.id) || [];

    return {
      layerId: layer.id,
      layerName: layer.name,
      layerType: layer.type,
      depth,
      zIndex: layer.zIndex,
      boundingBox,
      metadata: layer.metadata,
      inferredIntent,
      visualWeight,
      relationships: {
        parentId,
        siblings,
        children
      },
      styleFeatures
    };
  }

  analyzeAllLayers(layers: DesignLayer[]): LayerAnalysis[] {
    const allAnalyses: LayerAnalysis[] = [];

    const analyzeRecursive = (layers: DesignLayer[], depth: number = 0, parentId: string | null = null) => {
      const layerIds = layers.map(l => l.id);

      for (const layer of layers) {
        const analysis = this.analyzeLayer(layer, depth, parentId);
        
        const siblings = layerIds.filter(id => id !== layer.id);
        analysis.relationships.siblings = siblings;
        
        allAnalyses.push(analysis);

        if (layer.children && layer.children.length > 0) {
          analyzeRecursive(layer.children, depth + 1, layer.id);
        }
      }
    };

    analyzeRecursive(layers);
    return allAnalyses;
  }

  analyzeDesign(layers: DesignLayer[]): DesignAnalysis {
    const layerAnalyses = this.analyzeAllLayers(layers);
    const visibleLayers = layers.filter(l => l.visible);
    
    const maxDepth = this.calculateMaxDepth(layers);
    const uniqueColors = this.extractUniqueColors(layers);
    const dominantColors = this.findDominantColors(layers);
    const layoutPattern = this.detectLayoutPattern(layers, layerAnalyses);
    const estimatedPurpose = this.estimateDesignPurpose(layers, layoutPattern);

    return {
      totalLayers: layers.length,
      visibleLayers: visibleLayers.length,
      maxDepth,
      visualHierarchy: layerAnalyses.sort((a, b) => b.visualWeight - a.visualWeight),
      colorSummary: {
        uniqueColors: uniqueColors.length,
        dominantColors
      },
      layoutPattern,
      estimatedPurpose
    };
  }

  private calculateVisualWeight(layer: DesignLayer, styleFeatures: LayerAnalysis['styleFeatures']): number {
    let weight = 0;

    const area = layer.width * layer.height;
    weight += Math.min(area / 10000, 10);

    weight += layer.opacity * 5;

    if (styleFeatures.hasFill) weight += 2;
    if (styleFeatures.hasStroke) weight += 1;
    if (styleFeatures.hasShadow) weight += 2;
    if (styleFeatures.hasText) weight += 3;
    if (styleFeatures.hasImage) weight += 4;

    if (layer.metadata?.intent === 'hero' || layer.metadata?.intent === 'heading') {
      weight += 10;
    } else if (layer.metadata?.intent === 'cta') {
      weight += 8;
    }

    return weight;
  }

  private inferDesignIntent(layer: DesignLayer, styleFeatures: LayerAnalysis['styleFeatures']): string {
    if (layer.metadata?.intent) {
      return layer.metadata.intent;
    }

    if (styleFeatures.hasText) {
      const fontSize = layer.style.text?.fontSize || 16;
      if (fontSize >= 32) return 'heading';
      if (fontSize >= 20) return 'subheading';
      if (layer.style.text?.content?.toLowerCase().includes('按钮') ||
          layer.style.text?.content?.toLowerCase().includes('button') ||
          layer.style.text?.content?.toLowerCase().includes('点击') ||
          layer.style.text?.content?.toLowerCase().includes('click')) {
        return 'cta';
      }
      return 'body-text';
    }

    if (styleFeatures.hasImage) {
      const ratio = layer.width / layer.height;
      if (ratio > 1.5 || ratio < 0.67) {
        return 'banner-image';
      }
      if (layer.width > 500 && layer.height > 500) {
        return 'hero-image';
      }
      return 'image';
    }

    if (styleFeatures.hasFill && styleFeatures.hasStroke) {
      if (layer.borderRadius && layer.borderRadius > 10) {
        return 'card';
      }
      return 'container';
    }

    if (styleFeatures.hasFill) {
      return 'background';
    }

    return 'decorative';
  }

  private calculateMaxDepth(layers: DesignLayer[], currentDepth: number = 0): number {
    let maxDepth = currentDepth;

    for (const layer of layers) {
      if (layer.children && layer.children.length > 0) {
        const childDepth = this.calculateMaxDepth(layer.children, currentDepth + 1);
        maxDepth = Math.max(maxDepth, childDepth);
      }
    }

    return maxDepth;
  }

  private extractUniqueColors(layers: DesignLayer[]): string[] {
    const colors = new Set<string>();

    const extractFromLayer = (layer: DesignLayer) => {
      if (layer.style.fill) colors.add(layer.style.fill.toLowerCase());
      if (layer.style.stroke) colors.add(layer.style.stroke.toLowerCase());
      if (layer.style.text?.color) colors.add(layer.style.text.color.toLowerCase());
      
      if (layer.style.shadows) {
        layer.style.shadows.forEach(shadow => {
          colors.add(shadow.color.toLowerCase());
        });
      }

      if (layer.children) {
        layer.children.forEach(extractFromLayer);
      }
    };

    layers.forEach(extractFromLayer);
    return Array.from(colors);
  }

  private findDominantColors(layers: DesignLayer[]): string[] {
    const colorCounts: Record<string, number> = {};

    const countColors = (layer: DesignLayer) => {
      if (layer.style.fill) {
        const color = layer.style.fill.toLowerCase();
        colorCounts[color] = (colorCounts[color] || 0) + (layer.width * layer.height);
      }

      if (layer.children) {
        layer.children.forEach(countColors);
      }
    };

    layers.forEach(countColors);

    return Object.entries(colorCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([color]) => color);
  }

  private detectLayoutPattern(
    layers: DesignLayer[],
    analyses: LayerAnalysis[]
  ): DesignAnalysis['layoutPattern'] {
    if (layers.length === 0) return 'single';
    if (layers.length === 1) return 'single';

    const visibleAnalyses = analyses.filter(a => {
      const layer = this.findLayerById(layers, a.layerId);
      return layer?.visible;
    });

    if (visibleAnalyses.length <= 2) return 'single';

    const xCoords = visibleAnalyses.map(a => a.boundingBox.x);
    const yCoords = visibleAnalyses.map(a => a.boundingBox.y);
    const widths = visibleAnalyses.map(a => a.boundingBox.width);
    const heights = visibleAnalyses.map(a => a.boundingBox.height);

    const uniqueX = new Set(xCoords).size;
    const uniqueY = new Set(yCoords).size;
    const avgWidth = widths.reduce((a, b) => a + b, 0) / widths.length;
    const avgHeight = heights.reduce((a, b) => a + b, 0) / heights.length;

    const widthVariance = this.calculateVariance(widths);
    const heightVariance = this.calculateVariance(heights);

    if (uniqueX >= 2 && uniqueY >= 2 && 
        widthVariance / avgWidth < 0.2 && 
        heightVariance / avgHeight < 0.2) {
      return 'grid';
    }

    const ySorted = [...yCoords].sort((a, b) => a - b);
    const xSorted = [...xCoords].sort((a, b) => a - b);
    
    let yGaps: number[] = [];
    for (let i = 1; i < ySorted.length; i++) {
      yGaps.push(ySorted[i] - ySorted[i - 1]);
    }
    
    let xGaps: number[] = [];
    for (let i = 1; i < xSorted.length; i++) {
      xGaps.push(xSorted[i] - xSorted[i - 1]);
    }

    const yGapVariance = yGaps.length > 1 ? this.calculateVariance(yGaps) : 0;
    const xGapVariance = xGaps.length > 1 ? this.calculateVariance(xGaps) : 0;

    if (yGapVariance < 50 && uniqueX <= 2) {
      return 'list';
    }

    return 'freeform';
  }

  private calculateVariance(numbers: number[]): number {
    if (numbers.length === 0) return 0;
    const mean = numbers.reduce((a, b) => a + b, 0) / numbers.length;
    const variance = numbers.reduce((sum, n) => sum + Math.pow(n - mean, 2), 0) / numbers.length;
    return Math.sqrt(variance);
  }

  private estimateDesignPurpose(
    layers: DesignLayer[],
    layoutPattern: DesignAnalysis['layoutPattern']
  ): string {
    const analyses = this.analyzeAllLayers(layers);
    const intents = analyses.map(a => a.inferredIntent);

    if (intents.includes('hero-image') || intents.includes('banner-image')) {
      return 'Hero Section';
    }

    if (layoutPattern === 'grid' && intents.filter(i => i === 'card').length >= 4) {
      return 'Gallery / Grid Layout';
    }

    if (layoutPattern === 'list' && intents.filter(i => i?.includes('text')).length >= 3) {
      return 'Content List';
    }

    if (intents.includes('cta') && intents.includes('heading')) {
      return 'Marketing Card';
    }

    return 'General Design';
  }

  private findLayerById(layers: DesignLayer[], id: string): DesignLayer | null {
    for (const layer of layers) {
      if (layer.id === id) return layer;
      if (layer.children) {
        const found = this.findLayerById(layer.children, id);
        if (found) return found;
      }
    }
    return null;
  }

  getLayerByIntent(
    layers: DesignLayer[],
    intent: string
  ): DesignLayer[] {
    const analyses = this.analyzeAllLayers(layers);
    const matchingIds = analyses
      .filter(a => a.inferredIntent === intent)
      .map(a => a.layerId);

    const results: DesignLayer[] = [];
    const collectMatching = (layers: DesignLayer[]) => {
      for (const layer of layers) {
        if (matchingIds.includes(layer.id)) {
          results.push(layer);
        }
        if (layer.children) {
          collectMatching(layer.children);
        }
      }
    };

    collectMatching(layers);
    return results;
  }

  suggestImprovements(analysis: DesignAnalysis): string[] {
    const suggestions: string[] = [];

    if (analysis.totalLayers > 10) {
      suggestions.push('设计图层较多，建议使用图层组进行组织');
    }

    if (analysis.colorSummary.uniqueColors > 8) {
      suggestions.push('使用了较多颜色，建议统一配色方案');
    }

    if (analysis.visualHierarchy.length > 0) {
      const topLayer = analysis.visualHierarchy[0];
      if (topLayer.visualWeight > 50) {
        suggestions.push(`主要元素 "${topLayer.layerName}" 视觉权重较高，考虑增加其他元素的对比度`);
      }
    }

    if (analysis.layoutPattern === 'freeform') {
      suggestions.push('检测到自由布局模式，建议使用网格或列表布局以获得更好的视觉一致性');
    }

    if (analysis.maxDepth > 3) {
      suggestions.push('图层层级较深（超过3层），考虑简化结构');
    }

    return suggestions;
  }
}

export const layerAnalyzer = new LayerAnalyzer();
