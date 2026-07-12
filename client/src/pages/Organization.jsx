import { useEffect, useState } from 'react';
import { api } from '../api';
import { useToast } from '../store';
import Icon from '../icons';
import { PageHeader, Tabs, Table, Modal, Field, Select, StatusBadge, Avatar, roleLabel, Loading, EmptyState } from '../ui';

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
      <div className="mt-5">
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
    <div className="card overflow-hidden">
      <Toolbar title={`${rows.length} departments`} onAdd={() => setEdit({})} addLabel="New Department" />
      {rows.length === 0 ? <EmptyState icon="building" title="No departments yet" subtitle="Create your first department to start organizing people and assets." /> :
        <Table columns={[{ label: 'Department' }, { label: 'Head' }, { label: 'Parent' }, { label: 'Members' }, { label: 'Assets' }, { label: 'Status' }, { label: '', right: true }]}>
          {rows.map(d => (
            <tr key={d.id} className="hover:bg-slate-50">
              <td className="td font-semibold text-slate-800">{d.name}</td>
              <td className="td">{d.head_name ? <span className="inline-flex items-center gap-2"><Avatar name={d.head_name} size="sm" />{d.head_name}</span> : <span className="text-slate-400">Unassigned</span>}</td>
              <td className="td text-slate-500">{d.parent_name || '—'}</td>
              <td className="td tabular-nums">{d.member_count}</td>
              <td className="td tabular-nums">{d.asset_count}</td>
              <td className="td"><StatusBadge value={d.status} /></td>
              <td className="td text-right"><button className="btn-subtle" onClick={() => setEdit(d)}>Edit</button></td>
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
      footer={<><button className="btn-ghost" onClick={onClose}>Cancel</button><button className="btn-primary" onClick={save} disabled={busy}>{busy ? 'Saving…' : 'Save'}</button></>}>
      <div className="space-y-4">
        <Field label="Name" required><input className="input" value={f.name} onChange={set('name')} placeholder="e.g. Operations" autoFocus /></Field>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Department Head"><Select value={f.head_id} onChange={set('head_id')}><option value="">Unassigned</option>{users.filter(u => u.status === 'active').map(u => <option key={u.id} value={u.id}>{u.name}</option>)}</Select></Field>
          <Field label="Parent Department"><Select value={f.parent_id} onChange={set('parent_id')}><option value="">None (top-level)</option>{departments.filter(d => d.id !== dept.id).map(d => <option key={d.id} value={d.id}>{d.name}</option>)}</Select></Field>
        </div>
        <Field label="Status"><Select value={f.status} onChange={set('status')}><option value="active">Active</option><option value="inactive">Inactive</option></Select></Field>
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
    <div className="card overflow-hidden">
      <Toolbar title={`${rows.length} categories`} onAdd={() => setEdit({})} addLabel="New Category" />
      {rows.length === 0 ? <EmptyState icon="box" title="No categories yet" /> :
        <Table columns={[{ label: 'Category' }, { label: 'Description' }, { label: 'Custom Fields' }, { label: 'Assets' }, { label: 'Status' }, { label: '', right: true }]}>
          {rows.map(c => (
            <tr key={c.id} className="hover:bg-slate-50">
              <td className="td font-semibold text-slate-800">{c.name}</td>
              <td className="td text-slate-500 max-w-xs truncate">{c.description || '—'}</td>
              <td className="td">{c.custom_fields.length ? <span className="flex flex-wrap gap-1">{c.custom_fields.map(cf => <span key={cf} className="pill bg-slate-100 text-slate-600">{cf}</span>)}</span> : <span className="text-slate-400">—</span>}</td>
              <td className="td tabular-nums">{c.asset_count}</td>
              <td className="td"><StatusBadge value={c.status} /></td>
              <td className="td text-right"><button className="btn-subtle" onClick={() => setEdit(c)}>Edit</button></td>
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
      footer={<><button className="btn-ghost" onClick={onClose}>Cancel</button><button className="btn-primary" onClick={save} disabled={busy}>{busy ? 'Saving…' : 'Save'}</button></>}>
      <div className="space-y-4">
        <Field label="Name" required><input className="input" value={f.name} onChange={set('name')} placeholder="e.g. Electronics" autoFocus /></Field>
        <Field label="Description"><input className="input" value={f.description} onChange={set('description')} placeholder="Short description" /></Field>
        <Field label="Custom fields" hint="Comma-separated, e.g. Warranty Period, RAM"><input className="input" value={f.fields} onChange={set('fields')} placeholder="Warranty Period, RAM" /></Field>
        <Field label="Status"><Select value={f.status} onChange={set('status')}><option value="active">Active</option><option value="inactive">Inactive</option></Select></Field>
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
    <div className="card overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b border-slate-100">
        <div className="text-sm font-semibold text-slate-600">{rows.length} employees</div>
        <div className="relative w-full sm:w-72">
          <Icon name="search" className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input className="input pl-9" placeholder="Search name or email" value={q} onChange={e => setQ(e.target.value)} />
        </div>
      </div>
      <Table columns={[{ label: 'Employee' }, { label: 'Department' }, { label: 'Role' }, { label: 'Status' }, { label: '', right: true }]}>
        {filtered.map(u => (
          <tr key={u.id} className="hover:bg-slate-50">
            <td className="td"><div className="flex items-center gap-3"><Avatar name={u.name} /><div><div className="font-semibold text-slate-800">{u.name}</div><div className="text-xs text-slate-400">{u.email}</div></div></div></td>
            <td className="td text-slate-500">{u.department_name || '—'}</td>
            <td className="td"><span className="pill bg-slate-100 text-slate-700">{roleLabel(u.role)}</span></td>
            <td className="td"><StatusBadge value={u.status} /></td>
            <td className="td text-right"><button className="btn-subtle" onClick={() => setEdit(u)}>Manage</button></td>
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
      footer={<><button className="btn-ghost" onClick={onClose}>Cancel</button><button className="btn-primary" onClick={save} disabled={busy}>{busy ? 'Saving…' : 'Save changes'}</button></>}>
      <div className="space-y-4">
        <div className="rounded-xl bg-brand-50/60 border border-brand-100 px-3.5 py-2.5 text-xs text-brand-800 flex items-start gap-2">
          <Icon name="shield" className="w-4 h-4 mt-0.5 flex-shrink-0" /> This is the only place roles are granted. Promote to Department Head or Asset Manager here.
        </div>
        <Field label="Role"><Select value={f.role} onChange={set('role')}>
          <option value="employee">Employee</option><option value="dept_head">Department Head</option><option value="asset_manager">Asset Manager</option><option value="admin">Admin</option>
        </Select></Field>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Department"><Select value={f.department_id} onChange={set('department_id')}><option value="">Unassigned</option>{depts.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}</Select></Field>
          <Field label="Status"><Select value={f.status} onChange={set('status')}><option value="active">Active</option><option value="inactive">Inactive</option></Select></Field>
        </div>
      </div>
    </Modal>
  );
}

function Toolbar({ title, onAdd, addLabel }) {
  return (
    <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100">
      <div className="text-sm font-semibold text-slate-600">{title}</div>
      <button className="btn-primary !py-2 !px-3.5" onClick={onAdd}><Icon name="plus" className="w-4 h-4" /> {addLabel}</button>
    </div>
  );
}
