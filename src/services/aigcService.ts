import { v4 as uuidv4 } from 'uuid';
import type { AIGCRequest, AIGCResponse, ColorPalette, DesignLayer, LayoutConstraints } from '@/types';

const API_BASE_URL = process.env.NEXT_PUBLIC_AIGC_API_URL || 'https://api.openai.com/v1';
const API_KEY = process.env.NEXT_PUBLIC_AIGC_API_KEY || '';

class AIGCService {
  private model: string = 'gpt-4';
  
  constructor() {}
  
  async generateContent(request: AIGCRequest): Promise<AIGCResponse> {
    const startTime = Date.now();
    
    try {
      let result: any;
      
      switch (request.type) {
        case 'text':
          result = await this.generateText(request);
          break;
        case 'image':
          result = await this.generateImage(request);
          break;
        case 'color':
          result = await this.generateColorPalette(request);
          break;
        case 'layout':
          result = await this.optimizeLayout(request);
          break;
        default:
          throw new Error(`Unsupported request type: ${request.type}`);
      }
      
      const processingTime = Date.now() - startTime;
      
      return {
        id: uuidv4(),
        success: true,
        type: request.type,
        data: result,
        metadata: {
          tokensUsed: 0,
          processingTime,
          model: this.model
        }
      };
    } catch (error) {
      return {
        id: uuidv4(),
        success: false,
        type: request.type,
        data: null,
        metadata: {
          tokensUsed: 0,
          processingTime: Date.now() - startTime,
          model: this.model
        }
      };
    }
  }
  
  private async generateText(request: AIGCRequest): Promise<string> {
    const systemPrompt = `你是一个专业的内容创作者，擅长生成吸引人的标题、描述和营销文案。
请根据用户的需求生成简洁、有力的内容。`;
    
    const messages = [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: request.prompt }
    ];
    
