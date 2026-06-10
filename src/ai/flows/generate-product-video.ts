'use server';
/**
 * @fileOverview A Genkit flow for generating product promotional videos using Veo 2.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';
import { googleAI } from '@genkit-ai/google-genai';

const GenerateProductVideoInputSchema = z.object({
  imageUrl: z.string().describe("A photo of the product as a data URI."),
  productName: z.string().describe("The name of the product."),
});
export type GenerateProductVideoInput = z.infer<typeof GenerateProductVideoInputSchema>;

const GenerateProductVideoOutputSchema = z.object({
  videoUrl: z.string().describe("The generated promotional video as a data URI."),
});
export type GenerateProductVideoOutput = z.infer<typeof GenerateProductVideoOutputSchema>;

export async function generateProductVideo(input: GenerateProductVideoInput): Promise<GenerateProductVideoOutput> {
  return generateProductVideoFlow(input);
}

const generateProductVideoFlow = ai.defineFlow(
  {
    name: 'generateProductVideoFlow',
    inputSchema: GenerateProductVideoInputSchema,
    outputSchema: GenerateProductVideoOutputSchema,
  },
  async (input) => {
    // We use Veo 2 to animate the static product photo
    let { operation } = await ai.generate({
      model: googleAI.model('veo-2.0-generate-001'),
      prompt: [
        { text: `Create a cinematic, professional commercial for: ${input.productName}. The camera should smoothly rotate around the item, highlighting its design and premium quality. Dynamic studio lighting.` },
        { media: { url: input.imageUrl, contentType: 'image/jpeg' } },
      ],
      config: {
        durationSeconds: 5,
        aspectRatio: '16:9',
      },
    });

    if (!operation) {
      throw new Error('Expected the model to return a video generation operation');
    }

    // Wait for the operation to complete
    while (!operation.done) {
      operation = await ai.checkOperation(operation);
      if (!operation.done) {
        await new Promise((resolve) => setTimeout(resolve, 3000));
      }
    }

    if (operation.error) {
      throw new Error('failed to generate video: ' + operation.error.message);
    }

    const videoPart = operation.output?.message?.content.find((p) => !!p.media);
    if (!videoPart || !videoPart.media) {
      throw new Error('Failed to find the generated video in the model output');
    }

    // Fetch the video data using robust key fallback
    const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_GENAI_API_KEY || process.env.GOOGLE_API_KEY;
    const fetch = (await import('node-fetch')).default;
    const videoDownloadResponse = await fetch(`${videoPart.media.url}&key=${apiKey}`);
    
    if (!videoDownloadResponse.ok) {
      throw new Error('Failed to download generated video');
    }

    const buffer = await videoDownloadResponse.arrayBuffer();
    const base64Video = Buffer.from(buffer).toString('base64');

    return {
      videoUrl: `data:video/mp4;base64,${base64Video}`,
    };
  }
);
