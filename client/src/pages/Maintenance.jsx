import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../api';
import { useAuth, useToast } from '../store';
import Icon from '../icons';
import { PageHeader, Tabs, Table, Modal, Field, Select, StatusBadge, Priority, Loading, EmptyState, Avatar, fmtDate, fmtDateTime } from '../ui';

const OPEN_STATUSES = ['pending', 'approved', 'technician_assigned', 'in_progress'];

export default function Maintenance() {
  const { user } = useAuth();
  const canManage = ['admin', 'asset_manager'].includes(user.role);
  const [rows, setRows] = useState(null);
  const [assets, setAssets] = useState([]);
  const [tab, setTab] = useState('open');
  const [raise, setRaise] = useState(false);
  const [assign, setAssign] = useState(null);
  const [params, setParams] = useSearchParams();
  const toast = useToast();

  const load = () => api.get('/maintenance').then(setRows);
  useEffect(() => { load(); api.get('/assets').then(setAssets); }, []);
  useEffect(() => { if (params.get('new')) { setRaise(true); params.delete('new'); setParams(params, { replace: true }); } }, []);

  const transition = async (m, to) => {
    try { await api.post(`/maintenance/${m.id}/transition`, { to }); toast.success(`Request ${to.replace('_', ' ')}.`); load(); api.get('/assets').then(setAssets); }
    catch (e) { toast.error(e.message); }
  };

  const filtered = useMemo(() => {
    if (!rows) return [];
    if (tab === 'open') return rows.filter(m => OPEN_STATUSES.includes(m.status));
    if (tab === 'resolved') return rows.filter(m => m.status === 'resolved');
    return rows.filter(m => m.status === 'rejected');
  }, [rows, tab]);

  const counts = useMemo(() => ({
    open: rows?.filter(m => OPEN_STATUSES.includes(m.status)).length || 0,
    resolved: rows?.filter(m => m.status === 'resolved').length || 0,
    rejected: rows?.filter(m => m.status === 'rejected').length || 0,
  }), [rows]);

  return (
    <div>
      <PageHeader title="Maintenance" subtitle="Report issues, route them through approval, assign technicians and track repairs to resolution.">
        <button className="btn-primary" onClick={() => setRaise(true)}><Icon name="plus" className="w-4 h-4" /> Raise Request</button>
      </PageHeader>

      <Tabs active={tab} onChange={setTab} tabs={[
        { value: 'open', label: `Open (${counts.open})` },
        { value: 'resolved', label: `Resolved (${counts.resolved})` },
        { value: 'rejected', label: `Rejected (${counts.rejected})` },
      ]} />

      <div className="card overflow-hidden mt-5">
        {!rows ? <Loading /> : filtered.length === 0 ? (
          <EmptyState icon="wrench" title="Nothing here" subtitle={tab === 'open' ? 'No open maintenance requests. Raise one when an asset needs attention.' : undefined} />
        ) : (
          <Table columns={[{ label: 'Asset' }, { label: 'Issue' }, { label: 'Priority' }, { label: 'Raised by' }, { label: 'Technician' }, { label: 'Status' }, { label: '', right: true }]}>
            {filtered.map(m => (
              <tr key={m.id} className="hover:bg-slate-50 align-top">
                <td className="td"><div className="font-semibold text-slate-800">{m.asset_name}</div><div className="text-xs text-slate-400">{m.tag}</div></td>
                <td className="td text-slate-600 max-w-[280px]"><div className="line-clamp-2">{m.description}</div><div className="text-xs text-slate-400 mt-0.5">{fmtDate(m.created_at)}</div></td>
                <td className="td"><Priority value={m.priority} /></td>
                <td className="td"><span className="inline-flex items-center gap-2 text-slate-600"><Avatar name={m.raised_by_name} size="sm" />{m.raised_by_name}</span></td>
                <td className="td text-slate-500">{m.technician || '—'}</td>
                <td className="td"><StatusBadge value={m.status} /></td>
                <td className="td text-right whitespace-nowrap">
                  {canManage ? <Actions m={m} onTransition={transition} onAssign={() => setAssign(m)} /> : <span className="text-xs text-slate-400">—</span>}
                </td>
              </tr>
            ))}
          </Table>
        )}
      </div>

      {raise && <RaiseModal assets={assets} onClose={() => setRaise(false)} onDone={() => { setRaise(false); load(); }} />}
      {assign && <AssignModal m={assign} onClose={() => setAssign(null)} onDone={() => { setAssign(null); load(); api.get('/assets').then(setAssets); }} />}
    </div>
  );
}

