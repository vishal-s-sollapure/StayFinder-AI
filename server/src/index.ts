import { createApp } from './app';
import { getDatabaseStatus, isGeminiConfigured } from './config/database';
import { env } from './config/env';

const app = createApp();

app.listen(env.port, () => {
  const db = getDatabaseStatus();
  console.log(
    `[StayFinder API] Listening on http://localhost:${env.port} (${env.nodeEnv})`
  );
  console.log(
    `[StayFinder API] Allowed CORS origins: ${env.clientOrigins.join(', ')}`
  );
  console.log(
    `[StayFinder API] Database mode: ${db.mode} | Gemini configured: ${isGeminiConfigured()}`
  );
});
