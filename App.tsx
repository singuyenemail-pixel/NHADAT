
import React, { useState } from 'react';
import { Header } from './components/Header';
import { LiveScanner } from './components/LiveScanner';
import { AnalyticsDashboard } from './components/AnalyticsDashboard';
import { MarketInsight } from './types';
import { LayoutDashboard, Radio } from 'lucide-react';

const App: React.FC = () => {
  const [view, setView] = useState<'scanner' | 'analytics'>('scanner');
  const [insights, setInsights] = useState<MarketInsight[]>([]);

  const handleNewInsight = (insight: MarketInsight) => {
    setInsights(prev => [insight, ...prev]);
  };

  const activeAlerts = insights.filter(i => i.priority === 'high').length;

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 font-sans flex flex-col">
      <Header alertCount={activeAlerts} />
      
      <div className="flex-1 flex overflow-hidden">
        {/* Sidebar Navigation */}
        <aside className="w-16 md:w-64 bg-slate-900 border-r border-slate-800 flex flex-col transition-all duration-300">
            <nav className="p-2 md:p-4 space-y-2">
                <button 
                    onClick={() => setView('scanner')}
                    className={`w-full flex items-center gap-3 px-3 py-3 rounded-lg transition-all ${view === 'scanner' ? 'bg-emerald-500 text-white shadow-lg shadow-emerald-500/20' : 'text-slate-400 hover:bg-slate-800 hover:text-white'}`}
                    title="Live Scanner"
                >
                    <Radio className="w-5 h-5 min-w-[20px]" />
                    <span className="hidden md:block font-medium whitespace-nowrap">Live Scanner</span>
                </button>
                <button 
                    onClick={() => setView('analytics')}
                    className={`w-full flex items-center gap-3 px-3 py-3 rounded-lg transition-all ${view === 'analytics' ? 'bg-emerald-500 text-white shadow-lg shadow-emerald-500/20' : 'text-slate-400 hover:bg-slate-800 hover:text-white'}`}
                    title="Report & Insights"
                >
                    <LayoutDashboard className="w-5 h-5 min-w-[20px]" />
                    <span className="hidden md:block font-medium whitespace-nowrap">Report & Insights</span>
                </button>
            </nav>
            
            <div className="mt-auto p-4 border-t border-slate-800 hidden md:block">
                <div className="bg-slate-800/50 rounded-lg p-3">
                    <h4 className="text-xs font-bold text-slate-500 uppercase mb-1">Collected Data</h4>
                    <p className="text-2xl font-mono text-emerald-400">{insights.length}</p>
                    <p className="text-[10px] text-slate-500">Total Insights</p>
                </div>
            </div>
        </aside>

        {/* Main Content Area */}
        <main className="flex-1 overflow-hidden relative bg-slate-950/30">
            {view === 'scanner' ? (
                <LiveScanner onNewInsight={handleNewInsight} insights={insights} />
            ) : (
                <div className="h-full overflow-y-auto">
                    <AnalyticsDashboard insights={insights} />
                </div>
            )}
        </main>
      </div>
    </div>
  );
};

export default App;
