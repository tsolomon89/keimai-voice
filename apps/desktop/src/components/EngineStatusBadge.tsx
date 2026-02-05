
import { useEffect, useState } from 'react';
import { Activity, AlertTriangle, CheckCircle2, Loader2 } from 'lucide-react';

export const EngineStatusBadge = () => {
    const [status, setStatus] = useState<'loading' | 'ready' | 'dummy' | 'offline'>('loading');

    useEffect(() => {
        const check = async () => {
            try {
                const res = await fetch('http://127.0.0.1:16543/engine/status');
                const data = await res.json();
                setStatus(data.status); // 'ready', 'dummy', 'loading'
            } catch (e) {
                setStatus('offline');
            }
        };
        
        check();
        const interval = setInterval(check, 5000);
        return () => clearInterval(interval);
    }, []);

    type StatusConfig = { icon: any, color: string, label: string, animate?: boolean };
    const config: Record<string, StatusConfig> = {
        ready: { icon: CheckCircle2, color: 'text-green-400', label: 'Neural' },
        dummy: { icon: AlertTriangle, color: 'text-amber-400', label: 'Fallback' },
        loading: { icon: Loader2, color: 'text-blue-400', label: 'Loading', animate: true },
        offline: { icon: Activity, color: 'text-red-400', label: 'Offline' }
    };

    const { icon: Icon, color, label, animate } = config[status] || config.offline;

    return (
        <div className="flex flex-col items-center gap-1 group cursor-help" title={`Engine Status: ${status}`}>
            <div className={`w-8 h-8 rounded-full bg-surface-variant/30 flex items-center justify-center ${color}`}>
                <Icon size={16} className={animate ? 'animate-spin' : ''} />
            </div>
            <span className="text-[10px] uppercase font-bold text-on-surface-variant/70 tracking-wider">
                {label}
            </span>
        </div>
    );
};
