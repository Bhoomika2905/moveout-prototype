import mongoose from 'mongoose';
import { config } from './config.js';
import { createApp } from './app.js';
import { aiEnabled } from './lib/ai.js';

await mongoose.connect(config.mongoUri);
console.log(`[db] connected to ${config.mongoUri.replace(/\/\/[^@]*@/, '//***@')}`);
createApp().listen(config.port, () => {
  console.log(`[api] MoveOut API on http://localhost:${config.port}`);
  console.log(`[api] AI ${aiEnabled ? 'on' : 'off (set ANTHROPIC_API_KEY in server/.env)'}`);
});
