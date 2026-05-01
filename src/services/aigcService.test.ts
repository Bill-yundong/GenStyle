import { describe, it, expect, vi, beforeEach } from 'vitest';
import { aigcService } from './aigcService';
import type { AIGCRequest, DesignLayer } from '@/types';

describe('AIGCService', () => {
  beforeEach(() => {
    global.fetch = vi.fn();
  });

  describe('generateContent - text', () => {
    it('应该成功生成文本内容', async () => {
      const mockResponse = {
        choices: [{
          message: { content: '这是生成的测试文本内容' }
        }]
      };

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse)
      });

      const request: AIGCRequest = {
        prompt: '生成一句欢迎语',
        type: 'text',
        options: { temperature: 0.7 }
      };

      const response = await aigcService.generateContent(request);

      expect(response.success).toBe(true);
      expect(response.type).toBe('text');
      expect(typeof response.data).toBe('string');
      expect(response.metadata?.processingTime).toBeGreaterThanOrEqual(0);
    });

    it('当 API 失败时应该返回模拟数据', async () => {
      (global.fetch as any).mockRejectedValueOnce(new Error('Network error'));

      const request: AIGCRequest = {
        prompt: '测试',
        type: 'text'
      };

      const response = await aigcService.generateContent(request);

      expect(response.success).toBe(true);
      expect(typeof response.data).toBe('string');
      expect(response.data.length).toBeGreaterThan(0);
    });
  });

  describe('generateContent - image', () => {
    it('应该成功生成图像 URL', async () => {
      const mockResponse = {
        data: [{
          url: 'https://example.com/generated-image.jpg'
        }]
      };

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse)
      });

      const request: AIGCRequest = {
        prompt: '美丽的风景',
        type: 'image'
      };

      const response = await aigcService.generateContent(request);

      expect(response.success).toBe(true);
      expect(response.type).toBe('image');
      expect(typeof response.data).toBe('string');
    });

    it('当 API 失败时应该返回占位图像 URL', async () => {
      (global.fetch as any).mockRejectedValueOnce(new Error('API error'));

      const request: AIGCRequest = {
        prompt: '测试图像',
        type: 'image'
      };

      const response = await aigcService.generateContent(request);

      expect(response.success).toBe(true);
      expect(response.data).toContain('picsum.photos');
    });
  });

  describe('generateContent - color', () => {
    it('应该成功生成配色方案', async () => {
      const mockResponse = {
        choices: [{
          message: {
            content: JSON.stringify({
              name: '测试配色',
              colors: ['#ff0000', '#00ff00', '#0000ff', '#ffff00', '#ff00ff', '#00ffff'],
              primaryColor: '#ff0000',
              secondaryColor: '#00ff00',
              accentColor: '#0000ff'
            })
          }
        }]
      };

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse)
      });

      const request: AIGCRequest = {
        prompt: '为科技公司生成配色方案',
        type: 'color'
      };

      const response = await aigcService.generateContent(request);

      expect(response.success).toBe(true);
      expect(response.type).toBe('color');
      expect(response.data.colors.length).toBeGreaterThan(0);
    });

    it('当 API 失败时应该返回模拟配色方案', async () => {
      (global.fetch as any).mockRejectedValueOnce(new Error('API error'));

      const request: AIGCRequest = {
        prompt: '测试配色',
        type: 'color'
      };

      const response = await aigcService.generateContent(request);

      expect(response.success).toBe(true);
      expect(response.data.colors.length).toBeGreaterThan(0);
      expect(response.data.primaryColor).toBeDefined();
    });
  });

  describe('generateContent - layout', () => {
    it('应该成功优化布局', async () => {
      const testLayers: DesignLayer[] = [
        {
          id: 'layer1',
          type: 'rectangle',
          name: 'Layer 1',
          x: 0, y: 0, width: 100, height: 50,
          rotation: 0, opacity: 1, visible: true, locked: false, zIndex: 0,
          style: {}
        }
      ];

      const mockResponse = {
        choices: [{
          message: {
            content: JSON.stringify({
              layers: [
                { ...testLayers[0], x: 50, y: 50 }
              ]
            })
          }
        }]
      };

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse)
      });

      const request: AIGCRequest = {
        prompt: '优化布局',
        type: 'layout',
        context: {
          currentDesign: testLayers,
          constraints: {
            width: 800,
            height: 600,
            padding: { top: 20, right: 20, bottom: 20, left: 20 },
            spacing: 16,
            alignment: 'center'
          }
        }
      };

      const response = await aigcService.generateContent(request);

      expect(response.success).toBe(true);
      expect(response.type).toBe('layout');
    });

    it('当没有提供设计图层时应该返回失败', async () => {
      const request: AIGCRequest = {
        prompt: '优化布局',
        type: 'layout',
        context: {
          currentDesign: [],
          constraints: {
            width: 800,
            height: 600,
            padding: { top: 20, right: 20, bottom: 20, left: 20 },
            spacing: 16,
            alignment: 'center'
          }
        }
      };

      const response = await aigcService.generateContent(request);

      expect(response.success).toBe(false);
    });

    it('当 API 失败时应该返回自动布局', async () => {
      const testLayers: DesignLayer[] = [
        {
          id: 'layer1',
          type: 'rectangle',
          name: 'Layer 1',
          x: 0, y: 0, width: 100, height: 50,
          rotation: 0, opacity: 1, visible: true, locked: false, zIndex: 0,
          style: {}
        },
        {
          id: 'layer2',
          type: 'rectangle',
          name: 'Layer 2',
          x: 0, y: 0, width: 100, height: 50,
          rotation: 0, opacity: 1, visible: true, locked: false, zIndex: 1,
          style: {}
        }
      ];

      (global.fetch as any).mockRejectedValueOnce(new Error('API error'));

      const request: AIGCRequest = {
        prompt: '优化布局',
        type: 'layout',
        context: {
          currentDesign: testLayers
        }
      };

      const response = await aigcService.generateContent(request);

      expect(response.success).toBe(true);
      expect(Array.isArray(response.data)).toBe(true);
      expect(response.data.length).toBe(2);
    });
  });

  describe('错误处理', () => {
    it('对不支持的请求类型应该失败', async () => {
      const request: AIGCRequest = {
        prompt: '测试',
        type: 'unsupported' as any
      };

      const response = await aigcService.generateContent(request);

      expect(response.success).toBe(false);
    });

    it('应该返回正确的元数据', async () => {
      const mockResponse = {
        choices: [{
          message: { content: '测试内容' }
        }]
      };

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse)
      });

      const request: AIGCRequest = {
        prompt: '测试',
        type: 'text'
      };

      const response = await aigcService.generateContent(request);

      expect(response.metadata?.processingTime).toBeGreaterThanOrEqual(0);
      expect(response.metadata?.tokensUsed).toBe(0);
      expect(response.metadata?.model).toBe('gpt-4');
    });

    it('应该生成唯一的响应 ID', async () => {
      const mockResponse = {
        choices: [{
          message: { content: '测试内容' }
        }]
      };

      (global.fetch as any).mockResolvedValue({
        ok: true,
        json: () => Promise.resolve(mockResponse)
      });

      const request: AIGCRequest = {
        prompt: '测试',
        type: 'text'
      };

      const response1 = await aigcService.generateContent(request);
      const response2 = await aigcService.generateContent(request);

      expect(response1.id).not.toBe(response2.id);
    });
  });
});
