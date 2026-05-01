'use client';

import { motion } from 'framer-motion';
import type { DesignPreset } from '@/types';
import { cn } from '@/utils/cn';

interface PresetCardProps {
  preset: DesignPreset;
  onClick?: () => void;
  selected?: boolean;
  className?: string;
}

export function PresetCard({ preset, onClick, selected, className }: PresetCardProps) {
  return (
    <motion.div
      whileHover={{ scale: 1.02, y: -4 }}
      whileTap={{ scale: 0.98 }}
      onClick={onClick}
      className={cn(
        'card card-hover cursor-pointer overflow-hidden',
        selected && 'ring-2 ring-primary-500 ring-offset-2',
        className
      )}
    >
      <div className="relative aspect-video bg-gray-100">
        <img
          src={preset.thumbnail}
          alt={preset.name}
          className="w-full h-full object-cover"
        />
        <div className="absolute top-2 right-2 flex gap-1">
          {preset.colorPalette.colors.slice(0, 4).map((color, index) => (
            <div
              key={index}
              className="w-6 h-6 rounded-full border-2 border-white shadow-sm"
              style={{ backgroundColor: color }}
            />
          ))}
        </div>
      </div>
      <div className="p-4">
        <h3 className="font-semibold text-gray-900 truncate">{preset.name}</h3>
        <p className="text-sm text-gray-500 mt-1 line-clamp-2">
          {preset.description}
        </p>
        <div className="flex items-center justify-between mt-3">
          <span className="text-xs text-gray-400">
            {new Date(preset.updatedAt).toLocaleDateString('zh-CN')}
          </span>
          <span className="badge badge-primary">
            v{preset.version}
          </span>
        </div>
      </div>
    </motion.div>
  );
}
