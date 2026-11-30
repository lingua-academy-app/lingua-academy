// Create the first owner (or reset an owner's password) for the owner dashboard.
// Usage:  OWNER_PASSWORD='long password' node tools/create-owner.mjs owner@example.com
// If OWNER_PASSWORD is not set, the password is read from the terminal (typed text is visible: prefer the env var in a private shell).
import { DatabaseSync } from 'node:sqlite'; import path from 'node:path'; import readline from 'node:readline/promises';
import { initOwnerSchema, createOwner } from '../server/owner.mjs';
const email = process.argv[2]; if (!email) { console.error('Usage: node tools/create-owner.mjs <email>'); process.exit(2); }
let pw = process.env.OWNER_PASSWORD; if (!pw) { const rl = readline.createInterface({ input: process.stdin, output: process.stdout }); pw = await rl.question('New owner password (10+ characters): '); rl.close(); }
const file = process.env.DB_PATH || path.resolve('data/academy.db'); const db = new DatabaseSync(file);
try { initOwnerSchema(db); } catch (e) { /* learner tables are created by the server on first start; run the server once first */ console.error('Start the learner server once first so the database exists.', e.message); process.exit(1); }
try { const r = createOwner(db, email, pw); console.log(r.created ? 'Owner created: ' : 'Owner password reset: ', email.toLowerCase()); } catch (e) { console.error(e.message); process.exit(1); }
