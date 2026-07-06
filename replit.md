# Blings Heaven E-commerce Platform

## Overview

Blings Heaven is a luxury e-commerce platform specializing in elegant accessories and jewelry, tailored for the Pakistani market. The application features a product catalog with category browsing, shopping cart functionality, checkout with local payment methods (JazzCash, EasyPaisa, COD), and an admin panel for managing products, categories, orders, and site settings. The design emphasizes a premium aesthetic with golden accents, serif typography for elegance, and mobile-first responsive layouts.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture

**Framework & Routing**
- React with TypeScript for type-safe component development
- Wouter for lightweight client-side routing
- Vite as the build tool and development server with HMR support

**UI Component Library**
- shadcn/ui component system based on Radix UI primitives
- Tailwind CSS for utility-first styling with custom design tokens
- Custom golden glittery borders on product cards as signature design element
- Typography: Playfair Display (serif) for headings/branding, Inter (sans-serif) for body text

**State Management**
- TanStack Query (React Query) for server state management and caching
- Local state with React hooks for UI state (cart, modals, filters)
- LocalStorage for cart persistence across sessions

**Design System**
- Mobile-first responsive grid layouts (2-col mobile, 3-col tablet, 4-col desktop)
- Custom CSS variables for theming in light mode
- Consistent spacing system using Tailwind's spacing scale
- Elevation system using shadow utilities for depth

### Backend Architecture

**Server Framework**
- Express.js for HTTP server and API routing
- TypeScript for type safety across frontend and backend
- Session-based request logging middleware

**API Design**
- RESTful API endpoints under `/api` namespace
- JSON request/response format
- Route handlers organized in `server/routes.ts`
- Data access layer abstracted through `IStorage` interface in `server/storage.ts`

**Database Layer**
- Drizzle ORM for type-safe database queries
- PostgreSQL as the database (via Neon serverless driver with WebSocket support)
- Schema-first approach with shared types between frontend and backend
- Database schema defined in `shared/schema.ts` with Zod validation schemas

**Data Models**
- Products: name, slug, price, images array, category relation, stock tracking, featured flag
- Categories: hierarchical organization with slugs, display order, active status
- Orders: customer details, shipping address, payment method, order items as JSONB, status tracking
- Site Settings: logo, promotional banner, carousel images, contact information, payment methods

### External Dependencies

**Database & Infrastructure**
- Neon Serverless PostgreSQL for database hosting
- WebSocket-based database connections for serverless compatibility

**UI Component Libraries**
- Radix UI primitives for accessible, unstyled components (dialogs, dropdowns, tooltips, etc.)
- Embla Carousel for image carousels
- React Hook Form with Zod resolver for type-safe form validation
- Lucide React for consistent iconography

**Styling & Design**
- Tailwind CSS with PostCSS for processing
- Google Fonts API for Playfair Display and Inter font families
- Custom CSS elevation system with opacity-based shadows

**Development Tools**
- Replit-specific Vite plugins for development banner and error overlay
- ESBuild for production server bundling
- TypeScript compiler for type checking

**Payment Integration**
- Support for Pakistani payment methods (JazzCash, EasyPaisa) and Cash on Delivery
- Payment method selection in checkout flow (implementation details for actual payment processing not visible in current codebase)

**Security & Authentication**
- bcrypt for password hashing (10 rounds)
- Express-session with MemoryStore for session management
- Session cookies: httpOnly, sameSite: strict, 24-hour expiration
- SESSION_SECRET from environment variables
- CSRF protection via sameSite cookie attribute

### Authentication System

**Admin User Management**
- Password hashing with bcrypt (server/auth.ts)
- Admin users table with username (unique), email (unique), and hashed password
- Initial setup flow at /admin/setup creates first admin user
- Setup endpoint (POST /api/auth/setup) only works when no admins exist

