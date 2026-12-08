
import React, { useEffect, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  Routes, Route, Link, Navigate, useNavigate, useLocation
} from 'react-router-dom';
import {
  CarFront, Home, Search, PlusCircle, ClipboardList, User,
  Settings as SettingsIcon, LogOut, Sun, Moon, MapPin,
  CalendarDays, Users, ArrowRight, ShieldCheck, Wallet,
  CreditCard, QrCode, Menu, X, Clock, CheckCircle2, Eye,
  EyeOff, Mail, LockKeyhole, ArrowLeft
} from 'lucide-react';

const API = 'http://localhost:5000/api';

const req = async (path, opts = {}) => {
  const token = localStorage.getItem('token');
  const r = await fetch(API + path, {
    ...opts,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(opts.headers || {})
    }
  });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw Error(d.message || 'Something went wrong');
  return d;
};

function App() {
  const [dark, setDark] = useState(localStorage.getItem('theme') === 'dark');
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('currentUser'));
    } catch {
      return null;
    }
  });

  useEffect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    localStorage.setItem('theme', dark ? 'dark' : 'light');
  }, [dark]);
  const toggle = () => {
  setDark(prev => !prev);
};

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('currentUser');
    setUser(null);
  };

  return (
    <Routes>
      <Route path="/" element={user ? <Navigate to="/dashboard" /> : <Auth onLogin={setUser} dark={dark} toggle={() => setDark(!dark)} />} />
      <Route path="/signup" element={<Auth signup onLogin={setUser} dark={dark} toggle={() => setDark(!dark)} />} />
      <Route path="/*" element={user ? <Shell user={user} logout={logout} dark={dark} toggle={() => setDark(!dark)} /> : <Navigate to="/" />} />
    </Routes>
  );
}

function Auth({ signup = false, onLogin, dark, toggle }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [showQr, setShowQr] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [mode, setMode] = useState(
  window.location.search.includes('forgot=1')
    ? 'forgot'
    : (signup ? 'signup' : 'login')
);
  const [resetCode, setResetCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const nav = useNavigate();

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    setMessage('');
    try {
      const d = await req(`/auth/${mode === 'signup' ? 'signup' : 'login'}`, {
        method: 'POST',
        body: JSON.stringify(mode === 'signup' ? { name, email, password } : { email, password })
      });
      localStorage.setItem('token', d.token);
      localStorage.setItem('currentUser', JSON.stringify(d.user));
      onLogin(d.user);
      nav('/dashboard');
    } catch (x) {
      setError(x.message || 'Unable to continue. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  async function requestReset(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    setMessage('');
    try {
      const d = await req('/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email })
      });
      setMessage(d.devResetCode
        ? `Development reset code: ${d.devResetCode}. It is valid for 15 minutes.`
        : (d.message || 'If this email is registered, a reset code has been generated.'));
      setMode('reset');
    } catch (x) {
      setError(x.message || 'Could not request a reset code.');
    } finally {
      setBusy(false);
    }
  }

  async function resetPassword(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    setMessage('');
    try {
      const d = await req('/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({ email, code: resetCode, newPassword })
      });
      setMessage(d.message || 'Password reset successfully. Please sign in.');
      setPassword('');
      setNewPassword('');
      setResetCode('');
      setMode('login');
    } catch (x) {
      setError(x.message || 'Could not reset password.');
    } finally {
      setBusy(false);
    }
  }

  const isSignup = mode === 'signup';
  const isForgot = mode === 'forgot';
  const isReset = mode === 'reset';

  return (
    <main className={`auth auth-${mode}`}>
      <section className="auth-art">
        <div className="brand">
          <span className="brand-icon"><CarFront /></span>
          <span className="brand-name">chitkara</span><span>carpool</span>
        </div>
        <div className="auth-photo-overlay" />
        <div className="art-copy">
          <p className="eyebrow">BETTER TOGETHER · CHITKARA UNIVERSITY</p>
          <h1>
            {isSignup ? 'Your next journey starts here.' :
              isForgot || isReset ? 'A smoother journey, one step at a time.' :
                <>Travel Together.<br /><span>Save Together.</span></>}
          </h1>
          <p>
            {isSignup
              ? 'Join your campus community, share everyday journeys and make every seat count.'
              : isForgot || isReset
                ? 'We’ll help you get safely back to your campus carpool account.'
                : 'Connect with fellow students, share your journey and make every ride easier.'}
          </p>
          <div className="art-stats">
            <span><b>✓</b> Verified Students<br />Safe university community</span>
            <span><b>₹</b> Affordable Rides<br />Share travel costs</span>
            <span><b>→</b> Travel Together<br />Find students going your way</span>
          </div>
        </div>
        <div className="art-glow art-glow-one" />
        <div className="art-glow art-glow-two" />
        <div className="art-orb orb-one" /><div className="art-orb orb-two" />
        <div className="road"><div className="road-line" /></div>
        <div className="auth-photo-caption"><MapPin size={14} /> Every journey brings us closer</div>
      </section>

      <section className="auth-panel">
        <button type="button" className="theme-btn auth-theme" onClick={toggle} aria-label="Toggle theme">
          {dark ? <Sun /> : <Moon />}
        </button>
        <div className="auth-glass">
          <div className="mobile-brand"><CarFront /> Chitkara Carpool</div>
          <div className="auth-form-wrap">
            <p className="eyebrow">{isSignup ? 'JOIN THE COMMUNITY' : isForgot ? 'ACCOUNT RECOVERY' : isReset ? 'SECURE YOUR ACCOUNT' : 'WELCOME BACK'}</p>
            <h2>{isSignup ? 'Create your account' : isForgot ? 'Forgot password?' : isReset ? 'Reset your password' : 'Login to your account'}</h2>
            <p className="muted">
              {isSignup ? 'A better campus commute begins with your community.'
                : isForgot ? 'Enter your Chitkara email and we’ll help you reset your password.'
                  : isReset ? 'Enter the reset code and choose a new password.'
                    : 'Sign in with your Chitkara University account.'}
            </p>

            {isForgot && (
              <form onSubmit={requestReset}>
                <label>College email
                  <span className="auth-input-wrap"><Mail size={17} /><input required type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@chitkara.edu.in" /></span>
                </label>
                {error && <div className="error">{error}</div>}
                {message && <div className="notice auth-message">{message}</div>}
                <button className="primary wide auth-submit" disabled={busy}>{busy ? 'Please wait…' : 'Send reset code'} <ArrowRight size={17} /></button>
                <button type="button" className="back-link" onClick={() => { setMode('login'); setError(''); setMessage(''); }}><ArrowLeft size={15} /> Back to sign in</button>
              </form>
            )}

            {isReset && (
              <form onSubmit={resetPassword}>
                <label>Reset code
                  <span className="auth-input-wrap"><Mail size={17} /><input required inputMode="numeric" maxLength="6" value={resetCode} onChange={e => setResetCode(e.target.value.replace(/\D/g, ''))} placeholder="6-digit code" /></span>
                </label>
                <label>New password
                  <span className="password-field auth-input-wrap"><LockKeyhole size={17} /><input required minLength={6} type={showNewPassword ? 'text' : 'password'} value={newPassword} onChange={e => setNewPassword(e.target.value)} placeholder="At least 6 characters" /><button type="button" className="password-toggle" onClick={() => setShowNewPassword(!showNewPassword)} aria-label={showNewPassword ? 'Hide password' : 'Show password'}>{showNewPassword ? <EyeOff size={18} /> : <Eye size={18} />}</button></span>
                </label>
                {error && <div className="error">{error}</div>}
                {message && <div className="notice auth-message">{message}</div>}
                <button className="primary wide auth-submit" disabled={busy}>{busy ? 'Updating…' : 'Reset password'} <ArrowRight size={17} /></button>
                <button type="button" className="back-link" onClick={() => { setMode('login'); setError(''); setMessage(''); }}><ArrowLeft size={15} /> Back to sign in</button>
              </form>
            )}

            {(mode === 'login' || isSignup) && (
              <form onSubmit={submit}>
                {isSignup && <label>Full name
                  <span className="auth-input-wrap"><User size={17} /><input required value={name} onChange={e => setName(e.target.value)} placeholder="Your full name" /></span>
                </label>}
                <label>Email Address
                  <span className="auth-input-wrap"><Mail size={17} /><input required type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="Enter your email" autoComplete="email" /></span>
                </label>
                <label>Password
                  <span className="password-field auth-input-wrap"><LockKeyhole size={17} /><input required minLength={6} type={showPassword ? 'text' : 'password'} value={password} onChange={e => setPassword(e.target.value)} placeholder="Enter your password" autoComplete="current-password" /><button type="button" className="password-toggle" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? 'Hide password' : 'Show password'}>{showPassword ? <EyeOff size={18} /> : <Eye size={18} />}</button></span>
                </label>
                {!isSignup && <>
                  <div className="forgot-row"><button type="button" onClick={() => { setMode('forgot'); setError(''); setMessage(''); }}>Forgot password?</button></div>
                  <label className="remember-row"><input type="checkbox" /> <span>Remember me</span></label>
                </>}
                {error && <div className="error">{error}</div>}
                {message && <div className="notice auth-message">{message}</div>}
                <button className="primary wide auth-submit" disabled={busy}>{busy ? 'Please wait…' : isSignup ? 'Create account' : 'Login'} <ArrowRight size={17} /></button>
              </form>
            )}

            {(mode === 'login' || isSignup) && <p className="auth-switch">
              {isSignup ? 'Already have an account?' : "Don't have an account?"}
              {' '}<button type="button" onClick={() => { setMode(isSignup ? 'login' : 'signup'); setError(''); setMessage(''); setPassword(''); }}>{isSignup ? 'Login' : 'Create an account'}</button>
            </p>}
            <div className="auth-security"><ShieldCheck size={20} /><div><strong>Chitkara University Students</strong><span>This platform is exclusively for Chitkara University students.</span></div></div>
            <p className="tiny auth-footer"><span>Safe rides</span><i>•</i><span>Trusted students</span><i>•</i><span>Better journeys</span></p>
          </div>
        </div>
      </section>
    </main>
  );
}

