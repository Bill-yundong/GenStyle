export interface ColorPalette {
  id: string;
  name: string;
  colors: string[];
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
}

export interface DesignLayer {
  id: string;
  type: 'rectangle' | 'text' | 'image' | 'group';
  name: string;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  opacity: number;
  visible: boolean;
  locked: boolean;
  zIndex: number;
  style: LayerStyle;
  children?: DesignLayer[];
  metadata?: LayerMetadata;
}

export interface LayerStyle {
  fill?: string;
  stroke?: string;
  strokeWidth?: number;
  borderRadius?: number;
  shadows?: Shadow[];
  text?: TextStyle;
  image?: ImageStyle;
}

export interface TextStyle {
  fontFamily: string;
  fontSize: number;
  fontWeight: number;
  lineHeight: number;
  letterSpacing: number;
  textAlign: 'left' | 'center' | 'right';
  color: string;
  content: string;
}

export interface ImageStyle {
  src: string;
  objectFit: 'cover' | 'contain' | 'fill';
}

export interface Shadow {
  x: number;
  y: number;
  blur: number;
  spread: number;
  color: string;
  inset: boolean;
}

export interface LayerMetadata {
  intent?: string;
  constraints?: {
    horizontal: 'left' | 'center' | 'right' | 'scale';
    vertical: 'top' | 'center' | 'bottom' | 'scale';
  };
  tags?: string[];
}

export interface DesignPreset {
  id: string;
  name: string;
  description: string;
  thumbnail: string;
  layers: DesignLayer[];
  colorPalette: ColorPalette;
  typography: TypographyPreset;
  createdAt: number;
  updatedAt: number;
  version: number;
}

export interface TypographyPreset {
  heading: TextStyle;
  body: TextStyle;
  caption: TextStyle;
}

export interface LayoutConstraints {
  width: number;
  height: number;
  padding: {
    top: number;
    right: number;
    bottom: number;
    left: number;
  };
  spacing: number;
  alignment: 'left' | 'center' | 'right';
}

export interface AIGCRequest {
  prompt: string;
  type: 'text' | 'image' | 'color' | 'layout';
  context?: {
    currentDesign?: DesignLayer[];
    constraints?: LayoutConstraints;
    colorPalette?: ColorPalette;
  };
  options?: {
    temperature?: number;
    maxTokens?: number;
    style?: string;
  };
}

export interface AIGCResponse {
  id: string;
  success: boolean;
  type: 'text' | 'image' | 'color' | 'layout';
  data: any;
  metadata?: {
    tokensUsed: number;
    processingTime: number;
    model: string;
  };
}

export interface WorkerMessage {
  type: 'RECOLOR' | 'GENERATE_PALETTE' | 'OPTIMIZE_LAYOUT' | 'SYNC_PRESETS';
  payload: any;
  id: string;
}

export interface WorkerResponse {
  success: boolean;
  data?: any;
  error?: string;
  id: string;
}
