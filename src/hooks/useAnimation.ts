import { useCallback, useEffect, useRef, useState } from 'react';
import type { AnimationControls, AnimationProps, Variant } from 'framer-motion';
import { animate, motion, useAnimation, useInView } from 'framer-motion';

export interface LayerAnimationOptions {
  duration?: number;
  delay?: number;
  easing?: string;
  type?: 'tween' | 'spring' | 'inertia';
  stiffness?: number;
  damping?: number;
}

export const defaultAnimations = {
  fadeIn: {
    initial: { opacity: 0 },
    animate: { opacity: 1 },
    transition: { duration: 0.5 }
  },
  slideUp: {
    initial: { opacity: 0, y: 50 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.5, ease: 'easeOut' }
  },
  slideDown: {
    initial: { opacity: 0, y: -50 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.5, ease: 'easeOut' }
  },
  slideLeft: {
    initial: { opacity: 0, x: 50 },
    animate: { opacity: 1, x: 0 },
    transition: { duration: 0.5, ease: 'easeOut' }
  },
  slideRight: {
    initial: { opacity: 0, x: -50 },
    animate: { opacity: 1, x: 0 },
    transition: { duration: 0.5, ease: 'easeOut' }
  },
  scaleIn: {
    initial: { opacity: 0, scale: 0.8 },
    animate: { opacity: 1, scale: 1 },
    transition: { duration: 0.4, ease: 'easeOut' }
  },
  bounceIn: {
    initial: { opacity: 0, scale: 0.3 },
    animate: { opacity: 1, scale: 1 },
    transition: { type: 'spring', stiffness: 200, damping: 10 }
  },
  rotateIn: {
    initial: { opacity: 0, rotate: -180, scale: 0.5 },
    animate: { opacity: 1, rotate: 0, scale: 1 },
    transition: { duration: 0.6, ease: 'easeOut' }
  }
};

export const createVariants = (animationType: keyof typeof defaultAnimations) => {
  return defaultAnimations[animationType];
};

export function useLayerAnimation(
  animationType: keyof typeof defaultAnimations = 'fadeIn',
  options?: LayerAnimationOptions
) {
  const controls = useAnimation();
  const [isAnimating, setIsAnimating] = useState(false);
  const [isComplete, setIsComplete] = useState(false);

  const baseVariants = defaultAnimations[animationType];
  const variants = {
    ...baseVariants,
    initial: baseVariants.initial,
    animate: {
      ...baseVariants.animate,
      transition: {
        ...baseVariants.transition,
        ...(options?.duration && { duration: options.duration }),
        ...(options?.delay && { delay: options.delay }),
        ...(options?.easing && { ease: options.easing }),
        ...(options?.type && { type: options.type }),
        ...(options?.stiffness && { stiffness: options.stiffness }),
        ...(options?.damping && { damping: options.damping })
      }
    }
  };

  const startAnimation = useCallback(async () => {
    setIsAnimating(true);
    setIsComplete(false);
    try {
      await controls.start(variants.animate);
      setIsComplete(true);
    } finally {
      setIsAnimating(false);
    }
  }, [controls, variants]);

  const resetAnimation = useCallback(() => {
    controls.set(variants.initial as any);
    setIsComplete(false);
    setIsAnimating(false);
  }, [controls, variants]);

  return {
    controls,
    variants,
    isAnimating,
    isComplete,
    startAnimation,
    resetAnimation
  };
}

export function useInViewAnimation(
  animationType: keyof typeof defaultAnimations = 'fadeIn',
  options?: {
    once?: boolean;
    threshold?: number;
    animationOptions?: LayerAnimationOptions;
  }
) {
  const ref = useRef<HTMLDivElement>(null);
  const isInView = useInView(ref, {
    once: options?.once ?? true,
    amount: options?.threshold ?? 0.2
  });
  
  const { controls, variants, isAnimating, isComplete, startAnimation, resetAnimation } = 
    useLayerAnimation(animationType, options?.animationOptions);

  useEffect(() => {
    if (isInView) {
      startAnimation();
    }
  }, [isInView, startAnimation]);

  return {
    ref,
    controls,
    variants,
    isInView,
    isAnimating,
    isComplete,
    resetAnimation
  };
}

export function useColorTransition(
  initialColor: string,
  targetColor: string,
  duration: number = 0.5
) {
  const [currentColor, setCurrentColor] = useState(initialColor);
  const [isAnimating, setIsAnimating] = useState(false);

  const animateToColor = useCallback((newColor: string) => {
    setIsAnimating(true);
    
    const startColor = currentColor;
    const startTime = performance.now();

    const animate = (time: number) => {
      const progress = Math.min((time - startTime) / (duration * 1000), 1);
      const easedProgress = 1 - Math.pow(1 - progress, 3);

      const startRgb = hexToRgb(startColor);
      const endRgb = hexToRgb(newColor);

      if (startRgb && endRgb) {
        const r = Math.round(startRgb.r + (endRgb.r - startRgb.r) * easedProgress);
        const g = Math.round(startRgb.g + (endRgb.g - startRgb.g) * easedProgress);
        const b = Math.round(startRgb.b + (endRgb.b - startRgb.b) * easedProgress);
        
        setCurrentColor(rgbToHex(r, g, b));
      }

      if (progress < 1) {
        requestAnimationFrame(animate);
      } else {
        setIsAnimating(false);
      }
    };

    requestAnimationFrame(animate);
  }, [currentColor, duration]);

  return {
    currentColor,
    isAnimating,
    animateToColor
  };
}

function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return result
    ? {
        r: parseInt(result[1], 16),
        g: parseInt(result[2], 16),
        b: parseInt(result[3], 16)
      }
    : null;
}

function rgbToHex(r: number, g: number, b: number): string {
  return '#' + [r, g, b].map(x => {
    const hex = x.toString(16);
    return hex.length === 1 ? '0' + hex : hex;
  }).join('');
}

export function useStaggeredAnimation(
  itemCount: number,
  animationType: keyof typeof defaultAnimations = 'fadeIn',
  staggerDelay: number = 0.1
) {
  const controls = useAnimation();
  const [isAnimating, setIsAnimating] = useState(false);

  const baseVariants = defaultAnimations[animationType];
  
  const containerVariants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: {
        staggerChildren: staggerDelay
      }
    }
  };

  const itemVariants = {
    hidden: baseVariants.initial,
    show: baseVariants.animate
  };

  const startAnimation = useCallback(async () => {
    setIsAnimating(true);
    try {
      await controls.start('show');
    } finally {
      setIsAnimating(false);
    }
  }, [controls]);

  const resetAnimation = useCallback(() => {
    controls.set('hidden');
    setIsAnimating(false);
  }, [controls]);

  return {
    controls,
    containerVariants,
    itemVariants,
    isAnimating,
    startAnimation,
    resetAnimation
  };
}
