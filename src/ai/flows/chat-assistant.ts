
'use server';
/**
 * @fileOverview A Genkit flow for suggesting professional chat replies for sellers.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const ChatAssistantInputSchema = z.object({
  productTitle: z.string().describe("The title of the product being discussed."),
  productPrice: z.number().describe("The current price of the product."),
  chatHistory: z.array(z.object({
    senderId: z.string(),
    text: z.string(),
  })).describe("The last few messages in the conversation."),
});
export type ChatAssistantInput = z.infer<typeof ChatAssistantInputSchema>;

const ChatAssistantOutputSchema = z.object({
  suggestedReply: z.string().describe("A professional and helpful suggested reply for the seller."),
  tone: z.enum(['Friendly', 'Negotiating', 'Formal']).describe("The tone of the suggested reply."),
});
export type ChatAssistantOutput = z.infer<typeof ChatAssistantOutputSchema>;

export async function suggestChatReply(input: ChatAssistantInput): Promise<ChatAssistantOutput> {
  return chatAssistantFlow(input);
}

const chatAssistantFlow = ai.defineFlow(
  {
    name: 'chatAssistantFlow',
    inputSchema: ChatAssistantInputSchema,
    outputSchema: ChatAssistantOutputSchema,
  },
  async input => {
    const {output} = await ai.generate({
      prompt: `You are an AI assistant for a seller on Janahid Market in Uganda. 
      Your goal is to help the seller reply to a buyer's inquiry professionally and close the deal.

      Product: ${input.productTitle}
      Price: USH ${input.productPrice.toLocaleString()}
      
      Chat History:
      ${input.chatHistory.map(m => `${m.senderId}: ${m.text}`).join('\n')}

      Context: 
      - Use Ugandan cultural context where appropriate (friendly but business-focused).
      - If the buyer is asking for a discount, be firm but polite, or offer a tiny compromise.
      - If the buyer is asking for location/availability, confirm details from the seller's perspective.
      
      Return a 'suggestedReply' and its 'tone'.`,
      output: {
        schema: ChatAssistantOutputSchema
      }
    });

    return output!;
  }
);
