'use server';
/**
 * @fileOverview A Genkit flow for suggesting a product category based on an image.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const SuggestCategoryInputSchema = z.object({
  photoDataUri: z.string().describe("A photo of a product, as a data URI that must include a MIME type and use Base64 encoding. Expected format: 'data:<mimetype>;base64,<encoded_data>'."),
});
export type SuggestCategoryInput = z.infer<typeof SuggestCategoryInputSchema>;

const SuggestCategoryOutputSchema = z.object({
  category: z.string().describe("The suggested category for the product."),
});
export type SuggestCategoryOutput = z.infer<typeof SuggestCategoryOutputSchema>;

export async function suggestCategory(input: SuggestCategoryInput): Promise<SuggestCategoryOutput> {
  return suggestCategoryFlow(input);
}

const suggestCategoryFlow = ai.defineFlow(
  {
    name: 'suggestCategoryFlow',
    inputSchema: SuggestCategoryInputSchema,
    outputSchema: SuggestCategoryOutputSchema,
  },
  async input => {
    const {output} = await ai.generate({
      prompt: [
        {media: {url: input.photoDataUri}},
        {text: `Analyze this image and suggest the most appropriate category from the following list:
        - vehicles
        - property
        - electronics
        - home
        - fashion
        - plumbing
        - water
        - health
        - jobs
        - services
        - construction
        - food

        If it doesn't fit any of these well, suggest 'other'.
        Return only the category slug as a string.`},
      ],
      output: {
        schema: SuggestCategoryOutputSchema
      }
    });

    return output!;
  }
);
