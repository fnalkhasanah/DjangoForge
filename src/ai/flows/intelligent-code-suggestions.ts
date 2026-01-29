'use server';

/**
 * @fileOverview This file defines a Genkit flow for providing intelligent code suggestions
 * for Django code, including models and CRUD components.
 * 
 * - `getIntelligentCodeSuggestions` - A function that takes code and context and returns
 *   intelligent code suggestions.
 * - `IntelligentCodeSuggestionsInput` - The input type for the `getIntelligentCodeSuggestions` function.
 * - `IntelligentCodeSuggestionsOutput` - The output type for the `getIntelligentCodeSuggestions` function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const IntelligentCodeSuggestionsInputSchema = z.object({
  code: z.string().describe('The code snippet to analyze and provide suggestions for.'),
  context: z
    .string()
    .describe(
      'The context of the code, e.g., Django model definition, serializer, view, etc.'
    ),
});
export type IntelligentCodeSuggestionsInput = z.infer<
  typeof IntelligentCodeSuggestionsInputSchema
>;

const IntelligentCodeSuggestionsOutputSchema = z.object({
  suggestions: z
    .array(z.string())
    .describe('An array of intelligent code suggestions for the given code and context.'),
});
export type IntelligentCodeSuggestionsOutput = z.infer<
  typeof IntelligentCodeSuggestionsOutputSchema
>;

export async function getIntelligentCodeSuggestions(
  input: IntelligentCodeSuggestionsInput
): Promise<IntelligentCodeSuggestionsOutput> {
  return intelligentCodeSuggestionsFlow(input);
}

const intelligentCodeSuggestionsPrompt = ai.definePrompt({
  name: 'intelligentCodeSuggestionsPrompt',
  input: {schema: IntelligentCodeSuggestionsInputSchema},
  output: {schema: IntelligentCodeSuggestionsOutputSchema},
  prompt: `You are an AI code assistant specializing in providing intelligent code
  suggestions for Django code. Analyze the provided code snippet and context,
  and provide suggestions for code optimization, best practices, and potential
  improvements.

  Context: {{{context}}}

  Code:
  \`\`\`
  {{{code}}}
  \`\`\`

  Suggestions:
  `,
});

const intelligentCodeSuggestionsFlow = ai.defineFlow(
  {
    name: 'intelligentCodeSuggestionsFlow',
    inputSchema: IntelligentCodeSuggestionsInputSchema,
    outputSchema: IntelligentCodeSuggestionsOutputSchema,
  },
  async input => {
    const {output} = await intelligentCodeSuggestionsPrompt(input);
    return output!;
  }
);