**Session Management**
- Express-session configured in server/session.ts
- MemoryStore for development (NOTE: Use connect-pg-simple or Redis for production)
- Session data stored with userId and username
- 24-hour session expiration with rolling updates
- TypeScript types for session data in types/express-session.d.ts

**Backend Protection**
- requireAuth middleware in server/auth.ts protects all mutation endpoints
- Middleware checks req.session.userId and returns 401 if not authenticated
- Protected endpoints: all POST/PUT/DELETE operations for products, categories, orders, settings, reviews, and image uploads
- Public endpoints: GET requests for products, categories, site settings (customer-facing data)

**Authentication API Endpoints**
- POST /api/auth/setup - Create initial admin user (only works when no admins exist)
- GET /api/auth/check-setup - Check if initial setup is needed
- POST /api/auth/login - Authenticate with username/password, create session
- POST /api/auth/logout - Destroy session
- GET /api/auth/me - Get current authenticated user info

**Frontend Authentication**
- AuthProvider context (client/src/lib/auth.tsx) manages authentication state
- useAuth hook provides login, logout, checkAuth, and user data
- ProtectedAdminRoute component redirects unauthenticated users to /admin/login
- All admin pages wrapped in ProtectedAdminRoute
- All API requests to protected endpoints include credentials: "include" for session cookies

**Authentication Flow**
1. First visit: /admin/setup creates initial admin user
2. Login: /admin/login authenticates and creates session
3. Admin pages: Protected by ProtectedAdminRoute, automatic redirect if not authenticated
4. Logout: Destroys session and redirects to /admin/login
5. Session expiry: Automatic redirect to login when session expires

**Security Best Practices Implemented**
- Passwords never stored in plain text (bcrypt hashing)
- Session cookies set to httpOnly (prevents XSS attacks)
- sameSite: strict prevents CSRF attacks
- Credentials required on all fetch requests to authenticated endpoints
- Setup endpoint disabled after initial admin creation
- Minimum password length enforced (8 characters)

**Production Deployment Notes**
- Replace MemoryStore with persistent session store (connect-pg-simple recommended for PostgreSQL)
- Ensure SESSION_SECRET is a strong, random value in production environment
- Consider adding rate limiting on login endpoint to prevent brute force attacks
- Consider adding password complexity requirements
- Consider implementing password reset functionality
- Consider adding audit logging for admin actions

### Image Upload System

**Object Storage Integration**
- Google Cloud Storage via @google-cloud/storage package
- ObjectStorageService (server/objectStorage.ts) handles file operations
- Configured bucket from environment: DEFAULT_OBJECT_STORAGE_BUCKET_ID
- Public directory: PUBLIC_OBJECT_SEARCH_PATHS for accessible images

**Upload Endpoint**
- POST /api/upload - Protected endpoint (requires authentication)
- Server-side MIME type validation: jpeg, jpg, png, gif, webp
- File size limit: 10MB per file
- Returns public URL for uploaded image
- Generates unique filenames to prevent conflicts

**Upload Components**
- SingleImageUpload (client/src/components/ImageUpload.tsx) - For single image fields
- MultipleImageUpload - For image arrays (up to 10 images)
- Both components include: file selection, upload progress, preview, remove functionality
- Client-side image type validation before upload
- Loading states and error handling with toast notifications
- All uploads include credentials: "include" for session authentication

**Integration Points**
- AdminProducts: MultipleImageUpload for product images (up to 10)
- AdminCategories: SingleImageUpload for category image
- AdminSettings: SingleImageUpload for site logo
- AdminSettings: CarouselImageUpload for hero carousel slides (image, title, subtitle for each slide)

**Carousel Image Upload**
- CarouselImageUpload component (client/src/components/CarouselImageUpload.tsx)
- Manages array of carousel slides with image upload, title, and subtitle for each
- Add/remove slides with dedicated UI
- Upload button for each slide's image
- Input fields for title and subtitle
- Replaces manual JSON editing with user-friendly interface