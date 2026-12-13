import { Injectable, InternalServerErrorException } from '@nestjs/common';
import Groq from 'groq-sdk';

@Injectable()
export class LlmService {
  async generateInsight(systemPrompt: string, userPrompt: string): Promise<string> {
    const apiKey = process.env.GROQ_API_KEY?.trim();
    if (!apiKey) {
      throw new InternalServerErrorException('GROQ_API_KEY belum dikonfigurasi di file .env');
    }

    try {
      const completion = await this.groq.chat.completions.create({
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
        model: 'openai/gpt-oss-120b',
        temperature: 0.4,
      });

    let lastError: any;

    for (const model of candidateModels) {
      try {
        const completion = await groq.chat.completions.create({
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt },
          ],
          model,
          temperature: 0.4,
        });

        return completion.choices[0]?.message?.content?.trim() || 'Tidak ada respons dari AI.';
      } catch (error: any) {
        lastError = error;
        console.error(`[LlmService Error - ${model}]:`, error?.message || error);
      }
    }

    throw new InternalServerErrorException(`Groq AI Error: ${lastError?.message || 'Unknown error'}`);
  }
}