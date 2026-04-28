/**
 * ============================================================================
 * VITE TYPE DECLARATIONS
 * ============================================================================
 *
 * WHAT IS A .d.ts FILE?
 * Files ending in .d.ts are "declaration files" — they contain ONLY type information
 * with no runtime code. They tell TypeScript about types that exist outside of your
 * source code (like Vite's built-in features).
 *
 * WHAT DOES THIS LINE DO?
 * The triple-slash directive below imports Vite's type definitions, which gives
 * TypeScript knowledge of Vite-specific features like:
 * - import.meta.env (environment variables)
 * - Importing CSS files (import './style.css')
 * - Importing image files (import logo from './logo.svg')
 * - Hot Module Replacement API (import.meta.hot)
 *
 * Without this, TypeScript would show errors when you use these Vite features
 * because it wouldn't know they exist.
 * ============================================================================
 */
/// <reference types="vite/client" />
