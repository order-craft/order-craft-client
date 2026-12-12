import { useState, useCallback } from 'react'
import { CSpinner } from '@coreui/react'
import CIcon from '@coreui/icons-react'
import { cilHome, cilLayers, cilList, cilRestaurant } from '@coreui/icons'
import DashboardSectionHeader from '../../../components/DashboardSectionHeader'
import RecipesTab from './RecipesTab'
import RawMaterialsTab from './RawMaterialsTab'
import InventoryTab from './InventoryTab'
import { BaseUrl } from '../../../helpers/BaseUrl'
import { GetToken } from '../../../helpers/GetToken'
import { useSelector } from 'react-redux'
import translations from '../../../app/Language'
import axios from 'axios'
import './StockInventory.css'
import { useToast } from '../../../components/toast/ToastProvider'
const StockInventory = () => {
  const t = useSelector((state) => state.language)
  const Language = translations[t]
  const [activeTab, setActiveTab] = useState('raw-materials')
  const [loading, setLoading] = useState(false)
  const token = GetToken()

  // Live tab counts, reported by each child tab
  const [counts, setCounts] = useState({
    'raw-materials': null,
    inventory: null,
    recipes: null,
  })
  const reportCount = useCallback((key, n) => {
    setCounts((prev) => (prev[key] === n ? prev : { ...prev, [key]: n }))
  }, [])

  // Shared toast provider
  const { showToast } = useToast()
  const showAlert = useCallback(
    (msg, color = 'success') => {
      showToast(msg, color)
    },
    [showToast],
  )

  // Stable — depends only on token and showAlert, both stable
  const apiCall = useCallback(
    async (endpoint, method = 'GET', data = null, headers = {}) => {
      try {
        setLoading(true)
        const config = {
          method,
          url: `${BaseUrl}${endpoint}`,
          headers: { Authorization: `Bearer ${token}`, ...headers },
        }
        if (data) config.data = data
        const response = await axios(config)
        return response.data
      } catch (error) {
        showAlert(error.response?.data?.error || error.message, 'danger')
        throw error
      } finally {
        setLoading(false)
      }
    },
    [token, showAlert],
  )
  const reportRawCount = useCallback((n) => reportCount('raw-materials', n), [reportCount])
  const reportInventoryCount = useCallback((n) => reportCount('inventory', n), [reportCount])
  const reportRecipeCount = useCallback((n) => reportCount('recipes', n), [reportCount])

  const tabs = [
    { key: 'raw-materials', title: Language.rawMaterials || 'Raw Materials', icon: cilHome },
    { key: 'inventory', title: Language.inventory || 'Inventory', icon: cilList },
    { key: 'recipes', title: Language.recipes || 'Recipes', icon: cilRestaurant },
  ]

  return (
    <div className="oc-stack">
      <DashboardSectionHeader
        icon={cilLayers}
        accent="#1a5a44"
        title={Language.navInventory || Language.stockInventory || 'Inventory'}
        subtitle={
          Language.manageInventorySubtitle ||
          'Manage your raw materials, track stock, and build recipes.'
        }
      />
      <div className="oc-toolbar">
        <div className="oc-seg si-switch" role="tablist" aria-label={Language.stockInventory}>
          {tabs.map(({ key, title, icon }) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={activeTab === key}
              className={activeTab === key ? 'is-active' : ''}
              onClick={() => setActiveTab(key)}
            >
              <CIcon icon={icon} width={15} />
              {title}
              {counts[key] != null && <span className="oc-seg-count">{counts[key]}</span>}
            </button>
          ))}
        </div>
        {loading && <CSpinner color="primary" size="sm" />}
      </div>

      {activeTab === 'raw-materials' && (
        <div className="oc-panel si-tab-panel">
          <RawMaterialsTab
            activeTab={activeTab}
            apiCall={apiCall}
            showAlert={showAlert}
            reportCount={reportRawCount}
          />
        </div>
      )}
      {activeTab === 'inventory' && (
        <InventoryTab
          activeTab={activeTab}
          apiCall={apiCall}
          showAlert={showAlert}
          reportCount={reportInventoryCount}
        />
      )}
      {activeTab === 'recipes' && (
        <div className="oc-panel si-tab-panel">
          <RecipesTab
            activeTab={activeTab}
            apiCall={apiCall}
            showAlert={showAlert}
            reportCount={reportRecipeCount}
          />
        </div>
      )}
    </div>
  )
}

export default StockInventory
