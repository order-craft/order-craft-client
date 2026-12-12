import React from 'react'
import { CModal, CModalBody, CButton } from '@coreui/react'
import CIcon from '@coreui/icons-react'
import { cilBellExclamation } from '@coreui/icons'
import { useSelector } from 'react-redux'
import { useSocket } from '../context/SocketContext'
import { useNotificationCenter } from '../context/NotificationCenterContext'
import translations from '../app/Language'
import './GlobalNotification.css'

const GlobalNotification = () => {
  const { isModalOpen, activeTable, handleAnswerCall, handleDismissCall, RequestTypeName } =
    useSocket()
  const { stopRingtone } = useNotificationCenter()
  const t = useSelector((state) => state.language)
  const Language = translations[t] || {}

  const onAnswer = () => {
    stopRingtone()
    handleAnswerCall()
  }

  const onDismiss = () => {
    stopRingtone()
    handleDismissCall()
  }

  return (
    <CModal visible={isModalOpen} alignment="center" className="gn-modal">
      <CModalBody className="gn-body">
        <div className="gn-ring">
          <span className="gn-ring-pulse" />
          <span className="gn-ring-icon">
            <CIcon icon={cilBellExclamation} size="xl" />
          </span>
        </div>
        <div className="gn-title">
          {Language.request || 'Request'} — {Language.table || 'Table'} {activeTable}
        </div>
        <div className="gn-subtitle">
          <strong>{RequestTypeName}</strong>
        </div>
        <div className="gn-actions">
          <CButton color="primary" className="gn-answer" onClick={onAnswer}>
            {Language.answerCall || 'Answer'}
          </CButton>
          <CButton color="secondary" variant="outline" className="gn-dismiss" onClick={onDismiss}>
            {Language.dismissCall || 'Dismiss'}
          </CButton>
        </div>
      </CModalBody>
    </CModal>
  )
}

export default GlobalNotification
