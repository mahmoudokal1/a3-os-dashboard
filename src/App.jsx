import Orders from './Orders.jsx';
import { useCallback, useEffect, useMemo, useState } from 'react';

const MONEY = new Intl.NumberFormat('en-EG', {
  style: 'currency',
  currency: 'EGP',
  maximumFractionDigits: 0
});

const NUMBER = new Intl.NumberFormat('en-EG', { maximumFractionDigits: 0 });

async function requestJson(url, options = {}) {
  const response = await fetch(url, {
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || !data.ok) {
    const error = new Error(data.error || 'Request failed.');
    error.status = response.status;
    throw error;
  }
  return data;
}

function api(action, payload = {}) {
  return requestJson('/api/a3', {
    method: 'POST',
    body: JSON.stringify({ action, payload })
  });
}

function Icon({ name, size = 18 }) {
  const paths = {
    overview: 'M4 13h6V4H4v9Zm10 7h6V11h-6v9ZM4 20h6v-3H4v3Zm10-13h6V4h-6v3Z',
    orders: 'M6 3h12l2 4v14H4V7l2-4Zm1.2 2L6.2 7h11.6l-1-2H7.2ZM6 9v10h12V9H6Zm3 2h6v2H9v-2Z',
    inventory: 'M3 6.5 12 2l9 4.5V18l-9 4-9-4V6.5Zm3 1.2 6 3 6-3-6-3-6 3Zm-1 2v7l6 2.7v-7L5 9.7Zm8 9.7 6-2.7v-7l-6 3v7Z',
    finance: 'M3 5h18v14H3V5Zm2 2v10h14V7H5Zm7 1a4 4 0 1 1 0 8 4 4 0 0 1 0-8Zm0 2a2 2 0 1 0 0 4 2 2 0 0 0 0-4ZM6 9h2v2H6V9Zm10 4h2v2h-2v-2Z',
    marketing: 'M4 11V5l14-3v14l-8-1.7V20H7v-6.3L4 13v-2Zm2-4.4v4.8l10 2.1v-9L6 6.6Z',
    settings: 'M19.4 13a7.7 7.7 0 0 0 0-2l2-1.5-2-3.5-2.4 1a8 8 0 0 0-1.7-1L15 3.4h-4L10.7 6A8 8 0 0 0 9 7L6.6 6l-2 3.5L6.6 11a7.7 7.7 0 0 0 0 2l-2 1.5 2 3.5L9 17a8 8 0 0 0 1.7 1l.3 2.6h4l.3-2.6a8 8 0 0 0 1.7-1l2.4 1 2-3.5-2-1.5ZM13 16a4 4 0 1 1 0-8 4 4 0 0 1 0 8Z',
    refresh: 'M17.7 6.3A8 8 0 1 0 20 12h-2a6 6 0 1 1-1.8-4.3L13 11h8V3l-3.3 3.3Z',
    eye: 'M12 5c5 0 9 4.7 9 7s-4 7-9 7-9-4.7-9-7 4-7 9-7Zm0 2c-3.5 0-6.5 3.1-7 5 .5 1.9 3.5 5 7 5s6.5-3.1 7-5c-.5-1.9-3.5-5-7-5Zm0 2.5A2.5 2.5 0 1 1 12 14a2.5 2.5 0 0 1 0-5Z',
    logout: 'M10 3h9v18h-9v-2h7V5h-7V3Zm1.6 5.4L10.2 7 5.2 12l5 5 1.4-1.4L9 13h6v-2H9l2.6-2.6Z'
  };
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path fill="currentColor" d={paths[name] || paths.overview} />
    </svg>
  );
}

function Login({ onAuthenticated }) {
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      await requestJson('/api/login', {
        method: 'POST',
        body: JSON.stringify({ password })
      });
      setPassword('');
      onAuthenticated();
    } catch (loginError) {
      setError(loginError.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="login-shell">
      <div className="ambient ambient-a" />
      <div className="ambient ambient-b" />
      <form className="login-card glass" onSubmit={submit}>
        <img className="a3-full-logo" src="/a3-logo.png" alt="A³ JEANS" />
        <p className="eyebrow">BUSINESS INTELLIGENCE</p>
        <h1>Welcome to A³ OS</h1>
        <p className="login-copy">Your private operations and performance workspace.</p>
        <label>
          Dashboard password
          <input
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            autoComplete="current-password"
            required
            minLength={8}
            placeholder="Enter your password"
          />
        </label>
        {error && <div className="form-error">{error}</div>}
        <button className="primary-button" disabled={busy}>
          {busy ? 'Opening workspace…' : 'Enter dashboard'}
        </button>
        <p className="secure-note">Protected session · No Shopify credentials in the browser</p>
      </form>
    </main>
  );
}

