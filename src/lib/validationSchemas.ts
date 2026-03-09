/**
 * validationSchemas.ts
 *
 * Input validation and sanitisation for all user-submitted data.
 *
 * Two layers of defence are applied here:
 *
 *   1. Sanitisation — strips HTML script tags, inline event handlers, and
 *      javascript: URIs from any text field before it touches Zod. This
 *      prevents stored-XSS if the content is ever rendered as HTML.
 *
 *   2. Schema validation — Zod schemas enforce length limits, numeric ranges,
 *      and Big-O notation format. `safeParse` is used everywhere (not `parse`)
 *      so errors are returned as a result object rather than thrown as
 *      exceptions, letting callers display friendly messages in the UI.
 *
 * All public-facing entry points (`validateReviewInput`, `validateNotesInput`)
 * run both steps in sequence: sanitise first, then validate.
 */

import { z } from 'zod';

// ---------------------------------------------------------------------------
// Length limits
// ---------------------------------------------------------------------------

/**
 * Maximum characters for free-text notes fields.
 * 5,000 chars ≈ ~750 words — more than enough for detailed solution notes
 * without allowing unbounded payloads to bloat the Supabase JSON columns.
 */
const MAX_NOTES_LENGTH = 5000;

/**
 * Maximum characters for a saved code solution.
 * 10,000 chars fits most LeetCode solutions with whitespace and comments.
 */
const MAX_CODE_LENGTH = 10000;

/**
 * Maximum characters for a complexity annotation (e.g., "O(n log n)").
 * 50 chars is generous for any standard Big-O expression.
 */
const MAX_COMPLEXITY_LENGTH = 50;

// ---------------------------------------------------------------------------
// Complexity notation regex
// ---------------------------------------------------------------------------

/**
 * Regex that allows standard asymptotic-complexity notation:
 *
 *   - O(...), Θ(...), Ω(...) — common Big-O family notations
 *   - o(...), ω(...)         — little-o and little-omega (rarer but valid)
 *   - Bare alphanumeric expressions like "n^2" or "k log n" (for the case
 *     where a user types without the O() wrapper)
 *   - An empty string (the field is optional)
 *
 * The pattern is intentionally permissive inside the parentheses (any non-')'
 * characters) so users can write "O(n + k)" or "O(V + E)" freely without
 * hitting a false-negative validation error.
 */
const complexityRegex = /^(O\([^)]*\)|Θ\([^)]*\)|Ω\([^)]*\)|o\([^)]*\)|ω\([^)]*\)|[A-Za-z0-9\s\(\)\*\+\-\/\^log\sn\sk\sm\s]*)?$/;

// ---------------------------------------------------------------------------
// Zod schemas
// ---------------------------------------------------------------------------

/**
 * Schema for the data submitted when a user completes a review session.
 *
 * All text fields are optional here because a user might submit a review
 * without filling in every field (e.g., they skip writing notes). Required
 * fields are `score` and `timeSpentSeconds`.
 *
 * Constraints:
 *   score             — integer 1–5 (maps to SM-2 quality scale)
 *   timeSpentSeconds  — integer 0–86400 (max 24 hours to catch runaway timers)
 *   notes             — optional, max 5,000 chars
 *   timeComplexity    — optional, max 50 chars, must match Big-O pattern if present
 *   spaceComplexity   — optional, max 50 chars, must match Big-O pattern if present
 *   codeSolution      — optional, max 10,000 chars
 */
export const reviewInputSchema = z.object({
  score: z.number().int().min(1).max(5),
  timeSpentSeconds: z.number().int().min(0).max(86400), // Max 24 hours
  notes: z.string().max(MAX_NOTES_LENGTH, `Notes must be less than ${MAX_NOTES_LENGTH} characters`).optional(),
  timeComplexity: z.string()
    .max(MAX_COMPLEXITY_LENGTH, `Time complexity must be less than ${MAX_COMPLEXITY_LENGTH} characters`)
    // The `.refine` only fires when the field has a value (`!val` short-circuits for empty strings).
    .refine(val => !val || complexityRegex.test(val), { message: 'Invalid complexity notation' })
    .optional(),
  spaceComplexity: z.string()
    .max(MAX_COMPLEXITY_LENGTH, `Space complexity must be less than ${MAX_COMPLEXITY_LENGTH} characters`)
    .refine(val => !val || complexityRegex.test(val), { message: 'Invalid complexity notation' })
    .optional(),
  codeSolution: z.string().max(MAX_CODE_LENGTH, `Code must be less than ${MAX_CODE_LENGTH} characters`).optional(),
});

/**
 * Schema for updating notes/complexity/code outside of a full review session
 * (e.g., from the problem detail panel when the user edits saved notes).
 *
 * Unlike `reviewInputSchema`, the text fields here are required (not optional)
 * because the notes-update form always sends all fields, even if they're empty
 * strings. Sending an empty string is valid; sending nothing is not.
 */
