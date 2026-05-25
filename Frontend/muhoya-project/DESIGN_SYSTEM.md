# Muhoya Garage - Modern Design System

## 🎨 Color Palette

### Primary Colors (Cool Blues)
- `primary-50`: #f0f9ff - Lightest blue
- `primary-100`: #e0f2fe
- `primary-200`: #bae6fd
- `primary-300`: #7dd3fc
- `primary-400`: #38bdf8
- `primary-500`: #0ea5e9 - Main primary
- `primary-600`: #0284c7
- `primary-700`: #0369a1
- `primary-800`: #075985
- `primary-900`: #0c4a6e - Darkest blue

### Accent Colors (Teal/Cyan)
- `accent-50`: #ecfeff
- `accent-100`: #cffafe
- `accent-200`: #a5f3fc
- `accent-300`: #67e8f9
- `accent-400`: #22d3ee
- `accent-500`: #06b6d4 - Main accent
- `accent-600`: #0891b2
- `accent-700`: #0e7490
- `accent-800`: #155e75
- `accent-900`: #164e63

### Indigo (Depth & Contrast)
- `indigo-50` to `indigo-900` - For special highlights and depth

### Neutral Grays
- `neutral-50`: #f8fafc - Almost white
- `neutral-100`: #f1f5f9
- `neutral-200`: #e2e8f0
- `neutral-300`: #cbd5e1
- `neutral-400`: #94a3b8
- `neutral-500`: #64748b - Mid gray
- `neutral-600`: #475569
- `neutral-700`: #334155
- `neutral-800`: #1e293b
- `neutral-900`: #0f172a - Almost black

## 🔤 Typography

### Font Families
- **Sans-serif (Body)**: Inter
- **Display (Headings)**: Poppins

### Font Sizes
- `text-xs`: 0.75rem
- `text-sm`: 0.875rem
- `text-base`: 1rem
- `text-lg`: 1.125rem
- `text-xl`: 1.25rem
- `text-2xl`: 1.5rem
- `text-3xl`: 1.875rem
- `text-4xl`: 2.25rem
- `text-5xl`: 3rem
- `text-6xl`: 3.75rem
- `text-7xl`: 4.5rem

## 🎭 Effects

### Shadows
- `shadow-soft`: Subtle soft shadow
- `shadow-soft-lg`: Larger soft shadow
- `shadow-inner-soft`: Inner soft shadow

### Border Radius
- `rounded-lg`: 0.5rem
- `rounded-xl`: 0.75rem
- `rounded-2xl`: 1rem
- `rounded-3xl`: 1.5rem

### Animations
- `animate-fade-in`: Fade in effect
- `animate-slide-up`: Slide up from bottom
- `animate-slide-down`: Slide down from top
- `animate-scale-in`: Scale in effect
- `animate-float`: Floating animation

## 🧩 Component Patterns

### Glass Morphism
```jsx
className="glass dark:glass-dark"
// Creates a frosted glass effect with backdrop blur
```

### Gradient Text
```jsx
className="gradient-text"
// Applies gradient from primary to accent colors
```

### Smooth Transitions
```jsx
className="transition-smooth"
// Applies smooth transitions to all properties
```

## 🌓 Dark Mode

Dark mode is fully supported using Tailwind's `dark:` variant.
Toggle between light and dark modes using the ThemeToggle component.

### Usage
```jsx
import { useTheme } from '../contexts/ThemeContext';

const { isDark, toggleTheme } = useTheme();
```

## 📦 UI Components

### Button Variants
- `primary`: Main action button (blue gradient)
- `secondary`: Secondary action (teal gradient)
- `success`: Success state (green gradient)
- `danger`: Destructive action (red gradient)
- `outline`: Outlined button
- `ghost`: Transparent button

### Button Sizes
- `sm`: Small
- `md`: Medium (default)
- `lg`: Large
- `xl`: Extra large

### Card Types
- Standard card with `hoverable` prop for hover effects
- `glass` prop for glass morphism effect
- `gradient` prop for gradient background

### Input States
- Default
- Error (red border)
- Success (green border)
- With icons (left and right)

## 🎬 Animation Guidelines

### Framer Motion
All major components use Framer Motion for smooth animations:
- Page transitions
- Hover effects
- Modal animations
- List item animations

### Best Practices
1. Keep animations subtle and purposeful
2. Use spring animations for natural feel
3. Maintain consistent timing (200-300ms for most interactions)
4. Respect user's motion preferences

## 📱 Responsive Design

### Breakpoints
- `sm`: 640px
- `md`: 768px
- `lg`: 1024px
- `xl`: 1280px
- `2xl`: 1536px

### Mobile-First Approach
All components are designed mobile-first and scale up for larger screens.

## ♿ Accessibility

- All interactive elements have focus states
- Proper ARIA labels on buttons and inputs
- Keyboard navigation support
- Color contrast meets WCAG AA standards
- Screen reader friendly

## 🚀 Usage Examples

### Creating a Card with Hover Effect
```jsx
<Card hoverable>
  <Card.Header>
    <h2>Title</h2>
  </Card.Header>
  <Card.Body>
    Content here
  </Card.Body>
</Card>
```

### Button with Icon
```jsx
<Button 
  variant="primary" 
  size="lg"
  icon={<IconComponent />}
>
  Click Me
</Button>
```

### Input with Validation
```jsx
<Input
  label="Email"
  type="email"
  error={errors.email}
  icon={<EmailIcon />}
  value={email}
  onChange={(e) => setEmail(e.target.value)}
/>
```

### Modal
```jsx
<Modal
  isOpen={isOpen}
  onClose={() => setIsOpen(false)}
  title="Modal Title"
  size="lg"
>
  Modal content
</Modal>
```

## 🎯 Design Principles

1. **Minimalism**: Clean, uncluttered interfaces
2. **Consistency**: Uniform spacing, colors, and patterns
3. **Clarity**: Clear visual hierarchy and readable typography
4. **Feedback**: Immediate visual feedback for all interactions
5. **Accessibility**: Inclusive design for all users
6. **Performance**: Smooth animations without sacrificing performance
