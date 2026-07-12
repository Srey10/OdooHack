import { useEffect, useState } from 'react';
import { api } from '../api';
import { useToast } from '../store';
import Icon from '../icons';
import { PageHeader, Tabs, Table, Modal, Field, Select, StatusBadge, Avatar, roleLabel, Loading, EmptyState } from '../ui';
import styles from './Organization.module.css';

export default function Organization() {
  const [tab, setTab] = useState('departments');
  return (
    <div>
      <PageHeader title="Organization Setup" subtitle="Master data every other module depends on. Roles are assigned here — never self-selected." />
      <Tabs active={tab} onChange={setTab} tabs={[
        { value: 'departments', label: 'Departments' },
        { value: 'categories', label: 'Asset Categories' },
        { value: 'employees', label: 'Employee Directory' },
      ]} />
      <div style={{ marginTop: '1.25rem' }}>
        {tab === 'departments' && <Departments />}
        {tab === 'categories' && <Categories />}
        {tab === 'employees' && <Employees />}
      </div>
    </div>
  );
}

/* ------------------------------ Departments ------------------------------ */
function Departments() {
  const [rows, setRows] = useState(null);
  const [users, setUsers] = useState([]);
  const [edit, setEdit] = useState(null);
  const toast = useToast();
  const load = () => api.get('/departments').then(setRows);
  useEffect(() => { load(); api.get('/users').then(setUsers); }, []);
  if (!rows) return <Loading />;

  return (
    <div className={styles.card}>
      <Toolbar title={`${rows.length} departments`} onAdd={() => setEdit({})} addLabel="New Department" />
      {rows.length === 0 ? <EmptyState icon="building" title="No departments yet" subtitle="Create your first department to start organizing people and assets." /> :
        <Table columns={[{ label: 'Department' }, { label: 'Head' }, { label: 'Parent' }, { label: 'Members' }, { label: 'Assets' }, { label: 'Status' }, { label: '', right: true }]}>
          {rows.map(d => (
            <tr key={d.id} className="tr">
              <td className="td" style={{ fontWeight: 600, color: 'var(--ink)' }}>{d.name}</td>
              <td className="td">
                {d.head_name ? (
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}>
                    <Avatar name={d.head_name} size="sm" />
                    {d.head_name}
                  </span>
                ) : (
                  <span style={{ color: 'var(--ink-soft)' }}>Unassigned</span>
                )}
              </td>
              <td className="td" style={{ color: 'var(--ink-soft)' }}>{d.parent_name || '—'}</td>
              <td className="td" style={{ fontVariantNumeric: 'tabular-nums' }}>{d.member_count}</td>
              <td className="td" style={{ fontVariantNumeric: 'tabular-nums' }}>{d.asset_count}</td>
              <td className="td"><StatusBadge value={d.status} /></td>
              <td className="td" style={{ textAlign: 'right' }}>
                <button className={styles.btnSubtle} onClick={() => setEdit(d)}>Edit</button>
              </td>
            </tr>
          ))}
        </Table>}
      {edit && <DeptModal dept={edit} users={users} departments={rows} onClose={() => setEdit(null)} onSaved={() => { setEdit(null); load(); toast.success('Department saved.'); }} />}
    </div>
  );
}

