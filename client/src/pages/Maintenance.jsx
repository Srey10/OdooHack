import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../api';
import { useAuth, useToast } from '../store';
import Icon from '../icons';
import { PageHeader, Tabs, Table, Modal, Field, Select, StatusBadge, Priority, Loading, EmptyState, Avatar, fmtDate } from '../ui';
import styles from './Maintenance.module.css';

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
  
  useEffect(() => {
    load();
    api.get('/assets').then(setAssets);
  }, []);

  useEffect(() => {
    if (params.get('new')) {
      setRaise(true);
      params.delete('new');
      setParams(params, { replace: true });
    }
  }, [params, setParams]);

  const transition = async (m, to) => {
    try {
      await api.post(`/maintenance/${m.id}/transition`, { to });
      toast.success(`Request ${to.replace('_', ' ')}.`);
      load();
      api.get('/assets').then(setAssets);
    } catch (e) {
      toast.error(e.message);
    }
  };

  const filtered = useMemo(() => {
    if (!rows) return [];
    if (tab === 'open') return rows.filter((m) => OPEN_STATUSES.includes(m.status));
    if (tab === 'resolved') return rows.filter((m) => m.status === 'resolved');
    return rows.filter((m) => m.status === 'rejected');
  }, [rows, tab]);

  const counts = useMemo(
    () => ({
      open: rows?.filter((m) => OPEN_STATUSES.includes(m.status)).length || 0,
      resolved: rows?.filter((m) => m.status === 'resolved').length || 0,
      rejected: rows?.filter((m) => m.status === 'rejected').length || 0,
    }),
    [rows]
  );

  return (
    <div>
      <PageHeader
        title="Maintenance"
        subtitle="Report issues, route them through approval, assign technicians and track repairs to resolution."
      >
        <button className={styles.btnPrimary} onClick={() => setRaise(true)}>
          <Icon name="plus" style={{ width: '1rem', height: '1rem' }} /> Raise Request
        </button>
      </PageHeader>

      <Tabs
        active={tab}
        onChange={setTab}
        tabs={[
          { value: 'open', label: `Open (${counts.open})` },
          { value: 'resolved', label: `Resolved (${counts.resolved})` },
          { value: 'rejected', label: `Rejected (${counts.rejected})` },
        ]}
      />

      <div className={`${styles.card} mt-5`}>
        {!rows ? (
          <Loading />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon="wrench"
            title="Nothing here"
            subtitle={
              tab === 'open'
                ? 'No open maintenance requests. Raise one when an asset needs attention.'
                : undefined
            }
          />
        ) : (
          <Table
            columns={[
              { label: 'Asset' },
              { label: 'Issue' },
              { label: 'Priority' },
              { label: 'Raised by' },
              { label: 'Technician' },
              { label: 'Status' },
              { label: '', right: true },
            ]}
          >
            {filtered.map((m) => (
              <tr key={m.id} className="tr" style={{ verticalAlign: 'top' }}>
                <td className="td">
                  <div style={{ fontWeight: 600, color: 'var(--ink)' }}>{m.asset_name}</div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--ink-soft)' }}>{m.tag}</div>
                </td>
                <td className="td" style={{ color: 'var(--ink-soft)', maxWidth: '18rem' }}>
                  <div style={{ display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{m.description}</div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--ink-soft)', marginTop: '0.125rem' }}>{fmtDate(m.created_at)}</div>
                </td>
                <td className="td">
                  <Priority value={m.priority} />
                </td>
                <td className="td">
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', color: 'var(--ink-soft)' }}>
                    <Avatar name={m.raised_by_name} size="sm" />
                    {m.raised_by_name}
                  </span>
                </td>
                <td className="td" style={{ color: 'var(--ink-soft)' }}>{m.technician || '—'}</td>
                <td className="td">
                  <StatusBadge value={m.status} />
                </td>
                <td className="td" style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                  {canManage ? (
                    <Actions m={m} onTransition={transition} onAssign={() => setAssign(m)} />
                  ) : (
                    <span style={{ fontSize: '0.75rem', color: 'var(--ink-soft)' }}>—</span>
                  )}
                </td>
              </tr>
            ))}
          </Table>
        )}
      </div>

      {raise && (
        <RaiseModal
          assets={assets}
          onClose={() => setRaise(false)}
          onDone={() => {
            setRaise(false);
            load();
          }}
        />
      )}
      {assign && (
        <AssignModal
          m={assign}
          onClose={() => setAssign(null)}
          onDone={() => {
            setAssign(null);
            load();
            api.get('/assets').then(setAssets);
          }}
        />
      )}
    </div>
  );
}

