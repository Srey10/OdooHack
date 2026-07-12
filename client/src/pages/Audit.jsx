import { useEffect, useState } from 'react';
import { api } from '../api';
import { useAuth, useToast } from '../store';
import Icon from '../icons';
import { PageHeader, Table, Modal, Field, Select, StatusBadge, Loading, EmptyState, Avatar, fmtDate } from '../ui';

export default function Audit() {
  const { user } = useAuth();
  const canCreate = user.role === 'admin';
  const [cycles, setCycles] = useState(null);
  const [users, setUsers] = useState([]);
  const [depts, setDepts] = useState([]);
  const [create, setCreate] = useState(false);
  const [openId, setOpenId] = useState(null);

  const load = () => api.get('/audits').then(setCycles);
  useEffect(() => { load(); api.get('/users').then(setUsers); api.get('/departments').then(setDepts); }, []);

  if (openId) return <AuditDetail id={openId} onBack={() => { setOpenId(null); load(); }} />;

  return (
    <div>
      <PageHeader title="Physical Audits" subtitle="Run verification cycles against the register. Missing or damaged items update asset records on close.">
        {canCreate && <button className="btn-primary" onClick={() => setCreate(true)}><Icon name="plus" className="w-4 h-4" /> New Audit Cycle</button>}
      </PageHeader>

      {!cycles ? <Loading /> : cycles.length === 0 ? (
        <div className="card"><EmptyState icon="audit" title="No audit cycles yet" subtitle={canCreate ? 'Create a cycle to verify a department, location, or the full register.' : 'Audit cycles will appear here once an admin creates one.'} /></div>
      ) : (
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
          {cycles.map(c => {
            const pct = c.total ? Math.round((c.checked / c.total) * 100) : 0;
            return (
              <button key={c.id} onClick={() => setOpenId(c.id)} className="card p-5 text-left hover:shadow-lift transition-shadow">
                <div className="flex items-start justify-between gap-3">
                  <div className="font-semibold text-slate-800">{c.name}</div>
                  <StatusBadge value={c.status} />
                </div>
                <div className="text-xs text-slate-400 mt-1 capitalize">{c.scope_type}{c.scope_value ? ` · ${c.scope_value}` : ''}</div>
                <div className="mt-4">
                  <div className="flex items-center justify-between text-xs text-slate-500 mb-1.5"><span>{c.checked}/{c.total} verified</span><span className="font-semibold">{pct}%</span></div>
                  <div className="h-2 rounded-full bg-slate-100 overflow-hidden"><div className="h-full bg-brand-600 rounded-full transition-all" style={{ width: `${pct}%` }} /></div>
                </div>
                <div className="flex items-center justify-between mt-4">
                  <div className="flex -space-x-2">{c.auditors.slice(0, 4).map(a => <Avatar key={a.id} name={a.name} size="sm" />)}{c.auditors.length === 0 && <span className="text-xs text-slate-400">No auditors</span>}</div>
                  {c.discrepancies > 0 && <span className="pill bg-rose-50 text-rose-600 ring-1 ring-inset ring-rose-600/20">{c.discrepancies} discrepancies</span>}
                </div>
              </button>
            );
          })}
        </div>
      )}

      {create && <CreateModal users={users} depts={depts} onClose={() => setCreate(false)} onDone={() => { setCreate(false); load(); }} />}
    </div>
  );
}

function AuditDetail({ id, onBack }) {
  const { user } = useAuth();
  const canClose = ['admin', 'asset_manager'].includes(user.role);
  const [c, setC] = useState(null);
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  const load = () => api.get(`/audits/${id}`).then(setC);
  useEffect(() => { load(); }, [id]);

  const mark = async (item, status) => {
    try { await api.post(`/audits/${id}/items/${item.id}`, { status }); load(); }
    catch (e) { toast.error(e.message); }
  };
  const close = async () => {
    if (!confirm('Close this audit cycle? Missing items will be marked lost and damaged items flagged. This cannot be undone.')) return;
    setBusy(true);
    try { const r = await api.post(`/audits/${id}/close`); toast.success(`Audit closed — ${r.discrepancies} discrepancies applied.`); load(); }
    catch (e) { toast.error(e.message); } finally { setBusy(false); }
  };

  if (!c) return <Loading label="Loading audit" />;
  const checked = c.items.filter(i => i.status !== 'pending').length;
  const pct = c.items.length ? Math.round((checked / c.items.length) * 100) : 0;
  const closed = c.status === 'closed';

  return (
    <div>
      <button onClick={onBack} className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-500 hover:text-slate-700 mb-4"><Icon name="chevron" className="w-4 h-4 rotate-90" /> Back to audits</button>
      <PageHeader title={c.name} subtitle={`${c.scope_type}${c.scope_value ? ` · ${c.scope_value}` : ''} · ${c.items.length} assets in scope`}>
        <StatusBadge value={c.status} />
        {canClose && !closed && <button className="btn-primary" onClick={close} disabled={busy}>{busy ? 'Closing…' : 'Close cycle'}</button>}
      </PageHeader>

      <div className="card p-5 mb-5">
        <div className="flex items-center justify-between text-sm mb-2"><span className="text-slate-500">Progress</span><span className="font-semibold text-slate-700">{checked}/{c.items.length} checked · {pct}%</span></div>
        <div className="h-2.5 rounded-full bg-slate-100 overflow-hidden"><div className="h-full bg-brand-600 rounded-full transition-all" style={{ width: `${pct}%` }} /></div>
      </div>

      <div className="card overflow-hidden">
        <Table columns={[{ label: 'Asset' }, { label: 'Location' }, { label: 'Auditor' }, { label: 'Result' }, { label: '', right: true }]}>
          {c.items.map(it => (
            <tr key={it.id} className="hover:bg-slate-50">
              <td className="td"><div className="font-semibold text-slate-800">{it.asset_name}</div><div className="text-xs text-slate-400">{it.tag}</div></td>
              <td className="td text-slate-500">{it.location || '—'}</td>
              <td className="td text-slate-500">{it.auditor_name || '—'}</td>
              <td className="td"><StatusBadge value={it.status} /></td>
              <td className="td text-right">
                {closed ? <span className="text-xs text-slate-400">Locked</span> : (
                  <span className="inline-flex gap-1.5 justify-end">
                    <button className={`btn-subtle !px-2.5 !py-1.5 ${it.status === 'verified' ? 'bg-emerald-50 text-emerald-700' : ''}`} onClick={() => mark(it, 'verified')} title="Verified">Verify</button>
                    <button className={`btn-subtle !px-2.5 !py-1.5 ${it.status === 'damaged' ? 'bg-amber-50 text-amber-700' : ''}`} onClick={() => mark(it, 'damaged')} title="Damaged">Damaged</button>
                    <button className={`btn-subtle !px-2.5 !py-1.5 ${it.status === 'missing' ? 'bg-rose-50 text-rose-600' : ''}`} onClick={() => mark(it, 'missing')} title="Missing">Missing</button>
                  </span>
                )}
              </td>
            </tr>
          ))}
        </Table>
      </div>
    </div>
  );
}

