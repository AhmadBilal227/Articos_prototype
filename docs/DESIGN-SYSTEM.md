# Shadcn Design System Guide

## Overview
This design system is built with Shadcn UI using the Maia style, featuring Stone as the base color and Amber as the primary theme. All UI development must strictly adhere to these guidelines.

## Core Design Tokens

### Colors
Our color system uses OKLCH color space for better perceptual uniformity:

#### Primary Colors
- **Primary**: Amber tones (light: `oklch(0.67 0.16 58)`, dark: `oklch(0.77 0.16 70)`)
- **Background**: White/Dark (`oklch(1 0 0)` / `oklch(0.147 0.004 49.25)`)
- **Foreground**: Text colors that ensure proper contrast

#### Semantic Colors
- **Destructive**: Red tones for errors/warnings
- **Muted**: Subtle backgrounds and disabled states
- **Accent**: Supporting highlight colors

### Spacing System
Use Tailwind's spacing scale consistently:
- `gap-1` (0.25rem) - Tight spacing
- `gap-1.5` (0.375rem) - Default component gaps
- `gap-2` (0.5rem) - Standard spacing
- `gap-4` (1rem) - Section spacing

### Border Radius
- `rounded-4xl` - Default for buttons and interactive elements
- `rounded-3xl`, `rounded-2xl`, `rounded-xl` - Decreasing roundness
- `rounded-lg`, `rounded-md`, `rounded-sm` - For subtle rounding

### Typography
- **Font**: Noto Sans (configured in layout.tsx)
- **Sizes**: Use Tailwind's text utilities (`text-xs`, `text-sm`, `text-base`, etc.)
- **Weights**: `font-normal`, `font-medium`, `font-semibold`

## Component Usage Guidelines

### Buttons
Always use the Button component with predefined variants:
```tsx
// ✅ CORRECT
import { Button } from "@/components/ui/button"
<Button variant="default">Click me</Button>
<Button variant="outline" size="sm">Small outline</Button>
<Button variant="ghost" size="icon"><Icon /></Button>

// ❌ INCORRECT
<button className="bg-amber-500 px-4 py-2">Click me</button>
```

**Available variants**: default, outline, secondary, ghost, destructive, link
**Available sizes**: xs, sm, default, lg, icon, icon-xs, icon-sm, icon-lg

### Forms
Use Field component for form groups:
```tsx
// ✅ CORRECT
import { Field } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

<Field>
  <Label>Email</Label>
  <Input type="email" placeholder="Enter your email" />
</Field>

// ❌ INCORRECT
<div>
  <label>Email</label>
  <input type="email" />
</div>
```

### Cards
Use Card components for content containers:
```tsx
// ✅ CORRECT
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card"

<Card>
  <CardHeader>
    <CardTitle>Title</CardTitle>
    <CardDescription>Description</CardDescription>
  </CardHeader>
  <CardContent>
    Content here
  </CardContent>
</Card>
```

### Icons
Use HugeIcons as the primary icon library:
```tsx
// ✅ CORRECT
import { Home01Icon, Settings01Icon } from "@hugeicons/react"
<Home01Icon className="size-4" />

// Also acceptable for specific needs
import { ChevronRight, X } from "lucide-react"
```

## Layout Patterns

### Container Width
```tsx
// ✅ CORRECT
<div className="container mx-auto px-4">
  Content
</div>

// ❌ INCORRECT
<div className="max-w-7xl mx-auto px-6">
  Content
</div>
```

### Flex Layouts
```tsx
// ✅ CORRECT - Use consistent gap values
<div className="flex items-center gap-2">
  <Button>One</Button>
  <Button>Two</Button>
</div>

// ❌ INCORRECT - Avoid space utilities
<div className="flex items-center space-x-2">
```

### Grid Layouts
```tsx
// ✅ CORRECT
<div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
  {items.map(item => <Card key={item.id} />)}
</div>
```

## Theming and Dark Mode

### Using CSS Variables
Always use CSS variables for colors:
```tsx
// ✅ CORRECT
<div className="bg-background text-foreground">
  <div className="bg-muted border-border">
    Content
  </div>
</div>

// ❌ INCORRECT
<div className="bg-white dark:bg-gray-900 text-black dark:text-white">
```

