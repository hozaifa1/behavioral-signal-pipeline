import { useState, useEffect, useCallback } from 'react'
import './App.css'

const API_BASE = 'http://localhost:3000'

interface EventByType {
  eventType: string
  count: number
}

interface Analytics {
  totalEvents: number
  byType: EventByType[]
}

interface SegmentResult {
  intent?: string
  confidence?: number
  recommended_channel?: string
  personalized_message?: string
  error?: string
}

function App() {
  const [analytics, setAnalytics] = useState<Analytics | null>(null)
  const [analyticsError, setAnalyticsError] = useState<string>('')
  const [userId, setUserId] = useState<string>('')
  const [segmentResult, setSegmentResult] = useState<SegmentResult | null>(null)
  const [segmentLoading, setSegmentLoading] = useState(false)
  const [segmentError, setSegmentError] = useState<string>('')

  const fetchAnalytics = useCallback(async () => {
    try {
      const res = await fetch(`${API_BASE}/dashboard`)
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const data: Analytics = await res.json()
      setAnalytics(data)
      setAnalyticsError('')
    } catch (err: unknown) {
      setAnalyticsError(err instanceof Error ? err.message : 'Failed to fetch analytics')
    }
  }, [])

  useEffect(() => {
    fetchAnalytics()
    const interval = setInterval(fetchAnalytics, 5000)
    return () => clearInterval(interval)
  }, [fetchAnalytics])

  const handleSegment = async () => {
    if (!userId.trim()) return
    setSegmentLoading(true)
    setSegmentError('')
    setSegmentResult(null)
    try {
      const res = await fetch(`${API_BASE}/segment`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: userId.trim() }),
      })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const data: SegmentResult = await res.json()
      setSegmentResult(data)
    } catch (err: unknown) {
      setSegmentError(err instanceof Error ? err.message : 'Failed to segment user')
    } finally {
      setSegmentLoading(false)
    }
  }

  const intentColor = (intent: string) => {
    switch (intent) {
      case 'ready_to_buy': return '#10b981'
      case 'high_intent': return '#f59e0b'
      case 'browsing': return '#6366f1'
      default: return '#6b7280'
    }
  }

  return (
    <div className="dashboard">
      <header className="header">
        <h1>Behavioral Signal Dashboard</h1>
        <p className="subtitle">Real-time behavioral analytics pipeline</p>
      </header>

      <section className="card analytics-card">
        <h2>Live Analytics</h2>
        <p className="refresh-note">Auto-refreshes every 5 seconds</p>
        {analyticsError ? (
          <div className="error-box">
            <strong>Error:</strong> {analyticsError}
            <p className="error-hint">Make sure the NestJS backend and Docker services are running.</p>
          </div>
        ) : analytics ? (
          <>
            <div className="total-events">
              <span className="total-label">Total Events</span>
              <span className="total-number">{analytics.totalEvents.toLocaleString()}</span>
            </div>
            {analytics.byType.length > 0 ? (
              <table className="events-table">
                <thead>
                  <tr>
                    <th>Event Type</th>
                    <th>Count</th>
                    <th>Distribution</th>
                  </tr>
                </thead>
                <tbody>
                  {analytics.byType.map((row) => (
                    <tr key={row.eventType}>
                      <td><span className="event-badge">{row.eventType}</span></td>
                      <td className="count-cell">{row.count.toLocaleString()}</td>
                      <td>
                        <div className="bar-container">
                          <div
                            className="bar-fill"
                            style={{ width: `${analytics.totalEvents > 0 ? (row.count / analytics.totalEvents) * 100 : 0}%` }}
                          />
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <p className="empty-state">No events recorded yet. Open the demo page to generate events.</p>
            )}
          </>
        ) : (
          <p className="loading">Loading analytics...</p>
        )}
      </section>

      <section className="card segment-card">
        <h2>User Segmentation</h2>
        <p className="segment-desc">Analyze a user's behavioral profile to classify intent.</p>
        <div className="segment-form">
          <input
            type="text"
            placeholder="Enter userId (e.g. user_abc123)"
            value={userId}
            onChange={(e) => setUserId(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSegment()}
          />
          <button onClick={handleSegment} disabled={segmentLoading || !userId.trim()}>
            {segmentLoading ? 'Analyzing...' : 'Analyze'}
          </button>
        </div>

        {segmentError && <div className="error-box"><strong>Error:</strong> {segmentError}</div>}

        {segmentResult && (
          <div className="segment-results">
            {segmentResult.error ? (
              <div className="error-box"><strong>Error:</strong> {segmentResult.error}</div>
            ) : (
              <>
                <div className="result-grid">
                  <div className="result-item">
                    <span className="result-label">Intent</span>
                    <span className="result-value intent-badge" style={{ backgroundColor: intentColor(segmentResult.intent || ''), color: '#fff' }}>
                      {segmentResult.intent}
                    </span>
                  </div>
                  <div className="result-item">
                    <span className="result-label">Confidence</span>
                    <span className="result-value">{((segmentResult.confidence || 0) * 100).toFixed(0)}%</span>
                  </div>
                  <div className="result-item">
                    <span className="result-label">Channel</span>
                    <span className="result-value">{segmentResult.recommended_channel}</span>
                  </div>
                </div>
                <div className="personalized-message">
                  <span className="result-label">Personalized Message</span>
                  <p className="message-text">"{segmentResult.personalized_message}"</p>
                </div>
              </>
            )}
          </div>
        )}
      </section>

      <footer className="footer">
        <p>Behavioral Signal Pipeline &mdash; Powered by NestJS, RabbitMQ, PostgreSQL, ClickHouse</p>
      </footer>
    </div>
  )
}

export default App
