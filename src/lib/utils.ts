/**
 * utils.ts
 *
 * General-purpose utility functions shared across the entire application.
 *
 * Currently contains the canonical `cn` helper for merging Tailwind CSS class
 * strings. This pattern is standard in shadcn/ui projects: component code
 * calls `cn(...)` instead of raw string concatenation so that conflicting
 * Tailwind classes (e.g., "p-2 p-4") are resolved correctly — the last class
 * wins after merging.
 */

import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/**
 * Merge and deduplicate Tailwind CSS class strings.
 *
 * This is a two-step process:
 *
 * 1. `clsx(...inputs)` — Accepts any mix of strings, arrays, objects
 *    ({ 'font-bold': isBold }), or falsy values and flattens them into a
 *    single space-separated class string. Falsy values (undefined, null,
 *    false) are silently dropped, which makes conditional class application
 *    ergonomic.
 *
 * 2. `twMerge(...)` — Resolves conflicts between Tailwind utility classes
 *    so that later classes override earlier ones. Without this step,
 *    passing both "bg-red-500" and "bg-blue-500" would keep both in the
 *    string and the browser would apply whichever appears last in the CSS
 *    file (unpredictable). twMerge understands Tailwind's class groups and
 *    keeps only the last class from each conflicting group.
 *
 * Usage example:
 *   cn("px-4 py-2", isActive && "bg-blue-500", "bg-red-500")
 *   // → "px-4 py-2 bg-red-500"  (bg-blue-500 is removed by twMerge)
 *
 * @param inputs Any number of clsx-compatible class values.
 * @returns A merged, deduplicated Tailwind class string.
 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
