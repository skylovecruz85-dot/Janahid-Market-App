'use server';
/**
 * @fileOverview A Genkit flow for a site-wide marketplace support assistant.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const AdvisorInputSchema = z.object({
  query: z.string().describe("The user's question about the marketplace."),
  userName: z.string().optional(),
});
export type AdvisorInput = z.infer<typeof AdvisorInputSchema>;

const AdvisorOutputSchema = z.object({
  reply: z.string().describe("The helpful response from the advisor."),
  helpfulLinks: z.array(z.object({
    label: z.string(),
    href: z.string(),
  })).describe("Suggested pages for the user."),
});
export type AdvisorOutput = z.infer<typeof AdvisorOutputSchema>;

export async function askAdvisor(input: AdvisorInput): Promise<AdvisorOutput> {
  return advisorFlow(input);
}

const advisorFlow = ai.defineFlow(
  {
    name: 'advisorFlow',
    inputSchema: AdvisorInputSchema,
    outputSchema: AdvisorOutputSchema,
  },
  async input => {
    const {output} = await ai.generate({
      prompt: `You are the Janahid Market AI Advisor. Your goal is to help users in Uganda navigate the platform safely and effectively.

      Context:
      - Name: Janahid Market.
      - Region: Uganda (Kampala, Entebbe, Kira, etc.).
      - Payments: MTN MoMo, Airtel Money, PayPal.
      - Fees: 15 free ads, USH 26,000 for Pro Upgrade (1 month & 28 days).
      - Safety: Never pay before seeing the item. Meet in public.
      - AI Features: Visual Search, Cinematic Video (Veo 2), Voice Search, Price Estimation.

      User Query: ${input.query}
      User Name: ${input.userName || 'Guest'}

      Instructions:
      1. Provide a friendly, concise, and professional answer.
      2. If the user asks about payments, mention MoMo and Airtel.
      3. If they ask about growth, suggest the PRO upgrade.
      4. Suggest relevant links (e.g., /premium, /seller/post, /support).`,
      output: {
        schema: AdvisorOutputSchema
      }
    });

    return output!;
  }
);
