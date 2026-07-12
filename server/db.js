'use strict';
const path = require('path');
const fs = require('fs');
const Database = require('./sqlite-adapter');
const bcrypt = require('bcryptjs');

const DB_PATH = path.join(__dirname, 'assetflow.db');
const db = new Database(DB_PATH);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

db.exec(`
CREATE TABLE IF NOT EXISTS departments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  head_id INTEGER,
  parent_id INTEGER,
  status TEXT NOT NULL DEFAULT 'active',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  department_id INTEGER,
  role TEXT NOT NULL DEFAULT 'employee',
  status TEXT NOT NULL DEFAULT 'active',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS categories (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  description TEXT,
  custom_fields TEXT DEFAULT '[]',
  status TEXT NOT NULL DEFAULT 'active',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS assets (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  tag TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  category_id INTEGER,
  serial_number TEXT,
  acquisition_date TEXT,
  acquisition_cost REAL DEFAULT 0,
  condition TEXT DEFAULT 'Good',
  location TEXT,
  photo TEXT,
  bookable INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'available',
  department_id INTEGER,
  meta TEXT DEFAULT '{}',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS allocations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  asset_id INTEGER NOT NULL,
  user_id INTEGER,
  department_id INTEGER,
  allocated_by INTEGER,
  allocated_at TEXT NOT NULL DEFAULT (datetime('now')),
  expected_return_date TEXT,
  returned_at TEXT,
  checkin_condition TEXT,
  checkin_notes TEXT,
  status TEXT NOT NULL DEFAULT 'active'
);
CREATE TABLE IF NOT EXISTS transfers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  asset_id INTEGER NOT NULL,
  from_user_id INTEGER,
  to_user_id INTEGER,
  requested_by INTEGER,
  reason TEXT,
  status TEXT NOT NULL DEFAULT 'requested',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  resolved_at TEXT,
  resolved_by INTEGER
);
CREATE TABLE IF NOT EXISTS bookings (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  asset_id INTEGER NOT NULL,
  user_id INTEGER,
  start_time TEXT NOT NULL,
  end_time TEXT NOT NULL,
  purpose TEXT,
  status TEXT NOT NULL DEFAULT 'upcoming',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS maintenance (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  asset_id INTEGER NOT NULL,
  raised_by INTEGER,
  description TEXT,
  priority TEXT NOT NULL DEFAULT 'medium',
  photo TEXT,
  status TEXT NOT NULL DEFAULT 'pending',
  technician TEXT,
  approved_by INTEGER,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  resolved_at TEXT
);
CREATE TABLE IF NOT EXISTS audit_cycles (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  scope_type TEXT,
  scope_value TEXT,
  start_date TEXT,
  end_date TEXT,
  status TEXT NOT NULL DEFAULT 'open',
  created_by INTEGER,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  closed_at TEXT
);
CREATE TABLE IF NOT EXISTS audit_assignments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  cycle_id INTEGER NOT NULL,
  auditor_id INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS audit_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  cycle_id INTEGER NOT NULL,
  asset_id INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  auditor_id INTEGER,
  notes TEXT,
  checked_at TEXT
);
CREATE TABLE IF NOT EXISTS notifications (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  type TEXT,
  message TEXT,
  link TEXT,
  read INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS activity_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER,
  action TEXT,
  entity TEXT,
  entity_id INTEGER,
  detail TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
`);

