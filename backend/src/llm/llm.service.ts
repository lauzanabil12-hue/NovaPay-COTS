import { Injectable, InternalServerErrorException } from '@nestjs/common';
import Groq from 'groq-sdk';

@Injectable()
export class LlmService {
  private groq: Groq;

  constructor() {
    this.groq = new Groq({
      apiKey: process.env.GROQ_API_KEY || '',
    });
  }

  async generateInsight(systemPrompt: string, userPrompt: string): Promise<string> {
    if (!process.env.GROQ_API_KEY) {
      throw new InternalServerErrorException('GROQ_API_KEY belum dikonfigurasi di file .env');
    }

    try {
      const completion = await this.groq.chat.completions.create({
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
        model: 'llama-3.3-70b-versatile',
        temperature: 0.4,
      });

      return completion.choices[0]?.message?.content?.trim() || 'Tidak ada respons dari AI.';
    } catch (error: any) {
      throw new InternalServerErrorException(`Groq AI Error: ${error?.message || 'Unknown error'}`);
    }
  }
}