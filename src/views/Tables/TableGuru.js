import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { CButton, CCard, CCardBody } from '@coreui/react'
import CIcon from '@coreui/icons-react'
import { cilStar, cilReload, cilChart, cilWarning, cilCalendar } from '@coreui/icons'
import axios from 'axios'
import { BaseUrl } from '../../helpers/BaseUrl'
import { GetToken } from '../../helpers/GetToken'
import { useSelector } from 'react-redux'
import translations from '../../app/Language'
import {
  toLocalISODate,
  startOfLocalDay,
  endOfLocalDay,
  startOfWeekISO,
} from '../../helpers/dateRange'
import './tableGuru.css'

const MEDALS = {
  0: { accent: '#d4a017', bg: '#fef3c7' },
  1: { accent: '#94a3b8', bg: '#f1f5f9' },
  2: { accent: '#b45309', bg: '#ffedd5' },
}

const startOfMonthISO = (now = new Date()) =>
  toLocalISODate(new Date(now.getFullYear(), now.getMonth(), 1))

// Resolves a preset to the "YYYY-MM-DD" bounds it covers, ending today.
const presetRange = (preset) => {
  const today = toLocalISODate(new Date())
  if (preset === 'week') return { from: startOfWeekISO(), to: today }
  if (preset === 'month') return { from: startOfMonthISO(), to: today }
  return { from: today, to: today }
}

const RANGE_PRESETS = [
  { key: 'today', labelKey: 'today', fallback: 'Today' },
  { key: 'week', labelKey: 'thisWeek', fallback: 'This week' },
  { key: 'month', labelKey: 'thisMonth', fallback: 'This month' },
  { key: 'custom', labelKey: 'customRange', fallback: 'Custom' },
]

