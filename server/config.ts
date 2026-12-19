import dotenv from 'dotenv';

dotenv.config();

export const config = {
  port: Number(process.env.PORT || 3000),
  nodeEnv: process.env.NODE_ENV || 'development',
  appUrl: process.env.APP_URL || 'http://localhost:3000',
  groqApiKey: process.env.GROQ_API_KEY?.trim() || '',
  groqModel: process.env.GROQ_MODEL?.trim() || 'llama-3.3-70b-versatile',
  geminiApiKey: process.env.GEMINI_API_KEY?.trim() || '',
  hindsightApiKey: process.env.HINDSIGHT_API_KEY?.trim() || '',
  hindsightApiUrl: (process.env.HINDSIGHT_API_URL?.trim() || 'https://api.hindsight.vectorize.io').replace(/\/$/, ''),
  clerkPublishableKey:
    process.env.CLERK_PUBLISHABLE_KEY?.trim() || process.env.VITE_CLERK_PUBLISHABLE_KEY?.trim() || '',
  clerkSecretKey: process.env.CLERK_SECRET_KEY?.trim() || '',
  databaseUrl: process.env.DATABASE_URL?.trim() || '',
};

export function getIntegrationStatus() {
  return {
    groqConfigured: Boolean(config.groqApiKey),
    hindsightConfigured: Boolean(config.hindsightApiKey),
    clerkConfigured: Boolean(config.clerkSecretKey && config.clerkPublishableKey),
    geminiConfigured: Boolean(config.geminiApiKey),
  };
}
