
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { MarketInsight, LogType, SearchConfig } from '../types';
import { performMarketSearch } from '../services/geminiService';
import { ScannerCard } from './ScannerCard';
import { Play, Pause, RefreshCw, Settings, Volume2, VolumeX, Lock } from 'lucide-react';

interface LiveScannerProps {
  onNewInsight: (insight: MarketInsight) => void;
  insights: MarketInsight[];
}

// Expanded list for Dry Veg & Agriculture + Fresh Vegetables
const DEFAULT_PRODUCTS = [
    // Dry/Dehydrated
    "Dehydrated Garlic Flakes", "Dehydrated Onion Chopped", "Dried Red Chillies", 
    "Black Pepper", "Turmeric Powder", "Dehydrated Carrots", "Dried Ginger Slices",
    "Cassia/Cinnamon", "Cashew Nuts", "Desiccated Coconut",
    // Fresh Vegetables
    "Fresh Red Onions", "Fresh Garlic Bulbs", "Washed Potatoes", "Fresh Ginger", 
    "Fresh Carrots", "Green Cabbage", "Broccoli", "Cauliflower", "Fresh Okra", 
    "Tomatoes", "Bell Peppers", "Sweet Corn"
];
const DEFAULT_REGIONS = ["Europe", "USA", "Vietnam", "India", "China", "Brazil", "Middle East", "ASEAN"];

