console.log('[TEST] Node started');

const Database = require('better-sqlite3');
console.log('[TEST] SQLite module loaded');

const db = new Database(':memory:');
console.log('[TEST] Database opened');

console.log(db.prepare('SELECT 1 AS result').get());

db.close();
console.log('[TEST] SQLite test completed');
