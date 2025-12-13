// Design System Types and Constants

// Color Palette
export const colors = {
  background: "bg-background",
  foreground: "text-foreground",
  card: "bg-card",
  cardForeground: "text-card-foreground",
  popover: "bg-popover",
  popoverForeground: "text-popover-foreground",
  primary: "bg-primary",
  primaryForeground: "text-primary-foreground",
  secondary: "bg-secondary",
  secondaryForeground: "text-secondary-foreground",
  muted: "bg-muted",
  mutedForeground: "text-muted-foreground",
  accent: "bg-accent",
  accentForeground: "text-accent-foreground",
  destructive: "bg-destructive",
  destructiveForeground: "text-destructive",
  border: "border-border",
  input: "border-input",
  ring: "ring-ring",
} as const

// Spacing Scale
export const spacing = {
  0: "0",
  1: "1",     // 0.25rem
  1.5: "1.5", // 0.375rem
  2: "2",     // 0.5rem
  3: "3",     // 0.75rem
  4: "4",     // 1rem
  5: "5",     // 1.25rem
  6: "6",     // 1.5rem
  8: "8",     // 2rem
  10: "10",   // 2.5rem
  12: "12",   // 3rem
  16: "16",   // 4rem
  20: "20",   // 5rem
  24: "24",   // 6rem
  32: "32",   // 8rem
  40: "40",   // 10rem
  48: "48",   // 12rem
  56: "56",   // 14rem
  64: "64",   // 16rem
} as const

// Border Radius
export const radius = {
  none: "rounded-none",
  sm: "rounded-sm",
  md: "rounded-md",
  lg: "rounded-lg",
  xl: "rounded-xl",
  "2xl": "rounded-2xl",
  "3xl": "rounded-3xl",
  "4xl": "rounded-4xl",
  full: "rounded-full",
} as const

// Typography
export const fontSize = {
  xs: "text-xs",
  sm: "text-sm",
  base: "text-base",
  lg: "text-lg",
  xl: "text-xl",
  "2xl": "text-2xl",
  "3xl": "text-3xl",
  "4xl": "text-4xl",
  "5xl": "text-5xl",
} as const

export const fontWeight = {
  normal: "font-normal",
  medium: "font-medium",
  semibold: "font-semibold",
  bold: "font-bold",
} as const

// Breakpoints
export const breakpoints = {
  sm: "640px",
  md: "768px",
  lg: "1024px",
  xl: "1280px",
  "2xl": "1536px",
} as const

// Type definitions
export type ColorKey = keyof typeof colors
export type SpacingKey = keyof typeof spacing
export type RadiusKey = keyof typeof radius
export type FontSizeKey = keyof typeof fontSize
export type FontWeightKey = keyof typeof fontWeight
export type BreakpointKey = keyof typeof breakpoints

// Component Variants
export type ButtonVariant = "default" | "outline" | "secondary" | "ghost" | "destructive" | "link"
export type ButtonSize = "default" | "xs" | "sm" | "lg" | "icon" | "icon-xs" | "icon-sm" | "icon-lg"

export type BadgeVariant = "default" | "secondary" | "outline" | "destructive"

// Utility function types
export type DesignToken = {
  colors: typeof colors
  spacing: typeof spacing
  radius: typeof radius
  fontSize: typeof fontSize
  fontWeight: typeof fontWeight
  breakpoints: typeof breakpoints
}

// Design system configuration
export const designSystem: DesignToken = {
  colors,
  spacing,
  radius,
  fontSize,
  fontWeight,
  breakpoints,
}

// Helper functions
export function getSpacingClass(type: "p" | "m" | "gap" | "space", value: SpacingKey, direction?: "x" | "y" | "t" | "r" | "b" | "l") {
  const prefix = type
  const directionSuffix = direction ? `-${direction}` : ""
  return `${prefix}${directionSuffix}-${spacing[value]}`
}

