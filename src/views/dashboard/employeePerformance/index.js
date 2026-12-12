import React from 'react'
import { useSelector } from 'react-redux'
import { cilPeople } from '@coreui/icons'
import translations from '../../../app/Language'
import DashboardSectionHeader from '../../../components/DashboardSectionHeader'
import RevenueByClient from './RevenuePerWaiter'
import RevenueByWaiterAndPeriod from './RevenueByWaiterAndPeriod'
import DailyRevenuePerWaiter from './DailyRevenuePerWaiter'
import PreppedVsDelivered from './PreppedVsDelivered'
import HandoffTimeChart from './HandoffTimeChart'

const EmployeePerformance = () => {
  const t = useSelector((state) => state.language)
  const Language = translations[t] || {}

  return (
    <>
      <DashboardSectionHeader
        icon={cilPeople}
        accent="#2e7f8c"
        title={Language.navStaffInsights || Language.EmployeePerformance || 'Staff insights'}
        subtitle={Language.employeeHubDesc}
      />
      <PreppedVsDelivered />
      <HandoffTimeChart />
      <RevenueByWaiterAndPeriod />
      <DailyRevenuePerWaiter />
      <RevenueByClient />
    </>
  )
}

export default EmployeePerformance
