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
    search: 'M10.5 3a7.5 7.5 0 1 0 4.7 13.3L20 21l1-1-4.7-4.8A7.5 7.5 0 0 0 10.5 3Zm0 2a5.5 5.5 0 1 1 0 11 5.5 5.5 0 0 1 0-11Z',
    close: 'm6.4 5 5.6 5.6L17.6 5 19 6.4 13.4 12l5.6 5.6-1.4 1.4-5.6-5.6L6.4 19 5 17.6l5.6-5.6L5 6.4 6.4 5Z',
    chevron: 'm9 5 7 7-7 7-1.4-1.4L13.2 12 7.6 6.4 9 5Z',
    logout: 'M10 3h9v18h-9v-2h7V5h-7V3Zm1.6 5.4L10.2 7 5.2 12l5 5 1.4-1.4L9 13h6v-2H9l2.6-2.6Z'
  };
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path fill="currentColor" d={paths[name] || paths.overview} />
    </svg>
  );
}

function BrandLogo({ placement = 'default' }) {
  return (
    <div className={`brand-logo brand-logo-${placement}`}>
      <img src="/a3-jeans-logo.png" alt="A³ JEANS" />
    </div>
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
        <BrandLogo placement="login" />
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

function Sidebar({ currentView, onNavigate, onLogout }) {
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
        <BrandLogo placement="sidebar" />
        <span>Glass Intelligence</span>
      </div>
      <nav>
        {modules.map(([icon, label, enabled]) => (
          <button
            key={label}
            className={`nav-item ${currentView === icon ? 'active' : ''}`}
            disabled={!enabled}
            onClick={() => enabled && onNavigate(icon)}
          >
            <Icon name={icon} />
            <span>{label}</span>
            {!enabled && <em>Soon</em>}
          </button>
        ))}
      </nav>
      <div className="sidebar-footer">
        <div className="live-dot"><i /> Shopify sync active</div>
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

function formatFullDate(value) {
  if (!value) return '—';
  return new Intl.DateTimeFormat('en-EG', {
    day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Cairo'
  }).format(new Date(value));
}

function OrderDetail({ order, loading, onClose, privacy }) {
  return (
    <div className="drawer-backdrop" onMouseDown={onClose}>
      <aside className="order-drawer glass" onMouseDown={(event) => event.stopPropagation()}>
        <div className="drawer-heading">
          <div>
            <p className="eyebrow">ORDER DETAILS</p>
            <h2>{order?.orderNumber || 'Loading…'}</h2>
          </div>
          <button className="icon-button" onClick={onClose} aria-label="Close order details"><Icon name="close" /></button>
        </div>

        {loading ? (
          <div className="drawer-loading">Loading order…</div>
        ) : order ? (
          <>
            <div className="order-meta">
              <div><span>Created</span><strong>{formatFullDate(order.createdAt)}</strong></div>
              <div><span>Payment</span><StatusPill value={order.financialStatus} kind="payment" /></div>
              <div><span>Fulfillment</span><StatusPill value={order.fulfillmentStatus} kind="fulfillment" /></div>
            </div>

            {order.cancelled && <div className="drawer-alert">Cancelled {order.cancelledAt ? `on ${formatFullDate(order.cancelledAt)}` : ''}</div>}

            <section className="drawer-section">
              <div className="drawer-section-title"><h3>Items</h3><span>{NUMBER.format(order.items?.length || 0)} lines</span></div>
              <div className="line-items">
                {(order.items || []).map((item) => (
                  <div className="line-item" key={item.lineId}>
                    <div className="line-quantity">{NUMBER.format(item.currentQuantity || item.quantity || 0)}×</div>
                    <div className="line-copy">
                      <strong>{item.title || 'Untitled item'}</strong>
                      <span>{[item.variantTitle, item.sku && `SKU ${item.sku}`].filter(Boolean).join(' · ') || 'No variant details'}</span>
                      {(item.jacketColor || item.jacketSize || item.bundleSize) && (
                        <small>{[item.jacketColor, item.jacketSize, item.bundleSize && `Bundle ${item.bundleSize}`].filter(Boolean).join(' · ')}</small>
                      )}
                    </div>
                    <strong className={privacy ? 'private-value' : ''}>{MONEY.format(item.discountedTotal || 0)}</strong>
                  </div>
                ))}
                {!order.items?.length && <div className="drawer-empty">No active line items.</div>}
              </div>
            </section>

            <section className="drawer-section totals-card">
              <div><span>Subtotal</span><strong className={privacy ? 'private-value' : ''}>{MONEY.format(order.subtotal || 0)}</strong></div>
              <div><span>Discounts</span><strong className={privacy ? 'private-value' : ''}>− {MONEY.format(order.discounts || 0)}</strong></div>
              <div><span>Shipping</span><strong className={privacy ? 'private-value' : ''}>{MONEY.format(order.shipping || 0)}</strong></div>
              {order.refunded > 0 && <div><span>Refunded</span><strong className={privacy ? 'private-value' : ''}>− {MONEY.format(order.refunded)}</strong></div>}
              <div className="grand-total"><span>Total</span><strong className={privacy ? 'private-value' : ''}>{MONEY.format(order.total || 0)}</strong></div>
              <div><span>Shopify reported received</span><strong className={privacy ? 'private-value' : ''}>{MONEY.format(order.received || 0)}</strong></div>
              <div><span>Outstanding</span><strong className={privacy ? 'private-value' : ''}>{MONEY.format(order.outstanding || 0)}</strong></div>
            </section>

            {(order.paymentMethods?.length || order.tags?.length) && (
              <section className="drawer-section detail-chips">
                {order.paymentMethods?.map((method) => <span key={`pay-${method}`}>{method}</span>)}
                {order.tags?.map((tag) => <span key={`tag-${tag}`}>{tag}</span>)}
              </section>
            )}
          </>
        ) : <div className="drawer-empty">Order details are unavailable.</div>}
      </aside>
    </div>
  );
}

function OrdersPage({ onUnauthenticated }) {
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [financialStatus, setFinancialStatus] = useState('');
  const [fulfillmentStatus, setFulfillmentStatus] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState({ items: [], total: 0, totalPages: 1, page: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [privacy, setPrivacy] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setPage(1);
      setDebouncedSearch(search.trim());
    }, 350);
    return () => clearTimeout(timer);
  }, [search]);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const result = await api('orders.list', {
        page,
        pageSize: 25,
        search: debouncedSearch,
        financialStatus,
        fulfillmentStatus
      });
      setData(result.data);
    } catch (loadError) {
      if (loadError.status === 401) return onUnauthenticated();
      setError(loadError.message);
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch, financialStatus, fulfillmentStatus, onUnauthenticated]);

  useEffect(() => { loadOrders(); }, [loadOrders]);

  async function openOrder(order) {
    setSelectedOrder(order);
    setDetailLoading(true);
    setError('');
    try {
      const result = await api('orders.get', { orderId: order.orderId });
      setSelectedOrder(result.data);
    } catch (detailError) {
      if (detailError.status === 401) return onUnauthenticated();
      setError(detailError.message);
      setSelectedOrder(null);
    } finally {
      setDetailLoading(false);
    }
  }

  function changeFinancial(value) {
    setPage(1);
    setFinancialStatus(value);
  }

  function changeFulfillment(value) {
    setPage(1);
    setFulfillmentStatus(value);
  }

  return (
    <main className="dashboard-main orders-page">
      <header className="topbar orders-topbar">
        <div>
          <p className="eyebrow">A³ JEANS · ORDER OPERATIONS</p>
          <h1>Orders</h1>
          <p className="subtitle">Search and inspect synced Shopify orders.</p>
        </div>
        <div className="top-actions">
          <button className={`icon-button ${privacy ? 'selected' : ''}`} onClick={() => setPrivacy((value) => !value)} title="Privacy mode"><Icon name="eye" /></button>
          <button className="secondary-button" onClick={loadOrders} disabled={loading}><Icon name="refresh" /> {loading ? 'Refreshing…' : 'Refresh'}</button>
        </div>
      </header>

      <section className="orders-summary glass">
        <div><span>Matching orders</span><strong>{NUMBER.format(data.total || 0)}</strong></div>
        <div><span>Current page</span><strong>{NUMBER.format(data.page || page)} / {NUMBER.format(data.totalPages || 1)}</strong></div>
        <div><span>Source</span><strong>Shopify sync</strong></div>
      </section>

      <section className="orders-toolbar glass">
        <label className="search-field">
          <Icon name="search" size={17} />
          <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search order number, ID or tag" />
          {search && <button onClick={() => setSearch('')} aria-label="Clear search"><Icon name="close" size={16} /></button>}
        </label>
        <select value={financialStatus} onChange={(event) => changeFinancial(event.target.value)} aria-label="Payment status">
          <option value="">All payments</option>
          <option value="PENDING">Pending</option>
          <option value="AUTHORIZED">Authorized</option>
          <option value="PAID">Paid</option>
          <option value="PARTIALLY_PAID">Partially paid</option>
          <option value="PARTIALLY_REFUNDED">Partially refunded</option>
          <option value="REFUNDED">Refunded</option>
          <option value="VOIDED">Voided</option>
        </select>
        <select value={fulfillmentStatus} onChange={(event) => changeFulfillment(event.target.value)} aria-label="Fulfillment status">
          <option value="">All fulfillment</option>
          <option value="UNFULFILLED">Unfulfilled</option>
          <option value="IN_PROGRESS">In progress</option>
          <option value="ON_HOLD">On hold</option>
          <option value="PARTIALLY_FULFILLED">Partially fulfilled</option>
          <option value="FULFILLED">Fulfilled</option>
          <option value="SCHEDULED">Scheduled</option>
        </select>
      </section>

      {error && <div className="error-banner">{error}</div>}

      <section className="panel glass orders-table-panel">
        <div className="panel-heading">
          <div><p className="eyebrow">ALL ACTIVITY</p><h2>Synced orders</h2></div>
          <span className="range-badge">Read only</span>
        </div>
        <div className={`table-scroll ${loading ? 'table-loading' : ''}`}>
          <table className="interactive-table">
            <thead><tr><th>Order</th><th>Date</th><th>Payment</th><th>Fulfillment</th><th className="align-right">Discount</th><th className="align-right">Total</th><th /></tr></thead>
            <tbody>
              {(data.items || []).map((order) => (
                <tr key={order.orderId} onClick={() => openOrder(order)} tabIndex="0" onKeyDown={(event) => event.key === 'Enter' && openOrder(order)}>
                  <td><strong>{order.orderNumber}</strong>{order.cancelled && <small className="cancelled-label">Cancelled</small>}</td>
                  <td>{formatFullDate(order.createdAt)}</td>
                  <td><StatusPill value={order.financialStatus} kind="payment" /></td>
                  <td><StatusPill value={order.fulfillmentStatus} kind="fulfillment" /></td>
                  <td className={`align-right ${privacy ? 'private-value' : ''}`}>{MONEY.format(order.discounts || 0)}</td>
                  <td className={`align-right amount ${privacy ? 'private-value' : ''}`}>{MONEY.format(order.total || 0)}</td>
                  <td className="row-chevron"><Icon name="chevron" size={15} /></td>
                </tr>
              ))}
              {!loading && !data.items?.length && <tr><td colSpan="7" className="empty-row">No orders match these filters.</td></tr>}
            </tbody>
          </table>
          {loading && <div className="table-loader">Loading orders…</div>}
        </div>

        <div className="pagination">
          <button disabled={loading || page <= 1} onClick={() => setPage((value) => Math.max(1, value - 1))}>Previous</button>
          <span>Page {NUMBER.format(data.page || page)} of {NUMBER.format(data.totalPages || 1)}</span>
          <button disabled={loading || page >= (data.totalPages || 1)} onClick={() => setPage((value) => value + 1)}>Next</button>
        </div>
      </section>

      <footer>Read-only order data from Shopify · Synced automatically · Africa/Cairo</footer>
      {selectedOrder && <OrderDetail order={selectedOrder} loading={detailLoading} onClose={() => setSelectedOrder(null)} privacy={privacy} />}
    </main>
  );
}

function Dashboard({ initialData, onUnauthenticated }) {
  const [data, setData] = useState(initialData);
  const [preset, setPreset] = useState('last7');
  const [loading, setLoading] = useState(false);
  const [syncing, setSyncing] = useState('');
  const [privacy, setPrivacy] = useState(false);
  const [error, setError] = useState('');
  const [currentView, setCurrentView] = useState('overview');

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
      <Sidebar currentView={currentView} onNavigate={setCurrentView} onLogout={logout} />
      {currentView === 'orders' ? (
        <OrdersPage onUnauthenticated={onUnauthenticated} />
      ) : (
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
    return <div className="loading-screen"><BrandLogo placement="state" /><span>Opening Glass Intelligence…</span></div>;
  }

  if (state.status === 'login') return <Login onAuthenticated={bootstrap} />;

  if (state.status === 'error') {
    return <div className="fatal-screen"><BrandLogo placement="state" /><h1>Dashboard unavailable</h1><p>{state.error}</p><button className="primary-button" onClick={bootstrap}>Try again</button></div>;
  }

  return <Dashboard initialData={state.data} onUnauthenticated={() => setState({ status: 'login', data: null })} />;
}
