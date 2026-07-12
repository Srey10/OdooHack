import { useEffect, useState, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../api';
import { useAuth, useToast } from '../store';
import Icon from '../icons';
import { PageHeader, Table, Modal, Field, Select, StatusBadge, Loading, EmptyState, money, fmtDate, fmtDateTime, Avatar } from '../ui';
import styles from './Assets.module.css';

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
  useEffect(() => { if (params.get('new') && canManage) { setEdit({}); setParams({}, { replace: true }); } }, [params, canManage]);

  const setF = (k) => (e) => setFilters(f => ({ ...f, [k]: e.target.value }));
  const activeFilters = Object.values(filters).filter(Boolean).length;

  return (
    <div>
      <PageHeader title="Asset Directory" subtitle="Register, search and track every asset through its full lifecycle.">
        {canManage && (
          <button className={styles.btnPrimary} onClick={() => setEdit({})}>
            <Icon name="plus" style={{ width: '1rem', height: '1rem' }} /> Register Asset
          </button>
        )}
      </PageHeader>

      <div className={styles.filterCard}>
        <div className={styles.filtersWrapper}>
          <div className={styles.searchWrapper}>
            <Icon name="search" className={styles.searchIcon} style={{ width: '1rem', height: '1rem' }} />
            <input className={styles.searchInput} placeholder="Search by name, tag, serial number or location" value={filters.q} onChange={setF('q')} />
          </div>
          <Select value={filters.status} onChange={setF('status')}>
            <option value="">All statuses</option>
            {STATUSES.map(s => <option key={s} value={s}>{s.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())}</option>)}
          </Select>
          <Select value={filters.category_id} onChange={setF('category_id')}>
            <option value="">All categories</option>
            {cats.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </Select>
          <Select value={filters.department_id} onChange={setF('department_id')}>
            <option value="">All departments</option>
            {depts.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
          </Select>
          <Select value={filters.bookable} onChange={setF('bookable')}>
            <option value="">Any type</option>
            <option value="true">Bookable only</option>
          </Select>
          {activeFilters > 0 && (
            <button className={styles.btnSubtle} onClick={() => setFilters({ q: '', status: '', category_id: '', department_id: '', bookable: '' })}>
              <Icon name="x" style={{ width: '1rem', height: '1rem' }} /> Clear
            </button>
          )}
        </div>
      </div>

      {!rows ? <Loading /> : (
        <div className={styles.card}>
          <div style={{ padding: '0.75rem 1rem', borderBottom: '1px solid var(--hairline)', fontSize: '0.875rem', fontWeight: 600, color: 'var(--ink-soft)' }}>
            {rows.length} asset{rows.length !== 1 && 's'}
          </div>
          {rows.length === 0 ? <EmptyState icon="box" title="No assets match" subtitle="Try adjusting your search or filters." /> :
            <Table columns={[{ label: 'Asset' }, { label: 'Category' }, { label: 'Location' }, { label: 'Holder' }, { label: 'Value' }, { label: 'Status' }, { label: '', right: true }]}>
              {rows.map(a => (
                <tr key={a.id} className="tr cursor-pointer" onClick={() => setDetail(a.id)}>
                  <td className="td">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                      <span style={{ display: 'grid', placeItems: 'center', width: '2.25rem', height: '2.25rem', borderRadius: 'var(--radius-xl)', backgroundColor: 'var(--surface)', color: 'var(--ink-soft)' }}>
                        <Icon name={a.bookable ? 'calendar' : 'box'} style={{ width: '1.1rem', height: '1.1rem' }} />
                      </span>
                      <div>
                        <div style={{ fontWeight: 600, color: 'var(--ink)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                          {a.name}{' '}
                          {a.bookable ? (
                            <span className="pill" style={{ backgroundColor: 'rgba(138, 92, 246, 0.1)', color: 'var(--status-reserved)', fontSize: '0.625rem', padding: '0.125rem 0.375rem' }}>Bookable</span>
                          ) : null}
                        </div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--ink-soft)', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                          <Icon name="tag" style={{ width: '0.75rem', height: '0.75rem' }} />
                          {a.tag} · {a.serial_number || 'no serial'}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="td" style={{ color: 'var(--ink-soft)' }}>{a.category_name || '—'}</td>
                  <td className="td" style={{ color: 'var(--ink-soft)' }}>{a.location || '—'}</td>
                  <td className="td">
                    {a.holder_name ? (
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.375rem', color: 'var(--ink)' }}>
                        {a.overdue && <span style={{ width: '0.375rem', height: '0.375rem', borderRadius: '50%', backgroundColor: 'var(--status-lost)' }} title="Overdue" />}
                        {a.holder_name}
                      </span>
                    ) : (
                      <span style={{ color: 'var(--ink-soft)' }}>—</span>
                    )}
                  </td>
                  <td className="td" style={{ fontVariantNumeric: 'tabular-nums', color: 'var(--ink-soft)' }}>{money(a.acquisition_cost)}</td>
                  <td className="td"><StatusBadge value={a.status} /></td>
                  <td className="td" style={{ textAlign: 'right' }}>
                    <Icon name="eye" style={{ width: '1.1rem', height: '1.1rem', color: 'var(--ghost)' }} />
                  </td>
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
      footer={<><button className={styles.btnGhost} onClick={onClose}>Cancel</button><button className={styles.btnPrimary} onClick={save} disabled={busy}>{busy ? 'Saving…' : isEdit ? 'Save changes' : 'Register asset'}</button></>}>
      <div className={styles.formGrid}>
        <Field label="Asset name" required><input className={styles.formInput} value={f.name} onChange={set('name')} placeholder="e.g. MacBook Pro 14-inch" autoFocus /></Field>
        <Field label="Category"><Select value={f.category_id} onChange={set('category_id')}><option value="">Select category</option>{cats.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</Select></Field>
        <Field label="Serial number"><input className={styles.formInput} value={f.serial_number} onChange={set('serial_number')} placeholder="Manufacturer serial" /></Field>
        <Field label="Location"><input className={styles.formInput} value={f.location} onChange={set('location')} placeholder="e.g. HQ - Floor 3" /></Field>
        <Field label="Acquisition date"><input className={styles.formInput} type="date" value={f.acquisition_date} onChange={set('acquisition_date')} /></Field>
        <Field label="Acquisition cost" hint="For ranking & reports only"><input className={styles.formInput} type="number" min="0" value={f.acquisition_cost} onChange={set('acquisition_cost')} placeholder="0" /></Field>
        <Field label="Condition"><Select value={f.condition} onChange={set('condition')}>{['Excellent', 'Good', 'Fair', 'Poor', 'Damaged'].map(c => <option key={c}>{c}</option>)}</Select></Field>
        <Field label="Department"><Select value={f.department_id} onChange={set('department_id')}><option value="">Unassigned</option>{depts.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}</Select></Field>
        {isEdit && <Field label="Status"><Select value={f.status} onChange={set('status')}>{STATUSES.map(s => <option key={s} value={s}>{s.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())}</option>)}</Select></Field>}
        {cat && cat.custom_fields.length > 0 && cat.custom_fields.map(cf => (
          <Field key={cf} label={cf}>
            <input className={styles.formInput} value={f.meta[cf] || ''} onChange={(e) => setF(s => ({ ...s, meta: { ...s.meta, [cf]: e.target.value } }))} />
          </Field>
        ))}
      </div>
      <label className={styles.checkboxLabel}>
        <input type="checkbox" className={styles.checkboxInput} checked={f.bookable} onChange={(e) => setF(s => ({ ...s, bookable: e.target.checked }))} />
        <span className={styles.checkboxText}>
          <span className={styles.checkboxTitle}>Shared / bookable resource</span>
          <span className={styles.checkboxDesc}>Enable time-slot booking for this asset (rooms, vehicles, shared equipment).</span>
        </span>
      </label>
    </Modal>
  );
}

function AssetDetail({ id, canManage, onClose, onEdit }) {
  const [a, setA] = useState(null);
  useEffect(() => { api.get('/assets/' + id).then(setA); }, [id]);
  
  return (
    <Modal open onClose={onClose} wide title={a ? a.name : 'Asset'} subtitle={a ? `${a.tag} · ${a.category_name || 'Uncategorized'}` : ''}
      footer={canManage && a ? <><button className={styles.btnGhost} onClick={onClose}>Close</button><button className={styles.btnPrimary} onClick={() => onEdit(a)}>Edit asset</button></> : <button className={styles.btnGhost} onClick={onClose}>Close</button>}>
      {!a ? <Loading /> : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <StatusBadge value={a.status} />
            <span className="pill" style={{ backgroundColor: 'var(--surface)', color: 'var(--ink)' }}>Condition: {a.condition}</span>
            {a.bookable ? <span className="pill" style={{ backgroundColor: 'rgba(138, 92, 246, 0.1)', color: 'var(--status-reserved)' }}>Bookable</span> : null}
          </div>
          <div className={styles.assetDetailsList}>
            <Detail k="Serial number" v={a.serial_number || '—'} />
            <Detail k="Location" v={a.location || '—'} />
            <Detail k="Department" v={a.department_name || '—'} />
            <Detail k="Acquisition date" v={fmtDate(a.acquisition_date)} />
            <Detail k="Acquisition cost" v={money(a.acquisition_cost)} />
            {Object.entries(a.meta || {}).map(([k, v]) => <Detail key={k} k={k} v={v || '—'} />)}
          </div>
          <div className={styles.assetHistorySection}>
            <History title="Allocation history" empty="Never allocated." icon="transfer">
              {a.allocations.map(al => (
                <li key={al.id} className={styles.historyItem}>
                  <Avatar name={al.user_name} size="sm" />
                  <div className={styles.historyBody}>
                    <div className={styles.historyUser}>{al.user_name || 'Department'}</div>
                    <div className={styles.historyTime}>{fmtDateTime(al.allocated_at)}{al.returned_at ? ` → returned ${fmtDateTime(al.returned_at)}` : ''}</div>
                  </div>
                  <StatusBadge value={al.status} />
                </li>
              ))}
            </History>
          </div>
          <div className={styles.assetHistorySection}>
            <History title="Maintenance history" empty="No maintenance recorded." icon="wrench">
              {a.maintenance.map(m => (
                <li key={m.id} className={styles.historyItem}>
                  <span style={{ display: 'grid', placeItems: 'center', width: '1.75rem', height: '1.75rem', borderRadius: 'var(--radius-xl)', backgroundColor: 'rgba(217, 154, 27, 0.1)', color: 'var(--status-maintenance)' }}>
                    <Icon name="wrench" style={{ width: '0.875rem', height: '0.875rem' }} />
                  </span>
                  <div className={styles.historyBody}>
                    <div className={styles.historyUser}>{m.description}</div>
                    <div className={styles.historyTime}>{m.raised_by_name} · {fmtDateTime(m.created_at)}</div>
                  </div>
                  <StatusBadge value={m.status} />
                </li>
              ))}
            </History>
          </div>
        </div>
      )}
    </Modal>
  );
}

const Detail = ({ k, v }) => (
  <div className={styles.assetDetailItem}>
    <div className={styles.assetDetailKey}>{k}</div>
    <div className={styles.assetDetailVal}>{v}</div>
  </div>
);

function History({ title, icon, empty, children }) {
  const has = children && children.length > 0;
  return (
    <div>
      <div className={styles.historyHeader}>
        <Icon name={icon} style={{ width: '1rem', height: '1rem' }} /> {title}
      </div>
      {has ? <ul className={styles.historyList}>{children}</ul> : <div className={styles.historyEmpty}>{empty}</div>}
    </div>
  );
}
