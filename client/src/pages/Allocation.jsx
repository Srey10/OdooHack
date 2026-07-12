import { useEffect, useState } from 'react';
import { api } from '../api';
import { useAuth, useToast } from '../store';
import Icon from '../icons';
import { PageHeader, Tabs, Table, Modal, Field, Select, StatusBadge, Loading, EmptyState, Avatar, fmtDate, fmtDateTime } from '../ui';

export default function Allocation() {
  const { user } = useAuth();
  const canAllocate = ['admin', 'asset_manager', 'dept_head'].includes(user.role);
  const canApprove = ['admin', 'asset_manager', 'dept_head'].includes(user.role);
  const [tab, setTab] = useState('active');
  const [allocs, setAllocs] = useState(null);
  const [transfers, setTransfers] = useState(null);
  const [assets, setAssets] = useState([]);
  const [users, setUsers] = useState([]);
  const [allocate, setAllocate] = useState(false);
  const [returning, setReturning] = useState(null);
  const [transfer, setTransfer] = useState(null);
  const toast = useToast();

  const load = () => { api.get('/allocations').then(setAllocs); api.get('/transfers').then(setTransfers); };
  useEffect(() => { load(); api.get('/assets').then(setAssets); api.get('/users').then(setUsers); }, []);

  const resolveTransfer = async (t, decision) => {
    try { await api.post(`/transfers/${t.id}/resolve`, { decision }); toast.success(`Transfer ${decision}.`); load(); api.get('/assets').then(setAssets); }
    catch (e) { toast.error(e.message); }
  };

  const active = allocs?.filter(a => a.status === 'active') || [];
  const pendingTransfers = transfers?.filter(t => t.status === 'requested') || [];

  return (
    <div>
      <PageHeader title="Allocation & Transfers" subtitle="Manage who holds what. Double-allocation is blocked — transfers route through approval.">
        {canAllocate && <button className="btn-primary" onClick={() => setAllocate(true)}><Icon name="plus" className="w-4 h-4" /> Allocate Asset</button>}
      </PageHeader>

      <Tabs active={tab} onChange={setTab} tabs={[
        { value: 'active', label: `Active (${active.length})` },
        { value: 'transfers', label: `Transfers (${pendingTransfers.length})` },
        { value: 'history', label: 'History' },
      ]} />

      <div className="mt-5">
        {(tab === 'active' || tab === 'history') && (
          <div className="card overflow-hidden">
            {!allocs ? <Loading /> : (() => {
              const list = tab === 'active' ? active : allocs.filter(a => a.status === 'returned');
              if (list.length === 0) return <EmptyState icon="transfer" title={tab === 'active' ? 'No active allocations' : 'No returned allocations yet'} subtitle={tab === 'active' && canAllocate ? 'Allocate an asset to an employee or department to get started.' : undefined} />;
              return (
                <Table columns={[{ label: 'Asset' }, { label: 'Held by' }, { label: 'Allocated' }, { label: 'Expected return' }, { label: 'Status' }, { label: '', right: true }]}>
                  {list.map(a => (
                    <tr key={a.id} className={`hover:bg-slate-50 ${a.overdue ? 'bg-rose-50/30' : ''}`}>
                      <td className="td"><div className="font-semibold text-slate-800">{a.asset_name}</div><div className="text-xs text-slate-400">{a.tag}</div></td>
                      <td className="td"><span className="inline-flex items-center gap-2"><Avatar name={a.user_name} size="sm" />{a.user_name || a.department_name || '—'}</span></td>
                      <td className="td text-slate-500">{fmtDate(a.allocated_at)}</td>
                      <td className="td">{a.expected_return_date ? <span className={a.overdue ? 'text-rose-600 font-semibold' : 'text-slate-500'}>{fmtDate(a.expected_return_date)}{a.overdue && ' · overdue'}</span> : <span className="text-slate-400">—</span>}</td>
                      <td className="td">{a.overdue ? <span className="pill bg-rose-50 text-rose-600 ring-1 ring-inset ring-rose-600/20">Overdue</span> : <StatusBadge value={a.status} />}</td>
                      <td className="td text-right">{a.status === 'active' && <button className="btn-subtle" onClick={() => setReturning(a)}>Return</button>}</td>
                    </tr>
                  ))}
                </Table>
              );
            })()}
          </div>
        )}

        {tab === 'transfers' && (
          <div className="card overflow-hidden">
            {!transfers ? <Loading /> : transfers.length === 0 ? <EmptyState icon="transfer" title="No transfer requests" subtitle="When an asset is already held, users can request a transfer instead." /> :
              <Table columns={[{ label: 'Asset' }, { label: 'From' }, { label: 'To' }, { label: 'Requested by' }, { label: 'Status' }, { label: '', right: true }]}>
                {transfers.map(t => (
                  <tr key={t.id} className="hover:bg-slate-50">
                    <td className="td"><div className="font-semibold text-slate-800">{t.asset_name}</div><div className="text-xs text-slate-400">{t.tag}</div></td>
                    <td className="td text-slate-500">{t.from_name || '—'}</td>
                    <td className="td text-slate-700">{t.to_name || '—'}</td>
                    <td className="td text-slate-500">{t.requested_by_name}</td>
                    <td className="td"><StatusBadge value={t.status} /></td>
                    <td className="td text-right">
                      {t.status === 'requested' && canApprove ? (
                        <div className="flex justify-end gap-2">
                          <button className="btn-ghost !py-1.5 !px-3" onClick={() => resolveTransfer(t, 'rejected')}>Reject</button>
                          <button className="btn-primary !py-1.5 !px-3" onClick={() => resolveTransfer(t, 'approved')}>Approve</button>
                        </div>
                      ) : <span className="text-xs text-slate-400">{t.resolved_at ? fmtDate(t.resolved_at) : 'Awaiting approval'}</span>}
                    </td>
                  </tr>
                ))}
              </Table>}
          </div>
        )}
      </div>

      {allocate && <AllocateModal assets={assets} users={users} onClose={() => setAllocate(false)} onDone={() => { setAllocate(false); load(); api.get('/assets').then(setAssets); }} onTransfer={(a) => { setAllocate(false); setTransfer(a); }} />}
      {returning && <ReturnModal alloc={returning} onClose={() => setReturning(null)} onDone={() => { setReturning(null); load(); api.get('/assets').then(setAssets); }} />}
      {transfer && <TransferModal asset={transfer} users={users} onClose={() => setTransfer(null)} onDone={() => { setTransfer(null); load(); }} />}
    </div>
  );
}