function Shell({ user, logout, dark, toggle }) {
  const navigate = useNavigate();
  const [mobile, setMobile] = useState(false);
  const currentLocation = useLocation();

  if (currentLocation.pathname === "/dashboard") {
    return <iframe title="Chitkara Carpool Home Dashboard" className="original-dashboard-frame" src="/legacy/dashboard.html" />;
  }

  const nav = [
    ['/dashboard', 'Dashboard', Home],
    ['/find', 'Find a ride', Search],
    ['/post', 'Post a ride', PlusCircle],
    ['/my-rides', 'My rides', ClipboardList],
    ['/profile', 'Profile', User],
    ['/settings', 'Settings', SettingsIcon]
  ];

  return (
    <div className="app-shell">
      <aside className={mobile ? 'sidebar open' : 'sidebar'}>
        <div className="brand side-brand"><span className="brand-icon"><CarFront /></span> chitkara<span>carpool</span></div>
        <div className="side-label">WORKSPACE</div>
        <nav>
          {nav.map(([to, label, Icon]) => (
            <Link onClick={() => setMobile(false)} className={currentLocation.pathname === to ? 'active' : ''} to={to} key={to}>
              <Icon size={18} />{label}
            </Link>
          ))}
        </nav>
        <div className="side-bottom">
          <div className="help-card"><div className="help-icon"><ShieldCheck /></div><b>Ride with confidence</b><p>Share your journey with the campus community.</p></div>
          <div className="user-mini">
            <div className="avatar">{(user.name || user.email || 'S')[0].toUpperCase()}</div>
            <div><b>{user.name || 'Student'}</b><small>{user.email}</small></div>
            <button title="Sign out" onClick={logout}><LogOut size={17} /></button>
          </div>
        </div>
      </aside>
      {mobile && <div className="scrim" onClick={() => setMobile(false)} />}
      <main className="main">
        <header className="topbar">
          <button className="mobile-menu" onClick={() => setMobile(!mobile)}>{mobile ? <X /> : <Menu />}</button>
          <div><span className="crumb">CHITKARA UNIVERSITY</span><b>Campus carpool</b></div>
          <div className="top-actions">
            <span className="secure"><span /> Community verified</span>
            <button className="theme-btn" onClick={toggle}>{dark ? <Sun /> : <Moon />}</button>
            <button type="button" className="avatar small" title="Open Profile" onClick={() => navigate("/profile")} style={{ cursor: "pointer", border: "none" }}>
              {(user.name || "S")[0].toUpperCase()}
            </button>
          </div>
        </header>
        <div className="page">
          <Routes>
            <Route path="/dashboard" element={<Dashboard user={user} />} />
            <Route path="/find" element={<Find />} />
            <Route path="/post" element={<Post />} />
            <Route path="/my-rides" element={<MyRides />} />
            <Route path="/profile" element={<Profile user={user} />} />
            <Route path="/settings" element={<Settings dark={dark} toggle={toggle} />} />
            <Route path="/payment" element={<Payment />} />
            <Route path="*" element={<Navigate to="/dashboard" />} />
          </Routes>
        </div>
      </main>
    </div>
  );
}