function Actions({ m, onTransition, onAssign }) {
  if (m.status === 'pending') return (
    <span className="inline-flex gap-2 justify-end">
      <button className="btn-ghost !py-1.5 !px-3" onClick={() => onTransition(m, 'rejected')}>Reject</button>
      <button className="btn-primary !py-1.5 !px-3" onClick={() => onTransition(m, 'approved')}>Approve</button>
    </span>
  );
  if (m.status === 'approved') return <button className="btn-primary !py-1.5 !px-3" onClick={onAssign}>Assign Technician</button>;
  if (m.status === 'technician_assigned') return <button className="btn-primary !py-1.5 !px-3" onClick={() => onTransition(m, 'in_progress')}>Start Work</button>;
  if (m.status === 'in_progress') return <button className="btn-primary !py-1.5 !px-3" onClick={() => onTransition(m, 'resolved')}>Mark Resolved</button>;
  return <span className="text-xs text-slate-400">{m.resolved_at ? fmtDate(m.resolved_at) : '—'}</span>;
}

function RaiseModal({ assets, onClose, onDone }) {
  const [f, setF] = useState({ asset_id: '', description: '', priority: 'medium' });
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  const set = (k) => (e) => setF(s => ({ ...s, [k]: e.target.value }));
  const eligible = assets.filter(a => !['disposed', 'retired'].includes(a.status));
  const save = async () => {
    if (!f.asset_id) return toast.error('Select the affected asset.');
    if (!f.description.trim()) return toast.error('Describe the issue.');
    setBusy(true);
    try { await api.post('/maintenance', { asset_id: Number(f.asset_id), description: f.description, priority: f.priority }); toast.success('Maintenance request submitted for approval.'); onDone(); }
    catch (e) { toast.error(e.message); setBusy(false); }
  };
  return (
    <Modal open onClose={onClose} title="Raise Maintenance Request" subtitle="Report an issue. Asset managers review and approve before work begins."
      footer={<><button className="btn-ghost" onClick={onClose}>Cancel</button><button className="btn-primary" onClick={save} disabled={busy}>{busy ? 'Submitting…' : 'Submit request'}</button></>}>
      <div className="space-y-4">
        <Field label="Asset" required><Select value={f.asset_id} onChange={set('asset_id')}>
          <option value="">Select the affected asset</option>
          {eligible.map(a => <option key={a.id} value={a.id}>{a.name} · {a.tag}</option>)}
        </Select></Field>
        <Field label="Priority"><Select value={f.priority} onChange={set('priority')}>{['low', 'medium', 'high', 'critical'].map(p => <option key={p} value={p}>{p[0].toUpperCase() + p.slice(1)}</option>)}</Select></Field>
        <Field label="Describe the issue" required><textarea className="input min-h-[110px]" value={f.description} onChange={set('description')} placeholder="What's wrong with the asset? Include any relevant detail…" /></Field>
      </div>
    </Modal>
  );
}

function AssignModal({ m, onClose, onDone }) {
  const [technician, setTechnician] = useState(m.technician || '');
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  const save = async () => {
    if (!technician.trim()) return toast.error('Enter a technician name.');
    setBusy(true);
    try { await api.post(`/maintenance/${m.id}/transition`, { to: 'technician_assigned', technician }); toast.success('Technician assigned.'); onDone(); }
    catch (e) { toast.error(e.message); setBusy(false); }
  };
  return (
    <Modal open onClose={onClose} title="Assign Technician" subtitle={`${m.asset_name} · ${m.tag}`}
      footer={<><button className="btn-ghost" onClick={onClose}>Cancel</button><button className="btn-primary" onClick={save} disabled={busy}>{busy ? 'Assigning…' : 'Assign'}</button></>}>
      <Field label="Technician name" required><input className="input" value={technician} onChange={(e) => setTechnician(e.target.value)} placeholder="e.g. Marcus Lee — IT Support" autoFocus /></Field>
    </Modal>
  );
}
