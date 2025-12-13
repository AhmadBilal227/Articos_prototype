# AI Development Guidelines for Shadcn Design System

## CRITICAL: You MUST follow these rules when generating UI code

### 🚨 STRICT REQUIREMENTS

1. **ALWAYS use Shadcn UI components** from `@/components/ui/*`
   - Never create custom buttons, inputs, cards, etc.
   - Never use HTML elements directly for UI components

2. **NEVER use arbitrary/custom values**
   - ❌ `p-[17px]`, `mt-[23px]`, `rounded-[15px]`
   - ✅ `p-4`, `mt-6`, `rounded-lg`

3. **NEVER hardcode colors**
   - ❌ `bg-blue-500`, `text-gray-600`, `border-red-400`
   - ✅ `bg-primary`, `text-muted-foreground`, `border-destructive`

4. **Component imports are mandatory**
   ```tsx
   // ✅ ALWAYS DO THIS
   import { Button } from "@/components/ui/button"
   import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
   import { Input } from "@/components/ui/input"
   ```

### 📋 Design System Configuration

- **Style**: Maia (modern, clean aesthetic)
- **Base Color**: Stone (neutral grays)
- **Primary Theme**: Amber
- **Icon Library**: HugeIcons (primary), Lucide React (secondary)
- **Font**: Noto Sans
- **Border Radius**: Medium (0.625rem base)

### 🎨 Color Variables (ALWAYS USE THESE)

```tsx
// Background & Foreground
bg-background, text-foreground
bg-card, text-card-foreground  
bg-popover, text-popover-foreground

// Brand Colors
bg-primary, text-primary-foreground
bg-secondary, text-secondary-foreground

// Utility Colors
bg-muted, text-muted-foreground
bg-accent, text-accent-foreground
bg-destructive, text-destructive

// Borders & Inputs
border-border, border-input
ring-ring, ring-offset-background
```

### 🧩 Component Usage Examples

#### Buttons
```tsx
// ✅ CORRECT
<Button>Default</Button>
<Button variant="outline">Outline</Button>
<Button variant="ghost" size="sm">Ghost Small</Button>
<Button variant="destructive">Delete</Button>
<Button size="icon"><HomeIcon className="size-4" /></Button>

// ❌ NEVER DO THIS
<button className="px-4 py-2 bg-blue-500 text-white rounded">Bad Button</button>
```

#### Forms
```tsx
// ✅ CORRECT
import { Field } from "@/components/ui/field"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"

<Field>
  <Label htmlFor="email">Email</Label>
  <Input id="email" type="email" placeholder="email@example.com" />
</Field>

// ❌ NEVER DO THIS
<div>
  <label>Email</label>
  <input type="email" />
</div>
```

#### Cards
```tsx
// ✅ CORRECT
<Card>
  <CardHeader>
    <CardTitle>Card Title</CardTitle>
    <CardDescription>Card description</CardDescription>
  </CardHeader>
  <CardContent>
    <p>Card content goes here</p>
  </CardContent>
</Card>

// ❌ NEVER DO THIS
<div className="p-6 bg-white rounded-lg shadow-lg">
  <h3>Title</h3>
  <p>Content</p>
</div>
```

#### Layout Containers
```tsx
// ✅ CORRECT
<div className="container mx-auto p-4">
  <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
    {/* Grid items */}
  </div>
</div>

// ✅ CORRECT spacing
<div className="flex items-center gap-2">
<div className="space-y-4">

// ❌ NEVER DO THIS
<div className="max-w-7xl mx-auto px-6">
<div className="flex items-center space-x-[18px]">
```

### 📐 Spacing Scale (USE ONLY THESE)
- `0` = 0
- `1` = 0.25rem
- `1.5` = 0.375rem  
- `2` = 0.5rem
- `3` = 0.75rem
- `4` = 1rem
- `6` = 1.5rem
- `8` = 2rem
- And standard Tailwind scale...

### 🎯 Icons Usage
```tsx
// ✅ CORRECT - HugeIcons (primary)
import { Home01Icon, Settings01Icon, User01Icon } from "@hugeicons/react"
<Home01Icon className="size-4" />

// ✅ ALSO OK - Lucide for specific needs
import { ChevronRight, X, Check } from "lucide-react"
<ChevronRight className="size-4" />

// ❌ NEVER import from other icon libraries
```

### 🔄 State Patterns

#### Loading States
```tsx
// ✅ CORRECT - Skeleton for placeholders
<Card>
  <CardContent>
    <Skeleton className="h-4 w-48 mb-2" />
    <Skeleton className="h-4 w-32" />
  </CardContent>
</Card>

// ✅ CORRECT - Spinner for actions
<Button disabled>
  <Spinner className="mr-2" />
  Loading...
</Button>
```

#### Empty States
```tsx
// ✅ CORRECT
import { Empty } from "@/components/ui/empty"
<Empty 
  icon={<InboxIcon />}
  title="No items found"
  description="Create your first item to get started"
/>
```

### 📱 Responsive Design
```tsx
// ✅ CORRECT - Mobile-first approach
<div className="p-4 md:p-6 lg:p-8">
<div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
<div className="text-sm md:text-base">

// ❌ NEVER use arbitrary breakpoints
<div className="p-4 min-[823px]:p-6">
```

### ⚡ Performance Patterns
```tsx
// ✅ CORRECT - Use cn() for conditional classes
import { cn } from "@/lib/utils"

<Button 
  className={cn(
    "transition-colors",
    isActive && "bg-primary",
    isDisabled && "opacity-50"
  )}
>

// ❌ NEVER use inline styles or string concatenation
<Button style={{ backgroundColor: 'blue' }}>
<Button className={`px-4 py-2 ${isActive ? 'bg-blue-500' : ''}`}>
```

### 🚫 FORBIDDEN PATTERNS

1. **No inline styles**: `style={{ ... }}`
2. **No arbitrary values**: `h-[58px]`, `p-[1.25rem]`
3. **No custom shadows**: Use component defaults
4. **No z-index abuse**: Components handle their own stacking
5. **No !important**: Design system shouldn't need overrides
6. **No external CSS**: Everything through Tailwind/components

### ✅ Validation Checklist

Before generating ANY UI code, verify:
- [ ] All UI elements use Shadcn components
- [ ] Only design system colors are used
- [ ] Spacing follows the scale (no arbitrary values)
- [ ] Icons are from HugeIcons or Lucide only
- [ ] Responsive classes use Tailwind breakpoints
- [ ] Dark mode handled via CSS variables
- [ ] No inline styles or custom CSS

### 🎯 Example Page Structure
```tsx
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Field } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

export default function ExamplePage() {
  return (
    <div className="container mx-auto p-4">
      <div className="mx-auto max-w-2xl space-y-6">
        <div>
          <h1 className="text-3xl font-semibold">Page Title</h1>
          <p className="text-muted-foreground">Page description</p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Card Title</CardTitle>
            <CardDescription>Card description</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Field>
              <Label htmlFor="input">Label</Label>
              <Input id="input" placeholder="Placeholder" />
            </Field>
            
            <div className="flex gap-2">
              <Button>Save</Button>
              <Button variant="outline">Cancel</Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
```

## REMEMBER: When in doubt, check existing components in `/components/ui/` and follow their patterns exactly!