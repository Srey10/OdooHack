'use strict';
const express = require('express');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const { db, seed } = require('./db');

const app = express();
const PORT = process.env.PORT || 4000;
const SECRET = process.env.JWT_SECRET || 'assetflow-dev-secret-change-in-prod';

app.use(cors());
app.use(express.json({ limit: '8mb' }));

seed(); // seed on first run if empty

/* ------------------------------- helpers ------------------------------- */
const now = () => new Date().toISOString().slice(0, 19).replace('T', ' ');
const sign = (u) => jwt.sign({ id: u.id, role: u.role, name: u.name }, SECRET, { expiresIn: '7d' });

function log(userId, action, entity, entityId, detail) {
  db.prepare('INSERT INTO activity_logs (user_id,action,entity,entity_id,detail) VALUES (?,?,?,?,?)')
    .run(userId, action, entity, entityId ?? null, detail || '');
}
function notify(userId, type, message, link) {
  if (!userId) return;
  db.prepare('INSERT INTO notifications (user_id,type,message,link) VALUES (?,?,?,?)')
    .run(userId, type, message, link || null);
}
function publicUser(u) {
  if (!u) return null;
  const { password_hash, ...rest } = u;
  return rest;
}

function auth(req, res, next) {
  const h = req.headers.authorization || '';
  const token = h.startsWith('Bearer ') ? h.slice(7) : null;
  if (!token) return res.status(401).json({ error: 'Authentication required.' });
  try {
    const payload = jwt.verify(token, SECRET);
    const user = db.prepare('SELECT * FROM users WHERE id=?').get(payload.id);
    if (!user || user.status !== 'active') return res.status(401).json({ error: 'Invalid or inactive account.' });
    req.user = user;
    next();
  } catch {
    return res.status(401).json({ error: 'Session expired. Please log in again.' });
  }
}
const requireRole = (...roles) => (req, res, next) =>
  roles.includes(req.user.role) ? next() : res.status(403).json({ error: 'You do not have permission for this action.' });

const isOverdue = (a) => a.status === 'active' && a.expected_return_date && a.expected_return_date < now();

/* ------------------------------- auth ------------------------------- */
app.post('/api/auth/signup', (req, res) => {
  const { name, email, password } = req.body || {};
  if (!name || !email || !password) return res.status(400).json({ error: 'Name, email and password are required.' });
  if (String(password).length < 6) return res.status(400).json({ error: 'Password must be at least 6 characters.' });
  const exists = db.prepare('SELECT 1 FROM users WHERE email=?').get(email.toLowerCase());
  if (exists) return res.status(409).json({ error: 'An account with this email already exists.' });
  const info = db.prepare('INSERT INTO users (name,email,password_hash,role,status) VALUES (?,?,?,?,?)')
    .run(name.trim(), email.toLowerCase(), bcrypt.hashSync(password, 10), 'employee', 'active');
  const user = db.prepare('SELECT * FROM users WHERE id=?').get(info.lastInsertRowid);
  log(user.id, 'signup', 'user', user.id, 'Employee account created.');
  res.json({ token: sign(user), user: publicUser(user) });
});

app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body || {};
  const user = db.prepare('SELECT * FROM users WHERE email=?').get((email || '').toLowerCase());
  if (!user || !bcrypt.compareSync(password || '', user.password_hash))
    return res.status(401).json({ error: 'Incorrect email or password.' });
  if (user.status !== 'active') return res.status(403).json({ error: 'This account is inactive. Contact your administrator.' });
  res.json({ token: sign(user), user: publicUser(user) });
});

app.post('/api/auth/forgot', (req, res) => {
  const { email } = req.body || {};
  const user = db.prepare('SELECT id FROM users WHERE email=?').get((email || '').toLowerCase());
  // Always respond success to avoid account enumeration.
  if (user) log(user.id, 'password_reset_requested', 'user', user.id, 'Reset link requested.');
  res.json({ message: 'If an account exists for that email, a reset link has been sent.' });
});

app.get('/api/auth/me', auth, (req, res) => res.json({ user: publicUser(req.user) }));

