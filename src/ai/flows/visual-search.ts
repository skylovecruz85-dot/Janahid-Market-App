'use server';
/**
 * @fileOverview A Genkit flow for visual search - identifying products from images.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const VisualSearchInputSchema = z.object({
  photoDataUri: z.string().describe("A photo of a product as a data URI."),
});
export type VisualSearchInput = z.infer<typeof VisualSearchInputSchema>;

const VisualSearchOutputSchema = z.object({
  keywords: z.string().describe("Highly relevant search keywords identified from the image."),
  category: z.string().describe("The most likely category slug."),
});
export type VisualSearchOutput = z.infer<typeof VisualSearchOutputSchema>;

export async function visualSearch(input: VisualSearchInput): Promise<VisualSearchOutput> {
  return visualSearchFlow(input);
}

const visualSearchFlow = ai.defineFlow(
  {
    name: 'visualSearchFlow',
    inputSchema: VisualSearchInputSchema,
    outputSchema: VisualSearchOutputSchema,
  },
  async input => {
    const {output} = await ai.generate({
      prompt: [
        {media: {url: input.photoDataUri}},
        {text: `Identify the main product in this image. Provide:
        1. A concise, search-friendly 2-3 word keyword string (e.g., 'Blue Leather Sofa', 'Red Nike Shoes').
        2. A category slug from this list: vehicles, property, electronics, home, fashion, health, jobs, services, construction, food.

        Return only the requested JSON format.`},
      ],
      output: {
        schema: VisualSearchOutputSchema
      }
    });

    return output!;
  }
);
