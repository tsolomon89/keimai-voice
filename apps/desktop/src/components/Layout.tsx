
import { Link, Outlet, useLocation } from 'react-router-dom';
import { Mic2, Library, Layers, Settings, Plus } from 'lucide-react';
import { EngineStatusBadge } from './EngineStatusBadge';

export const Layout = () => {
    const location = useLocation();
    
    const navItems = [
        { path: '/', icon: Mic2, label: 'Synthesize' },
        { path: '/voices', icon: Layers, label: 'Voices' }, // Added Voices
        { path: '/voices/new', icon: Plus, label: 'Create' }, // Renamed for clarity, changed icon
        { path: '/library', icon: Library, label: 'Library' },
        { path: '/settings', icon: Settings, label: 'Settings' },
    ];

    return (
        <div className="flex h-screen bg-background text-on-background">
            {/* M3 Navigation Rail: 80dp width, surface-container-low/high */}
            <aside className="w-[80px] flex flex-col items-center py-4 bg-surface-container border-r border-outline-variant gap-3">
                {navItems.map((item) => {
                    const active = location.pathname === item.path || (item.path !== '/' && location.pathname.startsWith(item.path + '/'));
                    return (
                        <Link 
                            key={item.path} 
                            to={item.path} 
                            className="flex flex-col items-center gap-1 group w-full"
                            title={item.label}
                        >
                            {/* Active Indicator: Pill shape around icon */}
                            <div className={`
                                w-14 h-8 rounded-full flex items-center justify-center transition-colors
                                ${active ? 'bg-secondary-container text-on-secondary-container' : 'text-on-surface-variant group-hover:bg-surface-variant/20'}
                            `}>
                                <item.icon size={24} />
                            </div>
                            <span className={`text-[11px] font-medium ${active ? 'text-on-surface' : 'text-on-surface-variant'}`}>
                                {item.label}
                            </span>
                        </Link>
                    );
                })}
                
                <div className="flex-1" />
                
                {/* Engine Status Indicator */}
                <div className="mb-4">
                    <EngineStatusBadge />
                </div>
            </aside>
            <main className="flex-1 overflow-hidden flex flex-col relative">
                 <Outlet />
            </main>
        </div>
    );
};