function Actions({ m, onTransition, onAssign }) {
  if (m.status === 'pending')
    return (
      <span style={{ display: 'inline-flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
        <button
          className={styles.btnGhost}
          style={{ padding: '0.375rem 0.75rem' }}
          onClick={() => onTransition(m, 'rejected')}
        >
          Reject
        </button>
        <button
          className={styles.btnPrimary}
          style={{ padding: '0.375rem 0.75rem' }}
          onClick={() => onTransition(m, 'approved')}
        >
          Approve
        </button>
      </span>
    );
  if (m.status === 'approved')
    return (
      <button
        className={styles.btnPrimary}
        style={{ padding: '0.375rem 0.75rem' }}
        onClick={onAssign}
      >
        Assign Technician
      </button>
    );
  if (m.status === 'technician_assigned')
    return (
      <button
        className={styles.btnPrimary}
        style={{ padding: '0.375rem 0.75rem' }}
        onClick={() => onTransition(m, 'in_progress')}
      >
        Start Work
      </button>
    );
  if (m.status === 'in_progress')
    return (
      <button
        className={styles.btnPrimary}
        style={{ padding: '0.375rem 0.75rem' }}
        onClick={() => onTransition(m, 'resolved')}
      >
        Mark Resolved
      </button>
    );
  return (
    <span style={{ fontSize: '0.75rem', color: 'var(--ink-soft)' }}>
      {m.resolved_at ? fmtDate(m.resolved_at) : '—'}
    </span>
  );
}

function RaiseModal({ assets, onClose, onDone }) {
  const [f, setF] = useState({ asset_id: '', description: '', priority: 'medium' });
  const [busy, setBusy] = useState(false);
  const toast = useToast();

  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }));

  const eligible = assets.filter((a) => !['disposed', 'retired'].includes(a.status));

  const save = async () => {
    if (!f.asset_id) return toast.error('Select the affected asset.');
    if (!f.description.trim()) return toast.error('Describe the issue.');
    setBusy(true);
    try {
      await api.post('/maintenance', {
        asset_id: Number(f.asset_id),
        description: f.description,
        priority: f.priority,
      });
      toast.success('Maintenance request submitted for approval.');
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
      title="Raise Maintenance Request"
      subtitle="Report an issue. Asset managers review and approve before work begins."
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
        <Field label="Asset" required>
          <Select value={f.asset_id} onChange={set('asset_id')}>
            <option value="">Select the affected asset</option>
            {eligible.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name} · {a.tag}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Priority">
          <Select value={f.priority} onChange={set('priority')}>
            {['low', 'medium', 'high', 'critical'].map((p) => (
              <option key={p} value={p}>
                {p[0].toUpperCase() + p.slice(1)}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Describe the issue" required>
          <textarea
            className={styles.formInput}
            style={{ minHeight: '110px', resize: 'vertical' }}
            value={f.description}
            onChange={set('description')}
            placeholder="What's wrong with the asset? Include any relevant detail…"
          />
        </Field>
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
    try {
      await api.post(`/maintenance/${m.id}/transition`, { to: 'technician_assigned', technician });
      toast.success('Technician assigned.');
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
      title="Assign Technician"
      subtitle={`${m.asset_name} · ${m.tag}`}
      footer={
        <>
          <button className={styles.btnGhost} onClick={onClose}>
            Cancel
          </button>
          <button className={styles.btnPrimary} onClick={save} disabled={busy}>
            {busy ? 'Assigning…' : 'Assign'}
          </button>
        </>
      }
    >
      <Field label="Technician name" required>
        <input
          className={styles.formInput}
          value={technician}
          onChange={(e) => setTechnician(e.target.value)}
          placeholder="e.g. Marcus Lee — IT Support"
          autoFocus
        />
      </Field>
    </Modal>
  );
}