export const LiveScanner: React.FC<LiveScannerProps> = ({ onNewInsight, insights }) => {
  const [isRunning, setIsRunning] = useState(false);
  
  // Load config from localStorage or use defaults
  const [scanInterval, setScanInterval] = useState<number>(() => {
    const saved = localStorage.getItem('agriscout_interval');
    return saved ? parseInt(saved, 10) : 30;
  });
  
  const [products, setProducts] = useState<string>(() => {
    return localStorage.getItem('agriscout_products') || DEFAULT_PRODUCTS.join(", ");
  });
  
  const [regions, setRegions] = useState<string>(() => {
    return localStorage.getItem('agriscout_regions') || DEFAULT_REGIONS.join(", ");
  });

  const [currentAction, setCurrentAction] = useState<string>("Idle");
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [wakeLockSentinel, setWakeLockSentinel] = useState<any>(null);
  
  // Refs
  const isRunningRef = useRef(isRunning);
  const productsRef = useRef(products);
  const regionsRef = useRef(regions);
  const soundEnabledRef = useRef(soundEnabled);
  
  // Persist config to localStorage
  useEffect(() => {
    localStorage.setItem('agriscout_products', products);
    localStorage.setItem('agriscout_regions', regions);
    localStorage.setItem('agriscout_interval', scanInterval.toString());
  }, [products, regions, scanInterval]);

  useEffect(() => {
    isRunningRef.current = isRunning;
    productsRef.current = products;
    regionsRef.current = regions;
    soundEnabledRef.current = soundEnabled;
  }, [isRunning, products, regions, soundEnabled]);

  // Wake Lock Logic
  useEffect(() => {
    const requestWakeLock = async () => {
      if (isRunning && 'wakeLock' in navigator) {
        try {
          const sentinel = await (navigator as any).wakeLock.request('screen');
          setWakeLockSentinel(sentinel);
        } catch (err) {
          console.log('Wake Lock rejected:', err);
        }
      } else if (!isRunning && wakeLockSentinel) {
        wakeLockSentinel.release();
        setWakeLockSentinel(null);
      }
    };
    requestWakeLock();
    return () => {
      if (wakeLockSentinel) wakeLockSentinel.release();
    };
  }, [isRunning]);

  const playAlertSound = () => {
    if (!soundEnabledRef.current) return;
    const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();
    
    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(440, audioContext.currentTime); // A4
    oscillator.frequency.exponentialRampToValueAtTime(880, audioContext.currentTime + 0.1); // A5
    
    gainNode.gain.setValueAtTime(0.1, audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5);
    
    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);
    oscillator.start();
    oscillator.stop(audioContext.currentTime + 0.5);
  };

  const generateNextQuery = useCallback(() => {
    const prodList = productsRef.current.split(',').map(p => p.trim()).filter(p => p);
    const regList = regionsRef.current.split(',').map(r => r.trim()).filter(r => r);
    
    if (prodList.length === 0 || regList.length === 0) return null;

    const randomProduct = prodList[Math.floor(Math.random() * prodList.length)];
    const randomRegion = regList[Math.floor(Math.random() * regList.length)];
    
    const topics = [
      { type: LogType.MARKET_PRICE, prompt: `current export price trends and volume for ${randomProduct} from ${randomRegion}` },
      { type: LogType.LOGISTICS, prompt: `freight costs, shipping logistics, and transport updates for ${randomProduct} from ${randomRegion}` },
      { type: LogType.REGULATION, prompt: `new phytosanitary regulations or import tariffs for ${randomProduct} in ${randomRegion}` },
      { type: LogType.COMPETITOR, prompt: `supply shortage or harvest updates for ${randomProduct} in ${randomRegion}` },
      { type: LogType.COMPANY_PROFILE, prompt: `list of active import export companies dealing in ${randomProduct} located in ${randomRegion} with full physical address and product details` },
      { type: LogType.DATA_PROVIDER, prompt: `find "Import Export Record Centers", trade data repositories, and customs databases for ${randomProduct} in ${randomRegion}` },
    ];

    return topics[Math.floor(Math.random() * topics.length)];
  }, []);

  useEffect(() => {
    let timeoutId: ReturnType<typeof setTimeout>;

    const runScanStep = async () => {
      if (!isRunningRef.current) return;

      const queryData = generateNextQuery();
      if (!queryData) {
        setCurrentAction("Error: Check configuration");
        return;
      }

      setCurrentAction(`Scanning: ${queryData.prompt}...`);
      
      try {
        const insight = await performMarketSearch(queryData.prompt, queryData.type);
        if (insight.priority === 'high') {
            playAlertSound();
        }
        onNewInsight(insight);
        setCurrentAction("Waiting for next cycle...");
      } catch (e) {
        console.error(e);
        setCurrentAction("Error fetching data. Retrying...");
      }

      // Schedule next run
      if (isRunningRef.current) {
        timeoutId = setTimeout(runScanStep, scanInterval * 1000);
      }
    };

    if (isRunning) {
      runScanStep();
    } else {
      setCurrentAction("Paused");
    }

    return () => clearTimeout(timeoutId);
  }, [isRunning, scanInterval, generateNextQuery, onNewInsight]);

  return (
    <div className="h-full flex flex-col bg-slate-900">
      {/* Controls Toolbar */}
      <div className="p-4 border-b border-slate-800 bg-slate-900 sticky top-0 z-10 shadow-lg shadow-slate-900/50">
        <div className="flex flex-col lg:flex-row gap-4 justify-between items-center mb-4">
          <div className="flex items-center gap-2">
             <h2 className="text-lg font-semibold text-white">Live Market Scanner</h2>
             <div className={`px-2 py-0.5 rounded text-xs font-mono flex items-center gap-1 ${isRunning ? 'bg-emerald-500/20 text-emerald-400' : 'bg-slate-700 text-slate-400'}`}>
                {isRunning ? 'ACTIVE' : 'PAUSED'}
                {isRunning && <span className="relative flex h-2 w-2 ml-1">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                </span>}
             </div>
             {wakeLockSentinel && <Lock className="w-3 h-3 text-emerald-500/50" title="Wake Lock Active" />}
          </div>
          
          <div className="flex items-center gap-3">
             <button 
               onClick={() => setSoundEnabled(!soundEnabled)}
               className={`p-2 rounded hover:bg-slate-800 transition-colors ${soundEnabled ? 'text-emerald-400' : 'text-slate-600'}`}
               title={soundEnabled ? "Audio Alerts On" : "Audio Alerts Off"}
             >
                {soundEnabled ? <Volume2 className="w-5 h-5" /> : <VolumeX className="w-5 h-5" />}
             </button>

            <button 
              onClick={() => setIsRunning(!isRunning)}
              className={`flex items-center gap-2 px-4 py-2 rounded-md font-medium transition-all shadow-lg ${isRunning ? 'bg-red-500/10 text-red-400 hover:bg-red-500/20 border border-red-500/20' : 'bg-emerald-500 text-slate-900 hover:bg-emerald-400 hover:shadow-emerald-500/20'}`}
            >
              {isRunning ? <><Pause className="w-4 h-4" /> Stop Auto-Scan</> : <><Play className="w-4 h-4" /> Start Auto-Scan</>}
            </button>
          </div>
        </div>

        {/* Config Panel */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 bg-slate-800/40 rounded-lg border border-slate-700/50 backdrop-blur-sm">
            <div className="space-y-1">
                <label className="text-xs text-slate-400 uppercase font-bold">Products (Dry & Fresh Veg)</label>
                <input 
                    type="text" 
                    value={products}
                    onChange={(e) => setProducts(e.target.value)}
                    className="w-full bg-slate-900/80 border border-slate-700 rounded px-3 py-2 text-sm text-slate-200 focus:outline-none focus:border-emerald-500 transition-colors"
                />
            </div>
            <div className="space-y-1">
                <label className="text-xs text-slate-400 uppercase font-bold">Target Regions</label>
                <input 
                    type="text" 
                    value={regions}
                    onChange={(e) => setRegions(e.target.value)}
                    className="w-full bg-slate-900/80 border border-slate-700 rounded px-3 py-2 text-sm text-slate-200 focus:outline-none focus:border-emerald-500 transition-colors"
                />
            </div>
            <div className="space-y-1">
                <label className="text-xs text-slate-400 uppercase font-bold">Scan Interval (Seconds)</label>
                <div className="flex items-center gap-2">
                    <input 
                        type="number" 
                        min="15"
                        value={scanInterval}
                        onChange={(e) => setScanInterval(Number(e.target.value))}
                        className="w-full bg-slate-900/80 border border-slate-700 rounded px-3 py-2 text-sm text-slate-200 focus:outline-none focus:border-emerald-500 transition-colors"
                    />
                    <Settings className="w-4 h-4 text-slate-500" />
                </div>
            </div>
        </div>

        {/* Status Bar */}
        <div className="mt-4 flex items-center gap-2 text-xs font-mono text-slate-400 bg-slate-950/50 py-2 px-3 rounded border border-slate-800/50">
            <RefreshCw className={`w-3 h-3 ${isRunning ? 'animate-spin text-emerald-500' : ''}`} />
            <span className="truncate">{currentAction}</span>
        </div>
      </div>

      {/* Feed Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 min-h-[400px] scrollbar-thin scrollbar-thumb-slate-700 scrollbar-track-transparent">
        {insights.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-slate-500 opacity-50">
                <RefreshCw className="w-12 h-12 mb-4" />
                <p>No insights collected yet.</p>
                <p className="text-sm">Start the scanner to begin data collection.</p>
            </div>
        ) : (
            insights.map(insight => (
                <ScannerCard key={insight.id} insight={insight} />
            ))
        )}
      </div>
    </div>
  );
};