function Sidebar({ onLogout, page, setPage }) {
  const modules = [
    ['overview', 'Overview', true],
    ['orders', 'Orders', true],
    ['inventory', 'Inventory', false],
    ['finance', 'Finance', false],
    ['marketing', 'Marketing', false],
    ['settings', 'Settings', false]
  ];

  return (
    <aside className="sidebar glass">
      <div className="sidebar-brand">
        <img className="a3-logo" src="/a3-logo.png" alt="A³ JEANS"/><span>GLASS INTELLIGENCE</span>
      </div>
      <nav>
        {modules.map(([icon, label, active]) => (
          <button key={label} className={`nav-item ${page === icon ? 'active' : ''}`} disabled={!active} onClick={() => setPage(icon)}>
            <Icon name={icon} />
            <span>{label}</span>
            {!active && <em>Soon</em>}
          </button>
        ))}
      </nav>
      <div className="sidebar-footer">
        <div className="live-dot"><i /> Shopify connection</div>
        <button className="logout-button" onClick={onLogout}><Icon name="logout" /> Sign out</button>
      </div>
    </aside>
  );
}

function MetricCard({ label, value, note, tone = 'neutral', privateValue, privacy }) {
  return (
    <article className={`metric-card glass tone-${tone}`}>
      <div className="metric-top"><span>{label}</span><i /></div>
      <strong className={privateValue && privacy ? 'private-value' : ''}>{value}</strong>
      <small>{note}</small>
    </article>
  );
}

function RevenueChart({ data = [], privacy }) {
  const width = 760;
  const height = 240;
  const padding = 28;
  const maxRevenue = Math.max(1, ...data.map((item) => Number(item.revenue) || 0));
  const maxOrders = Math.max(1, ...data.map((item) => Number(item.orders) || 0));
  const gap = data.length > 1 ? (width - padding * 2) / (data.length - 1) : 0;
  const points = data.map((item, index) => {
    const x = padding + index * gap;
    const y = height - padding - ((Number(item.revenue) || 0) / maxRevenue) * (height - padding * 2);
    return `${x},${y}`;
  }).join(' ');

  return (
    <div className={`chart-wrap ${privacy ? 'chart-private' : ''}`}>
      <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Daily orders and revenue chart">
        {[0.25, 0.5, 0.75].map((fraction) => (
          <line key={fraction} x1={padding} x2={width - padding} y1={height * fraction} y2={height * fraction} className="grid-line" />
        ))}
        {data.map((item, index) => {
          const x = padding + index * gap;
          const barHeight = ((Number(item.orders) || 0) / maxOrders) * 82;
          return <rect key={item.date} x={x - 8} y={height - padding - barHeight} width="16" height={barHeight} rx="8" className="order-bar" />;
        })}
        {data.length > 1 && <polyline points={points} className="revenue-line" />}
        {data.map((item, index) => {
          const [year, month, day] = item.date.split('-');
          if (data.length > 12 && index % Math.ceil(data.length / 7) !== 0 && index !== data.length - 1) return null;
          return <text key={`label-${item.date}`} x={padding + index * gap} y={height - 4} className="axis-label">{day}/{month}</text>;
        })}
      </svg>
      {!data.length && <div className="empty-chart">No orders in this period.</div>}
    </div>
  );
}

function StatusPill({ value, kind }) {
  const normalized = String(value || 'Unknown').toLowerCase().replaceAll('_', ' ');
  return <span className={`status-pill status-${kind}`}>{normalized}</span>;
}

function formatDate(value) {
  if (!value) return '—';
  return new Intl.DateTimeFormat('en-EG', {
    day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Cairo'
  }).format(new Date(value));
}

