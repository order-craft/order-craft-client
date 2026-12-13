import React, { useEffect, useMemo, useState } from 'react'
import CIcon from '@coreui/icons-react'
import { cilWarning } from '@coreui/icons'
import axios from 'axios'
import { BaseUrl } from '../../helpers/BaseUrl'
import { GetToken } from '../../helpers/GetToken'
import { useSelector } from 'react-redux'
import translations from '../../app/Language'
import { SERIES } from '../../helpers/palette'
import './productPerformance/productPerformance.css'

const SLICE_COLORS = SERIES

const RevenuePerProductPerDay = () => {
  const token = GetToken()
  const t = useSelector((state) => state.language)
  const Language = translations[t]

  // One entry per day of the current week: { date, products: [{ productName, totalRevenue }] }
  const [revenueData, setRevenueData] = useState([])
  const [loading, setLoading] = useState(true)

  // The week runs Monday to Sunday in the browser's own time zone. Each day is
  // asked for with its exact local start and end, so an order placed just after
  // midnight lands on the right day whatever time zone the server runs in.
  const daysOfWeek = useMemo(() => {
    const monday = new Date()
    monday.setHours(0, 0, 0, 0)
    monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7))
    return Array.from({ length: 7 }, (_, i) => {
      const day = new Date(monday)
      day.setDate(monday.getDate() + i)
      return day
    })
  }, [])

  useEffect(() => {
    let cancelled = false
    const load = async () => {
      setLoading(true)
      const now = new Date()
      const pastDays = daysOfWeek.filter((day) => day <= now)
      try {
        const results = await Promise.all(
          pastDays.map(async (day) => {
            const end = new Date(day)
            end.setHours(23, 59, 59, 999)
            const response = await axios.post(
              `${BaseUrl}/dashboard/revenue-by-product-between-dates`,
              { startDate: day.toISOString(), endDate: end.toISOString() },
              { headers: { Authorization: `Bearer ${token}` } },
            )
            return { date: day, products: Array.isArray(response.data) ? response.data : [] }
          }),
        )
        if (!cancelled) setRevenueData(results)
      } catch (err) {
        console.error('Error fetching revenue by product for this week:', err)
        if (!cancelled) setRevenueData([])
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    load()
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [daysOfWeek])

  const labels = daysOfWeek.map((date) =>
    date.toLocaleDateString(undefined, {
      weekday: 'short',
      day: 'numeric',
    }),
  )

  const rows = useMemo(() => {
    const names = []
    revenueData.forEach((dayData) => {
      dayData.products.forEach((product) => {
        if (!names.includes(product.productName)) {
          names.push(product.productName)
        }
      })
    })

    return names.map((name, i) => {
      const values = daysOfWeek.map((date) => {
        const dayData = revenueData.find((day) => day.date.getTime() === date.getTime())
        return Number(dayData?.products.find((p) => p.productName === name)?.totalRevenue) || 0
      })
      const rowTotal = values.reduce((a, b) => a + b, 0)
      return {
        name,
        values,
        total: rowTotal,
        color: SLICE_COLORS[i % SLICE_COLORS.length],
      }
    })
  }, [revenueData, daysOfWeek])

  const isEmpty = !loading && rows.length === 0
  const dayTotals = daysOfWeek.map((_, dIdx) => rows.reduce((sum, r) => sum + r.values[dIdx], 0))
  const maxDay = Math.max(...dayTotals, 0)

  return (
    <>
      {loading ? (
        <div className="pp-skeleton">
          <div className="pp-skeleton-chart" />
        </div>
      ) : isEmpty ? (
        <div className="pp-empty">
          <CIcon icon={cilWarning} size="xl" />
          <div className="pp-empty-title">
            {Language.noProductData || 'No product revenue this week'}
          </div>
          <div className="pp-empty-body">
            {Language.noProductDataHint ||
              'Product revenue will appear here once orders are archived.'}
          </div>
        </div>
      ) : (
        <div className="pp-week-wrap">
          {/* Daily totals row */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: `minmax(140px, 1fr) repeat(7, minmax(60px, 1fr))`,
              gap: 8,
              padding: '8px 0',
              borderBottom: '1px solid #e1e4dd',
              marginBottom: 8,
              fontSize: '0.78rem',
              fontWeight: 700,
              color: '#5e6963',
              textTransform: 'uppercase',
              letterSpacing: '0.03em',
            }}
          >
            <div>{Language.product || 'Product'}</div>
            {labels.map((l) => (
              <div key={l} style={{ textAlign: 'right' }}>
                {l}
              </div>
            ))}
          </div>

          {/* Rows */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {rows.map((row, i) => (
              <div
                key={i}
                style={{
                  display: 'grid',
                  gridTemplateColumns: `minmax(140px, 1fr) repeat(7, minmax(60px, 1fr))`,
                  gap: 8,
                  alignItems: 'center',
                  fontSize: '0.85rem',
                  padding: '6px 0',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    minWidth: 0,
                  }}
                >
                  <span
                    style={{
                      display: 'inline-block',
                      width: 10,
                      height: 10,
                      borderRadius: 999,
                      background: row.color,
                      flexShrink: 0,
                    }}
                  />
                  <span
                    style={{
                      fontWeight: 600,
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    {row.name}
                  </span>
                </div>
                {row.values.map((v, i) => (
                  <div
                    key={i}
                    style={{
                      textAlign: 'right',
                      fontVariantNumeric: 'tabular-nums',
                      color: v > 0 ? '#17201c' : '#cdd2ca',
                      fontWeight: v > 0 ? 600 : 400,
                    }}
                  >
                    {v > 0 ? Number(v || 0).toFixed(2) : '—'}{' '}
                  </div>
                ))}
              </div>
            ))}
          </div>

          {/* Footer: daily totals */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: `minmax(140px, 1fr) repeat(7, minmax(60px, 1fr))`,
              gap: 8,
              padding: '10px 0 0 0',
              borderTop: '1px solid #e1e4dd',
              marginTop: 8,
              fontSize: '0.85rem',
              fontWeight: 800,
            }}
          >
            <div>{Language.total || 'Total'}</div>
            {dayTotals.map((t, i) => (
              <div
                key={i}
                style={{
                  textAlign: 'right',
                  fontVariantNumeric: 'tabular-nums',
                  color: maxDay > 0 && t === maxDay ? 'var(--oc-status-completed)' : '#17201c',
                }}
              >
                {t > 0 ? Number(t || 0).toFixed(2) : '—'}{' '}
              </div>
            ))}
          </div>
        </div>
      )}
    </>
  )
}

export default RevenuePerProductPerDay
