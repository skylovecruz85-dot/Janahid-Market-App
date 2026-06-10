'use server';
/**
 * @fileOverview A Genkit flow for auditing product listing health and safety.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const ListingAuditInputSchema = z.object({
  title: z.string(),
  description: z.string(),
  price: z.number(),
  category: z.string(),
});
export type ListingAuditInput = z.infer<typeof ListingAuditInputSchema>;

const ListingAuditOutputSchema = z.object({
  healthScore: z.number().describe("A score from 0 to 100."),
  analysis: z.string().describe("A brief analysis of the listing."),
  tips: z.array(z.string()).describe("Actionable tips to improve the listing."),
  competitiveRating: z.enum(['Low', 'Medium', 'High']).describe("How competitive the listing is in the current market."),
  safetyFlag: z.boolean().describe("Whether the listing triggers any safety concerns (e.g. suspiciously low price)."),
  safetyReason: z.string().optional().describe("Explanation for the safety flag."),
});
export type ListingAuditOutput = z.infer<typeof ListingAuditOutputSchema>;

export async function auditListing(input: ListingAuditInput): Promise<ListingAuditOutput> {
  return auditListingFlow(input);
}

const auditListingFlow = ai.defineFlow(
  {
    name: 'auditListingFlow',
    inputSchema: ListingAuditInputSchema,
    outputSchema: ListingAuditOutputSchema,
  },
  async input => {
    const {output} = await ai.generate({
      prompt: `You are an e-commerce and safety expert for Janahid Market in Uganda.
      Analyze this listing for both performance and safety:
      
      Title: ${input.title}
      Description: ${input.description}
      Price: USH ${input.price.toLocaleString()}
      Category: ${input.category}

      Instructions:
      1. Evaluate title clarity and SEO.
      2. Check price realism (Is it too low for the item type? Flag as suspicious if so).
      3. Return a healthScore (0-100), analysis, 3 tips, competitiveRating, and a safetyFlag.`,
      output: {
        schema: ListingAuditOutputSchema
      }
    });

    return output!;
  }
);
