
'use server';
/**
 * @fileOverview A Genkit flow for generating product audio descriptions using Gemini TTS.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';
import { googleAI } from '@genkit-ai/google-genai';
import wav from 'wav';

const ProductTTSInputSchema = z.object({
  text: z.string().describe("The product description text to convert to speech."),
});
export type ProductTTSInput = z.infer<typeof ProductTTSInputSchema>;

const ProductTTSOutputSchema = z.object({
  audioUrl: z.string().describe("The generated audio as a data URI."),
});
export type ProductTTSOutput = z.infer<typeof ProductTTSOutputSchema>;

export async function generateProductAudio(input: ProductTTSInput): Promise<ProductTTSOutput> {
  return productTTSFlow(input);
}

const productTTSFlow = ai.defineFlow(
  {
    name: 'productTTSFlow',
    inputSchema: ProductTTSInputSchema,
    outputSchema: ProductTTSOutputSchema,
  },
  async (input) => {
    const { media } = await ai.generate({
      model: googleAI.model('gemini-2.5-flash-preview-tts'),
      config: {
        responseModalities: ['AUDIO'],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: 'Algenib' },
          },
        },
      },
      prompt: `Narrate the following product description in a professional, clear, and engaging commercial voice: ${input.text}`,
    });

    if (!media || !media.url) {
      throw new Error('No audio media returned from the model');
    }

    const audioBuffer = Buffer.from(
      media.url.substring(media.url.indexOf(',') + 1),
      'base64'
    );

    const wavBase64 = await toWav(audioBuffer);

    return {
      audioUrl: 'data:audio/wav;base64,' + wavBase64,
    };
  }
);

async function toWav(
  pcmData: Buffer,
  channels = 1,
  rate = 24000,
  sampleWidth = 2
): Promise<string> {
  return new Promise((resolve, reject) => {
    const writer = new wav.Writer({
      channels,
      sampleRate: rate,
      bitDepth: sampleWidth * 8,
    });

    let bufs: Buffer[] = [];
    writer.on('error', reject);
    writer.on('data', function (d) {
      bufs.push(d);
    });
    writer.on('end', function () {
      resolve(Buffer.concat(bufs).toString('base64'));
    });

    writer.write(pcmData);
    writer.end();
  });
}