/* ------------------------------- departments ------------------------------- */
app.get('/api/departments', auth, (req, res) => {
  const rows = db.prepare(`
    SELECT d.*, u.name AS head_name, p.name AS parent_name,
      (SELECT COUNT(*) FROM users WHERE department_id=d.id) AS member_count,
      (SELECT COUNT(*) FROM assets WHERE department_id=d.id) AS asset_count
    FROM departments d LEFT JOIN users u ON u.id=d.head_id LEFT JOIN departments p ON p.id=d.parent_id
    ORDER BY d.name`).all();
  res.json(rows);
});
app.post('/api/departments', auth, requireRole('admin'), (req, res) => {
  const { name, head_id, parent_id, status } = req.body || {};
  if (!name) return res.status(400).json({ error: 'Department name is required.' });
  const info = db.prepare('INSERT INTO departments (name,head_id,parent_id,status) VALUES (?,?,?,?)')
    .run(name, head_id || null, parent_id || null, status || 'active');
  if (head_id) db.prepare("UPDATE users SET role='dept_head' WHERE id=? AND role='employee'").run(head_id);
  log(req.user.id, 'created', 'department', info.lastInsertRowid, `Created department ${name}.`);
  res.json(db.prepare('SELECT * FROM departments WHERE id=?').get(info.lastInsertRowid));
});
app.put('/api/departments/:id', auth, requireRole('admin'), (req, res) => {
  const { name, head_id, parent_id, status } = req.body || {};
  const d = db.prepare('SELECT * FROM departments WHERE id=?').get(req.params.id);
  if (!d) return res.status(404).json({ error: 'Department not found.' });
  db.prepare('UPDATE departments SET name=?,head_id=?,parent_id=?,status=? WHERE id=?')
    .run(name ?? d.name, head_id ?? d.head_id, parent_id ?? d.parent_id, status ?? d.status, d.id);
  if (head_id) db.prepare("UPDATE users SET role='dept_head' WHERE id=? AND role='employee'").run(head_id);
  log(req.user.id, 'updated', 'department', d.id, `Updated department ${name ?? d.name}.`);
  res.json(db.prepare('SELECT * FROM departments WHERE id=?').get(d.id));
});

/* ------------------------------- categories ------------------------------- */
app.get('/api/categories', auth, (req, res) => {
  const rows = db.prepare(`SELECT c.*, (SELECT COUNT(*) FROM assets WHERE category_id=c.id) AS asset_count FROM categories c ORDER BY c.name`).all();
  res.json(rows.map(r => ({ ...r, custom_fields: JSON.parse(r.custom_fields || '[]') })));
});
app.post('/api/categories', auth, requireRole('admin'), (req, res) => {
  const { name, description, custom_fields, status } = req.body || {};
  if (!name) return res.status(400).json({ error: 'Category name is required.' });
  const info = db.prepare('INSERT INTO categories (name,description,custom_fields,status) VALUES (?,?,?,?)')
    .run(name, description || '', JSON.stringify(custom_fields || []), status || 'active');
  log(req.user.id, 'created', 'category', info.lastInsertRowid, `Created category ${name}.`);
  res.json(db.prepare('SELECT * FROM categories WHERE id=?').get(info.lastInsertRowid));
});
app.put('/api/categories/:id', auth, requireRole('admin'), (req, res) => {
  const { name, description, custom_fields, status } = req.body || {};
  const c = db.prepare('SELECT * FROM categories WHERE id=?').get(req.params.id);
  if (!c) return res.status(404).json({ error: 'Category not found.' });
  db.prepare('UPDATE categories SET name=?,description=?,custom_fields=?,status=? WHERE id=?')
    .run(name ?? c.name, description ?? c.description,
      custom_fields ? JSON.stringify(custom_fields) : c.custom_fields, status ?? c.status, c.id);
  log(req.user.id, 'updated', 'category', c.id, `Updated category ${name ?? c.name}.`);
  res.json(db.prepare('SELECT * FROM categories WHERE id=?').get(c.id));
});

/* ------------------------------- users / directory ------------------------------- */
app.get('/api/users', auth, (req, res) => {
  const rows = db.prepare(`SELECT u.*, d.name AS department_name FROM users u LEFT JOIN departments d ON d.id=u.department_id ORDER BY u.name`).all();
  res.json(rows.map(publicUser));
});
app.put('/api/users/:id', auth, requireRole('admin'), (req, res) => {
  const { role, status, department_id, name } = req.body || {};
  const u = db.prepare('SELECT * FROM users WHERE id=?').get(req.params.id);
  if (!u) return res.status(404).json({ error: 'Employee not found.' });
  const valid = ['admin', 'asset_manager', 'dept_head', 'employee'];
  if (role && !valid.includes(role)) return res.status(400).json({ error: 'Invalid role.' });
  db.prepare('UPDATE users SET role=?,status=?,department_id=?,name=? WHERE id=?')
    .run(role ?? u.role, status ?? u.status, department_id ?? u.department_id, name ?? u.name, u.id);
  if (role && role !== u.role) {
    log(req.user.id, 'role_changed', 'user', u.id, `${u.name} promoted to ${role.replace('_', ' ')}.`);
    notify(u.id, 'role', `Your role was updated to ${role.replace('_', ' ')}.`, '/dashboard');
  }
  res.json(publicUser(db.prepare('SELECT * FROM users WHERE id=?').get(u.id)));
});

