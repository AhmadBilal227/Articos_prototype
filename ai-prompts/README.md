# AI Prompt Templates for Shadcn Design System

Use these templates when requesting UI components from AI assistants to ensure consistent implementation with our design system.

## Form Templates

### Basic Form
```
Create a form using Shadcn UI components with the following fields:
- [List your fields]

Requirements:
- Use Field component for form groups
- Use proper Label components
- Include appropriate validation states
- Follow the Maia design system with Stone/Amber theme
- Use only components from @/components/ui/*
```

### Login Form
```
Create a login form with:
- Email field (type="email")
- Password field (type="password")
- Remember me checkbox
- Submit button (variant="default")
- "Forgot password?" link

Use Field, Label, Input, Checkbox, and Button components from Shadcn UI.
Follow the established design system patterns.
```

## Layout Templates

### Dashboard Layout
```
Create a dashboard layout with:
- Sidebar navigation using Sidebar component
- Main content area with container
- Header with user avatar and dropdown menu

Requirements:
- Responsive design (collapse sidebar on mobile)
- Use only design system colors (no hardcoded colors)
- Proper spacing using gap-4, p-4, etc.
```

### Card Grid
```
Create a responsive card grid that displays [your items]:
- Use Card, CardHeader, CardTitle, CardDescription, CardContent
- Grid layout: 1 column mobile, 2 columns tablet, 3 columns desktop
- Use gap-4 for spacing
- Each card should have [specify content]
```

## Component Templates

### Data Table
```
Create a data table for [your data type] with:
- Sortable columns
- Pagination
- Search/filter functionality
- Actions dropdown per row

Use Table, TableBody, TableCell, TableHead, TableHeader, TableRow components.
Include Skeleton loaders for loading state.
```

### Modal/Dialog
```
Create a dialog for [purpose] with:
- Title and description
- [Form fields or content]
- Cancel (variant="outline") and Confirm buttons
- Proper spacing and alignment

Use Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogTrigger.
```

### Navigation Menu
```
Create a navigation menu with:
- Logo/brand on the left
- Navigation links (use NavigationMenu component)
- User menu with dropdown on the right
- Mobile responsive with sheet/drawer

Use proper semantic HTML and ARIA labels.
```

## State Templates

### Loading States
```
Implement loading states for [component/page]:
- Use Skeleton components for content placeholders
- Show Spinner with loading text for actions
- Maintain layout structure during loading
- Use consistent heights to prevent layout shift
```

### Empty States
```
Create an empty state for [context] using:
- Empty component with appropriate icon from HugeIcons
- Clear title explaining the empty state
- Helpful description with next steps
- Optional action button to create/add items
```

### Error States
```
Implement error handling for [component]:
- Show Alert component with destructive variant
- Include error icon and clear error message
- Provide actionable recovery options
- Maintain accessibility with proper ARIA
```

## Page Templates

### Settings Page
```
Create a settings page with:
- Tabs for different setting categories
- Form fields using Field/Label/Input pattern
- Save and Cancel buttons
- Success/error feedback using toast/alert

Structure:
- Use Tabs, TabsList, TabsTrigger, TabsContent
- Each tab contains a Card with settings form
- Consistent spacing with space-y-4
```

### Profile Page
```
Build a user profile page including:
- Avatar with upload capability
- Editable user information fields
- Activity/stats cards
- Recent actions list

Use only Shadcn UI components and follow the design system strictly.
No custom CSS or arbitrary Tailwind values.
```

## Best Practices Reminders

Always include these requirements in your prompts:
1. Use ONLY Shadcn UI components from @/components/ui/*
2. NO hardcoded colors (use bg-primary, text-muted-foreground, etc.)
3. NO arbitrary values (p-[23px], rounded-[15px])
4. Use cn() utility for conditional classes
5. Follow mobile-first responsive design
6. Include proper loading and error states
7. Ensure accessibility with ARIA labels
8. Use HugeIcons for icons (or Lucide as secondary)

## Example Complete Prompt

```
Create a user management page using Shadcn UI components.

Requirements:
- Header with title "User Management" and "Add User" button
- Search input to filter users
- Data table showing: Avatar, Name, Email, Role, Status, Actions
- Each row has a dropdown menu with Edit/Delete actions
- Implement loading state with Skeletons
- Empty state when no users found
- Add user dialog with form fields

Technical requirements:
- Use only components from @/components/ui/*
- Follow Maia design system (Stone base, Amber primary)
- No hardcoded colors or arbitrary spacing
- Responsive design with proper mobile layout
- Include TypeScript types
- Use cn() for conditional styling
```