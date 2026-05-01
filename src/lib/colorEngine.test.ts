import { describe, it, expect } from 'vitest';
import { ColorEngine } from './colorEngine';
import type { DesignLayer, ColorPalette } from '@/types';

describe('ColorEngine', () => {
  describe('hexToRgb', () => {
    it('应该正确转换 6 位 HEX 颜色到 RGB', () => {
      expect(ColorEngine.hexToRgb('#ffffff')).toEqual({ r: 255, g: 255, b: 255 });
      expect(ColorEngine.hexToRgb('#000000')).toEqual({ r: 0, g: 0, b: 0 });
      expect(ColorEngine.hexToRgb('#ff0000')).toEqual({ r: 255, g: 0, b: 0 });
    });

    it('应该正确转换不带 # 的 HEX 颜色', () => {
      expect(ColorEngine.hexToRgb('ffffff')).toEqual({ r: 255, g: 255, b: 255 });
    });

    it('应该正确处理大小写', () => {
      expect(ColorEngine.hexToRgb('#FF00FF')).toEqual({ r: 255, g: 0, b: 255 });
      expect(ColorEngine.hexToRgb('#00ff00')).toEqual({ r: 0, g: 255, b: 0 });
    });

    it('对无效颜色应该返回 null', () => {
      expect(ColorEngine.hexToRgb('invalid')).toBeNull();
      expect(ColorEngine.hexToRgb('#gggggg')).toBeNull();
      expect(ColorEngine.hexToRgb('')).toBeNull();
    });
  });

  describe('rgbToHex', () => {
    it('应该正确转换 RGB 到 HEX', () => {
      expect(ColorEngine.rgbToHex(255, 255, 255)).toBe('#ffffff');
      expect(ColorEngine.rgbToHex(0, 0, 0)).toBe('#000000');
      expect(ColorEngine.rgbToHex(255, 0, 0)).toBe('#ff0000');
    });

    it('应该正确限制值在 0-255 范围内', () => {
      expect(ColorEngine.rgbToHex(300, -50, 256)).toBe('#ff00ff');
    });

    it('应该正确处理需要补零的情况', () => {
      expect(ColorEngine.rgbToHex(10, 15, 9)).toBe('#0a0f09');
    });
  });

  describe('hslToRgb 和 rgbToHsl', () => {
    it('应该正确转换 HSL 到 RGB', () => {
      const result = ColorEngine.hslToRgb(0, 1, 0.5);
      expect(result.r).toBe(255);
      expect(result.g).toBe(0);
      expect(result.b).toBe(0);
    });

    it('应该正确转换 RGB 到 HSL', () => {
      const result = ColorEngine.rgbToHsl(255, 0, 0);
      expect(result.h).toBe(0);
      expect(result.s).toBe(1);
      expect(result.l).toBe(0.5);
    });

    it('灰度颜色的饱和度应该为 0', () => {
      const result = ColorEngine.rgbToHsl(128, 128, 128);
      expect(result.s).toBe(0);
    });
  });

  describe('getColorDistance', () => {
    it('相同颜色的距离应该为 0', () => {
      expect(ColorEngine.getColorDistance('#ffffff', '#ffffff')).toBe(0);
      expect(ColorEngine.getColorDistance('#ff0000', '#ff0000')).toBe(0);
    });

    it('黑色和白色的距离应该最大', () => {
      const distance = ColorEngine.getColorDistance('#000000', '#ffffff');
      expect(distance).toBeGreaterThan(0);
      expect(Math.round(distance)).toBe(Math.round(Math.sqrt(255 * 255 * 3)));
    });

    it('无效颜色应该返回 Infinity', () => {
      expect(ColorEngine.getColorDistance('invalid', '#ffffff')).toBe(Infinity);
    });
  });

  describe('isLightColor', () => {
    it('白色应该是亮色', () => {
      expect(ColorEngine.isLightColor('#ffffff')).toBe(true);
    });

    it('黑色应该是暗色', () => {
      expect(ColorEngine.isLightColor('#000000')).toBe(false);
    });

    it('亮黄色应该是亮色', () => {
      expect(ColorEngine.isLightColor('#ffff00')).toBe(true);
    });

    it('深蓝色应该是暗色', () => {
      expect(ColorEngine.isLightColor('#000088')).toBe(false);
    });
  });

  describe('getContrastColor', () => {
    it('白色应该返回黑色作为对比色', () => {
      expect(ColorEngine.getContrastColor('#ffffff')).toBe('#000000');
    });

    it('黑色应该返回白色作为对比色', () => {
      expect(ColorEngine.getContrastColor('#000000')).toBe('#ffffff');
    });
  });

  describe('adjustBrightness', () => {
    it('应该正确增加亮度', () => {
      const result = ColorEngine.adjustBrightness('#000000', 100);
      expect(result).toBe('#646464');
    });

    it('应该正确减少亮度', () => {
      const result = ColorEngine.adjustBrightness('#ffffff', -100);
      expect(result).toBe('#9b9b9b');
    });

    it('应该限制在有效范围内', () => {
      expect(ColorEngine.adjustBrightness('#000000', -100)).toBe('#000000');
      expect(ColorEngine.adjustBrightness('#ffffff', 100)).toBe('#ffffff');
    });
  });

  describe('invertColor', () => {
    it('应该正确反转颜色', () => {
      expect(ColorEngine.invertColor('#ffffff')).toBe('#000000');
      expect(ColorEngine.invertColor('#000000')).toBe('#ffffff');
      expect(ColorEngine.invertColor('#ff0000')).toBe('#00ffff');
    });
  });

  describe('generateHarmonyPalette', () => {
    it('应该生成互补色配色方案', () => {
      const palette = ColorEngine.generateHarmonyPalette('#ff0000', 'complementary');
      expect(palette.colors.length).toBeGreaterThan(0);
      expect(palette.name).toContain('Complementary');
    });

    it('应该生成类似色配色方案', () => {
      const palette = ColorEngine.generateHarmonyPalette('#ff0000', 'analogous');
      expect(palette.colors.length).toBeGreaterThan(0);
      expect(palette.name).toContain('Analogous');
    });

    it('应该生成三角色配色方案', () => {
      const palette = ColorEngine.generateHarmonyPalette('#ff0000', 'triadic');
      expect(palette.colors.length).toBeGreaterThan(0);
      expect(palette.name).toContain('Triadic');
    });

    it('应该生成单色配色方案', () => {
      const palette = ColorEngine.generateHarmonyPalette('#ff0000', 'monochromatic');
      expect(palette.colors.length).toBeGreaterThan(0);
      expect(palette.name).toContain('Monochromatic');
    });

    it('对无效颜色应该返回默认配色方案', () => {
      const palette = ColorEngine.generateHarmonyPalette('invalid', 'complementary');
      expect(palette.colors.length).toBeGreaterThan(0);
    });
  });

  describe('findClosestColor', () => {
    it('应该找到最接近的颜色', () => {
      const palette: ColorPalette = {
        id: 'test',
        name: 'Test',
        colors: ['#000000', '#ffffff', '#ff0000', '#00ff00', '#0000ff'],
        primaryColor: '#000000',
        secondaryColor: '#ffffff',
        accentColor: '#ff0000'
      };

      expect(ColorEngine.findClosestColor('#aa0000', palette)).toBe('#ff0000');
      expect(ColorEngine.findClosestColor('#00aa00', palette)).toBe('#00ff00');
      expect(ColorEngine.findClosestColor('#0000aa', palette)).toBe('#0000ff');
    });
  });

  describe('extractAllColors', () => {
    it('应该从图层中提取所有颜色', () => {
      const layers: DesignLayer[] = [
        {
          id: 'layer1',
          type: 'rectangle',
          name: 'Rect',
          x: 0, y: 0, width: 100, height: 100,
          rotation: 0, opacity: 1, visible: true, locked: false, zIndex: 0,
          style: {
            fill: '#ff0000',
            stroke: '#00ff00',
            text: {
              fontFamily: 'Arial', fontSize: 14, fontWeight: 400,
              lineHeight: 1.5, letterSpacing: 0, textAlign: 'left',
              color: '#0000ff', content: 'Test'
            }
          }
        }
      ];

      const colors = ColorEngine.extractAllColors(layers);
      expect(colors).toContain('#ff0000');
      expect(colors).toContain('#00ff00');
      expect(colors).toContain('#0000ff');
    });

    it('应该从子图层中提取颜色', () => {
      const layers: DesignLayer[] = [
        {
          id: 'group',
          type: 'group',
          name: 'Group',
          x: 0, y: 0, width: 100, height: 100,
          rotation: 0, opacity: 1, visible: true, locked: false, zIndex: 0,
          style: {},
          children: [
            {
              id: 'child',
              type: 'rectangle',
              name: 'Child',
              x: 0, y: 0, width: 50, height: 50,
              rotation: 0, opacity: 1, visible: true, locked: false, zIndex: 0,
              style: { fill: '#ffcc00' }
            }
          ]
        }
      ];

      const colors = ColorEngine.extractAllColors(layers);
      expect(colors).toContain('#ffcc00');
    });
  });

  describe('replaceColor', () => {
    it('应该替换图层中的指定颜色', () => {
      const layers: DesignLayer[] = [
        {
          id: 'layer1',
          type: 'rectangle',
          name: 'Rect',
          x: 0, y: 0, width: 100, height: 100,
          rotation: 0, opacity: 1, visible: true, locked: false, zIndex: 0,
          style: { fill: '#ff0000', stroke: '#00ff00' }
        }
      ];

      const result = ColorEngine.replaceColor(layers, '#ff0000', '#0000ff', 0);
      
      expect(result.layers[0].style.fill).toBe('#0000ff');
      expect(result.layers[0].style.stroke).toBe('#00ff00');
      expect(result.metadata.colorsReplaced).toBe(1);
      expect(result.metadata.layersModified).toBe(1);
    });

    it('应该在容差范围内替换颜色', () => {
      const layers: DesignLayer[] = [
        {
          id: 'layer1',
          type: 'rectangle',
          name: 'Rect',
          x: 0, y: 0, width: 100, height: 100,
          rotation: 0, opacity: 1, visible: true, locked: false, zIndex: 0,
          style: { fill: '#ee0000' }
        }
      ];

      const result = ColorEngine.replaceColor(layers, '#ff0000', '#0000ff', 50);
      
      expect(result.layers[0].style.fill).toBe('#0000ff');
    });

    it('应该替换文本颜色', () => {
      const layers: DesignLayer[] = [
        {
          id: 'layer1',
          type: 'text',
          name: 'Text',
          x: 0, y: 0, width: 100, height: 50,
          rotation: 0, opacity: 1, visible: true, locked: false, zIndex: 0,
          style: {
            text: {
              fontFamily: 'Arial', fontSize: 14, fontWeight: 400,
              lineHeight: 1.5, letterSpacing: 0, textAlign: 'left',
              color: '#ff0000', content: 'Test'
            }
          }
        }
      ];

      const result = ColorEngine.replaceColor(layers, '#ff0000', '#0000ff', 0);
      
      expect(result.layers[0].style.text?.color).toBe('#0000ff');
    });
  });

  describe('applyColorPalette', () => {
    it('应该应用配色方案到所有图层', () => {
      const palette: ColorPalette = {
        id: 'test',
        name: 'Test Palette',
        colors: ['#0000ff', '#00ff00', '#ffff00'],
        primaryColor: '#0000ff',
        secondaryColor: '#00ff00',
        accentColor: '#ffff00'
      };

      const layers: DesignLayer[] = [
        {
          id: 'layer1',
          type: 'rectangle',
          name: 'Rect1',
          x: 0, y: 0, width: 100, height: 100,
          rotation: 0, opacity: 1, visible: true, locked: false, zIndex: 0,
          style: { fill: '#ff0000' }
        },
        {
          id: 'layer2',
          type: 'rectangle',
          name: 'Rect2',
          x: 0, y: 0, width: 100, height: 100,
          rotation: 0, opacity: 1, visible: true, locked: false, zIndex: 0,
          style: { fill: '#00ff00' }
        }
      ];

      const result = ColorEngine.applyColorPalette(layers, palette);
      
      expect(result.metadata.layersModified).toBeGreaterThan(0);
      expect(result.metadata.colorsReplaced).toBeGreaterThan(0);
    });
  });
});
