
import React, { useState } from 'react';
import { MarketInsight, LogType } from '../types';
import { generateConsolidatedReport } from '../services/geminiService';
import { PieChart, Pie, Cell, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Legend } from 'recharts';
import { FileText, Loader2, Filter, TrendingUp, Ship, Scale, Users, Layers, Download, Printer, Search, Calendar, X, Building2, Database } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { ScannerCard } from './ScannerCard';

interface AnalyticsDashboardProps {
  insights: MarketInsight[];
}

export const AnalyticsDashboard: React.FC<AnalyticsDashboardProps> = ({ insights }) => {
  const [report, setReport] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  
  // Advanced Filters State
  const [selectedTypes, setSelectedTypes] = useState<Set<LogType>>(new Set());
  const [searchQuery, setSearchQuery] = useState('');
  const [dateRange, setDateRange] = useState<{start: string, end: string}>({start: '', end: ''});
  
  // Company Specific Filter State
  const [companyFilter, setCompanyFilter] = useState('');
  const [companyExcludeMode, setCompanyExcludeMode] = useState(false);

  const toggleType = (type: LogType) => {
    const next = new Set(selectedTypes);
    if (next.has(type)) {
        next.delete(type);
    } else {
        next.add(type);
    }
    setSelectedTypes(next);
  };

  const clearFilters = () => {
    setSelectedTypes(new Set());
    setDateRange({start: '', end: ''});
    setSearchQuery('');
    setCompanyFilter('');
    setCompanyExcludeMode(false);
  };

  const filteredInsights = insights.filter(i => {
    // Type Filter
    if (selectedTypes.size > 0 && !selectedTypes.has(i.type)) {
        return false;
    }

    // Date Filter
    const itemDate = new Date(i.timestamp);
    if (dateRange.start) {
        const [y, m, d] = dateRange.start.split('-').map(Number);
        const startDate = new Date(y, m-1, d, 0, 0, 0); // Local start of day
        if (itemDate < startDate) return false;
    }
    if (dateRange.end) {
        const [y, m, d] = dateRange.end.split('-').map(Number);
        const endDate = new Date(y, m-1, d, 23, 59, 59, 999); // Local end of day
        if (itemDate > endDate) return false;
    }

    // Search Filter
    const searchLower = searchQuery.toLowerCase();
    if (searchQuery && !i.query.toLowerCase().includes(searchLower) && !i.summary.toLowerCase().includes(searchLower)) {
        return false;
    }

    // Company Filter
    if (companyFilter) {
        const content = (i.query + ' ' + i.summary).toLowerCase();
        const filter = companyFilter.toLowerCase();
        const matches = content.includes(filter);
        
        if (companyExcludeMode) {
             // Exclude: Hide COMPANY_PROFILEs that match. Show everything else.
             if (i.type === LogType.COMPANY_PROFILE && matches) return false;
        } else {
             // Include: Show ONLY COMPANY_PROFILEs that match. Hide everything else.
             if (i.type !== LogType.COMPANY_PROFILE) return false;
             if (!matches) return false;
        }
    }

    return true;
  });

  const handleGenerateReport = async () => {
    setIsGenerating(true);
    const result = await generateConsolidatedReport(filteredInsights);
    setReport(result);
    setIsGenerating(false);
  };

  const handleExportCSV = () => {
    if (filteredInsights.length === 0) return;

    const headers = ['Timestamp', 'Type', 'Priority', 'Query', 'Summary', 'Source URL'];
    
    const rows = filteredInsights.map(insight => {
        const timestamp = new Date(insight.timestamp).toISOString();
        const type = insight.type;
        const priority = insight.priority;
        // Escape quotes by doubling them, wrap fields in quotes
        const query = `"${insight.query.replace(/"/g, '""')}"`;
        const summary = `"${insight.summary.replace(/"/g, '""').replace(/(\r\n|\n|\r)/g, " ")}"`;
        const sourceUrl = insight.sources.length > 0 ? `"${insight.sources[0].url}"` : '""';
        
        return [timestamp, type, priority, query, summary, sourceUrl].join(',');
    });

    const csvContent = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `agriscout_export_${new Date().toISOString().slice(0,10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handlePrintReport = () => {
    const content = document.getElementById('report-markdown-container');
    if (!content) return;

    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    const html = `
      <!DOCTYPE html>
      <html>
        <head>
          <title>Market Survey Report</title>
          <style>
            body { font-family: system-ui, -apple-system, sans-serif; line-height: 1.6; color: #1a202c; max-width: 800px; margin: 0 auto; padding: 40px; }
            h1, h2, h3, h4 { color: #0f172a; font-weight: 700; margin-top: 1.5em; margin-bottom: 0.5em; }
            h1 { font-size: 2rem; border-bottom: 2px solid #e2e8f0; padding-bottom: 0.5rem; }
            h2 { font-size: 1.5rem; }
            p { margin-bottom: 1rem; }
            ul, ol { margin-bottom: 1rem; padding-left: 1.5rem; }
            li { margin-bottom: 0.5rem; }
            strong { color: #334155; }
            .header-info { margin-bottom: 2rem; padding-bottom: 1rem; border-bottom: 1px solid #e2e8f0; color: #64748b; font-size: 0.875rem; display: flex; justify-content: space-between; }
            @media print {
                body { padding: 0; }
                .no-print { display: none; }
            }
          </style>
        </head>
        <body>
          <div class="header-info">
            <div><strong>AgriScout Global</strong> - Market Intelligence Report</div>
            <div>${new Date().toLocaleString()}</div>
          </div>
          <div class="report-body">
            ${content.innerHTML}
          </div>
          <script>
            // Wait for styles to load then print
            setTimeout(() => {
                window.print();
                // Optional: window.close();
            }, 500);
          </script>
        </body>
      </html>
    `;

    printWindow.document.write(html);
    printWindow.document.close();
  };

  // Analytics Data Prep
  const typeDistribution = [
    { name: 'Price', value: filteredInsights.filter(i => i.type === LogType.MARKET_PRICE).length, color: '#34d399' }, // Emerald
    { name: 'Logistics', value: filteredInsights.filter(i => i.type === LogType.LOGISTICS).length, color: '#60a5fa' }, // Blue
    { name: 'Regulation', value: filteredInsights.filter(i => i.type === LogType.REGULATION).length, color: '#fbbf24' }, // Amber
    { name: 'Competitor', value: filteredInsights.filter(i => i.type === LogType.COMPETITOR).length, color: '#a78bfa' }, // Purple
    { name: 'Company', value: filteredInsights.filter(i => i.type === LogType.COMPANY_PROFILE).length, color: '#f97316' }, // Orange
    { name: 'Data', value: filteredInsights.filter(i => i.type === LogType.DATA_PROVIDER).length, color: '#22d3ee' }, // Cyan
  ].filter(d => d.value > 0);

  // Mock activity over time (grouping by minute for demo)
  const activityData = filteredInsights.reduce((acc: any[], curr) => {
     const time = new Date(curr.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
     const existing = acc.find(a => a.time === time);
     if (existing) {
        existing.count += 1;
     } else {
        acc.push({ time, count: 1 });
     }
     return acc;
  }, []).slice(-10); // Last 10 data points

  const typeFilters = [
    { id: LogType.MARKET_PRICE, label: 'Market Price', icon: TrendingUp, color: 'emerald' },
    { id: LogType.LOGISTICS, label: 'Logistics', icon: Ship, color: 'blue' },
    { id: LogType.REGULATION, label: 'Regulation', icon: Scale, color: 'amber' },
    { id: LogType.COMPETITOR, label: 'Competitor', icon: Users, color: 'purple' },
    { id: LogType.COMPANY_PROFILE, label: 'Companies', icon: Building2, color: 'orange' },
    { id: LogType.DATA_PROVIDER, label: 'Data Providers', icon: Database, color: 'cyan' },
  ];

  return (
    <div className="p-6 space-y-6 bg-slate-900 min-h-full">
      <div className="flex flex-col xl:flex-row xl:items-start justify-between gap-4">
        <h2 className="text-2xl font-bold text-white flex items-center gap-2 whitespace-nowrap">
            <FileText className="w-6 h-6 text-emerald-400" />
            Intelligence Analytics
        </h2>
        
        <div className="flex flex-col gap-3 w-full xl:w-auto">
            {/* Top Row: Search & Export */}
            <div className="flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1 sm:w-64">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                    <input 
                        type="text" 
                        placeholder="Search insights..." 
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="pl-9 pr-4 py-2 bg-slate-800/50 border border-slate-700 rounded-lg text-sm text-slate-200 focus:outline-none focus:border-emerald-500 w-full transition-colors"
                    />
                </div>
                 <button 
                    onClick={handleExportCSV}
                    disabled={filteredInsights.length === 0}
                    className="flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-300 text-sm transition-all disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
                    title="Export Data to CSV"
                >
                    <Download className="w-4 h-4" />
                    <span className="hidden lg:inline">Export CSV</span>
                </button>
            </div>

            {/* Bottom Row: Advanced Filters */}
            <div className="flex flex-wrap items-center gap-2 bg-slate-800/30 p-2 rounded-lg border border-slate-700/50">
                 <div className="flex items-center gap-2 pr-2 border-r border-slate-700">
                    <Filter className="w-4 h-4 text-slate-500" />
                    <span className="text-xs font-bold text-slate-400 uppercase">Filters</span>
                 </div>

                 {/* Date Inputs */}
                 <div className="flex items-center gap-1 bg-slate-900/50 rounded px-2 py-1 border border-slate-700/50">
                    <Calendar className="w-3 h-3 text-slate-500" />
                    <input 
                        type="date" 
                        value={dateRange.start}
                        onChange={(e) => setDateRange(prev => ({...prev, start: e.target.value}))}
                        className="bg-transparent text-xs text-slate-300 focus:outline-none w-24 cursor-pointer"
                        placeholder="Start"
                    />
                    <span className="text-slate-600">-</span>
                    <input 
                        type="date" 
                        value={dateRange.end}
                        onChange={(e) => setDateRange(prev => ({...prev, end: e.target.value}))}
                        className="bg-transparent text-xs text-slate-300 focus:outline-none w-24 cursor-pointer"
                        placeholder="End"
                    />
                 </div>

                 {/* Company Specific Filter */}
                 <div className="flex items-center gap-2 bg-slate-900/50 rounded px-2 py-1 border border-slate-700/50">
                    <Building2 className="w-3 h-3 text-slate-500" />
                    <input 
                        type="text" 
                        value={companyFilter}
                        onChange={(e) => setCompanyFilter(e.target.value)}
                        className="bg-transparent text-xs text-slate-300 focus:outline-none w-24 sm:w-32 placeholder:text-slate-600"
                        placeholder="Co. Name/Addr"
                    />
                    {companyFilter && (
                        <button
                            onClick={() => setCompanyExcludeMode(!companyExcludeMode)}
                            className={`text-[10px] px-1.5 py-0.5 rounded border uppercase font-bold transition-colors ${
                                companyExcludeMode 
                                ? 'bg-red-500/20 text-red-400 border-red-500/50' 
                                : 'bg-emerald-500/20 text-emerald-400 border-emerald-500/50'
                            }`}
                            title={companyExcludeMode ? "Exclude these companies" : "Show only these companies"}
                        >
                            {companyExcludeMode ? 'Excl' : 'Incl'}
                        </button>
                    )}
                 </div>

                 {/* Type Toggles */}
                 <div className="flex flex-wrap gap-1">
                     <button
                        onClick={() => setSelectedTypes(new Set())}
                        className={`px-2 py-1 rounded text-xs font-medium transition-all border ${
                            selectedTypes.size === 0 
                            ? 'bg-slate-600 text-white border-slate-500' 
                            : 'bg-slate-800 text-slate-400 border-slate-700 hover:bg-slate-700'
                        }`}
                     >
                        All Types
                     </button>
                     {typeFilters.map(f => {
                        const isActive = selectedTypes.has(f.id);
                        let activeClass = "";
                        if (isActive) {
                            if (f.color === 'emerald') activeClass = "bg-emerald-500/20 text-emerald-300 border-emerald-500/50";
                            else if (f.color === 'blue') activeClass = "bg-blue-500/20 text-blue-300 border-blue-500/50";
                            else if (f.color === 'amber') activeClass = "bg-amber-500/20 text-amber-300 border-amber-500/50";
                            else if (f.color === 'purple') activeClass = "bg-purple-500/20 text-purple-300 border-purple-500/50";
                            else if (f.color === 'orange') activeClass = "bg-orange-500/20 text-orange-300 border-orange-500/50";
                            else if (f.color === 'cyan') activeClass = "bg-cyan-500/20 text-cyan-300 border-cyan-500/50";
                        } else {
                            activeClass = "bg-slate-800 text-slate-400 border-slate-700 hover:bg-slate-700";
                        }

                        return (
                            <button
                                key={f.id}
                                onClick={() => toggleType(f.id as any)}
                                className={`flex items-center gap-1.5 px-2 py-1 rounded text-xs font-medium transition-all border ${activeClass}`}
                            >
                                <f.icon className="w-3 h-3" />
                                {f.label}
                            </button>
                        )
                    })}
                 </div>

                 {/* Clear Button */}
                 {(selectedTypes.size > 0 || dateRange.start || dateRange.end || searchQuery || companyFilter) && (
                     <button 
                        onClick={clearFilters}
                        className="ml-auto p-1 hover:bg-slate-700 rounded text-slate-500 hover:text-slate-300 transition-colors"
                        title="Clear All Filters"
                     >
                        <X className="w-4 h-4" />
                     </button>
                 )}
            </div>
        </div>
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Distribution Chart */}
        <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-6 backdrop-blur-sm">
            <h3 className="text-sm font-bold text-slate-400 uppercase mb-6">Insight Distribution</h3>
            <div className="h-64">
                {filteredInsights.length > 0 ? (
                     <ResponsiveContainer width="100%" height="100%">
                     <PieChart>
                       <Pie
                         data={typeDistribution}
                         cx="50%"
                         cy="50%"
                         innerRadius={60}
                         outerRadius={80}
                         paddingAngle={5}
                         dataKey="value"
                       >
                         {typeDistribution.map((entry, index) => (
                           <Cell key={`cell-${index}`} fill={entry.color} />
                         ))}
                       </Pie>
                       <Tooltip 
                          contentStyle={{ backgroundColor: '#1e293b', borderColor: '#334155', color: '#fff' }}
                          itemStyle={{ color: '#fff' }}
                       />
                       <Legend />
                     </PieChart>
                   </ResponsiveContainer>
                ) : (
                    <div className="h-full flex items-center justify-center text-slate-500">No data matches filter</div>
                )}
            </div>
        </div>

        {/* Activity Chart */}
        <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-6 backdrop-blur-sm">
            <h3 className="text-sm font-bold text-slate-400 uppercase mb-6">Collection Activity</h3>
            <div className="h-64">
                {filteredInsights.length > 0 ? (
                    <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={activityData}>
                        <XAxis dataKey="time" stroke="#64748b" fontSize={12} />
                        <YAxis stroke="#64748b" fontSize={12} />
                        <Tooltip 
                            contentStyle={{ backgroundColor: '#1e293b', borderColor: '#334155', color: '#fff' }}
                            cursor={{fill: '#334155', opacity: 0.4}}
                        />
                        <Bar dataKey="count" fill="#10b981" radius={[4, 4, 0, 0]} />
                    </BarChart>
                    </ResponsiveContainer>
                ) : (
                    <div className="h-full flex items-center justify-center text-slate-500">No data matches filter</div>
                )}
            </div>
        </div>
      </div>
      
      {/* Filtered Data Feed Preview */}
      <div className="space-y-4">
        <h3 className="text-sm font-bold text-slate-400 uppercase flex items-center gap-2">
            <Layers className="w-4 h-4" />
            Recent Feed ({filteredInsights.length})
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 max-h-[400px] overflow-y-auto pr-2 scrollbar-thin scrollbar-thumb-slate-700 scrollbar-track-transparent bg-slate-950/20 p-4 rounded-lg border border-slate-800">
            {filteredInsights.length > 0 ? (
                filteredInsights.slice(0, 9).map(insight => (
                    <div key={insight.id} className="transform scale-95 origin-top-left w-full">
                         <ScannerCard insight={insight} />
                    </div>
                ))
            ) : (
                <div className="col-span-full text-center py-12 text-slate-600">
                    {insights.length > 0 ? 'No insights match your filters.' : 'No insights collected yet.'}
                </div>
            )}
            {filteredInsights.length > 9 && (
                <div className="col-span-full text-center py-4 text-xs text-slate-500 italic">
                    ... and {filteredInsights.length - 9} more items included in report generation
                </div>
            )}
        </div>
      </div>

      {/* Report Generation Section */}
      <div className="bg-slate-800/30 border border-slate-700 rounded-xl overflow-hidden">
        <div className="p-6 border-b border-slate-700 flex flex-col sm:flex-row justify-between items-center bg-slate-800/80 gap-4">
            <div>
                <h3 className="text-lg font-semibold text-white">Market Survey Report</h3>
                <p className="text-sm text-slate-400">Generate analysis based on the <span className="text-emerald-400 font-bold">{filteredInsights.length}</span> filtered insights.</p>
                {(dateRange.start || dateRange.end) && (
                    <p className="text-xs text-slate-500 mt-1">
                        Date Range: {dateRange.start || 'Start'} to {dateRange.end || 'Now'}
                    </p>
                )}
            </div>
            <div className="flex items-center gap-3">
                {report && (
                    <button
                        onClick={handlePrintReport}
                        className="px-4 py-3 rounded-lg font-semibold flex items-center gap-2 bg-slate-700 hover:bg-slate-600 text-slate-200 transition-all"
                        title="Save as PDF"
                    >
                        <Printer className="w-5 h-5" />
                        <span className="hidden sm:inline">Save PDF</span>
                    </button>
                )}
                <button
                    onClick={handleGenerateReport}
                    disabled={isGenerating || filteredInsights.length === 0}
                    className={`px-6 py-3 rounded-lg font-semibold flex items-center gap-2 transition-all
                        ${filteredInsights.length === 0 
                            ? 'bg-slate-700 text-slate-500 cursor-not-allowed' 
                            : 'bg-blue-600 hover:bg-blue-500 text-white shadow-lg shadow-blue-500/20'
                        }
                    `}
                >
                    {isGenerating ? <Loader2 className="w-5 h-5 animate-spin" /> : <FileText className="w-5 h-5" />}
                    {isGenerating ? 'Analysing Data...' : 'Generate Report'}
                </button>
            </div>
        </div>
        
        <div className="p-8 min-h-[300px] bg-slate-900/50">
            {report ? (
                <article id="report-markdown-container" className="prose prose-invert prose-lg max-w-none text-slate-300">
                    <ReactMarkdown>{report}</ReactMarkdown>
                </article>
            ) : (
                <div className="h-full flex flex-col items-center justify-center text-slate-600 py-12">
                    <FileText className="w-16 h-16 mb-4 opacity-20" />
                    <p>Report preview will appear here.</p>
                </div>
            )}
        </div>
      </div>
    </div>
  );
};
