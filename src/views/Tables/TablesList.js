import React, { useEffect, useMemo, useRef, useState } from 'react'
import {
  CButton,
  CCard,
  CCardBody,
  CCol,
  CRow,
  CModal,
  CFormInput,
  CFormSelect,
  CFormSwitch,
  CSpinner,
  CDropdown,
  CDropdownToggle,
  CDropdownMenu,
  CDropdownItem,
} from '@coreui/react'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'
import { BaseUrl } from '../../helpers/BaseUrl'
import { io } from 'socket.io-client'
import { GetToken } from '../../helpers/GetToken'
import { saveAs } from 'file-saver'
import CIcon from '@coreui/icons-react'
import {
  cilCloudDownload,
  cilTrash,
  cilSave,
  cilInfo,
  cilLayers,
  cilPencil,
  cilPlus,
  cilCheck,
  cilX,
  cilSearch,
  cilSwapHorizontal,
  cilTablet,
  cilRestaurant,
  cilFilter,
  cilOptions,
  cilWarning,
  cilCalendar,
} from '@coreui/icons'
import { useSelector } from 'react-redux'
import translations from '../../app/Language'
import './TableList.css'
import ManualOrderModal from './OrderModal'
import OrderCard from './OrderCard'
import ProductSelectionModal from './ProductSelectionModal'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../components/toast/ToastProvider'

