import type { DesignPreset, DesignLayer, ColorPalette } from '@/types';
import { v4 as uuidv4 } from 'uuid';

export const defaultColorPalettes: ColorPalette[] = [
  {
    id: uuidv4(),
    name: '现代简约',
    colors: ['#1a1a2e', '#16213e', '#0f3460', '#e94560', '#f8f5f2', '#ffffff'],
    primaryColor: '#1a1a2e',
    secondaryColor: '#0f3460',
    accentColor: '#e94560'
  },
  {
    id: uuidv4(),
    name: '自然清新',
    colors: ['#2d5016', '#4a7c23', '#6b9b37', '#8bc34a', '#f1f8e9', '#ffffff'],
    primaryColor: '#2d5016',
    secondaryColor: '#6b9b37',
    accentColor: '#8bc34a'
  },
  {
    id: uuidv4(),
    name: '温暖活力',
    colors: ['#ff5722', '#ff7043', '#ff8a65', '#ffccbc', '#fff3e0', '#ffffff'],
    primaryColor: '#ff5722',
    secondaryColor: '#ff8a65',
    accentColor: '#ffccbc'
  },
  {
    id: uuidv4(),
    name: '优雅紫',
    colors: ['#673ab7', '#7c4dff', '#b388ff', '#e1bee7', '#f3e5f5', '#ffffff'],
    primaryColor: '#673ab7',
    secondaryColor: '#b388ff',
    accentColor: '#7c4dff'
  },
  {
    id: uuidv4(),
    name: '海洋蓝',
    colors: ['#1976d2', '#2196f3', '#64b5f6', '#bbdefb', '#e3f2fd', '#ffffff'],
    primaryColor: '#1976d2',
    secondaryColor: '#64b5f6',
    accentColor: '#2196f3'
  }
];

export const createMarketingCard = (): DesignLayer[] => {
  return [
    {
      id: uuidv4(),
      type: 'rectangle',
      name: '背景',
      x: 0,
      y: 0,
      width: 400,
      height: 500,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      zIndex: 0,
      style: {
        fill: '#f5f5f5',
        borderRadius: 16
      },
      metadata: {
        intent: 'background'
      }
    },
    {
      id: uuidv4(),
      type: 'image',
      name: '产品图片',
      x: 40,
      y: 40,
      width: 320,
      height: 200,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      zIndex: 1,
      style: {
        image: {
          src: 'https://picsum.photos/seed/product/320/200',
          objectFit: 'cover'
        },
        borderRadius: 12
      },
      metadata: {
        intent: 'hero-image'
      }
    },
    {
      id: uuidv4(),
      type: 'text',
      name: '主标题',
      x: 40,
      y: 260,
      width: 320,
      height: 60,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      zIndex: 2,
      style: {
        text: {
          fontFamily: 'Arial',
          fontSize: 28,
          fontWeight: 700,
          lineHeight: 36,
          letterSpacing: 0,
          textAlign: 'left',
          color: '#1a1a2e',
          content: 'GenStyle 智能设计'
        }
      },
      metadata: {
        intent: 'heading'
      }
    },
    {
      id: uuidv4(),
      type: 'text',
      name: '描述文字',
      x: 40,
      y: 330,
      width: 320,
      height: 80,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      zIndex: 3,
      style: {
        text: {
          fontFamily: 'Arial',
          fontSize: 14,
          fontWeight: 400,
          lineHeight: 24,
          letterSpacing: 0,
          textAlign: 'left',
          color: '#666666',
          content: '基于 AIGC 赋能的参数化设计平台，实现视觉内容的指数级产出。一键换色、智能布局，让创意触手可及。'
        }
      },
      metadata: {
        intent: 'body-text'
      }
    },
    {
      id: uuidv4(),
      type: 'rectangle',
      name: 'CTA 按钮',
      x: 40,
      y: 420,
      width: 320,
      height: 50,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      zIndex: 4,
      style: {
        fill: '#e94560',
        borderRadius: 25,
        shadows: [
          {
            x: 0,
            y: 4,
            blur: 12,
            spread: 0,
            color: 'rgba(233, 69, 96, 0.3)',
            inset: false
          }
        ]
      },
      metadata: {
        intent: 'cta'
      }
    },
    {
      id: uuidv4(),
      type: 'text',
      name: '按钮文字',
      x: 40,
      y: 433,
      width: 320,
      height: 24,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      zIndex: 5,
      style: {
        text: {
          fontFamily: 'Arial',
          fontSize: 16,
          fontWeight: 600,
          lineHeight: 24,
          letterSpacing: 0,
          textAlign: 'center',
          color: '#ffffff',
          content: '立即开始创作'
        }
      },
      metadata: {
        intent: 'cta'
      }
    }
  ];
};

