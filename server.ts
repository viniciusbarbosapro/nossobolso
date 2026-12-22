import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import { z } from 'zod';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

const AllowedMimeTypes = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/heic',
  'image/heif',
  'application/pdf',
] as const;

const ReceiptRequestSchema = z.object({
  base64Data: z.string().min(10).max(16_000_000),
  mimeType: z.enum(AllowedMimeTypes),
  fileName: z.string().max(180).optional(),
});

const EXPENSE_CATEGORY_LIST = [
  'Moradia',
  'Mercado',
  'Alimentação',
  'Transporte',
  'Saúde',
  'Lazer',
  'Contas',
  'Educação',
  'Compras',
  'Pets',
  'Assinaturas',
  'Viagem',
  'Outros',
];

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '15mb' }));

  app.post('/api/receipt/extract', async (req, res) => {
    try {
      if (!process.env.GEMINI_API_KEY) {
        return res.status(503).json({
          error: 'Chave GEMINI_API_KEY não configurada no servidor.',
        });
      }

      const parsed = ReceiptRequestSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({
          error: 'Arquivo inválido. Envie uma imagem (JPG, PNG, WEBP) ou PDF de até 10 MB.',
        });
      }

      const { base64Data, mimeType } = parsed.data;
      const contentType = mimeType === 'application/pdf' ? 'document' : 'image';

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        store: false,
        system_instruction:
          'Você é um assistente de leitura de notas fiscais, cupons fiscais e comprovantes brasileiros (NFC-e, SAT, Pix, cartão, boletos). ' +
          'Extraia com precisão o nome do estabelecimento/recebedor, o valor total pago (em número decimal positivo, sem R$), a data no formato YYYY-MM-DD, ' +
          `a categoria mais adequada entre: ${EXPENSE_CATEGORY_LIST.join(', ')}, e um resumo curto em português (máximo 80 caracteres). ` +
          'Se não encontrar data explícita, use a data de hoje.',
        input: [
          {
            type: contentType,
            mime_type: mimeType,
            data: base64Data,
          },
          {
            type: 'text',
            text: 'Analise este comprovante/nota fiscal e retorne exclusivamente o JSON estruturado solicitado.',
          },
        ],
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              merchant: { type: 'string', description: 'Nome do estabelecimento ou recebedor.' },
              totalAmount: { type: 'number', description: 'Valor total pago em reais (ex: 124.90).' },
              date: { type: 'string', description: 'Data no formato YYYY-MM-DD.' },
              category: { type: 'string', description: 'Uma das categorias sugeridas.' },
              summary: { type: 'string', description: 'Descrição curta da compra ou pagamento.' },
            },
            required: ['merchant', 'totalAmount', 'date', 'category', 'summary'],
          },
        },
      });

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        return res.status(502).json({
          error: 'Não foi possível extrair os dados do comprovante. Tente uma foto mais nítida.',
        });
      }

      const data = JSON.parse(rawText);
      const validCategory = EXPENSE_CATEGORY_LIST.includes(data.category) ? data.category : 'Outros';
      const safeAmount = typeof data.totalAmount === 'number' && Number.isFinite(data.totalAmount)
        ? Math.max(0, Number(data.totalAmount.toFixed(2)))
        : 0;
      const safeDate =
        typeof data.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(data.date)
          ? data.date
          : new Date().toISOString().slice(0, 10);

      return res.json({
        merchant: String(data.merchant || 'Comprovante').slice(0, 120),
        totalAmount: safeAmount,
        date: safeDate,
        category: validCategory,
        summary: String(data.summary || data.merchant || 'Compra').slice(0, 160),
      });
    } catch (error) {
      console.error('Receipt extract error:', error);
      const message = error instanceof Error ? error.message : 'Erro interno ao processar comprovante.';
      return res.status(500).json({ error: message });
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`NossoBolso server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
