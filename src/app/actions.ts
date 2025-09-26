'use server';

import {
  generateAffirmation,
  type GenerateAffirmationInput,
} from '@/ai/flows/personalized-affirmations';

export async function getAffirmationAction(
  input: GenerateAffirmationInput
): Promise<{ affirmation?: string; error?: string }> {
  try {
    if (!input.dailyGoal?.trim()) {
      return { affirmation: 'Set a new goal to receive a fresh dose of motivation!' };
    }
    const result = await generateAffirmation(input);
    return { affirmation: result.affirmation };
  } catch (error) {
    console.error('Error generating affirmation:', error);
    return {
      error: 'Could not generate an affirmation at this time. Please try again.',
    };
  }
}
