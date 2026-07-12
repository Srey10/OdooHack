import { useEffect, useMemo, useState } from 'react';
import { api } from '../api';
import { useAuth, useToast } from '../store';
import Icon from '../icons';
import { PageHeader, Table, Modal, Field, Select, StatusBadge, Loading, EmptyState, Avatar, fmtDateTime } from '../ui';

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
        <button className="btn-primary" onClick={() => setCreate(true)} disabled={!resources.length}><Icon name="plus" className="w-4 h-4" /> New Booking</button>
      </PageHeader>

      <div className="flex flex-wrap items-center gap-3 mb-5">
        <div className="w-72 max-w-full">
          <Select value={resourceId} onChange={onResource}>
            <option value="">All bookable resources</option>
            {resources.map(r => <option key={r.id} value={r.id}>{r.name} · {r.tag}</option>)}
          </Select>
        </div>
        {chosen && <span className="text-sm text-slate-500"><Icon name="location" className="w-4 h-4 inline -mt-0.5 mr-1 text-slate-400" />{chosen.location || 'No location set'}</span>}
      </div>

      {!bookings ? <Loading /> : grouped.length === 0 ? (
        <div className="card"><EmptyState icon="calendar" title="No upcoming bookings" subtitle="Reserve this resource by creating a new booking. Two people can't hold the same slot." /></div>
      ) : (
        <div className="space-y-5">
          {grouped.map(([day, items]) => (
            <div key={day} className="card overflow-hidden">
              <div className="px-5 py-3 border-b border-slate-100 bg-slate-50/60">
                <div className="text-sm font-semibold text-slate-700">{dayLabel(day + ' 00:00:00')}</div>
              </div>
              <Table columns={[{ label: 'Time' }, { label: 'Resource' }, { label: 'Reserved by' }, { label: 'Purpose' }, { label: 'Status' }, { label: '', right: true }]}>
                {items.sort((a, b) => (a.start_time || '').localeCompare(b.start_time || '')).map(b => {
                  const mine = b.user_id === user.id;
                  const canManage = mine || ['admin', 'asset_manager'].includes(user.role);
                  return (
                    <tr key={b.id} className="hover:bg-slate-50">
                      <td className="td font-semibold text-slate-800 whitespace-nowrap">{timeLabel(b.start_time)}<span className="text-slate-300"> – </span>{timeLabel(b.end_time)}</td>
                      <td className="td"><div className="font-medium text-slate-700">{b.asset_name}</div><div className="text-xs text-slate-400">{b.tag}</div></td>
                      <td className="td"><span className="inline-flex items-center gap-2"><Avatar name={b.user_name} size="sm" />{b.user_name}</span></td>
                      <td className="td text-slate-500 max-w-[220px] truncate">{b.purpose || '—'}</td>
                      <td className="td"><StatusBadge value={b.status} /></td>
                      <td className="td text-right whitespace-nowrap">
                        {canManage && b.status === 'upcoming' && (
                          <span className="inline-flex gap-2 justify-end">
                            <button className="btn-subtle" onClick={() => setReschedule(b)}>Reschedule</button>
                            <button className="btn-subtle text-rose-600 hover:bg-rose-50" onClick={() => cancel(b)}>Cancel</button>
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
      footer={<><button className="btn-ghost" onClick={onClose}>Cancel</button><button className="btn-primary" onClick={save} disabled={busy}>{busy ? 'Booking…' : 'Confirm booking'}</button></>}>
      <div className="space-y-4">
        <Field label="Resource" required><Select value={f.asset_id} onChange={set('asset_id')}>
          <option value="">Select a resource</option>
          {resources.map(r => <option key={r.id} value={r.id}>{r.name} · {r.tag}</option>)}
        </Select></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Start" required><input className="input" type="datetime-local" value={f.start_time} onChange={set('start_time')} /></Field>
          <Field label="End" required><input className="input" type="datetime-local" value={f.end_time} onChange={set('end_time')} /></Field>
        </div>
        <Field label="Purpose"><input className="input" value={f.purpose} onChange={set('purpose')} placeholder="Sprint planning, client demo…" /></Field>
        {clash && <div className="flex items-start gap-2 text-sm text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3.5 py-3"><Icon name="alert" className="w-4.5 h-4.5 mt-0.5 flex-shrink-0" />{clash}</div>}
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
      footer={<><button className="btn-ghost" onClick={onClose}>Cancel</button><button className="btn-primary" onClick={save} disabled={busy}>{busy ? 'Saving…' : 'Save changes'}</button></>}>
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <Field label="Start" required><input className="input" type="datetime-local" value={f.start_time} onChange={set('start_time')} /></Field>
          <Field label="End" required><input className="input" type="datetime-local" value={f.end_time} onChange={set('end_time')} /></Field>
        </div>
        <Field label="Purpose"><input className="input" value={f.purpose} onChange={set('purpose')} /></Field>
        {clash && <div className="flex items-start gap-2 text-sm text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3.5 py-3"><Icon name="alert" className="w-4.5 h-4.5 mt-0.5 flex-shrink-0" />{clash}</div>}
      </div>
    </Modal>
  );
}