### Dark Mode Classes
Use the `dark:` variant sparingly - most components handle it automatically:
```tsx
// ✅ CORRECT - Component handles dark mode
<Card>Content</Card>

// ✅ CORRECT - Custom element needs dark mode
<div className="bg-amber-50 dark:bg-amber-950/10">
```

## State Management

### Focus States
Components include proper focus states:
```tsx
// ✅ CORRECT - Built-in focus handling
<Button>Has proper focus ring</Button>

// For custom elements
<div className="focus-visible:ring-ring/50 focus-visible:ring-[3px]">
```

### Hover States
```tsx
// ✅ CORRECT - Use component variants
<Button variant="ghost">Hover me</Button>

// For custom elements, follow the pattern
<div className="hover:bg-muted transition-colors">
```

### Disabled States
```tsx
// ✅ CORRECT
<Button disabled>Disabled</Button>
<Input disabled placeholder="Disabled input" />

// Components automatically handle opacity and pointer-events
```

## Forbidden Patterns

### ❌ Never Do This:
1. **Hardcoded colors**: `bg-blue-500`, `text-red-600`
2. **Custom spacing**: `p-[17px]`, `mt-[23px]`
3. **Inline styles**: `style={{ color: 'blue' }}`
4. **Non-system fonts**: Importing custom fonts without updating the system
5. **Custom border radius**: `rounded-[15px]`
6. **Shadow utilities**: Use component defaults instead of `shadow-lg`

### ✅ Always Do This:
1. Import components from `@/components/ui/*`
2. Use the `cn()` utility for conditional classes
3. Stick to predefined component variants
4. Use semantic color variables
5. Follow the spacing scale
6. Let components handle their own states

## Common Patterns

### Page Headers
```tsx
<div className="border-b">
  <div className="container flex h-16 items-center gap-4">
    <h1 className="text-2xl font-semibold">Page Title</h1>
  </div>
</div>
```

### Form Layouts
```tsx
<form className="space-y-4">
  <Field>
    <Label htmlFor="name">Name</Label>
    <Input id="name" />
  </Field>
  
  <Field>
    <Label htmlFor="email">Email</Label>
    <Input id="email" type="email" />
  </Field>
  
  <Button type="submit">Submit</Button>
</form>
```

### Loading States
```tsx
// Use Skeleton for content placeholders
<Card>
  <CardHeader>
    <Skeleton className="h-6 w-32" />
    <Skeleton className="h-4 w-48" />
  </CardHeader>
</Card>

// Use Spinner for actions
<Button disabled>
  <Spinner className="mr-2" />
  Loading...
</Button>
```

## Responsive Design

### Breakpoints
Follow Tailwind's mobile-first approach:
- `sm:` - 640px and up
- `md:` - 768px and up  
- `lg:` - 1024px and up
- `xl:` - 1280px and up
- `2xl:` - 1536px and up

### Common Responsive Patterns
```tsx
// Grid that stacks on mobile
<div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">

// Hide on mobile, show on desktop
<div className="hidden md:block">

// Different padding on different screens
<div className="p-4 md:p-6 lg:p-8">
```

## Accessibility

All components include proper accessibility features:
- ARIA labels and roles
- Keyboard navigation
- Focus management
- Screen reader support

Additional guidelines:
- Always include alt text for images
- Use semantic HTML elements
- Ensure color contrast meets WCAG standards
- Test with keyboard navigation

## File Organization

```
components/
├── ui/                # Shadcn components only
│   ├── button.tsx
│   ├── card.tsx
│   └── ...
├── layout/           # Layout components
│   ├── header.tsx
│   ├── footer.tsx
│   └── sidebar.tsx
└── features/         # Feature-specific components
    ├── user/
    ├── dashboard/
    └── ...
```

## Remember
- **Consistency is key** - Always use existing components and patterns
- **Don't reinvent** - If a component exists, use it
- **Follow the system** - The design system ensures a cohesive UI
- **Ask when unsure** - Better to clarify than to deviate