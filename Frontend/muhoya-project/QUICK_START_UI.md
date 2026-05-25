# 🚀 Quick Start Guide - Modern UI

## Getting Started in 5 Minutes

### 1. Install Dependencies
```bash
cd Frontend
npm install
```

### 2. Start Development Server
```bash
npm run dev
```

The app will be available at `http://localhost:5173`

## 🎨 Using the New Design System

### Basic Button
```jsx
import Button from './components/ui/Button';

<Button variant="primary" size="lg">
  Click Me
</Button>
```

### Card with Content
```jsx
import Card from './components/ui/Card';

<Card hoverable>
  <Card.Header>
    <h2>Title</h2>
  </Card.Header>
  <Card.Body>
    Your content here
  </Card.Body>
  <Card.Footer>
    Footer content
  </Card.Footer>
</Card>
```

### Form Input
```jsx
import Input from './components/ui/Input';

<Input
  label="Email"
  type="email"
  placeholder="you@example.com"
  value={email}
  onChange={(e) => setEmail(e.target.value)}
  error={errors.email}
  icon={<EmailIcon />}
/>
```

### Modal Dialog
```jsx
import Modal from './components/ui/Modal';
import Button from './components/ui/Button';

const [isOpen, setIsOpen] = useState(false);

<>
  <Button onClick={() => setIsOpen(true)}>
    Open Modal
  </Button>
  
  <Modal
    isOpen={isOpen}
    onClose={() => setIsOpen(false)}
    title="Modal Title"
    size="lg"
  >
    Modal content goes here
  </Modal>
</>
```

### Theme Toggle
```jsx
import { useTheme } from './contexts/ThemeContext';
import ThemeToggle from './components/ui/ThemeToggle';

function MyComponent() {
  const { isDark, toggleTheme } = useTheme();
  
  return (
    <div>
      <p>Current theme: {isDark ? 'Dark' : 'Light'}</p>
      <ThemeToggle />
    </div>
  );
}
```

## 🎭 Adding Animations

### Basic Animation
```jsx
import { motion } from 'framer-motion';

<motion.div
  initial={{ opacity: 0, y: 20 }}
  animate={{ opacity: 1, y: 0 }}
  transition={{ duration: 0.5 }}
>
  Animated content
</motion.div>
```

### Hover Animation
```jsx
<motion.button
  whileHover={{ scale: 1.05 }}
  whileTap={{ scale: 0.95 }}
>
  Hover me
</motion.button>
```

### List Animation
```jsx
{items.map((item, index) => (
  <motion.div
    key={item.id}
    initial={{ opacity: 0, x: -20 }}
    animate={{ opacity: 1, x: 0 }}
    transition={{ delay: index * 0.1 }}
  >
    {item.content}
  </motion.div>
))}
```

## 🎨 Color Classes

### Primary Colors
```jsx
<div className="bg-primary-500 text-white">Primary</div>
<div className="bg-primary-100 text-primary-900">Light Primary</div>
```

### Accent Colors
```jsx
<div className="bg-accent-500 text-white">Accent</div>
<div className="bg-accent-100 text-accent-900">Light Accent</div>
```

### Neutral Colors
```jsx
<div className="bg-neutral-100 dark:bg-neutral-800">
  Adapts to theme
</div>
```

## 🌓 Dark Mode Classes

```jsx
<div className="bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100">
  This adapts to the current theme
</div>
```

## 📦 Component Variants

### Button Variants
- `primary` - Main action (blue gradient)
- `secondary` - Secondary action (teal gradient)
- `success` - Success state (green)
- `danger` - Destructive action (red)
- `outline` - Outlined button
- `ghost` - Transparent button

### Button Sizes
- `sm` - Small
- `md` - Medium (default)
- `lg` - Large
- `xl` - Extra large

### Card Props
- `hoverable` - Adds hover lift effect
- `glass` - Glass morphism effect
- `gradient` - Gradient background

## 🎯 Common Patterns

### Loading State
```jsx
const [loading, setLoading] = useState(false);

<Button loading={loading} onClick={handleSubmit}>
  Submit
</Button>
```

### Error Handling
```jsx
<Input
  label="Email"
  error={errors.email}
  value={email}
  onChange={(e) => setEmail(e.target.value)}
/>
```

### Responsive Grid
```jsx
<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
  {items.map(item => (
    <Card key={item.id}>
      {/* content */}
    </Card>
  ))}
</div>
```

### Glass Effect
```jsx
<div className="glass dark:glass-dark p-6 rounded-2xl">
  Frosted glass effect
</div>
```

### Gradient Text
```jsx
<h1 className="gradient-text text-4xl font-bold">
  Beautiful Gradient
</h1>
```

## 🔧 Customization

### Change Primary Color
Edit `tailwind.config.js`:
```js
colors: {
  primary: {
    500: '#your-color',
    // ... other shades
  }
}
```

### Add Custom Animation
Edit `src/index.css`:
```css
@keyframes myAnimation {
  from { transform: translateX(0); }
  to { transform: translateX(100px); }
}

.animate-my-animation {
  animation: myAnimation 1s ease-in-out;
}
```

## 📱 Responsive Design

### Breakpoints
- `sm:` - 640px and up
- `md:` - 768px and up
- `lg:` - 1024px and up
- `xl:` - 1280px and up
- `2xl:` - 1536px and up

### Example
```jsx
<div className="text-sm md:text-base lg:text-lg">
  Responsive text size
</div>
```

## 🎨 Utility Classes

### Spacing
```jsx
<div className="p-4 md:p-6 lg:p-8">
  Responsive padding
</div>
```

### Shadows
```jsx
<div className="shadow-soft hover:shadow-soft-lg">
  Soft shadow with hover
</div>
```

### Rounded Corners
```jsx
<div className="rounded-xl">Standard rounding</div>
<div className="rounded-2xl">More rounding</div>
```

## 🐛 Troubleshooting

### Dark mode not working?
Make sure ThemeProvider wraps your app:
```jsx
<ThemeProvider>
  <App />
</ThemeProvider>
```

### Animations not smooth?
Check if Framer Motion is installed:
```bash
npm install framer-motion
```

### Colors not showing?
Rebuild Tailwind:
```bash
npm run dev
```

## 📚 More Resources

- **Full Design System**: See `DESIGN_SYSTEM.md`
- **UI Redesign Summary**: See `UI_REDESIGN_SUMMARY.md`
- **Tailwind Docs**: https://tailwindcss.com
- **Framer Motion**: https://www.framer.com/motion

## 💡 Tips

1. **Use the theme toggle** - Test your UI in both light and dark modes
2. **Keep animations subtle** - Don't overdo it
3. **Follow the color palette** - Use primary, accent, and neutral colors
4. **Make it responsive** - Test on different screen sizes
5. **Use the Card component** - It's your best friend for layouts
6. **Leverage Framer Motion** - For smooth, professional animations

---

**Happy coding! 🎨✨**
