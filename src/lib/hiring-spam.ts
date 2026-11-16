import { shouldSilentlyDropContactSubmission } from "./contact-spam";

// Generated product-review fixtures observed in the November hiring-form spam.
// Inspect the employer's original message, not the budget/category we append.
// These deliberately narrow templates avoid requiring English task keywords.
const GENERATED_REVIEW_TEMPLATES = [
  /\bmy (?:neighbor|co-worker)\b[\s\S]{0,100}\bhas one of these\b[\s\S]{0,140}\b(?:says?|say) it looks\b/i,
  /\bheard about this on\b[\s\S]{0,60}\bradio,?\s*decided to give it a try\b/i,
  /\bone of my hobbies is\b[\s\S]{0,140}\bthis works great\b/i,
  /\bthis product works\b[\s\S]{0,140}\bimproves my\b/i,
  /\bi tried to\b[\s\S]{0,60}\bbut got\b[\s\S]{0,60}\ball over it\b/i,
];

export function isHiringSubmissionSpam(input: {
  email: string;
  company?: string | null;
  message: string;
}) {
  return GENERATED_REVIEW_TEMPLATES.some((pattern) => pattern.test(input.message))
    || shouldSilentlyDropContactSubmission(input);
}
