import React from 'react'
import { useSelector } from 'react-redux'
import { cilListRich } from '@coreui/icons'
import translations from '../../../app/Language'
import DashboardSectionHeader from '../../../components/DashboardSectionHeader'
import OrderKpiStrip from './OrderKpiStrip'
import ExceptionsPanel from './ExceptionsPanel'
import StaffOnDuty from './StaffOnDuty'
import AverageProcessingTime from './AverageProcessingTime'
import AverageOrderValue from './AverageOrderValue'
import RevenuePerTable from './RevenuePerTable'

const OrderManagement = () => {
  const t = useSelector((state) => state.language)
  const Language = translations[t] || {}

  return (
    <>
      <DashboardSectionHeader
        icon={cilListRich}
        accent="#2a55c9"
        title={Language.navOrderInsights || Language.orderManagement || 'Order insights'}
        subtitle={Language.orderHubDesc}
      />
      <OrderKpiStrip />
      <ExceptionsPanel />
      <StaffOnDuty />
      <RevenuePerTable />
      <AverageProcessingTime />
      <AverageOrderValue />
    </>
  )
}

export default OrderManagement
