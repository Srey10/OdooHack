import { useEffect, useMemo, useState } from 'react';
import { api } from '../api';
import { useAuth, useToast } from '../store';
import Icon from '../icons';
import { PageHeader, Table, Modal, Field, Select, StatusBadge, Loading, EmptyState, Avatar } from '../ui';
import styles from './Booking.module.css';

const toLocalInput = (s) => (s || '').slice(0, 16).replace(' ', 'T');
const toStore = (s) => s ? s.replace('T', ' ') + ':00' : null;
const dayLabel = (s) => {
  const d = new Date((s || '').replace(' ', 'T'));
  if (isNaN(d)) return s;
  return d.toLocaleDateString(undefined, { weekday: 'long', day: '2-digit', month: 'short' });
};
const timeLabel = (s) => {
  const d = new Date((s || '').replace(' ', 'T'));
  if (isNaN(d)) return '';
  return d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
};

export default function Booking() {
  const { user } = useAuth();
  const [assets, setAssets] = useState([]);
  const [resourceId, setResourceId] = useState('');
  const [bookings, setBookings] = useState(null);
  const [create, setCreate] = useState(false);
  const [reschedule, setReschedule] = useState(null);
  const toast = useToast();

  const resources = assets.filter(a => a.bookable);

  const load = (rid) => {
    const id = rid ?? resourceId;
    api.get('/bookings' + (id ? `?asset_id=${id}` : '')).then(setBookings);
  };
  
  useEffect(() => {
    api.get('/assets?bookable=true').then(rs => {
      setAssets(rs);
      if (rs.length && !resourceId) { setResourceId(String(rs[0].id)); load(String(rs[0].id)); }
      else load();
    });
  }, []);

  const onResource = (e) => { setResourceId(e.target.value); load(e.target.value); };

  const cancel = async (b) => {
    try { await api.post(`/bookings/${b.id}/cancel`); toast.success('Booking cancelled.'); load(); }
    catch (e) { toast.error(e.message); }
  };

  const grouped = useMemo(() => {
    if (!bookings) return [];
    const map = {};
    bookings.filter(b => b.status !== 'cancelled').forEach(b => {
      const key = (b.start_time || '').slice(0, 10);
      (map[key] = map[key] || []).push(b);
    });
    return Object.entries(map).sort(([a], [b]) => a.localeCompare(b));
  }, [bookings]);

  const chosen = resources.find(r => String(r.id) === String(resourceId));

  return (
    <div>
      <PageHeader title="Resource Booking" subtitle="Reserve shared rooms, vehicles and devices. Overlapping time slots are blocked automatically.">
        <button className={styles.btnPrimary} onClick={() => setCreate(true)} disabled={!resources.length}>
          <Icon name="plus" style={{ width: '1rem', height: '1rem' }} /> New Booking
        </button>
      </PageHeader>

      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.75rem', marginBottom: '1.25rem' }}>
        <div style={{ width: '18rem', maxWidth: '100%' }}>
          <Select value={resourceId} onChange={onResource}>
            <option value="">All bookable resources</option>
            {resources.map(r => <option key={r.id} value={r.id}>{r.name} · {r.tag}</option>)}
          </Select>
        </div>
        {chosen && (
          <span style={{ fontSize: '0.875rem', color: 'var(--ink-soft)', display: 'inline-flex', alignItems: 'center' }}>
            <Icon name="location" style={{ width: '1rem', height: '1rem', color: 'var(--ghost)', marginRight: '0.25rem' }} />
            {chosen.location || 'No location set'}
          </span>
        )}
      </div>

      {!bookings ? <Loading /> : grouped.length === 0 ? (
        <div className={styles.card}>
          <EmptyState icon="calendar" title="No upcoming bookings" subtitle="Reserve this resource by creating a new booking. Two people can't hold the same slot." />
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          {grouped.map(([day, items]) => (
            <div key={day} className={styles.card}>
              <div style={{ padding: '0.75rem 1.25rem', borderBottom: '1px solid var(--hairline)', backgroundColor: 'rgba(244, 244, 244, 0.3)' }}>
                <div style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--ink)' }}>{dayLabel(day + ' 00:00:00')}</div>
              </div>
              <Table columns={[{ label: 'Time' }, { label: 'Resource' }, { label: 'Reserved by' }, { label: 'Purpose' }, { label: 'Status' }, { label: '', right: true }]}>
                {items.sort((a, b) => (a.start_time || '').localeCompare(b.start_time || '')).map(b => {
                  const mine = b.user_id === user.id;
                  const canManage = mine || ['admin', 'asset_manager'].includes(user.role);
                  return (
                    <tr key={b.id} className="tr">
                      <td className="td" style={{ fontWeight: 600, color: 'var(--ink)', whiteSpace: 'nowrap' }}>
                        {timeLabel(b.start_time)}<span style={{ color: 'var(--ghost)' }}> – </span>{timeLabel(b.end_time)}
                      </td>
                      <td className="td">
                        <div style={{ fontWeight: 500, color: 'var(--ink)' }}>{b.asset_name}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--ink-soft)' }}>{b.tag}</div>
                      </td>
                      <td className="td">
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}>
                          <Avatar name={b.user_name} size="sm" />
                          {b.user_name}
                        </span>
                      </td>
                      <td className="td" style={{ color: 'var(--ink-soft)', maxWidth: '14rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {b.purpose || '—'}
                      </td>
                      <td className="td"><StatusBadge value={b.status} /></td>
                      <td className="td" style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                        {canManage && b.status === 'upcoming' && (
                          <span style={{ display: 'inline-flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
                            <button className={styles.btnSubtle} onClick={() => setReschedule(b)}>Reschedule</button>
                            <button className={styles.btnSubtle} style={{ color: 'var(--status-lost)' }} onClick={() => cancel(b)}>Cancel</button>
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </Table>
            </div>
          ))}
        </div>
      )}

      {create && <BookingModal resources={resources} defaultResource={resourceId} onClose={() => setCreate(false)} onDone={() => { setCreate(false); load(); }} />}
      {reschedule && <RescheduleModal booking={reschedule} onClose={() => setReschedule(null)} onDone={() => { setReschedule(null); load(); }} />}
    </div>
  );
}

function BookingModal({ resources, defaultResource, onClose, onDone }) {
  const [f, setF] = useState({ asset_id: defaultResource || (resources[0]?.id ? String(resources[0].id) : ''), start_time: '', end_time: '', purpose: '' });
  const [busy, setBusy] = useState(false);
  const [clash, setClash] = useState('');
  const toast = useToast();
  
  const set = (k) => (e) => { setF(s => ({ ...s, [k]: e.target.value })); setClash(''); };
  
  const save = async () => {
    if (!f.asset_id) return toast.error('Choose a resource.');
    if (!f.start_time || !f.end_time) return toast.error('Set a start and end time.');
    setBusy(true);
    try {
      await api.post('/bookings', { asset_id: Number(f.asset_id), start_time: toStore(f.start_time), end_time: toStore(f.end_time), purpose: f.purpose });
      toast.success('Booking confirmed.'); onDone();
    } catch (e) {
      setBusy(false);
      if (e.status === 409) setClash(e.message);
      else toast.error(e.message);
    }
  };

  return (
    <Modal open onClose={onClose} title="New Booking" subtitle="Reserve a shared resource for a specific time slot."
      footer={<><button className={styles.btnGhost} onClick={onClose}>Cancel</button><button className={styles.btnPrimary} onClick={save} disabled={busy}>{busy ? 'Booking…' : 'Confirm booking'}</button></>}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        <Field label="Resource" required>
          <Select value={f.asset_id} onChange={set('asset_id')}>
            <option value="">Select a resource</option>
            {resources.map(r => <option key={r.id} value={r.id}>{r.name} · {r.tag}</option>)}
          </Select>
        </Field>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
          <Field label="Start" required><input className={styles.formInput} type="datetime-local" value={f.start_time} onChange={set('start_time')} /></Field>
          <Field label="End" required><input className={styles.formInput} type="datetime-local" value={f.end_time} onChange={set('end_time')} /></Field>
        </div>
        <Field label="Purpose">
          <input className={styles.formInput} value={f.purpose} onChange={set('purpose')} placeholder="Sprint planning, client demo…" />
        </Field>
        {clash && (
          <div className={styles.clashBox}>
            <Icon name="alert" className={styles.clashIcon} style={{ width: '1.125rem', height: '1.125rem' }} />
            {clash}
          </div>
        )}
      </div>
    </Modal>
  );
}

function RescheduleModal({ booking, onClose, onDone }) {
  const [f, setF] = useState({ start_time: toLocalInput(booking.start_time), end_time: toLocalInput(booking.end_time), purpose: booking.purpose || '' });
  const [busy, setBusy] = useState(false);
  const [clash, setClash] = useState('');
  const toast = useToast();
  
  const set = (k) => (e) => { setF(s => ({ ...s, [k]: e.target.value })); setClash(''); };
  
  const save = async () => {
    setBusy(true);
    try {
      await api.put(`/bookings/${booking.id}`, { start_time: toStore(f.start_time), end_time: toStore(f.end_time), purpose: f.purpose });
      toast.success('Booking rescheduled.'); onDone();
    } catch (e) {
      setBusy(false);
      if (e.status === 409) setClash(e.message);
      else toast.error(e.message);
    }
  };

  return (
    <Modal open onClose={onClose} title="Reschedule Booking" subtitle={`${booking.asset_name} · ${booking.tag}`}
      footer={<><button className={styles.btnGhost} onClick={onClose}>Cancel</button><button className={styles.btnPrimary} onClick={save} disabled={busy}>{busy ? 'Saving…' : 'Save changes'}</button></>}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
          <Field label="Start" required><input className={styles.formInput} type="datetime-local" value={f.start_time} onChange={set('start_time')} /></Field>
          <Field label="End" required><input className={styles.formInput} type="datetime-local" value={f.end_time} onChange={set('end_time')} /></Field>
        </div>
        <Field label="Purpose"><input className={styles.formInput} value={f.purpose} onChange={set('purpose')} /></Field>
        {clash && (
          <div className={styles.clashBox}>
            <Icon name="alert" className={styles.clashIcon} style={{ width: '1.125rem', height: '1.125rem' }} />
            {clash}
          </div>
        )}
      </div>
    </Modal>
  );
}