export const notesUpdateSchema = z.object({
  notes: z.string().max(MAX_NOTES_LENGTH, `Notes must be less than ${MAX_NOTES_LENGTH} characters`),
  timeComplexity: z.string()
    .max(MAX_COMPLEXITY_LENGTH, `Time complexity must be less than ${MAX_COMPLEXITY_LENGTH} characters`)
    .refine(val => !val || complexityRegex.test(val), { message: 'Invalid complexity notation' }),
  spaceComplexity: z.string()
    .max(MAX_COMPLEXITY_LENGTH, `Space complexity must be less than ${MAX_COMPLEXITY_LENGTH} characters`)
    .refine(val => !val || complexityRegex.test(val), { message: 'Invalid complexity notation' }),
  // codeSolution remains optional — the user might not have a saved solution.
  codeSolution: z.string().max(MAX_CODE_LENGTH, `Code must be less than ${MAX_CODE_LENGTH} characters`).optional(),
});

/**
 * Schema for a single entry in a problem's notes history array.
 *
 * This is used when reading history entries back from Supabase JSON columns
 * to verify the shape is still correct (in case the schema evolves).
 * It is not currently used for write-path validation (the parent
 * `reviewInputSchema` covers that).
 */
export const noteEntrySchema = z.object({
  /** ISO-8601 date-time string of the review. */
  date: z.string(),
  notes: z.string().max(MAX_NOTES_LENGTH),
  /** Score 1–5 consistent with the review schema. */
  score: z.number().int().min(1).max(5),
  /** Duration in seconds for this session. */
  timeSpent: z.number().int().min(0),
  timeComplexity: z.string().max(MAX_COMPLEXITY_LENGTH),
  spaceComplexity: z.string().max(MAX_COMPLEXITY_LENGTH),
});

// ---------------------------------------------------------------------------
// Sanitisation
// ---------------------------------------------------------------------------

/**
 * Strip potentially dangerous HTML from a string before storing or validating.
 *
 * Three patterns are removed:
 *   1. `<script>...</script>` blocks — the most obvious XSS vector.
 *   2. Inline event handlers like `onclick="..."` or `onerror='...'`.
 *   3. `javascript:` URI scheme, often used in `<a href>` or `<img src>`.
 *
 * After stripping, leading/trailing whitespace is trimmed.
 *
 * Note: This is a basic defence layer, not a full HTML sanitiser. The app
 * does not render user input as raw HTML (React escapes by default), but
 * sanitising on the write path provides defence-in-depth in case any future
 * code path renders content unsafely.
 *
 * @param input Raw string from the user.
 * @returns Sanitised string, or empty string if input is falsy.
 */
export const sanitizeString = (input: string): string => {
  if (!input) return '';

  return input
    // Remove entire <script>...</script> blocks (case-insensitive, across newlines).
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    // Remove inline event handlers (onclick="...", onmouseover='...', etc.)
    .replace(/on\w+\s*=\s*["'][^"']*["']/gi, '')
    // Remove javascript: URI schemes.
    .replace(/javascript:/gi, '')
    .trim();
};

// ---------------------------------------------------------------------------
// Public validation entry points
// ---------------------------------------------------------------------------

/**
 * Validate and sanitise data submitted from the review form.
 *
 * Runs sanitisation first (strips XSS vectors) then Zod validation.
 * Returns a Zod `SafeParseReturnType` — callers check `.success` and either
 * read `.data` (validated, sanitised input) or `.error.issues` (error list).
 *
 * @param input Raw form values from the review submission handler.
 */
export const validateReviewInput = (input: {
  score: number;
  timeSpentSeconds: number;
  notes?: string;
  timeComplexity?: string;
  spaceComplexity?: string;
  codeSolution?: string;
}) => {
  // Sanitise each text field individually; leave undefined values as undefined
  // so Zod's .optional() correctly accepts their absence.
  const sanitizedInput = {
    ...input,
    notes: input.notes ? sanitizeString(input.notes) : undefined,
    timeComplexity: input.timeComplexity ? sanitizeString(input.timeComplexity) : undefined,
    spaceComplexity: input.spaceComplexity ? sanitizeString(input.spaceComplexity) : undefined,
    codeSolution: input.codeSolution ? sanitizeString(input.codeSolution) : undefined,
  };

  // safeParse returns { success: true, data } or { success: false, error }
  // so the caller can handle errors without a try/catch.
  return reviewInputSchema.safeParse(sanitizedInput);
};

/**
 * Validate and sanitise data from the notes-edit form (outside full review).
 *
 * Same two-step approach: sanitise then validate. Text fields are required
 * strings here (empty string is valid, undefined is not) because the notes
 * form always submits all fields.
 *
 * @param input Raw form values from the notes update handler.
 */
export const validateNotesInput = (input: {
  notes: string;
  timeComplexity: string;
  spaceComplexity: string;
  codeSolution?: string;
}) => {
  const sanitizedInput = {
    notes: sanitizeString(input.notes),
    timeComplexity: sanitizeString(input.timeComplexity),
    spaceComplexity: sanitizeString(input.spaceComplexity),
    // codeSolution is optional — only sanitise if the caller provided it.
    codeSolution: input.codeSolution ? sanitizeString(input.codeSolution) : undefined,
  };

  return notesUpdateSchema.safeParse(sanitizedInput);
};
