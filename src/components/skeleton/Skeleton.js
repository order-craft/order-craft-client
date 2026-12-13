import React from 'react'
import PropTypes from 'prop-types'
import './Skeleton.css'

// Building blocks for loading states. Each one is aria-hidden; the wrappers
// carry role="status" and a visually hidden label for screen readers.

export const SkeletonBlock = ({ width = '100%', height = 14, radius, className = '', style }) => (
  <span
    className={`oc-skel oc-skel-block ${className}`}
    aria-hidden="true"
    style={{ width, height, borderRadius: radius ?? 8, ...style }}
  />
)

SkeletonBlock.propTypes = {
  width: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
  height: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
  radius: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
  className: PropTypes.string,
  style: PropTypes.object,
}

const Status = ({ label, className, style, children }) => (
  <div className={className} style={style} role="status" aria-busy="true">
    <span className="visually-hidden">{label}</span>
    {children}
  </div>
)

Status.propTypes = {
  label: PropTypes.string,
  className: PropTypes.string,
  style: PropTypes.object,
  children: PropTypes.node,
}

// A list of rows: avatar or icon, two lines of text, a value on the right.
export const SkeletonList = ({ rows = 5, avatar = true, label = 'Loading…' }) => (
  <Status label={label} className="oc-skel-stack">
    {Array.from({ length: rows }, (_, i) => (
      <div className="oc-skel-row" key={i}>
        {avatar && <SkeletonBlock width={40} height={40} radius={10} />}
        <div className="oc-skel-row-lines">
          <SkeletonBlock width={`${55 - (i % 3) * 10}%`} height={14} />
          <SkeletonBlock width={`${35 + (i % 2) * 10}%`} height={11} />
        </div>
        <SkeletonBlock width={64} height={14} />
      </div>
    ))}
  </Status>
)

SkeletonList.propTypes = {
  rows: PropTypes.number,
  avatar: PropTypes.bool,
  label: PropTypes.string,
}

// A grid of cards, e.g. menu sections, categories, tables.
export const SkeletonCards = ({ count = 6, minWidth = 220, media = true, label = 'Loading…' }) => (
  <Status label={label} className="oc-skel-grid" style={{ '--oc-skel-min': `${minWidth}px` }}>
    {Array.from({ length: count }, (_, i) => (
      <div className="oc-skel-card" key={i}>
        {media && <SkeletonBlock height={120} radius={10} />}
        <SkeletonBlock width="70%" height={16} />
        <SkeletonBlock width="45%" height={12} />
      </div>
    ))}
  </Status>
)

SkeletonCards.propTypes = {
  count: PropTypes.number,
  minWidth: PropTypes.number,
  media: PropTypes.bool,
  label: PropTypes.string,
}

// A table with a header row.
export const SkeletonTable = ({ rows = 6, columns = 4, label = 'Loading…' }) => {
  const cols = `2fr ${'1fr '.repeat(Math.max(columns - 1, 0))}`.trim()
  return (
    <Status label={label} className="oc-skel-table" style={{ '--oc-skel-cols': cols }}>
      {Array.from({ length: rows + 1 }, (_, r) => (
        <div className={`oc-skel-table-row ${r === 0 ? 'is-head' : ''}`} key={r}>
          {Array.from({ length: columns }, (_, c) => (
            <SkeletonBlock
              key={c}
              height={r === 0 ? 10 : 14}
              width={c === 0 ? `${60 + ((r * 7) % 30)}%` : '60%'}
            />
          ))}
        </div>
      ))}
    </Status>
  )
}

SkeletonTable.propTypes = {
  rows: PropTypes.number,
  columns: PropTypes.number,
  label: PropTypes.string,
}

// A whole page: title, a row of stat tiles and a content block. Used while a
// route's code is loading and for pages that load everything at once.
export const SkeletonPage = ({ label = 'Loading…' }) => (
  <Status label={label} className="oc-skel-page">
    <div className="oc-skel-stack" style={{ gap: 8 }}>
      <SkeletonBlock width={220} height={22} />
      <SkeletonBlock width={320} height={12} style={{ maxWidth: '80%' }} />
    </div>
    <div className="oc-skel-grid" style={{ '--oc-skel-min': '180px' }}>
      {Array.from({ length: 3 }, (_, i) => (
        <div className="oc-skel-card" key={i}>
          <SkeletonBlock width="40%" height={10} />
          <SkeletonBlock width="60%" height={22} />
        </div>
      ))}
    </div>
    <div className="oc-skel-card">
      <SkeletonBlock height={220} radius={10} />
    </div>
  </Status>
)

SkeletonPage.propTypes = {
  label: PropTypes.string,
}

// A row of KPI tiles: small label over a big number. With `contents`, the
// tiles join the parent's own grid instead of laying out their own.
export const SkeletonStats = ({ count = 4, contents = false, label = 'Loading…' }) => (
  <Status
    label={label}
    className={contents ? undefined : 'oc-skel-grid'}
    style={contents ? { display: 'contents' } : { '--oc-skel-min': '160px', width: '100%' }}
  >
    {Array.from({ length: count }, (_, i) => (
      <div className="oc-skel-card" key={i}>
        <SkeletonBlock width="45%" height={10} />
        <SkeletonBlock width="65%" height={22} />
      </div>
    ))}
  </Status>
)

SkeletonStats.propTypes = {
  count: PropTypes.number,
  contents: PropTypes.bool,
  label: PropTypes.string,
}