export function getColorClass(type: "bg" | "text" | "border" | "ring", colorKey: ColorKey) {
  const colorValue = colors[colorKey]
  if (colorValue.startsWith(type)) {
    return colorValue
  }
  return `${type}-${colorKey}`
}

// Validation helpers
export function isValidSpacing(value: string): value is SpacingKey {
  return value in spacing
}

export function isValidColor(value: string): value is ColorKey {
  return value in colors
}

export function isValidRadius(value: string): value is RadiusKey {
  return value in radius
}

// Common patterns
export const patterns = {
  container: "container mx-auto px-4",
  flexCenter: "flex items-center justify-center",
  flexBetween: "flex items-center justify-between",
  gridResponsive: "grid gap-4 md:grid-cols-2 lg:grid-cols-3",
  formStack: "space-y-4",
  cardPadding: "p-6",
  sectionSpacing: "py-8 md:py-12 lg:py-16",
} as const

// Animation classes
export const animations = {
  fadeIn: "animate-fade-in",
  fadeOut: "animate-fade-out",
  slideIn: "animate-slide-in",
  slideOut: "animate-slide-out",
  spin: "animate-spin",
  pulse: "animate-pulse",
  bounce: "animate-bounce",
} as const

// Export all design system rules
export const DESIGN_SYSTEM_RULES = {
  // Allowed Tailwind classes
  allowedClasses: [
    // Layout
    "container", "flex", "grid", "block", "inline", "inline-block", "inline-flex",
    "items-center", "items-start", "items-end", "justify-center", "justify-start", "justify-end", "justify-between",
    
    // Spacing - only with scale values
    ...Object.values(spacing).flatMap(s => [
      `p-${s}`, `px-${s}`, `py-${s}`, `pt-${s}`, `pr-${s}`, `pb-${s}`, `pl-${s}`,
      `m-${s}`, `mx-${s}`, `my-${s}`, `mt-${s}`, `mr-${s}`, `mb-${s}`, `ml-${s}`,
      `gap-${s}`, `gap-x-${s}`, `gap-y-${s}`, `space-x-${s}`, `space-y-${s}`
    ]),
    
    // Typography
    ...Object.values(fontSize),
    ...Object.values(fontWeight),
    "uppercase", "lowercase", "capitalize", "normal-case",
    "text-left", "text-center", "text-right", "text-justify",
    
    // Colors - using CSS variables
    ...Object.values(colors),
    
    // Borders
    "border", "border-2", "border-4", "border-t", "border-r", "border-b", "border-l",
    ...Object.values(radius),
    
    // Responsive prefixes
    ...Object.keys(breakpoints).flatMap(bp => [`${bp}:`, `dark:`]),
    
    // Utilities
    "hidden", "block", "sr-only", "not-sr-only",
    "opacity-0", "opacity-50", "opacity-100",
    "transition-all", "transition-colors", "transition-opacity",
    "duration-200", "duration-300", "duration-500",
    "disabled:opacity-50", "disabled:pointer-events-none",
  ],
  
  // Forbidden patterns
  forbiddenPatterns: [
    /\[\d+(?:px|rem|em|%)\]/, // Arbitrary values like p-[23px]
    /bg-(red|blue|green|yellow|gray|slate|zinc)-\d+/, // Hardcoded colors
    /text-(red|blue|green|yellow|gray|slate|zinc)-\d+/,
    /style={{[^}]+}}/, // Inline styles
    /className={`[^`]*\$\{[^}]+\}[^`]*`}/, // Template literals with variables
  ],
  
  // Required imports for UI components
  requiredImports: {
    Button: "@/components/ui/button",
    Card: "@/components/ui/card",
    Input: "@/components/ui/input",
    Label: "@/components/ui/label",
    Select: "@/components/ui/select",
    Dialog: "@/components/ui/dialog",
    // ... add all other UI components
  }
} as const