function AllocateModal({ assets, users, onClose, onDone, onTransfer }) {
  const [f, setF] = useState({ asset_id: '', user_id: '', expected_return_date: '' });
  const [busy, setBusy] = useState(false);
  const [conflict, setConflict] = useState(null);
  const toast = useToast();
  const set = (k) => (e) => { setF(s => ({ ...s, [k]: e.target.value })); setConflict(null); };
  const available = assets.filter(a => ['available', 'reserved'].includes(a.status));
  const chosen = assets.find(a => String(a.id) === String(f.asset_id));
  const save = async () => {
    if (!f.asset_id) return toast.error('Select an asset.');
    if (!f.user_id) return toast.error('Select an employee.');
    setBusy(true);
    try {
      await api.post('/allocations', { asset_id: Number(f.asset_id), user_id: Number(f.user_id), expected_return_date: f.expected_return_date ? f.expected_return_date + ' 00:00:00' : null });
      toast.success('Asset allocated.'); onDone();
    } catch (e) {
      setBusy(false);
      if (e.data && e.data.conflict) setConflict(e.data);
      else toast.error(e.message);
    }
  };
  return (
    <Modal open onClose={onClose} title="Allocate Asset" subtitle="Assign an asset to an employee. Already-held assets are blocked."
      footer={<><button className="btn-ghost" onClick={onClose}>Cancel</button><button className="btn-primary" onClick={save} disabled={busy}>{busy ? 'Allocating…' : 'Allocate'}</button></>}>
      <div className="space-y-4">
        <Field label="Asset" required><Select value={f.asset_id} onChange={set('asset_id')}>
          <option value="">Select an available asset</option>
          {available.map(a => <option key={a.id} value={a.id}>{a.name} · {a.tag}</option>)}
        </Select></Field>
        {chosen && <div className="text-xs text-slate-400 -mt-2">Current status: <StatusBadge value={chosen.status} /></div>}
        <Field label="Assign to" required><Select value={f.user_id} onChange={set('user_id')}>
          <option value="">Select an employee</option>
          {users.filter(u => u.status === 'active').map(u => <option key={u.id} value={u.id}>{u.name} · {u.department_name || 'No dept'}</option>)}
        </Select></Field>
        <Field label="Expected return date" hint="Optional — overdue items are auto-flagged"><input className="input" type="date" value={f.expected_return_date} onChange={set('expected_return_date')} /></Field>
        {conflict && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5">
            <div className="flex items-start gap-2 text-sm text-amber-800"><Icon name="alert" className="w-4.5 h-4.5 mt-0.5 flex-shrink-0" /><div>This asset is currently held by <strong>{conflict.holder}</strong>. You can request a transfer instead.</div></div>
            <button className="btn-primary !py-2 mt-3 w-full" onClick={() => onTransfer(chosen)}><Icon name="transfer" className="w-4 h-4" /> Raise Transfer Request</button>
          </div>
        )}
      </div>
    </Modal>
  );
}