function CreateModal({ users, depts, onClose, onDone }) {
  const [f, setF] = useState({ name: '', scope_type: 'all', scope_value: '', start_date: '', end_date: '' });
  const [auditors, setAuditors] = useState([]);
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  const set = (k) => (e) => setF(s => ({ ...s, [k]: e.target.value }));
  const toggle = (id) => setAuditors(a => a.includes(id) ? a.filter(x => x !== id) : [...a, id]);
  const eligible = users.filter(u => u.status === 'active' && ['admin', 'asset_manager', 'dept_head'].includes(u.role));
  const save = async () => {
    if (!f.name.trim()) return toast.error('Name the audit cycle.');
    setBusy(true);
    try {
      await api.post('/audits', { name: f.name, scope_type: f.scope_type, scope_value: f.scope_type === 'all' ? null : f.scope_value, start_date: f.start_date || null, end_date: f.end_date || null, auditor_ids: auditors });
      toast.success('Audit cycle created.'); onDone();
    } catch (e) { toast.error(e.message); setBusy(false); }
  };
  return (
    <Modal open onClose={onClose} title="New Audit Cycle" subtitle="Define the scope and assign auditors. Assets in scope are snapshotted into checklist items." wide
      footer={<><button className="btn-ghost" onClick={onClose}>Cancel</button><button className="btn-primary" onClick={save} disabled={busy}>{busy ? 'Creating…' : 'Create cycle'}</button></>}>
      <div className="space-y-4">
        <Field label="Cycle name" required><input className="input" value={f.name} onChange={set('name')} placeholder="Q3 IT Equipment Audit" autoFocus /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Scope"><Select value={f.scope_type} onChange={(e) => { set('scope_type')(e); setF(s => ({ ...s, scope_value: '' })); }}>
            <option value="all">Entire register</option>
            <option value="department">By department</option>
            <option value="location">By location</option>
          </Select></Field>
          {f.scope_type === 'department' && <Field label="Department"><Select value={f.scope_value} onChange={set('scope_value')}><option value="">Select department</option>{depts.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}</Select></Field>}
          {f.scope_type === 'location' && <Field label="Location contains"><input className="input" value={f.scope_value} onChange={set('scope_value')} placeholder="e.g. Floor 3" /></Field>}
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Start date"><input className="input" type="date" value={f.start_date} onChange={set('start_date')} /></Field>
          <Field label="Target end date"><input className="input" type="date" value={f.end_date} onChange={set('end_date')} /></Field>
        </div>
        <Field label="Assign auditors" hint="Selected auditors are notified.">
          <div className="grid grid-cols-2 gap-2 mt-1">
            {eligible.map(u => (
              <button key={u.id} type="button" onClick={() => toggle(u.id)}
                className={`flex items-center gap-2.5 rounded-xl border px-3 py-2 text-left transition-colors ${auditors.includes(u.id) ? 'border-brand-400 bg-brand-50/50' : 'border-slate-200 hover:border-slate-300'}`}>
                <Avatar name={u.name} size="sm" />
                <span className="min-w-0"><span className="block text-sm font-medium text-slate-700 truncate">{u.name}</span><span className="block text-xs text-slate-400 truncate">{u.department_name || 'No dept'}</span></span>
                {auditors.includes(u.id) && <Icon name="check" className="w-4 h-4 text-brand-600 ml-auto" />}
              </button>
            ))}
          </div>
        </Field>
      </div>
    </Modal>
  );
}
