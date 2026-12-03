import { useEffect, useState, type FormEvent } from 'react';

interface AnalyticsDay {
  date: string;
  pageviews: number;
  visitors: number;
}

interface AnalyticsSummary {
  generatedAt: string;
  rangeDays: number;
  totals: { pageviews: number; visitors: number; days: number };
  days: AnalyticsDay[];
  pages: { path: string; pageviews: number; visitors: number }[];
  referrers: { source: string; pageviews: number }[];
}

const TOKEN_KEY = 'pdfsprocket.analytics.token';
const number = new Intl.NumberFormat('en-IN');

async function fetchSummary(token: string, days: number): Promise<AnalyticsSummary> {
  const response = await fetch(`/api/analytics/summary?days=${days}`, {
    headers: { authorization: `Bearer ${token}` },
  });
  if (response.ok) return (await response.json()) as AnalyticsSummary;

  let message = `Request failed (${response.status}).`;
  try {
    const body = (await response.json()) as { error?: { message?: string } };
    if (body.error?.message) message = body.error.message;
  } catch {
    /* keep the status message */
  }
  if (response.status === 401) message = 'That token is not correct.';
  if (response.status === 404) message = 'Analytics is not enabled on the server yet.';
  throw new Error(message);
}

function shortDate(date: string): string {
  const parsed = new Date(date + 'T00:00:00Z');
  return parsed.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', timeZone: 'UTC' });
}

export function StatsPage() {
  const [token, setToken] = useState('');
  const [days, setDays] = useState(7);
  const [data, setData] = useState<AnalyticsSummary | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const load = async (nextToken: string, nextDays: number) => {
    setLoading(true);
    setError(null);
    try {
      const summary = await fetchSummary(nextToken, nextDays);
      setData(summary);
      try {
        sessionStorage.setItem(TOKEN_KEY, nextToken);
      } catch {
        /* private mode: keep the token in memory only */
      }
    } catch (cause) {
      setData(null);
      setError(cause instanceof Error ? cause.message : 'Could not load stats.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let saved = '';
    try {
      saved = sessionStorage.getItem(TOKEN_KEY) ?? '';
    } catch {
      saved = '';
    }
    if (saved) {
      setToken(saved);
      void load(saved, 7);
    }
    // Intentionally run once: the saved token is read from session storage.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    const clean = token.trim();
    if (clean) void load(clean, days);
  };

  const maxViews = data ? Math.max(1, ...data.days.map((day) => day.pageviews)) : 1;

  return (
    <div className="stats">
      <h1>Traffic stats</h1>
      <p className="stats__lead">
        Private, cookieless pageview counts for pdfsprocket.com. The numbers come straight from this
        server: no Google Analytics, no third-party script, and no cookies. Raw IP addresses are
        never stored.
      </p>

      <form className="stats__form" onSubmit={onSubmit}>
        <label className="field">
          <span className="field__label">Admin token</span>
          <input
            type="password"
            value={token}
            onChange={(event) => setToken(event.target.value)}
            placeholder="Paste the analytics token"
            autoComplete="off"
            spellCheck={false}
          />
        </label>
        <label className="field">
          <span className="field__label">Range</span>
          <select value={days} onChange={(event) => setDays(Number(event.target.value))}>
            <option value={7}>Last 7 days</option>
            <option value={30}>Last 30 days</option>
            <option value={90}>Last 90 days</option>
            <option value={365}>Last 365 days</option>
          </select>
        </label>
        <button type="submit" className="btn btn--primary" disabled={loading || token.trim().length === 0}>
          {loading ? 'Loading…' : 'Load stats'}
        </button>
      </form>

      {error && <p className="alert alert--error">{error}</p>}

      {data && (
        <div className="stats__report">
          <div className="stats__cards">
            <div className="stats__card">
              <span className="stats__value">{number.format(data.totals.pageviews)}</span>
              <span className="stats__label">Page views</span>
            </div>
            <div className="stats__card">
              <span className="stats__value">{number.format(data.totals.visitors)}</span>
              <span className="stats__label">Unique visitors</span>
            </div>
            <div className="stats__card">
              <span className="stats__value">
                {number.format(Math.round((data.totals.pageviews / Math.max(1, data.totals.days)) * 10) / 10)}
              </span>
              <span className="stats__label">Views / day</span>
            </div>
          </div>

          <h2>Daily views</h2>
          <div className="stats__days">
            {data.days.map((day) => (
              <div className="stats__day" key={day.date} title={`${day.date}: ${day.pageviews} views, ${day.visitors} visitors`}>
                <span className="stats__bar-track">
                  <span className="stats__bar" style={{ height: `${Math.max(2, (day.pageviews / maxViews) * 100)}%` }} />
                </span>
                <span className="stats__day-label">{shortDate(day.date)}</span>
                <span className="stats__day-value">{number.format(day.pageviews)}</span>
              </div>
            ))}
          </div>

          <h2>Top pages</h2>
          {data.pages.length === 0 ? (
            <p className="hint">No page views recorded in this range yet.</p>
          ) : (
            <div className="stats__table-wrap">
              <table className="stats__table">
                <thead>
                  <tr>
                    <th>Page</th>
                    <th>Views</th>
                    <th>Visitors</th>
                  </tr>
                </thead>
                <tbody>
                  {data.pages.map((page) => (
                    <tr key={page.path}>
                      <td><a href={page.path}>{page.path}</a></td>
                      <td>{number.format(page.pageviews)}</td>
                      <td>{number.format(page.visitors)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <h2>Where visitors came from</h2>
          {data.referrers.length === 0 ? (
            <p className="hint">No referrers recorded yet.</p>
          ) : (
            <div className="stats__table-wrap">
              <table className="stats__table">
                <thead>
                  <tr>
                    <th>Source</th>
                    <th>Views</th>
                  </tr>
                </thead>
                <tbody>
                  {data.referrers.map((referrer) => (
                    <tr key={referrer.source}>
                      <td>{referrer.source}</td>
                      <td>{number.format(referrer.pageviews)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <p className="stats__meta">
            Updated {new Date(data.generatedAt).toLocaleString('en-GB')}. Visitors are counted with a
            daily anonymous hash, so the same person on two days counts once per day.
          </p>
        </div>
      )}
    </div>
  );
}
