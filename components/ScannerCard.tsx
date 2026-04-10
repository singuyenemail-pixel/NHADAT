
import React from 'react';
import { MarketInsight, LogType } from '../types';
import { ExternalLink, TrendingUp, Ship, Scale, Users, FileText, AlertTriangle, Building2, Database } from 'lucide-react';
import ReactMarkdown from 'react-markdown';

interface ScannerCardProps {
  insight: MarketInsight;
}

const getTypeIcon = (type: LogType) => {
  switch (type) {
    case LogType.MARKET_PRICE: return <TrendingUp className="w-4 h-4" />;
    case LogType.LOGISTICS: return <Ship className="w-4 h-4" />;
    case LogType.REGULATION: return <Scale className="w-4 h-4" />;
    case LogType.COMPETITOR: return <Users className="w-4 h-4" />;
    case LogType.COMPANY_PROFILE: return <Building2 className="w-4 h-4" />;
    case LogType.DATA_PROVIDER: return <Database className="w-4 h-4" />;
    default: return <FileText className="w-4 h-4" />;
  }
};

export const ScannerCard: React.FC<ScannerCardProps> = ({ insight }) => {
  const isAlert = insight.priority === 'high';

  const getBorderColor = () => {
    if (isAlert) return 'border-red-500/60 bg-red-900/10 shadow-[0_0_15px_rgba(239,68,68,0.15)]';
    
    switch (insight.type) {
      case LogType.MARKET_PRICE: return 'border-emerald-500/20 bg-emerald-500/5';
      case LogType.LOGISTICS: return 'border-blue-500/20 bg-blue-500/5';
      case LogType.REGULATION: return 'border-amber-500/20 bg-amber-500/5';
      case LogType.COMPETITOR: return 'border-purple-500/20 bg-purple-500/5';
      case LogType.COMPANY_PROFILE: return 'border-orange-500/20 bg-orange-500/5';
      case LogType.DATA_PROVIDER: return 'border-cyan-500/20 bg-cyan-500/5';
      default: return 'border-slate-700 bg-slate-800/50';
    }
  };

  const getIconColor = () => {
      if (isAlert) return 'text-red-400';
      switch(insight.type) {
          case LogType.MARKET_PRICE: return 'text-emerald-400';
          case LogType.LOGISTICS: return 'text-blue-400';
          case LogType.REGULATION: return 'text-amber-400';
          case LogType.COMPETITOR: return 'text-purple-400';
          case LogType.COMPANY_PROFILE: return 'text-orange-400';
          case LogType.DATA_PROVIDER: return 'text-cyan-400';
          default: return 'text-slate-400';
      }
  }

  return (
    <div className={`p-4 rounded-lg border backdrop-blur-sm mb-4 transition-all duration-300 ${getBorderColor()} border-opacity-50`}>
      {isAlert && (
        <div className="flex items-center gap-2 mb-3 pb-2 border-b border-red-500/20">
            <AlertTriangle className="w-4 h-4 text-red-500 animate-pulse" />
            <span className="text-xs font-bold text-red-400 tracking-wider uppercase">Critical Market Alert</span>
            {insight.alertReason && (
                <span className="text-xs text-red-300/80 ml-auto font-mono">{insight.alertReason}</span>
            )}
        </div>
      )}
      
      <div className="flex justify-between items-start mb-2">
        <div className="flex items-center gap-2">
            <span className={`p-1.5 rounded-md bg-slate-900/50 border border-slate-700 ${getIconColor()}`}>
                {getTypeIcon(insight.type)}
            </span>
            <div>
                <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400">{insight.type.replace('_', ' ')}</h4>
                <p className="text-xs text-slate-500">{new Date(insight.timestamp).toLocaleTimeString()}</p>
            </div>
        </div>
        <div className="px-2 py-1 bg-slate-900/80 rounded text-[10px] text-slate-400 border border-slate-800 max-w-[120px] md:max-w-none truncate">
            {insight.query}
        </div>
      </div>
      
      <div className="prose prose-invert prose-sm max-w-none text-slate-300 leading-relaxed">
        <ReactMarkdown>{insight.summary}</ReactMarkdown>
      </div>

      {insight.sources.length > 0 && (
        <div className="mt-4 pt-3 border-t border-slate-700/50 flex flex-wrap gap-2">
          {insight.sources.map((source, idx) => (
            <a 
              key={idx} 
              href={source.url} 
              target="_blank" 
              rel="noopener noreferrer"
              className="flex items-center gap-1 text-xs text-blue-400 hover:text-blue-300 bg-blue-900/20 px-2 py-1 rounded border border-blue-900/50 transition-colors"
            >
              <ExternalLink className="w-3 h-3" />
              <span className="max-w-[150px] truncate">{source.title}</span>
            </a>
          ))}
        </div>
      )}
    </div>
  );
};