function seed() {
  const count = db.prepare('SELECT COUNT(*) c FROM users').get().c;
  if (count > 0) return false;

  const hash = (p) => bcrypt.hashSync(p, 10);
  const insDept = db.prepare('INSERT INTO departments (name, parent_id, status) VALUES (?,?,?)');
  const it = db.prepare('INSERT INTO users (name,email,password_hash,department_id,role,status) VALUES (?,?,?,?,?,?)');

  const d1 = insDept.run('Administration', null, 'active').lastInsertRowid;
  const d2 = insDept.run('Information Technology', null, 'active').lastInsertRowid;
  const d3 = insDept.run('Operations', null, 'active').lastInsertRowid;
  const d4 = insDept.run('Facilities', d3, 'active').lastInsertRowid;

  const admin = it.run('Aarav Mehta', 'admin@assetflow.io', hash('admin123'), d1, 'admin', 'active').lastInsertRowid;
  const mgr = it.run('Neha Kapoor', 'manager@assetflow.io', hash('manager123'), d2, 'asset_manager', 'active').lastInsertRowid;
  const head = it.run('Rohan Verma', 'head@assetflow.io', hash('head123'), d3, 'dept_head', 'active').lastInsertRowid;
  const emp = it.run('Priya Nair', 'priya@assetflow.io', hash('employee123'), d2, 'employee', 'active').lastInsertRowid;
  const emp2 = it.run('Raj Malhotra', 'raj@assetflow.io', hash('employee123'), d3, 'employee', 'active').lastInsertRowid;
  const emp3 = it.run('Sara Iqbal', 'sara@assetflow.io', hash('employee123'), d4, 'employee', 'active').lastInsertRowid;

  db.prepare('UPDATE departments SET head_id=? WHERE id=?').run(head, d3);
  db.prepare('UPDATE departments SET head_id=? WHERE id=?').run(mgr, d2);

  const insCat = db.prepare('INSERT INTO categories (name, description, custom_fields) VALUES (?,?,?)');
  const cE = insCat.run('Electronics', 'Laptops, monitors, phones', JSON.stringify(['Warranty Period', 'RAM'])).lastInsertRowid;
  const cF = insCat.run('Furniture', 'Desks, chairs, cabinets', JSON.stringify([])).lastInsertRowid;
  const cV = insCat.run('Vehicles', 'Company cars, vans', JSON.stringify(['Registration No', 'Fuel Type'])).lastInsertRowid;
  const cR = insCat.run('Rooms & Spaces', 'Meeting rooms, labs', JSON.stringify(['Capacity'])).lastInsertRowid;

  const insAsset = db.prepare(`INSERT INTO assets (tag,name,category_id,serial_number,acquisition_date,acquisition_cost,condition,location,bookable,status,department_id,meta) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`);
  let n = 0;
  const tag = () => 'AF-' + String(++n).padStart(4, '0');
  const A = (name, cat, serial, cost, cond, loc, bookable, status, dept, meta) =>
    insAsset.run(tag(), name, cat, serial, '2024-06-15', cost, cond, loc, bookable, status, dept, JSON.stringify(meta || {})).lastInsertRowid;

  const a1 = A('MacBook Pro 14"', cE, 'C02XL0AAJGH5', 2100, 'Good', 'HQ - Floor 3', 0, 'allocated', d2, { 'Warranty Period': '3 years', RAM: '16GB' });
  const a2 = A('Dell UltraSharp Monitor', cE, 'CN0F5R7284', 480, 'Good', 'HQ - Floor 3', 0, 'available', d2, { 'Warranty Period': '2 years' });
  const a3 = A('Ergonomic Chair', cF, 'HM-AER-9921', 950, 'Good', 'HQ - Floor 2', 0, 'available', d1);
  const a4 = A('Toyota Hiace Van', cV, 'MH12AB1234', 28000, 'Fair', 'Depot - Bay 1', 1, 'available', d3, { 'Registration No': 'MH12AB1234', 'Fuel Type': 'Diesel' });
  const a5 = A('Conference Room B2', cR, 'ROOM-B2', 0, 'Good', 'HQ - Floor 1', 1, 'available', d1, { Capacity: '12' });
  const a6 = A('Projector Epson EB', cE, 'X4KP0091', 720, 'Good', 'HQ - Floor 1', 1, 'available', d2, { 'Warranty Period': '1 year' });
  const a7 = A('Standing Desk', cF, 'SD-441', 620, 'Good', 'HQ - Floor 3', 0, 'under_maintenance', d2);
  const a8 = A('iPhone 15', cE, 'DNQXL2AAKL', 999, 'Good', 'HQ - Floor 3', 0, 'available', d2, { 'Warranty Period': '1 year' });
  const a9 = A('Innovation Lab', cR, 'ROOM-LAB', 0, 'Good', 'HQ - Floor 4', 1, 'available', d2, { Capacity: '20' });
  const a10 = A('Company Sedan', cV, 'MH14XY7788', 22000, 'Good', 'Depot - Bay 2', 1, 'available', d3, { 'Registration No': 'MH14XY7788', 'Fuel Type': 'Petrol' });

  const iAlloc = db.prepare(`INSERT INTO allocations (asset_id,user_id,department_id,allocated_by,expected_return_date,status,allocated_at) VALUES (?,?,?,?,?,?,?)`);
  // active allocation of MacBook to Priya, overdue
  iAlloc.run(a1, emp, d2, mgr, dateStr(-3), 'active', dateStr(-30));
  // active allocation of monitor to Raj (not overdue) -> but asset status available, keep consistent: set a2 allocated
  db.prepare('UPDATE assets SET status=? WHERE id=?').run('allocated', a2);
  iAlloc.run(a2, emp2, d3, mgr, dateStr(20), 'active', dateStr(-5));

  const iMaint = db.prepare(`INSERT INTO maintenance (asset_id,raised_by,description,priority,status,technician,approved_by,created_at) VALUES (?,?,?,?,?,?,?,?)`);
  iMaint.run(a7, emp, 'Desk motor stopped responding when adjusting height.', 'high', 'in_progress', 'Vikram (FieldTech)', mgr, dateStr(-2));
  iMaint.run(a6, emp2, 'Projector bulb flickers intermittently.', 'medium', 'pending', null, null, dateStr(-1));

  const iBook = db.prepare(`INSERT INTO bookings (asset_id,user_id,start_time,end_time,purpose,status) VALUES (?,?,?,?,?,?)`);
  iBook.run(a5, head, todayAt(9), todayAt(10), 'Sprint planning', 'upcoming');
  iBook.run(a5, emp, todayAt(14), todayAt(15, 30), 'Client demo', 'upcoming');
  iBook.run(a9, mgr, todayAt(11), todayAt(12), 'Design review', 'upcoming');

  const iCycle = db.prepare(`INSERT INTO audit_cycles (name,scope_type,scope_value,start_date,end_date,status,created_by) VALUES (?,?,?,?,?,?,?)`);
  const cyc = iCycle.run('Q3 IT Audit', 'department', String(d2), dateStr(-1), dateStr(7), 'open', admin).lastInsertRowid;
  db.prepare('INSERT INTO audit_assignments (cycle_id,auditor_id) VALUES (?,?)').run(cyc, mgr);
  const scopeAssets = db.prepare('SELECT id FROM assets WHERE department_id=?').all(d2);
  const iItem = db.prepare('INSERT INTO audit_items (cycle_id,asset_id,status) VALUES (?,?,?)');
  scopeAssets.forEach(r => iItem.run(cyc, r.id, 'pending'));

  const iNote = db.prepare('INSERT INTO notifications (user_id,type,message,link) VALUES (?,?,?,?)');
  iNote.run(emp, 'allocation', 'MacBook Pro 14" (AF-0001) was assigned to you.', '/allocation');
  iNote.run(emp, 'overdue', 'Your return for MacBook Pro 14" (AF-0001) is overdue.', '/allocation');
  iNote.run(mgr, 'maintenance', 'New maintenance request pending approval for Projector Epson EB.', '/maintenance');
  iNote.run(head, 'booking', 'Booking confirmed: Conference Room B2, today 09:00–10:00.', '/booking');

  const iLog = db.prepare('INSERT INTO activity_logs (user_id,action,entity,entity_id,detail) VALUES (?,?,?,?,?)');
  iLog.run(admin, 'seeded', 'system', null, 'Initial organization data created.');
  iLog.run(mgr, 'allocated', 'asset', a1, 'Allocated MacBook Pro 14" to Priya Nair.');
  iLog.run(mgr, 'registered', 'asset', a8, 'Registered iPhone 15.');

  return true;
}

function dateStr(offsetDays) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return d.toISOString().slice(0, 19).replace('T', ' ');
}
function todayAt(h, m = 0) {
  const d = new Date();
  d.setHours(h, m, 0, 0);
  return d.toISOString().slice(0, 19).replace('T', ' ');
}

if (require.main === module && process.argv.includes('--seed')) {
  const done = seed();
  console.log(done ? 'Seeded database.' : 'Database already has data; skipped seeding.');
  process.exit(0);
}

module.exports = { db, seed };