function DeptModal({ dept, users, departments, onClose, onSaved }) {
  const [f, setF] = useState({ name: dept.name || '', head_id: dept.head_id || '', parent_id: dept.parent_id || '', status: dept.status || 'active' });
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  const set = (k) => (e) => setF(s => ({ ...s, [k]: e.target.value }));
  const save = async () => {
    if (!f.name.trim()) return toast.error('Department name is required.');
    setBusy(true);
    const body = { name: f.name, head_id: f.head_id || null, parent_id: f.parent_id || null, status: f.status };
    try { dept.id ? await api.put('/departments/' + dept.id, body) : await api.post('/departments', body); onSaved(); }
    catch (e) { toast.error(e.message); setBusy(false); }
  };
  return (
    <Modal open onClose={onClose} title={dept.id ? 'Edit Department' : 'New Department'} subtitle="Assigning a head promotes that employee to Department Head."
      footer={<><button className={styles.btnGhost} onClick={onClose}>Cancel</button><button className={styles.btnPrimary} onClick={save} disabled={busy}>{busy ? 'Saving…' : 'Save'}</button></>}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        <Field label="Name" required>
          <input className={styles.inputText} value={f.name} onChange={set('name')} placeholder="e.g. Operations" autoFocus />
        </Field>
        <div className={styles.formGrid}>
          <Field label="Department Head">
            <Select value={f.head_id} onChange={set('head_id')}>
              <option value="">Unassigned</option>
              {users.filter(u => u.status === 'active').map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
            </Select>
          </Field>
          <Field label="Parent Department">
            <Select value={f.parent_id} onChange={set('parent_id')}>
              <option value="">None (top-level)</option>
              {departments.filter(d => d.id !== dept.id).map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
            </Select>
          </Field>
        </div>
        <Field label="Status">
          <Select value={f.status} onChange={set('status')}>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </Select>
        </Field>
      </div>
    </Modal>
  );
}

/* ------------------------------ Categories ------------------------------ */
function Categories() {
  const [rows, setRows] = useState(null);
  const [edit, setEdit] = useState(null);
  const toast = useToast();
  const load = () => api.get('/categories').then(setRows);
  useEffect(() => { load(); }, []);
  if (!rows) return <Loading />;
  return (
    <div className={styles.card}>
      <Toolbar title={`${rows.length} categories`} onAdd={() => setEdit({})} addLabel="New Category" />
      {rows.length === 0 ? <EmptyState icon="box" title="No categories yet" /> :
        <Table columns={[{ label: 'Category' }, { label: 'Description' }, { label: 'Custom Fields' }, { label: 'Assets' }, { label: 'Status' }, { label: '', right: true }]}>
          {rows.map(c => (
            <tr key={c.id} className="tr">
              <td className="td" style={{ fontWeight: 600, color: 'var(--ink)' }}>{c.name}</td>
              <td className="td" style={{ color: 'var(--ink-soft)', maxWidth: '16rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{c.description || '—'}</td>
              <td className="td">
                {c.custom_fields.length ? (
                  <span style={{ display: 'flex', flexWrap: 'wrap', gap: '0.25rem' }}>
                    {c.custom_fields.map(cf => (
                      <span key={cf} className="pill" style={{ backgroundColor: 'var(--surface)', color: 'var(--ink-soft)' }}>{cf}</span>
                    ))}
                  </span>
                ) : (
                  <span style={{ color: 'var(--ink-soft)' }}>—</span>
                )}
              </td>
              <td className="td" style={{ fontVariantNumeric: 'tabular-nums' }}>{c.asset_count}</td>
              <td className="td"><StatusBadge value={c.status} /></td>
              <td className="td" style={{ textAlign: 'right' }}>
                <button className={styles.btnSubtle} onClick={() => setEdit(c)}>Edit</button>
              </td>
            </tr>
          ))}
        </Table>}
      {edit && <CatModal cat={edit} onClose={() => setEdit(null)} onSaved={() => { setEdit(null); load(); toast.success('Category saved.'); }} />}
    </div>
  );
}

function CatModal({ cat, onClose, onSaved }) {
  const [f, setF] = useState({ name: cat.name || '', description: cat.description || '', status: cat.status || 'active', fields: (cat.custom_fields || []).join(', ') });
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  const set = (k) => (e) => setF(s => ({ ...s, [k]: e.target.value }));
  const save = async () => {
    if (!f.name.trim()) return toast.error('Category name is required.');
    setBusy(true);
    const custom_fields = f.fields.split(',').map(s => s.trim()).filter(Boolean);
    const body = { name: f.name, description: f.description, status: f.status, custom_fields };
    try { cat.id ? await api.put('/categories/' + cat.id, body) : await api.post('/categories', body); onSaved(); }
    catch (e) { toast.error(e.message); setBusy(false); }
  };
  return (
    <Modal open onClose={onClose} title={cat.id ? 'Edit Category' : 'New Category'}
      footer={<><button className={styles.btnGhost} onClick={onClose}>Cancel</button><button className={styles.btnPrimary} onClick={save} disabled={busy}>{busy ? 'Saving…' : 'Save'}</button></>}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        <Field label="Name" required>
          <input className={styles.inputText} value={f.name} onChange={set('name')} placeholder="e.g. Electronics" autoFocus />
        </Field>
        <Field label="Description">
          <input className={styles.inputText} value={f.description} onChange={set('description')} placeholder="Short description" />
        </Field>
        <Field label="Custom fields" hint="Comma-separated, e.g. Warranty Period, RAM">
          <input className={styles.inputText} value={f.fields} onChange={set('fields')} placeholder="Warranty Period, RAM" />
        </Field>
        <Field label="Status">
          <Select value={f.status} onChange={set('status')}>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </Select>
        </Field>
      </div>
    </Modal>
  );
}

/* ------------------------------ Employees ------------------------------ */
function Employees() {
  const [rows, setRows] = useState(null);
  const [depts, setDepts] = useState([]);
  const [edit, setEdit] = useState(null);
  const [q, setQ] = useState('');
  const toast = useToast();
  const load = () => api.get('/users').then(setRows);
  useEffect(() => { load(); api.get('/departments').then(setDepts); }, []);
  if (!rows) return <Loading />;
  const filtered = rows.filter(u => !q || u.name.toLowerCase().includes(q.toLowerCase()) || u.email.toLowerCase().includes(q.toLowerCase()));

  return (
    <div className={styles.card}>
      <div className={styles.toolbar}>
        <div className={styles.toolbarTitle}>{rows.length} employees</div>
        <div className={styles.searchWrapper}>
          <Icon name="search" className={styles.searchIcon} style={{ width: '1rem', height: '1rem' }} />
          <input className={styles.searchInput} placeholder="Search name or email" value={q} onChange={e => setQ(e.target.value)} />
        </div>
      </div>
      <Table columns={[{ label: 'Employee' }, { label: 'Department' }, { label: 'Role' }, { label: 'Status' }, { label: '', right: true }]}>
        {filtered.map(u => (
          <tr key={u.id} className="tr">
            <td className="td">
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <Avatar name={u.name} />
                <div>
                  <div style={{ fontWeight: 600, color: 'var(--ink)' }}>{u.name}</div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--ink-soft)' }}>{u.email}</div>
                </div>
              </div>
            </td>
            <td className="td" style={{ color: 'var(--ink-soft)' }}>{u.department_name || '—'}</td>
            <td className="td">
              <span className="pill" style={{ backgroundColor: 'var(--surface)', color: 'var(--ink)' }}>{roleLabel(u.role)}</span>
            </td>
            <td className="td"><StatusBadge value={u.status} /></td>
            <td className="td" style={{ textAlign: 'right' }}>
              <button className={styles.btnSubtle} onClick={() => setEdit(u)}>Manage</button>
            </td>
          </tr>
        ))}
      </Table>
      {edit && <EmpModal user={edit} depts={depts} onClose={() => setEdit(null)} onSaved={() => { setEdit(null); load(); toast.success('Employee updated.'); }} />}
    </div>
  );
}

function EmpModal({ user, depts, onClose, onSaved }) {
  const [f, setF] = useState({ role: user.role, status: user.status, department_id: user.department_id || '' });
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  const set = (k) => (e) => setF(s => ({ ...s, [k]: e.target.value }));
  const save = async () => {
    setBusy(true);
    try { await api.put('/users/' + user.id, { role: f.role, status: f.status, department_id: f.department_id || null }); onSaved(); }
    catch (e) { toast.error(e.message); setBusy(false); }
  };
  return (
    <Modal open onClose={onClose} title={user.name} subtitle={user.email}
      footer={<><button className={styles.btnGhost} onClick={onClose}>Cancel</button><button className={styles.btnPrimary} onClick={save} disabled={busy}>{busy ? 'Saving…' : 'Save changes'}</button></>}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        <div className={styles.alertBox}>
          <Icon name="shield" className={styles.alertIcon} style={{ width: '1rem', height: '1rem' }} /> 
          <span>This is the only place roles are granted. Promote to Department Head or Asset Manager here.</span>
        </div>
        <Field label="Role">
          <Select value={f.role} onChange={set('role')}>
            <option value="employee">Employee</option>
            <option value="dept_head">Department Head</option>
            <option value="asset_manager">Asset Manager</option>
            <option value="admin">Admin</option>
          </Select>
        </Field>
        <div className={styles.formGrid}>
          <Field label="Department">
            <Select value={f.department_id} onChange={set('department_id')}>
              <option value="">Unassigned</option>
              {depts.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
            </Select>
          </Field>
          <Field label="Status">
            <Select value={f.status} onChange={set('status')}>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </Select>
          </Field>
        </div>
      </div>
    </Modal>
  );
}

function Toolbar({ title, onAdd, addLabel }) {
  return (
    <div className={styles.toolbar}>
      <div className={styles.toolbarTitle}>{title}</div>
      <button className={styles.btnPrimary} onClick={onAdd}>
        <Icon name="plus" style={{ width: '1rem', height: '1rem' }} /> {addLabel}
      </button>
    </div>
  );
}
