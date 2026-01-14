import { z } from 'zod';

// Maximum lengths for text fields
const MAX_NOTES_LENGTH = 5000;
const MAX_CODE_LENGTH = 10000;
const MAX_COMPLEXITY_LENGTH = 50;

// Complexity notation validation - allows common Big O notations
const complexityRegex = /^(O\([^)]*\)|Θ\([^)]*\)|Ω\([^)]*\)|o\([^)]*\)|ω\([^)]*\)|[A-Za-z0-9\s\(\)\*\+\-\/\^log\sn\sk\sm\s]*)?$/;

// Schema for review input validation
export const reviewInputSchema = z.object({
  score: z.number().int().min(1).max(5),
  timeSpentSeconds: z.number().int().min(0).max(86400), // Max 24 hours
  notes: z.string().max(MAX_NOTES_LENGTH, `Notes must be less than ${MAX_NOTES_LENGTH} characters`).optional(),
  timeComplexity: z.string()
    .max(MAX_COMPLEXITY_LENGTH, `Time complexity must be less than ${MAX_COMPLEXITY_LENGTH} characters`)
    .refine(val => !val || complexityRegex.test(val), { message: 'Invalid complexity notation' })
    .optional(),
  spaceComplexity: z.string()
    .max(MAX_COMPLEXITY_LENGTH, `Space complexity must be less than ${MAX_COMPLEXITY_LENGTH} characters`)
    .refine(val => !val || complexityRegex.test(val), { message: 'Invalid complexity notation' })
    .optional(),
  codeSolution: z.string().max(MAX_CODE_LENGTH, `Code must be less than ${MAX_CODE_LENGTH} characters`).optional(),
});

// Schema for notes update validation
export const notesUpdateSchema = z.object({
  notes: z.string().max(MAX_NOTES_LENGTH, `Notes must be less than ${MAX_NOTES_LENGTH} characters`),
  timeComplexity: z.string()
    .max(MAX_COMPLEXITY_LENGTH, `Time complexity must be less than ${MAX_COMPLEXITY_LENGTH} characters`)
    .refine(val => !val || complexityRegex.test(val), { message: 'Invalid complexity notation' }),
  spaceComplexity: z.string()
    .max(MAX_COMPLEXITY_LENGTH, `Space complexity must be less than ${MAX_COMPLEXITY_LENGTH} characters`)
    .refine(val => !val || complexityRegex.test(val), { message: 'Invalid complexity notation' }),
  codeSolution: z.string().max(MAX_CODE_LENGTH, `Code must be less than ${MAX_CODE_LENGTH} characters`).optional(),
});

// Schema for note entry in history
export const noteEntrySchema = z.object({
  date: z.string(),
  notes: z.string().max(MAX_NOTES_LENGTH),
  score: z.number().int().min(1).max(5),
  timeSpent: z.number().int().min(0),
  timeComplexity: z.string().max(MAX_COMPLEXITY_LENGTH),
  spaceComplexity: z.string().max(MAX_COMPLEXITY_LENGTH),
});

// Sanitize a string by removing potential script injections
export const sanitizeString = (input: string): string => {
  if (!input) return '';
  
  // Remove script tags and event handlers
  return input
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/on\w+\s*=\s*["'][^"']*["']/gi, '')
    .replace(/javascript:/gi, '')
    .trim();
};

// Validate and sanitize review input
export const validateReviewInput = (input: {
  score: number;
  timeSpentSeconds: number;
  notes?: string;
  timeComplexity?: string;
  spaceComplexity?: string;
  codeSolution?: string;
}) => {
  const sanitizedInput = {
    ...input,
    notes: input.notes ? sanitizeString(input.notes) : undefined,
    timeComplexity: input.timeComplexity ? sanitizeString(input.timeComplexity) : undefined,
    spaceComplexity: input.spaceComplexity ? sanitizeString(input.spaceComplexity) : undefined,
    codeSolution: input.codeSolution ? sanitizeString(input.codeSolution) : undefined,
  };
  
  return reviewInputSchema.safeParse(sanitizedInput);
};

// Validate and sanitize notes update input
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
    codeSolution: input.codeSolution ? sanitizeString(input.codeSolution) : undefined,
  };
  
  return notesUpdateSchema.safeParse(sanitizedInput);
};