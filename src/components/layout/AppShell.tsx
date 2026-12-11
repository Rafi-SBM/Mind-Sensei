'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ENGINE_INFO } from '@/lib/constants';
import { Icon, IconMenu, IconClose } from '@/components/icons';
import { SenseiMark } from '@/components/visuals/DisciplineArt';
import { useXP } from '@/hooks/useStorage';
import { getRank } from '@/domain/gamification/ranks';

const NAV_ITEMS = [
    { href: '/dashboard', label: 'Overview', icon: 'dashboard' },
    { href: '/train', label: 'Training studio', icon: 'target' },
    ...(['focus', 'memory', 'reaction', 'logic'] as const).map(engine => ({ href: `/train/${engine}`, label: ENGINE_INFO[engine].label, icon: engine })),
    { href: '/settings', label: 'Settings & data', icon: 'settings' },
];
const PRIMARY_NAV = [NAV_ITEMS[0], NAV_ITEMS[1], NAV_ITEMS[6]];
export default function AppShell({ children }: { children: React.ReactNode }) {
    const pathname = usePathname();
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const menuRef = useRef<HTMLButtonElement>(null);
    const sidebarRef = useRef<HTMLElement>(null);
    const { xp } = useXP();
    useEffect(() => {
        if (!sidebarOpen) return;
        const before = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        sidebarRef.current?.querySelector<HTMLElement>('a')?.focus();
        const resize = () => { if (window.innerWidth > 800) setSidebarOpen(false); };
        const key = (event: KeyboardEvent) => {
            if (event.key === 'Escape') { setSidebarOpen(false); menuRef.current?.focus(); }
            if (event.key === 'Tab') {
                const items = sidebarRef.current?.querySelectorAll<HTMLElement>('a, button');
                if (!items?.length) return;
                if (event.shiftKey && document.activeElement === items[0]) { event.preventDefault(); items[items.length - 1].focus(); }
                else if (!event.shiftKey && document.activeElement === items[items.length - 1]) { event.preventDefault(); items[0].focus(); }
            }
        };
        window.addEventListener('keydown', key);
        window.addEventListener('resize', resize);
        return () => { document.body.style.overflow = before; window.removeEventListener('keydown', key); window.removeEventListener('resize', resize); };
    }, [sidebarOpen]);
    if (pathname === '/') return <main id="main-content">{children}</main>;
    const isActive = (href: string) => pathname === href || (href === '/train' && pathname.startsWith('/train/'));
    return <div className="app-shell">
        <header className="app-topbar"><Link href="/" className="brand-lockup app-brand"><SenseiMark /><span>mind sensei<span className="brand-dot">.</span></span></Link><nav className="desktop-nav" aria-label="Main navigation">{PRIMARY_NAV.map(item => <Link href={item.href} key={item.href} className={isActive(item.href) ? 'active' : ''} aria-current={isActive(item.href) ? 'page' : undefined}><Icon name={item.icon} size={15} />{item.label}</Link>)}</nav><div className="topbar-right"><span className="topbar-private"><span className="status-dot" /> Local & private</span><div className="topbar-level" aria-label={`Level ${xp.level}, ${getRank(xp.level).displayName}`}><span>{xp.level}</span><div><strong>{getRank(xp.level).displayName}</strong><small>{xp.totalXp.toLocaleString()} XP earned</small></div></div><button ref={menuRef} className="mobile-menu-btn btn-icon btn-ghost" onClick={() => setSidebarOpen(!sidebarOpen)} aria-label="Open navigation" aria-expanded={sidebarOpen} aria-controls="app-sidebar"><IconMenu size={21} /></button></div></header>
        <aside ref={sidebarRef} id="app-sidebar" inert={!sidebarOpen} aria-hidden={!sidebarOpen} className={`sidebar ${sidebarOpen ? 'sidebar-open' : ''}`} aria-label="App navigation">
            <div className="sidebar-header"><Link href="/" className="sidebar-logo brand-lockup" onClick={() => setSidebarOpen(false)}><SenseiMark /><span>mind sensei<span className="brand-dot">.</span></span></Link><button className="sidebar-close btn btn-ghost btn-sm" aria-label="Close navigation" onClick={() => { setSidebarOpen(false); menuRef.current?.focus(); }}><IconClose size={20} /></button></div>
            <p className="drawer-eyebrow">YOUR DAILY MENTAL PRACTICE</p><nav className="sidebar-nav">{NAV_ITEMS.map(item => <Link key={item.href} href={item.href} className={`nav-item ${pathname === item.href ? 'nav-item-active' : ''} ${['focus','memory','reaction','logic'].includes(item.icon) ? 'nav-engine' : ''}`} onClick={() => setSidebarOpen(false)} aria-current={pathname === item.href ? 'page' : undefined}><span className="nav-icon"><Icon name={item.icon} size={18} /></span><span className="nav-label">{item.label}</span></Link>)}</nav>
            <div className="sidebar-bottom"><div className="sidebar-level"><span className="level-orb">{xp.level}</span><div><strong>{getRank(xp.level).displayName}</strong><span>{xp.totalXp.toLocaleString()} total XP</span></div></div><div className="progress-bar"><div className="progress-fill" style={{ width: `${xp.currentLevelXp / (xp.currentLevelXp + xp.xpToNextLevel) * 100}%` }} /></div><p><Icon name="shield" size={13} /> Your practice. Your device. Your data.</p></div>
        </aside>
        {sidebarOpen && <button className="sidebar-overlay" aria-label="Close navigation overlay" onClick={() => setSidebarOpen(false)} tabIndex={-1} />}
        <main className="main-content" id="main-content">{children}</main><footer className="app-footer"><span>ONE MOMENT AT A TIME.</span><span>mind sensei · a daily practice, entirely yours.</span><Icon name="shield" size={13} /></footer>
    </div>;
}