function ReturnModal({ alloc, onClose, onDone }) {
  const [f, setF] = useState({ condition: 'Good', notes: '' });
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  const save = async () => {
    setBusy(true);
    try { await api.post(`/allocations/${alloc.id}/return`, f); toast.success('Return recorded. Asset is now available.'); onDone(); }
    catch (e) { toast.error(e.message); setBusy(false); }
  };
  return (
    <Modal open onClose={onClose} title="Return Asset" subtitle={`${alloc.asset_name} · ${alloc.tag}`}
      footer={<><button className="btn-ghost" onClick={onClose}>Cancel</button><button className="btn-primary" onClick={save} disabled={busy}>{busy ? 'Saving…' : 'Confirm return'}</button></>}>
      <div className="space-y-4">
        <Field label="Condition on check-in"><Select value={f.condition} onChange={(e) => setF(s => ({ ...s, condition: e.target.value }))}>{['Excellent', 'Good', 'Fair', 'Poor', 'Damaged'].map(c => <option key={c}>{c}</option>)}</Select></Field>
        <Field label="Check-in notes"><textarea className="input min-h-[90px]" value={f.notes} onChange={(e) => setF(s => ({ ...s, notes: e.target.value }))} placeholder="Any observations on the asset's condition…" /></Field>
      </div>
    </Modal>
  );
}

function TransferModal({ asset, users, onClose, onDone }) {
  const [f, setF] = useState({ to_user_id: '', reason: '' });
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  const save = async () => {
    if (!f.to_user_id) return toast.error('Select who should receive the asset.');
    setBusy(true);
    try { await api.post('/transfers', { asset_id: asset.id, to_user_id: Number(f.to_user_id), reason: f.reason }); toast.success('Transfer request submitted for approval.'); onDone(); }
    catch (e) { toast.error(e.message); setBusy(false); }
  };
  return (
    <Modal open onClose={onClose} title="Request Transfer" subtitle={`${asset.name} · ${asset.tag}`}
      footer={<><button className="btn-ghost" onClick={onClose}>Cancel</button><button className="btn-primary" onClick={save} disabled={busy}>{busy ? 'Submitting…' : 'Submit request'}</button></>}>
      <div className="space-y-4">
        <Field label="Transfer to" required><Select value={f.to_user_id} onChange={(e) => setF(s => ({ ...s, to_user_id: e.target.value }))}>
          <option value="">Select recipient</option>{users.filter(u => u.status === 'active').map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
        </Select></Field>
        <Field label="Reason"><textarea className="input min-h-[80px]" value={f.reason} onChange={(e) => setF(s => ({ ...s, reason: e.target.value }))} placeholder="Why is this transfer needed?" /></Field>
      </div>
    </Modal>
  );
}
