'use client';

import { motion } from 'framer-motion';
import type { ColorPalette } from '@/types';
import { cn } from '@/utils/cn';

interface ColorPalettePickerProps {
  palettes: ColorPalette[];
  selectedPalette?: ColorPalette;
  onSelect?: (palette: ColorPalette) => void;
  className?: string;
}

export function ColorPalettePicker({ 
  palettes, 
  selectedPalette, 
  onSelect,
  className 
}: ColorPalettePickerProps) {
  return (
    <div className={cn('space-y-3', className)}>
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-medium text-gray-700">配色方案</h3>
        <span className="text-xs text-gray-400">
          {palettes.length} 个可用
        </span>
      </div>
      
      <div className="grid grid-cols-1 gap-3">
        {palettes.map((palette) => (
          <motion.button
            key={palette.id}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => onSelect?.(palette)}
            className={cn(
              'flex items-center gap-3 p-3 rounded-lg border transition-all',
              selectedPalette?.id === palette.id
                ? 'border-primary-500 bg-primary-50'
                : 'border-gray-200 hover:border-gray-300 bg-white'
            )}
          >
            <div className="flex items-center gap-1">
              {palette.colors.map((color, index) => (
                <div
                  key={index}
                  className={cn(
                    'w-8 h-8 border border-gray-200',
                    index === 0 && 'rounded-l-md',
                    index === palette.colors.length - 1 && 'rounded-r-md'
                  )}
                  style={{ backgroundColor: color }}
                />
              ))}
            </div>
            <div className="text-left">
              <p className={cn(
                'text-sm font-medium',
                selectedPalette?.id === palette.id ? 'text-primary-700' : 'text-gray-700'
              )}>
                {palette.name}
              </p>
              <p className="text-xs text-gray-400">
                {palette.colors.length} 种颜色
              </p>
            </div>
            {selectedPalette?.id === palette.id && (
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                className="ml-auto"
              >
                <svg className="w-5 h-5 text-primary-500" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                </svg>
              </motion.div>
            )}
          </motion.button>
        ))}
      </div>
    </div>
  );
}
