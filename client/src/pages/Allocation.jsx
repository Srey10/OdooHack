import { useEffect, useState } from 'react';
import { api } from '../api';
import { useAuth, useToast } from '../store';
import Icon from '../icons';
import { PageHeader, Tabs, Table, Modal, Field, Select, StatusBadge, Loading, EmptyState, Avatar, fmtDate, fmtDateTime } from '../ui';
import styles from './Allocation.module.css';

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

  const load = () => {
    api.get('/allocations').then(setAllocs);
    api.get('/transfers').then(setTransfers);
  };
  useEffect(() => {
    load();
    api.get('/assets').then(setAssets);
    api.get('/users').then(setUsers);
  }, []);

  const resolveTransfer = async (t, decision) => {
    try {
      await api.post(`/transfers/${t.id}/resolve`, { decision });
      toast.success(`Transfer ${decision}.`);
      load();
      api.get('/assets').then(setAssets);
    } catch (e) {
      toast.error(e.message);
    }
  };

  const active = allocs?.filter((a) => a.status === 'active') || [];
  const pendingTransfers = transfers?.filter((t) => t.status === 'requested') || [];

  return (
    <div>
      <PageHeader
        title="Allocation & Transfers"
        subtitle="Manage who holds what. Double-allocation is blocked — transfers route through approval."
      >
        {canAllocate && (
          <button className={styles.btnPrimary} onClick={() => setAllocate(true)}>
            <Icon name="plus" style={{ width: '1rem', height: '1rem' }} /> Allocate Asset
          </button>
        )}
      </PageHeader>

      <Tabs
        active={tab}
        onChange={setTab}
        tabs={[
          { value: 'active', label: `Active (${active.length})` },
          { value: 'transfers', label: `Transfers (${pendingTransfers.length})` },
          { value: 'history', label: 'History' },
        ]}
      />

      <div style={{ marginTop: '1.25rem' }}>
        {(tab === 'active' || tab === 'history') && (
          <div className={styles.card}>
            {!allocs ? (
              <Loading />
            ) : (() => {
              const list = tab === 'active' ? active : allocs.filter((a) => a.status === 'returned');
              if (list.length === 0)
                return (
                  <EmptyState
                    icon="transfer"
                    title={tab === 'active' ? 'No active allocations' : 'No returned allocations yet'}
                    subtitle={
                      tab === 'active' && canAllocate
                        ? 'Allocate an asset to an employee or department to get started.'
                        : undefined
                    }
                  />
                );
              return (
                <Table
                  columns={[
                    { label: 'Asset' },
                    { label: 'Held by' },
                    { label: 'Allocated' },
                    { label: 'Expected return' },
                    { label: 'Status' },
                    { label: '', right: true },
                  ]}
                >
                  {list.map((a) => (
                    <tr
                      key={a.id}
                      className="tr"
                      style={a.overdue ? { backgroundColor: 'rgba(214, 69, 69, 0.03)' } : undefined}
                    >
                      <td className="td">
                        <div style={{ fontWeight: 600, color: 'var(--ink)' }}>{a.asset_name}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--ink-soft)' }}>{a.tag}</div>
                      </td>
                      <td className="td">
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}>
                          <Avatar name={a.user_name} size="sm" />
                          {a.user_name || a.department_name || '—'}
                        </span>
                      </td>
                      <td className="td" style={{ color: 'var(--ink-soft)' }}>{fmtDate(a.allocated_at)}</td>
                      <td className="td">
                        {a.expected_return_date ? (
                          <span
                            style={
                              a.overdue
                                ? { color: 'var(--status-lost)', fontWeight: 600 }
                                : { color: 'var(--ink-soft)' }
                            }
                          >
                            {fmtDate(a.expected_return_date)}
                            {a.overdue && ' · overdue'}
                          </span>
                        ) : (
                          <span style={{ color: 'var(--ink-soft)' }}>—</span>
                        )}
                      </td>
                      <td className="td">
                        {a.overdue ? (
                          <span
                            className="pill"
                            style={{
                              backgroundColor: 'rgba(214, 69, 69, 0.1)',
                              color: 'var(--status-lost)',
                              fontSize: '0.75rem',
                              fontWeight: 500,
                            }}
                          >
                            Overdue
                          </span>
                        ) : (
                          <StatusBadge value={a.status} />
                        )}
                      </td>
                      <td className="td" style={{ textAlign: 'right' }}>
                        {a.status === 'active' && (
                          <button className={styles.btnSubtle} onClick={() => setReturning(a)}>
                            Return
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </Table>
              );
            })()}
          </div>
        )}

        {tab === 'transfers' && (
          <div className={styles.card}>
            {!transfers ? (
              <Loading />
            ) : transfers.length === 0 ? (
              <EmptyState
                icon="transfer"
                title="No transfer requests"
                subtitle="When an asset is already held, users can request a transfer instead."
              />
            ) : (
              <Table
                columns={[
                  { label: 'Asset' },
                  { label: 'From' },
                  { label: 'To' },
                  { label: 'Requested by' },
                  { label: 'Status' },
                  { label: '', right: true },
                ]}
              >
                {transfers.map((t) => (
                  <tr key={t.id} className="tr">
                    <td className="td">
                      <div style={{ fontWeight: 600, color: 'var(--ink)' }}>{t.asset_name}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--ink-soft)' }}>{t.tag}</div>
                    </td>
                    <td className="td" style={{ color: 'var(--ink-soft)' }}>{t.from_name || '—'}</td>
                    <td className="td" style={{ color: 'var(--ink)' }}>{t.to_name || '—'}</td>
                    <td className="td" style={{ color: 'var(--ink-soft)' }}>{t.requested_by_name}</td>
                    <td className="td">
                      <StatusBadge value={t.status} />
                    </td>
                    <td className="td" style={{ textAlign: 'right' }}>
                      {t.status === 'requested' && canApprove ? (
                        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
                          <button
                            className={styles.btnGhost}
                            style={{ padding: '0.375rem 0.75rem' }}
                            onClick={() => resolveTransfer(t, 'rejected')}
                          >
                            Reject
                          </button>
                          <button
                            className={styles.btnPrimary}
                            style={{ padding: '0.375rem 0.75rem' }}
                            onClick={() => resolveTransfer(t, 'approved')}
                          >
                            Approve
                          </button>
                        </div>
                      ) : (
                        <span style={{ fontSize: '0.75rem', color: 'var(--ink-soft)' }}>
                          {t.resolved_at ? fmtDate(t.resolved_at) : 'Awaiting approval'}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </Table>
            )}
          </div>
        )}
      </div>

      {allocate && (
        <AllocateModal
          assets={assets}
          users={users}
          onClose={() => setAllocate(false)}
          onDone={() => {
            setAllocate(false);
            load();
            api.get('/assets').then(setAssets);
          }}
          onTransfer={(a) => {
            setAllocate(false);
            setTransfer(a);
          }}
        />
      )}
      {returning && (
        <ReturnModal
          alloc={returning}
          onClose={() => setReturning(null)}
          onDone={() => {
            setReturning(null);
            load();
            api.get('/assets').then(setAssets);
          }}
        />
      )}
      {transfer && (
        <TransferModal
          asset={transfer}
          users={users}
          onClose={() => setTransfer(null)}
          onDone={() => {
            setTransfer(null);
            load();
          }}
        />
      )}
    </div>
  );
}

function AllocateModal({ assets, users, onClose, onDone, onTransfer }) {
  const [f, setF] = useState({ asset_id: '', user_id: '', expected_return_date: '' });
  const [busy, setBusy] = useState(false);
  const [conflict, setConflict] = useState(null);
  const toast = useToast();

  const set = (k) => (e) => {
    setF((s) => ({ ...s, [k]: e.target.value }));
    setConflict(null);
  };

  const available = assets.filter((a) => ['available', 'reserved'].includes(a.status));
  const chosen = assets.find((a) => String(a.id) === String(f.asset_id));

  const save = async () => {
    if (!f.asset_id) return toast.error('Select an asset.');
    if (!f.user_id) return toast.error('Select an employee.');
    setBusy(true);
    try {
      await api.post('/allocations', {
        asset_id: Number(f.asset_id),
        user_id: Number(f.user_id),
        expected_return_date: f.expected_return_date ? f.expected_return_date + ' 00:00:00' : null,
      });
      toast.success('Asset allocated.');
      onDone();
    } catch (e) {
      setBusy(false);
      if (e.data && e.data.conflict) setConflict(e.data);
      else toast.error(e.message);
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      title="Allocate Asset"
      subtitle="Assign an asset to an employee. Already-held assets are blocked."
      footer={
        <>
          <button className={styles.btnGhost} onClick={onClose}>
            Cancel
          </button>
          <button className={styles.btnPrimary} onClick={save} disabled={busy}>
            {busy ? 'Allocating…' : 'Allocate'}
          </button>
        </>
      }
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        <Field label="Asset" required>
          <Select value={f.asset_id} onChange={set('asset_id')}>
            <option value="">Select an available asset</option>
            {available.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name} · {a.tag}
              </option>
            ))}
          </Select>
        </Field>
        {chosen && (
          <div style={{ fontSize: '0.75rem', color: 'var(--ink-soft)', marginTop: '-0.5rem' }}>
            Current status: <StatusBadge value={chosen.status} />
          </div>
        )}
        <Field label="Assign to" required>
          <Select value={f.user_id} onChange={set('user_id')}>
            <option value="">Select an employee</option>
            {users
              .filter((u) => u.status === 'active')
              .map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name} · {u.department_name || 'No dept'}
                </option>
              ))}
          </Select>
        </Field>
        <Field label="Expected return date" hint="Optional — overdue items are auto-flagged">
          <input
            className={styles.formInput}
            type="date"
            value={f.expected_return_date}
            onChange={set('expected_return_date')}
          />
        </Field>
        {conflict && (
          <div className={styles.conflictBox}>
            <div className={styles.conflictText}>
              <Icon
                name="alert"
                className={styles.conflictIcon}
                style={{ width: '1.125rem', height: '1.125rem' }}
              />
              <div>
                This asset is currently held by <strong>{conflict.holder}</strong>. You can request
                a transfer instead.
              </div>
            </div>
            <button
              className={styles.btnPrimary}
              style={{ width: '100%', padding: '0.5rem 1rem' }}
              onClick={() => onTransfer(chosen)}
            >
              <Icon name="transfer" style={{ width: '1rem', height: '1rem' }} /> Raise Transfer Request
            </button>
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
    try {
      await api.post(`/allocations/${alloc.id}/return`, f);
      toast.success('Return recorded. Asset is now available.');
      onDone();
    } catch (e) {
      toast.error(e.message);
      setBusy(false);
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      title="Return Asset"
      subtitle={`${alloc.asset_name} · ${alloc.tag}`}
      footer={
        <>
          <button className={styles.btnGhost} onClick={onClose}>
            Cancel
          </button>
          <button className={styles.btnPrimary} onClick={save} disabled={busy}>
            {busy ? 'Saving…' : 'Confirm return'}
          </button>
        </>
      }
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        <Field label="Condition on check-in">
          <Select
            value={f.condition}
            onChange={(e) => setF((s) => ({ ...s, condition: e.target.value }))}
          >
            {['Excellent', 'Good', 'Fair', 'Poor', 'Damaged'].map((c) => (
              <option key={c}>{c}</option>
            ))}
          </Select>
        </Field>
        <Field label="Check-in notes">
          <textarea
            className={styles.formInput}
            style={{ minHeight: '90px', resize: 'vertical' }}
            value={f.notes}
            onChange={(e) => setF((s) => ({ ...s, notes: e.target.value }))}
            placeholder="Any observations on the asset's condition…"
          />
        </Field>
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
    try {
      await api.post('/transfers', {
        asset_id: asset.id,
        to_user_id: Number(f.to_user_id),
        reason: f.reason,
      });
      toast.success('Transfer request submitted for approval.');
      onDone();
    } catch (e) {
      toast.error(e.message);
      setBusy(false);
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      title="Request Transfer"
      subtitle={`${asset.name} · ${asset.tag}`}
      footer={
        <>
          <button className={styles.btnGhost} onClick={onClose}>
            Cancel
          </button>
          <button className={styles.btnPrimary} onClick={save} disabled={busy}>
            {busy ? 'Submitting…' : 'Submit request'}
          </button>
        </>
      }
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        <Field label="Transfer to" required>
          <Select
            value={f.to_user_id}
            onChange={(e) => setF((s) => ({ ...s, to_user_id: e.target.value }))}
          >
            <option value="">Select recipient</option>
            {users
              .filter((u) => u.status === 'active')
              .map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name}
                </option>
              ))}
          </Select>
        </Field>
        <Field label="Reason">
          <textarea
            className={styles.formInput}
            style={{ minHeight: '80px', resize: 'vertical' }}
            value={f.reason}
            onChange={(e) => setF((s) => ({ ...s, reason: e.target.value }))}
            placeholder="Why is this transfer needed?"
          />
        </Field>
      </div>
    </Modal>
  );
}
