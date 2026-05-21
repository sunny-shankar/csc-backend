'use strict';

/**
 * Migration runner script.
 * Usage: node scripts/migrate.js [up|down|undo:all]
 *
 * Prefer using the npm scripts:
 *   npm run db:migrate
 *   npm run db:migrate:undo
 *   npm run db:migrate:undo:all
 */

const { execSync } = require('child_process');

const command = process.argv[2] || 'up';

const commandMap = {
  up: 'npx sequelize-cli db:migrate',
  down: 'npx sequelize-cli db:migrate:undo',
  'undo:all': 'npx sequelize-cli db:migrate:undo:all',
};

const cli = commandMap[command];

if (!cli) {
  console.error(`Unknown command: ${command}`);
  console.error(`Valid commands: ${Object.keys(commandMap).join(', ')}`);
  process.exit(1);
}

console.log(`Running: ${cli}`);

try {
  execSync(cli, { stdio: 'inherit' });
} catch (err) {
  console.error('Migration failed:', err.message);
  process.exit(1);
}
