import React, { useEffect, useMemo, useState } from 'react'
import { CButton, CModal, CFormCheck, CFormInput, CFormSwitch, CSpinner } from '@coreui/react'
import CIcon from '@coreui/icons-react'
import { cilSearch, cilPlus, cilPencil, cilTrash, cilPeople } from '@coreui/icons'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'
import { BaseUrl } from '../../helpers/BaseUrl'
import { useSelector } from 'react-redux'
import translations from '../../app/Language'
import { ACCENTS } from '../../helpers/palette'
import './users.css'
import { useToast } from '../../components/toast/ToastProvider'
import { SkeletonTable } from '../../components/skeleton/Skeleton'

const avatarPalette = ACCENTS
const colorFor = (id) => {
  let h = 0
  const s = String(id || '')
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0
  return avatarPalette[Math.abs(h) % avatarPalette.length]
}

const ROLE_KEYS = ['preparer', 'deliverer', 'both']
const idStr = (v) => String(v?._id || v || '')

const UsersTable = () => {
  const t = useSelector((state) => state.language)
  const Language = translations[t]
  const navigate = useNavigate()
  const { showToast } = useToast()

  // ── Data ─────────────────────────────────────────────────
  const [clients, setClients] = useState([])
  const [plans, setPlans] = useState([])
  const [tables, setTables] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  // ── Filters ──────────────────────────────────────────────
  const [searchQuery, setSearchQuery] = useState('')
  const [roleFilter, setRoleFilter] = useState('all')
  const [showUncovered, setShowUncovered] = useState(false)

  // ── Toggle loading per user ──────────────────────────────
  const [busyIds, setBusyIds] = useState(new Set())

  // ── Edit modal state ─────────────────────────────────────
  const [showEditModal, setShowEditModal] = useState(false)
  const [editUser, setEditUser] = useState(null)
  const [editForm, setEditForm] = useState({
    fullName: '',
    email: '',
    password: '',
    staffRole: 'both',
    assignedPlanIds: [],
    assignedTableIds: [],
    notifications: {
      newOrder: true,
      support: true,
      orderReady: true,
      orderDelivered: true,
    },
  })
  const [scopeMode, setScopeMode] = useState('all')
  const [editError, setEditError] = useState('')
  const [saving, setSaving] = useState(false)

  // ── Delete confirm ───────────────────────────────────────
  const [confirmTarget, setConfirmTarget] = useState(null)
  const [deleting, setDeleting] = useState(false)

  // ── Fetch clients + plans + tables ───────────────────────
  const fetchAll = async () => {
    setLoading(true)
    setError('')
    try {
      const token = localStorage.getItem('token')
      const [usersRes, plansRes, tablesRes] = await Promise.all([
        axios.get(`${BaseUrl}/auth/superClient/getUsers`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
        axios.get(`${BaseUrl}/tables/get/plans`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
        axios.get(`${BaseUrl}/tables`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
      ])
      setClients(usersRes.data || [])
      setPlans(plansRes.data || [])
      setTables(tablesRes.data || [])
    } catch (err) {
      setError(Language.fetchError || 'Error fetching data')
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchAll()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // ── Derived ──────────────────────────────────────────────
  const filteredClients = useMemo(() => {
    let list = clients
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase()
      list = list.filter(
        (c) =>
          (c.fullName || '').toLowerCase().includes(q) || (c.email || '').toLowerCase().includes(q),
      )
    }
    if (roleFilter !== 'all') {
      list = list.filter((c) => (c.staffRole || 'both') === roleFilter)
    }
    return list
  }, [clients, searchQuery, roleFilter])

  const totalActive = clients.filter((c) => c.verified).length

  const roleCount = (r) => clients.filter((c) => (c.staffRole || 'both') === r).length
  const activeOf = (roles) =>
    clients.filter((c) => c.verified && roles.includes(c.staffRole || 'both')).length
  const prepCount = activeOf(['preparer', 'both'])
  const deliverCount = activeOf(['deliverer', 'both'])

  // Tables no active deliverer covers (same union rule as the backend:
  // no plans and no tables = whole venue; otherwise plan OR table match).
  const uncoveredTables = useMemo(() => {
    const servers = clients.filter(
      (c) => c.verified && ['deliverer', 'both'].includes(c.staffRole || 'both'),
    )
    if (servers.length === 0) return tables
    const planSet = new Set()
    const tableSet = new Set()
    for (const s of servers) {
      const p = s.assignedPlanIds || []
      const t = s.assignedTableIds || []
      if (p.length === 0 && t.length === 0) return []
      p.forEach((id) => planSet.add(idStr(id)))
      t.forEach((id) => tableSet.add(idStr(id)))
    }
    return tables.filter((tb) => !tableSet.has(idStr(tb)) && !planSet.has(idStr(tb.plan)))
  }, [clients, tables])

  const getRolePill = (role) => {
    const map = {
      preparer: { label: Language.staffRolePreparer || 'Preparer', cls: 'is-preparer' },
      deliverer: { label: Language.staffRoleDeliverer || 'Deliverer', cls: 'is-deliverer' },
      both: { label: Language.staffRoleBoth || 'Preparer & Deliverer', cls: 'is-both' },
    }
    return map[role] || map.both
  }

  const describeScope = (client) => {
    const planCount = (client.assignedPlanIds || []).length
    const tableCount = (client.assignedTableIds || []).length
    if (planCount === 0 && tableCount === 0) {
      return Language.assignmentsModeAll || 'Whole venue'
    }
    const parts = []
    if (planCount > 0) {
      parts.push(`${planCount} ${planCount === 1 ? 'plan' : 'plans'}`)
    }
    if (tableCount > 0) {
      parts.push(`${tableCount} ${tableCount === 1 ? 'table' : 'tables'}`)
    }
    return parts.join(' · ')
  }

  // ── Toggle verification ──────────────────────────────────
  const toggleActive = async (client) => {
    const current = !!client.verified
    const next = !current

    setClients((prev) => prev.map((c) => (c._id === client._id ? { ...c, verified: next } : c)))
    setBusyIds((prev) => new Set(prev).add(client._id))

    try {
      const token = localStorage.getItem('token')
      await axios.patch(
        `${BaseUrl}/auth/superClient/${client._id}/verify`,
        { verified: next },
        { headers: { Authorization: `Bearer ${token}` } },
      )
      showToast(
        next
          ? Language.waiterActivated || 'Waiter activated'
          : Language.waiterDeactivated || 'Waiter deactivated',
      )
    } catch (err) {
      setClients((prev) =>
        prev.map((c) => (c._id === client._id ? { ...c, verified: current } : c)),
      )
      showToast(err.response?.data?.message || Language.saveError || 'Failed to update', 'danger')
    } finally {
      setBusyIds((prev) => {
        const s = new Set(prev)
        s.delete(client._id)
        return s
      })
    }
  }

  // ── Edit ─────────────────────────────────────────────────
  const openEdit = (client) => {
    setEditUser(client)
    const plans = client.assignedPlanIds || []
    const tabs = client.assignedTableIds || []
    let mode = 'all'
    if (plans.length > 0 && tabs.length > 0) mode = 'both'
    else if (plans.length > 0) mode = 'plans'
    else if (tabs.length > 0) mode = 'tables'

    setEditForm({
      fullName: client.fullName || '',
      email: client.email || '',
      password: '',
      staffRole: client.staffRole || 'both',
      assignedPlanIds: plans,
      assignedTableIds: tabs,
      notifications: {
        newOrder: client.notifications?.newOrder ?? true,
        support: client.notifications?.support ?? true,
        orderReady: client.notifications?.orderReady ?? true,
        orderDelivered: client.notifications?.orderDelivered ?? true,
      },
    })
    setScopeMode(mode)
    setEditError('')
    setShowEditModal(true)
  }

  const closeEdit = () => {
    setShowEditModal(false)
    setEditUser(null)
    setEditError('')
  }

  const togglePlan = (planId) => {
    setEditForm((prev) => ({
      ...prev,
      assignedPlanIds: prev.assignedPlanIds.includes(planId)
        ? prev.assignedPlanIds.filter((id) => id !== planId)
        : [...prev.assignedPlanIds, planId],
    }))
  }

  const toggleTable = (tableId) => {
    setEditForm((prev) => ({
      ...prev,
      assignedTableIds: prev.assignedTableIds.includes(tableId)
        ? prev.assignedTableIds.filter((id) => id !== tableId)
        : [...prev.assignedTableIds, tableId],
    }))
  }

  const submitEdit = async () => {
    if (!editForm.fullName.trim()) {
      setEditError(Language.nameRequired || 'Name is required')
      return
    }
    if (!editForm.email.trim()) {
      setEditError(Language.emailRequired || 'Email is required')
      return
    }

    // Enforce the scope mode: if the mode excludes plans/tables, clear them.
    const assignedPlanIds =
      scopeMode === 'all' || scopeMode === 'tables' ? [] : editForm.assignedPlanIds
    const assignedTableIds =
      scopeMode === 'all' || scopeMode === 'plans' ? [] : editForm.assignedTableIds

    setSaving(true)
    try {
      const token = localStorage.getItem('token')
      const payload = {
        fullName: editForm.fullName.trim(),
        email: editForm.email.trim(),
        staffRole: editForm.staffRole,
        assignedPlanIds,
        assignedTableIds,
        notifications: editForm.notifications,
      }
      if (editForm.password.trim()) {
        payload.password = editForm.password
      }

      await axios.put(`${BaseUrl}/auth/superClient/update-user/${editUser._id}`, payload, {
        headers: { Authorization: `Bearer ${token}` },
      })

      closeEdit()
      showToast(Language.waiterUpdated || 'Waiter updated')

      // Reset the role filter if the saved role no longer matches it, so the
      // just-edited row stays visible instead of being filtered out silently.
      if (roleFilter !== 'all' && roleFilter !== payload.staffRole) {
        setRoleFilter('all')
      }

      // Reset search if it no longer matches the new name/email.
      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase()
        if (
          !payload.fullName.toLowerCase().includes(q) &&
          !payload.email.toLowerCase().includes(q)
        ) {
          setSearchQuery('')
        }
      }

      // Always refetch from the server so the row reflects what the backend
      // actually persisted (avoids stale data and ObjectId/string mismatch bugs).
      await fetchAll()
    } catch (err) {
      setEditError(err.response?.data?.message || Language.saveError || 'Error updating waiter')
    } finally {
      setSaving(false)
    }
  }
  // ── Delete ───────────────────────────────────────────────
  const askDelete = (client) => setConfirmTarget(client)

  const confirmDelete = async () => {
    if (!confirmTarget) return
    setDeleting(true)
    try {
      const token = localStorage.getItem('token')
      await axios.delete(`${BaseUrl}/auth/superClient/${confirmTarget._id}`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      setClients((prev) => prev.filter((c) => c._id !== confirmTarget._id))
      setConfirmTarget(null)
      showToast(Language.waiterDeleted || 'Waiter deleted')
    } catch (err) {
      showToast(
        err.response?.data?.message || Language.deleteError || 'Error deleting waiter',
        'danger',
      )
      setConfirmTarget(null)
    } finally {
      setDeleting(false)
    }
  }

  // ── Render ───────────────────────────────────────────────
  const roleLabel = (r) =>
    r === 'preparer'
      ? Language.staffRolePreparer || 'Preparer'
      : r === 'deliverer'
        ? Language.staffRoleDeliverer || 'Deliverer'
        : Language.staffRoleBoth || 'Both'

  return (
    <>
      <div className="oc-stack">
        {/* ── Toolbar ──────────────────────────────────── */}
        <div className="oc-toolbar">
          <div className="oc-toolbar-group">
            <div className="oc-seg" role="group" aria-label={Language.staffRole || 'Role'}>
              {['all', ...ROLE_KEYS].map((r) => (
                <button
                  key={r}
                  type="button"
                  className={roleFilter === r ? 'is-active' : ''}
                  onClick={() => setRoleFilter(r)}
                >
                  {r === 'all' ? Language.tlAll || 'All' : roleLabel(r)}
                  <span className="oc-seg-count">
                    {r === 'all' ? clients.length : roleCount(r)}
                  </span>
                </button>
              ))}
            </div>
            <label className="oc-search">
              <CIcon icon={cilSearch} width={15} />
              <input
                type="text"
                placeholder={Language.searchWaiters || 'Search by name or email…'}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                aria-label={Language.searchWaiters || 'Search staff'}
              />
            </label>
          </div>
          <CButton color="primary" onClick={() => navigate('/users/createUser')}>
            <CIcon icon={cilPlus} className="me-2" />
            {Language.createUser || 'New waiter'}
          </CButton>
        </div>

        {/* ── Coverage strip ───────────────────────────── */}
        <section className="st-coverage" aria-label={Language.stCoverage || 'Service coverage'}>
          <div className="st-cov-cell">
            <span className="st-cov-value">{totalActive}</span>
            <span className="st-cov-label">
              {Language.stActiveStaff || 'active staff'}{' '}
              <span className="st-cov-muted">
                {Language.hmOf || 'of'} {clients.length}
              </span>
            </span>
          </div>
          <div className="st-cov-cell">
            <span className="st-cov-value">{prepCount}</span>
            <span className="st-cov-label">{Language.stInKitchen || 'can prepare orders'}</span>
          </div>
          <div className="st-cov-cell">
            <span className="st-cov-value">{deliverCount}</span>
            <span className="st-cov-label">{Language.stCanDeliver || 'can deliver orders'}</span>
          </div>
          <div className={`st-cov-cell ${uncoveredTables.length ? 'is-alert' : 'is-ok'}`}>
            <span className="st-cov-value">{uncoveredTables.length}</span>
            <span className="st-cov-label">
              {Language.stTablesNoServer || 'tables without a server'}
              {uncoveredTables.length > 0 && (
                <button
                  type="button"
                  className="oc-link st-cov-toggle"
                  onClick={() => setShowUncovered((v) => !v)}
                  aria-expanded={showUncovered}
                >
                  {showUncovered ? Language.stHide || 'Hide' : Language.stShow || 'Show'}
                </button>
              )}
            </span>
          </div>
          {showUncovered && uncoveredTables.length > 0 && (
            <div className="st-cov-detail">
              <p>
                {Language.stUncoveredHint ||
                  'No active deliverer is assigned to these tables. Give someone the whole venue, their plan or the table itself.'}
              </p>
              <div className="st-chips">
                {uncoveredTables.map((tb) => (
                  <span className="st-chip" key={tb._id}>
                    {Language.table || 'Table'} {tb.number}
                  </span>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* ── Staff table ──────────────────────────────── */}
        <div className="oc-panel st-panel">
          {loading && clients.length === 0 ? (
            <div className="p-3">
              <SkeletonTable rows={5} columns={4} label={Language?.loading || 'Loading…'} />
            </div>
          ) : error ? (
            <div className="p-3">
              <div className="alert alert-danger mb-0">{error}</div>
            </div>
          ) : clients.length === 0 ? (
            <div className="oc-empty">
              <span className="oc-empty-icon">
                <CIcon icon={cilPeople} />
              </span>
              <span className="oc-empty-title">{Language.noWaitersYet || 'No waiters yet'}</span>
              <span className="oc-empty-body">
                {Language.noWaitersHint || 'Waiters can log in to take orders at tables.'}
              </span>
              <CButton
                color="primary"
                className="mt-2"
                onClick={() => navigate('/users/createUser')}
              >
                <CIcon icon={cilPlus} className="me-2" />
                {Language.createUser || 'New waiter'}
              </CButton>
            </div>
          ) : filteredClients.length === 0 ? (
            <div className="oc-empty">
              <span className="oc-empty-icon">
                <CIcon icon={cilSearch} />
              </span>
              <span className="oc-empty-title">
                {Language.noWaitersMatch || 'No waiters match'}
              </span>
              <span className="oc-empty-body">
                {Language.noWaitersMatchHint || 'Try a different search term.'}
              </span>
            </div>
          ) : (
            <div className="st-table st-table--roles" role="table">
              <div className="st-head" role="row">
                <span role="columnheader">{Language.stMember || 'Staff member'}</span>
                <span role="columnheader">{Language.staffRole || 'Role'}</span>
                <span role="columnheader">{Language.assignmentsTitle || 'Assignments'}</span>
                <span role="columnheader" className="st-right">
                  {Language.stAccess || 'Access'}
                </span>
              </div>

              {filteredClients.map((client) => {
                const initial = (client.fullName || '?').charAt(0).toUpperCase()
                const busy = busyIds.has(client._id)
                const rolePill = getRolePill(client.staffRole || 'both')

                return (
                  <div
                    className={`st-row ${client.verified ? '' : 'is-inactive'}`}
                    key={client._id}
                    role="row"
                  >
                    <div className="st-member" role="cell">
                      <span className="st-avatar" style={{ background: colorFor(client._id) }}>
                        {initial}
                      </span>
                      <span className="st-member-text">
                        <span className="st-name">{client.fullName}</span>
                        <span className="st-email">{client.email}</span>
                      </span>
                    </div>

                    <div className="st-resp" role="cell">
                      <span className={`ut-role-pill ${rolePill.cls}`}>{rolePill.label}</span>
                    </div>

                    <div className="st-tables" role="cell">
                      <span className="st-table-list">{describeScope(client)}</span>
                      <button
                        type="button"
                        className="oc-link st-assign"
                        onClick={() => openEdit(client)}
                      >
                        {Language.stEdit || 'Change'}
                      </button>
                    </div>

                    <div className="st-access" role="cell">
                      {busy ? (
                        <CSpinner size="sm" />
                      ) : (
                        <CFormSwitch
                          checked={!!client.verified}
                          onChange={() => toggleActive(client)}
                          aria-label={Language.stCanLogIn || 'Can log in'}
                          label={
                            client.verified
                              ? Language.active || 'Active'
                              : Language.inactive || 'Inactive'
                          }
                        />
                      )}
                      <button
                        type="button"
                        className="oc-icon-btn st-icon"
                        onClick={() => openEdit(client)}
                        aria-label={Language.editUser || 'Edit'}
                        title={Language.editUser || 'Edit'}
                      >
                        <CIcon icon={cilPencil} width={15} />
                      </button>
                      <button
                        type="button"
                        className="oc-icon-btn st-icon is-danger"
                        onClick={() => askDelete(client)}
                        aria-label={Language.delete || 'Delete'}
                        title={Language.delete || 'Delete'}
                      >
                        <CIcon icon={cilTrash} width={15} />
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        {/* ── Edit modal ─────────────────────────────────── */}
        <CModal
          visible={showEditModal}
          onClose={closeEdit}
          backdrop="static"
          className="ut-modal"
          size="lg"
        >
          <div className="ut-modal-header">
            <h5 className="ut-modal-title">
              <CIcon icon={cilPencil} />
              {Language.editUser || 'Edit waiter'}
            </h5>
            <button className="ut-modal-close" onClick={closeEdit} aria-label="Close" type="button">
              &times;
            </button>
          </div>

          <div className="ut-modal-body">
            {/* Identity */}
            <div className="ut-field">
              <label htmlFor="ut-name">{Language.FullName || 'Full name'}</label>
              <CFormInput
                id="ut-name"
                value={editForm.fullName}
                autoFocus
                onChange={(e) => {
                  setEditForm({ ...editForm, fullName: e.target.value })
                  setEditError('')
                }}
              />
            </div>

            <div className="ut-field">
              <label htmlFor="ut-email">{Language.email || 'Email'}</label>
              <CFormInput
                id="ut-email"
                type="email"
                value={editForm.email}
                onChange={(e) => {
                  setEditForm({ ...editForm, email: e.target.value })
                  setEditError('')
                }}
              />
            </div>

            <div className="ut-field">
              <label htmlFor="ut-pwd">
                {Language.password || 'Password'}{' '}
                <span className="text-muted">({Language.optional || 'optional'})</span>
              </label>
              <CFormInput
                id="ut-pwd"
                type="password"
                value={editForm.password}
                placeholder={Language.leaveBlankToKeep || 'Leave blank to keep current'}
                onChange={(e) => setEditForm({ ...editForm, password: e.target.value })}
              />
            </div>

            {/* Role */}
            <div className="ut-field">
              <label>{Language.staffRole || 'Role'}</label>
              <div className="ut-role-grid">
                {ROLE_KEYS.map((key) => (
                  <button
                    key={key}
                    type="button"
                    className={`ut-role-card ${editForm.staffRole === key ? 'is-active' : ''}`}
                    onClick={() => setEditForm({ ...editForm, staffRole: key })}
                  >
                    <div className="ut-role-label">
                      {key === 'preparer'
                        ? Language.staffRolePreparer || 'Preparer'
                        : key === 'deliverer'
                          ? Language.staffRoleDeliverer || 'Deliverer'
                          : Language.staffRoleBoth || 'Both'}
                    </div>
                    <div className="ut-role-sub">
                      {key === 'preparer'
                        ? 'Kitchen: pending → preparing → ready'
                        : key === 'deliverer'
                          ? 'Floor: ready → delivered'
                          : 'Can do both'}
                    </div>
                  </button>
                ))}
              </div>
              <div style={{ fontSize: 12, color: '#6c757d', marginTop: 6 }}>
                {Language.staffRoleHint}
              </div>
            </div>

            {/* Assignments */}
            <div className="ut-field">
              <label>{Language.assignmentsTitle || 'Assignments'}</label>
              <div className="ut-scope-select">
                <select value={scopeMode} onChange={(e) => setScopeMode(e.target.value)}>
                  <option value="all">
                    {Language.assignmentsModeAll || 'Whole venue (unrestricted)'}
                  </option>
                  <option value="plans">{Language.assignmentsModePlans || 'By plan'}</option>
                  <option value="tables">{Language.assignmentsModeTables || 'By table'}</option>
                  <option value="both">
                    {Language.assignmentsModeBoth || 'By plan and table'}
                  </option>
                </select>
              </div>

              {(scopeMode === 'plans' || scopeMode === 'both') && (
                <div style={{ marginTop: 10 }}>
                  <div
                    style={{
                      fontSize: 12,
                      fontWeight: 700,
                      color: '#4a5568',
                      marginBottom: 6,
                    }}
                  >
                    {Language.assignedPlans || 'Plans'}
                  </div>
                  <div className="ut-chip-list">
                    {plans.length === 0 ? (
                      <span className="ut-chip-empty">
                        {Language.assignedPlansEmpty || 'No plans available'}
                      </span>
                    ) : (
                      plans.map((p) => (
                        <button
                          key={p._id}
                          type="button"
                          className={`ut-chip ${
                            editForm.assignedPlanIds.includes(p._id) ? 'is-selected' : ''
                          }`}
                          onClick={() => togglePlan(p._id)}
                        >
                          {p.name}
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}

              {(scopeMode === 'tables' || scopeMode === 'both') && (
                <div style={{ marginTop: 10 }}>
                  <div
                    style={{
                      fontSize: 12,
                      fontWeight: 700,
                      color: '#4a5568',
                      marginBottom: 6,
                    }}
                  >
                    {Language.assignedTables || 'Tables'}
                  </div>
                  <div className="ut-chip-list">
                    {tables.length === 0 ? (
                      <span className="ut-chip-empty">
                        {Language.assignedTablesEmpty || 'No tables available'}
                      </span>
                    ) : (
                      tables.map((tbl) => (
                        <button
                          key={tbl._id}
                          type="button"
                          className={`ut-chip ${
                            editForm.assignedTableIds.includes(tbl._id) ? 'is-selected' : ''
                          }`}
                          onClick={() => toggleTable(tbl._id)}
                        >
                          {Language.table || 'Table'} {tbl.number}
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}

              <div style={{ fontSize: 12, color: '#6c757d', marginTop: 6 }}>
                {Language.assignmentsHint}
              </div>
            </div>

            {/* Notifications */}
            <div className="ut-field">
              <label>{Language.staffNotificationsTitle || 'Notifications'}</label>
              <div className="ut-notif-list">
                {[
                  { key: 'newOrder', label: Language.notifyNewOrder || 'New orders' },
                  { key: 'support', label: Language.notifySupport || 'Support requests' },
                  {
                    key: 'orderReady',
                    label: Language.notifyOrderReady || 'Orders ready for delivery',
                  },
                  {
                    key: 'orderDelivered',
                    label: Language.notifyOrderDelivered || 'Orders delivered',
                  },
                ].map(({ key, label }) => (
                  <div className="ut-notif-row" key={key}>
                    <span>{label}</span>
                    <CFormCheck
                      checked={!!editForm.notifications[key]}
                      onChange={(e) =>
                        setEditForm({
                          ...editForm,
                          notifications: {
                            ...editForm.notifications,
                            [key]: e.target.checked,
                          },
                        })
                      }
                    />
                  </div>
                ))}
              </div>
            </div>

            {editError && <div className="text-danger small mt-2">{editError}</div>}
          </div>

          <div className="ut-modal-footer">
            <CButton color="secondary" variant="outline" onClick={closeEdit} disabled={saving}>
              {Language.cancel || 'Cancel'}
            </CButton>
            <CButton color="primary" onClick={submitEdit} disabled={saving}>
              {saving ? (
                <>
                  <CSpinner size="sm" className="me-2" />
                  {Language.saving || 'Saving…'}
                </>
              ) : (
                Language.saveChanges || 'Save'
              )}
            </CButton>
          </div>
        </CModal>

        {/* ── Confirm delete ─────────────────────────────── */}
        <CModal
          visible={!!confirmTarget}
          onClose={() => setConfirmTarget(null)}
          backdrop="static"
          className="ut-modal"
        >
          <div className="ut-confirm-body">
            <div className="ut-confirm-icon">
              <CIcon icon={cilTrash} />
            </div>
            <div className="ut-confirm-title">{Language.deleteUser || 'Delete waiter'}</div>
            <div className="ut-confirm-text">
              {Language.deleteUserConfirm?.replace('{name}', confirmTarget?.fullName || '') ||
                `Delete ${confirmTarget?.fullName || 'this waiter'}? They won't be able to log in anymore.`}
            </div>
          </div>
          <div className="ut-modal-footer">
            <CButton
              color="secondary"
              variant="outline"
              onClick={() => setConfirmTarget(null)}
              disabled={deleting}
            >
              {Language.cancel || 'Cancel'}
            </CButton>
            <CButton color="danger" onClick={confirmDelete} disabled={deleting}>
              {deleting ? (
                <>
                  <CSpinner size="sm" className="me-2" />
                  {Language.deleting || 'Deleting…'}
                </>
              ) : (
                <>
                  <CIcon icon={cilTrash} className="me-2" />
                  {Language.delete || 'Delete'}
                </>
              )}
            </CButton>
          </div>
        </CModal>
      </div>
    </>
  )
}

export default UsersTable
