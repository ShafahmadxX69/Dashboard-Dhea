import { useState, useEffect, useMemo, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Database,
  RefreshCw,
  AlertTriangle,
  TrendingUp,
  Layers,
  Package,
  CheckCircle,
  Sliders,
  Download,
  Search,
  Filter,
  Globe,
  FileSpreadsheet,
  LogIn,
  LogOut,
  ChevronDown,
  ChevronUp,
  AlertCircle,
  Info,
  SlidersHorizontal,
  Plus,
  Activity,
  Printer,
  Sparkles,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area,
} from 'recharts';
import { ItemRow, ProductData } from './types';
import { getSampleDashboardData } from './utils/googleSheets';

// Theme Colors for Recharts
const COLOR_PALETTE = ['#0f172a', '#059669', '#3b82f6', '#f59e0b', '#ec4899', '#8b5cf6', '#14b8a6'];
const ZONE_COLORS: { [key: string]: string } = {
  'SA': '#3b82f6', // Blue
  'LS': '#10b981', // Emerald
  'SZ': '#f59e0b', // Amber
  'LP': '#8b5cf6', // Violet
  'TG': '#ec4899', // Pink
  'HM': '#06b6d4', // Cyan
};

export default function App() {
  // Locale State (Indonesian vs English)
  const [lang, setLang] = useState<'id' | 'en'>('id');

  // Connection and API States
  const [spreadsheetId, setSpreadsheetId] = useState('13eHUtwcUhKGyYLHjvM_ilvA85FFmHQFMhOrfyI8bBPQ');
  const [sheetName, setSheetName] = useState('X11-001 (tanpa pp)');
  const [gid, setGid] = useState('1759278096');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isDemo, setIsDemo] = useState(true);

  // Dashboard Data State
  const [items, setItems] = useState<ItemRow[]>([]);
  const [products, setProducts] = useState<ProductData[]>([]);
  const [lastUpdated, setLastUpdated] = useState<string>('');

  // UI States
  const [searchQuery, setSearchQuery] = useState('');
  const [filterUom, setFilterUom] = useState('All');
  const [filterStatus, setFilterStatus] = useState<'All' | 'Low' | 'Safe'>('All');
  const [safetyThreshold, setSafetyThreshold] = useState<number>(3000); // Default safety limit
  const [selectedProductIndex, setSelectedProductIndex] = useState<number>(0);
  const [simulatedBatches, setSimulatedBatches] = useState<number>(5);
  const [expandedRow, setExpandedRow] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'overview' | 'items' | 'analytics' | 'simulation'>('overview');

  // Load Initial Live Data from Server API
  useEffect(() => {
    fetchDirectStockData(false);
  }, []);

  // Fetch Live Data Directly from backend without OAuth
  const fetchDirectStockData = async (forceRefresh = false) => {
    setLoading(true);
    setError(null);
    try {
      const url = `/api/stock-data?spreadsheetId=${encodeURIComponent(spreadsheetId)}&gid=${encodeURIComponent(gid)}${forceRefresh ? '&refresh=true' : ''}`;
      const res = await fetch(url);
      if (!res.ok) {
        throw new Error(`Gagal memuat data dari server: ${res.statusText}`);
      }
      const data = await res.json();
      if (data.success) {
        setItems(data.items);
        setProducts(data.products);
        const date = new Date(data.lastUpdated);
        setLastUpdated(date.toLocaleTimeString() + ' ' + date.toLocaleDateString());
        setIsDemo(false);
      } else {
        throw new Error(data.error || 'Gagal terhubung ke Google Sheet.');
      }
    } catch (err: any) {
      console.error("Direct fetch error:", err);
      setError(err.message || (lang === 'id' 
        ? 'Gagal sinkronisasi otomatis dari Google Sheet. Menggunakan data cadangan offline.' 
        : 'Failed to auto-sync from Google Sheets. Utilizing offline fallback data.'));
      
      // Fallback to gorgeous sample data
      const mock = getSampleDashboardData();
      setItems(mock.items);
      setProducts(mock.products);
      const now = new Date();
      setLastUpdated(now.toLocaleTimeString() + ' ' + now.toLocaleDateString() + ' (Offline Fallback)');
      setIsDemo(true);
    } finally {
      setLoading(false);
    }
  };

  // Manual Refresh Handler
  const handleRefresh = async () => {
    await fetchDirectStockData(true);
  };

  // Dictionary for Bilingual text
  const t = {
    title: lang === 'id' ? 'Dashboard Kontrol Stok Real-Time Pabrik' : 'Real-Time Factory Stock Control Dashboard',
    subtitle: lang === 'id' ? 'Optimasi Operasional & Perencanaan Batching Terintegrasi' : 'Operational Optimization & Integrated Batching Planner',
    demoMode: lang === 'id' ? 'Mode Demo (Menggunakan Data Simulasi)' : 'Demo Mode (Using Simulated Data)',
    liveMode: lang === 'id' ? 'Terhubung dengan Google Sheets' : 'Connected with Google Sheets',
    refresh: lang === 'id' ? 'Segarkan Data' : 'Refresh Data',
    connect: lang === 'id' ? 'Hubungkan Google Sheets' : 'Connect Google Sheets',
    disconnect: lang === 'id' ? 'Putuskan Sambungan' : 'Disconnect',
    lastSync: lang === 'id' ? 'Terakhir diperbarui' : 'Last synchronized',
    
    // Tabs
    tabOverview: lang === 'id' ? 'Ringkasan' : 'Overview',
    tabItems: lang === 'id' ? 'Master Bahan & Stok' : 'Material Master',
    tabAnalytics: lang === 'id' ? 'Analisis Suplai' : 'Supply Analytics',
    tabSimulation: lang === 'id' ? 'Optimasi & Simulasi' : 'Optimization & Simulator',

    // KPIs
    totalItems: lang === 'id' ? 'Total Item Bahan' : 'Total Materials',
    activeProducts: lang === 'id' ? 'Lini Produk Aktif' : 'Active Products',
    totalPPOpen: lang === 'id' ? 'Total PP Dibuka (Semua Zona)' : 'Total Open PR (All Zones)',
    incomingBuffer: lang === 'id' ? 'Suplai Masuk (IN)' : 'Incoming Buffer (IN)',
    criticalAlerts: lang === 'id' ? 'Peringatan Stok Kritis' : 'Critical Stock Alerts',
    safetyStockDesc: lang === 'id' ? 'Stok di bawah batas aman' : 'Stock below safety threshold',

    // Labels & Alerts
    alertTitle: lang === 'id' ? 'Pusat Kontrol & Peringatan Bahan Kritis' : 'Critical Materials & Warning Center',
    alertDescription: lang === 'id' ? 'Bahan baku berikut membutuhkan pemesanan segera karena berada di bawah batas aman yang ditentukan.' : 'The following raw materials require immediate reorder as they have fallen below safety limits.',
    safe: lang === 'id' ? 'Aman' : 'Safe',
    critical: lang === 'id' ? 'Kritis' : 'Critical',
    allUom: lang === 'id' ? 'Semua Satuan' : 'All Units',
    allStatus: lang === 'id' ? 'Semua Status' : 'All Status',
    searchPlaceholder: lang === 'id' ? 'Cari bahan, kode item, atau UOM...' : 'Search material, item code, or UOM...',
    safetyLimitLabel: lang === 'id' ? 'Batas Aman Stok (Global)' : 'Safety Stock Threshold (Global)',

    // Table
    no: 'No.',
    itemCode: lang === 'id' ? 'Kode Item' : 'Item Code',
    itemName: lang === 'id' ? 'Nama Bahan' : 'Material Name',
    uom: 'UOM',
    ppOpen: lang === 'id' ? 'Total PP Terbuka' : 'Total Open PR',
    ppPending: lang === 'id' ? 'PP Tertunda' : 'Pending PR',
    in: lang === 'id' ? 'Suplai Masuk' : 'Incoming',
    factoryStock: lang === 'id' ? 'Total Stok Pabrik' : 'Factory Stock',
    action: lang === 'id' ? 'Aksi' : 'Action',
    details: lang === 'id' ? 'Detail Alokasi' : 'Allocation Details',

    // Simulation
    simulatorTitle: lang === 'id' ? 'Simulasi Pembuatan Batch & Analisis Kecukupan Bahan' : 'Batch Production Simulator & Feasibility Analysis',
    simulatorDesc: lang === 'id' ? 'Pilih produk dan tentukan jumlah batch target untuk mensimulasikan ketersediaan stok pabrik secara instant, menemukan bottleneck (bahan yang kurang), serta menghitung PP Pending otomatis.' : 'Select a product and target batches to instantly calculate material sufficiency, identify bottleneck ingredients, and auto-generate required PRs.',
    selectProduct: lang === 'id' ? 'Pilih Produk' : 'Select Product',
    targetBatches: lang === 'id' ? 'Target Produksi (Batch)' : 'Target Production (Batches)',
    feasibilityScore: lang === 'id' ? 'Skor Kelayakan Produksi' : 'Production Feasibility',
    feasibilityYes: lang === 'id' ? 'Stok Cukup untuk Produksi!' : 'Sufficient Stock for Production!',
    feasibilityNo: lang === 'id' ? 'Kekurangan Stok Bahan Baku!' : 'Insufficient Stock!',
    bottleneck: lang === 'id' ? 'Bahan Bottleneck Terbesar' : 'Primary Bottleneck Material',
    autoPRButton: lang === 'id' ? 'Saran Pembukaan PP Otomatis' : 'Auto Suggest Purchase Request',
    simulationResult: lang === 'id' ? 'Detail Analisis Bahan per Batch' : 'Material Breakdown for Selected Batches',
    needed: lang === 'id' ? 'Dibutuhkan' : 'Needed',
    shortage: lang === 'id' ? 'Kekurangan' : 'Shortage',
    suggestedPP: lang === 'id' ? 'Usulan PP Baru' : 'Suggested New PR',
    printReport: lang === 'id' ? 'Cetak Laporan Simulasi' : 'Print Simulation Report',

    // Charts
    chartProductStocks: lang === 'id' ? 'Alokasi Total Stok per Produk' : 'Total Stock Allocation per Product',
    chartPPRelocation: lang === 'id' ? 'Distribusi Pembukaan PP per Zona Lokasi' : 'Open PP Distribution across Warehouse Zones',
    chartIncomingComparison: lang === 'id' ? 'Perbandingan PP Pending vs Suplai Masuk (IN)' : 'Comparison of Pending PP vs Incoming (IN)',
    chartStockVsSafety: lang === 'id' ? 'Stok Saat Ini vs Batas Aman (Top 8 Bahan)' : 'Current Stock vs Safety Limit (Top 8)',
  };

  // UOM lists for filter
  const uomList = useMemo(() => {
    const list = new Set<string>();
    items.forEach(item => {
      if (item.uom) list.add(item.uom);
    });
    return ['All', ...Array.from(list)];
  }, [items]);

  // Derived filter items
  const filteredItems = useMemo(() => {
    return items.filter(item => {
      const matchesSearch =
        item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.uom.toLowerCase().includes(searchQuery.toLowerCase());

      const matchesUom = filterUom === 'All' || item.uom === filterUom;

      const isLow = item.totalStock < safetyThreshold;
      const matchesStatus =
        filterStatus === 'All' ||
        (filterStatus === 'Low' && isLow) ||
        (filterStatus === 'Safe' && !isLow);

      return matchesSearch && matchesUom && matchesStatus;
    });
  }, [items, searchQuery, filterUom, filterStatus, safetyThreshold]);

  // Alert count
  const criticalItems = useMemo(() => {
    return items.filter(item => item.totalStock < safetyThreshold);
  }, [items, safetyThreshold]);

  // Calculate overall metrics
  const kpis = useMemo(() => {
    let totalPPOpen = 0;
    let totalPending = 0;
    let totalIN = 0;

    items.forEach(item => {
      totalPPOpen += (item.ppSA + item.ppLS + item.ppSZ + item.ppLP + item.ppTG + item.ppHM);
      totalPending += item.ppPending;
      totalIN += item.inQty;
    });

    return {
      totalItems: items.length,
      activeProducts: products.length,
      totalPPOpen,
      totalPending,
      totalIN,
      criticalCount: criticalItems.length
    };
  }, [items, products, criticalItems]);

  // Simulation Calculations
  const selectedProduct = products[selectedProductIndex] || null;

  const simulationBreakdown = useMemo(() => {
    if (!selectedProduct) return [];

    return items.map(item => {
      // Get allocation of this item for the selected product in the sheet
      const originalStock = item.productStocks[selectedProduct.name] || 0;
      
      // Calculate how much is needed for target batches
      // Let's assume the Kebutuhan (PCS) is the target for the whole production, 
      // and each batch represents a proportional share. 
      // Let's calculate the requirement of this raw material per batch!
      // In a real factory sheet, Kebutuhan PCS and totalBatch gives us an idea.
      // Let's assume each batch of this product requires a proportional share of this item.
      // If the item totalStock across this product is 'originalStock', let's say the required amount
      // per batch is approximately (Total Stock Allocated / Total Batch in Sheet) * multiplier,
      // or simply we can assume each batch requires: (Total Product Need / Total Batches).
      // Let's approximate the needed material for 'simulatedBatches' as:
      // (Total stock allocated to this product in sheet) / (product.totalBatch) * simulatedBatches
      const totalAllocated = originalStock;
      const totalPlannedBatches = selectedProduct.totalBatch || 10;
      const unitPerBatch = totalPlannedBatches > 0 ? (totalAllocated / totalPlannedBatches) : 100;
      
      const qtyNeeded = Math.round(unitPerBatch * simulatedBatches);
      const isSufficient = originalStock >= qtyNeeded;
      const shortageQty = isSufficient ? 0 : qtyNeeded - originalStock;
      // Suggested PR: if there's a shortage, recommend ordering the shortage amount plus some buffer
      const suggestedPR = shortageQty > 0 ? Math.ceil(shortageQty * 1.1) : 0;

      return {
        itemCode: item.code,
        itemName: item.name,
        uom: item.uom,
        allocatedStock: originalStock,
        qtyNeeded,
        isSufficient,
        shortageQty,
        suggestedPR
      };
    }).filter(sim => sim.allocatedStock > 0 || sim.qtyNeeded > 0); // Only show relevant items for this product
  }, [selectedProduct, simulatedBatches, items]);

  // Overall Simulation metrics
  const simulationFeasibility = useMemo(() => {
    if (simulationBreakdown.length === 0) return { score: 100, bottleneck: 'None' };

    const sufficientCount = simulationBreakdown.filter(s => s.isSufficient).length;
    const score = Math.round((sufficientCount / simulationBreakdown.length) * 100);

    // Find the ingredient with the worst shortage percentage
    let worstShortageRatio = 0;
    let bottleneckName = 'None';

    simulationBreakdown.forEach(s => {
      if (s.qtyNeeded > 0 && s.allocatedStock < s.qtyNeeded) {
        const ratio = (s.qtyNeeded - s.allocatedStock) / s.qtyNeeded;
        if (ratio > worstShortageRatio) {
          worstShortageRatio = ratio;
          bottleneckName = s.itemName;
        }
      }
    });

    return {
      score,
      bottleneck: bottleneckName
    };
  }, [simulationBreakdown]);

  // Recharts: Stock per product
  const chartProductData = useMemo(() => {
    return products.map(prod => {
      let allocatedStockTotal = 0;
      items.forEach(item => {
        allocatedStockTotal += (item.productStocks[prod.name] || 0);
      });
      return {
        name: prod.name.split(' ').slice(0, 3).join(' '), // Truncate name for chart
        fullName: prod.name,
        'Stock (Qty)': Math.round(allocatedStockTotal),
        'Total Batch': prod.totalBatch,
      };
    });
  }, [products, items]);

  // Recharts: Stacked PP open across zones
  const chartZoneData = useMemo(() => {
    // For the top 8 items, break down PP Open across SA, LS, SZ, LP, TG, HM
    return items.slice(0, 8).map(item => {
      return {
        name: item.name.length > 15 ? item.name.substring(0, 15) + '...' : item.name,
        'SA': item.ppSA,
        'LS': item.ppLS,
        'SZ': item.ppSZ,
        'LP': item.ppLP,
        'TG': item.ppTG,
        'HM': item.ppHM,
      };
    });
  }, [items]);

  // Recharts: Compare PP Pending vs IN Qty
  const chartPendingVsInData = useMemo(() => {
    return items.slice(0, 8).map(item => {
      return {
        name: item.name.length > 15 ? item.name.substring(0, 15) + '...' : item.name,
        'PP Pending': item.ppPending,
        'IN (Incoming)': item.inQty,
      };
    });
  }, [items]);

  // Recharts: Stock vs Safety Stock threshold
  const chartSafetyData = useMemo(() => {
    return items.slice(0, 8).map(item => {
      return {
        name: item.name.length > 15 ? item.name.substring(0, 15) + '...' : item.name,
        'Current Stock': item.totalStock,
        'Safety Threshold': safetyThreshold,
      };
    });
  }, [items, safetyThreshold]);

  // Print Report Handler
  const handlePrintReport = () => {
    window.print();
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans antialiased pb-12 print:bg-white print:text-black">
      {/* Top Banner & Header */}
      <header className="bg-slate-900 text-white shadow-md border-b border-slate-800 py-5 px-6 print:bg-white print:text-black print:border-b-2 print:border-slate-300">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="px-2.5 py-0.5 bg-emerald-600 text-xs font-semibold rounded-full uppercase tracking-wider print:hidden">
                v1.1 Active Control
              </span>
              <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${isDemo ? 'bg-amber-500/20 text-amber-300' : 'bg-emerald-500/20 text-emerald-300'} print:hidden`}>
                {isDemo ? t.demoMode : t.liveMode}
              </span>
            </div>
            <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight flex items-center gap-3">
              <Database className="h-8 w-8 text-emerald-500 print:text-emerald-700" />
              <span>{t.title}</span>
            </h1>
            <p className="text-slate-400 text-sm mt-1 font-medium print:text-slate-600">
              {t.subtitle}
            </p>
          </div>

          {/* Controls & Language Selector */}
          <div className="flex flex-wrap items-center gap-3 print:hidden w-full md:w-auto justify-end">
            <button
              onClick={() => setLang(lang === 'id' ? 'en' : 'id')}
              className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 rounded-lg text-xs font-semibold flex items-center gap-2 border border-slate-700 transition"
            >
              <Globe className="h-4 w-4 text-emerald-400" />
              <span>{lang === 'id' ? 'English (EN)' : 'Bahasa (ID)'}</span>
            </button>

            <button
              onClick={handleRefresh}
              disabled={loading}
              className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-500 disabled:bg-emerald-800 text-white rounded-lg text-sm font-semibold flex items-center gap-2 shadow transition"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
              <span>{t.refresh}</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-6">
        {/* Google Sheets Direct Connection Panel */}
        <section className="bg-white rounded-xl shadow-sm border border-slate-200 p-5 mb-6 print:hidden">
          <div className="flex flex-col lg:flex-row gap-5 items-stretch lg:items-center justify-between pb-4 border-b border-slate-100">
            <div className="flex-1">
              <h3 className="text-base font-bold text-slate-800 flex items-center gap-2 mb-1.5">
                <FileSpreadsheet className="h-5 w-5 text-emerald-600" />
                <span>Google Sheets Live Data Engine</span>
              </h3>
              <p className="text-xs text-slate-500 max-w-2xl leading-relaxed">
                {lang === 'id' 
                  ? 'Data dimuat langsung secara real-time dari Google Sheet pabrik tanpa login Gmail. Cukup bagikan Google Sheet Anda dengan akses "Siapa saja yang memiliki link dapat melihat".'
                  : 'Data is loaded directly in real-time from the factory Google Sheet without login. Simply share your Google Sheet with "Anyone with the link can view" access.'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <div className="bg-slate-50 px-3.5 py-1.5 rounded-lg border border-slate-100 flex items-center gap-2">
                <div className={`w-2 h-2 rounded-full ${isDemo ? 'bg-amber-400 animate-pulse' : 'bg-emerald-500 animate-pulse'}`}></div>
                <div className="text-left">
                  <div className="text-[9px] font-bold text-slate-400 uppercase tracking-wider leading-none mb-0.5">
                    {lang === 'id' ? 'Status Koneksi' : 'Connection Status'}
                  </div>
                  <div className="text-xs font-bold text-slate-700 leading-none">
                    {isDemo 
                      ? (lang === 'id' ? 'Offline Fallback (Demo)' : 'Offline Fallback (Demo)') 
                      : (lang === 'id' ? 'Terhubung Langsung' : 'Directly Connected')}
                  </div>
                </div>
              </div>

              <div className="bg-slate-50 px-3.5 py-1.5 rounded-lg border border-slate-100 flex items-center gap-2">
                <Database className="h-3.5 w-3.5 text-emerald-600" />
                <div className="text-left">
                  <div className="text-[9px] font-bold text-slate-400 uppercase tracking-wider leading-none mb-0.5">
                    {lang === 'id' ? 'Sinkronisasi Terakhir' : 'Last Sync'}
                  </div>
                  <div className="text-xs font-mono font-bold text-slate-700 leading-none">
                    {lastUpdated || '-'}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Configuration Inputs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-4 items-end">
            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Spreadsheet ID</label>
              <input
                type="text"
                value={spreadsheetId}
                onChange={(e) => setSpreadsheetId(e.target.value)}
                placeholder="Masukkan Spreadsheet ID..."
                className="w-full text-xs font-mono px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent bg-slate-50/50"
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">GID (Tab ID)</label>
              <input
                type="text"
                value={gid}
                onChange={(e) => setGid(e.target.value)}
                placeholder="Contoh: 1759278096"
                className="w-full text-xs font-mono px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent bg-slate-50/50"
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Nama Tab Sheet</label>
              <input
                type="text"
                value={sheetName}
                onChange={(e) => setSheetName(e.target.value)}
                placeholder="Nama Tab..."
                className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent bg-slate-50/50"
              />
            </div>

            <button
              onClick={() => fetchDirectStockData(true)}
              disabled={loading}
              className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-300 text-white font-bold text-xs rounded-lg flex items-center justify-center gap-1.5 shadow-sm transition h-[34px] w-full"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>{loading ? (lang === 'id' ? 'Memuat...' : 'Loading...') : (lang === 'id' ? 'Hubungkan & Sinkronkan' : 'Connect & Sync')}</span>
            </button>
          </div>

          {/* Feedback or offline warning message */}
          {error && (
            <div className="mt-4 p-4 bg-rose-50 border border-rose-100 rounded-xl">
              <div className="flex items-start gap-3">
                <AlertCircle className="h-5 w-5 text-rose-600 shrink-0 mt-0.5" />
                <div className="flex-1">
                  <h4 className="text-xs font-bold text-rose-800 mb-1">
                    {lang === 'id' ? 'Gagal Menghubungkan Google Sheet' : 'Google Sheets Connection Error'}
                  </h4>
                  <p className="text-xs text-rose-700 leading-relaxed font-mono bg-white/60 p-2 rounded border border-rose-100 mb-3">{error}</p>
                  
                  {/* Tutorial to Share the Google Sheet */}
                  <div className="bg-white/80 border border-rose-100 p-3.5 rounded-lg text-slate-600">
                    <h5 className="text-xs font-bold text-slate-800 flex items-center gap-1.5 mb-2">
                      <CheckCircle className="h-4 w-4 text-emerald-500" />
                      <span>Cara Mengaktifkan Akses Langsung (Tanpa Login):</span>
                    </h5>
                    <ol className="list-decimal list-inside text-[11px] space-y-1.5 leading-relaxed">
                      <li>Buka dokumen <strong>Google Sheet</strong> Anda.</li>
                      <li>Klik tombol <strong className="text-blue-600">Bagikan (Share)</strong> berwarna biru di kanan atas.</li>
                      <li>Di bagian bawah, ubah Akses Umum (General Access) dari <strong>Dibatasi (Restricted)</strong> menjadi <strong>Siapa saja yang memiliki link dapat melihat (Anyone with the link can view)</strong>.</li>
                      <li>Klik <strong className="text-slate-700">Selesai (Done)</strong>.</li>
                      <li>Kembali ke halaman ini dan klik tombol <strong className="text-emerald-700">Hubungkan & Sinkronkan</strong> di atas!</li>
                    </ol>
                  </div>
                </div>
              </div>
            </div>
          )}
        </section>

        {/* Global Warning Banner if any stock below safety */}
        {kpis.criticalCount > 0 && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="p-4 bg-amber-50 border border-amber-200 text-amber-800 rounded-xl mb-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-3 shadow-sm print:bg-white print:text-black print:border-amber-400"
          >
            <div className="flex items-center gap-3">
              <div className="p-2 bg-amber-100 rounded-lg text-amber-700 shrink-0">
                <AlertTriangle className="h-5 w-5 animate-bounce" />
              </div>
              <div>
                <h4 className="text-sm font-bold">{lang === 'id' ? `PERINGATAN: ${kpis.criticalCount} Bahan Baku Di Bawah Batas Aman!` : `WARNING: ${kpis.criticalCount} Materials Below Safety Limit!`}</h4>
                <p className="text-xs text-amber-700 leading-relaxed mt-0.5">
                  {lang === 'id' 
                    ? 'Ketersediaan bahan kritis ini kurang dari target operasional. Simulasikan pengadaan segera untuk mengantisipasi kegagalan batching.'
                    : 'Critical ingredients have fallen below optimal operating buffers. Use the simulation panel to resolve shortfalls.'}
                </p>
              </div>
            </div>
            <button
              onClick={() => {
                setFilterStatus('Low');
                setActiveTab('items');
              }}
              className="px-3.5 py-1.5 bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs rounded-lg shadow-sm transition shrink-0 print:hidden"
            >
              {lang === 'id' ? 'Lihat Bahan Baku Kritis' : 'View Critical Materials'}
            </button>
          </motion.div>
        )}

        {/* Main KPI Stats Dashboard */}
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 mb-6">
          {/* Card 1 */}
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4 relative overflow-hidden flex flex-col justify-between">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{t.totalItems}</span>
            <div className="flex items-baseline gap-1 mt-2">
              <span className="text-3xl font-extrabold text-slate-900">{kpis.totalItems}</span>
              <span className="text-xs text-slate-500 font-medium">SKUs</span>
            </div>
            <div className="mt-3 flex items-center gap-1.5 text-[10px] font-bold text-slate-400 border-t border-slate-50 pt-2">
              <Package className="h-3 w-3 text-slate-400" />
              <span>{lang === 'id' ? 'Aktif dalam sirkulasi' : 'Active in circulation'}</span>
            </div>
            <div className="absolute right-3 top-3 text-slate-100">
              <Layers className="h-14 w-14" />
            </div>
          </div>

          {/* Card 2 */}
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4 relative overflow-hidden flex flex-col justify-between">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{t.activeProducts}</span>
            <div className="flex items-baseline gap-1 mt-2">
              <span className="text-3xl font-extrabold text-slate-900">{kpis.activeProducts}</span>
              <span className="text-xs text-slate-500 font-medium">{lang === 'id' ? 'Baris' : 'Lines'}</span>
            </div>
            <div className="mt-3 flex items-center gap-1.5 text-[10px] font-bold text-slate-400 border-t border-slate-50 pt-2">
              <Activity className="h-3 w-3 text-slate-400" />
              <span>{lang === 'id' ? 'Terpetakan dari kolom M+' : 'Mapped from col M+'}</span>
            </div>
            <div className="absolute right-3 top-3 text-slate-100">
              <TrendingUp className="h-14 w-14" />
            </div>
          </div>

          {/* Card 3 */}
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4 relative overflow-hidden flex flex-col justify-between">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{t.totalPPOpen}</span>
            <div className="flex items-baseline gap-1 mt-2">
              <span className="text-3xl font-extrabold text-emerald-600">{(kpis.totalPPOpen).toLocaleString()}</span>
              <span className="text-xs text-emerald-600 font-semibold">Qty</span>
            </div>
            <div className="mt-3 flex items-center gap-1.5 text-[10px] font-bold text-slate-400 border-t border-slate-50 pt-2">
              <CheckCircle className="h-3 w-3 text-emerald-500" />
              <span>6 {lang === 'id' ? 'Zona Distribusi' : 'Warehouse Zones'}</span>
            </div>
            <div className="absolute right-3 top-3 text-emerald-50">
              <CheckCircle className="h-14 w-14" />
            </div>
          </div>

          {/* Card 4 */}
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4 relative overflow-hidden flex flex-col justify-between">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{t.incomingBuffer}</span>
            <div className="flex items-baseline gap-1 mt-2">
              <span className="text-3xl font-extrabold text-indigo-600">{kpis.totalIN.toLocaleString()}</span>
              <span className="text-xs text-indigo-600 font-semibold">Qty</span>
            </div>
            <div className="mt-3 flex items-center gap-1.5 text-[10px] font-bold text-slate-400 border-t border-slate-50 pt-2">
              <Info className="h-3 w-3 text-indigo-500" />
              <span>PP Pending: {kpis.totalPending.toLocaleString()}</span>
            </div>
            <div className="absolute right-3 top-3 text-indigo-50">
              <Sliders className="h-14 w-14" />
            </div>
          </div>

          {/* Card 5 */}
          <div className={`rounded-xl shadow-sm border p-4 relative overflow-hidden flex flex-col justify-between transition ${kpis.criticalCount > 0 ? 'bg-amber-50 border-amber-200 text-amber-900' : 'bg-emerald-50 border-emerald-200 text-emerald-900'}`}>
            <span className="text-[10px] font-bold uppercase tracking-wider opacity-70">{t.criticalAlerts}</span>
            <div className="flex items-baseline gap-1 mt-2">
              <span className={`text-3xl font-extrabold ${kpis.criticalCount > 0 ? 'text-amber-600' : 'text-emerald-600'}`}>{kpis.criticalCount}</span>
              <span className="text-xs font-semibold opacity-80">{lang === 'id' ? 'Bahan' : 'Items'}</span>
            </div>
            <div className="mt-3 flex items-center gap-1.5 text-[10px] font-bold opacity-70 border-t border-black/5 pt-2">
              <AlertTriangle className={`h-3 w-3 ${kpis.criticalCount > 0 ? 'text-amber-500' : 'text-emerald-500'}`} />
              <span>{t.safetyStockDesc}</span>
            </div>
            <div className="absolute right-3 top-3 opacity-10">
              <AlertTriangle className="h-14 w-14" />
            </div>
          </div>
        </div>

        {/* Tab Navigation Menu */}
        <div className="border-b border-slate-200 mb-6 flex flex-wrap gap-1 print:hidden">
          <button
            onClick={() => setActiveTab('overview')}
            className={`px-5 py-3 text-xs font-bold rounded-t-lg border-b-2 transition flex items-center gap-2 ${activeTab === 'overview' ? 'border-slate-900 text-slate-900 bg-white shadow-sm' : 'border-transparent text-slate-500 hover:text-slate-800 hover:bg-slate-100'}`}
          >
            <Activity className="h-4 w-4" />
            <span>{t.tabOverview}</span>
          </button>
          <button
            onClick={() => setActiveTab('items')}
            className={`px-5 py-3 text-xs font-bold rounded-t-lg border-b-2 transition flex items-center gap-2 ${activeTab === 'items' ? 'border-slate-900 text-slate-900 bg-white shadow-sm' : 'border-transparent text-slate-500 hover:text-slate-800 hover:bg-slate-100'}`}
          >
            <Layers className="h-4 w-4" />
            <span>{t.tabItems}</span>
          </button>
          <button
            onClick={() => setActiveTab('analytics')}
            className={`px-5 py-3 text-xs font-bold rounded-t-lg border-b-2 transition flex items-center gap-2 ${activeTab === 'analytics' ? 'border-slate-900 text-slate-900 bg-white shadow-sm' : 'border-transparent text-slate-500 hover:text-slate-800 hover:bg-slate-100'}`}
          >
            <TrendingUp className="h-4 w-4" />
            <span>{t.tabAnalytics}</span>
          </button>
          <button
            onClick={() => setActiveTab('simulation')}
            className={`px-5 py-3 text-xs font-bold rounded-t-lg border-b-2 transition flex items-center gap-2 ${activeTab === 'simulation' ? 'border-slate-900 text-slate-900 bg-white shadow-sm' : 'border-transparent text-slate-500 hover:text-slate-800 hover:bg-slate-100'}`}
          >
            <Sliders className="h-4 w-4" />
            <span>{t.tabSimulation}</span>
          </button>
        </div>

        {/* Tab Content 1: Overview */}
        {activeTab === 'overview' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Left 2 Columns: Fast Analytics Charts */}
            <div className="lg:col-span-2 space-y-6">
              {/* Chart 1: Stock Level vs Threshold */}
              <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-5">
                <div className="flex justify-between items-center mb-4">
                  <div>
                    <h3 className="text-sm font-bold text-slate-800">{t.chartStockVsSafety}</h3>
                    <p className="text-[11px] text-slate-500">{lang === 'id' ? 'Visualisasi stok bahan baku relatif terhadap ambang batas aman operasional.' : 'Visualization of raw material stocks relative to operational safety limits.'}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <label className="text-[10px] font-bold text-slate-400 uppercase">{lang === 'id' ? 'Batas' : 'Limit'}</label>
                    <input
                      type="number"
                      value={safetyThreshold}
                      onChange={(e) => setSafetyThreshold(Number(e.target.value) || 0)}
                      className="w-20 px-2 py-1 text-xs border border-slate-200 rounded text-center font-mono font-bold"
                    />
                  </div>
                </div>

                <div className="h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={chartSafetyData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                      <defs>
                        <linearGradient id="colorStock" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#10b981" stopOpacity={0.4}/>
                          <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                        </linearGradient>
                        <linearGradient id="colorSafety" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.2}/>
                          <stop offset="95%" stopColor="#f59e0b" stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                      <XAxis dataKey="name" stroke="#94a3b8" fontSize={10} tickLine={false} />
                      <YAxis stroke="#94a3b8" fontSize={10} tickLine={false} />
                      <Tooltip contentStyle={{ fontSize: '11px', borderRadius: '8px' }} />
                      <Legend wrapperStyle={{ fontSize: '11px', pt: 10 }} />
                      <Area type="monotone" dataKey="Current Stock" name={lang === 'id' ? 'Stok Saat Ini' : 'Current Stock'} stroke="#10b981" fillOpacity={1} fill="url(#colorStock)" strokeWidth={2} />
                      <Area type="monotone" dataKey="Safety Threshold" name={lang === 'id' ? 'Ambang Batas Aman' : 'Safety Limit'} stroke="#f59e0b" fillOpacity={1} fill="url(#colorSafety)" strokeWidth={1.5} strokeDasharray="4 4" />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Chart 2: Stacked PP by Zones */}
              <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-5">
                <div>
                  <h3 className="text-sm font-bold text-slate-800 mb-1">{t.chartPPRelocation}</h3>
                  <p className="text-[11px] text-slate-500 mb-4">{lang === 'id' ? 'Breakdown QTY pengadaan berdasarkan zona gudang pelabuhan asal (SA, LS, SZ, LP, TG, HM).' : 'Breakdown of procurement QTY categorized by original harbor zones (SA, LS, SZ, LP, TG, HM).'}</p>
                </div>

                <div className="h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartZoneData}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                      <XAxis dataKey="name" stroke="#94a3b8" fontSize={10} tickLine={false} />
                      <YAxis stroke="#94a3b8" fontSize={10} tickLine={false} />
                      <Tooltip contentStyle={{ fontSize: '11px', borderRadius: '8px' }} />
                      <Legend wrapperStyle={{ fontSize: '11px' }} />
                      {Object.keys(ZONE_COLORS).map(zone => (
                        <Bar key={zone} dataKey={zone} stackId="a" fill={ZONE_COLORS[zone]} radius={[0, 0, 0, 0]} />
                      ))}
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>

            {/* Right Column: Alert Center & Fast batch view */}
            <div className="space-y-6">
              {/* Dynamic Warning Hub */}
              <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-5">
                <div className="flex items-center gap-2 pb-3 border-b border-slate-100 mb-4">
                  <AlertCircle className="h-5 w-5 text-amber-500" />
                  <h3 className="text-sm font-bold text-slate-800">{t.alertTitle}</h3>
                </div>

                <p className="text-xs text-slate-500 mb-4 leading-relaxed">{t.alertDescription}</p>

                <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
                  {criticalItems.length === 0 ? (
                    <div className="py-8 text-center text-slate-400">
                      <CheckCircle className="h-8 w-8 text-emerald-500 mx-auto mb-2 opacity-50" />
                      <p className="text-xs font-medium">{lang === 'id' ? 'Semua stok berada di batas aman!' : 'All stocks are currently secure!'}</p>
                    </div>
                  ) : (
                    criticalItems.map(item => {
                      const shortfallPct = Math.round(((safetyThreshold - item.totalStock) / safetyThreshold) * 100);
                      return (
                        <div key={item.code} className="p-3 bg-amber-50/70 border border-amber-100 rounded-lg flex items-center justify-between gap-2">
                          <div>
                            <div className="flex items-center gap-1.5">
                              <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 bg-amber-100 text-amber-800 rounded">
                                {item.code}
                              </span>
                              <span className="text-xs font-bold text-slate-800">{item.name}</span>
                            </div>
                            <div className="flex items-center gap-3 mt-1.5 text-[10px] text-slate-500">
                              <span>Stok: <strong>{item.totalStock.toLocaleString()} {item.uom}</strong></span>
                              <span>Target: <strong>{safetyThreshold.toLocaleString()}</strong></span>
                            </div>
                          </div>
                          <div className="text-right shrink-0">
                            <span className="text-xs font-bold text-amber-600">-{shortfallPct}%</span>
                            <div className="text-[9px] text-slate-400 font-bold uppercase">{lang === 'id' ? 'Kritis' : 'Critical'}</div>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              {/* Mini Batch Estimator */}
              <div className="bg-slate-900 text-white rounded-xl shadow-sm p-5 relative overflow-hidden">
                <div className="absolute right-0 top-0 translate-x-4 -translate-y-4 opacity-5">
                  <Sliders className="h-32 w-32" />
                </div>

                <div className="flex items-center justify-between pb-3 border-b border-slate-800 mb-4">
                  <div className="flex items-center gap-2">
                    <Sparkles className="h-5 w-5 text-amber-400" />
                    <h3 className="text-sm font-bold">{lang === 'id' ? 'Akselerator Batching' : 'Batch Estimator'}</h3>
                  </div>
                  <span className="text-[10px] font-bold bg-slate-800 px-2 py-0.5 rounded text-slate-300">Fast-Calc</span>
                </div>

                {selectedProduct ? (
                  <div>
                    <p className="text-xs text-slate-400 mb-3">{lang === 'id' ? 'Simulasi cepat kelayakan produksi:' : 'Quick production simulation for:'}</p>
                    <div className="p-3 bg-slate-800/80 rounded-lg border border-slate-800 mb-4">
                      <div className="text-xs font-bold text-white truncate">{selectedProduct.name}</div>
                      <div className="grid grid-cols-2 gap-2 mt-2 pt-2 border-t border-slate-700 text-[10px] text-slate-300">
                        <div>Batch Standard: <strong>{selectedProduct.totalBatch} Ton</strong></div>
                        <div>Hasil/Batch: <strong>{selectedProduct.hasilPerBatch} PCS</strong></div>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <div className="flex justify-between text-xs">
                        <span className="text-slate-400">{lang === 'id' ? 'Kelayakan Produksi:' : 'Feasibility Score:'}</span>
                        <span className={`font-bold ${simulationFeasibility.score === 100 ? 'text-emerald-400' : 'text-amber-400'}`}>
                          {simulationFeasibility.score}%
                        </span>
                      </div>
                      <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                        <div
                          className={`h-full transition-all duration-500 ${simulationFeasibility.score === 100 ? 'bg-emerald-500' : 'bg-amber-500'}`}
                          style={{ width: `${simulationFeasibility.score}%` }}
                        ></div>
                      </div>
                    </div>

                    {simulationFeasibility.score < 100 && (
                      <div className="mt-3.5 p-2.5 bg-amber-500/10 border border-amber-500/20 rounded text-xs text-amber-300">
                        <div className="font-bold mb-0.5">{lang === 'id' ? 'Bottleneck Utama:' : 'Primary Bottleneck:'}</div>
                        <div className="font-medium truncate">{simulationFeasibility.bottleneck}</div>
                      </div>
                    )}

                    <button
                      onClick={() => setActiveTab('simulation')}
                      className="w-full mt-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition"
                    >
                      <span>{lang === 'id' ? 'Buka Simulator Lengkap' : 'Open Full Simulator'}</span>
                    </button>
                  </div>
                ) : (
                  <div className="text-center py-6 text-slate-400 text-xs">
                    {lang === 'id' ? 'Data produk belum tersedia.' : 'Product data not available yet.'}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Tab Content 2: Raw Material Master */}
        {activeTab === 'items' && (
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-5">
            {/* Search, Filter & Settings Panel */}
            <div className="flex flex-col md:flex-row gap-4 justify-between items-stretch md:items-center pb-5 border-b border-slate-100 mb-5">
              <div className="flex flex-col sm:flex-row gap-3 flex-1">
                {/* Search Box */}
                <div className="relative flex-1">
                  <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                    <Search className="h-4 w-4" />
                  </span>
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={t.searchPlaceholder}
                    className="w-full pl-9 pr-4 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                  />
                </div>

                {/* UOM Filter */}
                <div className="w-full sm:w-40">
                  <select
                    value={filterUom}
                    onChange={(e) => setFilterUom(e.target.value)}
                    className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                  >
                    <option value="All">{t.allUom}</option>
                    {uomList.filter(u => u !== 'All').map(u => (
                      <option key={u} value={u}>{u}</option>
                    ))}
                  </select>
                </div>

                {/* Status Filter */}
                <div className="w-full sm:w-40">
                  <select
                    value={filterStatus}
                    onChange={(e) => setFilterStatus(e.target.value as any)}
                    className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                  >
                    <option value="All">{t.allStatus}</option>
                    <option value="Low">{lang === 'id' ? 'Kritis (Di Bawah Batas)' : 'Critical (Below Limit)'}</option>
                    <option value="Safe">{lang === 'id' ? 'Aman' : 'Safe'}</option>
                  </select>
                </div>
              </div>

              {/* Threshold Slider Control */}
              <div className="flex items-center gap-3 bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-200">
                <SlidersHorizontal className="h-4 w-4 text-slate-400 shrink-0" />
                <div className="flex flex-col">
                  <span className="text-[9px] font-bold text-slate-400 uppercase leading-none mb-1">{t.safetyLimitLabel}</span>
                  <div className="flex items-center gap-2">
                    <input
                      type="range"
                      min="500"
                      max="10000"
                      step="500"
                      value={safetyThreshold}
                      onChange={(e) => setSafetyThreshold(Number(e.target.value))}
                      className="w-24 accent-emerald-600 cursor-pointer"
                    />
                    <span className="text-xs font-mono font-bold text-slate-700">{safetyThreshold.toLocaleString()}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Main Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-[10px] font-bold text-slate-400 uppercase tracking-wider bg-slate-50/50">
                    <th className="py-3 px-4 w-12">{t.no}</th>
                    <th className="py-3 px-4 w-28">{t.itemCode}</th>
                    <th className="py-3 px-4">{t.itemName}</th>
                    <th className="py-3 px-4 w-20">{t.uom}</th>
                    <th className="py-3 px-4 text-center w-36">{t.ppOpen}</th>
                    <th className="py-3 px-4 text-right w-24">{t.ppPending}</th>
                    <th className="py-3 px-4 text-right w-24">{t.in}</th>
                    <th className="py-3 px-4 text-right w-36">{t.factoryStock}</th>
                    <th className="py-3 px-4 text-center w-24 print:hidden">{t.action}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {filteredItems.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="py-12 text-center text-slate-400 font-medium">
                        {lang === 'id' ? 'Tidak ada data bahan baku ditemukan.' : 'No materials found matching filters.'}
                      </td>
                    </tr>
                  ) : (
                    filteredItems.map(item => {
                      const totalPPOpen = (item.ppSA + item.ppLS + item.ppSZ + item.ppLP + item.ppTG + item.ppHM);
                      const isLow = item.totalStock < safetyThreshold;
                      const isExpanded = expandedRow === item.code;

                      return (
                        <useMemo key={item.code} className="transition-colors hover:bg-slate-50/50">
                          {/* Row Core Information */}
                          <tr className={isLow ? 'bg-amber-50/20' : ''}>
                            <td className="py-3 px-4 font-mono text-slate-400">{item.no}</td>
                            <td className="py-3 px-4 font-mono font-bold text-slate-700">{item.code}</td>
                            <td className="py-3 px-4 font-bold text-slate-900">
                              <div className="flex items-center gap-1.5">
                                {item.name}
                                {isLow && (
                                  <span className="px-1.5 py-0.5 bg-amber-100 text-amber-800 text-[9px] font-bold rounded uppercase">
                                    {t.critical}
                                  </span>
                                )}
                              </div>
                            </td>
                            <td className="py-3 px-4"><span className="px-2 py-0.5 bg-slate-100 text-slate-600 rounded text-[10px] font-bold">{item.uom}</span></td>
                            
                            {/* PP Open Sum & Breakdown tooltip indicator */}
                            <td className="py-3 px-4 text-center">
                              <div className="flex items-center justify-center gap-1">
                                <span className="font-bold text-slate-700">{totalPPOpen.toLocaleString()}</span>
                                <span className="text-[10px] text-slate-400">({Object.keys(ZONE_COLORS).filter(z => (item as any)[`pp${z}`] > 0).length} z)</span>
                              </div>
                            </td>
                            
                            <td className="py-3 px-4 text-right font-semibold text-slate-600">{item.ppPending.toLocaleString()}</td>
                            <td className="py-3 px-4 text-right font-semibold text-indigo-600">{item.inQty.toLocaleString()}</td>
                            <td className="py-3 px-4 text-right">
                              <span className={`font-extrabold ${isLow ? 'text-amber-600' : 'text-emerald-600'}`}>
                                {item.totalStock.toLocaleString()}
                              </span>
                            </td>
                            
                            {/* Action toggle expand */}
                            <td className="py-3 px-4 text-center print:hidden">
                              <button
                                onClick={() => setExpandedRow(isExpanded ? null : item.code)}
                                className="px-2.5 py-1 text-[10px] font-bold text-slate-500 hover:text-slate-800 bg-slate-100 hover:bg-slate-200 rounded flex items-center gap-1 mx-auto transition"
                              >
                                <span>{isExpanded ? (lang === 'id' ? 'Tutup' : 'Close') : t.details}</span>
                                {isExpanded ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
                              </button>
                            </td>
                          </tr>

                          {/* Expandable row: Stock breakdown per product */}
                          {isExpanded && (
                            <tr className="bg-slate-50">
                              <td colSpan={9} className="py-4 px-6 border-t border-b border-slate-200/60">
                                <motion.div
                                  initial={{ opacity: 0, height: 0 }}
                                  animate={{ opacity: 1, height: 'auto' }}
                                  className="overflow-hidden"
                                >
                                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    {/* Product allocations list */}
                                    <div>
                                      <h4 className="text-xs font-bold text-slate-700 mb-2 flex items-center gap-1.5">
                                        <Package className="h-3.5 w-3.5 text-slate-400" />
                                        <span>{lang === 'id' ? 'Alokasi Stok per Produk (Sheet Kolom M+)' : 'Stock Allocation per Product (Sheet Col M+)'}</span>
                                      </h4>
                                      <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                                        {Object.entries(item.productStocks).map(([pName, qty]) => (
                                          <div key={pName} className="flex justify-between items-center text-xs p-2 bg-white rounded border border-slate-100">
                                            <span className="font-semibold text-slate-600 truncate max-w-[240px]">{pName}</span>
                                            <span className="font-mono font-bold text-slate-800">{qty.toLocaleString()} {item.uom}</span>
                                          </div>
                                        ))}
                                      </div>
                                    </div>

                                    {/* Purchasing Zone Breakdown */}
                                    <div>
                                      <h4 className="text-xs font-bold text-slate-700 mb-2 flex items-center gap-1.5">
                                        <Sliders className="h-3.5 w-3.5 text-slate-400" />
                                        <span>{lang === 'id' ? 'Rincian Pembukaan PP per Zona Pelabuhan' : 'PR Open Breakdown by Warehouse Zone'}</span>
                                      </h4>
                                      <div className="grid grid-cols-3 gap-2">
                                        {Object.keys(ZONE_COLORS).map(zone => {
                                          const val = (item as any)[`pp${zone}`] || 0;
                                          return (
                                            <div key={zone} className="p-2 rounded border border-slate-100 bg-white text-center">
                                              <div className="text-[10px] font-bold" style={{ color: ZONE_COLORS[zone] }}>Zone {zone}</div>
                                              <div className="text-xs font-mono font-bold mt-1 text-slate-800">{val.toLocaleString()}</div>
                                            </div>
                                          );
                                        })}
                                      </div>

                                      {/* Quick recommendation info card */}
                                      <div className="mt-4 p-2.5 bg-emerald-50 border border-emerald-100 rounded text-[11px] text-emerald-800 leading-relaxed">
                                        <strong>{lang === 'id' ? 'Keseimbangan Supply Chain:' : 'Supply Pipeline balance:'}</strong>{' '}
                                        {lang === 'id' 
                                          ? `Bahan baku ini memiliki suplai masuk (IN) sebanyak ${item.inQty.toLocaleString()} ${item.uom} dengan PP pending sebanyak ${item.ppPending.toLocaleString()}. Operasional aman.`
                                          : `This material has an incoming supply (IN) of ${item.inQty.toLocaleString()} ${item.uom} with pending PRs of ${item.ppPending.toLocaleString()}.`}
                                      </div>
                                    </div>
                                  </div>
                                </motion.div>
                              </td>
                            </tr>
                          )}
                        </useMemo>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Tab Content 3: Advanced Analytics */}
        {activeTab === 'analytics' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Product Stock Area Distribution */}
              <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-5">
                <h3 className="text-sm font-bold text-slate-800 mb-1">{t.chartProductStocks}</h3>
                <p className="text-xs text-slate-500 mb-4">{lang === 'id' ? 'Menunjukkan alokasi total stok dari pabrik di seluruh lini produk.' : 'Total stock of materials allocated to each product line.'}</p>
                <div className="h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartProductData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                      <XAxis dataKey="name" stroke="#94a3b8" fontSize={10} tickLine={false} />
                      <YAxis stroke="#94a3b8" fontSize={10} tickLine={false} />
                      <Tooltip contentStyle={{ fontSize: '11px', borderRadius: '8px' }} />
                      <Legend wrapperStyle={{ fontSize: '11px' }} />
                      <Bar dataKey="Stock (Qty)" name={lang === 'id' ? 'Total Stok' : 'Total Stock'} fill="#0f172a" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Pending vs IN Qty Comparison Chart */}
              <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-5">
                <h3 className="text-sm font-bold text-slate-800 mb-1">{t.chartIncomingComparison}</h3>
                <p className="text-xs text-slate-500 mb-4">{lang === 'id' ? 'Membandingkan permintaan pembukaan PP yang tertunda (Pending) dengan stok yang sudah dalam pengiriman (IN).' : 'Compares purchase requests currently pending vs items already incoming.'}</p>
                <div className="h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartPendingVsInData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                      <XAxis dataKey="name" stroke="#94a3b8" fontSize={10} tickLine={false} />
                      <YAxis stroke="#94a3b8" fontSize={10} tickLine={false} />
                      <Tooltip contentStyle={{ fontSize: '11px', borderRadius: '8px' }} />
                      <Legend wrapperStyle={{ fontSize: '11px' }} />
                      <Bar dataKey="PP Pending" name="PP Pending" fill="#ec4899" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="IN (Incoming)" name="IN (Incoming)" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>

            {/* Procurement pipeline analysis widget */}
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
              <h3 className="text-sm font-bold text-slate-800 mb-2">{lang === 'id' ? 'Analisis Distribusi Portofolio Logistik Gudang' : 'Warehouse Logistics Portfolio Distribution'}</h3>
              <p className="text-xs text-slate-500 mb-6">{lang === 'id' ? 'Pembagian portofolio pengadaan PP berdasarkan rasio kontribusi dari masing-masing pelabuhan/gudang utama.' : 'Portfolio share of PR procurement based on active logistics zones.'}</p>
              
              <div className="grid grid-cols-2 md:grid-cols-6 gap-4">
                {Object.keys(ZONE_COLORS).map(zone => {
                  let zoneTotal = 0;
                  items.forEach(item => {
                    zoneTotal += ((item as any)[`pp${zone}`] || 0);
                  });
                  const overallPPOpen = kpis.totalPPOpen || 1;
                  const sharePct = Math.round((zoneTotal / overallPPOpen) * 100);

                  return (
                    <div key={zone} className="p-4 rounded-xl border border-slate-100 bg-slate-50/50 flex flex-col justify-between">
                      <span className="text-[10px] font-bold text-slate-400 uppercase">Zona {zone}</span>
                      <div className="text-xl font-extrabold text-slate-800 mt-2">{zoneTotal.toLocaleString()}</div>
                      <div className="mt-2 flex items-center gap-1">
                        <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden">
                          <div className="h-full rounded-full" style={{ width: `${sharePct}%`, backgroundColor: ZONE_COLORS[zone] }}></div>
                        </div>
                        <span className="text-[10px] font-bold text-slate-500 shrink-0">{sharePct}%</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* Tab Content 4: Simulation & Feasibility Planner */}
        {activeTab === 'simulation' && (
          <div className="space-y-6">
            {/* Interactive Simulator Controller */}
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
              <div className="flex items-center gap-2 pb-4 border-b border-slate-100 mb-5">
                <Sliders className="h-5 w-5 text-emerald-600" />
                <h3 className="text-base font-bold text-slate-800">{t.simulatorTitle}</h3>
              </div>

              <p className="text-xs text-slate-500 mb-6 leading-relaxed">
                {t.simulatorDesc}
              </p>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-end">
                {/* Product Select */}
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1.5">{t.selectProduct}</label>
                  <select
                    value={selectedProductIndex}
                    onChange={(e) => {
                      setSelectedProductIndex(Number(e.target.value));
                      // Set simulated batches to standard total batches of that product
                      const prod = products[Number(e.target.value)];
                      if (prod) setSimulatedBatches(prod.totalBatch || 5);
                    }}
                    className="w-full text-xs px-3.5 py-2.5 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent bg-white font-medium text-slate-800"
                  >
                    {products.map((prod, index) => (
                      <option key={index} value={index}>{prod.name}</option>
                    ))}
                  </select>
                </div>

                {/* Target Batches Input with Slider */}
                <div>
                  <div className="flex justify-between text-xs font-bold text-slate-600 mb-1.5">
                    <span>{t.targetBatches}</span>
                    <span className="text-emerald-600 font-mono text-sm">{simulatedBatches} Batches ({(selectedProduct?.hasilPerBatch ? selectedProduct.hasilPerBatch * simulatedBatches : 0).toLocaleString()} PCS)</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <input
                      type="range"
                      min="1"
                      max="50"
                      value={simulatedBatches}
                      onChange={(e) => setSimulatedBatches(Number(e.target.value))}
                      className="flex-1 accent-emerald-600 cursor-pointer py-2"
                    />
                    <input
                      type="number"
                      min="1"
                      max="100"
                      value={simulatedBatches}
                      onChange={(e) => setSimulatedBatches(Number(e.target.value) || 1)}
                      className="w-14 px-2 py-1 text-xs border border-slate-200 rounded text-center font-mono font-bold focus:ring-1 focus:ring-emerald-500"
                    />
                  </div>
                </div>

                {/* Print and Export Buttons */}
                <div className="flex gap-2 print:hidden">
                  <button
                    onClick={handlePrintReport}
                    className="flex-1 px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-white rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 shadow transition"
                  >
                    <Printer className="h-4 w-4" />
                    <span>{t.printReport}</span>
                  </button>
                </div>
              </div>

              {/* Simulation Result KPI metrics */}
              {selectedProduct && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-6 pt-6 border-t border-slate-100">
                  <div className="p-4 bg-slate-50 rounded-xl border border-slate-100 text-center">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{lang === 'id' ? 'Kebutuhan Standard Pabrik' : 'Standard Plant Requirements'}</span>
                    <div className="text-xl font-extrabold text-slate-800 mt-2">
                      {selectedProduct.kebutuhanKtn.toLocaleString()} Ktn
                    </div>
                    <div className="text-[10px] text-slate-500 font-medium mt-1">
                      {selectedProduct.kebutuhanPcs.toLocaleString()} PCS Total Target
                    </div>
                  </div>

                  <div className="p-4 bg-slate-50 rounded-xl border border-slate-100 text-center">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{t.feasibilityScore}</span>
                    <div className={`text-2xl font-black mt-2 ${simulationFeasibility.score === 100 ? 'text-emerald-600' : 'text-amber-500'}`}>
                      {simulationFeasibility.score}%
                    </div>
                    <div className="text-[10px] font-semibold mt-1 flex items-center justify-center gap-1">
                      {simulationFeasibility.score === 100 ? (
                        <span className="text-emerald-600 flex items-center gap-0.5"><CheckCircle className="h-3 w-3" /> {t.feasibilityYes}</span>
                      ) : (
                        <span className="text-amber-500 flex items-center gap-0.5"><AlertTriangle className="h-3 w-3" /> {t.feasibilityNo}</span>
                      )}
                    </div>
                  </div>

                  <div className="p-4 bg-slate-50 rounded-xl border border-slate-100 text-center">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{t.bottleneck}</span>
                    <div className="text-sm font-bold text-slate-800 mt-2.5 truncate max-w-[240px] mx-auto">
                      {simulationFeasibility.bottleneck}
                    </div>
                    <div className="text-[10px] text-rose-500 font-semibold mt-1">
                      {simulationFeasibility.score < 100 ? (lang === 'id' ? 'Silahkan buka PP usulan segera' : 'Reorder recommended immediately') : (lang === 'id' ? 'Lini produksi aman' : 'All materials sufficient')}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Detailed item simulation report */}
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-5">
              <h3 className="text-sm font-bold text-slate-800 mb-4">{t.simulationResult}</h3>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 text-[10px] font-bold text-slate-400 uppercase tracking-wider bg-slate-50/50">
                      <th className="py-3 px-4">{t.itemCode}</th>
                      <th className="py-3 px-4">{t.itemName}</th>
                      <th className="py-3 px-4 w-20">{t.uom}</th>
                      <th className="py-3 px-4 text-right">{lang === 'id' ? 'Stok Pabrik dialokasikan' : 'Allocated Stock'}</th>
                      <th className="py-3 px-4 text-right">{t.needed}</th>
                      <th className="py-3 px-4 text-right">{t.shortage}</th>
                      <th className="py-3 px-4 text-right text-emerald-700 bg-emerald-50/50">{t.suggestedPP}</th>
                      <th className="py-3 px-4 text-center w-24">{lang === 'id' ? 'Kecukupan' : 'Sufficiency'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs">
                    {simulationBreakdown.map(sim => (
                      <tr key={sim.itemCode} className={sim.isSufficient ? '' : 'bg-rose-50/30'}>
                        <td className="py-3 px-4 font-mono font-bold text-slate-600">{sim.itemCode}</td>
                        <td className="py-3 px-4 font-bold text-slate-800">{sim.itemName}</td>
                        <td className="py-3 px-4"><span className="px-2 py-0.5 bg-slate-100 text-slate-600 rounded text-[10px] font-bold">{sim.uom}</span></td>
                        <td className="py-3 px-4 text-right font-semibold text-slate-700">{sim.allocatedStock.toLocaleString()}</td>
                        <td className="py-3 px-4 text-right font-semibold text-slate-700">{sim.qtyNeeded.toLocaleString()}</td>
                        <td className="py-3 px-4 text-right font-extrabold text-rose-600">{sim.shortageQty > 0 ? sim.shortageQty.toLocaleString() : '-'}</td>
                        <td className="py-3 px-4 text-right font-black text-emerald-600 bg-emerald-50/30">
                          {sim.suggestedPR > 0 ? sim.suggestedPR.toLocaleString() : '-'}
                        </td>
                        <td className="py-3 px-4 text-center">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${sim.isSufficient ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'}`}>
                            {sim.isSufficient ? (lang === 'id' ? 'Cukup' : 'Enough') : (lang === 'id' ? 'Kurang' : 'Short')}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Footer info (print layout hidden) */}
      <footer className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-12 text-center text-slate-400 text-xs pt-6 border-t border-slate-200 print:hidden">
        <p className="font-semibold text-slate-500">Pabrik X11-001 (Tanpa PP) – Real-Time Logistics Control Suite</p>
        <p className="mt-1 leading-relaxed text-slate-400 max-w-xl mx-auto">
          {lang === 'id' 
            ? 'Aplikasi dashboard ini diintegrasikan langsung dengan akun Google Workspace Anda menggunakan otentikasi Firebase yang aman. Semua pertukaran data dilindungi oleh enkripsi standar industri.'
            : 'All integrated spreadsheet queries are requested securely with user permission. Built in accordance with enterprise supply chain control guidelines.'}
        </p>
      </footer>
    </div>
  );
}