function Dashboard({ initialData, onUnauthenticated }) {
  const [data, setData] = useState(initialData);
  const [page, setPage] = useState('orders');
  const [preset, setPreset] = useState('last7');
  const [loading, setLoading] = useState(false);
  const [syncing, setSyncing] = useState('');
  const [privacy, setPrivacy] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async (nextPreset = preset) => {
    setLoading(true);
    setError('');
    try {
      const result = await api('dashboard.overview', { preset: nextPreset });
      setData(result.data);
    } catch (loadError) {
      if (loadError.status === 401) return onUnauthenticated();
      setError(loadError.message);
    } finally {
      setLoading(false);
    }
  }, [preset, onUnauthenticated]);

  async function changePreset(nextPreset) {
    setPreset(nextPreset);
    await load(nextPreset);
  }

  async function sync(kind) {
    setSyncing(kind);
    setError('');
    try {
      await api(kind === 'orders' ? 'sync.orders' : 'sync.catalog');
      await load();
    } catch (syncError) {
      setError(syncError.message);
    } finally {
      setSyncing('');
    }
  }

  async function logout() {
    await requestJson('/api/logout', { method: 'POST', body: '{}' }).catch(() => {});
    onUnauthenticated();
  }

  const metrics = data?.metrics || {};
  const syncStatus = data?.syncStatus || {};
  const lastUpdated = useMemo(() => formatDate(data?.generatedAt), [data?.generatedAt]);

  return (
    <div className="app-shell">
      <div className="ambient ambient-a" />
      <div className="ambient ambient-b" />
      <Sidebar onLogout={logout} page={page} setPage={setPage} />
      {page === 'orders' ? <Orders api={api} onUnauthenticated={onUnauthenticated}/> : (
      <main className="dashboard-main">
        <header className="topbar">
          <div>
            <p className="eyebrow">A³ JEANS · EXECUTIVE OVERVIEW</p>
            <h1>Good evening, Mahmoud.</h1>
            <p className="subtitle">Here’s what’s happening across your store.</p>
          </div>
          <div className="top-actions">
            <button className={`icon-button ${privacy ? 'selected' : ''}`} onClick={() => setPrivacy((value) => !value)} title="Privacy mode"><Icon name="eye" /></button>
            <button className="secondary-button" onClick={() => load()} disabled={loading}><Icon name="refresh" /> {loading ? 'Refreshing…' : 'Refresh'}</button>
          </div>
        </header>

        <section className="control-strip glass">
          <div className="preset-group">
            {[
              ['today', 'Today'],
              ['yesterday', 'Yesterday'],
              ['last7', 'Last 7 days'],
              ['month', 'This month']
            ].map(([value, label]) => (
              <button key={value} onClick={() => changePreset(value)} className={preset === value ? 'active' : ''}>{label}</button>
            ))}
          </div>
          <div className="update-copy"><i /> Updated {lastUpdated}</div>
        </section>

        {error && <div className="error-banner">{error}</div>}

        <section className="metrics-grid">
          <MetricCard label="Booked revenue" value={MONEY.format(metrics.bookedRevenue || 0)} note={`${NUMBER.format(metrics.totalOrders || 0)} orders`} tone="yellow" privateValue privacy={privacy} />
          <MetricCard label="Shopify reported received" value={MONEY.format(metrics.shopifyReportedReceived || 0)} note="Not confirmed business cash" tone="green" privateValue privacy={privacy} />
          <MetricCard label="Average order value" value={MONEY.format(metrics.averageOrderValue || 0)} note={`${NUMBER.format(metrics.paidOrders || 0)} paid orders`} privateValue privacy={privacy} />
          <MetricCard label="Fulfilled orders" value={NUMBER.format(metrics.fulfilledOrders || 0)} note={`${NUMBER.format(metrics.cancelledOrders || 0)} cancelled`} tone="blue" />
          <MetricCard label="Active products" value={NUMBER.format(metrics.activeProducts || 0)} note={`${NUMBER.format(metrics.totalVariants || 0)} variants`} />
          <MetricCard label="Shopify available" value={NUMBER.format(metrics.inventoryAvailable || 0)} note={`${NUMBER.format(metrics.shopifyOutOfStock || 0)} variants out of stock`} tone="orange" />
        </section>

        <section className="dashboard-grid">
          <article className="panel glass performance-panel">
            <div className="panel-heading">
              <div><p className="eyebrow">PERFORMANCE</p><h2>Revenue momentum</h2></div>
              <div className="legend"><span className="revenue-key" /> Revenue <span className="orders-key" /> Orders</div>
            </div>
            <RevenueChart data={data?.dailySeries || []} privacy={privacy} />
          </article>

          <article className="panel glass sync-panel">
            <div className="panel-heading"><div><p className="eyebrow">SYSTEM</p><h2>Live synchronization</h2></div></div>
            <div className="sync-list">
              <div><span><i className={syncStatus.automaticOrdersSync ? 'online' : ''} /> Orders</span><strong>{formatDate(syncStatus.ordersLastSuccess)}</strong></div>
              <div><span><i className={syncStatus.automaticCatalogSync ? 'online' : ''} /> Catalog</span><strong>{formatDate(syncStatus.catalogLastSuccess)}</strong></div>
            </div>
            <button className="sync-button" onClick={() => sync('orders')} disabled={Boolean(syncing)}>{syncing === 'orders' ? 'Syncing orders…' : 'Sync orders now'}</button>
            <button className="sync-button muted" onClick={() => sync('catalog')} disabled={Boolean(syncing)}>{syncing === 'catalog' ? 'Syncing catalog…' : 'Sync catalog now'}</button>
          </article>
        </section>

        <section className="panel glass orders-panel">
          <div className="panel-heading">
            <div><p className="eyebrow">LATEST ACTIVITY</p><h2>Recent orders</h2></div>
            <span className="range-badge">{data?.range?.label || 'Selected period'}</span>
          </div>
          <div className="table-scroll">
            <table>
              <thead><tr><th>Order</th><th>Date</th><th>Payment</th><th>Fulfillment</th><th className="align-right">Total</th></tr></thead>
              <tbody>
                {(data?.recentOrders || []).map((order) => (
                  <tr key={order.orderId}>
                    <td><strong>{order.orderNumber}</strong>{order.cancelled && <small className="cancelled-label">Cancelled</small>}</td>
                    <td>{formatDate(order.createdAt)}</td>
                    <td><StatusPill value={order.financialStatus} kind="payment" /></td>
                    <td><StatusPill value={order.fulfillmentStatus} kind="fulfillment" /></td>
                    <td className={`align-right amount ${privacy ? 'private-value' : ''}`}>{MONEY.format(order.total || 0)}</td>
                  </tr>
                ))}
                {!data?.recentOrders?.length && <tr><td colSpan="5" className="empty-row">No orders in this period.</td></tr>}
              </tbody>
            </table>
          </div>
        </section>

        <footer>Data from Shopify and A³ OS · Africa/Cairo · Financial cash ledgers are not configured yet.</footer>
      </main>
      )}
    </div>
  );
}

export default function App() {
  const [state, setState] = useState({ status: 'checking', data: null });

  const bootstrap = useCallback(async () => {
    setState({ status: 'checking', data: null });
    try {
      await api('health');
      const overview = await api('dashboard.overview', { preset: 'last7' });
      setState({ status: 'authenticated', data: overview.data });
    } catch (error) {
      if (error.status === 401) setState({ status: 'login', data: null });
      else setState({ status: 'error', data: null, error: error.message });
    }
  }, []);

  useEffect(() => { bootstrap(); }, [bootstrap]);

  if (state.status === 'checking') {
    return <div className="loading-screen"><img className="a3-full-logo" src="/a3-logo.png" alt="A³ JEANS" /><span>Opening Glass Intelligence…</span></div>;
  }

  if (state.status === 'login') return <Login onAuthenticated={bootstrap} />;

  if (state.status === 'error') {
    return <div className="fatal-screen"><img className="a3-full-logo" src="/a3-logo.png" alt="A³ JEANS" /><h1>Dashboard unavailable</h1><p>{state.error}</p><button className="primary-button" onClick={bootstrap}>Try again</button></div>;
  }

  return <Dashboard initialData={state.data} onUnauthenticated={() => setState({ status: 'login', data: null })} />;
}
