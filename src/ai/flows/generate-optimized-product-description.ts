'use server';
/**
 * @fileOverview A Genkit flow for generating optimized product descriptions and titles.
 *
 * - generateOptimizedProductDescription - A function that handles the generation process.
 * - GenerateOptimizedProductDescriptionInput - The input type for the generateOptimizedProductDescription function.
 * - GenerateOptimizedProductDescriptionOutput - The return type for the generateOptimizedProductDescription function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const GenerateOptimizedProductDescriptionInputSchema = z.object({
  brand: z.string().describe("The brand of the product."),
  productType: z.string().describe("The type of the product (e.g., 'smartphone', 't-shirt', 'laptop')."),
  currentTitle: z.string().optional().describe("An optional current title for the product, if one already exists."),
  currentDescription: z.string().optional().describe("An optional current description for the product, if one already exists."),
  keywords: z.array(z.string()).optional().describe("Optional keywords to include in the description.")
});
export type GenerateOptimizedProductDescriptionInput = z.infer<typeof GenerateOptimizedProductDescriptionInputSchema>;

const GenerateOptimizedProductDescriptionOutputSchema = z.object({
  optimizedTitle: z.string().describe("A catchy and SEO-friendly title for the product."),
  optimizedDescription: z.string().describe("A detailed, engaging, and SEO-optimized description for the product."),
});
export type GenerateOptimizedProductDescriptionOutput = z.infer<typeof GenerateOptimizedProductDescriptionOutputSchema>;

export async function generateOptimizedProductDescription(input: GenerateOptimizedProductDescriptionInput): Promise<GenerateOptimizedProductDescriptionOutput> {
  return generateOptimizedProductDescriptionFlow(input);
}

const prompt = ai.definePrompt({
  name: 'optimizeProductDescriptionPrompt',
  input: {schema: GenerateOptimizedProductDescriptionInputSchema},
  output: {schema: GenerateOptimizedProductDescriptionOutputSchema},
  prompt: `You are an expert marketing copywriter specializing in e-commerce product listings. Your goal is to create highly optimized and engaging product titles and descriptions for Janahid Market, a marketplace for buying and selling products.

Generate an optimized product title and description based on the provided product details. Focus on making them discoverable, attractive to buyers, and SEO-friendly.

Product Brand: {{{brand}}}
Product Type: {{{productType}}}

{{#if currentTitle}}Current Title: {{{currentTitle}}}{{/if}}
{{#if currentDescription}}Current Description: {{{currentDescription}}}{{/if}}

{{#if keywords}}
Include the following keywords if relevant: {{#each keywords}}{{{this}}}{{#unless @last}}, {{/unless}}{{/each}}
{{/if}}

Instructions:
1. Create a concise, catchy, and SEO-friendly 'optimizedTitle' (under 70 characters).
2. Write a detailed, persuasive, and SEO-optimized 'optimizedDescription' (around 150-300 words) highlighting key features, benefits, and use cases. Make it engaging for potential buyers.
3. Ensure the output strictly adheres to the JSON schema provided for optimizedTitle and optimizedDescription.`,
});

const generateOptimizedProductDescriptionFlow = ai.defineFlow(
  {
    name: 'generateOptimizedProductDescriptionFlow',
    inputSchema: GenerateOptimizedProductDescriptionInputSchema,
    outputSchema: GenerateOptimizedProductDescriptionOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
