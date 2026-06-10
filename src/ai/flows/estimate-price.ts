'use server';
/**
 * @fileOverview A Genkit flow for estimating a competitive price for a product.
 *
 * - estimatePrice - A function that handles the price estimation process.
 * - EstimatePriceInput - The input type for the estimatePrice function.
 * - EstimatePriceOutput - The return type for the estimatePrice function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const EstimatePriceInputSchema = z.object({
  productType: z.string().describe("The type of the product (e.g., 'iPhone 13', 'Toyota Harrier')."),
  brand: z.string().describe("The brand of the product."),
  condition: z.string().describe("The condition of the item (e.g., 'New', 'Used - Like New', 'Used - Good')."),
  description: z.string().describe("The product description."),
});
export type EstimatePriceInput = z.infer<typeof EstimatePriceInputSchema>;

const EstimatePriceOutputSchema = z.object({
  suggestedPrice: z.number().describe("The recommended selling price in UGX."),
  priceRange: z.object({
    low: z.number().describe("The lowest recommended price."),
    high: z.number().describe("The highest recommended price."),
  }),
  reasoning: z.string().describe("A brief explanation of why this price was suggested based on market trends."),
});
export type EstimatePriceOutput = z.infer<typeof EstimatePriceOutputSchema>;

export async function estimatePrice(input: EstimatePriceInput): Promise<EstimatePriceOutput> {
  return estimatePriceFlow(input);
}

const prompt = ai.definePrompt({
  name: 'estimatePricePrompt',
  input: {schema: EstimatePriceInputSchema},
  output: {schema: EstimatePriceOutputSchema},
  prompt: `You are an expert market analyst for Janahid Market in Uganda. Your goal is to provide a competitive and realistic price estimation for a seller's item.

Product Details:
- Type: {{{productType}}}
- Brand: {{{brand}}}
- Condition: {{{condition}}}
- Description: {{{description}}}

Instructions:
1. Research similar items in the Ugandan marketplace (Kampala region).
2. Calculate a 'suggestedPrice' in UGX (Ugandan Shillings).
3. Provide a 'priceRange' (low and high) to give the seller flexibility.
4. Explain your 'reasoning' (e.g., "High demand for this brand", "Condition reduces value slightly").
5. Return the result strictly in the requested JSON format.`,
});

const estimatePriceFlow = ai.defineFlow(
  {
    name: 'estimatePriceFlow',
    inputSchema: EstimatePriceInputSchema,
    outputSchema: EstimatePriceOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
