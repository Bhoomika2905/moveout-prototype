import mongoose from 'mongoose';
import { config } from './config.js';
import { createApp } from './app.js';
import { aiEnabled } from './lib/ai.js';

await mongoose.connect(config.mongoUri, { dbName: config.mongoDb });
// Never log the password or query options of the connection string.
const where = config.mongoUri.replace(/\/\/[^@]*@/, '//***@').replace(/\?.*$/, '');
console.log(`[db] connected to ${where} (database "${config.mongoDb}")`);
createApp().listen(config.port, () => {
  console.log(`[api] MoveOut API on http://localhost:${config.port}`);
  console.log(`[api] AI ${aiEnabled ? `on (${config.geminiModel})` : 'off (set GEMINI_API_KEY in server/.env)'}`);
});
