import { useEffect, useState } from 'react';
import { api } from '../api';
import { useAuth, useToast } from '../store';
import Icon from '../icons';
import { PageHeader, Table, Modal, Field, Select, StatusBadge, Loading, EmptyState, Avatar, fmtDate } from '../ui';
import styles from './Audit.module.css';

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
        {canCreate && (
          <button className={styles.btnPrimary} onClick={() => setCreate(true)}>
            <Icon name="plus" style={{ width: '1rem', height: '1rem' }} /> New Audit Cycle
          </button>
        )}
      </PageHeader>

      {!cycles ? <Loading /> : cycles.length === 0 ? (
        <div className={styles.card}>
          <EmptyState icon="audit" title="No audit cycles yet" subtitle={canCreate ? 'Create a cycle to verify a department, location, or the full register.' : 'Audit cycles will appear here once an admin creates one.'} />
        </div>
      ) : (
        <div className={styles.grid}>
          {cycles.map(c => {
            const pct = c.total ? Math.round((c.checked / c.total) * 100) : 0;
            return (
              <button key={c.id} onClick={() => setOpenId(c.id)} className={styles.cardClick}>
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '0.75rem', width: '100%' }}>
                  <div style={{ fontWeight: 600, color: 'var(--ink)' }}>{c.name}</div>
                  <StatusBadge value={c.status} />
                </div>
                <div style={{ fontSize: '0.75rem', color: 'var(--ink-soft)', marginTop: '0.25rem', textTransform: 'capitalize' }}>
                  {c.scope_type}{c.scope_value ? ` · ${c.scope_value}` : ''}
                </div>
                <div style={{ marginTop: '1rem', width: '100%' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.75rem', color: 'var(--ink-soft)', marginBottom: '0.375rem' }}>
                    <span>{c.checked}/{c.total} verified</span>
                    <span style={{ fontWeight: 600 }}>{pct}%</span>
                  </div>
                  <div className={styles.progressTrack}>
                    <div className={styles.progressFill} style={{ width: `${pct}%` }} />
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '1rem', width: '100%' }}>
                  <div style={{ display: 'flex', marginLeft: '0.25rem' }}>
                    {c.auditors.slice(0, 4).map((a, i) => (
                      <div key={a.id} style={{ marginLeft: i > 0 ? '-0.5rem' : '0', zIndex: 10 - i }}>
                        <Avatar name={a.name} size="sm" />
                      </div>
                    ))}
                    {c.auditors.length === 0 && <span style={{ fontSize: '0.75rem', color: 'var(--ink-soft)' }}>No auditors</span>}
                  </div>
                  {c.discrepancies > 0 && (
                    <span className="pill" style={{ backgroundColor: 'rgba(214, 69, 69, 0.1)', color: 'var(--status-lost)', border: '1px solid rgba(214, 69, 69, 0.15)', fontSize: '0.75rem' }}>
                      {c.discrepancies} discrepancies
                    </span>
                  )}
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
    try {
      const r = await api.post(`/audits/${id}/close`);
      toast.success(`Audit closed — ${r.discrepancies} discrepancies applied.`);
      load();
    }
    catch (e) { toast.error(e.message); } finally { setBusy(false); }
  };

  if (!c) return <Loading label="Loading audit" />;
  const checked = c.items.filter(i => i.status !== 'pending').length;
  const pct = c.items.length ? Math.round((checked / c.items.length) * 100) : 0;
  const closed = c.status === 'closed';

  return (
    <div>
      <button onClick={onBack} className={styles.btnSubtle} style={{ display: 'inline-flex', alignItems: 'center', gap: '0.375rem', marginBottom: '1rem', padding: '0.25rem 0.5rem' }}>
        <Icon name="chevron" style={{ width: '1rem', height: '1rem', transform: 'rotate(90deg)' }} /> Back to audits
      </button>
      <PageHeader title={c.name} subtitle={`${c.scope_type}${c.scope_value ? ` · ${c.scope_value}` : ''} · ${c.items.length} assets in scope`}>
        <StatusBadge value={c.status} />
        {canClose && !closed && (
          <button className={styles.btnPrimary} onClick={close} disabled={busy}>
            {busy ? 'Closing…' : 'Close cycle'}
          </button>
        )}
      </PageHeader>

      <div className={styles.card} style={{ padding: '1.25rem', marginBottom: '1.25rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.875rem', marginBottom: '0.5rem' }}>
          <span style={{ color: 'var(--ink-soft)' }}>Progress</span>
          <span style={{ fontWeight: 600, color: 'var(--ink)' }}>{checked}/{c.items.length} checked · {pct}%</span>
        </div>
        <div className={styles.progressTrack} style={{ height: '0.625rem' }}>
          <div className={styles.progressFill} style={{ width: `${pct}%` }} />
        </div>
      </div>

      <div className={styles.card}>
        <Table columns={[{ label: 'Asset' }, { label: 'Location' }, { label: 'Auditor' }, { label: 'Result' }, { label: '', right: true }]}>
          {c.items.map(it => (
            <tr key={it.id} className="tr">
              <td className="td">
                <div style={{ fontWeight: 600, color: 'var(--ink)' }}>{it.asset_name}</div>
                <div style={{ fontSize: '0.75rem', color: 'var(--ink-soft)' }}>{it.tag}</div>
              </td>
              <td className="td" style={{ color: 'var(--ink-soft)' }}>{it.location || '—'}</td>
              <td className="td" style={{ color: 'var(--ink-soft)' }}>{it.auditor_name || '—'}</td>
              <td className="td"><StatusBadge value={it.status} /></td>
              <td className="td" style={{ textAlign: 'right' }}>
                {closed ? (
                  <span style={{ fontSize: '0.75rem', color: 'var(--ink-soft)' }}>Locked</span>
                ) : (
                  <span style={{ display: 'inline-flex', gap: '0.375rem', justifyContent: 'flex-end' }}>
                    <button
                      className={styles.btnSubtle}
                      style={it.status === 'verified' ? { backgroundColor: 'rgba(47, 158, 91, 0.1)', color: 'var(--status-available)' } : undefined}
                      onClick={() => mark(it, 'verified')}
                      title="Verified"
                    >
                      Verify
                    </button>
                    <button
                      className={styles.btnSubtle}
                      style={it.status === 'damaged' ? { backgroundColor: 'rgba(217, 154, 27, 0.1)', color: 'var(--status-maintenance)' } : undefined}
                      onClick={() => mark(it, 'damaged')}
                      title="Damaged"
                    >
                      Damaged
                    </button>
                    <button
                      className={styles.btnSubtle}
                      style={it.status === 'missing' ? { backgroundColor: 'rgba(214, 69, 69, 0.1)', color: 'var(--status-lost)' } : undefined}
                      onClick={() => mark(it, 'missing')}
                      title="Missing"
                    >
                      Missing
                    </button>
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
      footer={<><button className={styles.btnGhost} onClick={onClose}>Cancel</button><button className={styles.btnPrimary} onClick={save} disabled={busy}>{busy ? 'Creating…' : 'Create cycle'}</button></>}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        <Field label="Cycle name" required>
          <input className={styles.formInput} value={f.name} onChange={set('name')} placeholder="Q3 IT Equipment Audit" autoFocus />
        </Field>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
          <Field label="Scope">
            <Select value={f.scope_type} onChange={(e) => { set('scope_type')(e); setF(s => ({ ...s, scope_value: '' })); }}>
              <option value="all">Entire register</option>
              <option value="department">By department</option>
              <option value="location">By location</option>
            </Select>
          </Field>
          {f.scope_type === 'department' && (
            <Field label="Department">
              <Select value={f.scope_value} onChange={set('scope_value')}>
                <option value="">Select department</option>
                {depts.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
              </Select>
            </Field>
          )}
          {f.scope_type === 'location' && (
            <Field label="Location contains">
              <input className={styles.formInput} value={f.scope_value} onChange={set('scope_value')} placeholder="e.g. Floor 3" />
            </Field>
          )}
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
          <Field label="Start date"><input className={styles.formInput} type="date" value={f.start_date} onChange={set('start_date')} /></Field>
          <Field label="Target end date"><input className={styles.formInput} type="date" value={f.end_date} onChange={set('end_date')} /></Field>
        </div>
        <Field label="Assign auditors" hint="Selected auditors are notified.">
          <div className={styles.auditorGrid}>
            {eligible.map(u => {
              const isSelected = auditors.includes(u.id);
              return (
                <button
                  key={u.id}
                  type="button"
                  onClick={() => toggle(u.id)}
                  className={`${styles.auditorCard} ${isSelected ? styles.auditorSelected : ''}`}
                >
                  <Avatar name={u.name} size="sm" />
                  <span className={styles.auditorInfo} style={{ display: 'flex', flexDirection: 'column', flex: 1, minWidth: 0 }}>
                    <span style={{ fontSize: '0.875rem', fontWeight: 500, color: 'var(--ink)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{u.name}</span>
                    <span style={{ fontSize: '0.75rem', color: 'var(--ink-soft)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{u.department_name || 'No dept'}</span>
                  </span>
                  {isSelected && <Icon name="check" style={{ width: '1rem', height: '1rem', color: 'var(--brand)', marginLeft: 'auto' }} />}
                </button>
              );
            })}
          </div>
        </Field>
      </div>
    </Modal>
  );
}
