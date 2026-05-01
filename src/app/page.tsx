'use client';

import { useEffect, useState, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { PresetCard } from '@/components/PresetCard';
import { ColorPalettePicker } from '@/components/ColorPalettePicker';
import { Toolbar } from '@/components/Toolbar';
import { CanvasRenderer } from '@/lib/canvasRenderer';
import { layoutEngine } from '@/lib/layoutEngine';
import { ColorEngine } from '@/lib/colorEngine';
import { imageReplacementEngine } from '@/lib/imageReplacementEngine';
import { layerAnalyzer } from '@/lib/layerAnalyzer';
import { aigcService } from '@/services/aigcService';
import { defaultPresets, defaultColorPalettes } from '@/data/defaultPresets';
import type { DesignPreset, DesignLayer, ColorPalette, LayoutConstraints } from '@/types';
import { cn } from '@/utils/cn';

export default function HomePage() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rendererRef = useRef<CanvasRenderer | null>(null);
  
  const [presets, setPresets] = useState<DesignPreset[]>(defaultPresets);
  const [selectedPreset, setSelectedPreset] = useState<DesignPreset | null>(null);
  const [currentLayers, setCurrentLayers] = useState<DesignLayer[]>([]);
  const [selectedPalette, setSelectedPalette] = useState<ColorPalette>(defaultColorPalettes[0]);
  const [isLoading, setIsLoading] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<string | null>(null);
  const [showAnalysis, setShowAnalysis] = useState(false);
  const [activeTab, setActiveTab] = useState<'presets' | 'colors'>('presets');
  const [initializing, setInitializing] = useState(true);

  useEffect(() => {
    const initRenderer = async () => {
      if (canvasRef.current && !rendererRef.current) {
        rendererRef.current = new CanvasRenderer(canvasRef.current);
      }

      if (defaultPresets.length > 0 && !selectedPreset) {
        const firstPreset = defaultPresets[0];
        
        if (rendererRef.current) {
          await rendererRef.current.preloadImages(firstPreset.layers);
        }
        
        setSelectedPreset(firstPreset);
        setCurrentLayers(firstPreset.layers);
        setSelectedPalette(firstPreset.colorPalette);
      }

      setInitializing(false);
    };

    initRenderer();

    return () => {
      rendererRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (rendererRef.current && currentLayers.length > 0) {
      rendererRef.current.setLayers(currentLayers);
    }
  }, [currentLayers]);

  const handlePresetSelect = useCallback(async (preset: DesignPreset) => {
    if (isLoading) return;
    
    setIsLoading(true);
    try {
      if (rendererRef.current) {
        await rendererRef.current.preloadImages(preset.layers);
      }
      
      setSelectedPreset(preset);
      setCurrentLayers(preset.layers);
      setSelectedPalette(preset.colorPalette);
      setAnalysisResult(null);
    } catch (error) {
      console.error('Preset load failed:', error);
    } finally {
      setIsLoading(false);
    }
  }, [isLoading]);

  const handleRecolor = useCallback(async () => {
    if (currentLayers.length === 0 || isLoading) return;
    
    setIsLoading(true);
    try {
      const result = ColorEngine.applyColorPalette(currentLayers, selectedPalette);
      setCurrentLayers([...result.layers]);
      setAnalysisResult(`已应用配色方案：${selectedPalette.name}，替换了 ${result.metadata.colorsReplaced} 个颜色，影响 ${result.metadata.layersModified} 个图层`);
      setShowAnalysis(true);
    } catch (error) {
      console.error('Recolor failed:', error);
      setAnalysisResult('换色操作失败，请重试');
      setShowAnalysis(true);
    } finally {
      setIsLoading(false);
    }
  }, [currentLayers, selectedPalette, isLoading]);

  const handleReplaceImage = useCallback(async () => {
    if (currentLayers.length === 0 || isLoading) return;
    
    setIsLoading(true);
    try {
      const imageLayers = imageReplacementEngine.extractAllImageLayers(currentLayers);
      
      if (imageLayers.length === 0) {
        setAnalysisResult('当前设计中没有图片图层');
        setShowAnalysis(true);
        return;
      }

      const result = imageReplacementEngine.replaceAllImages(
        currentLayers,
        (_, index) => imageReplacementEngine.generatePlaceholder({
          width: 400,
          height: 300,
          keywords: ['design', 'creative']
        })
      );

      if (rendererRef.current) {
        await rendererRef.current.preloadImages(result.layers);
      }

      setCurrentLayers([...result.layers]);
      setAnalysisResult(`已替换 ${result.metadata.imagesReplaced} 张图片`);
      setShowAnalysis(true);
    } catch (error) {
      console.error('Image replacement failed:', error);
      setAnalysisResult('图片替换操作失败，请重试');
      setShowAnalysis(true);
    } finally {
      setIsLoading(false);
    }
  }, [currentLayers, isLoading]);

  const handleOptimizeLayout = useCallback(() => {
    if (currentLayers.length === 0 || isLoading) return;
    
    setIsLoading(true);
    try {
      const constraints: LayoutConstraints = {
        width: 800,
        height: 600,
        padding: { top: 20, right: 20, bottom: 20, left: 20 },
        spacing: 16,
        alignment: 'center'
      };

      const result = layoutEngine.smartLayout(currentLayers, constraints);
      setCurrentLayers([...result.layers]);
      setAnalysisResult(`已使用 ${result.metadata.algorithm} 优化布局，调整了 ${result.metadata.adjustments} 个属性`);
      setShowAnalysis(true);
    } catch (error) {
      console.error('Layout optimization failed:', error);
      setAnalysisResult('布局优化操作失败，请重试');
      setShowAnalysis(true);
    } finally {
      setIsLoading(false);
    }
  }, [currentLayers, isLoading]);

  const handleAnalyze = useCallback(() => {
    if (currentLayers.length === 0 || isLoading) return;
    
    try {
      const analysis = layerAnalyzer.analyzeDesign(currentLayers);
      const suggestions = layerAnalyzer.suggestImprovements(analysis);
      
      const analysisText = `
📊 设计分析结果

• 总图层数：${analysis.totalLayers}
• 可见图层：${analysis.visibleLayers}
• 最大层级：${analysis.maxDepth}
• 布局模式：${analysis.layoutPattern}
• 估计用途：${analysis.estimatedPurpose}
• 唯一颜色数：${analysis.colorSummary.uniqueColors}
• 主要颜色：${analysis.colorSummary.dominantColors.slice(0, 3).join(', ')}

💡 改进建议：
${suggestions.length > 0 ? suggestions.map((s, i) => `${i + 1}. ${s}`).join('\n') : '设计看起来很棒！'}
      `;
      
      setAnalysisResult(analysisText);
      setShowAnalysis(true);
    } catch (error) {
      console.error('Analysis failed:', error);
      setAnalysisResult('图层分析操作失败，请重试');
      setShowAnalysis(true);
    }
  }, [currentLayers, isLoading]);

  const handleGenerateText = useCallback(async () => {
    if (isLoading) return;
    
    setIsLoading(true);
    try {
      const response = await aigcService.generateContent({
        prompt: '为智能设计平台生成一句吸引人的营销文案',
        type: 'text',
        options: { temperature: 0.8 }
      });

      if (response.success) {
        const textLayers = currentLayers.filter(l => l.style.text);
        
        if (textLayers.length > 0) {
          const newLayers = currentLayers.map(layer => {
            if (layer.style.text) {
              return {
                ...layer,
                style: {
                  ...layer.style,
                  text: {
                    ...layer.style.text,
                    content: response.data
                  }
                }
              };
            }
            return layer;
          });
          
          setCurrentLayers([...newLayers]);
          setAnalysisResult(`AI 生成文案：${response.data}`);
          setShowAnalysis(true);
        } else {
          setAnalysisResult('当前设计中没有文本图层可替换');
          setShowAnalysis(true);
        }
      } else {
        throw new Error('AI 服务返回失败');
      }
    } catch (error) {
      console.error('Text generation failed:', error);
      setAnalysisResult('AI 文案生成失败，请重试');
      setShowAnalysis(true);
    } finally {
      setIsLoading(false);
    }
  }, [currentLayers, isLoading]);

  const handleGenerateImage = useCallback(async () => {
    if (isLoading) return;
    
    setIsLoading(true);
    try {
      const response = await aigcService.generateContent({
        prompt: 'modern creative design concept with abstract shapes',
        type: 'image',
        options: { style: 'minimal' }
      });

      if (response.success) {
        const imageLayers = currentLayers.filter(l => l.style.image);
        
        if (imageLayers.length > 0) {
          const newLayers = currentLayers.map(layer => {
            if (layer.style.image) {
              return {
                ...layer,
                style: {
                  ...layer.style,
                  image: {
                    ...layer.style.image,
                    src: response.data
                  }
                }
              };
            }
            return layer;
          });

          if (rendererRef.current) {
            await rendererRef.current.preloadImages(newLayers);
          }
          
          setCurrentLayers([...newLayers]);
          setAnalysisResult('AI 图片已生成并应用');
          setShowAnalysis(true);
        } else {
          setAnalysisResult('当前设计中没有图片图层可替换');
          setShowAnalysis(true);
        }
      } else {
        throw new Error('AI 服务返回失败');
      }
    } catch (error) {
      console.error('Image generation failed:', error);
      setAnalysisResult('AI 配图生成失败，请重试');
      setShowAnalysis(true);
    } finally {
      setIsLoading(false);
    }
  }, [currentLayers, isLoading]);

  const handleSave = useCallback(() => {
    if (!selectedPreset || isLoading) return;
    
    setIsLoading(true);
    try {
      const updatedPreset: DesignPreset = {
        ...selectedPreset,
        layers: [...currentLayers],
        colorPalette: selectedPalette,
        updatedAt: Date.now(),
        version: selectedPreset.version + 1
      };
      
      setSelectedPreset(updatedPreset);
      setPresets(prev => prev.map(p => p.id === updatedPreset.id ? updatedPreset : p));
      
      setAnalysisResult(`设计已保存，版本 ${updatedPreset.version}`);
      setShowAnalysis(true);
    } catch (error) {
      console.error('Save failed:', error);
      setAnalysisResult('保存操作失败，请重试');
      setShowAnalysis(true);
    } finally {
      setIsLoading(false);
    }
  }, [selectedPreset, currentLayers, selectedPalette, isLoading]);

  const handleExport = useCallback(async () => {
    if (!rendererRef.current || isLoading) return;
    
    setIsLoading(true);
    try {
      const dataUrl = await rendererRef.current.exportToPNG();
      const link = document.createElement('a');
      link.download = `genstyle-${Date.now()}.png`;
      link.href = dataUrl;
      link.click();
      
      setAnalysisResult('设计已导出为 PNG');
      setShowAnalysis(true);
    } catch (error) {
      console.error('Export failed:', error);
      setAnalysisResult('导出操作失败，请重试');
      setShowAnalysis(true);
    } finally {
      setIsLoading(false);
    }
  }, [isLoading]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
      <header className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-screen-2xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-primary-500 to-primary-700 rounded-xl flex items-center justify-center">
              <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21a4 4 0 01-4-4V5a2 2 0 012-2h4a2 2 0 012 2v12a4 4 0 01-4 4zm0 0h12a2 2 0 002-2v-4a2 2 0 00-2-2h-2.343M11 7.343l1.657-1.657a2 2 0 012.828 0l2.829 2.829a2 2 0 010 2.828l-8.486 8.485M7 17h.01" />
              </svg>
            </div>
            <div>
              <h1 className="text-xl font-bold text-gray-900">GenStyle</h1>
              <p className="text-xs text-gray-500">AIGC 智能设计平台</p>
            </div>
          </div>
          
          <div className="flex items-center gap-4">
            {(isLoading || initializing) && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="flex items-center gap-2 text-sm text-primary-600"
              >
                <svg className="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
                {initializing ? '初始化中...' : '处理中...'}
              </motion.div>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-screen-2xl mx-auto p-4">
        <div className="mb-4">
          <Toolbar
            onRecolor={handleRecolor}
            onReplaceImage={handleReplaceImage}
            onOptimizeLayout={handleOptimizeLayout}
            onAnalyze={handleAnalyze}
            onGenerateText={handleGenerateText}
            onGenerateImage={handleGenerateImage}
            onExport={handleExport}
            onSave={handleSave}
          />
        </div>

        <div className="flex gap-4">
          <aside className="w-80 shrink-0">
            <div className="card">
              <div className="flex border-b border-gray-200">
                <button
                  onClick={() => setActiveTab('presets')}
                  className={cn(
                    'flex-1 px-4 py-3 text-sm font-medium transition-colors',
                    activeTab === 'presets'
                      ? 'text-primary-600 border-b-2 border-primary-500'
                      : 'text-gray-500 hover:text-gray-700'
                  )}
                >
                  设计预设
                </button>
                <button
                  onClick={() => setActiveTab('colors')}
                  className={cn(
                    'flex-1 px-4 py-3 text-sm font-medium transition-colors',
                    activeTab === 'colors'
                      ? 'text-primary-600 border-b-2 border-primary-500'
                      : 'text-gray-500 hover:text-gray-700'
                  )}
                >
                  配色方案
                </button>
              </div>

              <div className="p-4 max-h-[calc(100vh-280px)] overflow-y-auto">
                <AnimatePresence mode="wait">
                  {activeTab === 'presets' ? (
                    <motion.div
                      key="presets"
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: 20 }}
                      className="space-y-4"
                    >
                      {presets.map(preset => (
                        <PresetCard
                          key={preset.id}
                          preset={preset}
                          selected={selectedPreset?.id === preset.id}
                          onClick={() => handlePresetSelect(preset)}
                        />
                      ))}
                    </motion.div>
                  ) : (
                    <motion.div
                      key="colors"
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -20 }}
                    >
                      <ColorPalettePicker
                        palettes={defaultColorPalettes}
                        selectedPalette={selectedPalette}
                        onSelect={setSelectedPalette}
                      />
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </aside>

          <div className="flex-1 space-y-4">
            <div className="card p-4">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-lg font-semibold text-gray-900">
                    {selectedPreset?.name || '设计画布'}
                  </h2>
                  {selectedPreset && (
                    <p className="text-sm text-gray-500">
                      版本 {selectedPreset.version} · 更新于 {new Date(selectedPreset.updatedAt).toLocaleString('zh-CN')}
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <span className="badge badge-primary">
                    {currentLayers.length} 个图层
                  </span>
                </div>
              </div>

              <div className="relative bg-gray-100 rounded-xl overflow-hidden flex items-center justify-center min-h-[600px]">
                <canvas
                  ref={canvasRef}
                  className="max-w-full max-h-full"
                  style={{ width: '800px', height: '600px' }}
                />
                
                <AnimatePresence>
                  {isLoading && (
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="absolute inset-0 bg-white/80 flex items-center justify-center backdrop-blur-sm"
                    >
                      <div className="flex flex-col items-center gap-3">
                        <div className="relative">
                          <svg className="w-12 h-12 text-primary-600" viewBox="0 0 24 24" fill="none">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                            <path 
                              className="opacity-75" 
                              fill="currentColor" 
                              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                            >
                              <animateTransform
                                attributeName="transform"
                                type="rotate"
                                from="0 12 12"
                                to="360 12 12"
                                dur="1s"
                                repeatCount="indefinite"
                              />
                            </path>
                          </svg>
                        </div>
                        <span className="text-sm font-medium text-gray-700">正在处理...</span>
                        <span className="text-xs text-gray-400">请稍候</span>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>

            <AnimatePresence>
              {showAnalysis && analysisResult && (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 20 }}
                  className="card p-4"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex items-start gap-3">
                      <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center shrink-0">
                        <svg className="w-4 h-4 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                        </svg>
                      </div>
                      <pre className="text-sm text-gray-700 whitespace-pre-wrap font-sans">
                        {analysisResult}
                      </pre>
                    </div>
                    <button
                      onClick={() => setShowAnalysis(false)}
                      className="text-gray-400 hover:text-gray-600 transition-colors"
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </main>
    </div>
  );
}
