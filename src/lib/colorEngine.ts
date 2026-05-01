import type { ColorPalette, DesignLayer } from '@/types';

export interface ColorMap {
  [originalColor: string]: string;
}

export interface RecolorResult {
  layers: DesignLayer[];
  colorMap: ColorMap;
  metadata: {
    colorsReplaced: number;
    layersModified: number;
  };
}

export class ColorEngine {
  static hexToRgb(hex: string): { r: number; g: number; b: number } | null {
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    return result
      ? {
          r: parseInt(result[1], 16),
          g: parseInt(result[2], 16),
          b: parseInt(result[3], 16)
        }
      : null;
  }

  static rgbToHex(r: number, g: number, b: number): string {
    return '#' + [r, g, b].map(x => {
      const hex = Math.round(Math.max(0, Math.min(255, x))).toString(16);
      return hex.length === 1 ? '0' + hex : hex;
    }).join('');
  }

  static hslToRgb(h: number, s: number, l: number): { r: number; g: number; b: number } {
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

    return { r: Math.round(r * 255), g: Math.round(g * 255), b: Math.round(b * 255) };
  }

  static rgbToHsl(r: number, g: number, b: number): { h: number; s: number; l: number } {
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

  static getColorDistance(color1: string, color2: string): number {
    const rgb1 = this.hexToRgb(color1);
    const rgb2 = this.hexToRgb(color2);

    if (!rgb1 || !rgb2) return Infinity;

    const rDiff = rgb1.r - rgb2.r;
    const gDiff = rgb1.g - rgb2.g;
    const bDiff = rgb1.b - rgb2.b;

    return Math.sqrt(rDiff * rDiff + gDiff * gDiff + bDiff * bDiff);
  }

  static findClosestColor(targetColor: string, palette: ColorPalette): string {
    let closest = palette.colors[0];
    let minDistance = Infinity;

    for (const color of palette.colors) {
      const distance = this.getColorDistance(targetColor, color);
      if (distance < minDistance) {
        minDistance = distance;
        closest = color;
      }
    }

    return closest;
  }

  static generateHarmonyPalette(baseColor: string, type: 'complementary' | 'analogous' | 'triadic' | 'monochromatic'): ColorPalette {
    const rgb = this.hexToRgb(baseColor);
    if (!rgb) {
      return {
        id: '',
        name: 'Default',
        colors: ['#000000', '#333333', '#666666', '#999999', '#cccccc', '#ffffff'],
        primaryColor: '#000000',
        secondaryColor: '#666666',
        accentColor: '#cccccc'
      };
    }

    const hsl = this.rgbToHsl(rgb.r, rgb.g, rgb.b);
    const colors: string[] = [];

    switch (type) {
      case 'complementary':
        colors.push(baseColor);
        const compHsl = { ...hsl, h: (hsl.h + 0.5) % 1 };
        const compRgb = this.hslToRgb(compHsl.h, compHsl.s, compHsl.l);
        colors.push(this.rgbToHex(compRgb.r, compRgb.g, compRgb.b));
        const lightComp = this.hslToRgb(compHsl.h, compHsl.s * 0.7, Math.min(1, compHsl.l + 0.3));
        colors.push(this.rgbToHex(lightComp.r, lightComp.g, lightComp.b));
        const darkerBase = this.hslToRgb(hsl.h, hsl.s, Math.max(0, hsl.l - 0.2));
        colors.push(this.rgbToHex(darkerBase.r, darkerBase.g, darkerBase.b));
        const lighterBase = this.hslToRgb(hsl.h, hsl.s * 0.5, Math.min(1, hsl.l + 0.3));
        colors.push(this.rgbToHex(lighterBase.r, lighterBase.g, lighterBase.b));
        colors.push('#ffffff');
        break;

      case 'analogous':
        for (let i = -2; i <= 2; i++) {
          const analogHsl = { ...hsl, h: (hsl.h + i * 0.083 + 1) % 1 };
          const analogRgb = this.hslToRgb(analogHsl.h, analogHsl.s, analogHsl.l);
          colors.push(this.rgbToHex(analogRgb.r, analogRgb.g, analogRgb.b));
        }
        colors.push('#ffffff');
        break;

      case 'triadic':
        for (let i = 0; i < 3; i++) {
          const triadHsl = { ...hsl, h: (hsl.h + i * 0.333) % 1 };
          const triadRgb = this.hslToRgb(triadHsl.h, triadHsl.s, triadHsl.l);
          colors.push(this.rgbToHex(triadRgb.r, triadRgb.g, triadRgb.b));
          
          const lighter = this.hslToRgb(triadHsl.h, triadHsl.s * 0.6, Math.min(1, triadHsl.l + 0.25));
          colors.push(this.rgbToHex(lighter.r, lighter.g, lighter.b));
        }
        break;

      case 'monochromatic':
        for (let i = 0; i < 5; i++) {
          const lightness = 0.2 + i * 0.15;
          const monoHsl = { ...hsl, l: Math.min(0.9, lightness) };
          const monoRgb = this.hslToRgb(monoHsl.h, monoHsl.s, monoHsl.l);
          colors.push(this.rgbToHex(monoRgb.r, monoRgb.g, monoRgb.b));
        }
        const desaturated = this.hslToRgb(hsl.h, hsl.s * 0.3, hsl.l);
        colors.push(this.rgbToHex(desaturated.r, desaturated.g, desaturated.b));
        break;
    }

    return {
      id: '',
      name: `${type.charAt(0).toUpperCase() + type.slice(1)} Palette`,
      colors: colors.slice(0, 6),
      primaryColor: colors[0],
      secondaryColor: colors[2] || colors[0],
      accentColor: colors[1] || colors[0]
    };
  }

  static replaceColor(
    layers: DesignLayer[],
    oldColor: string,
    newColor: string,
    tolerance: number = 30
  ): RecolorResult {
    const colorMap: ColorMap = {};
    let colorsReplaced = 0;
    let layersModified = 0;

    const shouldReplace = (color: string): boolean => {
      const distance = this.getColorDistance(color.toLowerCase(), oldColor.toLowerCase());
      return distance <= tolerance;
    };

    const replaceInStyle = (style: any): any => {
      let modified = false;
      const newStyle = { ...style };

      if (newStyle.fill && shouldReplace(newStyle.fill)) {
        const original = newStyle.fill;
        if (!colorMap[original]) {
          colorMap[original] = newColor;
          colorsReplaced++;
        }
        newStyle.fill = colorMap[original];
        modified = true;
      }

      if (newStyle.stroke && shouldReplace(newStyle.stroke)) {
        const original = newStyle.stroke;
        if (!colorMap[original]) {
          colorMap[original] = newColor;
          colorsReplaced++;
        }
        newStyle.stroke = colorMap[original];
        modified = true;
      }

      if (newStyle.text && newStyle.text.color && shouldReplace(newStyle.text.color)) {
        const original = newStyle.text.color;
        if (!colorMap[original]) {
          colorMap[original] = newColor;
          colorsReplaced++;
        }
        newStyle.text = {
          ...newStyle.text,
          color: colorMap[original]
        };
        modified = true;
      }

      if (newStyle.shadows) {
        newStyle.shadows = newStyle.shadows.map((shadow: any) => {
          if (shouldReplace(shadow.color)) {
            const original = shadow.color;
            if (!colorMap[original]) {
              colorMap[original] = newColor;
              colorsReplaced++;
            }
            return { ...shadow, color: colorMap[original] };
          }
          return shadow;
        });
      }

      return modified ? newStyle : style;
    };

    const newLayers = layers.map(layer => {
      let layerModified = false;
      let newLayer = { ...layer };

      const newStyle = replaceInStyle(layer.style);
      if (newStyle !== layer.style) {
        newLayer.style = newStyle;
        layerModified = true;
      }

      if (layer.children) {
        const childResult = this.replaceColor(layer.children, oldColor, newColor, tolerance);
        if (childResult.layersModified > 0) {
          newLayer.children = childResult.layers;
          layerModified = true;
          Object.assign(colorMap, childResult.colorMap);
          colorsReplaced += childResult.metadata.colorsReplaced;
        }
      }

      if (layerModified) {
        layersModified++;
      }

      return newLayer;
    });

    return {
      layers: newLayers,
      colorMap,
      metadata: {
        colorsReplaced,
        layersModified
      }
    };
  }

  static applyColorPalette(
    layers: DesignLayer[],
    palette: ColorPalette
  ): RecolorResult {
    const allColors = this.extractAllColors(layers);
    const colorMap: ColorMap = {};

    for (const color of allColors) {
      colorMap[color] = this.findClosestColor(color, palette);
    }

    let colorsReplaced = 0;
    let layersModified = 0;

    const applyToStyle = (style: any): any => {
      let modified = false;
      const newStyle = { ...style };

      if (newStyle.fill && colorMap[newStyle.fill]) {
        newStyle.fill = colorMap[newStyle.fill];
        colorsReplaced++;
        modified = true;
      }

      if (newStyle.stroke && colorMap[newStyle.stroke]) {
        newStyle.stroke = colorMap[newStyle.stroke];
        colorsReplaced++;
        modified = true;
      }

      if (newStyle.text && newStyle.text.color && colorMap[newStyle.text.color]) {
        newStyle.text = {
          ...newStyle.text,
          color: colorMap[newStyle.text.color]
        };
        colorsReplaced++;
        modified = true;
      }

      if (newStyle.shadows) {
        newStyle.shadows = newStyle.shadows.map((shadow: any) => {
          if (colorMap[shadow.color]) {
            colorsReplaced++;
            return { ...shadow, color: colorMap[shadow.color] };
          }
          return shadow;
        });
      }

      return modified ? newStyle : style;
    };

    const newLayers = layers.map(layer => {
      let layerModified = false;
      let newLayer = { ...layer };

      const newStyle = applyToStyle(layer.style);
      if (newStyle !== layer.style) {
        newLayer.style = newStyle;
        layerModified = true;
      }

      if (layer.children) {
        const childResult = this.applyColorPalette(layer.children, palette);
        if (childResult.layersModified > 0) {
          newLayer.children = childResult.layers;
          layerModified = true;
          Object.assign(colorMap, childResult.colorMap);
          colorsReplaced += childResult.metadata.colorsReplaced;
        }
      }

      if (layerModified) {
        layersModified++;
      }

      return newLayer;
    });

    return {
      layers: newLayers,
      colorMap,
      metadata: {
        colorsReplaced,
        layersModified
      }
    };
  }

  static extractAllColors(layers: DesignLayer[]): string[] {
    const colors = new Set<string>();

    const extractFromStyle = (style: any) => {
      if (style.fill) colors.add(style.fill.toLowerCase());
      if (style.stroke) colors.add(style.stroke.toLowerCase());
      if (style.text?.color) colors.add(style.text.color.toLowerCase());
      if (style.shadows) {
        style.shadows.forEach((shadow: any) => {
          colors.add(shadow.color.toLowerCase());
        });
      }
    };

    layers.forEach(layer => {
      extractFromStyle(layer.style);
      if (layer.children) {
        this.extractAllColors(layer.children).forEach(c => colors.add(c));
      }
    });

    return Array.from(colors);
  }

  static adjustBrightness(color: string, amount: number): string {
    const rgb = this.hexToRgb(color);
    if (!rgb) return color;

    return this.rgbToHex(
      Math.max(0, Math.min(255, rgb.r + amount)),
      Math.max(0, Math.min(255, rgb.g + amount)),
      Math.max(0, Math.min(255, rgb.b + amount))
    );
  }

  static invertColor(color: string): string {
    const rgb = this.hexToRgb(color);
    if (!rgb) return color;

    return this.rgbToHex(255 - rgb.r, 255 - rgb.g, 255 - rgb.b);
  }

  static isLightColor(color: string): boolean {
    const rgb = this.hexToRgb(color);
    if (!rgb) return false;

    const brightness = (rgb.r * 299 + rgb.g * 587 + rgb.b * 114) / 1000;
    return brightness > 128;
  }

  static getContrastColor(color: string): string {
    return this.isLightColor(color) ? '#000000' : '#ffffff';
  }
}
