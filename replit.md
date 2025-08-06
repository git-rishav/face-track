# AttendanceHub - Faculty Attendance Management System

## Overview

AttendanceHub is a modern full-stack web application designed for faculty members to manage class attendance using face recognition technology. The system provides a comprehensive solution for tracking student attendance, managing classes and student registrations, and generating attendance reports. Built with a React frontend and Express backend, it features a clean, responsive interface with real-time face recognition capabilities for automated attendance marking.

## User Preferences

Preferred communication style: Simple, everyday language.
UI Design: Enhanced modern UI with gradients, shadows, and smooth animations for better user experience.

## System Architecture

### Frontend Architecture
- **Framework**: React with TypeScript for type safety and better development experience
- **UI Library**: Radix UI components with shadcn/ui for consistent, accessible design system
- **Styling**: Tailwind CSS with CSS variables for theming and dark mode support
- **State Management**: TanStack React Query for server state management and caching
- **Routing**: Wouter for lightweight client-side routing
- **Build Tool**: Vite for fast development and optimized production builds

### Backend Architecture
- **Runtime**: Node.js with Express.js framework
- **Language**: TypeScript with ES modules for modern JavaScript features
- **API Design**: RESTful API architecture with structured route organization
- **Error Handling**: Centralized error handling middleware with proper HTTP status codes
- **Logging**: Custom request logging with performance metrics

### Data Storage Solutions
- **Database**: PostgreSQL with Drizzle ORM for type-safe database operations
- **Schema Management**: Drizzle Kit for database migrations and schema changes
- **Database Provider**: Configured for Neon Database (serverless PostgreSQL)
- **Type Safety**: Full end-to-end type safety from database to frontend using shared schema definitions

### Authentication and Authorization
- **Authentication**: Simple username/password authentication with session storage
- **Session Management**: Local storage for client-side session persistence
- **User Management**: Faculty-based user system with role-based access control
- **Security**: Basic authentication flow with logout functionality

### Core Features Architecture
- **Face Recognition**: Mock implementation ready for ML model integration with confidence scoring and bounding box detection
- **Attendance Tracking**: Comprehensive attendance recording with geolocation support and manual override capabilities
- **Class Management**: Full CRUD operations for class creation, scheduling, and enrollment management
- **Student Management**: Student registration with photo capture and face data storage
- **Reporting**: CSV export functionality with customizable date ranges and class filters

## External Dependencies

### Database and ORM
- **@neondatabase/serverless**: Serverless PostgreSQL database connection
- **drizzle-orm**: Type-safe ORM with PostgreSQL dialect
- **drizzle-kit**: Database migration and schema management tools

### Frontend Libraries
- **@tanstack/react-query**: Server state management and caching
- **@radix-ui/react-***: Comprehensive accessible UI component primitives
- **@hookform/resolvers**: Form validation integration with react-hook-form
- **wouter**: Minimal routing library for React applications
- **date-fns**: Date manipulation and formatting utilities
- **class-variance-authority**: Utility for managing component variants

### Development and Build Tools
- **vite**: Fast build tool and development server
- **typescript**: Type safety and enhanced development experience
- **tailwindcss**: Utility-first CSS framework
- **@replit/vite-plugin-***: Replit-specific development enhancements

### UI and Styling
- **tailwindcss**: Utility-first CSS framework with custom design system
- **lucide-react**: Consistent icon library
- **cmdk**: Command palette component for enhanced UX

### Validation and Forms
- **zod**: Runtime type validation and schema definition
- **react-hook-form**: Performant forms with minimal re-renders
- **drizzle-zod**: Integration between Drizzle ORM and Zod validation

## Recent Changes (August 2025)

### Bug Fixes and Code Quality Improvements
- Fixed all spelling mistakes across components (e.g., "cconst" → "const", "oading" → "loading")
- Corrected Firebase import paths throughout the application (fixed relative path issues)
- Resolved duplicate import declarations causing build failures
- Fixed TypeScript type errors with proper null checking and type assertions
- Removed duplicate variable declarations and cleaned up broken code blocks

### UI/UX Enhancements
- Implemented modern gradient-based design system across all pages
- Added backdrop blur effects and enhanced shadows for better visual depth
- Upgraded dashboard with animated stat cards and hover effects
- Enhanced login page with gradient backgrounds and improved button styling
- Improved face recognition interface with better card layouts and color coding
- Added smooth transitions and transform animations for interactive elements
- Updated sidebar navigation with gradient active states
- Enhanced button styling with gradient backgrounds and hover effects

### Functional Improvements
- Implemented proper CSV export functionality for attendance data
- Fixed Firebase authentication integration
- Improved error handling and user feedback with toast notifications
- Enhanced data fetching with proper loading states
- Added proper null safety checks for user authentication
- Improved face recognition workflow with better user guidance

### Technical Architecture
- Maintained Firebase Firestore integration for data persistence
- Enhanced type safety with proper TypeScript assertions
- Improved component reusability and consistency
- Added proper error boundaries and loading states
- Enhanced responsive design for better mobile compatibility