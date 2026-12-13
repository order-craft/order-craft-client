import React, { useCallback, useEffect, useState } from 'react'
import PropTypes from 'prop-types'
import { CButton, CSpinner } from '@coreui/react'
import CIcon from '@coreui/icons-react'
import { cilWallet, cilWarning, cilReload, cilCalendar, cilChartLine } from '@coreui/icons'
import axios from 'axios'
import { BaseUrl } from '../../../helpers/BaseUrl'
import { GetToken } from '../../../helpers/GetToken'
import { useSelector } from 'react-redux'
import translations from '../../../app/Language'
import './bill.css'

const BillForCurrentUser = ({ className }) => {
  const token = GetToken()
  const t = useSelector((state) => state.language)
  const Language = translations[t]

  const [bill, setBill] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const getBillForCurrentUser = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const response = await axios.get(`${BaseUrl}/bills/current`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      setBill(response.data)
    } catch (err) {
      console.error('Error fetching the bill:', err)
      setError(Language.fetchError || 'Error fetching the bill. Please try again later.')
    } finally {
      setLoading(false)
    }
  }, [token, Language])

  useEffect(() => {
    getBillForCurrentUser()
  }, [getBillForCurrentUser])

  /* ---------- derived ---------- */
  const totalAmount = Number(bill?.totalAmount) || 0
  const amountPaid = Number(bill?.amountPaid) || 0
  const balance = Number(bill?.balance) || 0
  const paidPct = totalAmount > 0 ? (amountPaid / totalAmount) * 100 : 0

  const fmtTND = (v) =>
    new Intl.NumberFormat('en-US', {
      minimumFractionDigits: 2,
    }).format(Number(v) || 0)

  const isEmpty = !loading && !error && !bill

  // Billing plan. Older backends send no plan: they bill 4% per paid order.
  const plan = bill?.plan || { type: 'commission', commissionRate: 0.04 }
  const isSubscription = plan.type === 'monthly' || plan.type === 'yearly'
  const ratePct = `${+((Number(plan.commissionRate) || 0) * 100).toFixed(2)}%`
  const fmtDay = (d) =>
    d
      ? new Date(d).toLocaleDateString(undefined, {
          day: 'numeric',
          month: 'short',
          year: 'numeric',
        })
      : '—'
  const planName =
    plan.type === 'monthly'
      ? Language.planMonthly || 'Monthly plan'
      : plan.type === 'yearly'
        ? Language.planYearly || 'Yearly plan'
        : Language.planCommission || 'Pay as you go'

  /* ---------- render ---------- */
  return (
    <div className={`bill-card ${className || ''}`}>
      {/* ---------- Header ---------- */}
      <div className="bill-card-header">
        <div className="bill-card-header-left">
          <h5 className="bill-card-title">
            <CIcon icon={cilWallet} />
            {Language.currentBill || 'Current bill'}
          </h5>
          <div className="bill-card-subtitle">
            {bill && !loading && (
              <span className={`bill-plan-badge is-${plan.type}`}>{planName}</span>
            )}
            {isSubscription
              ? Language.currentBillSubscriptionHint || 'Subscription charges and your payments'
              : Language.currentBillHint || 'Outstanding balance for the current billing cycle'}
          </div>
        </div>

        <div className="bill-card-header-right">
          <CButton
            color="secondary"
            variant="outline"
            onClick={getBillForCurrentUser}
            disabled={loading}
            aria-label={Language.Refresh || 'Refresh'}
          >
            <CIcon icon={cilReload} />
          </CButton>
        </div>
      </div>

      {/* ---------- Body ---------- */}
      {loading ? (
        <div className="bill-skeleton">
          <div className="bill-skeleton-row" style={{ height: 100 }} />
        </div>
      ) : error ? (
        <div className="bill-info bill-info-danger">
          <CIcon icon={cilWarning} />
          <div style={{ flex: 1 }}>{error}</div>
          <CButton size="sm" color="danger" onClick={getBillForCurrentUser}>
            {Language.Retry || 'Retry'}
          </CButton>
        </div>
      ) : isEmpty ? (
        <div className="bill-empty">
          <CIcon icon={cilWallet} size="xl" />
          <div className="bill-empty-title">{Language.noBill || 'No bill yet'}</div>
          <div className="bill-empty-body">
            {Language.noBillHint || 'A bill will be created once your first order is paid.'}
          </div>
        </div>
      ) : (
        <>
          {/* Balance hero */}
          <div className="bill-balance-hero">
            <div className="bill-balance-label">{Language.balance || 'Balance'}</div>
            <div className={`bill-balance-value ${balance <= 0 ? 'is-clear' : ''}`}>
              {fmtTND(balance)}
              <span className="unit">TND</span>
            </div>
            <div className="bill-balance-hint">
              {balance <= 0
                ? Language.allPaid || 'All paid up'
                : Language.balanceDueHint || 'Outstanding balance on the current bill'}
            </div>
          </div>

          {/* Plan */}
          <div className="bill-plan">
            <div className="bill-plan-head">
              <CIcon icon={isSubscription ? cilCalendar : cilChartLine} />
              <div>
                <div className="bill-plan-title">{planName}</div>
                <div className="bill-plan-desc">
                  {isSubscription
                    ? plan.type === 'yearly'
                      ? Language.planYearlyDesc ||
                        'A fixed fee once a year. No commission on your orders.'
                      : Language.planMonthlyDesc ||
                        'A fixed fee once a month. No commission on your orders.'
                    : (
                        Language.planCommissionDesc ||
                        'You pay {rate} of every paid order. No fixed fee.'
                      ).replace('{rate}', ratePct)}
                </div>
              </div>
            </div>
            <dl className="bill-plan-facts">
              {isSubscription ? (
                <>
                  <div>
                    <dt>{Language.planFee || 'Fee'}</dt>
                    <dd>
                      {fmtTND(plan.fee)} TND
                      <small>
                        {' / '}
                        {plan.type === 'yearly'
                          ? Language.perYear || 'year'
                          : Language.perMonth || 'month'}
                      </small>
                      {plan.type === 'yearly' && Number(plan.fee) > 0 && (
                        <small className="d-block">
                          ≈ {fmtTND(Number(plan.fee) / 12)} TND / {Language.perMonth || 'month'}
                        </small>
                      )}
                    </dd>
                  </div>
                  <div>
                    <dt>{Language.planCurrentPeriod || 'Current period'}</dt>
                    <dd>
                      {fmtDay(plan.currentPeriodStart)} → {fmtDay(plan.nextChargeAt)}
                    </dd>
                  </div>
                  <div>
                    <dt>{Language.planNextCharge || 'Next charge'}</dt>
                    <dd>{fmtDay(plan.nextChargeAt)}</dd>
                  </div>
                </>
              ) : (
                <>
                  <div>
                    <dt>{Language.planRate || 'Commission'}</dt>
                    <dd>{ratePct}</dd>
                  </div>
                  <div>
                    <dt>{Language.planChargedWhen || 'Charged'}</dt>
                    <dd>{Language.planChargedOnPayment || 'When an order is paid'}</dd>
                  </div>
                  <div>
                    <dt>{Language.planExample || 'Example'}</dt>
                    <dd>100 TND → {fmtTND(100 * (Number(plan.commissionRate) || 0))} TND</dd>
                  </div>
                </>
              )}
            </dl>
          </div>

          {/* Summary */}
          <div className="bill-tx-summary">
            <div className="bill-tx-cell">
              <div className="bill-tx-label">{Language.totalAmount || 'Total'}</div>
              <div className="bill-tx-value">
                {fmtTND(totalAmount)}
                <span className="unit">TND</span>
              </div>
            </div>
            <div className="bill-tx-cell">
              <div className="bill-tx-label">{Language.amountPaid || 'Paid'}</div>
              <div className="bill-tx-value is-credit">
                {fmtTND(amountPaid)}
                <span className="unit">TND</span>
              </div>
            </div>
            <div className="bill-tx-cell">
              <div className="bill-tx-label">{Language.progress || 'Progress'}</div>
              <div className="bill-tx-value">{paidPct.toFixed(0)}%</div>
              <div className="bill-tx-progress-track">
                <div
                  className="bill-tx-progress-fill"
                  style={{
                    width: `${Math.min(paidPct, 100)}%`,
                    background: paidPct >= 100 ? '#198754' : '#1a5a44',
                  }}
                />
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  )
}

BillForCurrentUser.propTypes = {
  className: PropTypes.string,
}

export default BillForCurrentUser
