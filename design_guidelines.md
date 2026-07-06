# Design Guidelines: Blings Heaven E-commerce Platform

## Design Approach
**Reference-Based Approach**: Drawing inspiration from modern e-commerce platforms (Etsy, Shopify stores) with a luxurious jewelry/accessories aesthetic. The design emphasizes visual product showcase with elegant, premium touches suitable for the Pakistani accessories market.

## Core Design Principles
- **Luxury & Elegance**: Golden accents and glittery borders evoke premium jewelry aesthetics
- **Product-First**: Visual hierarchy prioritizes product imagery and discovery
- **Trust & Clarity**: Clear pricing, shipping info, and payment badges for Pakistani market
- **Mobile Commerce**: Touch-optimized for mobile shopping behavior

## Typography
**Font Families** (via Google Fonts):
- Primary: 'Playfair Display' - Elegant serif for headings, product names, and brand identity
- Secondary: 'Inter' - Clean sans-serif for body text, prices, descriptions, and UI elements

**Hierarchy**:
- Hero Heading: text-5xl/text-6xl, font-bold (Playfair)
- Product Names: text-xl, font-semibold (Playfair)
- Section Headings: text-3xl/text-4xl, font-bold (Playfair)
- Body/Descriptions: text-base (Inter)
- Prices: text-2xl, font-bold (Inter)
- Buttons/CTAs: text-sm/text-base, font-medium, uppercase tracking-wide (Inter)

## Layout System
**Spacing Primitives**: Tailwind units of 2, 4, 6, 8, 12, 16, 24
- Card padding: p-4 to p-6
- Section spacing: py-16 to py-24
- Grid gaps: gap-6 to gap-8
- Container max-width: max-w-7xl with px-4 to px-8

**Grid Structure**:
- Product Grid: grid-cols-2 md:grid-cols-3 lg:grid-cols-4
- Category Grid: grid-cols-2 md:grid-cols-3
- Mobile-first responsive breakpoints

## Component Library

### Navigation
- Sticky header with logo (left), category menu (center), cart/account icons (right)
- Transparent on hero, solid white with shadow on scroll
- Mobile: Hamburger menu with slide-in drawer
- Category mega-menu on desktop hover
- Cart icon with badge showing item count

### Product Cards (Signature Element)
- **Golden Glittery Border**: 2px solid golden gradient border with subtle glow/shimmer effect
- White background with rounded corners (rounded-lg)
- Product image fills top 60%, info section below
- Hover: Subtle scale transform (scale-105), enhanced border glow
- Discount badge: Positioned top-right, red/gold with percentage
- Price display: Regular price struck-through, sale price prominent
- Quick "Add to Cart" button appears on hover (desktop)

### Hero Section
- Full-width carousel (3-5 slides, auto-rotate)
- Each slide: Large hero image with overlay text and CTA
- Navigation dots and arrow controls
- Minimum height: 60vh on mobile, 80vh on desktop
- Promotional text: "Buy 5 or more & Get 20% off" banner at top

### Category Sections
- Horizontal scrollable category chips below hero
- Individual category cards with representative image
- Golden border treatment matching product cards

### Shopping Cart
- Slide-out panel from right side
- Product thumbnails with quantity selectors
- Running total with "Proceed to Checkout" button
- Empty state with "Continue Shopping" CTA

### Product Detail Page
- Large image gallery (main image + 3-4 thumbnails)
- Product title, price, description, stock status
- Size/variant selector if applicable
- Quantity selector with +/- buttons
- Prominent "Add to Cart" button with golden gradient
- Related products carousel below

### Admin Dashboard
- Sidebar navigation (Products, Categories, Orders, Settings, Media)
- Data tables with search, filter, pagination
- Modal forms for CRUD operations
- Image upload with drag-drop zones
- Rich text editor for product descriptions
- Settings panel for carousel images, logo, banners

### Payment Integration UI
- Payment method selection: JazzCash and EasyPaisa logos/buttons
- Mobile number input fields formatted for Pakistan (+92)
- Secure payment badges and trust indicators

### Filters & Sorting
- Left sidebar (desktop) or collapsible panel (mobile)
- Price range slider
- Category checkboxes
- Stock availability toggle
- Sort dropdown: Featured, Price (Low/High), Name (A-Z), Date (New/Old)

## Color Palette
**Primary Colors**:
- Golden Accent: #D4AF37 (metallic gold for borders, buttons, accents)
- Deep Purple: #4A148C (primary brand color for headers, CTAs)
- Rose Gold: #B76E79 (secondary accent for feminine appeal)

**Neutrals**:
- White: #FFFFFF (backgrounds, cards)
- Light Gray: #F5F5F5 (section backgrounds)
- Dark Gray: #2C2C2C (text)

**Functional**:
- Success/Stock: #10B981 (green)
- Sale/Discount: #DC2626 (red)
- Warning: #F59E0B (amber)

## Images
**Critical Image Placements**:

1. **Hero Carousel** (3-5 slides):
   - Lifestyle shots of accessories being worn/styled
   - Product collections arranged artistically
   - Promotional banners with text overlays
   - Size: 1920x800px minimum, optimized for web

2. **Product Images**:
   - Clean white/neutral background studio shots
   - Multiple angles (front, side, detail close-ups)
   - Lifestyle context shots where applicable
   - Square format: 800x800px minimum
   - Hover state shows alternate angle

3. **Category Headers**:
   - Representative product montages
   - Size: 600x400px landscape

4. **Admin Content Management**:
   - Logo upload (SVG or PNG with transparency)
   - Carousel image upload with preview
   - Banner image management

## Animations & Interactions
- Minimal, purposeful animations only
- Product card hover: Transform scale and border glow (0.3s ease)
- Cart slide-in/out: Smooth translate (0.3s ease)
- Loading states: Subtle pulse on skeleton loaders
- Button hover: Slight brightness increase
- NO scroll-triggered animations
- NO complex page transitions

## Accessibility
- ARIA labels on all interactive elements
- Keyboard navigation support (Tab, Enter, Escape)
- Focus visible states with golden outline
- Alt text on all product images
- Color contrast ratio WCAG AA compliant
- Screen reader announcements for cart updates

## Pakistani Market Specifics
- Currency: PKR (Rs.) displayed before all prices
- Payment gateway logos prominently displayed
- Mobile-optimized (majority mobile users)
- Urdu language toggle option in header
- WhatsApp contact button in footer
- COD (Cash on Delivery) option alongside digital payments
- Trust badges: "Secure Payment," "Authentic Products," "Fast Delivery"