const TableGuru = () => {
  const token = GetToken()
  const t = useSelector((state) => state.language)
  const Language = translations[t]

  const [data, setData] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [preset, setPreset] = useState('today')
  const [customRange, setCustomRange] = useState(() => presetRange('week'))

  const range = preset === 'custom' ? customRange : presetRange(preset)
  const rangeValid = Boolean(range.from && range.to && range.from <= range.to)

  const fetchRevenueData = useCallback(async () => {
    if (!rangeValid) return
    setLoading(true)
    setError(null)
    try {
      const response = await axios.get(`${BaseUrl}/tables/dashboard/revenue-per-table`, {
        headers: { Authorization: `Bearer ${token}` },
        params: {
          from: startOfLocalDay(range.from).toISOString(),
          to: endOfLocalDay(range.to).toISOString(),
        },
      })
      setData(response.data || [])
    } catch (err) {
      console.error('Failed to fetch table leaderboard:', err)
      setError(err.response?.data?.message || 'Failed to load table leaderboard.')
    } finally {
      setLoading(false)
    }
  }, [token, range.from, range.to, rangeValid])

  useEffect(() => {
    fetchRevenueData()
  }, [fetchRevenueData])

  const sorted = useMemo(() => {
    return [...data].sort((a, b) => (b.totalRevenue || 0) - (a.totalRevenue || 0))
  }, [data])

  const totals = useMemo(() => {
    const revenue = sorted.reduce((sum, t) => sum + (t.totalRevenue || 0), 0)
    const top = sorted[0] || null
    return { revenue, top, count: sorted.length }
  }, [sorted])

  const maxRevenue = sorted[0]?.totalRevenue || 0

  return (
    <CCard className="mb-4">
      <div className="tg-header">
        <div className="tg-header-inner">
          <div className="tg-header-left">
            <h5 className="tg-title">
              <CIcon icon={cilStar} className="tg-title-icon" />
              {Language.tableLeaderboard || 'Table leaderboard'}
            </h5>
            <div className="tg-subtitle">
              {data.length > 0 ? (
                <>
                  <strong>{totals.count}</strong>{' '}
                  {totals.count === 1
                    ? Language.tableLower || 'table'
                    : Language.tablesLower || 'tables'}
                  {' · '}
                  <strong>{totals.revenue.toFixed(2)}</strong> TND
                  {totals.top && (
                    <>
                      {' · '}
                      {Language.leading || 'Leading'}:{' '}
                      <strong>
                        {Language.table || 'Table'} {totals.top.tableNumber}
                      </strong>
                    </>
                  )}
                </>
              ) : (
                Language.tableLeaderboardHint || 'Revenue per table for the selected period'
              )}
            </div>
          </div>

          <div className="tg-header-right">
            <div className="tg-range" role="group" aria-label={Language.period || 'Period'}>
              {RANGE_PRESETS.map((option) => (
                <button
                  key={option.key}
                  type="button"
                  className={`tg-range-btn ${preset === option.key ? 'is-active' : ''}`}
                  aria-pressed={preset === option.key}
                  onClick={() => setPreset(option.key)}
                >
                  {Language[option.labelKey] || option.fallback}
                </button>
              ))}
            </div>
            <CButton
              color="primary"
              onClick={fetchRevenueData}
              disabled={loading || !rangeValid}
              aria-label={Language.refresh || 'Refresh'}
            >
              <CIcon icon={cilReload} />
            </CButton>
          </div>
        </div>

        {preset === 'custom' && (
          <div className="tg-custom-range">
            <label className="tg-date">
              <CIcon icon={cilCalendar} />
              <span className="visually-hidden">{Language.startDate || 'Start date'}</span>
              <input
                type="date"
                value={customRange.from}
                max={customRange.to || toLocalISODate(new Date())}
                onChange={(e) => setCustomRange((prev) => ({ ...prev, from: e.target.value }))}
              />
            </label>
            <span className="tg-date-sep">→</span>
            <label className="tg-date">
              <span className="visually-hidden">{Language.endDate || 'End date'}</span>
              <input
                type="date"
                value={customRange.to}
                min={customRange.from}
                max={toLocalISODate(new Date())}
                onChange={(e) => setCustomRange((prev) => ({ ...prev, to: e.target.value }))}
              />
            </label>
            {!rangeValid && (
              <span className="tg-range-error">
                {Language.invalidDateRange || 'The start date must be on or before the end date.'}
              </span>
            )}
          </div>
        )}
      </div>

      <CCardBody className="p-0">
        {loading && data.length === 0 ? (
          <div className="tg-skeleton">
            <div className="tg-skeleton-row" />
            <div className="tg-skeleton-row" />
            <div className="tg-skeleton-row" />
            <div className="tg-skeleton-row" />
          </div>
        ) : error && data.length === 0 ? (
          <div className="tg-empty">
            <CIcon icon={cilWarning} size="xl" />
            <div className="tg-empty-title">{Language.errorMessage || 'Something went wrong'}</div>
            <div className="tg-empty-body">{error}</div>
            <CButton color="primary" onClick={fetchRevenueData}>
              {Language.retry || 'Retry'}
            </CButton>
          </div>
        ) : data.length === 0 ? (
          <div className="tg-empty">
            <CIcon icon={cilChart} size="xl" />
            <div className="tg-empty-title">
              {Language.noTableRevenue || 'No table revenue in this period'}
            </div>
            <div className="tg-empty-body">
              {Language.noTableRevenueHint || 'Paid table orders appear here. Try another period.'}
            </div>
          </div>
        ) : (
          <>
            <div className="tg-stats">
              <div className="tg-stat">
                <div className="tg-stat-label">{Language.revenue || 'Revenue'}</div>
                <div className="tg-stat-value is-primary">
                  {totals.revenue.toFixed(2)}
                  <span className="tg-stat-unit">TND</span>
                </div>
              </div>
              <div className="tg-stat">
                <div className="tg-stat-label">{Language.tablesServed || 'Tables served'}</div>
                <div className="tg-stat-value">{totals.count}</div>
              </div>
              <div className="tg-stat">
                <div className="tg-stat-label">{Language.topTable || 'Leading table'}</div>
                <div className="tg-stat-value is-success">
                  {totals.top ? `#${totals.top.tableNumber}` : '—'}
                </div>
              </div>
            </div>

            <div className="tg-list">
              {sorted.map((row, index) => {
                const revenue = row.totalRevenue || 0
                const pct = maxRevenue > 0 ? (revenue / maxRevenue) * 100 : 0
                const medal = MEDALS[index]

                return (
                  <div
                    key={row.tableNumber}
                    className={`tg-row ${medal ? 'is-medal' : ''}`}
                    style={medal ? { '--tg-accent': medal.accent } : undefined}
                  >
                    <div
                      className="tg-rank"
                      style={medal ? { background: medal.bg, color: medal.accent } : undefined}
                    >
                      {index + 1}
                    </div>

                    <div className="tg-info">
                      <div className="tg-table-line">
                        <span className="tg-table-name">
                          {Language.table || 'Table'} {row.tableNumber}
                        </span>
                        {index === 0 && (
                          <span className="tg-crown">{Language.leading || 'Leading'}</span>
                        )}
                      </div>
                      <div className="tg-bar-track">
                        <div
                          className="tg-bar-fill"
                          style={{
                            width: `${pct}%`,
                            background: medal?.accent || 'var(--cui-primary)',
                          }}
                        />
                      </div>
                    </div>

                    <div className="tg-amount">
                      <div className="tg-revenue">{revenue.toFixed(2)} TND</div>
                      <div className="tg-pct">{pct.toFixed(0)}%</div>
                    </div>
                  </div>
                )
              })}
            </div>
          </>
        )}
      </CCardBody>
    </CCard>
  )
}

export default TableGuru
