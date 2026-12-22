import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Ajuste o caminho relativo conforme onde está o seu .env (ex.: '../../.env' se estiver em backend/server/.env)
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const requiredEnvVars = ['MONGODB_URI', 'AI_API_KEY'];

for (const key of requiredEnvVars) {
  if (!process.env[key]) {
    throw new Error(`Variável de ambiente obrigatória ausente: ${key}`);
  }
}

export const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  mongoUri: process.env.MONGODB_URI,
  aiApiKey: process.env.AI_API_KEY,
  aiApiKeys: [...new Set([
    process.env.AI_API_KEY,
    process.env.AI_API_KEY2,
    process.env.AI_API_KEY3,
  ].filter(Boolean))],
  aiBaseUrl: (process.env.AI_BASE_URL || 'https://api.groq.com/openai/v1').replace(/\/+$/, ''),
  aiModel: process.env.AI_MODEL || 'llama-3.3-70b-versatile',
  aiTimeoutMs: Number(process.env.AI_TIMEOUT_MS) || 60000,
};