import { NavLink } from 'react-router-dom'
import { t } from '../lib/i18n'
import Icon from './Icon'
import { NAV_TABS as tabs } from './navTabs'

export default function BottomNav() {
  return (
    <nav
      aria-label={t('Navegació principal')}
      className="z-[1100] flex shrink-0 items-end lg:hidden justify-around border-t border-outline-variant/30 bg-surface-container-lowest px-1 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2 shadow-[0_-4px_16px_rgba(27,59,111,0.06)]"
    >
      {tabs.map((tab) => (
        <NavLink
          key={tab.to}
          to={tab.to}
          end={tab.end}
          className={({ isActive }) =>
            `flex min-h-12 min-w-14 flex-1 flex-col items-center justify-end gap-0.5 font-label-sm text-label-sm ${
              isActive ? 'text-primary' : 'text-on-surface-variant'
            }`
          }
        >
          {({ isActive }) => (
            <>
              {tab.center ? (
                <span className="-mt-6 flex h-14 w-14 items-center justify-center rounded-full bg-primary-container text-on-primary shadow-[0_8px_24px_-4px_rgba(211,82,48,0.4)] ring-4 ring-surface-container-lowest">
                  <Icon name={tab.icon} fill />
                </span>
              ) : (
                <Icon name={tab.icon} fill={isActive} />
              )}
              <span>{tab.label}</span>
            </>
          )}
        </NavLink>
      ))}
    </nav>
  )
}
