'use server';
/**
 * @fileOverview A Genkit flow for localizing product descriptions into Luganda.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const TranslateInputSchema = z.object({
  text: z.string().describe("The English text to translate."),
  targetLanguage: z.string().describe("The language to translate to (e.g., 'Luganda')."),
});
export type TranslateInput = z.infer<typeof TranslateInputSchema>;

const TranslateOutputSchema = z.object({
  translatedText: z.string().describe("The translated text."),
});
export type TranslateOutput = z.infer<typeof TranslateOutputSchema>;

export async function translateText(input: TranslateInput): Promise<TranslateOutput> {
  return translateFlow(input);
}

const translateFlow = ai.defineFlow(
  {
    name: 'translateFlow',
    inputSchema: TranslateInputSchema,
    outputSchema: TranslateOutputSchema,
  },
  async input => {
    const {output} = await ai.generate({
      prompt: `Translate the following marketplace product description from English to ${input.targetLanguage}. 
      Keep the tone professional and enticing for a buyer in Uganda. 
      Use local slang where it feels natural for commerce.

      English Text:
      ${input.text}`,
      output: {
        schema: TranslateOutputSchema
      }
    });

    return output!;
  }
);
