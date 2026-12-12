import React from 'react'
import { useSelector } from 'react-redux'
import { cilDescription } from '@coreui/icons'
import translations from '../../../app/Language'
import DashboardSectionHeader from '../../../components/DashboardSectionHeader'
import BillForCurrentUser from './BillForCurrentUser'
import TransactionsCards from './TransactionsTimeline'

const Bill = () => {
  const t = useSelector((state) => state.language)
  const Language = translations[t] || {}

  return (
    <>
      <DashboardSectionHeader
        icon={cilDescription}
        accent="#b47a00"
        title={Language.navBilling || Language.bills || 'Billing'}
        subtitle={Language.blBillingDesc || Language.billsHubDesc}
      />
      <BillForCurrentUser />
      <TransactionsCards />
    </>
  )
}

export default Bill