export const createHeroBanner = (): DesignLayer[] => {
  return [
    {
      id: uuidv4(),
      type: 'rectangle',
      name: '渐变背景',
      x: 0,
      y: 0,
      width: 800,
      height: 400,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      zIndex: 0,
      style: {
        fill: '#1a1a2e',
        borderRadius: 0
      },
      metadata: {
        intent: 'background'
      }
    },
    {
      id: uuidv4(),
      type: 'rectangle',
      name: '装饰圆形',
      x: 600,
      y: -50,
      width: 300,
      height: 300,
      rotation: 0,
      opacity: 0.3,
      visible: true,
      locked: false,
      zIndex: 1,
      style: {
        fill: '#e94560',
        borderRadius: 150
      },
      metadata: {
        intent: 'decorative'
      }
    },
    {
      id: uuidv4(),
      type: 'rectangle',
      name: '装饰圆形 2',
      x: -100,
      y: 200,
      width: 400,
      height: 400,
      rotation: 0,
      opacity: 0.2,
      visible: true,
      locked: false,
      zIndex: 1,
      style: {
        fill: '#0f3460',
        borderRadius: 200
      },
      metadata: {
        intent: 'decorative'
      }
    },
    {
      id: uuidv4(),
      type: 'text',
      name: '主标题',
      x: 80,
      y: 120,
      width: 500,
      height: 80,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      zIndex: 2,
      style: {
        text: {
          fontFamily: 'Arial',
          fontSize: 52,
          fontWeight: 800,
          lineHeight: 64,
          letterSpacing: -1,
          textAlign: 'left',
          color: '#ffffff',
          content: '智能设计平台'
        }
      },
      metadata: {
        intent: 'heading'
      }
    },
    {
      id: uuidv4(),
      type: 'text',
      name: '副标题',
      x: 80,
      y: 210,
      width: 500,
      height: 60,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      zIndex: 2,
      style: {
        text: {
          fontFamily: 'Arial',
          fontSize: 24,
          fontWeight: 400,
          lineHeight: 32,
          letterSpacing: 0,
          textAlign: 'left',
          color: '#cccccc',
          content: 'AIGC 赋能 · 一键换色 · 智能布局'
        }
      },
      metadata: {
        intent: 'subheading'
      }
    },
    {
      id: uuidv4(),
      type: 'rectangle',
      name: '主按钮',
      x: 80,
      y: 300,
      width: 180,
      height: 56,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      zIndex: 3,
      style: {
        fill: '#e94560',
        borderRadius: 28,
        shadows: [
          {
            x: 0,
            y: 8,
            blur: 20,
            spread: 0,
            color: 'rgba(233, 69, 96, 0.4)',
            inset: false
          }
        ]
      },
      metadata: {
        intent: 'cta'
      }
    },
    {
      id: uuidv4(),
      type: 'text',
      name: '主按钮文字',
      x: 80,
      y: 315,
      width: 180,
      height: 26,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      zIndex: 4,
      style: {
        text: {
          fontFamily: 'Arial',
          fontSize: 18,
          fontWeight: 600,
          lineHeight: 26,
          letterSpacing: 0,
          textAlign: 'center',
          color: '#ffffff',
          content: '免费试用'
        }
      },
      metadata: {
        intent: 'cta'
      }
    },
    {
      id: uuidv4(),
      type: 'rectangle',
      name: '次按钮',
      x: 280,
      y: 300,
      width: 180,
      height: 56,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      zIndex: 3,
      style: {
        stroke: '#ffffff',
        strokeWidth: 2,
        fill: 'transparent',
        borderRadius: 28
      },
      metadata: {
        intent: 'cta'
      }
    },
    {
      id: uuidv4(),
      type: 'text',
      name: '次按钮文字',
      x: 280,
      y: 315,
      width: 180,
      height: 26,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      zIndex: 4,
      style: {
        text: {
          fontFamily: 'Arial',
          fontSize: 18,
          fontWeight: 600,
          lineHeight: 26,
          letterSpacing: 0,
          textAlign: 'center',
          color: '#ffffff',
          content: '了解更多'
        }
      },
      metadata: {
        intent: 'cta'
      }
    }
  ];
};