/* ------------------------------- assets ------------------------------- */
function nextTag() {
  const row = db.prepare(`SELECT tag FROM assets WHERE tag LIKE 'AF-%' ORDER BY id DESC LIMIT 1`).get();
  const n = row ? parseInt(row.tag.split('-')[1], 10) + 1 : 1;
  return 'AF-' + String(n).padStart(4, '0');
}
function assetView(a) {
  return { ...a, meta: JSON.parse(a.meta || '{}'), overdue: false };
}
app.get('/api/assets', auth, (req, res) => {
  const { q, status, category_id, department_id, bookable } = req.query;
  let sql = `SELECT a.*, c.name AS category_name, d.name AS department_name,
      al.user_id AS holder_id, hu.name AS holder_name, al.expected_return_date
    FROM assets a
    LEFT JOIN categories c ON c.id=a.category_id
    LEFT JOIN departments d ON d.id=a.department_id
    LEFT JOIN allocations al ON al.asset_id=a.id AND al.status='active'
    LEFT JOIN users hu ON hu.id=al.user_id WHERE 1=1`;
  const p = [];
  if (status) { sql += ' AND a.status=?'; p.push(status); }
  if (category_id) { sql += ' AND a.category_id=?'; p.push(category_id); }
  if (department_id) { sql += ' AND a.department_id=?'; p.push(department_id); }
  if (bookable) { sql += ' AND a.bookable=?'; p.push(bookable === 'true' ? 1 : 0); }
  if (q) { sql += ' AND (a.name LIKE ? OR a.tag LIKE ? OR a.serial_number LIKE ? OR a.location LIKE ?)'; const t = `%${q}%`; p.push(t, t, t, t); }
  sql += ' ORDER BY a.id DESC';
  const rows = db.prepare(sql).all(...p).map(a => ({ ...assetView(a), overdue: !!(a.expected_return_date && a.expected_return_date < now()) }));
  res.json(rows);
});
app.get('/api/assets/:id', auth, (req, res) => {
  const a = db.prepare(`SELECT a.*, c.name AS category_name, d.name AS department_name FROM assets a
    LEFT JOIN categories c ON c.id=a.category_id LEFT JOIN departments d ON d.id=a.department_id WHERE a.id=?`).get(req.params.id);
  if (!a) return res.status(404).json({ error: 'Asset not found.' });
  const allocations = db.prepare(`SELECT al.*, u.name AS user_name, b.name AS allocated_by_name FROM allocations al
    LEFT JOIN users u ON u.id=al.user_id LEFT JOIN users b ON b.id=al.allocated_by WHERE al.asset_id=? ORDER BY al.id DESC`).all(a.id);
  const maintenance = db.prepare(`SELECT m.*, u.name AS raised_by_name FROM maintenance m LEFT JOIN users u ON u.id=m.raised_by WHERE m.asset_id=? ORDER BY m.id DESC`).all(a.id);
  res.json({ ...assetView(a), allocations, maintenance });
});
app.post('/api/assets', auth, requireRole('asset_manager', 'admin'), (req, res) => {
  const b = req.body || {};
  if (!b.name) return res.status(400).json({ error: 'Asset name is required.' });
  const tag = nextTag();
  const info = db.prepare(`INSERT INTO assets (tag,name,category_id,serial_number,acquisition_date,acquisition_cost,condition,location,photo,bookable,status,department_id,meta)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(
    tag, b.name, b.category_id || null, b.serial_number || '', b.acquisition_date || null,
    b.acquisition_cost || 0, b.condition || 'Good', b.location || '', b.photo || null,
    b.bookable ? 1 : 0, 'available', b.department_id || null, JSON.stringify(b.meta || {}));
  log(req.user.id, 'registered', 'asset', info.lastInsertRowid, `Registered ${b.name} (${tag}).`);
  res.json(assetView(db.prepare('SELECT * FROM assets WHERE id=?').get(info.lastInsertRowid)));
});
app.put('/api/assets/:id', auth, requireRole('asset_manager', 'admin'), (req, res) => {
  const a = db.prepare('SELECT * FROM assets WHERE id=?').get(req.params.id);
  if (!a) return res.status(404).json({ error: 'Asset not found.' });
  const b = req.body || {};
  db.prepare(`UPDATE assets SET name=?,category_id=?,serial_number=?,acquisition_date=?,acquisition_cost=?,condition=?,location=?,photo=?,bookable=?,status=?,department_id=?,meta=? WHERE id=?`)
    .run(b.name ?? a.name, b.category_id ?? a.category_id, b.serial_number ?? a.serial_number, b.acquisition_date ?? a.acquisition_date,
      b.acquisition_cost ?? a.acquisition_cost, b.condition ?? a.condition, b.location ?? a.location, b.photo ?? a.photo,
      b.bookable != null ? (b.bookable ? 1 : 0) : a.bookable, b.status ?? a.status, b.department_id ?? a.department_id,
      b.meta ? JSON.stringify(b.meta) : a.meta, a.id);
  log(req.user.id, 'updated', 'asset', a.id, `Updated ${a.name} (${a.tag}).`);
  res.json(assetView(db.prepare('SELECT * FROM assets WHERE id=?').get(a.id)));
});

/* ------------------------------- allocations & transfers ------------------------------- */
app.get('/api/allocations', auth, (req, res) => {
  const rows = db.prepare(`SELECT al.*, a.name AS asset_name, a.tag, u.name AS user_name, d.name AS department_name, b.name AS allocated_by_name
    FROM allocations al LEFT JOIN assets a ON a.id=al.asset_id LEFT JOIN users u ON u.id=al.user_id
    LEFT JOIN departments d ON d.id=al.department_id LEFT JOIN users b ON b.id=al.allocated_by ORDER BY al.id DESC`).all();
  res.json(rows.map(r => ({ ...r, overdue: isOverdue(r) })));
});
app.post('/api/allocations', auth, requireRole('asset_manager', 'admin', 'dept_head'), (req, res) => {
  const { asset_id, user_id, department_id, expected_return_date } = req.body || {};
  const asset = db.prepare('SELECT * FROM assets WHERE id=?').get(asset_id);
  if (!asset) return res.status(404).json({ error: 'Asset not found.' });
  const active = db.prepare(`SELECT al.*, u.name AS holder_name FROM allocations al LEFT JOIN users u ON u.id=al.user_id WHERE al.asset_id=? AND al.status='active'`).get(asset_id);
  if (active) return res.status(409).json({ error: `This asset is currently held by ${active.holder_name || 'another user'}. Raise a transfer request instead.`, conflict: true, holder: active.holder_name, holder_id: active.user_id });
  if (['retired', 'disposed', 'lost'].includes(asset.status)) return res.status(400).json({ error: `Cannot allocate an asset that is ${asset.status}.` });
  const info = db.prepare(`INSERT INTO allocations (asset_id,user_id,department_id,allocated_by,expected_return_date,status) VALUES (?,?,?,?,?,'active')`)
    .run(asset_id, user_id || null, department_id || null, req.user.id, expected_return_date || null);
  db.prepare("UPDATE assets SET status='allocated' WHERE id=?").run(asset_id);
  log(req.user.id, 'allocated', 'asset', asset_id, `Allocated ${asset.name} (${asset.tag}).`);
  notify(user_id, 'allocation', `${asset.name} (${asset.tag}) was assigned to you.`, '/allocation');
  res.json(db.prepare('SELECT * FROM allocations WHERE id=?').get(info.lastInsertRowid));
});
app.post('/api/allocations/:id/return', auth, (req, res) => {
  const al = db.prepare('SELECT * FROM allocations WHERE id=?').get(req.params.id);
  if (!al || al.status !== 'active') return res.status(404).json({ error: 'Active allocation not found.' });
  const asset = db.prepare('SELECT * FROM assets WHERE id=?').get(al.asset_id);
  const { condition, notes } = req.body || {};
  db.prepare("UPDATE allocations SET status='returned', returned_at=?, checkin_condition=?, checkin_notes=? WHERE id=?")
    .run(now(), condition || asset.condition, notes || '', al.id);
  db.prepare('UPDATE assets SET status=?, condition=? WHERE id=?').run('available', condition || asset.condition, asset.id);
  log(req.user.id, 'returned', 'asset', asset.id, `Returned ${asset.name} (${asset.tag}). Condition: ${condition || asset.condition}.`);
  notify(al.user_id, 'return', `Return recorded for ${asset.name} (${asset.tag}).`, '/allocation');
  res.json({ ok: true });
});
app.get('/api/transfers', auth, (req, res) => {
  const rows = db.prepare(`SELECT t.*, a.name AS asset_name, a.tag, f.name AS from_name, tt.name AS to_name, r.name AS requested_by_name
    FROM transfers t LEFT JOIN assets a ON a.id=t.asset_id LEFT JOIN users f ON f.id=t.from_user_id
    LEFT JOIN users tt ON tt.id=t.to_user_id LEFT JOIN users r ON r.id=t.requested_by ORDER BY t.id DESC`).all();
  res.json(rows);
});
app.post('/api/transfers', auth, (req, res) => {
  const { asset_id, to_user_id, reason } = req.body || {};
  const asset = db.prepare('SELECT * FROM assets WHERE id=?').get(asset_id);
  if (!asset) return res.status(404).json({ error: 'Asset not found.' });
  const active = db.prepare(`SELECT * FROM allocations WHERE asset_id=? AND status='active'`).get(asset_id);
  const info = db.prepare(`INSERT INTO transfers (asset_id,from_user_id,to_user_id,requested_by,reason,status) VALUES (?,?,?,?,?,'requested')`)
    .run(asset_id, active ? active.user_id : null, to_user_id || req.user.id, req.user.id, reason || '');
  log(req.user.id, 'transfer_requested', 'asset', asset_id, `Transfer requested for ${asset.name} (${asset.tag}).`);
  const approvers = db.prepare("SELECT id FROM users WHERE role IN ('asset_manager','dept_head') AND status='active'").all();
  approvers.forEach(u => notify(u.id, 'transfer', `Transfer requested for ${asset.name} (${asset.tag}).`, '/allocation'));
  res.json(db.prepare('SELECT * FROM transfers WHERE id=?').get(info.lastInsertRowid));
});
app.post('/api/transfers/:id/resolve', auth, requireRole('asset_manager', 'admin', 'dept_head'), (req, res) => {
  const { decision } = req.body || {}; // 'approved' | 'rejected'
  const t = db.prepare('SELECT * FROM transfers WHERE id=?').get(req.params.id);
  if (!t || t.status !== 'requested') return res.status(404).json({ error: 'Pending transfer not found.' });
  const asset = db.prepare('SELECT * FROM assets WHERE id=?').get(t.asset_id);
  if (decision === 'approved') {
    db.prepare("UPDATE allocations SET status='returned', returned_at=? WHERE asset_id=? AND status='active'").run(now(), t.asset_id);
    db.prepare(`INSERT INTO allocations (asset_id,user_id,allocated_by,status) VALUES (?,?,?,'active')`).run(t.asset_id, t.to_user_id, req.user.id);
    db.prepare("UPDATE assets SET status='allocated' WHERE id=?").run(t.asset_id);
    db.prepare("UPDATE transfers SET status='completed', resolved_at=?, resolved_by=? WHERE id=?").run(now(), req.user.id, t.id);
    log(req.user.id, 'transfer_approved', 'asset', t.asset_id, `Transfer approved for ${asset.name} (${asset.tag}).`);
    notify(t.to_user_id, 'transfer', `Transfer approved: ${asset.name} (${asset.tag}) is now assigned to you.`, '/allocation');
  } else {
    db.prepare("UPDATE transfers SET status='rejected', resolved_at=?, resolved_by=? WHERE id=?").run(now(), req.user.id, t.id);
    log(req.user.id, 'transfer_rejected', 'asset', t.asset_id, `Transfer rejected for ${asset.name} (${asset.tag}).`);
    notify(t.requested_by, 'transfer', `Your transfer request for ${asset.name} (${asset.tag}) was rejected.`, '/allocation');
  }
  res.json({ ok: true });
});

/* ------------------------------- bookings ------------------------------- */
function overlaps(assetId, start, end, exceptId) {
  const rows = db.prepare(`SELECT * FROM bookings WHERE asset_id=? AND status!='cancelled'` + (exceptId ? ' AND id!=?' : '')).all(...(exceptId ? [assetId, exceptId] : [assetId]));
  return rows.find(b => start < b.end_time && end > b.start_time);
}
app.get('/api/bookings', auth, (req, res) => {
  const { asset_id } = req.query;
  let sql = `SELECT b.*, a.name AS asset_name, a.tag, u.name AS user_name FROM bookings b
    LEFT JOIN assets a ON a.id=b.asset_id LEFT JOIN users u ON u.id=b.user_id`;
  const p = [];
  if (asset_id) { sql += ' WHERE b.asset_id=?'; p.push(asset_id); }
  sql += ' ORDER BY b.start_time';
  const rows = db.prepare(sql).all(...p).map(b => ({ ...b, status: computeBookingStatus(b) }));
  res.json(rows);
});
function computeBookingStatus(b) {
  if (b.status === 'cancelled') return 'cancelled';
  const t = now();
  if (b.end_time < t) return 'completed';
  if (b.start_time <= t && b.end_time >= t) return 'ongoing';
  return 'upcoming';
}
app.post('/api/bookings', auth, (req, res) => {
  const { asset_id, start_time, end_time, purpose } = req.body || {};
  if (!asset_id || !start_time || !end_time) return res.status(400).json({ error: 'Resource, start and end time are required.' });
  if (end_time <= start_time) return res.status(400).json({ error: 'End time must be after start time.' });
  const asset = db.prepare('SELECT * FROM assets WHERE id=?').get(asset_id);
  if (!asset) return res.status(404).json({ error: 'Resource not found.' });
  if (!asset.bookable) return res.status(400).json({ error: 'This asset is not marked as a shared/bookable resource.' });
  const clash = overlaps(asset_id, start_time, end_time);
  if (clash) return res.status(409).json({ error: `This slot overlaps an existing booking (${fmt(clash.start_time)}–${fmt(clash.end_time)}). Choose a non-overlapping time.` });
  const info = db.prepare(`INSERT INTO bookings (asset_id,user_id,start_time,end_time,purpose,status) VALUES (?,?,?,?,?,'upcoming')`)
    .run(asset_id, req.user.id, start_time, end_time, purpose || '');
  log(req.user.id, 'booked', 'asset', asset_id, `Booked ${asset.name} (${asset.tag}) ${fmt(start_time)}–${fmt(end_time)}.`);
  notify(req.user.id, 'booking', `Booking confirmed: ${asset.name} (${asset.tag}), ${fmt(start_time)}–${fmt(end_time)}.`, '/booking');
  res.json(db.prepare('SELECT * FROM bookings WHERE id=?').get(info.lastInsertRowid));
});
app.post('/api/bookings/:id/cancel', auth, (req, res) => {
  const b = db.prepare('SELECT * FROM bookings WHERE id=?').get(req.params.id);
  if (!b) return res.status(404).json({ error: 'Booking not found.' });
  db.prepare("UPDATE bookings SET status='cancelled' WHERE id=?").run(b.id);
  log(req.user.id, 'booking_cancelled', 'asset', b.asset_id, `Cancelled booking #${b.id}.`);
  res.json({ ok: true });
});
app.put('/api/bookings/:id', auth, (req, res) => {
  const b = db.prepare('SELECT * FROM bookings WHERE id=?').get(req.params.id);
  if (!b) return res.status(404).json({ error: 'Booking not found.' });
  const { start_time, end_time, purpose } = req.body || {};
  const s = start_time || b.start_time, e = end_time || b.end_time;
  if (e <= s) return res.status(400).json({ error: 'End time must be after start time.' });
  const clash = overlaps(b.asset_id, s, e, b.id);
  if (clash) return res.status(409).json({ error: `Rescheduled slot overlaps an existing booking (${fmt(clash.start_time)}–${fmt(clash.end_time)}).` });
  db.prepare('UPDATE bookings SET start_time=?,end_time=?,purpose=? WHERE id=?').run(s, e, purpose ?? b.purpose, b.id);
  log(req.user.id, 'booking_rescheduled', 'asset', b.asset_id, `Rescheduled booking #${b.id}.`);
  res.json(db.prepare('SELECT * FROM bookings WHERE id=?').get(b.id));
});
const fmt = (s) => (s || '').slice(0, 16).replace('T', ' ');

/* ------------------------------- maintenance ------------------------------- */
app.get('/api/maintenance', auth, (req, res) => {
  const rows = db.prepare(`SELECT m.*, a.name AS asset_name, a.tag, u.name AS raised_by_name, ap.name AS approved_by_name
    FROM maintenance m LEFT JOIN assets a ON a.id=m.asset_id LEFT JOIN users u ON u.id=m.raised_by LEFT JOIN users ap ON ap.id=m.approved_by ORDER BY m.id DESC`).all();
  res.json(rows);
});
app.post('/api/maintenance', auth, (req, res) => {
  const { asset_id, description, priority, photo } = req.body || {};
  const asset = db.prepare('SELECT * FROM assets WHERE id=?').get(asset_id);
  if (!asset) return res.status(404).json({ error: 'Asset not found.' });
  if (!description) return res.status(400).json({ error: 'Please describe the issue.' });
  const info = db.prepare(`INSERT INTO maintenance (asset_id,raised_by,description,priority,photo,status) VALUES (?,?,?,?,?,'pending')`)
    .run(asset_id, req.user.id, description, priority || 'medium', photo || null);
  log(req.user.id, 'maintenance_raised', 'asset', asset_id, `Raised maintenance for ${asset.name} (${asset.tag}).`);
  db.prepare("SELECT id FROM users WHERE role IN ('asset_manager','admin') AND status='active'").all()
    .forEach(u => notify(u.id, 'maintenance', `New maintenance request pending approval for ${asset.name} (${asset.tag}).`, '/maintenance'));
  res.json(db.prepare('SELECT * FROM maintenance WHERE id=?').get(info.lastInsertRowid));
});
app.post('/api/maintenance/:id/transition', auth, requireRole('asset_manager', 'admin'), (req, res) => {
  const { to, technician } = req.body || {};
  const m = db.prepare('SELECT * FROM maintenance WHERE id=?').get(req.params.id);
  if (!m) return res.status(404).json({ error: 'Request not found.' });
  const asset = db.prepare('SELECT * FROM assets WHERE id=?').get(m.asset_id);
  const flow = {
    pending: ['approved', 'rejected'],
    approved: ['technician_assigned'],
    technician_assigned: ['in_progress'],
    in_progress: ['resolved'],
  };
  if (!flow[m.status] || !flow[m.status].includes(to))
    return res.status(400).json({ error: `Cannot move a "${m.status.replace('_', ' ')}" request to "${to.replace('_', ' ')}".` });
  const fields = { status: to };
  if (to === 'approved') { fields.approved_by = req.user.id; db.prepare("UPDATE assets SET status='under_maintenance' WHERE id=?").run(asset.id); }
  if (to === 'technician_assigned') fields.technician = technician || m.technician;
  if (to === 'resolved') { fields.resolved_at = now(); db.prepare("UPDATE assets SET status='available' WHERE id=?").run(asset.id); }
  if (to === 'rejected' && asset.status === 'under_maintenance') db.prepare("UPDATE assets SET status='available' WHERE id=?").run(asset.id);
  db.prepare(`UPDATE maintenance SET status=@status, approved_by=COALESCE(@approved_by,approved_by), technician=COALESCE(@technician,technician), resolved_at=COALESCE(@resolved_at,resolved_at) WHERE id=${m.id}`)
    .run({ status: to, approved_by: fields.approved_by ?? null, technician: fields.technician ?? null, resolved_at: fields.resolved_at ?? null });
  log(req.user.id, 'maintenance_' + to, 'asset', asset.id, `Maintenance ${to.replace('_', ' ')} for ${asset.name} (${asset.tag}).`);
  notify(m.raised_by, 'maintenance', `Your maintenance request for ${asset.name} (${asset.tag}) is now ${to.replace('_', ' ')}.`, '/maintenance');
  res.json(db.prepare('SELECT * FROM maintenance WHERE id=?').get(m.id));
});

/* ------------------------------- audits ------------------------------- */
app.get('/api/audits', auth, (req, res) => {
  const cycles = db.prepare(`SELECT c.*, u.name AS created_by_name,
      (SELECT COUNT(*) FROM audit_items WHERE cycle_id=c.id) AS total,
      (SELECT COUNT(*) FROM audit_items WHERE cycle_id=c.id AND status!='pending') AS checked,
      (SELECT COUNT(*) FROM audit_items WHERE cycle_id=c.id AND status IN ('missing','damaged')) AS discrepancies
    FROM audit_cycles c LEFT JOIN users u ON u.id=c.created_by ORDER BY c.id DESC`).all();
  cycles.forEach(c => {
    c.auditors = db.prepare(`SELECT u.id,u.name FROM audit_assignments aa JOIN users u ON u.id=aa.auditor_id WHERE aa.cycle_id=?`).all(c.id);
  });
  res.json(cycles);
});
app.get('/api/audits/:id', auth, (req, res) => {
  const c = db.prepare('SELECT * FROM audit_cycles WHERE id=?').get(req.params.id);
  if (!c) return res.status(404).json({ error: 'Audit cycle not found.' });
  c.auditors = db.prepare(`SELECT u.id,u.name FROM audit_assignments aa JOIN users u ON u.id=aa.auditor_id WHERE aa.cycle_id=?`).all(c.id);
  c.items = db.prepare(`SELECT ai.*, a.name AS asset_name, a.tag, a.location, u.name AS auditor_name FROM audit_items ai
    LEFT JOIN assets a ON a.id=ai.asset_id LEFT JOIN users u ON u.id=ai.auditor_id WHERE ai.cycle_id=? ORDER BY a.tag`).all(c.id);
  res.json(c);
});
app.post('/api/audits', auth, requireRole('admin'), (req, res) => {
  const { name, scope_type, scope_value, start_date, end_date, auditor_ids } = req.body || {};
  if (!name) return res.status(400).json({ error: 'Audit name is required.' });
  const info = db.prepare(`INSERT INTO audit_cycles (name,scope_type,scope_value,start_date,end_date,status,created_by) VALUES (?,?,?,?,?,'open',?)`)
    .run(name, scope_type || 'all', scope_value || null, start_date || null, end_date || null, req.user.id);
  const cid = info.lastInsertRowid;
  (auditor_ids || []).forEach(aid => db.prepare('INSERT INTO audit_assignments (cycle_id,auditor_id) VALUES (?,?)').run(cid, aid));
  let assets;
  if (scope_type === 'department' && scope_value) assets = db.prepare('SELECT id FROM assets WHERE department_id=?').all(scope_value);
  else if (scope_type === 'location' && scope_value) assets = db.prepare('SELECT id FROM assets WHERE location LIKE ?').all(`%${scope_value}%`);
  else assets = db.prepare("SELECT id FROM assets WHERE status NOT IN ('disposed','retired')").all();
  const ins = db.prepare('INSERT INTO audit_items (cycle_id,asset_id,status) VALUES (?,?,?)');
  assets.forEach(a => ins.run(cid, a.id, 'pending'));
  (auditor_ids || []).forEach(aid => notify(aid, 'audit', `You were assigned to audit cycle "${name}".`, '/audit'));
  log(req.user.id, 'audit_created', 'audit', cid, `Created audit cycle ${name} (${assets.length} assets).`);
  res.json({ id: cid });
});
app.post('/api/audits/:id/items/:itemId', auth, (req, res) => {
  const { status, notes } = req.body || {}; // verified|missing|damaged
  const item = db.prepare('SELECT * FROM audit_items WHERE id=? AND cycle_id=?').get(req.params.itemId, req.params.id);
  if (!item) return res.status(404).json({ error: 'Audit item not found.' });
  const cyc = db.prepare('SELECT * FROM audit_cycles WHERE id=?').get(req.params.id);
  if (cyc.status === 'closed') return res.status(400).json({ error: 'This audit cycle is closed.' });
  db.prepare('UPDATE audit_items SET status=?, auditor_id=?, notes=?, checked_at=? WHERE id=?')
    .run(status, req.user.id, notes || '', now(), item.id);
  res.json({ ok: true });
});
app.post('/api/audits/:id/close', auth, requireRole('admin', 'asset_manager'), (req, res) => {
  const c = db.prepare('SELECT * FROM audit_cycles WHERE id=?').get(req.params.id);
  if (!c) return res.status(404).json({ error: 'Audit cycle not found.' });
  if (c.status === 'closed') return res.status(400).json({ error: 'Audit cycle already closed.' });
  const items = db.prepare('SELECT * FROM audit_items WHERE cycle_id=?').all(c.id);
  items.forEach(it => {
    if (it.status === 'missing') db.prepare("UPDATE assets SET status='lost' WHERE id=?").run(it.asset_id);
    if (it.status === 'damaged') db.prepare("UPDATE assets SET condition='Damaged' WHERE id=?").run(it.asset_id);
  });
  db.prepare("UPDATE audit_cycles SET status='closed', closed_at=? WHERE id=?").run(now(), c.id);
  const disc = items.filter(i => i.status === 'missing' || i.status === 'damaged').length;
  log(req.user.id, 'audit_closed', 'audit', c.id, `Closed audit ${c.name}. ${disc} discrepancies.`);
  db.prepare("SELECT id FROM users WHERE role IN ('admin','asset_manager')").all()
    .forEach(u => notify(u.id, 'audit', `Audit "${c.name}" closed with ${disc} discrepancies.`, '/audit'));
  res.json({ ok: true, discrepancies: disc });
});

/* ------------------------------- notifications & activity ------------------------------- */
app.get('/api/notifications', auth, (req, res) => {
  res.json(db.prepare('SELECT * FROM notifications WHERE user_id=? ORDER BY id DESC LIMIT 100').all(req.user.id));
});
app.post('/api/notifications/read', auth, (req, res) => {
  const { id } = req.body || {};
  if (id) db.prepare('UPDATE notifications SET read=1 WHERE id=? AND user_id=?').run(id, req.user.id);
  else db.prepare('UPDATE notifications SET read=1 WHERE user_id=?').run(req.user.id);
  res.json({ ok: true });
});
app.get('/api/activity', auth, (req, res) => {
  const rows = db.prepare(`SELECT l.*, u.name AS user_name, u.role FROM activity_logs l LEFT JOIN users u ON u.id=l.user_id ORDER BY l.id DESC LIMIT 200`).all();
  res.json(rows);
});

/* ------------------------------- dashboard & reports ------------------------------- */
app.get('/api/dashboard', auth, (req, res) => {
  const one = (s, ...p) => db.prepare(s).get(...p).c;
  const today = now().slice(0, 10);
  const kpis = {
    available: one("SELECT COUNT(*) c FROM assets WHERE status='available'"),
    allocated: one("SELECT COUNT(*) c FROM assets WHERE status='allocated'"),
    maintenance_today: one("SELECT COUNT(*) c FROM maintenance WHERE date(created_at)=? OR status IN ('approved','technician_assigned','in_progress')", today),
    active_bookings: db.prepare("SELECT * FROM bookings WHERE status!='cancelled'").all().filter(b => computeBookingStatus(b) !== 'completed' && computeBookingStatus(b) !== 'cancelled').length,
    pending_transfers: one("SELECT COUNT(*) c FROM transfers WHERE status='requested'"),
    total_assets: one('SELECT COUNT(*) c FROM assets'),
    under_maintenance: one("SELECT COUNT(*) c FROM assets WHERE status='under_maintenance'"),
    pending_maintenance: one("SELECT COUNT(*) c FROM maintenance WHERE status='pending'"),
  };
  const allocs = db.prepare(`SELECT al.*, a.name AS asset_name, a.tag, u.name AS user_name FROM allocations al
    LEFT JOIN assets a ON a.id=al.asset_id LEFT JOIN users u ON u.id=al.user_id WHERE al.status='active'`).all();
  const overdue = allocs.filter(isOverdue);
  const upcoming = allocs.filter(a => a.expected_return_date && a.expected_return_date >= now())
    .sort((a, b) => a.expected_return_date.localeCompare(b.expected_return_date)).slice(0, 8);
  kpis.upcoming_returns = upcoming.length;
  res.json({ kpis, overdue, upcoming });
});
app.get('/api/reports', auth, (req, res) => {
  const byStatus = db.prepare('SELECT status, COUNT(*) c FROM assets GROUP BY status').all();
  const byCategory = db.prepare(`SELECT c.name, COUNT(a.id) c FROM categories c LEFT JOIN assets a ON a.category_id=c.id GROUP BY c.id`).all();
  const byDept = db.prepare(`SELECT d.name, COUNT(a.id) c, COALESCE(SUM(a.acquisition_cost),0) value FROM departments d LEFT JOIN assets a ON a.department_id=d.id GROUP BY d.id`).all();
  const maintByCat = db.prepare(`SELECT c.name, COUNT(m.id) c FROM maintenance m JOIN assets a ON a.id=m.asset_id JOIN categories c ON c.id=a.category_id GROUP BY c.id ORDER BY c DESC`).all();
  const utilization = db.prepare(`SELECT a.name, a.tag, COUNT(al.id) allocations FROM assets a LEFT JOIN allocations al ON al.asset_id=a.id GROUP BY a.id ORDER BY allocations DESC LIMIT 8`).all();
  const idle = db.prepare(`SELECT a.name, a.tag FROM assets a LEFT JOIN allocations al ON al.asset_id=a.id WHERE al.id IS NULL AND a.status='available' LIMIT 8`).all();
  // booking heatmap: count bookings per hour of day
  const bookings = db.prepare("SELECT start_time FROM bookings WHERE status!='cancelled'").all();
  const heatmap = Array.from({ length: 24 }, (_, h) => ({ hour: h, count: 0 }));
  bookings.forEach(b => { const h = parseInt((b.start_time || '').slice(11, 13), 10); if (!isNaN(h)) heatmap[h].count++; });
  res.json({ byStatus, byCategory, byDept, maintByCat, utilization, idle, heatmap });
});

app.get('/api/health', (req, res) => res.json({ ok: true, service: 'AssetFlow API', time: now() }));

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: 'Something went wrong on the server.' });
});

app.listen(PORT, () => console.log(`AssetFlow API running on http://localhost:${PORT}`));
