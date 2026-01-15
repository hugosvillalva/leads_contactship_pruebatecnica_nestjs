import { Injectable, Logger } from '@nestjs/common';
import Groq from 'groq-sdk';
import { Lead } from '../leads/entities/lead.entity';

interface AiResponse {
  summary: string;
  next_action: string;
}

@Injectable()
export class AiService {
  private readonly logger = new Logger(AiService.name);
  private readonly groq: Groq;

  constructor() {
    const apiKey = process.env.GROQ_API_KEY;
    if (!apiKey) {
      throw new Error('GROQ_API_KEY no está definido en .env');
    }

    this.groq = new Groq({ apiKey });
    this.logger.log('✅ Groq inicializado correctamente');
  }

  // Genera resumen + próxima acción con Groq
  async generateSummary(lead: Lead): Promise<AiResponse> {
    try {
      const prompt = this.buildPrompt(lead);

      const completion = await this.groq.chat.completions.create({
        model: 'llama-3.1-8b-instant', // opciones: llama-3.1-70b-versatile, mixtral-8x7b-32768
        temperature: 0.2,
        max_tokens: 256,
        messages: [
          {
            role: 'system',
            content:
              'Responde únicamente con JSON válido. Usa exactamente las claves: summary y next_action.',
          },
          { role: 'user', content: prompt },
        ],
      });

      const responseText = completion.choices[0]?.message?.content ?? '';
      const parsed = this.parseResponse(responseText);

      return parsed;
    } catch (error: any) {
      this.logger.error(`Error generando resumen con Groq: ${error.message}`, error?.stack);
      throw new Error(`Fallo generación de resumen con Groq: ${error.message}`);
    }
  }

  private buildPrompt(lead: Lead): string {
    return `
Analiza este lead y devuelve SOLO JSON con las claves "summary" y "next_action".

Lead:
- Email: ${lead.email}
- Nombre: ${lead.firstName} ${lead.lastName}
- Género: ${lead.gender || 'No especificado'}
- Teléfono: ${lead.phone || 'No especificado'}
- Ciudad: ${lead.city || 'No especificado'}
- País: ${lead.country || 'No especificado'}
- Fuente: ${lead.source}

Reglas:
- "summary": máximo 150 caracteres, claro y específico.
- "next_action": una acción concreta y accionable para ventas.
- No agregues texto fuera del JSON.
Ejemplo:
{"summary":"...", "next_action":"..."}
`;
  }

  private parseResponse(responseText: string): AiResponse {
    const match = responseText.trim().match(/\{[\s\S]*\}/);
    if (!match) throw new Error('No se encontró JSON en la respuesta de Groq');

    const json = JSON.parse(match[0]);

    if (typeof json.summary !== 'string' || typeof json.next_action !== 'string') {
      throw new Error('Formato inválido: faltan summary o next_action');
    }

    return {
      summary: json.summary.slice(0, 500),
      next_action: json.next_action.slice(0, 500),
    };
  }
}
