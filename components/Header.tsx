
import React from 'react';
import { Sprout, Bell } from 'lucide-react';

interface HeaderProps {
  alertCount?: number;
}

export const Header: React.FC<HeaderProps> = ({ alertCount = 0 }) => {
  return (
    <header className="sticky top-0 z-50 w-full border-b border-slate-800 bg-slate-900/90 backdrop-blur supports-[backdrop-filter]:bg-slate-900/60">
      <div className="container mx-auto px-4 h-16 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="bg-emerald-500 p-2 rounded-lg shadow-lg shadow-emerald-500/20">
            <Sprout className="w-5 h-5 text-slate-900" />
          </div>
          <div>
            <h1 className="text-lg font-bold bg-gradient-to-r from-emerald-400 to-cyan-400 bg-clip-text text-transparent">
              AgriScout Global
            </h1>
            <p className="text-[10px] text-slate-400 tracking-wider uppercase">Dry Veg & Agriculture Market Intelligence</p>
          </div>
        </div>
        <div className="flex items-center gap-4 text-sm">
           <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
             <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
              </span>
              System Online
           </div>
           <div className="relative">
             <Bell className={`w-5 h-5 ${alertCount > 0 ? 'text-slate-100' : 'text-slate-500'}`} />
             {alertCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 bg-red-500 text-white text-[10px] font-bold px-1.5 rounded-full border border-slate-900">
                    {alertCount}
                </span>
             )}
           </div>
        </div>
      </div>
    </header>
  );
};
