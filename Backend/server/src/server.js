import app from './app.js';
import { connectDB } from './config/db.js';
import { env } from './config/env.js';

try {
  await connectDB();
  app.listen(env.port, () => console.log(`ResumeMatch AI API listening on port ${env.port}.`));
} catch (error) {
  console.error('Unable to start the API:', error.message);
  process.exitCode = 1;
}
