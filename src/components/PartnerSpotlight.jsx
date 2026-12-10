import { useEffect, useState } from 'react';
import { getPartnerSpotlight, savePartnerSpotlight, removePartnerSpotlight } from '../api/client';

const today = () => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Colombo' }).format(new Date());
const empty = { date: '', partner: '', caption: '', website: '' };

export default function PartnerSpotlight({ sponsors }) {
  const [form, setForm] = useState(empty);
  const [schedule, setSchedule] = useState([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const active = sponsors.filter((item) => item.Image_Url && String(item.Status).trim().toLowerCase() === 'current');

  useEffect(() => {
    getPartnerSpotlight().then(setSchedule).catch((error) => setMessage(error.message));
  }, []);

  const change = (field) => (event) => setForm((current) => ({ ...current, [field]: event.target.value }));

  async function save(event) {
    event.preventDefault();
    const featureNow = event.nativeEvent.submitter?.value === 'now';
    if (!featureNow && !form.date) {
      setMessage('Choose a start date to schedule this spotlight.');
      return;
    }
    setBusy(true);
    try {
      await savePartnerSpotlight({ ...form, date: featureNow ? today() : form.date });
      setSchedule(await getPartnerSpotlight());
      setMessage(featureNow ? 'Spotlight published.' : 'Spotlight saved.');
    } catch (error) {
      setMessage(error.message);
    } finally {
      setBusy(false);
    }
  }

  async function remove(date) {
    setBusy(true);
    try {
      await removePartnerSpotlight(date);
      setSchedule(await getPartnerSpotlight());
      if (form.date === date) setForm(empty);
      setMessage('Spotlight removed.');
    } catch (error) {
      setMessage(error.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="card" style={{ padding: 20, marginBottom: 20 }}>
      <h2>Partner Spotlight</h2>
      <p>Schedule a partner’s homepage feature. Dates start at midnight in Sri Lanka.</p>
      <form onSubmit={save} style={{ marginTop: 16 }}>
        <div className="form-field"><label htmlFor="spotlight-partner">Partner</label>
          <select id="spotlight-partner" value={form.partner} onChange={change('partner')} required>
            <option value="">Choose an active partner</option>
            {active.map((item) => <option key={item._row} value={item.Name}>{item.Name}</option>)}
          </select>
        </div>
        <div className="form-field"><label htmlFor="spotlight-caption">Caption</label>
          <input id="spotlight-caption" value={form.caption} maxLength={240} onChange={change('caption')} />
        </div>
        <div className="form-field"><label htmlFor="spotlight-website">Partner website</label>
          <input id="spotlight-website" type="url" value={form.website} placeholder="https://…" onChange={change('website')} required />
        </div>
        <div className="form-field"><label htmlFor="spotlight-date">Start date</label>
          <input id="spotlight-date" type="date" value={form.date} onChange={change('date')} />
        </div>
        <div className="form-actions">
          <button type="submit" className="btn btn-primary" disabled={busy}>Save schedule</button>
          <button type="submit" value="now" className="btn btn-secondary" disabled={busy}>Feature now</button>
        </div>
      </form>
      {message && <p role="status">{message}</p>}
      {schedule.length > 0 && (
        <ul>{schedule.map((entry) => (
          <li key={entry._row} style={{ margin: '12px 0' }}>
            <strong>{entry.Date}</strong> · {entry.Partner}{' '}
            <button type="button" className="btn btn-secondary btn-small" disabled={busy}
              onClick={() => setForm({ date: entry.Date, partner: entry.Partner, caption: entry.Caption, website: entry.Website })}>Edit</button>{' '}
            <button type="button" className="btn btn-secondary btn-small" disabled={busy}
              onClick={() => remove(entry.Date)}>Remove</button>
          </li>
        ))}</ul>
      )}
    </section>
  );
}
