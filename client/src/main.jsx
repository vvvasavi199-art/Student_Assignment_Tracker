import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './style.css';

const API = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
const empty = {
  title: '', subject: '', deadline: '', description: '', completed: false,
  priority: 'Medium', tags: [], subtasks: [], reminderAt: ''
};

const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

function App() {
  const [session, setSession] = useState(() => {
    try { return JSON.parse(sessionStorage.getItem('studytrack')); } catch { return null; }
  });
  const [theme, setTheme] = useState(() => localStorage.getItem('studytrack-theme') || 'light');
  const [register, setRegister] = useState(false);
  const [auth, setAuth] = useState({ name: '', email: '', password: '' });
  const [items, setItems] = useState([]);
  const [filter, setFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [form, setForm] = useState(empty);
  const [editing, setEditing] = useState(null);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState('');
  const [deleted, setDeleted] = useState(null);
  const [calendarDate, setCalendarDate] = useState(() => new Date());

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem('studytrack-theme', theme);
  }, [theme]);

  function logout() {
    sessionStorage.removeItem('studytrack');
    setSession(null);
    setItems([]);
    setOpen(false);
    setError('');
  }

  async function api(path, method = 'GET', body) {
    const r = await fetch(API + path, {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(session ? { Authorization: 'Bearer ' + session.token } : {})
      },
      ...(body ? { body: JSON.stringify(body) } : {})
    });
    if (r.status === 401 && session) {
      logout();
      throw Error('Session expired. Please sign in again.');
    }
    if (r.status === 204) return null;
    const data = await r.json();
    if (!r.ok) throw Error(data.message || 'Request failed.');
    return data;
  }

  async function load() {
    setLoading(true);
    try { setItems(await api('/assignments')); }
    catch (e) { setError(e.message); }
    finally { setLoading(false); }
  }

  useEffect(() => { if (session) load(); }, [session]);

  async function act(fn) {
    setBusy(true);
    setError('');
    try { await fn(); }
    catch (e) { setError(e.message); }
    finally { setBusy(false); }
  }

  const submitAuth = e => {
    e.preventDefault();
    act(async () => {
      const s = await api(register ? '/register' : '/login', 'POST', auth);
      sessionStorage.setItem('studytrack', JSON.stringify(s));
      setSession(s);
      setAuth({ name: '', email: '', password: '' });
    });
  };

  const start = a => {
    setEditing(a ? a._id : null);
    setForm(a ? {
      title: a.title, subject: a.subject, deadline: a.deadline,
      description: a.description || '', completed: a.completed,
      priority: a.priority || 'Medium', tags: a.tags || [],
      subtasks: a.subtasks || [], reminderAt: a.reminderAt || ''
    } : { ...empty });
    setOpen(true);
    setError('');
  };

  const save = e => {
    e.preventDefault();
    act(async () => {
      await api('/assignments' + (editing ? '/' + editing : ''), editing ? 'PUT' : 'POST', form);
      setOpen(false);
      await load();
      setToast(editing ? 'Assignment updated' : 'Assignment created');
    });
  };

  const toggle = a => act(async () => {
    await api('/assignments/' + a._id, 'PUT', { ...a, completed: !a.completed });
    await load();
  });

  const remove = a => {
    if (!window.confirm('Delete this assignment?')) return;
    act(async () => {
      await api('/assignments/' + a._id, 'DELETE');
      setDeleted(a);
      await load();
      setToast('Assignment deleted');
    });
  };

  const undoDelete = () => act(async () => {
    if (!deleted) return;
    const { _id, owner, createdAt, updatedAt, __v, ...assignment } = deleted;
    await api('/assignments', 'POST', assignment);
    setDeleted(null);
    setToast('Deletion undone');
    await load();
  });

  const toggleSubtask = (assignment, index) => act(async () => {
    const subtasks = assignment.subtasks.map((item, i) => i === index ? { ...item, completed: !item.completed } : item);
    await api('/assignments/' + assignment._id, 'PUT', { ...assignment, subtasks });
    await load();
  });

  const completed = items.filter(a => a.completed).length;
  const overdue = items.filter(a => !a.completed && a.deadline < today()).length;
  const completionRate = items.length ? Math.round(completed / items.length * 100) : 0;
  const visible = items.filter(a =>
    (filter === 'All' || filter === 'Calendar' ||
      (filter === 'Completed' ? a.completed : filter === 'Overdue' ? !a.completed && a.deadline < today() : !a.completed)) &&
    `${a.title} ${a.subject} ${(a.tags || []).join(' ')}`.toLowerCase().includes(search.toLowerCase())
  );

  const monthStart = new Date(calendarDate.getFullYear(), calendarDate.getMonth(), 1);
  const gridStart = new Date(monthStart);
  gridStart.setDate(1 - monthStart.getDay());
  const calendarDays = Array.from({ length: 42 }, (_, i) => {
    const d = new Date(gridStart);
    d.setDate(gridStart.getDate() + i);
    return d;
  });
  const dateKey = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

  if (!session) return (
    <main className="auth">
      <section className="authcard">
        <div className="brand"><span className="brand-mark">S</span> StudyTrack</div>
        <h1>{register ? 'Create your account' : 'Welcome back'}</h1>
        <p>Organize your assignments and stay on track.</p>
        {error && <div role="alert" className="error">{error}</div>}
        <form onSubmit={submitAuth}>
          {register && <label>Full name<input required maxLength={80} value={auth.name} onChange={e => setAuth({ ...auth, name: e.target.value })} /></label>}
          <label>Email<input type="email" required value={auth.email} onChange={e => setAuth({ ...auth, email: e.target.value })} /></label>
          <label>Password<input type="password" required minLength={8} value={auth.password} onChange={e => setAuth({ ...auth, password: e.target.value })} /></label>
          <button disabled={busy} className="primary">{busy ? 'Please wait…' : register ? 'Register' : 'Sign in'}</button>
        </form>
        <p>{register ? 'Already registered?' : 'New student?'} <button className="link" onClick={() => { setRegister(!register); setError(''); }}>{register ? 'Sign in' : 'Create account'}</button></p>
      </section>
    </main>
  );

  return (
    <>
      {toast && <div className="toast" role="status">
        <span>{toast}</span>
        {deleted && toast === 'Assignment deleted' && <button onClick={undoDelete}>Undo</button>}
        <button className="toast-close" onClick={() => { setToast(''); setDeleted(null); }}>×</button>
      </div>}
      <header>
        <div className="brand"><span className="brand-mark">S</span> StudyTrack</div>
        <div className="header-actions">
          <button className="theme-button" aria-label="Toggle theme" onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}>
            {theme === 'light' ? '☾' : '☀'}
          </button>
          <div className="user"><span>{session.user.name}</span><button onClick={logout}>Sign out</button></div>
        </div>
      </header>
      <main className="dashboard">
        <div className="heading">
          <div><div className="eyebrow">STUDENT WORKSPACE</div><h1>My assignments</h1><p>Manage your coursework and deadlines in one place.</p></div>
          <button className="primary" onClick={() => start()} disabled={busy}>+ New assignment</button>
        </div>
        <div className="stats">
          {[
            ['Total assignments', items.length, 'total'],
            ['Pending', items.length - completed, 'pending'],
            ['Completed', completed, 'completed'],
            ['Overdue', overdue, 'overdue']
          ].map(([label, value, kind]) => (
            <article className={'stat-' + kind} key={label}>
              <div><span>{label}</span><strong>{value}</strong></div>
              <div className="progress-ring" style={{ '--progress': `${kind === 'completed' ? completionRate : 0}%` }}>{kind === 'completed' ? completionRate + '%' : '•'}</div>
            </article>
          ))}
        </div>
        {error && <div role="alert" className="error">{error} <button onClick={load}>Retry list</button></div>}
        {open && (
          <section className="panel form-panel">
            <div className="panel-heading"><h2>{editing ? 'Edit assignment' : 'New assignment'}</h2><button className="icon-button" onClick={() => setOpen(false)}>×</button></div>
            <form onSubmit={save}>
              <div className="fields">
                <label>Assignment title<input required maxLength={120} value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} /></label>
                <label>Subject<input required maxLength={80} value={form.subject} onChange={e => setForm({ ...form, subject: e.target.value })} /></label>
                <label>Deadline<input required type="date" value={form.deadline} onChange={e => setForm({ ...form, deadline: e.target.value })} /></label>
              </div>
              <div className="fields compact">
                <label>Priority<select value={form.priority} onChange={e => setForm({ ...form, priority: e.target.value })}><option>Low</option><option>Medium</option><option>High</option><option>Critical</option></select></label>
                <label>Tags<input placeholder="exam, project" value={(form.tags || []).join(', ')} onChange={e => setForm({ ...form, tags: e.target.value.split(',').map(v => v.trim()).filter(Boolean) })} /></label>
                <label>Reminder<input type="datetime-local" value={form.reminderAt} onChange={e => setForm({ ...form, reminderAt: e.target.value })} /></label>
              </div>
              <label>Description<textarea maxLength={1000} rows={3} value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} /></label>
              <label>Subtasks<textarea rows={3} placeholder={'One task per line'} value={(form.subtasks || []).map(item => item.title).join('\n')} onChange={e => setForm({
                ...form,
                subtasks: e.target.value.split('\n').filter(Boolean).map((title, index) => ({
                  title: title.trim(),
                  completed: form.subtasks?.[index]?.completed || false
                }))
              })} /></label>
              <div className="actions"><button type="submit" className="primary" disabled={busy}>Save assignment</button><button type="button" onClick={() => setOpen(false)}>Cancel</button></div>
            </form>
          </section>
        )}
        <section className="panel">
          <div className="toolbar">
            <div className="tabs">{['All', 'Pending', 'Completed', 'Overdue', 'Calendar'].map(f => <button key={f} className={filter === f ? 'active' : ''} onClick={() => setFilter(f)}>{f}</button>)}</div>
            {filter !== 'Calendar' && <input aria-label="Search assignments" placeholder="Search assignments…" value={search} onChange={e => setSearch(e.target.value)} />}
          </div>
          {filter === 'Calendar' ? (
            <div className="calendar">
              <div className="calendar-heading">
                <button onClick={() => setCalendarDate(new Date(calendarDate.getFullYear(), calendarDate.getMonth() - 1, 1))}>‹</button>
                <strong>{calendarDate.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</strong>
                <button onClick={() => setCalendarDate(new Date(calendarDate.getFullYear(), calendarDate.getMonth() + 1, 1))}>›</button>
              </div>
              <div className="calendar-grid">
                {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => <div className="weekday" key={day}>{day}</div>)}
                {calendarDays.map(day => {
                  const key = dateKey(day);
                  const dayItems = items.filter(a => a.deadline === key);
                  return (
                    <div className={'day ' + (day.getMonth() !== calendarDate.getMonth() ? 'outside ' : '') + (key === today() ? 'today' : '')} key={key}>
                      <span>{day.getDate()}</span>
                      {dayItems.slice(0, 3).map(a => <button key={a._id} className={'calendar-item priority-' + (a.priority || 'Medium').toLowerCase()} onClick={() => start(a)} title={a.title}>{a.title}</button>)}
                    </div>
                  );
                })}
              </div>
            </div>
          ) : loading ? <p className="empty">Loading assignments…</p> : visible.length === 0 ? (
            <p className="empty">No assignments found. {items.length === 0 ? 'Add your first assignment to get started.' : ''}</p>
          ) : (
            <div className="tablewrap">
              <table>
                <thead><tr><th>Assignment</th><th>Subject</th><th>Deadline</th><th>Priority</th><th>Status</th><th>Actions</th></tr></thead>
                <tbody>{visible.map(a => {
                  const doneSubtasks = (a.subtasks || []).filter(s => s.completed).length;
                  return (
                    <tr key={a._id}>
                      <td><strong>{a.title}</strong>{a.description && <small>{a.description}</small>}
                        {(a.tags || []).length > 0 && <div className="tags">{a.tags.map(tag => <span key={tag}>{tag}</span>)}</div>}
                        {(a.subtasks || []).length > 0 && <div className="subtasks">
                          <small>{doneSubtasks}/{a.subtasks.length} subtasks</small>
                          {a.subtasks.map((subtask, index) => <label key={index}><input type="checkbox" checked={subtask.completed} onChange={() => toggleSubtask(a, index)} />{subtask.title}</label>)}
                        </div>}
                      </td>
                      <td>{a.subject}</td><td>{a.deadline}</td>
                      <td><span className={'priority priority-' + (a.priority || 'Medium').toLowerCase()}>{a.priority || 'Medium'}</span></td>
                      <td><span className={'status ' + (a.completed ? 'done' : a.deadline < today() ? 'late' : 'pending')}>{a.completed ? 'Completed' : a.deadline < today() ? 'Overdue' : 'Pending'}</span></td>
                      <td><div className="actions"><button disabled={busy} onClick={() => toggle(a)}>{a.completed ? 'Undo' : 'Complete'}</button><button disabled={busy} onClick={() => start(a)}>Edit</button><button disabled={busy} className="danger" onClick={() => remove(a)}>Delete</button></div></td>
                    </tr>
                  );
                })}</tbody>
              </table>
            </div>
          )}
        </section>
      </main>
    </>
  );
}

createRoot(document.getElementById('root')).render(<App />);
