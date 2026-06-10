'use server';
/**
 * @fileOverview A Genkit flow for summarizing product reviews into pros and cons.
 *
 * - summarizeReviews - A function that handles the summarization process.
 * - SummarizeReviewsInput - The input type for the summarizeReviews function.
 * - SummarizeReviewsOutput - The return type for the summarizeReviews function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const SummarizeReviewsInputSchema = z.object({
  reviews: z.array(z.object({
    userName: z.string(),
    rating: z.number(),
    comment: z.string(),
  })).describe("A list of product reviews to summarize."),
});
export type SummarizeReviewsInput = z.infer<typeof SummarizeReviewsInputSchema>;

const SummarizeReviewsOutputSchema = z.object({
  summary: z.string().describe("A concise paragraph summarizing the overall sentiment."),
  pros: z.array(z.string()).describe("A list of key positive points found in reviews."),
  cons: z.array(z.string()).describe("A list of potential issues mentioned by buyers."),
  overallSentiment: z.enum(['Positive', 'Mixed', 'Negative']).describe("The calculated sentiment of the feedback."),
});
export type SummarizeReviewsOutput = z.infer<typeof SummarizeReviewsOutputSchema>;

export async function summarizeReviews(input: SummarizeReviewsInput): Promise<SummarizeReviewsOutput> {
  return summarizeReviewsFlow(input);
}

const prompt = ai.definePrompt({
  name: 'summarizeReviewsPrompt',
  input: {schema: SummarizeReviewsInputSchema},
  output: {schema: SummarizeReviewsOutputSchema},
  prompt: `You are an expert consumer analyst. Your goal is to analyze the following product reviews and provide a helpful summary for future buyers of Janahid Market.

Reviews:
{{#each reviews}}
- User: {{{this.userName}}}, Rating: {{{this.rating}}}/5, Comment: "{{{this.comment}}}"
{{/each}}

Instructions:
1. Provide a concise 'summary' of the general feedback.
2. Identify at least 3 'pros' (positive features).
3. Identify 'cons' if any (potential drawbacks).
4. Determine the 'overallSentiment' (Positive, Mixed, or Negative).
5. If there are no reviews or empty comments, provide a neutral message indicating a new product.`,
});

const summarizeReviewsFlow = ai.defineFlow(
  {
    name: 'summarizeReviewsFlow',
    inputSchema: SummarizeReviewsInputSchema,
    outputSchema: SummarizeReviewsOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