function Heading({ tag, title, desc, action }) {
  return <div className="heading"><div><p className="eyebrow">{tag}</p><h1>{title}</h1><p className="muted">{desc}</p></div>{action}</div>;
}

function Dashboard({ user }) {
  const [rides, setRides] = useState([]);
  const [err, setErr] = useState('');

  useEffect(() => {
    req('/rides').then(d => setRides(d.rides || [])).catch(e => setErr(e.message));
  }, []);

  return (
    <>
      <Heading tag="YOUR CAMPUS, CONNECTED" title={`Good to see you${user.name ? ' , ' + user.name.split(' ')[0] : ''}!`} desc="Find your next ride or offer a seat to someone heading your way." action={<Link className="primary" to="/post"><PlusCircle size={17} /> Post a ride</Link>} />
      <div className="hero-banner">
        <div><p className="eyebrow light">THE SMARTER WAY TO COMMUTE</p><h2>One campus.<br />Many ways to get there.</h2><p>Connect with fellow students. Split the cost. Make the journey count.</p><Link className="light-link" to="/find">Explore available rides <ArrowRight size={16} /></Link></div>
        <div className="hero-graphic"><div className="sun-disc" /><div className="hill hill-a" /><div className="hill hill-b" /><div className="car-emoji">🚙</div><div className="pin-float"><MapPin /></div></div>
      </div>
      <div className="section-head"><div><h2>Quick overview</h2><p className="muted">Your carpool at a glance</p></div></div>
      <div className="stats-grid">
        <Stat icon={<Search />} label="Available rides" value={rides.length} tone="lavender" />
        <Stat icon={<Users />} label="Campus community" value="Together" tone="peach" />
        <Stat icon={<Wallet />} label="Shared journeys" value="Save more" tone="mint" />
      </div>
      <div className="section-head"><div><h2>Rides heading out</h2><p className="muted">Recently posted campus journeys</p></div><Link to="/find" className="text-link">View all <ArrowRight size={15} /></Link></div>
      {err ? <div className="notice">{err}. Check that the backend and MongoDB are running.</div> : <RideList rides={rides.slice(0, 3)} />}
    </>
  );
}

function Stat({ icon, label, value, tone }) {
  return <div className="stat-card"><div className={'stat-icon ' + tone}>{icon}</div><div><p>{label}</p><h3>{value}</h3></div></div>;
}

function RideList({ rides }) {
  if (!rides.length) return <div className="empty"><CarFront /><h3>No rides available yet</h3><p>Be the first to share a journey with your campus.</p><Link to="/post" className="primary">Post a ride</Link></div>;
  return <div className="ride-grid">{rides.map((r, i) => <RideCard key={r._id || i} ride={r} />)}</div>;
}

function RideCard({ ride: r }) {
  return (
    <div className="ride-card">
      <div className="ride-card-top"><span className="ride-tag"><CarFront size={14} /> Campus ride</span><b>₹{r.price ?? '—'} <small>/ seat</small></b></div>
      <div className="route"><div className="route-dots"><i /><span /><i /></div><div><b>{r.pickup || r.from || r.source || 'Pickup location'}</b><small>{r.destination || r.to || 'Chitkara University'}</small></div></div>
      <div className="ride-meta">
        <span><CalendarDays />{r.date ? new Date(r.date).toLocaleDateString('en-IN') : 'Date to confirm'}</span>
        <span><Clock />{r.time || 'Time to confirm'}</span>
        <span><Users />{r.seatsLeft ?? r.seats ?? r.availableSeats ?? '—'} seats</span>
      </div>
      <Link to="/payment" state={{ ride: r }} className="outline-btn">View & book <ArrowRight size={15} /></Link>
    </div>
  );
}

function Find() {
  const [rides, setRides] = useState([]);
  const [q, setQ] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    req('/rides').then(d => setRides(d.rides || [])).catch(e => setError(e.message));
  }, []);

  const list = rides.filter(r => JSON.stringify(r).toLowerCase().includes(q.toLowerCase()));

  return (
    <>
      <Heading tag="DISCOVER YOUR ROUTE" title="Find a ride" desc="Find a seat with someone heading in your direction." />
      <div className="searchbar"><Search /><input placeholder="Search pickup, destination or date…" value={q} onChange={e => setQ(e.target.value)} /></div>
      {error ? <div className="notice">{error}</div> : <RideList rides={list} />}
    </>
  );
}

function Post() {
  const [form, setForm] = useState({ from: '', to: 'Chitkara University', date: '', time: '', seats: 1, price: '' });
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);

  const change = e => setForm({ ...form, [e.target.name]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setMsg('');
    try {
      await req('/rides', {
        method: 'POST',
        body: JSON.stringify({
          pickup: form.from, destination: form.to, date: form.date,
          time: form.time, seats: Number(form.seats), price: Number(form.price)
        })
      });
      setMsg('Your ride has been posted successfully!');
      setForm({ from: '', to: 'Chitkara University', date: '', time: '', seats: 1, price: '' });
    } catch (e) {
      setMsg(e.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Heading tag="SHARE THE JOURNEY" title="Post a ride" desc="Offer empty seats and make someone’s commute easier." />
      <div className="form-card">
        <div className="form-intro"><div className="stat-icon lavender"><CarFront /></div><h2>Plan your journey</h2><p className="muted">Add a few details so fellow students can find your ride.</p></div>
        <form className="form-grid" onSubmit={submit}>
          <label>Pickup location<input name="from" required value={form.from} onChange={change} placeholder="e.g. Chandigarh Sector 17" /></label>
          <label>Destination<input name="to" required value={form.to} onChange={change} /></label>
          <label>Travel date<input name="date" type="date" required min={new Date().toISOString().slice(0, 10)} value={form.date} onChange={change} /></label>
          <label>Departure time<input name="time" type="time" required value={form.time} onChange={change} /></label>
          <label>Available seats<input name="seats" type="number" min="1" max="8" required value={form.seats} onChange={change} /></label>
          <label>Price per seat (₹)<input name="price" type="number" min="1" required value={form.price} onChange={change} placeholder="e.g. 80" /></label>
          <div className="form-foot">{msg && <span className={msg.includes('success') ? 'success' : 'error'}>{msg}</span>}<button className="primary" disabled={busy}>{busy ? 'Publishing…' : 'Publish ride'} <ArrowRight size={16} /></button></div>
        </form>
      </div>
    </>
  );
}

function MyRides() {
  const [rides, setRides] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    req('/rides/mine').then(d => setRides(d.rides || [])).catch(e => setError(e.message));
  }, []);

  return (
    <>
      <Heading tag="YOUR JOURNEYS" title="My rides" desc="Keep track of the rides you’ve offered and booked." />
      <div className="notice">This page displays rides created by your account. Booking requests are managed in the existing bookings API.</div>
      {error ? <div className="notice">{error}</div> : <RideList rides={rides} />}
    </>
  );
}

