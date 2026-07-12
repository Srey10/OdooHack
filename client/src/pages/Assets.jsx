import { useEffect, useState, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../api';
import { useAuth, useToast } from '../store';
import Icon from '../icons';
import { PageHeader, Table, Modal, Field, Select, StatusBadge, Loading, EmptyState, money, fmtDate, fmtDateTime, Avatar } from '../ui';

const STATUSES = ['available', 'allocated', 'reserved', 'under_maintenance', 'lost', 'retired', 'disposed'];

export default function Assets() {
  const { user } = useAuth();
  const canManage = ['admin', 'asset_manager'].includes(user.role);
  const [params, setParams] = useSearchParams();
  const [rows, setRows] = useState(null);
  const [cats, setCats] = useState([]);
  const [depts, setDepts] = useState([]);
  const [filters, setFilters] = useState({ q: '', status: '', category_id: '', department_id: '', bookable: '' });
  const [edit, setEdit] = useState(null);
  const [detail, setDetail] = useState(null);
  const toast = useToast();

  const load = useCallback(() => {
    const qs = new URLSearchParams(Object.entries(filters).filter(([, v]) => v)).toString();
    api.get('/assets' + (qs ? '?' + qs : '')).then(setRows);
  }, [filters]);
  useEffect(() => { load(); }, [load]);
  useEffect(() => { api.get('/categories').then(setCats); api.get('/departments').then(setDepts); }, []);
  useEffect(() => { if (params.get('new') && canManage) { setEdit({}); setParams({}, { replace: true }); } }, [params]);

  const setF = (k) => (e) => setFilters(f => ({ ...f, [k]: e.target.value }));
  const activeFilters = Object.values(filters).filter(Boolean).length;

  return (
    <div>
      <PageHeader title="Asset Directory" subtitle="Register, search and track every asset through its full lifecycle.">
        {canManage && <button className="btn-primary" onClick={() => setEdit({})}><Icon name="plus" className="w-4 h-4" /> Register Asset</button>}
      </PageHeader>

      <div className="card p-3.5 mb-5">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[220px]">
            <Icon name="search" className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input className="input pl-9" placeholder="Search by name, tag, serial number or location" value={filters.q} onChange={setF('q')} />
          </div>
          <Select value={filters.status} onChange={setF('status')}><option value="">All statuses</option>{STATUSES.map(s => <option key={s} value={s}>{s.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())}</option>)}</Select>
          <Select value={filters.category_id} onChange={setF('category_id')}><option value="">All categories</option>{cats.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</Select>
          <Select value={filters.department_id} onChange={setF('department_id')}><option value="">All departments</option>{depts.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}</Select>
          <Select value={filters.bookable} onChange={setF('bookable')}><option value="">Any type</option><option value="true">Bookable only</option></Select>
          {activeFilters > 0 && <button className="btn-subtle" onClick={() => setFilters({ q: '', status: '', category_id: '', department_id: '', bookable: '' })}><Icon name="x" className="w-4 h-4" /> Clear</button>}
        </div>
      </div>

      {!rows ? <Loading /> : (
        <div className="card overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-100 text-sm font-semibold text-slate-600">{rows.length} asset{rows.length !== 1 && 's'}</div>
          {rows.length === 0 ? <EmptyState icon="box" title="No assets match" subtitle="Try adjusting your search or filters." /> :
            <Table columns={[{ label: 'Asset' }, { label: 'Category' }, { label: 'Location' }, { label: 'Holder' }, { label: 'Value' }, { label: 'Status' }, { label: '', right: true }]}>
              {rows.map(a => (
                <tr key={a.id} className="hover:bg-slate-50 cursor-pointer" onClick={() => setDetail(a.id)}>
                  <td className="td">
                    <div className="flex items-center gap-3">
                      <span className="grid place-items-center h-9 w-9 rounded-lg bg-slate-100 text-slate-500"><Icon name={a.bookable ? 'calendar' : 'box'} className="w-4.5 h-4.5" /></span>
                      <div><div className="font-semibold text-slate-800 flex items-center gap-2">{a.name} {a.bookable ? <span className="pill bg-violet-50 text-violet-600 !px-1.5 !py-0.5 text-[10px]">Bookable</span> : null}</div><div className="text-xs text-slate-400 flex items-center gap-1"><Icon name="tag" className="w-3 h-3" />{a.tag} · {a.serial_number || 'no serial'}</div></div>
                    </div>
                  </td>
                  <td className="td text-slate-500">{a.category_name || '—'}</td>
                  <td className="td text-slate-500">{a.location || '—'}</td>
                  <td className="td">{a.holder_name ? <span className="inline-flex items-center gap-1.5 text-slate-700">{a.overdue && <span className="h-1.5 w-1.5 rounded-full bg-rose-500" title="Overdue" />}{a.holder_name}</span> : <span className="text-slate-400">—</span>}</td>
                  <td className="td tabular-nums text-slate-600">{money(a.acquisition_cost)}</td>
                  <td className="td"><StatusBadge value={a.status} /></td>
                  <td className="td text-right"><Icon name="eye" className="w-4.5 h-4.5 text-slate-300 inline" /></td>
                </tr>
              ))}
            </Table>}
        </div>
      )}

      {edit && <AssetModal asset={edit} cats={cats} depts={depts} onClose={() => setEdit(null)} onSaved={() => { setEdit(null); load(); toast.success('Asset saved.'); }} />}
      {detail && <AssetDetail id={detail} canManage={canManage} onClose={() => setDetail(null)} onEdit={(a) => { setDetail(null); setEdit(a); }} />}
    </div>
  );
}

function AssetModal({ asset, cats, depts, onClose, onSaved }) {
  const isEdit = !!asset.id;
  const [f, setF] = useState({
    name: asset.name || '', category_id: asset.category_id || '', serial_number: asset.serial_number || '',
    acquisition_date: (asset.acquisition_date || '').slice(0, 10), acquisition_cost: asset.acquisition_cost || '',
    condition: asset.condition || 'Good', location: asset.location || '', bookable: !!asset.bookable,
    status: asset.status || 'available', department_id: asset.department_id || '', meta: asset.meta || {},
  });
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  const set = (k) => (e) => setF(s => ({ ...s, [k]: e.target.value }));
  const cat = cats.find(c => String(c.id) === String(f.category_id));
  const save = async () => {
    if (!f.name.trim()) return toast.error('Asset name is required.');
    setBusy(true);
    const body = { ...f, bookable: f.bookable, acquisition_cost: Number(f.acquisition_cost) || 0, category_id: f.category_id || null, department_id: f.department_id || null };
    try { isEdit ? await api.put('/assets/' + asset.id, body) : await api.post('/assets', body); onSaved(); }
    catch (e) { toast.error(e.message); setBusy(false); }
  };
  return (
    <Modal open onClose={onClose} wide title={isEdit ? `Edit ${asset.name}` : 'Register New Asset'} subtitle={isEdit ? asset.tag : 'A unique asset tag is generated automatically.'}
      footer={<><button className="btn-ghost" onClick={onClose}>Cancel</button><button className="btn-primary" onClick={save} disabled={busy}>{busy ? 'Saving…' : isEdit ? 'Save changes' : 'Register asset'}</button></>}>
      <div className="grid sm:grid-cols-2 gap-4">
        <Field label="Asset name" required><input className="input" value={f.name} onChange={set('name')} placeholder="e.g. MacBook Pro 14-inch" autoFocus /></Field>
        <Field label="Category"><Select value={f.category_id} onChange={set('category_id')}><option value="">Select category</option>{cats.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</Select></Field>
        <Field label="Serial number"><input className="input" value={f.serial_number} onChange={set('serial_number')} placeholder="Manufacturer serial" /></Field>
        <Field label="Location"><input className="input" value={f.location} onChange={set('location')} placeholder="e.g. HQ - Floor 3" /></Field>
        <Field label="Acquisition date"><input className="input" type="date" value={f.acquisition_date} onChange={set('acquisition_date')} /></Field>
        <Field label="Acquisition cost" hint="For ranking & reports only"><input className="input" type="number" min="0" value={f.acquisition_cost} onChange={set('acquisition_cost')} placeholder="0" /></Field>
        <Field label="Condition"><Select value={f.condition} onChange={set('condition')}>{['Excellent', 'Good', 'Fair', 'Poor', 'Damaged'].map(c => <option key={c}>{c}</option>)}</Select></Field>
        <Field label="Department"><Select value={f.department_id} onChange={set('department_id')}><option value="">Unassigned</option>{depts.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}</Select></Field>
        {isEdit && <Field label="Status"><Select value={f.status} onChange={set('status')}>{STATUSES.map(s => <option key={s} value={s}>{s.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())}</option>)}</Select></Field>}
        {cat && cat.custom_fields.length > 0 && cat.custom_fields.map(cf => (
          <Field key={cf} label={cf}><input className="input" value={f.meta[cf] || ''} onChange={(e) => setF(s => ({ ...s, meta: { ...s.meta, [cf]: e.target.value } }))} /></Field>
        ))}
      </div>
      <label className="mt-4 flex items-center gap-3 rounded-xl border border-slate-200 px-3.5 py-3 cursor-pointer hover:bg-slate-50">
        <input type="checkbox" className="h-4 w-4 rounded accent-brand-600" checked={f.bookable} onChange={(e) => setF(s => ({ ...s, bookable: e.target.checked }))} />
        <span><span className="block text-sm font-semibold text-slate-800">Shared / bookable resource</span><span className="block text-xs text-slate-400">Enable time-slot booking for this asset (rooms, vehicles, shared equipment).</span></span>
      </label>
    </Modal>
  );
}

function AssetDetail({ id, canManage, onClose, onEdit }) {
  const [a, setA] = useState(null);
  useEffect(() => { api.get('/assets/' + id).then(setA); }, [id]);
  return (
    <Modal open onClose={onClose} wide title={a ? a.name : 'Asset'} subtitle={a ? `${a.tag} · ${a.category_name || 'Uncategorized'}` : ''}
      footer={canManage && a ? <><button className="btn-ghost" onClick={onClose}>Close</button><button className="btn-primary" onClick={() => onEdit(a)}>Edit asset</button></> : <button className="btn-ghost" onClick={onClose}>Close</button>}>
      {!a ? <Loading /> : (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge value={a.status} />
            <span className="pill bg-slate-100 text-slate-600">Condition: {a.condition}</span>
            {a.bookable ? <span className="pill bg-violet-50 text-violet-600">Bookable</span> : null}
          </div>
          <div className="grid sm:grid-cols-2 gap-x-6 gap-y-3 text-sm">
            <Detail k="Serial number" v={a.serial_number || '—'} />
            <Detail k="Location" v={a.location || '—'} />
            <Detail k="Department" v={a.department_name || '—'} />
            <Detail k="Acquisition date" v={fmtDate(a.acquisition_date)} />
            <Detail k="Acquisition cost" v={money(a.acquisition_cost)} />
            {Object.entries(a.meta || {}).map(([k, v]) => <Detail key={k} k={k} v={v || '—'} />)}
          </div>
          <History title="Allocation history" empty="Never allocated." icon="transfer">
            {a.allocations.map(al => (
              <li key={al.id} className="flex items-center gap-3 py-2.5">
                <Avatar name={al.user_name} size="sm" />
                <div className="flex-1 min-w-0"><div className="text-sm font-medium text-slate-700">{al.user_name || 'Department'}</div><div className="text-xs text-slate-400">{fmtDateTime(al.allocated_at)}{al.returned_at ? ` → returned ${fmtDateTime(al.returned_at)}` : ''}</div></div>
                <StatusBadge value={al.status} />
              </li>
            ))}
          </History>
          <History title="Maintenance history" empty="No maintenance recorded." icon="wrench">
            {a.maintenance.map(m => (
              <li key={m.id} className="flex items-start gap-3 py-2.5">
                <span className="grid place-items-center h-7 w-7 rounded-lg bg-amber-50 text-amber-600 flex-shrink-0"><Icon name="wrench" className="w-3.5 h-3.5" /></span>
                <div className="flex-1 min-w-0"><div className="text-sm text-slate-700">{m.description}</div><div className="text-xs text-slate-400">{m.raised_by_name} · {fmtDateTime(m.created_at)}</div></div>
                <StatusBadge value={m.status} />
              </li>
            ))}
          </History>
        </div>
      )}
    </Modal>
  );
}
const Detail = ({ k, v }) => <div><div className="text-xs text-slate-400">{k}</div><div className="font-medium text-slate-700">{v}</div></div>;
function History({ title, icon, empty, children }) {
  const has = children && children.length > 0;
  return (
    <div>
      <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-400 mb-1"><Icon name={icon} className="w-4 h-4" /> {title}</div>
      {has ? <ul className="divide-y divide-slate-50">{children}</ul> : <div className="text-sm text-slate-400 py-3">{empty}</div>}
    </div>
  );
}
