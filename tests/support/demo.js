// `npm run demo`: the built site with its admin panel on a throwaway database.
// Nothing here can reach a real database, and everything is gone on exit.
import { startMemoryDatabase } from './memory-db.js';

const mongo = await startMemoryDatabase('su_portfolio_demo_dev');
process.env.PORT ||= '5060';
const { default: mongoose } = await import('mongoose');
const { connectToDatabase } = await import('../../server/db.js');
const { installStarter } = await import('../../server/lib/content.js');
const { hashPassword } = await import('../../server/lib/password.js');
const { Admin, allModels } = await import('../../server/models/index.js');

const demo = { email: 'demo@example.com', password: 'demo password only' };
await connectToDatabase();
for (const model of allModels) await model.createIndexes();
if (!process.argv.includes('--empty')) await installStarter();
await Admin.create({ email: demo.email, name: 'Demo', passwordHash: await hashPassword(demo.password) });
await import('../../server/index.js');
console.log(`[demo] Admin: http://localhost:${process.env.PORT}/admin/login  ${demo.email} / ${demo.password}`);

process.once('exit', () => {
  mongoose.disconnect();
  mongo.stop();
});