const TablesDashboard = () => {
  const [tables, setTables] = useState([])
  const [orders, setOrders] = useState([])
  const [searchTerm, setSearchTerm] = useState('')
  const [loading, setLoading] = useState(false)

  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showMoveOrdersModal, setShowMoveOrdersModal] = useState(false)
  const [tableNumber, setTableNumber] = useState('')
  const [selectedTable, setSelectedTable] = useState(null)
  const [targetTable, setTargetTable] = useState('')
  const [targetTableNumber, setTargetTableNumber] = useState('')
  const [plans, setPlans] = useState([])
  const [selectedPlan, setSelectedPlan] = useState('')
  const [showPlanModal, setShowPlanModal] = useState(false)
  const [newPlanName, setNewPlanName] = useState('')
  const [newPlanDescription, setNewPlanDescription] = useState('')
  const [selectedPlanFilter, setSelectedPlanFilter] = useState('all')
  const [showEditPlanModal, setShowEditPlanModal] = useState(false)
  const [editingPlan, setEditingPlan] = useState(null)
  const [editPlanName, setEditPlanName] = useState('')
  const [editPlanDescription, setEditPlanDescription] = useState('')
  const [modalPlanFilter, setModalPlanFilter] = useState('all')
  const [orderTypeFilter, setOrderTypeFilter] = useState('all')
  const [showOrderModal, setShowOrderModal] = useState(false)
  const [isTakeAway, setIsTakeAway] = useState(false)
  const [showProdSelectModal, setShowProdSelectModal] = useState(false)
  const [selectedOrderId, setSelectedOrderId] = useState('')
  const [selectedOrderProducts, setSelectedOrderProducts] = useState([])
  const [paymentMethods, setPaymentMethods] = useState([])
  const [showPaidOrders, setShowPaidOrders] = useState(false)
  const [takeawayRange, setTakeawayRange] = useState('today')
  const [takeawayFrom, setTakeawayFrom] = useState('')
  const [takeawayTo, setTakeawayTo] = useState('')
  const [billFilter, setBillFilter] = useState('all')

  // Keep the latest fetchOrders available to the socket handler without
  // re-subscribing on every state change.
  const fetchOrdersRef = useRef(null)
  const fetchTablesRef = useRef(null)

  const token = GetToken()
  const { role } = useAuth()
  const isSuperClient = role === 'superClient'

  const t = useSelector((state) => state.language)
  const Language = translations[t]
  const navigate = useNavigate()
  const { showToast } = useToast()

  /* ---------- data fetching ---------- */
  const fetchTables = async () => {
    setLoading(true)
    try {
      const response = await axios.get(`${BaseUrl}/tables`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      const withTotal = response.data.map((table) => {
        const openOrders = (table.orders || []).filter((o) => o.status !== 'archived')
        const totalPrice = openOrders.reduce((acc, order) => acc + Number(order.totalPrice || 0), 0)
        return {
          ...table,
          orderCount: openOrders.length,
          totalPrice,
        }
      })
      setTables(withTotal)
    } catch (err) {
      showToast(
        err.response?.data?.error || Language.fetchError || 'Could not load tables',
        'danger',
      )
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const fetchPlans = async () => {
    try {
      const response = await axios.get(`${BaseUrl}/tables/get/plans`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      setPlans(response.data)
      if (response.data.length > 0) {
        setSelectedPlan(response.data[0]._id)
      }
    } catch (err) {
      console.error('Error fetching plans:', err)
    }
  }

  const fetchOrders = async () => {
    // Guard: don't fetch until the user has picked both dates for a custom range.
    if (takeawayRange === 'custom' && (!takeawayFrom || !takeawayTo)) {
      setOrders([])
      setLoading(false)
      return
    }

    setLoading(true)
    try {
      const params = new URLSearchParams({ range: takeawayRange })
      if (takeawayRange === 'custom' && takeawayFrom && takeawayTo) {
        params.set('from', takeawayFrom)
        params.set('to', takeawayTo)
      }
      const { data } = await axios.get(`${BaseUrl}/order/takeaway?${params.toString()}`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      setOrders(data.data || [])
    } catch (err) {
      showToast(
        err.response?.data?.error ||
          err.response?.data?.message ||
          Language.fetchError ||
          'Could not load takeaway orders',
        'danger',
      )
      setOrders([])
    } finally {
      setLoading(false)
    }
  }

  const fetchMethods = async () => {
    try {
      const res = await axios.get(`${BaseUrl}/payment-methods`, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      })
      setPaymentMethods(res.data)
    } catch (err) {
      console.error('Error fetching payment methods:', err)
    }
  }

  fetchOrdersRef.current = fetchOrders
  fetchTablesRef.current = fetchTables

  // Data fetch — depends on the takeaway range too
  useEffect(() => {
    if (isTakeAway) {
      fetchOrders()
      fetchMethods()
    } else {
      fetchPlans()
      fetchTables()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isTakeAway, takeawayRange, takeawayFrom, takeawayTo])

  // Socket — stays mounted across range changes
  useEffect(() => {
    const socket = io(BaseUrl, { auth: { token } })
    socket.on(isTakeAway ? 'newOrder' : 'tableUpdated', () => {
      if (isTakeAway) fetchOrdersRef.current?.()
      else fetchTablesRef.current?.()
    })
    return () => socket.disconnect()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isTakeAway, token])

  const handleCardClick = (tableId) => {
    navigate(`/tables/${tableId}`)
  }

  const handlePlaceTogoOrder = () => {
    showToast(Language.togoOrderSuccess || 'Order placed', 'success')
  }

  /* ---------- table / plan handlers ---------- */
  const handleCreateTable = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      await axios.post(
        `${BaseUrl}/tables`,
        { number: tableNumber, plan: selectedPlan },
        { headers: { Authorization: `Bearer ${token}` } },
      )
      showToast(Language.tableCreated || 'Table created', 'success')
      setShowCreateModal(false)
      setTableNumber('')
      fetchTables()
    } catch (err) {
      const msg = err.response?.data?.error || 'Error creating table'
      showToast(msg, 'danger')
    } finally {
      setLoading(false)
    }
  }

  const handleCreatePlan = async () => {
    try {
      const response = await axios.post(
        `${BaseUrl}/tables/plans`,
        { name: newPlanName, description: newPlanDescription },
        { headers: { Authorization: `Bearer ${token}` } },
      )
      setPlans([...plans, response.data])
      setNewPlanName('')
      setNewPlanDescription('')
      showToast(Language.planCreated || 'Plan created', 'success')
    } catch (err) {
      showToast('Error creating plan', 'danger')
    }
  }

  const handleEditPlan = (plan) => {
    setEditingPlan(plan)
    setEditPlanName(plan.name)
    setEditPlanDescription(plan.description || '')
    setShowEditPlanModal(true)
  }

  const handleUpdatePlan = async () => {
    try {
      await axios.put(
        `${BaseUrl}/tables/plans/${editingPlan._id}`,
        { name: editPlanName, description: editPlanDescription },
        { headers: { Authorization: `Bearer ${token}` } },
      )
      fetchPlans()
      showToast(Language.planUpdated || 'Plan updated', 'success')
      setShowEditPlanModal(false)
    } catch (err) {
      showToast('Error updating plan', 'danger')
    }
  }

  const handleDeletePlan = async (planId) => {
    if (!window.confirm('Delete this plan? Tables using it will not be deleted.')) return
    try {
      await axios.delete(`${BaseUrl}/tables/plans/${planId}`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      fetchPlans()
      showToast(Language.planDeleted || 'Plan deleted', 'success')
    } catch (err) {
      showToast('Error deleting plan', 'danger')
    }
  }

  const downloadQRCode = (number, url) => {
    saveAs(url, `Table-${number}-QRCode.png`)
  }

  const handleDeleteTable = async (tableId, unpaidOrders) => {
    if (unpaidOrders) {
      showToast('Cannot delete a table with unpaid orders.', 'danger')
      return
    }
    if (!window.confirm('Deleting the table will also delete any orders assigned to it. Continue?'))
      return
    setLoading(true)
    try {
      await axios.delete(`${BaseUrl}/tables/${tableId}`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      showToast(Language.tableDeleted || 'Table deleted', 'success')
      fetchTables()
    } catch (err) {
      showToast('Error deleting table', 'danger')
    } finally {
      setLoading(false)
    }
  }

  const handleMoveOrders = async () => {
    if (!targetTable) {
      showToast('Please select a target table.', 'danger')
      return
    }
    setLoading(true)
    try {
      await axios.post(
        `${BaseUrl}/tables/move-orders`,
        { sourceTableId: selectedTable._id, targetTableId: targetTable },
        { headers: { Authorization: `Bearer ${token}` } },
      )
      showToast(Language.ordersMoved || 'Orders moved', 'success')
      setShowMoveOrdersModal(false)
      fetchTables()
    } catch (err) {
      showToast('Error moving orders', 'danger')
    } finally {
      setLoading(false)
    }
  }

  /* ---------- filters ---------- */
  const filteredTables = useMemo(() => {
    return tables.filter((table) => {
      const matchesSearch = table.number.toString().includes(searchTerm)
      const matchesPlan = selectedPlanFilter === 'all' || table.plan === selectedPlanFilter
      return matchesSearch && matchesPlan
    })
  }, [tables, searchTerm, selectedPlanFilter])

  const filteredOrders = useMemo(() => {
    return orders.filter((order) => {
      const matchesPayStatus = showPaidOrders || !order.payed
      const matchesSearch = order.orderNumber.toString().includes(searchTerm)
      const matchesType = orderTypeFilter === 'all' || order.orderType === orderTypeFilter
      return matchesSearch && matchesType && matchesPayStatus
    })
  }, [orders, searchTerm, orderTypeFilter, showPaidOrders])

  const moveOrdersTargets = useMemo(() => {
    return tables.filter(
      (table) =>
        table.number.toString().includes(targetTableNumber) &&
        table._id !== selectedTable?._id &&
        (modalPlanFilter === 'all' || table.plan === modalPlanFilter),
    )
  }, [tables, targetTableNumber, selectedTable, modalPlanFilter])

  const busyCount = filteredTables.filter((t) => t.orderCount > 0).length

  // Whether we're waiting on the user to pick both custom dates.
  const waitingForCustomRange =
    isTakeAway && takeawayRange === 'custom' && (!takeawayFrom || !takeawayTo)

  /* ---------- floor grouping (redesign) ---------- */
  const isOpen = (t) => t.orderCount > 0
  const openTables = filteredTables.filter(isOpen)
  const outstanding = openTables.reduce((sum, t) => sum + (Number(t.totalPrice) || 0), 0)
  const shownTables = filteredTables.filter((t) =>
    billFilter === 'open' ? isOpen(t) : billFilter === 'free' ? !isOpen(t) : true,
  )
  const byNumber = (a, b) => (Number(a.number) || 0) - (Number(b.number) || 0)
  // Group by area in the order areas were created; tables without an area last.
  const floorGroups = (() => {
    const groups = new Map()
    shownTables.forEach((t) => {
      const key = t.plan || '__none__'
      if (!groups.has(key)) groups.set(key, [])
      groups.get(key).push(t)
    })
    const known = plans.map((p) => p._id).filter((id) => groups.has(id))
    const rest = [...groups.keys()].filter((k) => !known.includes(k))
    return [...known, ...rest].map((key) => ({
      key,
      name: plans.find((p) => p._id === key)?.name || Language.tlNoArea || 'No area',
      tables: groups.get(key).sort(byNumber),
      open: groups.get(key).filter(isOpen).length,
    }))
  })()

  const emptyState = (icon, title, body, cta) => (
    <div className="oc-panel oc-empty">
      <span className="oc-empty-icon">
        <CIcon icon={icon} />
      </span>
      <span className="oc-empty-title">{title}</span>
      <span className="oc-empty-body">{body}</span>
      {cta}
    </div>
  )

  /* ---------- render ---------- */
  return (
    <>
      <div className="oc-stack tl-redesign">
        {/* ── Toolbar ─────────────────────────────────────── */}
        <div className="oc-toolbar">
          <div className="oc-toolbar-group">
            <div className="oc-seg" role="group" aria-label="View">
              <button
                type="button"
                className={!isTakeAway ? 'is-active' : ''}
                onClick={() => setIsTakeAway(false)}
                aria-pressed={!isTakeAway}
              >
                <CIcon icon={cilTablet} width={15} />
                {Language.tables || 'Tables'}
              </button>
              <button
                type="button"
                className={isTakeAway ? 'is-active' : ''}
                onClick={() => setIsTakeAway(true)}
                aria-pressed={isTakeAway}
              >
                <CIcon icon={cilRestaurant} width={15} />
                {Language.takeawayDeliveryOnly || 'Takeaway'}
              </button>
            </div>

            {!isTakeAway && (
              <div className="oc-seg" role="group" aria-label="Bill status">
                {[
                  ['all', Language.tlAll || 'All', filteredTables.length],
                  ['open', Language.hmOpenBills || 'Open bills', openTables.length],
                  ['free', Language.tlFree || 'Free', filteredTables.length - openTables.length],
                ].map(([key, label, count]) => (
                  <button
                    key={key}
                    type="button"
                    className={billFilter === key ? 'is-active' : ''}
                    onClick={() => setBillFilter(key)}
                    aria-pressed={billFilter === key}
                  >
                    {label}
                    <span className="oc-seg-count">{count}</span>
                  </button>
                ))}
              </div>
            )}

            {isTakeAway && (
              <div className="oc-seg" role="group" aria-label="Range">
                {[
                  { key: 'today', label: Language.takeawayRangeToday || 'Today' },
                  { key: 'thisWeek', label: Language.takeawayRangeThisWeek || 'This week' },
                  { key: 'all', label: Language.takeawayRangeAll || 'All time' },
                  { key: 'custom', label: Language.takeawayCustomRange || 'Custom' },
                ].map((r) => (
                  <button
                    key={r.key}
                    type="button"
                    className={takeawayRange === r.key ? 'is-active' : ''}
                    onClick={() => setTakeawayRange(r.key)}
                    aria-pressed={takeawayRange === r.key}
                  >
                    {r.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="oc-toolbar-group">
            <label className="oc-search">
              <CIcon icon={cilSearch} width={15} />
              <input
                type="text"
                placeholder={
                  isTakeAway
                    ? Language.searchByOrderNumber || 'Search by order number'
                    : Language.searchByTableNumber || 'Search by table number'
                }
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                aria-label="Search"
              />
            </label>

            {isTakeAway ? (
              <>
                <select
                  className="oc-select"
                  value={orderTypeFilter}
                  onChange={(e) => setOrderTypeFilter(e.target.value)}
                  aria-label="Order type"
                >
                  <option value="all">{Language.allTypes || 'All types'}</option>
                  <option value="to-go">{Language.togo || 'To-go'}</option>
                  <option value="delivery">{Language.delivery || 'Delivery'}</option>
                </select>
                <CFormSwitch
                  id="tl-paid-toggle"
                  label={Language.showPaidOrders || 'Show paid'}
                  checked={showPaidOrders}
                  onChange={(e) => setShowPaidOrders(e.target.checked)}
                  className="tl-paid-switch"
                />
              </>
            ) : (
              <select
                className="oc-select"
                value={selectedPlanFilter}
                onChange={(e) => setSelectedPlanFilter(e.target.value)}
                aria-label="Filter by area"
              >
                <option value="all">{Language.allPlans || 'All areas'}</option>
                {plans.map((plan) => (
                  <option key={plan._id} value={plan._id}>
                    {plan.name}
                  </option>
                ))}
              </select>
            )}

            {!isTakeAway && isSuperClient && (
              <>
                <button
                  type="button"
                  className="btn btn-outline-secondary tl-tool-btn"
                  onClick={() => setShowPlanModal(true)}
                >
                  <CIcon icon={cilLayers} className="me-2" />
                  {Language.managePlans || 'Manage areas'}
                </button>
                <button
                  type="button"
                  className="btn btn-outline-secondary tl-tool-btn"
                  onClick={() => setShowCreateModal(true)}
                >
                  <CIcon icon={cilPlus} className="me-2" />
                  {Language.table || 'Table'}
                </button>
              </>
            )}
            <button
              type="button"
              className="btn btn-primary tl-tool-btn"
              onClick={() => setShowOrderModal(true)}
            >
              <CIcon icon={cilPlus} className="me-2" />
              {Language.tlNewTogo || Language.newTogo || 'To-go order'}
            </button>
          </div>
        </div>

        {/* ── Custom date picker row (only in custom mode) ── */}
        {isTakeAway && takeawayRange === 'custom' && (
          <div className="tl-date-row">
            <div className="tl-date">
              <CIcon icon={cilCalendar} className="tl-date-icon" />
              <input
                type="date"
                value={takeawayFrom}
                max={takeawayTo || undefined}
                onChange={(e) => setTakeawayFrom(e.target.value)}
                aria-label={Language.takeawayFrom || 'From'}
              />
            </div>
            <span className="tl-date-sep">→</span>
            <div className="tl-date">
              <CIcon icon={cilCalendar} className="tl-date-icon" />
              <input
                type="date"
                value={takeawayTo}
                min={takeawayFrom || undefined}
                onChange={(e) => setTakeawayTo(e.target.value)}
                aria-label={Language.takeawayTo || 'To'}
              />
            </div>
          </div>
        )}

        {/* ── Summary ─────────────────────────────────────── */}
        <div className="oc-summary">
          {isTakeAway ? (
            <span>
              <strong>{filteredOrders.length}</strong>{' '}
              {filteredOrders.length === 1
                ? Language.hmOrder || 'order'
                : Language.hmOrders || 'orders'}
              {describeRange() && <> · {describeRange()}</>}
            </span>
          ) : (
            <>
              <span>
                <strong>{filteredTables.length}</strong> {Language.hmTables || 'tables'}
              </span>
              <span className={openTables.length ? 'is-alert' : ''}>
                <strong>{openTables.length}</strong>{' '}
                {Language.tlWithOpenBill || 'with an open bill'}
              </span>
              {outstanding > 0 && (
                <span>
                  <strong>{outstanding.toFixed(2)} TND</strong>{' '}
                  {Language.tlOutstanding || 'outstanding'}
                </span>
              )}
            </>
          )}
          {loading && <CSpinner size="sm" color="primary" />}
        </div>

        {/* ── Body ────────────────────────────────────────── */}
        {waitingForCustomRange ? (
          emptyState(
            cilCalendar,
            Language.pickRange || 'Pick a date range',
            Language.pickRangeHint || 'Choose a start and end date above to see the orders.',
          )
        ) : loading && isTakeAway && orders.length === 0 ? (
          <div className="tl-floor">
            {Array.from({ length: 4 }).map((_, i) => (
              <div className="tl-skeleton-card" key={i} />
            ))}
          </div>
        ) : loading && !isTakeAway && tables.length === 0 ? (
          <div className="tl-floor">
            {Array.from({ length: 6 }).map((_, i) => (
              <div className="tl-skeleton-card" key={i} />
            ))}
          </div>
        ) : isTakeAway ? (
          filteredOrders.length > 0 ? (
            <CRow className="g-3">
              {filteredOrders.map((order) => (
                <OrderCard
                  key={order._id}
                  order={order}
                  onClick={() => {
                    setSelectedOrderId(order._id)
                    setSelectedOrderProducts(order.products)
                    setShowProdSelectModal(true)
                  }}
                  paymentMethods={paymentMethods}
                  refreshOrders={fetchOrders}
                  onShowToast={showToast}
                />
              ))}
            </CRow>
          ) : orders.length > 0 ? (
            emptyState(
              cilWarning,
              Language.noOrdersMatch || 'No orders match',
              Language.noOrdersMatchHint || 'Try a different search or filter.',
            )
          ) : (
            emptyState(
              cilRestaurant,
              Language.noOrdersToday || 'No takeaway orders',
              Language.noOrdersTodayHint || 'New takeaway and delivery orders will appear here.',
              <CButton color="primary" className="mt-2" onClick={() => setShowOrderModal(true)}>
                <CIcon icon={cilPlus} className="me-2" />
                {Language.newTogo || 'New to-go'}
              </CButton>,
            )
          )
        ) : floorGroups.length > 0 ? (
          floorGroups.map((group) => (
            <section key={group.key} className="tl-area">
              <header className="tl-area-head">
                <h3 className="tl-area-title">{group.name}</h3>
                <span className="tl-area-meta">
                  {group.tables.length} {Language.hmTables || 'tables'}
                  {group.open > 0 && (
                    <>
                      {' · '}
                      <b>
                        {group.open} {Language.tlOpen || 'open'}
                      </b>
                    </>
                  )}
                </span>
              </header>
              <div className="tl-floor">
                {group.tables.map((table) => (
                  <TableCard
                    key={table._id}
                    table={table}
                    isSuperClient={isSuperClient}
                    onOpen={() => handleCardClick(table._id)}
                    onDownloadQR={() => downloadQRCode(table.number, table.qrCode)}
                    onMoveOrders={() => {
                      setSelectedTable(table)
                      setShowMoveOrdersModal(true)
                    }}
                    onDelete={() => handleDeleteTable(table._id, table.unpaidOrders)}
                    Language={Language}
                  />
                ))}
              </div>
            </section>
          ))
        ) : tables.length > 0 ? (
          emptyState(
            cilWarning,
            Language.noTablesMatch || 'No tables match',
            Language.tlNoMatchHint ||
              Language.noTablesMatchHint ||
              'Try another search, area or bill filter.',
          )
        ) : (
          emptyState(
            cilTablet,
            Language.noTablesYet || 'No tables yet',
            Language.noTablesHint ||
              'Start by creating a plan for your floor, then add tables to it.',
            isSuperClient && (
              <CButton color="primary" className="mt-2" onClick={() => setShowPlanModal(true)}>
                <CIcon icon={cilLayers} className="me-2" />
                {Language.managePlans || 'Manage plans'}
              </CButton>
            ),
          )
        )}
      </div>

      {/* Move Orders modal */}
      <CModal
        visible={showMoveOrdersModal}
        onClose={() => setShowMoveOrdersModal(false)}
        size="lg"
        backdrop="static"
        className="tm-modal"
      >
        <div className="tm-header">
          <div className="tm-header-icon">
            <CIcon icon={cilSwapHorizontal} />
          </div>
          <div className="tm-header-text">
            <h5 className="tm-header-title">{Language.moveOrdersToAnotherTable}</h5>
            <div className="tm-header-sub">
              Source: {Language.table} {selectedTable?.number}
            </div>
          </div>
          <button
            className="tm-close"
            onClick={() => setShowMoveOrdersModal(false)}
            aria-label="Close"
            type="button"
          >
            &times;
          </button>
        </div>

        <div className="tm-body">
          <CRow className="g-3">
            <CCol md={8}>
              <div className="tm-field" style={{ marginBottom: 0 }}>
                <label htmlFor="tm-target-search">
                  {Language.searchByTableNumber || 'Search by table number'}
                </label>
                <CFormInput
                  id="tm-target-search"
                  type="text"
                  placeholder="12"
                  value={targetTableNumber}
                  onChange={(e) => {
                    setTargetTableNumber(e.target.value)
                    setTargetTable('')
                  }}
                />
              </div>
            </CCol>
            <CCol md={4}>
              <div className="tm-field" style={{ marginBottom: 0 }}>
                <label htmlFor="tm-target-plan">{Language.plan || 'Plan'}</label>
                <CFormSelect
                  id="tm-target-plan"
                  value={modalPlanFilter}
                  onChange={(e) => setModalPlanFilter(e.target.value)}
                >
                  <option value="all">{Language.allPlans}</option>
                  {plans.map((plan) => (
                    <option key={plan._id} value={plan._id}>
                      {plan.name}
                    </option>
                  ))}
                </CFormSelect>
              </div>
            </CCol>
          </CRow>

          <div className="tm-list">
            {moveOrdersTargets.length === 0 ? (
              <div className="tm-plans-empty" style={{ margin: 14 }}>
                {Language.noTablesFound || 'No matching tables'}
              </div>
            ) : (
              moveOrdersTargets.map((table) => {
                const isSelected = targetTable === table._id
                return (
                  <div
                    key={table._id}
                    className={`tm-row ${isSelected ? 'is-selected' : ''}`}
                    onClick={() => {
                      setTargetTable(table._id)
                      setTargetTableNumber(table.number)
                    }}
                  >
                    <div>
                      <p className="tm-row-title">
                        {Language.table} {table.number}
                      </p>
                      <div className="tm-row-meta">
                        {plans.find((p) => p._id === table.plan)?.name || 'No plan'}
                      </div>
                    </div>
                    <span className="tm-row-tag">
                      {isSelected ? Language.selected || 'Selected' : Language.select || 'Select'}
                    </span>
                  </div>
                )
              })
            )}
          </div>
        </div>

        <div className="tm-footer">
          <CButton
            color="secondary"
            variant="outline"
            onClick={() => setShowMoveOrdersModal(false)}
          >
            <CIcon icon={cilX} className="me-2" />
            {Language.cancel}
          </CButton>
          <CButton color="primary" onClick={handleMoveOrders} disabled={!targetTable || loading}>
            {loading ? (
              <>
                <CSpinner size="sm" className="me-2" />
                {Language.loading}
              </>
            ) : (
              <>
                <CIcon icon={cilSwapHorizontal} className="me-2" />
                {Language.moveOrders}
              </>
            )}
          </CButton>
        </div>
      </CModal>

      {/* Create Table modal */}
      <CModal
        visible={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        backdrop="static"
        className="tm-modal"
      >
        <div className="tm-header">
          <div className="tm-header-icon">
            <CIcon icon={cilPlus} />
          </div>
          <div className="tm-header-text">
            <h5 className="tm-header-title">
              {Language.create} {Language.table}
            </h5>
            <div className="tm-header-sub">Give the new table a number and assign a plan.</div>
          </div>
          <button
            className="tm-close"
            onClick={() => setShowCreateModal(false)}
            aria-label="Close"
            type="button"
          >
            &times;
          </button>
        </div>

        <form onSubmit={handleCreateTable}>
          <div className="tm-body">
            <div className="tm-field">
              <label htmlFor="tm-table-number">
                {Language.table} {Language.number || 'number'}
              </label>
              <CFormInput
                id="tm-table-number"
                type="number"
                placeholder={Language.enterTableNumber}
                value={tableNumber}
                onChange={(e) => setTableNumber(e.target.value)}
                required
              />
            </div>

            <div className="tm-field">
              <label htmlFor="tm-table-plan">{Language.plan || 'Plan'}</label>
              <CFormSelect
                id="tm-table-plan"
                value={selectedPlan}
                onChange={(e) => setSelectedPlan(e.target.value)}
              >
                {plans.map((plan) => (
                  <option key={plan._id} value={plan._id}>
                    {plan.name}
                  </option>
                ))}
              </CFormSelect>
              {plans.length === 0 && (
                <div className="tm-hint">No plans yet — create one from "Manage Plans".</div>
              )}
            </div>
          </div>

          <div className="tm-footer">
            <CButton
              color="secondary"
              variant="outline"
              onClick={() => setShowCreateModal(false)}
              disabled={loading}
            >
              <CIcon icon={cilX} className="me-2" />
              {Language.cancel}
            </CButton>
            <CButton
              color="primary"
              type="submit"
              disabled={loading || !tableNumber || !selectedPlan}
            >
              {loading ? (
                <>
                  <CSpinner size="sm" className="me-2" />
                  {Language.loading || 'Loading'}
                </>
              ) : (
                <>
                  <CIcon icon={cilCheck} className="me-2" />
                  {Language.create} {Language.table}
                </>
              )}
            </CButton>
          </div>
        </form>
      </CModal>

      {/* Manage Plans modal */}
      <CModal
        visible={showPlanModal}
        onClose={() => setShowPlanModal(false)}
        size="xl"
        backdrop="static"
        className="tm-modal"
      >
        <div className="tm-header">
          <div className="tm-header-icon">
            <CIcon icon={cilLayers} />
          </div>
          <div className="tm-header-text">
            <h5 className="tm-header-title">{Language.manageTablePlans}</h5>
            <div className="tm-header-sub">
              Organize your floor into plans and assign tables to them.
            </div>
          </div>
          <button
            className="tm-close"
            onClick={() => setShowPlanModal(false)}
            aria-label="Close"
            type="button"
          >
            &times;
          </button>
        </div>

        <div className="tm-body">
          <div className="tm-plans-layout">
            <div>
              <div className="tm-plans-section-title">
                {Language.createNewPlan || 'Create a new plan'}
              </div>

              <div className="tm-field">
                <label htmlFor="tm-new-plan-name">{Language.planName || 'Plan name'}</label>
                <CFormInput
                  id="tm-new-plan-name"
                  placeholder="e.g., VIP Section"
                  value={newPlanName}
                  onChange={(e) => setNewPlanName(e.target.value)}
                />
              </div>

              <div className="tm-field">
                <label htmlFor="tm-new-plan-desc">{Language.description || 'Description'}</label>
                <CFormInput
                  id="tm-new-plan-desc"
                  placeholder={Language.description}
                  value={newPlanDescription}
                  onChange={(e) => setNewPlanDescription(e.target.value)}
                />
              </div>

              <CButton
                color="primary"
                onClick={handleCreatePlan}
                disabled={!newPlanName.trim()}
                className="w-100"
              >
                <CIcon icon={cilSave} className="me-2" />
                {Language.createNewPlan || 'Create plan'}
              </CButton>
            </div>

            <div>
              <div className="tm-plans-section-title">
                {Language.existingPlans || 'Existing plans'}
              </div>

              {plans.length === 0 ? (
                <div className="tm-plans-empty">
                  <CIcon icon={cilInfo} size="xl" />
                  <div className="mt-2">{Language.noPlansCreatedYet || 'No plans yet'}</div>
                </div>
              ) : (
                <div className="tm-plans-list">
                  {plans.map((plan) => {
                    const usageCount = tables.filter((t) => t.plan === plan._id).length
                    return (
                      <div key={plan._id} className="tm-plan-card">
                        <div>
                          <p className="tm-plan-card-name">{plan.name}</p>
                          <p className="tm-plan-card-desc">
                            {plan.description || Language.noDescriptionProvided || 'No description'}
                          </p>
                          <span className="tm-plan-card-badge">
                            {usageCount} {Language.tables}
                          </span>
                        </div>
                        <div className="tm-plan-card-actions">
                          <CButton
                            color="secondary"
                            variant="outline"
                            size="sm"
                            onClick={() => handleEditPlan(plan)}
                          >
                            <CIcon icon={cilPencil} />
                          </CButton>
                          <CButton
                            color="danger"
                            variant="outline"
                            size="sm"
                            onClick={() => handleDeletePlan(plan._id)}
                            disabled={usageCount > 0}
                          >
                            <CIcon icon={cilTrash} />
                          </CButton>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="tm-footer">
          <CButton color="secondary" variant="outline" onClick={() => setShowPlanModal(false)}>
            {Language.close}
          </CButton>
        </div>
      </CModal>

      {/* Edit Plan modal */}
      <CModal
        visible={showEditPlanModal}
        onClose={() => setShowEditPlanModal(false)}
        backdrop="static"
        className="tm-modal"
      >
        <div className="tm-header">
          <div className="tm-header-icon">
            <CIcon icon={cilPencil} />
          </div>
          <div className="tm-header-text">
            <h5 className="tm-header-title">{Language.editPlan || 'Edit plan'}</h5>
          </div>
          <button
            className="tm-close"
            onClick={() => setShowEditPlanModal(false)}
            aria-label="Close"
            type="button"
          >
            &times;
          </button>
        </div>

        <div className="tm-body">
          <div className="tm-field">
            <label htmlFor="tm-edit-plan-name">{Language.planName}</label>
            <CFormInput
              id="tm-edit-plan-name"
              value={editPlanName}
              onChange={(e) => setEditPlanName(e.target.value)}
            />
          </div>
          <div className="tm-field">
            <label htmlFor="tm-edit-plan-desc">{Language.description}</label>
            <CFormInput
              id="tm-edit-plan-desc"
              value={editPlanDescription}
              onChange={(e) => setEditPlanDescription(e.target.value)}
            />
          </div>
        </div>

        <div className="tm-footer">
          <CButton color="secondary" variant="outline" onClick={() => setShowEditPlanModal(false)}>
            {Language.cancel}
          </CButton>
          <CButton color="primary" onClick={handleUpdatePlan}>
            {Language.updatePlan}
          </CButton>
        </div>
      </CModal>

      <ManualOrderModal
        visible={showOrderModal}
        onClose={setShowOrderModal}
        onOrderPlaced={handlePlaceTogoOrder}
        enableOrderType={true}
      />

      <ProductSelectionModal
        visible={showProdSelectModal}
        onClose={() => {
          // CModal passes the event to onClose when the backdrop is clicked or
          // Escape is pressed. Coerce to a boolean to avoid setting state to an
          // Event object (which is truthy and would keep the modal open).
          setShowProdSelectModal(false)
          setSelectedOrderProducts([])
          setSelectedOrderId('')
        }}
        products={selectedOrderProducts}
        orderId={selectedOrderId}
        paymentMethods={paymentMethods}
        refetchData={fetchOrders}
        onShowToast={showToast}
        isTakeaway={true}
      />
    </>
  )

  // ── Small helper used in the header ──────────────────────
  function describeRange() {
    if (takeawayRange === 'today') return Language.takeawayRangeToday || 'Today'
    if (takeawayRange === 'thisWeek') return Language.takeawayRangeThisWeek || 'This week'
    if (takeawayRange === 'all') return Language.takeawayRangeAll || 'All time'
    if (takeawayRange === 'custom') {
      if (!takeawayFrom || !takeawayTo) return Language.pickRange || 'Pick a range'
      return `${takeawayFrom} → ${takeawayTo}`
    }
    return ''
  }
}

// ─────────────────────────────────────────────────────────────
// TableCard — the individual table tile
// ─────────────────────────────────────────────────────────────
const TableCard = ({
  table,
  isSuperClient,
  onOpen,
  onDownloadQR,
  onMoveOrders,
  onDelete,
  Language,
}) => {
  const open = table.orderCount > 0
  const count = table.orderCount

  return (
    <div
      className={`tc-card ${open ? 'tc-card-unpaid' : ''}`}
      role="button"
      tabIndex={0}
      onClick={(e) => {
        if (e.target.closest('.tc-menu')) return
        if (e.target.closest('.dropdown-menu')) return
        onOpen()
      }}
      onKeyDown={(e) => {
        if (e.target !== e.currentTarget) return
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          onOpen()
        }
      }}
      aria-label={`${Language.table || 'Table'} ${table.number}`}
    >
      <div className="tc-card-top">
        <div className="tc-id">
          <span className="tc-label">{Language.table || 'Table'}</span>
          <span className="tc-number">{table.number}</span>
        </div>
        <CDropdown className="tc-menu">
          <CDropdownToggle
            caret={false}
            className="tc-menu-toggle"
            aria-label={Language.actions || 'Actions'}
          >
            <CIcon icon={cilOptions} width={14} />
          </CDropdownToggle>
          <CDropdownMenu placement="bottom-end">
            <CDropdownItem onClick={onDownloadQR}>
              <CIcon icon={cilCloudDownload} className="me-2" />
              {Language.downloadQR || 'Download QR'}
            </CDropdownItem>
            <CDropdownItem onClick={onMoveOrders}>
              <CIcon icon={cilSwapHorizontal} className="me-2" />
              {Language.switchTable || 'Move orders'}
            </CDropdownItem>
            {isSuperClient && (
              <CDropdownItem className="text-danger" onClick={onDelete}>
                <CIcon icon={cilTrash} className="me-2" />
                {Language.deleteTable || 'Delete table'}
              </CDropdownItem>
            )}
          </CDropdownMenu>
        </CDropdown>
      </div>

      {open ? (
        <div className="tc-bill">
          <span className="tc-amount">
            {(table.totalPrice || 0) > 0
              ? `${table.totalPrice.toFixed(2)} TND`
              : Language.tlOpenBill || 'Open bill'}
          </span>
          <span className="tc-sub">
            {count} {count === 1 ? Language.hmOrder || 'order' : Language.hmOrders || 'orders'}{' '}
            {Language.tlUnpaid || 'unpaid'}
          </span>
        </div>
      ) : (
        <div className="tc-bill is-free">
          <span className="tc-free">{Language.tlFree || Language.available || 'Free'}</span>
        </div>
      )}
    </div>
  )
}

export default TablesDashboard