    try {
      const response = await fetch(`${API_BASE_URL}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${API_KEY}`
        },
        body: JSON.stringify({
          model: this.model,
          messages,
          temperature: request.options?.temperature || 0.7,
          max_tokens: request.options?.maxTokens || 500
        })
      });
      
      if (!response.ok) {
        throw new Error(`API request failed: ${response.status}`);
      }
      
      const data = await response.json();
      return data.choices[0].message.content.trim();
    } catch (error) {
      console.error('Error generating text:', error);
      return this.generateMockText(request.prompt);
    }
  }
  
  private generateMockText(prompt: string): string {
    const mockTexts = [
      '探索无限创意，释放设计潜能。',
      '一键生成专业级视觉内容。',
      '智能设计，让创意触手可及。',
      '用 AI 重新定义设计工作流。'
    ];
    return mockTexts[Math.floor(Math.random() * mockTexts.length)];
  }
  
  private async generateImage(request: AIGCRequest): Promise<string> {
    try {
      const response = await fetch(`${API_BASE_URL}/images/generations`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${API_KEY}`
        },
        body: JSON.stringify({
          prompt: request.prompt,
          n: 1,
          size: '1024x1024'
        })
      });
      
      if (!response.ok) {
        throw new Error(`API request failed: ${response.status}`);
      }
      
      const data = await response.json();
      return data.data[0].url;
    } catch (error) {
      console.error('Error generating image:', error);
      return `https://picsum.photos/seed/${uuidv4()}/800/600`;
    }
  }
  
  private async generateColorPalette(request: AIGCRequest): Promise<ColorPalette> {
    const prompt = `请为以下场景生成一个和谐的配色方案：${request.prompt}。
返回格式请严格遵循 JSON 格式，包含以下字段：
- name: 配色方案名称
- colors: 包含6个十六进制颜色值的数组
- primaryColor: 主色调（从 colors 中选择）
- secondaryColor: 辅助色（从 colors 中选择）
- accentColor: 强调色（从 colors 中选择）`;

    try {
      const response = await fetch(`${API_BASE_URL}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${API_KEY}`
        },
        body: JSON.stringify({
          model: this.model,
          messages: [
            { role: 'system', content: '你是一个专业的色彩顾问，擅长生成和谐美观的配色方案。请严格按照 JSON 格式返回结果。' },
            { role: 'user', content: prompt }
          ],
          response_format: { type: 'json_object' },
          temperature: 0.8
        })
      });
      
      if (!response.ok) {
        throw new Error(`API request failed: ${response.status}`);
      }
      
      const data = await response.json();
      const palette = JSON.parse(data.choices[0].message.content);
      
      return {
        id: uuidv4(),
        ...palette
      };
    } catch (error) {
      console.error('Error generating color palette:', error);
      return this.generateMockColorPalette(request.prompt);
    }
  }
  
  private generateMockColorPalette(prompt: string): ColorPalette {
    const palettes = [
      {
        name: '现代简约',
        colors: ['#1a1a2e', '#16213e', '#0f3460', '#e94560', '#f8f5f2', '#ffffff'],
        primaryColor: '#1a1a2e',
        secondaryColor: '#0f3460',
        accentColor: '#e94560'
      },
      {
        name: '自然清新',
        colors: ['#2d5016', '#4a7c23', '#6b9b37', '#8bc34a', '#f1f8e9', '#ffffff'],
        primaryColor: '#2d5016',
        secondaryColor: '#6b9b37',
        accentColor: '#8bc34a'
      },
      {
        name: '温暖活力',
        colors: ['#ff5722', '#ff7043', '#ff8a65', '#ffccbc', '#fff3e0', '#ffffff'],
        primaryColor: '#ff5722',
        secondaryColor: '#ff8a65',
        accentColor: '#ffccbc'
      }
    ];
    
    const selected = palettes[Math.floor(Math.random() * palettes.length)];
    return {
      id: uuidv4(),
      ...selected
    };
  }
  
  private async optimizeLayout(request: AIGCRequest): Promise<DesignLayer[]> {
    const { currentDesign, constraints } = request.context || {};
    
    if (!currentDesign || currentDesign.length === 0) {
      throw new Error('No design layers provided for layout optimization');
    }
    
    const prompt = `请优化以下设计的排版布局：
    
当前设计图层：
${JSON.stringify(currentDesign, null, 2)}

约束条件：
- 画布宽度：${constraints?.width || 800}px
- 画布高度：${constraints?.height || 600}px
- 内边距：上 ${constraints?.padding?.top || 20}px，右 ${constraints?.padding?.right || 20}px，下 ${constraints?.padding?.bottom || 20}px，左 ${constraints?.padding?.left || 20}px
- 对齐方式：${constraints?.alignment || 'center'}

请返回优化后的图层数组，保持原有图层数量和类型，只调整位置、大小和间距。
请直接返回 JSON 数组格式，不要包含其他解释文字。`;

    try {
      const response = await fetch(`${API_BASE_URL}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${API_KEY}`
        },
        body: JSON.stringify({
          model: this.model,
          messages: [
            { role: 'system', content: '你是一个专业的 UI/UX 设计师，擅长优化排版布局。请直接返回 JSON 数组格式的结果。' },
            { role: 'user', content: prompt }
          ],
          response_format: { type: 'json_object' },
          temperature: 0.7
        })
      });
      
      if (!response.ok) {
        throw new Error(`API request failed: ${response.status}`);
      }
      
      const data = await response.json();
      const result = JSON.parse(data.choices[0].message.content);
      
      return Array.isArray(result) ? result : result.layers || currentDesign;
    } catch (error) {
      console.error('Error optimizing layout:', error);
      return this.autoLayout(currentDesign, constraints);
    }
  }
  
  private autoLayout(
    layers: DesignLayer[],
    constraints?: LayoutConstraints
  ): DesignLayer[] {
    const width = constraints?.width || 800;
    const height = constraints?.height || 600;
    const padding = constraints?.padding || { top: 20, right: 20, bottom: 20, left: 20 };
    const spacing = constraints?.spacing || 16;
    
    const sortedLayers = [...layers].sort((a, b) => a.zIndex - b.zIndex);
    
    const visibleLayers = sortedLayers.filter(l => l.visible && !l.locked);
    
    if (visibleLayers.length === 0) return layers;
    
    const totalHeight = visibleLayers.reduce((sum, layer) => sum + layer.height, 0);
    const totalSpacing = spacing * (visibleLayers.length - 1);
    const contentHeight = totalHeight + totalSpacing;
    
    const availableHeight = height - padding.top - padding.bottom;
    let startY = padding.top + Math.max(0, (availableHeight - contentHeight) / 2);
    
    return layers.map(layer => {
      if (!visibleLayers.includes(layer)) return layer;
      
      const x = padding.left;
      const y = startY;
      
      startY += layer.height + spacing;
      
      return {
        ...layer,
        x,
        y,
        width: Math.min(layer.width, width - padding.left - padding.right)
      };
    });
  }
}

export const aigcService = new AIGCService();