export const createImageGallery = (): DesignLayer[] => {
  const cardWidth = 180;
  const cardHeight = 180;
  const spacing = 20;
  const startX = 40;
  const startY = 40;

  const images = [
    'https://picsum.photos/seed/img1/180/180',
    'https://picsum.photos/seed/img2/180/180',
    'https://picsum.photos/seed/img3/180/180',
    'https://picsum.photos/seed/img4/180/180',
    'https://picsum.photos/seed/img5/180/180',
    'https://picsum.photos/seed/img6/180/180'
  ];

  const layers: DesignLayer[] = [
    {
      id: uuidv4(),
      type: 'rectangle',
      name: '背景',
      x: 0,
      y: 0,
      width: 600,
      height: 500,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      zIndex: 0,
      style: {
        fill: '#ffffff',
        borderRadius: 16
      },
      metadata: {
        intent: 'background'
      }
    },
    {
      id: uuidv4(),
      type: 'text',
      name: '标题',
      x: 40,
      y: 420,
      width: 520,
      height: 60,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      zIndex: 1,
      style: {
        text: {
          fontFamily: 'Arial',
          fontSize: 32,
          fontWeight: 700,
          lineHeight: 40,
          letterSpacing: 0,
          textAlign: 'center',
          color: '#1a1a2e',
          content: '精选作品展示'
        }
      },
      metadata: {
        intent: 'heading'
      }
    }
  ];

  for (let i = 0; i < 6; i++) {
    const row = Math.floor(i / 3);
    const col = i % 3;
    const x = startX + col * (cardWidth + spacing);
    const y = startY + row * (cardHeight + spacing);

    layers.push({
      id: uuidv4(),
      type: 'image',
      name: `图片 ${i + 1}`,
      x,
      y,
      width: cardWidth,
      height: cardHeight,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      zIndex: 2 + i,
      style: {
        image: {
          src: images[i],
          objectFit: 'cover'
        },
        borderRadius: 12,
        shadows: [
          {
            x: 0,
            y: 4,
            blur: 12,
            spread: 0,
            color: 'rgba(0, 0, 0, 0.1)',
            inset: false
          }
        ]
      },
      metadata: {
        intent: 'image',
        tags: ['gallery', `image-${i + 1}`]
      }
    });
  }

  return layers;
};

export const defaultPresets: DesignPreset[] = [
  {
    id: uuidv4(),
    name: '营销卡片模板',
    description: '适合产品营销的精美卡片模板，包含图片、标题、描述和 CTA 按钮',
    thumbnail: 'https://picsum.photos/seed/marketing/400/500',
    layers: createMarketingCard(),
    colorPalette: defaultColorPalettes[0],
    typography: {
      heading: {
        fontFamily: 'Arial',
        fontSize: 28,
        fontWeight: 700,
        lineHeight: 36,
        letterSpacing: 0,
        textAlign: 'left',
        color: '#1a1a2e',
        content: ''
      },
      body: {
        fontFamily: 'Arial',
        fontSize: 14,
        fontWeight: 400,
        lineHeight: 24,
        letterSpacing: 0,
        textAlign: 'left',
        color: '#666666',
        content: ''
      },
      caption: {
        fontFamily: 'Arial',
        fontSize: 12,
        fontWeight: 400,
        lineHeight: 18,
        letterSpacing: 0,
        textAlign: 'left',
        color: '#999999',
        content: ''
      }
    },
    createdAt: Date.now(),
    updatedAt: Date.now(),
    version: 1
  },
  {
    id: uuidv4(),
    name: 'Hero 横幅模板',
    description: '大气的 Hero 区域横幅，适合 Landing Page 首页展示',
    thumbnail: 'https://picsum.photos/seed/hero/800/400',
    layers: createHeroBanner(),
    colorPalette: defaultColorPalettes[0],
    typography: {
      heading: {
        fontFamily: 'Arial',
        fontSize: 52,
        fontWeight: 800,
        lineHeight: 64,
        letterSpacing: -1,
        textAlign: 'left',
        color: '#ffffff',
        content: ''
      },
      body: {
        fontFamily: 'Arial',
        fontSize: 24,
        fontWeight: 400,
        lineHeight: 32,
        letterSpacing: 0,
        textAlign: 'left',
        color: '#cccccc',
        content: ''
      },
      caption: {
        fontFamily: 'Arial',
        fontSize: 14,
        fontWeight: 500,
        lineHeight: 20,
        letterSpacing: 0,
        textAlign: 'center',
        color: '#ffffff',
        content: ''
      }
    },
    createdAt: Date.now(),
    updatedAt: Date.now(),
    version: 1
  },
  {
    id: uuidv4(),
    name: '图片画廊模板',
    description: '网格布局的图片展示模板，适合作品集和产品展示',
    thumbnail: 'https://picsum.photos/seed/gallery/600/500',
    layers: createImageGallery(),
    colorPalette: defaultColorPalettes[1],
    typography: {
      heading: {
        fontFamily: 'Arial',
        fontSize: 32,
        fontWeight: 700,
        lineHeight: 40,
        letterSpacing: 0,
        textAlign: 'center',
        color: '#1a1a2e',
        content: ''
      },
      body: {
        fontFamily: 'Arial',
        fontSize: 16,
        fontWeight: 400,
        lineHeight: 24,
        letterSpacing: 0,
        textAlign: 'left',
        color: '#666666',
        content: ''
      },
      caption: {
        fontFamily: 'Arial',
        fontSize: 14,
        fontWeight: 400,
        lineHeight: 20,
        letterSpacing: 0,
        textAlign: 'center',
        color: '#999999',
        content: ''
      }
    },
    createdAt: Date.now(),
    updatedAt: Date.now(),
    version: 1
  }
];