function Profile({ user }) {
  const navigate = useNavigate();
  const [profile, setProfile] = useState(user || {});
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [showHelp, setShowHelp] = useState(false);
  const [showContacts, setShowContacts] = useState(false);

  const getPhoto = (p) => {
    const photo = p?.photo || p?.profilePhoto || p?.photoUrl || p?.avatar;
    if (!photo) return '';
    if (photo.startsWith('http')) return photo;
    return `http://localhost:5000${photo.startsWith('/') ? '' : '/'}${photo}`;
  };

  useEffect(() => {
    const loadProfile = async () => {
      try {
        const data = await req('/users/me');
        const p = data.user || data;
        setProfile(p);
        setForm({
          name: p.name || '', phone: p.phone || '',
          department: p.department || '', year: p.year || '',
          gender: p.gender || '', address: p.address || '',
          studentId: p.studentId || ''
        });
      } catch (err) {
        setError(err.message || 'Unable to load profile.');
        setProfile(user || {});
      } finally {
        setLoading(false);
      }
    };
    loadProfile();
  }, []);

  const updateField = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const saveProfile = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');

    if (form.phone && !/^\d{10}$/.test(form.phone)) {
      setError('Please enter a valid 10-digit phone number.');
      return;
    }

    try {
      setSaving(true);
      const data = await req('/users/me', { method: 'PUT', body: JSON.stringify(form) });
      const updated = data.user || data;
      setProfile({ ...profile, ...updated, ...form });
      setEditing(false);
      setMessage('Profile updated successfully!');
      const savedUser = JSON.parse(localStorage.getItem('currentUser') || '{}');
      localStorage.setItem('currentUser', JSON.stringify({ ...savedUser, ...updated, ...form }));
    } catch (err) {
      setError(err.message || 'Could not update profile.');
    } finally {
      setSaving(false);
    }
  };

  const uploadPhoto = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Please select an image file.');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setError('Photo size must be less than 2 MB.');
      return;
    }

    const formData = new FormData();
    formData.append('photo', file);

    try {
      setError('');
      const token = localStorage.getItem('token');
      const response = await fetch(`${API}/users/me/photo`, {
        method: 'PUT',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: formData
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.message || 'Photo upload failed.');
      const updated = data.user || data;
      setProfile(prev => ({ ...prev, ...updated }));
      setMessage('Profile photo updated!');
    } catch (err) {
      setError(err.message || 'Unable to upload photo.');
    }
    e.target.value = '';
  };

  const deletePhoto = async () => {
    if (!window.confirm('Are you sure you want to remove your profile photo?')) return;
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API}/users/me/photo`, {
        method: 'DELETE',
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.message || 'Could not delete photo.');
      setProfile(prev => ({ ...prev, photo: '', profilePhoto: '', photoUrl: '', avatar: '' }));
      setMessage('Profile photo removed.');
    } catch (err) {
      setError(err.message || 'Unable to remove photo.');
    }
  };

  const initials = (profile.name || user?.name || 'S')
    .split(' ').map(word => word[0]).join('').slice(0, 2).toUpperCase();

  if (loading) return <div className="profile-page"><p>Loading your profile...</p></div>;

  return (
    <div className="profile-page">
      <Heading tag="YOUR ACCOUNT" title="My Profile" desc="Manage your personal information and campus carpool account." />
      {message && <div className="profile-success">{message}</div>}
      {error && <div className="profile-error">{error}</div>}

      <div className="profile-card profile-main-card">
        <div className="profile-photo-section">
          {getPhoto(profile) ? <img src={getPhoto(profile)} alt="Profile" className="profile-photo" /> : <div className="avatar profile-avatar">{initials}</div>}
          <div className="profile-photo-actions">
            <label className="profile-upload-btn">Change Photo<input type="file" accept="image/*" onChange={uploadPhoto} hidden /></label>
            {getPhoto(profile) && <button className="profile-delete-btn" onClick={deletePhoto}>Remove</button>}
          </div>
        </div>
        <div className="profile-main-info">
          <h2>{profile.name || 'Student'}</h2>
          <p>{profile.email || user?.email || 'No email available'}</p>
          <span className="verified"><ShieldCheck size={15} /> Chitkara Account</span>
          <p className="profile-campus-label">Chitkara University</p>
        </div>
        <button className="profile-edit-btn" onClick={() => {
          setForm({
            name: profile.name || '', phone: profile.phone || '',
            department: profile.department || '', year: profile.year || '',
            gender: profile.gender || '', address: profile.address || '',
            studentId: profile.studentId || ''
          });
          setEditing(true);
        }}>Edit Profile</button>
      </div>

      <div className="profile-section">
        <div className="profile-section-heading"><h3>Personal Information</h3><p>Your student and contact details</p></div>
        <div className="profile-details-grid">
          {[
            ['Full Name', profile.name], ['Email Address', profile.email],
            ['Phone Number', profile.phone], ['Department', profile.department],
            ['Academic Year', profile.year], ['Gender', profile.gender],
            ['Student ID', profile.studentId], ['Address', profile.address]
          ].map(([label, value]) => (
            <div className="profile-detail-item" key={label}><span>{label}</span><strong>{value || 'Not added yet'}</strong></div>
          ))}
        </div>
      </div>

      <div className="profile-section">
        <div className="profile-section-heading"><h3>Account & Services</h3><p>Quick access to your carpool account</p></div>
        <div className="profile-actions-grid">
          <button className="profile-action-card" onClick={() => navigate('/my-rides')}><span>🚘</span><div><strong>My Rides</strong><small>View your bookings and posted rides</small></div><ArrowRight size={18} /></button>
          <button className="profile-action-card" onClick={() => navigate('/settings')}><span>💳</span><div><strong>Payment Methods</strong><small>Manage your payment preferences</small></div><ArrowRight size={18} /></button>
          <button className="profile-action-card" onClick={() => setShowContacts(!showContacts)}><span>🛡️</span><div><strong>Trusted Contacts</strong><small>Important emergency helplines</small></div><ArrowRight size={18} /></button>
          <button className="profile-action-card" onClick={() => setShowHelp(!showHelp)}><span>💬</span><div><strong>Help & Support</strong><small>FAQs and contact information</small></div><ArrowRight size={18} /></button>
          <button className="profile-action-card" onClick={() => navigate('/settings')}><span>⚙️</span><div><strong>Settings</strong><small>Manage your app preferences</small></div><ArrowRight size={18} /></button>
        </div>
      </div>

      {showContacts && (
        <div className="profile-section profile-expand-section">
          <h3>Trusted & Emergency Contacts</h3><p>Keep these emergency helplines accessible.</p>
          {[['Emergency Helpline', '112'], ['Women Helpline', '181'], ['Women Helpline', '1091']].map(([label, number]) => (
            <div className="profile-contact-row" key={number}><span>{label}</span><a href={`tel:${number}`}>{number}</a></div>
          ))}
        </div>
      )}

      {showHelp && (
        <div className="profile-section profile-expand-section">
          <h3>Frequently Asked Questions</h3>
          {[
            ['How can I find a ride?', 'Open Find a Ride from the dashboard, enter your pickup and destination, and browse available rides.'],
            ['How can I post a ride?', 'Select Post a Ride, enter your journey details, available seats and fare, then submit your ride.'],
            ['Where can I see my rides?', 'Open My Rides to view your bookings and rides you have posted.'],
            ['How can I cancel a ride?', 'Go to My Rides and use the cancel option available for your booking.']
          ].map(([question, answer]) => <details className="profile-faq" key={question}><summary>{question}</summary><p>{answer}</p></details>)}
          <div className="profile-support-contact"><strong>Need more help?</strong><p>Email: support@chitkaracarpool.com</p><a href="mailto:support@chitkaracarpool.com?subject=Report%20a%20Problem">Report a Problem</a></div>
        </div>
      )}

      {editing && (
        <div className="profile-modal-overlay">
          <div className="profile-edit-modal">
            <div className="profile-modal-header"><div><h2>Edit Profile</h2><p>Update your personal information</p></div><button type="button" onClick={() => setEditing(false)}>✕</button></div>
            <form onSubmit={saveProfile}>
              <label>Full Name</label><input name="name" value={form.name || ''} onChange={updateField} required />
              <label>Email Address</label><input value={profile.email || ''} disabled /><small className="profile-input-note">Email address cannot be changed.</small>
              <label>Phone Number</label><input name="phone" value={form.phone || ''} onChange={updateField} maxLength="10" placeholder="10-digit phone number" />
              <label>Department</label><input name="department" value={form.department || ''} onChange={updateField} placeholder="e.g. CSE AI & ML" />
              <label>Academic Year</label><input name="year" value={form.year || ''} onChange={updateField} placeholder="e.g. 2nd Year" />
              <label>Gender</label>
              <select name="gender" value={form.gender || ''} onChange={updateField}>
                <option value="">Select gender</option><option value="Female">Female</option><option value="Male">Male</option><option value="Other">Other</option><option value="Prefer not to say">Prefer not to say</option>
              </select>
              <label>Student ID</label><input name="studentId" value={form.studentId || ''} onChange={updateField} />
              <label>Address</label><textarea name="address" value={form.address || ''} onChange={updateField} rows="3" />
              <div className="profile-modal-actions"><button type="button" onClick={() => setEditing(false)}>Cancel</button><button type="submit" disabled={saving}>{saving ? 'Saving...' : 'Save Changes'}</button></div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

function Settings({ dark, toggle }) {
    const [securityOpen, setSecurityOpen] = useState(false);
const navigate = useNavigate();
const [showQr, setShowQr] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [passwordBusy, setPasswordBusy] = useState(false);
  const [passwordMsg, setPasswordMsg] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [activeTab, setActiveTab] = useState('payments');
  const [method, setMethod] = useState('upi');
  const [upi, setUpi] = useState('');
  const [name, setName] = useState('');
  const [last4, setLast4] = useState('');
  const [expiry, setExpiry] = useState('');
  const [items, setItems] = useState([]);
  const [msg, setMsg] = useState('');
  const [loading, setLoading] = useState(false);

  // Password change states - correctly inside Settings
  

  const [notifications, setNotifications] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('carpoolNotifications')) || {
        rideRequests: true, bookingUpdates: true, rideReminders: true, promotional: false
      };
    } catch {
      return { rideRequests: true, bookingUpdates: true, rideReminders: true, promotional: false };
    }
  });

  const [privacy, setPrivacy] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('carpoolPrivacy')) || { showProfile: true, showPhone: false };
    } catch {
      return { showProfile: true, showPhone: false };
    }
  });

  const loadPayments = async () => {
    try {
      const data = await req('/payments');
      setItems(data.payments || []);
    } catch {
      setItems([]);
    }
  };

  async function handleChangePassword(e) {
    e.preventDefault();
    setPasswordMsg('');
    setPasswordError('');

    if (!currentPassword) {
      setPasswordError('Please enter your current password.');
      return;
    }
    if (newPassword.length < 6) {
      setPasswordError('New password must contain at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError('New password and confirm password do not match.');
      return;
    }
    if (currentPassword === newPassword) {
      setPasswordError('New password must be different from your current password.');
      return;
    }

    try {
      setPasswordBusy(true);
      const data = await req('/auth/change-password', {
        method: 'POST',
        body: JSON.stringify({ currentPassword, newPassword })
      });

      setPasswordMsg(data.message || 'Password changed successfully.');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setShowCurrentPassword(false);
      setShowNewPassword(false);
      setShowConfirmPassword(false);
    } catch (error) {
      setPasswordError(error.message || 'Could not change password.');
    } finally {
      setPasswordBusy(false);
    }
  }

  useEffect(() => { loadPayments(); }, []);
  useEffect(() => { localStorage.setItem('carpoolNotifications', JSON.stringify(notifications)); }, [notifications]);
  useEffect(() => { localStorage.setItem('carpoolPrivacy', JSON.stringify(privacy)); }, [privacy]);

  const updateNotification = key => setNotifications(prev => ({ ...prev, [key]: !prev[key] }));
  const updatePrivacy = key => setPrivacy(prev => ({ ...prev, [key]: !prev[key] }));

  async function savePayment(e) {
    e.preventDefault();
    setMsg('');

    if (method === 'upi' && !/^[\w.-]+@[\w.-]+$/.test(upi)) {
      setMsg('Please enter a valid UPI ID.');
      return;
    }
    if (method === 'card' && (!/^\d{4}$/.test(last4) || !/^\d{2}\/\d{2}$/.test(expiry))) {
      setMsg('Please enter valid card details.');
      return;
    }

    try {
      setLoading(true);
      await req('/payments', {
        method: 'POST',
        body: JSON.stringify(method === 'upi' ? { type: 'upi', upi } : { type: 'card', name, last4, expiry })
      });
      setMsg('Payment method saved successfully!');
      setUpi(''); setName(''); setLast4(''); setExpiry('');
      await loadPayments();
    } catch (error) {
      setMsg(error.message || 'Could not save payment method.');
    } finally {
      setLoading(false);
    }
  }

  const tabs = [
    { id: 'payments', icon: Wallet, title: 'Payments & Wallets', subtitle: 'Manage your payment methods' },
    { id: 'notifications', icon: Mail, title: 'Notifications', subtitle: 'Choose what updates you receive' },
    { id: 'privacy', icon: ShieldCheck, title: 'Privacy & Security', subtitle: 'Control your account privacy' },
    { id: 'appearance', icon: Moon, title: 'Appearance', subtitle: 'Personalise your experience' },
    { id: 'support', icon: Users, title: 'Help & Support', subtitle: 'Get help with your account' }
  ];

  const Toggle = ({ checked, onChange }) => (
    <button type="button" className={`settings-toggle ${checked ? 'on' : ''}`} onClick={onChange} aria-pressed={checked}><span /></button>
  );

  const PreferenceRow = ({ title, description, checked, onChange }) => (
    <div className="settings-preference-row"><div><strong>{title}</strong><p>{description}</p></div><Toggle checked={checked} onChange={onChange} /></div>
  );

  return (
    <div className="settings-page">
      <Heading tag="PERSONALISE YOUR EXPERIENCE" title="Settings" desc="Manage your account, preferences and carpool experience." />

      <div className="settings-welcome-card">
        <div className="settings-welcome-icon"><SettingsIcon size={27} /></div>
        <div><h2>Your account, your preferences.</h2><p>Make Chitkara Carpool work the way you like.</p></div>
        <ShieldCheck size={34} className="settings-welcome-shield" />
      </div>

      <div className="settings-main-layout">
        <aside className="settings-sidebar">
          <p className="settings-sidebar-label">PREFERENCES</p>
          {tabs.map(({ id, icon: Icon, title, subtitle }) => (
            <button type="button" key={id} className={`settings-nav-item ${activeTab === id ? 'active' : ''}`} onClick={() => { setActiveTab(id); setMsg(''); setPasswordMsg(''); setPasswordError(''); }}>
              <span className="settings-nav-icon"><Icon size={19} /></span>
              <span className="settings-nav-text"><strong>{title}</strong><small>{subtitle}</small></span>
              <ArrowRight size={16} />
            </button>
          ))}
        </aside>

        <div className="settings-content">
          {activeTab === 'payments' && (
            <div className="settings-panel">
              <div className="settings-panel-heading">
                <div><p className="eyebrow">PAYMENT PREFERENCES</p><h2>Payments & Wallets</h2><p className="muted">Manage your saved payment methods for faster checkout.</p></div>
                <div className="settings-panel-icon"><Wallet size={24} /></div>
              </div>
              <div className="settings-info-strip"><ShieldCheck size={19} /> Your payment methods are managed through your Chitkara Carpool account.</div>
              <h3 className="settings-subheading">Add a payment method</h3>
              <div className="settings-method-tabs">
                <button type="button" className={method === 'upi' ? 'chosen' : ''} onClick={() => { setMethod('upi'); setMsg(''); }}><QrCode size={19} /> UPI</button>
                <button type="button" className={method === 'card' ? 'chosen' : ''} onClick={() => { setMethod('card'); setMsg(''); }}><CreditCard size={19} /> Debit / Credit Card</button>
              </div>
              <form className="settings-form" onSubmit={savePayment}>
                {method === 'upi' ? (
  <>
    <label>
      UPI ID
      <input
        required
        value={upi}
        onChange={e => setUpi(e.target.value)}
        placeholder="yourname@bank"
      />
      <small>Enter your UPI ID, for example name@okaxis.</small>
    </label>

    <button
      type="button"
      className="upi-scan-btn"
      onClick={() => setShowQr(prev => !prev)}
    >
      <QrCode size={20} />
      {showQr ? 'Hide QR Code' : 'Scan QR'}
    </button>

    {showQr && (
      <div className="upi-qr-panel">
        <h3>Scan QR Code</h3>
        <p>Welcome to Chitkara Carpool demo checkout</p>
        <div className="demo-qr">
          <QRCodeSVG
  value="CHITKARA-CARPOOL-DEMO-PAYMENT"
  size={180}
  level="H"
  includeMargin={true}
/>
        </div>
        
        <small>Scan using your preferred UPI app</small>
      </div>
    )}
  </>
) : (
                  <>
                    <label>Name on card<input required value={name} onChange={e => setName(e.target.value)} placeholder="Cardholder name" /></label>
                    <label>Last 4 digits of card<input required maxLength="4" inputMode="numeric" value={last4} onChange={e => setLast4(e.target.value.replace(/\D/g, ''))} placeholder="1234" /></label>
                    <label>Expiry date (MM/YY)<input required maxLength="5" value={expiry} onChange={e => { let v = e.target.value.replace(/\D/g, '').slice(0, 4); if (v.length > 2) v = v.slice(0, 2) + '/' + v.slice(2); setExpiry(v); }} placeholder="08/28" /></label>
                    <small className="settings-security-note">Only the last four digits are collected here. Never enter your CVV or full card number.</small>
                  </>
                )}
                {msg && <div className={msg.includes('successfully') ? 'profile-success' : 'profile-error'}>{msg}</div>}
                <button className="primary settings-save-btn" disabled={loading}>{loading ? 'Saving...' : 'Save payment method'} <ArrowRight size={17} /></button>
              </form>
              <div className="settings-divider" />
              <div className="settings-panel-heading"><div><h3>Saved payment methods</h3><p className="muted">Your previously saved payment details.</p></div><span className="settings-count">{items.length} saved</span></div>
              {items.length ? (
                <div className="settings-saved-list">
                  {items.map(item => (
                    <div className="settings-saved-item" key={item._id}>
                      <div className="settings-saved-icon">{item.type === 'upi' ? <QrCode /> : <CreditCard />}</div>
                      <div><strong>{item.type === 'upi' ? item.upi : `Card ending ${item.last4}`}</strong><small>{item.type === 'upi' ? 'UPI payment' : item.name || 'Bank card'}</small></div>
                      <span className="settings-saved-status"><CheckCircle2 size={15} /> Saved</span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="settings-empty"><Wallet size={27} /><strong>No saved payment methods</strong><p>Add a UPI ID or card to make checkout easier.</p></div>
              )}
            </div>
          )}

          {activeTab === 'notifications' && (
            <div className="settings-panel">
              <div className="settings-panel-heading"><div><p className="eyebrow">STAY UPDATED</p><h2>Notification Preferences</h2><p className="muted">Choose which carpool updates you want to receive.</p></div><div className="settings-panel-icon"><Mail size={24} /></div></div>
              <div className="settings-preference-group">
                <h3>Ride notifications</h3>
                <PreferenceRow title="Ride requests" description="Updates when someone requests to join your ride." checked={notifications.rideRequests} onChange={() => updateNotification('rideRequests')} />
                <PreferenceRow title="Booking updates" description="Updates when your booking is accepted or rejected." checked={notifications.bookingUpdates} onChange={() => updateNotification('bookingUpdates')} />
                <PreferenceRow title="Ride reminders" description="Reminders about your upcoming journeys." checked={notifications.rideReminders} onChange={() => updateNotification('rideReminders')} />
              </div>
              <div className="settings-preference-group">
                <h3>Other updates</h3>
                <PreferenceRow title="Announcements & offers" description="Occasional platform news and announcements." checked={notifications.promotional} onChange={() => updateNotification('promotional')} />
              </div>
              <div className="settings-info-strip"><CheckCircle2 size={18} /> Your notification preferences are saved automatically on this device.</div>
            </div>
          )}

          {activeTab === 'privacy' && (
  <div className="settings-panel">
    <div className="settings-panel-heading">
      <div>
        <p className="eyebrow">ACCOUNT PROTECTION</p>
        <h2>Privacy & Security</h2>
        <p className="muted">Manage how your information is displayed and protect your account.</p>
      </div>
      <div className="settings-panel-icon"><ShieldCheck size={24} /></div>
    </div>

    <div className="settings-preference-group">
      <h3>Profile visibility</h3>
      <PreferenceRow
        title="Show my profile to campus users"
        description="Allow other students to view your basic profile."
        checked={privacy.showProfile}
        onChange={() => updatePrivacy('showProfile')}
      />
      <PreferenceRow
        title="Show my phone number"
        description="Allow your phone number to be visible to other students."
        checked={privacy.showPhone}
        onChange={() => updatePrivacy('showPhone')}
      />
    </div>

    <button
      type="button"
      className={`settings-security-card security-accordion-trigger ${securityOpen ? 'open' : ''}`}
      onClick={() => {
        setSecurityOpen(prev => !prev);
        setPasswordMsg('');
        setPasswordError('');
      }}
      aria-expanded={securityOpen}
    >
      <div className="settings-security-icon">
        <LockKeyhole size={22} />
      </div>
      <div className="security-card-text">
        <strong>Password & login security</strong>
        <p>Change your account password securely using your current password.</p>
      </div>
      <span className="security-chevron">{securityOpen ? '−' : '+'}</span>
    </button>

    {securityOpen && (
      <div className="security-accordion-content">

        <div className="security-content-heading">
          <h3>Change your password</h3>
          <p>Enter your current password and choose a new secure password.</p>
        </div>

        <form className="settings-form" onSubmit={handleChangePassword}>
          <label>
            Current Password
            <div className="password-field">
              <input
                type={showCurrentPassword ? 'text' : 'password'}
                value={currentPassword}
                onChange={e => setCurrentPassword(e.target.value)}
                placeholder="Enter current password"
                autoComplete="current-password"
                required
              />
              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowCurrentPassword(prev => !prev)}
                aria-label={showCurrentPassword ? 'Hide password' : 'Show password'}
              >
                {showCurrentPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </label>

          <label>
            New Password
            <div className="password-field">
              <input
                type={showNewPassword ? 'text' : 'password'}
                value={newPassword}
                onChange={e => setNewPassword(e.target.value)}
                placeholder="Enter new password"
                autoComplete="new-password"
                minLength={6}
                required
              />
              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowNewPassword(prev => !prev)}
                aria-label={showNewPassword ? 'Hide password' : 'Show password'}
              >
                {showNewPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
            <small>Use at least 6 characters.</small>
          </label>

          <label>
            Confirm New Password
            <div className="password-field">
              <input
                type={showConfirmPassword ? 'text' : 'password'}
                value={confirmPassword}
                onChange={e => setConfirmPassword(e.target.value)}
                placeholder="Re-enter new password"
                autoComplete="new-password"
                minLength={6}
                required
              />
              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowConfirmPassword(prev => !prev)}
                aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
              >
                {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </label>

          <div className="security-password-rules">
            <ShieldCheck size={17} />
            Your new password must contain at least 6 characters and must be different from your current password.
          </div>

          {passwordError && <div className="profile-error">{passwordError}</div>}
          {passwordMsg && <div className="profile-success">{passwordMsg}</div>}

          <button
            type="submit"
            className="primary settings-save-btn"
            disabled={passwordBusy}
          >
            {passwordBusy ? 'Updating Password...' : 'Change Password'}
            <ArrowRight size={17} />
          </button>
        </form>

       <button
  type="button"
  className="settings-security-card security-link-card"
  onClick={() => navigate('/?forgot=1')}
>
  <div className="settings-security-icon">
    <Mail size={22} />
  </div>

  <div>
    <strong>Forgot your current password?</strong>
    <p>Reset your password using the OTP sent to your registered email.</p>
  </div>

  <ArrowRight size={18} />
</button>

        <div className="settings-security-card">
          <div className="settings-security-icon"><ShieldCheck size={22} /></div>
          <div>
            <strong>Verified campus account</strong>
            <p>Your account is part of the Chitkara Carpool student community.</p>
          </div>
        </div>

        <div className="settings-info-strip">
          <ShieldCheck size={18} />
          Never share your password or login credentials with anyone.
        </div>

      </div>
    )}

    <div className="settings-info-strip">
      <ShieldCheck size={18} />
      Privacy preferences are saved on this device. They do not change server-side profile visibility.
    </div>
  </div>
)}

          {activeTab === 'appearance' && (
            <div className="settings-panel">
              <div className="settings-panel-heading"><div><p className="eyebrow">MAKE IT YOURS</p><h2>Appearance</h2><p className="muted">Choose the look that feels comfortable to you.</p></div><div className="settings-panel-icon">{dark ? <Moon size={24} /> : <Sun size={24} />}</div></div>
              <div className="settings-theme-options">
                <button type="button" className={`settings-theme-card ${!dark ? 'selected' : ''}`} onClick={() => !dark || toggle()}>
                  <div className="settings-theme-preview light-preview"><span /><span /><span /></div>
                  <strong><Sun size={17} /> Light mode</strong><small>Bright and comfortable</small>
                  {!dark && <span className="settings-selected-label"><CheckCircle2 size={14} /> Active</span>}
                </button>
                <button type="button" className={`settings-theme-card ${dark ? 'selected' : ''}`} onClick={() => dark || toggle()}>
                  <div className="settings-theme-preview dark-preview"><span /><span /><span /></div>
                  <strong><Moon size={17} /> Dark mode</strong><small>Easy on the eyes</small>
                  {dark && <span className="settings-selected-label"><CheckCircle2 size={14} /> Active</span>}
                </button>
              </div>
              <div className="settings-info-strip"><CheckCircle2 size={18} /> Your theme preference is applied across the app and saved automatically.</div>
            </div>
          )}

          {activeTab === 'support' && (
            <div className="settings-panel">
              <div className="settings-panel-heading"><div><p className="eyebrow">WE ARE HERE TO HELP</p><h2>Help & Support</h2><p className="muted">Need assistance with your carpool experience?</p></div><div className="settings-panel-icon"><Users size={24} /></div></div>
              <div className="settings-support-card">
                <div className="settings-support-icon">💬</div>
                <div><h3>Contact Support</h3><p>Reach out to our support team for questions or technical issues.</p><a href="mailto:support@chitkaracarpool.com?subject=Chitkara%20Carpool%20Support">Email support@chitkaracarpool.com <ArrowRight size={15} /></a></div>
              </div>
              <h3 className="settings-subheading">Frequently asked questions</h3>
              {[
                ['How do I find a ride?', 'Open Find a Ride, search for your pickup or destination and choose a suitable ride.'],
                ['How do I post a ride?', 'Open Post a Ride, enter your journey details, seats and price, then publish.'],
                ['Where can I check my bookings?', 'Visit My Rides to check your rides and bookings.'],
                ['How can I reset my password?', 'Go to the login screen and select Forgot Password to request a reset code.']
              ].map(([question, answer]) => <details className="settings-faq" key={question}><summary>{question}</summary><p>{answer}</p></details>)}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function Payment() {
  const nav = useNavigate();
  const loc = useLocation();
  const ride = loc.state?.ride;
  const [method, setMethod] = useState('upi');
  const [showQr, setShowQr] = useState(false);
  const [seats, setSeats] = useState(1);
  const [status, setStatus] = useState('');
  const amount = (Number(ride?.price) || 0) * seats;

  async function checkout() {
    setStatus('');
    try {
      const orderData = await req('/razorpay/order', {
        method: 'POST',
        body: JSON.stringify({ rideId: ride.id || ride._id, seats })
      });

      await new Promise((resolve, reject) => {
        if (window.Razorpay) return resolve();
        const script = document.createElement('script');
        script.src = 'https://checkout.razorpay.com/v1/checkout.js';
        script.onload = resolve;
        script.onerror = () => reject(Error('Could not load secure Razorpay checkout.'));
        document.body.appendChild(script);
      });

      const options = {
        key: orderData.keyId,
        amount: orderData.order.amount,
        currency: 'INR',
        name: 'Chitkara Carpool',
        description: `${orderData.ride.pickup} to ${orderData.ride.destination}`,
        order_id: orderData.order.id,
        method: { upi: true, card: true, netbanking: true },
        config: {
          display: {
            blocks: {
              upi: { name: 'Pay using UPI', instruments: [{ method: 'upi' }] },
              cards: { name: 'Cards', instruments: [{ method: 'card' }] },
              banking: { name: 'Netbanking', instruments: [{ method: 'netbanking' }] }
            },
            sequence: ['block.upi', 'block.cards', 'block.banking'],
            preferences: { show_default_blocks: true }
          }
        },
        handler: async response => {
          try {
            await req('/razorpay/verify', { method: 'POST', body: JSON.stringify(response) });
            await req('/bookings', { method: 'POST', body: JSON.stringify({ rideId: ride.id || ride._id, seats }) });
            setStatus('Payment verified and booking request sent. The ride owner can now accept your request.');
          } catch (e) {
            setStatus('Payment received, but booking needs attention: ' + e.message);
          }
        },
        modal: { ondismiss: () => setStatus('Payment window closed. No booking request was sent.') },
        theme: { color: '#79549b' }
      };

      const rz = new window.Razorpay(options);
      rz.on('payment.failed', response => setStatus(response.error?.description || 'Payment failed. Please try again.'));
      rz.open();
    } catch (e) {
      setStatus(e.message);
    }
  }

  return (
    <>
      <Heading tag="SECURE CHECKOUT" title="Ride payment" desc="Review your ride and choose a payment method." />
      <div className="checkout">
        <div className="form-card">
          <h2>Ride summary</h2>
          {ride ? <RideCard ride={ride} /> : <p className="muted">Choose a ride from Find a ride to start booking.</p>}
          <label className="seat-select">Number of seats
            <select value={seats} onChange={e => setSeats(Number(e.target.value))}>{[1, 2, 3, 4].map(n => <option key={n}>{n}</option>)}</select>
          </label>
          <div className="total-row"><span>Total amount</span><b>₹{amount}</b></div>
        </div>
        <div className="form-card">
          <h2>Payment method</h2>
          <button className={'payment-choice ' + (method === 'upi' ? 'chosen' : '')} onClick={() => setMethod('upi')}><QrCode /> UPI / QR code <span>Recommended</span></button>
          <button className={'payment-choice ' + (method === 'card' ? 'chosen' : '')} onClick={() => setMethod('card')}><CreditCard /> Credit / Debit card</button>
          <button className={'payment-choice ' + (method === 'netbanking' ? 'chosen' : '')} onClick={() => setMethod('netbanking')}><Wallet /> Netbanking</button>
          <div className="secure-note"><ShieldCheck /> Payments are processed securely by Razorpay when live credentials are configured.</div>
          <button className="primary wide" onClick={checkout} disabled={!ride}>Continue to payment <ArrowRight /></button>
          {status && <p className="notice">{status}</p>}
        </div>
      </div>
    </>
  );
}

export default App;
