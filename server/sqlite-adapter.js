'use strict';
/*
 * Thin adapter that exposes Node's built-in `node:sqlite` module through the
 * same small API surface this project used from `better-sqlite3`.
 *
 * Why: `better-sqlite3` is a native addon that needs a prebuilt binary or a C++
 * toolchain (Visual Studio) to compile. Node 22.5+ / 24 ship SQLite built in, so
 * we use that instead — zero native builds, nothing extra to install.
 */
const { DatabaseSync } = require('node:sqlite');

// better-sqlite3 accepts either positional args (.run(a, b, c)) or a single
// object of named params (.run({ status: 'x' })). node:sqlite is the same, so we
// just pass the args straight through, unwrapping a lone params object.
function normalizeArgs(args) {
  if (args.length === 1 && args[0] !== null && typeof args[0] === 'object' && !Array.isArray(args[0])) {
    return [args[0]];
  }
  return args;
}

class Statement {
  constructor(stmt) { this._stmt = stmt; }
  run(...args) {
    const info = this._stmt.run(...normalizeArgs(args));
    return {
      // better-sqlite3 returns a Number; node:sqlite returns a BigInt.
      lastInsertRowid: typeof info.lastInsertRowid === 'bigint' ? Number(info.lastInsertRowid) : info.lastInsertRowid,
      changes: typeof info.changes === 'bigint' ? Number(info.changes) : info.changes,
    };
  }
  get(...args) { return this._stmt.get(...normalizeArgs(args)); }
  all(...args) { return this._stmt.all(...normalizeArgs(args)); }
}

class Database {
  constructor(filename) { this._db = new DatabaseSync(filename); }
  // better-sqlite3 has db.pragma('foo = bar'); node:sqlite uses plain SQL.
  pragma(source) { return this._db.exec(`PRAGMA ${source}`); }
  exec(source) { return this._db.exec(source); }
  prepare(source) { return new Statement(this._db.prepare(source)); }
  close() { return this._db.close(); }
}

module.exports = Database;
