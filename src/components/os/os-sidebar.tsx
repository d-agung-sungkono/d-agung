'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { ActionIcon, Drawer, Tooltip } from '@mantine/core'
import { type CSSProperties, useState } from 'react'
import {
  IconArticle, IconAffiliate, IconBook2, IconBrain, IconBriefcase,
  IconBuildingStore, IconCalendar, IconChartBar, IconFlask,
  IconHeartbeat, IconHeart, IconHome, IconLogout, IconMenu2,
  IconPackage, IconSettings, IconShare2, IconSpeakerphone, type Icon,
} from '@tabler/icons-react'

import { logoutFromOs } from '@/app/os/actions'
import { futureDomainBrand } from '@/lib/future-domain-brand'

import OsNavPending from './os-nav-pending'
import styles from './os-shell.module.css'

type NavItem = { label: string; href: string; icon: Icon; color?: string; tint?: string; children?: NavItem[] }

const primaryItems: NavItem[] = [
  { label: 'Dashboard', href: '/os', icon: IconHome },
  { label: 'Social Media', href: '/os/socmeds', icon: IconShare2 },
  { label: 'Daily Log', href: '/os/future/my-day', icon: IconCalendar },
]

const domainIcons = [IconBriefcase, IconChartBar, IconBook2, IconSpeakerphone, IconHeartbeat, IconHeart]
const domainModules: Record<string, NavItem[]> = {
  career: [],
  business_wealth: [
    { label: 'Brands', href: '/os/brands', icon: IconBuildingStore },
    { label: 'Affiliate', href: '/os/affiliate', icon: IconAffiliate },
    { label: 'Products', href: '/os/products', icon: IconPackage },
  ],
  knowledge_growth: [
    { label: 'Labs', href: '/os/labs', icon: IconFlask },
    { label: 'Thoughts', href: '/os/thoughts', icon: IconBrain },
  ],
  personal_brand: [
    { label: 'Contents', href: '/os/content', icon: IconArticle },
    { label: 'Content Calendar', href: '/os/today', icon: IconCalendar },
  ],
  health_fitness: [],
  personal_life: [],
}

const domains: NavItem[] = futureDomainBrand.map((domain, index) => ({
  label: domain.name,
  href: `/os/future/streams?domain=${domain.key}`,
  icon: domainIcons[index],
  color: domain.color,
  tint: domain.tint,
  children: domainModules[domain.key],
}))

const systemItems: NavItem[] = [
  { label: 'Settings', href: '/os/settings', icon: IconSettings },
]

function activePath(pathname: string, href: string) {
  const path = href.split('?')[0]
  return pathname === path || (path !== '/os' && path !== '/os/future' && pathname.startsWith(`${path}/`))
}

function NavGroup({ title, items, pathname, onNavigate }: { title?: string; items: NavItem[]; pathname: string; onNavigate?: () => void }) {
  return <div className={styles.sidebarGroup}>
    {title ? <p className={styles.sidebarGroupTitle}>{title}</p> : null}
    {items.map((item) => {
      const NavIcon = item.icon
      const active = item.label === 'Daily Log'
        ? pathname === '/os/future' || pathname.startsWith('/os/future/')
        : item.href.includes('?') ? false : activePath(pathname, item.href)
      return <div className={styles.sidebarEntry} key={item.href} style={item.color ? { '--nav-domain': item.color, '--nav-domain-tint': item.tint } as CSSProperties : undefined}>
        <Link aria-current={active ? 'page' : undefined} className={`${styles.sidebarItem} ${active ? styles.sidebarItemActive : ''} ${item.color ? styles.sidebarDomainItem : ''}`} href={item.href} onClick={onNavigate}>
          <NavIcon aria-hidden="true" size={18} stroke={1.8} />
          <span>{item.label}</span>
          <OsNavPending />
        </Link>
        {item.children?.length ? <div className={styles.sidebarSubitems}>{item.children.map((child) => {
          const ChildIcon = child.icon
          const childActive = activePath(pathname, child.href)
          return <Link aria-current={childActive ? 'page' : undefined} className={`${styles.sidebarSubitem} ${childActive ? styles.sidebarSubitemActive : ''}`} href={child.href} key={child.href} onClick={onNavigate}><ChildIcon aria-hidden="true" size={15} stroke={1.8} />{child.label}</Link>
        })}</div> : null}
      </div>
    })}
  </div>
}

export default function OsSidebar() {
  const pathname = usePathname()
  const [drawerOpen, setDrawerOpen] = useState(false)
  const groups = <>
    <NavGroup items={primaryItems} onNavigate={() => setDrawerOpen(false)} pathname={pathname} />
    <NavGroup items={domains} onNavigate={() => setDrawerOpen(false)} pathname={pathname} title="My Areas" />
    <NavGroup items={systemItems} onNavigate={() => setDrawerOpen(false)} pathname={pathname} title="System" />
  </>

  return <aside className={`${styles.sidebar} ${styles.sidebarStructured}`}>
    <nav aria-label="Agung OS navigation" className={styles.sidebarDesktopNav}>{groups}</nav>
    <div className={styles.sidebarMobileNav}>
      <Link aria-label="Dashboard" className={styles.mobileNavItem} href="/os"><IconHome size={20} stroke={1.8} /><span>Home</span></Link>
      <Link aria-label="Social Media" className={styles.mobileNavItem} href="/os/socmeds"><IconShare2 size={20} stroke={1.8} /><span>Social</span></Link>
      <Link aria-label="Daily Log" className={styles.mobileNavItem} href="/os/future/my-day"><IconCalendar size={20} stroke={1.8} /><span>Daily Log</span></Link>
      <button aria-label="Open navigation" className={styles.mobileNavItem} onClick={() => setDrawerOpen(true)} type="button"><IconMenu2 size={20} stroke={1.8} /><span>Menu</span></button>
    </div>
    <form action={logoutFromOs} className={styles.logoutForm}>
      <Tooltip label="Logout" position="right"><ActionIcon aria-label="Logout" className={styles.logoutButton} title="Logout" type="submit" variant="subtle"><IconLogout size={17} stroke={1.8} /></ActionIcon></Tooltip>
    </form>
    <Drawer onClose={() => setDrawerOpen(false)} opened={drawerOpen} size="min(90vw, 340px)" title="Navigate Agung OS"><nav aria-label="Mobile Agung OS navigation" className={styles.sidebarDrawerNav}>{groups}</nav><form action={logoutFromOs} className={styles.drawerLogout}><button type="submit"><IconLogout size={17} stroke={1.8} />Logout</button></form></Drawer>
  </aside>
}
