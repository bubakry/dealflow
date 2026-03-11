import React, { useState, useMemo } from 'react';
import { 
  Home, 
  FileText, 
  Clock, 
  CheckCircle, 
  Users, 
  Search, 
  Calculator, 
  MessageSquare, 
  Settings, 
  Plus, 
  ArrowLeft,
  TrendingUp,
  DollarSign,
  MapPin,
  Phone,
  Mail,
  Upload,
  Download,
  ChevronRight,
  BarChart3,
  ShieldCheck,
  Zap,
  Paperclip,
  X
} from 'lucide-react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  LineChart,
  Line
} from 'recharts';
import { motion, AnimatePresence } from 'motion/react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { GoogleGenAI } from '@google/genai';

// Utility for tailwind classes
function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// --- Types ---
type View = 'dashboard' | 'properties' | 'contracts' | 'offers' | 'buyers' | 'buyer-match' | 'closed-deals' | 'proof-of-funds' | 'time-clock' | 'settings' | 'ai-evaluate' | 'ai-skip-trace' | 'ai-chat';

interface Property {
  id: string;
  address: string;
  beds: number;
  baths: number;
  sqft: number;
  year: number;
  arv: number;
  status: 'lead' | 'under-contract' | 'closed';
}

interface Buyer {
  id: string;
  name: string;
  email: string;
  phone: string;
  maxPrice: number;
  preferredZip: string;
  minBeds: number;
  type: 'Fix & Flip' | 'Buy & Hold' | 'Institutional';
}

// --- Mock Data ---
const MOCK_BUYERS: Buyer[] = [
  { id: '1', name: 'John Cash', email: 'john@cashhomes.com', phone: '(555) 123-4567', maxPrice: 300000, preferredZip: '73118', minBeds: 3, type: 'Fix & Flip' },
  { id: '2', name: 'Sarah Investor', email: 'sarah@realprop.io', phone: '(555) 987-6543', maxPrice: 500000, preferredZip: '73118', minBeds: 2, type: 'Buy & Hold' },
  { id: '3', name: 'Elite Rentals LLC', email: 'deals@eliterentals.com', phone: '(555) 444-5555', maxPrice: 200000, preferredZip: '73120', minBeds: 3, type: 'Buy & Hold' },
  { id: '4', name: 'Metro Flippers', email: 'info@metroflippers.com', phone: '(555) 222-3333', maxPrice: 400000, preferredZip: '73118', minBeds: 3, type: 'Fix & Flip' },
  { id: '5', name: 'Capital Growth Fund', email: 'acquisitions@capgrowth.com', phone: '(555) 888-9999', maxPrice: 1000000, preferredZip: '73118', minBeds: 2, type: 'Institutional' },
];

const MOCK_TIME_DATA = [
  { name: 'Sun', hours: 0 },
  { name: 'Mon', hours: 4.5 },
  { name: 'Tue', hours: 6.2 },
  { name: 'Wed', hours: 3.8 },
  { name: 'Thu', hours: 7.1 },
  { name: 'Fri', hours: 5.5 },
  { name: 'Sat', hours: 2.0 },
];

const MOCK_DEALS_DATA = [
  { month: 'Jan', profit: 12000 },
  { month: 'Feb', profit: 18500 },
  { month: 'Mar', profit: 15000 },
  { month: 'Apr', profit: 22000 },
];

// --- Components ---

const Card = ({ children, className, ...props }: { children: React.ReactNode; className?: string; [key: string]: any }) => (
  <div className={cn("bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden", className)} {...props}>
    {children}
  </div>
);

const Button = ({ 
  children, 
  onClick, 
  variant = 'primary', 
  className,
  icon: Icon,
  disabled
}: { 
  children: React.ReactNode; 
  onClick?: () => void; 
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost';
  className?: string;
  icon?: any;
  disabled?: boolean;
}) => {
  const variants = {
    primary: "bg-emerald-800 text-white hover:bg-emerald-900 disabled:opacity-50 disabled:cursor-not-allowed",
    secondary: "bg-emerald-50 text-emerald-800 hover:bg-emerald-100 disabled:opacity-50 disabled:cursor-not-allowed",
    outline: "border border-gray-200 text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed",
    ghost: "text-gray-600 hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed"
  };

  return (
    <button 
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "flex items-center justify-center gap-2 px-4 py-2 rounded-xl font-medium transition-all active:scale-95",
        variants[variant],
        className
      )}
    >
      {Icon && <Icon size={18} />}
      {children}
    </button>
  );
};

const StatCard = ({ label, value, icon: Icon, trend }: { label: string; value: string; icon: any; trend?: string }) => (
  <Card className="p-6 flex items-start justify-between">
    <div>
      <p className="text-sm font-medium text-gray-500 mb-1">{label}</p>
      <h3 className="text-2xl font-bold text-gray-900">{value}</h3>
      {trend && <p className="text-xs text-emerald-600 font-medium mt-1">{trend}</p>}
    </div>
    <div className="p-3 bg-emerald-50 rounded-xl text-emerald-700">
      <Icon size={20} />
    </div>
  </Card>
);

// --- Main App Component ---

export default function App() {
  const [currentView, setCurrentView] = useState<View>('dashboard');
  const [isClockedIn, setIsClockedIn] = useState(false);
  const [wholesaleFee, setWholesaleFee] = useState(15000);
  const [analysisData, setAnalysisData] = useState({
    address: '',
    beds: 3,
    baths: 2,
    year: 1985,
    sqft: 1500,
    arv: 250000
  });

  const calculations = useMemo(() => {
    const { sqft, arv } = analysisData;
    const repairScenarios = {
      light: 20 * sqft,
      medium: 40 * sqft,
      heavy: 75 * sqft
    };

    const maxOffers = {
      light: (arv * 0.7) - repairScenarios.light - wholesaleFee,
      medium: (arv * 0.7) - repairScenarios.medium - wholesaleFee,
      heavy: (arv * 0.7) - repairScenarios.heavy - wholesaleFee
    };

    return { repairScenarios, maxOffers };
  }, [analysisData, wholesaleFee]);

  const renderDashboard = () => (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Good afternoon, Investor</h1>
          <p className="text-gray-500">Here's your pipeline at a glance.</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" icon={Settings} onClick={() => setCurrentView('settings')}>Settings</Button>
          <div className="w-10 h-10 rounded-full bg-emerald-800 text-white flex items-center justify-center font-bold">I</div>
        </div>
      </div>

      {/* Quick Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {[
          { id: 'properties', label: 'Properties', icon: Home, count: '12' },
          { id: 'contracts', label: 'Contracts', icon: FileText, count: '3' },
          { id: 'offers', label: 'Offers', icon: Zap, count: '8' },
          { id: 'proof-of-funds', label: 'Proof of Funds', icon: ShieldCheck, count: '2' },
          { id: 'buyer-match', label: 'Buyer Match', icon: Users, count: 'Match' },
          { id: 'closed-deals', label: 'Closed', icon: CheckCircle, count: '24' },
        ].map((item) => (
          <button 
            key={item.id}
            onClick={() => setCurrentView(item.id as View)}
            className="flex items-center gap-3 p-4 bg-white rounded-2xl border border-gray-100 shadow-sm hover:border-emerald-200 transition-all group"
          >
            <div className="p-2 bg-gray-50 rounded-lg text-gray-400 group-hover:bg-emerald-50 group-hover:text-emerald-600 transition-colors">
              <item.icon size={20} />
            </div>
            <div className="text-left">
              <p className="text-xs font-medium text-gray-500">{item.label}</p>
              <p className="text-lg font-bold text-gray-900">{item.count}</p>
            </div>
          </button>
        ))}
      </div>

      {/* Tool Tabs */}
      <div className="flex bg-gray-100 p-1 rounded-2xl w-fit mx-auto">
        {[
          { id: 'ai-evaluate', label: 'AI Evaluate' },
          { id: 'ai-skip-trace', label: 'AI Skip Trace' },
          { id: 'calculator', label: 'Calculator' },
          { id: 'ai-chat', label: 'AI Chat' },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setCurrentView(tab.id as View)}
            className={cn(
              "px-8 py-2.5 rounded-xl text-sm font-semibold transition-all",
              currentView === tab.id ? "bg-emerald-800 text-white shadow-sm" : "text-gray-500 hover:text-gray-700"
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Main Content Area (Dynamic based on currentView if on dashboard) */}
      <Card className="p-8 min-h-[400px]">
        {currentView === 'dashboard' || currentView === 'ai-evaluate' ? (
          <div className="max-w-4xl mx-auto space-y-8">
            <div className="relative">
              <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none text-gray-400">
                <MapPin size={20} />
              </div>
              <input 
                type="text" 
                placeholder="Enter property address..." 
                className="w-full pl-12 pr-32 py-4 bg-gray-50 border border-gray-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all text-lg"
                value={analysisData.address}
                onChange={(e) => setAnalysisData({...analysisData, address: e.target.value})}
              />
              <div className="absolute right-2 inset-y-2">
                <Button className="h-full px-8">Analyze</Button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="space-y-2">
                <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">After Repair Value (ARV)</label>
                <div className="relative">
                  <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
                  <input 
                    type="number" 
                    className="w-full pl-8 pr-4 py-3 bg-white border border-gray-200 rounded-xl font-bold text-xl"
                    value={analysisData.arv}
                    onChange={(e) => setAnalysisData({...analysisData, arv: Number(e.target.value)})}
                  />
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">Square Footage</label>
                <input 
                  type="number" 
                  className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl font-bold text-xl"
                  value={analysisData.sqft}
                  onChange={(e) => setAnalysisData({...analysisData, sqft: Number(e.target.value)})}
                />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">Wholesale Fee</label>
                <div className="relative">
                  <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
                  <input 
                    type="number" 
                    className="w-full pl-8 pr-4 py-3 bg-white border border-gray-200 rounded-xl font-bold text-xl"
                    value={wholesaleFee}
                    onChange={(e) => setWholesaleFee(Number(e.target.value))}
                  />
                </div>
              </div>
            </div>

            <div className="border-t border-gray-100 pt-8">
              <h3 className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-6">Investment Scenarios (70% Rule)</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {[
                  { label: 'Light', price: '$20/sqft', repairs: calculations.repairScenarios.light, offer: calculations.maxOffers.light, color: 'bg-emerald-500' },
                  { label: 'Medium', price: '$40/sqft', repairs: calculations.repairScenarios.medium, offer: calculations.maxOffers.medium, color: 'bg-amber-500' },
                  { label: 'Heavy', price: '$75/sqft', repairs: calculations.repairScenarios.heavy, offer: calculations.maxOffers.heavy, color: 'bg-rose-500' },
                ].map((scenario) => (
                  <div key={scenario.label} className="p-6 rounded-2xl border border-gray-100 bg-gray-50/50">
                    <div className="flex items-center gap-2 mb-4">
                      <div className={cn("w-2 h-2 rounded-full", scenario.color)} />
                      <span className="font-bold text-gray-900">{scenario.label}</span>
                      <span className="text-xs text-gray-500 ml-auto">{scenario.price}</span>
                    </div>
                    <div className="space-y-4">
                      <div>
                        <p className="text-xs text-gray-500 uppercase font-bold">Repairs</p>
                        <p className="text-lg font-bold text-gray-900">${scenario.repairs.toLocaleString()}</p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-500 uppercase font-bold">Max Offer</p>
                        <p className="text-2xl font-black text-emerald-700">${Math.max(0, scenario.offer).toLocaleString()}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : currentView === 'ai-skip-trace' ? (
          <div className="max-w-2xl mx-auto space-y-6">
            <h2 className="text-xl font-bold text-gray-900">AI Skip Trace</h2>
            <p className="text-gray-500">Find property owner contact information instantly.</p>
            <div className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">Street Address</label>
                <input type="text" placeholder="123 Main St" className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl" />
              </div>
              <div className="grid grid-cols-3 gap-4">
                <div className="col-span-1 space-y-2">
                  <label className="text-sm font-medium text-gray-700">City</label>
                  <input type="text" placeholder="City" className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl" />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-gray-700">State</label>
                  <input type="text" placeholder="ST" className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl" />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-gray-700">Zip</label>
                  <input type="text" placeholder="00000" className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl" />
                </div>
              </div>
              <Button className="w-full py-4 text-lg" icon={Search}>Skip Trace</Button>
              <p className="text-center text-xs text-gray-400">9 credits remaining</p>
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <div className="w-20 h-20 bg-gray-50 rounded-full flex items-center justify-center text-gray-300 mb-4">
              <Zap size={40} />
            </div>
            <h3 className="text-xl font-bold text-gray-900">Module Coming Soon</h3>
            <p className="text-gray-500 max-w-xs">We're currently building out this functionality to provide you with the best experience.</p>
            <Button variant="outline" className="mt-6" onClick={() => setCurrentView('dashboard')}>Back to Dashboard</Button>
          </div>
        )}
      </Card>
    </div>
  );

  const renderProperties = () => (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button onClick={() => setCurrentView('dashboard')} className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
            <ArrowLeft size={20} />
          </button>
          <h1 className="text-2xl font-bold text-gray-900">Property Management</h1>
        </div>
        <Button icon={Plus}>Add Property</Button>
      </div>
      
      <Card className="p-12 text-center">
        <div className="w-16 h-16 bg-gray-50 rounded-2xl flex items-center justify-center text-gray-400 mx-auto mb-4">
          <Home size={32} />
        </div>
        <h3 className="text-lg font-bold text-gray-900">No Properties Yet</h3>
        <p className="text-gray-500 mb-6">Start by adding your first property to begin building your portfolio.</p>
        <Button icon={Plus}>Add Your First Property</Button>
      </Card>
    </div>
  );

  const renderTimeClock = () => (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button onClick={() => setCurrentView('dashboard')} className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
            <ArrowLeft size={20} />
          </button>
          <h1 className="text-2xl font-bold text-gray-900">Time Clock</h1>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="p-8 flex flex-col items-center justify-center text-center lg:col-span-1">
          <Clock size={48} className="text-gray-300 mb-4" />
          <h3 className="text-lg font-bold text-gray-900 mb-1">Time Clock</h3>
          <p className="text-gray-500 mb-6">Track your working hours</p>
          <p className="text-sm font-medium text-gray-400 mb-4">Not currently clocked in</p>
          <Button 
            className={cn("w-full py-4 text-lg", isClockedIn ? "bg-rose-600 hover:bg-rose-700" : "bg-emerald-800")}
            onClick={() => setIsClockedIn(!isClockedIn)}
          >
            {isClockedIn ? 'Clock Out' : 'Clock In'}
          </Button>
        </Card>

        <Card className="p-6 lg:col-span-2">
          <div className="flex items-center justify-between mb-6">
            <h3 className="font-bold text-gray-900 flex items-center gap-2">
              <BarChart3 size={18} className="text-emerald-600" />
              This Week
            </h3>
            <p className="text-sm text-gray-500">Total: 28.8 hours</p>
          </div>
          <div className="h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={MOCK_TIME_DATA}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f3f4f6" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fontSize: 12, fill: '#9ca3af'}} dy={10} />
                <YAxis axisLine={false} tickLine={false} tick={{fontSize: 12, fill: '#9ca3af'}} />
                <Tooltip 
                  cursor={{fill: '#f9fafb'}}
                  contentStyle={{borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)'}}
                />
                <Bar dataKey="hours" fill="#065f46" radius={[4, 4, 0, 0]} barSize={32} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      <Card className="p-6">
        <h3 className="font-bold text-gray-900 mb-4">Recent Sessions</h3>
        <div className="space-y-4">
          {[
            { date: 'Today', duration: '5.5 hrs', status: 'Completed' },
            { date: 'Yesterday', duration: '7.1 hrs', status: 'Completed' },
            { date: 'Mar 7, 2026', duration: '3.8 hrs', status: 'Completed' },
          ].map((session, i) => (
            <div key={i} className="flex items-center justify-between p-4 rounded-xl hover:bg-gray-50 transition-colors">
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 bg-emerald-50 rounded-full flex items-center justify-center text-emerald-600">
                  <Clock size={18} />
                </div>
                <div>
                  <p className="font-bold text-gray-900">{session.date}</p>
                  <p className="text-xs text-gray-500">Regular Session</p>
                </div>
              </div>
              <div className="text-right">
                <p className="font-bold text-gray-900">{session.duration}</p>
                <p className="text-xs text-emerald-600 font-medium">{session.status}</p>
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );

  const renderClosedDeals = () => (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button onClick={() => setCurrentView('dashboard')} className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
            <ArrowLeft size={20} />
          </button>
          <h1 className="text-2xl font-bold text-gray-900">Closed Deals</h1>
        </div>
        <Button icon={Plus}>Add Closed Deal</Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        <StatCard label="This Month" value="$12,000" icon={TrendingUp} trend="+12% from last month" />
        <StatCard label="This Quarter" value="$45,500" icon={BarChart3} trend="+5% from last quarter" />
        <StatCard label="This Year" value="$158,000" icon={TrendingUp} trend="+18% from last year" />
        <StatCard label="Total Profit" value="$342,000" icon={DollarSign} />
        <StatCard label="Total Deals" value="24" icon={FileText} />
        <StatCard label="Avg. Deal" value="$14,250" icon={CheckCircle} />
      </div>

      <Card className="p-6">
        <div className="flex items-center justify-between mb-8">
          <h3 className="font-bold text-gray-900">Profit Overview</h3>
          <select className="bg-gray-50 border border-gray-200 rounded-lg px-3 py-1.5 text-sm font-medium">
            <option>Last 6 Months</option>
            <option>This Year</option>
          </select>
        </div>
        <div className="h-[300px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={MOCK_DEALS_DATA}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f3f4f6" />
              <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{fontSize: 12, fill: '#9ca3af'}} dy={10} />
              <YAxis axisLine={false} tickLine={false} tick={{fontSize: 12, fill: '#9ca3af'}} />
              <Tooltip 
                contentStyle={{borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)'}}
              />
              <Line type="monotone" dataKey="profit" stroke="#065f46" strokeWidth={3} dot={{fill: '#065f46', r: 6}} activeDot={{r: 8}} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </Card>

      <Card className="overflow-hidden">
        <div className="p-6 border-b border-gray-100">
          <h3 className="font-bold text-gray-900">Recent Transactions</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-gray-50 text-xs font-bold text-gray-400 uppercase tracking-wider">
                <th className="px-6 py-4">Property</th>
                <th className="px-6 py-4">Date</th>
                <th className="px-6 py-4">Buyer</th>
                <th className="px-6 py-4 text-right">Profit</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {[
                { property: '1442 NW 46th St', date: 'Mar 02, 2026', buyer: 'CashFlow Homes LLC', profit: '$15,000' },
                { property: '882 Oak Avenue', date: 'Feb 15, 2026', buyer: 'Sarah Jenkins', profit: '$12,500' },
                { property: '312 Pine Road', date: 'Jan 28, 2026', buyer: 'RealProp Group', profit: '$18,200' },
              ].map((deal, i) => (
                <tr key={i} className="hover:bg-gray-50 transition-colors">
                  <td className="px-6 py-4 font-bold text-gray-900">{deal.property}</td>
                  <td className="px-6 py-4 text-sm text-gray-500">{deal.date}</td>
                  <td className="px-6 py-4 text-sm text-gray-600">{deal.buyer}</td>
                  <td className="px-6 py-4 text-right font-bold text-emerald-700">{deal.profit}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );

  const renderContracts = () => (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button onClick={() => setCurrentView('dashboard')} className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
            <ArrowLeft size={20} />
          </button>
          <h1 className="text-2xl font-bold text-gray-900">Contracts</h1>
        </div>
        <Button variant="outline" icon={Download}>Download</Button>
      </div>

      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold text-gray-900">Active Contracts</h2>
        <Button icon={Plus}>Add Deal</Button>
      </div>
      
      <Card className="p-20 text-center">
        <div className="w-16 h-16 bg-gray-50 rounded-2xl flex items-center justify-center text-gray-400 mx-auto mb-4">
          <FileText size={32} />
        </div>
        <h3 className="text-lg font-bold text-gray-900">No Active Contracts</h3>
        <p className="text-gray-500 mb-6">Start by adding your active contract.</p>
        <Button icon={Plus}>Add Your Active Contract</Button>
      </Card>
    </div>
  );

  const renderAIChat = () => {
    const [messages, setMessages] = useState<{ role: 'user' | 'ai', content: string, file?: { name: string, data: string, mimeType: string } }[]>([
      { role: 'ai', content: 'Hello! I am your WholesalerPro AI assistant. How can I help you with your real estate deals today? You can also upload property documents (like inspection reports or ARV analysis) for me to review.' }
    ]);
    const [input, setInput] = useState('');
    const [selectedFile, setSelectedFile] = useState<{ name: string, data: string, mimeType: string } | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const fileInputRef = React.useRef<HTMLInputElement>(null);

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;

      const reader = new FileReader();
      reader.onloadend = () => {
        const base64String = (reader.result as string).split(',')[1];
        setSelectedFile({
          name: file.name,
          data: base64String,
          mimeType: file.type
        });
      };
      reader.readAsDataURL(file);
    };

    const handleSend = async () => {
      if (!input.trim() && !selectedFile) return;
      
      const userMessage = { role: 'user' as const, content: input, file: selectedFile || undefined };
      setMessages(prev => [...prev, userMessage]);
      setInput('');
      setSelectedFile(null);
      setIsLoading(true);

      try {
        const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY as string });
        
        const parts: any[] = [];
        if (userMessage.file) {
          parts.push({
            inlineData: {
              data: userMessage.file.data,
              mimeType: userMessage.file.mimeType
            }
          });
        }
        if (userMessage.content) {
          parts.push({ text: userMessage.content });
        }

        const response = await ai.models.generateContent({
          model: 'gemini-3-flash-preview',
          contents: { parts },
          config: {
            systemInstruction: "You are a helpful real estate wholesaler assistant. You help analyze deals, review inspection reports, and provide ARV insights."
          }
        });

        setMessages(prev => [...prev, { role: 'ai', content: response.text || 'I could not process that request.' }]);
      } catch (error) {
        console.error("AI Error:", error);
        setMessages(prev => [...prev, { role: 'ai', content: 'Sorry, I encountered an error processing your request.' }]);
      } finally {
        setIsLoading(false);
      }
    };

    return (
      <div className="space-y-6">
        <div className="flex items-center gap-4">
          <button onClick={() => setCurrentView('dashboard')} className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
            <ArrowLeft size={20} />
          </button>
          <h1 className="text-2xl font-bold text-gray-900">AI Real Estate Chat</h1>
        </div>
        <Card className="flex flex-col h-[600px]">
          <div className="flex-1 overflow-y-auto p-6 space-y-4">
            {messages.map((msg, i) => (
              <div key={i} className={cn("flex", msg.role === 'user' ? "justify-end" : "justify-start")}>
                <div className={cn(
                  "max-w-[80%] p-4 rounded-2xl text-sm",
                  msg.role === 'user' ? "bg-emerald-800 text-white rounded-tr-none" : "bg-gray-100 text-gray-800 rounded-tl-none"
                )}>
                  {msg.file && (
                    <div className="flex items-center gap-2 mb-2 p-2 bg-black/10 rounded-lg text-xs font-medium">
                      <Paperclip size={14} />
                      <span className="truncate">{msg.file.name}</span>
                    </div>
                  )}
                  {msg.content}
                </div>
              </div>
            ))}
            {isLoading && (
              <div className="flex justify-start">
                <div className="max-w-[80%] p-4 rounded-2xl text-sm bg-gray-100 text-gray-800 rounded-tl-none flex items-center gap-2">
                  <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" />
                  <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }} />
                  <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.4s' }} />
                </div>
              </div>
            )}
          </div>
          
          <div className="p-4 border-t border-gray-100 flex flex-col gap-2">
            {selectedFile && (
              <div className="flex items-center gap-2 p-2 bg-emerald-50 text-emerald-800 rounded-lg text-sm w-fit">
                <Paperclip size={16} />
                <span className="truncate max-w-[200px]">{selectedFile.name}</span>
                <button onClick={() => setSelectedFile(null)} className="p-1 hover:bg-emerald-100 rounded-full">
                  <X size={14} />
                </button>
              </div>
            )}
            <div className="flex gap-2 items-center">
              <input 
                type="file" 
                ref={fileInputRef} 
                onChange={handleFileChange} 
                className="hidden" 
                accept="image/*,application/pdf"
              />
              <button 
                onClick={() => fileInputRef.current?.click()}
                className="p-3 text-gray-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-xl transition-colors"
                title="Attach Document"
              >
                <Paperclip size={20} />
              </button>
              <input 
                type="text" 
                placeholder="Ask anything or describe the attached document..." 
                className="flex-1 px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                disabled={isLoading}
              />
              <Button onClick={handleSend} disabled={isLoading || (!input.trim() && !selectedFile)}>Send</Button>
            </div>
          </div>
        </Card>
      </div>
    );
  };

  const renderProofOfFunds = () => (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <button onClick={() => setCurrentView('dashboard')} className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
          <ArrowLeft size={20} />
        </button>
        <h1 className="text-2xl font-bold text-gray-900">Proof of Funds</h1>
      </div>
      
      <Card className="p-12 text-center max-w-2xl mx-auto">
        <div className="w-16 h-16 bg-emerald-50 rounded-2xl flex items-center justify-center text-emerald-600 mx-auto mb-4">
          <ShieldCheck size={32} />
        </div>
        <h3 className="text-xl font-bold text-gray-900">Generate Proof of Funds</h3>
        <p className="text-gray-500 mt-2 mb-8">Instantly generate a Proof of Funds letter for your offers. Our network of lenders provides the credibility you need to get your deals accepted.</p>
        <div className="space-y-4">
          <Button className="w-full py-4 text-lg" icon={Plus}>Request New POF Letter</Button>
          <p className="text-xs text-gray-400">Letters are typically generated within 60 seconds.</p>
        </div>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="p-6">
          <h4 className="font-bold text-gray-900 mb-4">Recent Letters</h4>
          <div className="space-y-4">
            {[
              { address: '123 Main St', date: 'Mar 10, 2026', amount: '$250,000' },
              { address: '456 Oak Ave', date: 'Mar 05, 2026', amount: '$185,000' },
            ].map((letter, i) => (
              <div key={i} className="flex items-center justify-between p-4 bg-gray-50 rounded-xl">
                <div>
                  <p className="font-bold text-gray-900">{letter.address}</p>
                  <p className="text-xs text-gray-500">{letter.date} • {letter.amount}</p>
                </div>
                <Button variant="outline" icon={Download}>PDF</Button>
              </div>
            ))}
          </div>
        </Card>
        <Card className="p-6">
          <h4 className="font-bold text-gray-900 mb-4">Lender Network</h4>
          <div className="space-y-4">
            <div className="p-4 border border-emerald-100 bg-emerald-50/30 rounded-xl">
              <p className="font-bold text-emerald-900">Preferred Funding Group</p>
              <p className="text-xs text-emerald-700">Active • Verified Partner</p>
            </div>
            <div className="p-4 border border-gray-100 bg-gray-50/30 rounded-xl">
              <p className="font-bold text-gray-900">National Capital Partners</p>
              <p className="text-xs text-gray-500">Active • Verified Partner</p>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );

  const renderBuyerMatch = () => {
    const [matchData, setMatchData] = useState({
      name: '',
      email: '',
      address: '',
      zip: '',
      price: 0,
      beds: 3,
      sqft: 0,
      comments: ''
    });
    const [matchedBuyers, setMatchedBuyers] = useState<Buyer[]>([]);
    const [isMatching, setIsMatching] = useState(false);
    const [submitted, setSubmitted] = useState(false);

    const handleMatch = () => {
      setIsMatching(true);
      // Simulate matching process
      setTimeout(() => {
        const filtered = MOCK_BUYERS.filter(buyer => {
          const priceMatch = matchData.price <= buyer.maxPrice;
          const zipMatch = buyer.preferredZip === '' || matchData.zip.includes(buyer.preferredZip);
          const bedsMatch = matchData.beds >= buyer.minBeds;
          return priceMatch && zipMatch && bedsMatch;
        });
        setMatchedBuyers(filtered);
        setIsMatching(false);
        setSubmitted(true);
      }, 1500);
    };

    if (submitted) {
      return (
        <div className="space-y-6">
          <div className="flex items-center gap-4">
            <button onClick={() => setSubmitted(false)} className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
              <ArrowLeft size={20} />
            </button>
            <h1 className="text-2xl font-bold text-gray-900">Matched Buyers</h1>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {matchedBuyers.map((buyer) => (
              <Card key={buyer.id} className="p-6 hover:border-emerald-200 transition-all">
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h4 className="font-bold text-gray-900 text-lg">{buyer.name}</h4>
                    <span className="inline-block px-2 py-1 bg-emerald-50 text-emerald-700 text-[10px] font-bold rounded uppercase tracking-wider">
                      {buyer.type}
                    </span>
                  </div>
                  <Button variant="outline" className="text-xs py-1.5 h-auto">View Profile</Button>
                </div>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div className="flex items-center gap-2 text-gray-500">
                    <DollarSign size={14} />
                    <span>Up to ${buyer.maxPrice.toLocaleString()}</span>
                  </div>
                  <div className="flex items-center gap-2 text-gray-500">
                    <MapPin size={14} />
                    <span>Zip: {buyer.preferredZip}</span>
                  </div>
                </div>
                <div className="mt-4 pt-4 border-t border-gray-50 flex gap-4">
                  <button className="flex items-center gap-2 text-xs font-medium text-gray-400 hover:text-emerald-600 transition-colors">
                    <Phone size={14} /> Call
                  </button>
                  <button className="flex items-center gap-2 text-xs font-medium text-gray-400 hover:text-emerald-600 transition-colors">
                    <Mail size={14} /> Email
                  </button>
                </div>
              </Card>
            ))}
            {matchedBuyers.length === 0 && (
              <Card className="col-span-full p-20 text-center">
                <div className="w-16 h-16 bg-gray-50 rounded-2xl flex items-center justify-center text-gray-300 mx-auto mb-4">
                  <Users size={32} />
                </div>
                <h3 className="text-xl font-bold text-gray-900">No Direct Matches Found</h3>
                <p className="text-gray-500 mt-2">We couldn't find a direct match for these criteria, but our team will review your deal manually.</p>
                <Button className="mt-8" onClick={() => setSubmitted(false)}>Adjust Criteria</Button>
              </Card>
            )}
          </div>
        </div>
      );
    }

    return (
      <div className="space-y-6">
        <div className="flex items-center gap-4">
          <button onClick={() => setCurrentView('dashboard')} className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
            <ArrowLeft size={20} />
          </button>
          <h1 className="text-2xl font-bold text-gray-900">Buyer Match</h1>
        </div>
        
        <Card className="p-8 max-w-4xl mx-auto space-y-8">
          <div className="flex items-start gap-4">
            <div className="w-10 h-10 bg-gray-50 rounded-lg flex items-center justify-center text-gray-900 border border-gray-100">
              <Home size={20} />
            </div>
            <div>
              <h2 className="text-xl font-bold text-gray-900">Submit Your Deal to Be Matched with a Cash Buyer</h2>
              <p className="text-sm text-gray-500">Fill out property details to get matched with qualified cash buyers</p>
            </div>
          </div>

          <div className="bg-emerald-50 p-6 rounded-2xl border border-emerald-100">
            <h3 className="font-bold text-emerald-900 mb-2">Joint Venture with DealFlow AI Buyer Network</h3>
            <p className="text-sm text-emerald-800/80 leading-relaxed">
              Partner with our extensive network of qualified cash buyers to help close your deals faster. When you submit a property through our Buyer Match system, we'll connect you with pre-vetted investors actively looking for properties that match your criteria. Let our network help you close more deals with confidence.
            </p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">Your Name *</label>
              <input 
                type="text" 
                placeholder="John Smith" 
                className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                value={matchData.name}
                onChange={(e) => setMatchData({...matchData, name: e.target.value})}
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">Your Email *</label>
              <input 
                type="email" 
                placeholder="john@example.com" 
                className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                value={matchData.email}
                onChange={(e) => setMatchData({...matchData, email: e.target.value})}
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">Property Address *</label>
              <input 
                type="text" 
                placeholder="123 Main St, City, State 12345" 
                className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                value={matchData.address}
                onChange={(e) => setMatchData({...matchData, address: e.target.value})}
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">Bedrooms *</label>
              <input 
                type="number" 
                placeholder="3" 
                className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                value={matchData.beds}
                onChange={(e) => setMatchData({...matchData, beds: Number(e.target.value)})}
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">Square Footage *</label>
              <input 
                type="number" 
                placeholder="1500" 
                className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                value={matchData.sqft}
                onChange={(e) => setMatchData({...matchData, sqft: Number(e.target.value)})}
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">Under Contract Price *</label>
              <input 
                type="number" 
                placeholder="150000" 
                className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                value={matchData.price}
                onChange={(e) => setMatchData({...matchData, price: Number(e.target.value)})}
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700">Property Images</label>
            <div className="border border-dashed border-gray-200 rounded-2xl p-12 text-center hover:border-emerald-500 transition-colors cursor-pointer bg-white">
              <div className="w-12 h-12 bg-gray-50 rounded-xl flex items-center justify-center text-gray-400 mx-auto mb-4">
                <Upload size={24} />
              </div>
              <p className="text-sm font-bold text-gray-900">Drag & drop images here, or click to select</p>
              <p className="text-xs text-gray-400 mt-1">0/10 images • PNG, JPG, WEBP up to 20MB each</p>
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700">Additional Comments</label>
            <textarea 
              placeholder="Add any additional details about the property..." 
              className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl h-32 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              value={matchData.comments}
              onChange={(e) => setMatchData({...matchData, comments: e.target.value})}
            ></textarea>
          </div>

          <Button 
            className="w-full py-4 text-lg" 
            onClick={handleMatch}
            disabled={isMatching}
          >
            {isMatching ? 'Searching Network...' : 'Find Matching Buyers'}
          </Button>
        </Card>
      </div>
    );
  };

  const renderCalculator = () => (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <button onClick={() => setCurrentView('dashboard')} className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
          <ArrowLeft size={20} />
        </button>
        <h1 className="text-2xl font-bold text-gray-900">Manual Calculator</h1>
      </div>
      <Card className="p-8 max-w-4xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <h3 className="font-bold text-gray-900">Manual Calculator</h3>
          <span className="text-xs font-bold text-gray-400 uppercase tracking-widest">70% Rule</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-8">
          <div className="space-y-2">
            <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">SQ FT *</label>
            <input 
              type="number" 
              className="w-full px-6 py-4 bg-gray-50 border border-gray-200 rounded-2xl text-2xl font-black"
              value={analysisData.sqft}
              onChange={(e) => setAnalysisData({...analysisData, sqft: Number(e.target.value)})}
            />
          </div>
          <div className="space-y-2">
            <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">ARV *</label>
            <div className="relative">
              <DollarSign className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={24} />
              <input 
                type="number" 
                className="w-full pl-12 pr-6 py-4 bg-gray-50 border border-gray-200 rounded-2xl text-2xl font-black text-emerald-700"
                value={analysisData.arv}
                onChange={(e) => setAnalysisData({...analysisData, arv: Number(e.target.value)})}
              />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          <div className="p-4 bg-gray-50 rounded-xl text-center border border-gray-100 focus-within:ring-2 focus-within:ring-emerald-500/20 focus-within:border-emerald-200 transition-all">
            <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">Beds</label>
            <input 
              type="number" 
              className="w-full bg-transparent text-center font-bold text-gray-900 focus:outline-none"
              value={analysisData.beds}
              onChange={(e) => setAnalysisData({...analysisData, beds: Number(e.target.value)})}
            />
          </div>
          <div className="p-4 bg-gray-50 rounded-xl text-center border border-gray-100 focus-within:ring-2 focus-within:ring-emerald-500/20 focus-within:border-emerald-200 transition-all">
            <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">Baths</label>
            <input 
              type="number" 
              className="w-full bg-transparent text-center font-bold text-gray-900 focus:outline-none"
              value={analysisData.baths}
              onChange={(e) => setAnalysisData({...analysisData, baths: Number(e.target.value)})}
            />
          </div>
          <div className="p-4 bg-gray-50 rounded-xl text-center border border-gray-100 focus-within:ring-2 focus-within:ring-emerald-500/20 focus-within:border-emerald-200 transition-all">
            <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">Year</label>
            <input 
              type="number" 
              className="w-full bg-transparent text-center font-bold text-gray-900 focus:outline-none"
              value={analysisData.year}
              onChange={(e) => setAnalysisData({...analysisData, year: Number(e.target.value)})}
            />
          </div>
          <div className="p-4 bg-gray-50 rounded-xl text-center border border-gray-100 focus-within:ring-2 focus-within:ring-emerald-500/20 focus-within:border-emerald-200 transition-all">
            <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">$/SQFT</label>
            <input 
              type="number" 
              className="w-full bg-transparent text-center font-bold text-gray-900 focus:outline-none"
              value={Math.round(analysisData.arv / analysisData.sqft || 0)}
              onChange={(e) => setAnalysisData({...analysisData, arv: Number(e.target.value) * analysisData.sqft})}
            />
          </div>
        </div>

        <Button className="w-full py-4 text-lg bg-emerald-800/50 cursor-not-allowed">Calculate Offers</Button>
      </Card>
    </div>
  );

  const renderOffers = () => {
    const [offerType, setOfferType] = useState<'on-market' | 'off-market' | 'saved'>('on-market');
    
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-4">
          <button onClick={() => setCurrentView('dashboard')} className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
            <ArrowLeft size={20} />
          </button>
          <h1 className="text-2xl font-bold text-gray-900">Messages & Offers</h1>
        </div>

        <div className="flex bg-gray-100 p-1 rounded-2xl w-fit mx-auto">
          {[
            { id: 'on-market', label: 'On Market' },
            { id: 'off-market', label: 'Off Market' },
            { id: 'saved', label: 'Saved (0)' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setOfferType(tab.id as any)}
              className={cn(
                "px-8 py-2 rounded-xl text-sm font-semibold transition-all",
                offerType === tab.id ? "bg-white text-gray-900 shadow-sm" : "text-gray-500 hover:text-gray-700"
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <Card className="p-8 max-w-3xl mx-auto">
          {offerType === 'saved' ? (
            <div className="text-center py-12">
              <FileText size={48} className="text-gray-200 mx-auto mb-4" />
              <h3 className="text-lg font-bold text-gray-900">No saved offers yet</h3>
              <p className="text-gray-500">Generate and save offers from the other tabs</p>
            </div>
          ) : (
            <div className="space-y-6">
              <h2 className="text-xl font-bold text-gray-900">{offerType === 'on-market' ? 'On Market Deal Message' : 'Off Market Deal Message'}</h2>
              <p className="text-gray-500 text-sm">Complete the details to generate a professional message.</p>
              
              <div className="space-y-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-gray-700">{offerType === 'on-market' ? "Realtor's Name *" : "Property Owner's Name *"}</label>
                  <input type="text" placeholder="Sarah Johnson" className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl" />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-gray-700">Your Name *</label>
                  <input type="text" placeholder="Jane Doe" className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl" />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-gray-700">Property Address *</label>
                  <input type="text" placeholder="123 Main St, City, State" className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl" />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-gray-700">Offer Amount (Optional)</label>
                  <div className="relative">
                    <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
                    <input type="number" placeholder="250000" className="w-full pl-8 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl" />
                  </div>
                </div>
                <Button className="w-full py-4 text-lg" icon={MessageSquare}>Generate Message</Button>
              </div>
            </div>
          )}
        </Card>
      </div>
    );
  };

  const renderBuyers = () => (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button onClick={() => setCurrentView('dashboard')} className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
            <ArrowLeft size={20} />
          </button>
          <h1 className="text-2xl font-bold text-gray-900">Buyers List</h1>
        </div>
        <Button icon={Plus}>Add Buyer</Button>
      </div>
      
      <Card className="p-12 text-center">
        <div className="w-16 h-16 bg-gray-50 rounded-2xl flex items-center justify-center text-gray-400 mx-auto mb-4">
          <Users size={32} />
        </div>
        <h3 className="text-lg font-bold text-gray-900">No Buyers Yet</h3>
        <p className="text-gray-500 mb-6">Start building your buyer network by adding contacts.</p>
        <Button icon={Plus}>Add Your First Buyer</Button>
      </Card>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#f9fafb] text-gray-900 font-sans selection:bg-emerald-100 selection:text-emerald-900">
      {/* Top Navigation */}
      <nav className="sticky top-0 z-50 bg-white/80 backdrop-blur-md border-b border-gray-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16 items-center">
            <div className="flex items-center gap-2 cursor-pointer" onClick={() => setCurrentView('dashboard')}>
              <div className="w-8 h-8 bg-emerald-800 rounded-lg flex items-center justify-center text-white font-black text-xl">D</div>
              <span className="font-bold text-lg tracking-tight">dealflow.ai</span>
            </div>
            
            <div className="hidden md:flex items-center gap-8">
              {[
                { id: 'dashboard', label: 'Home', icon: Home },
                { id: 'contracts', label: 'Contracts', icon: FileText },
                { id: 'time-clock', label: 'Time Clock', icon: Clock },
                { id: 'closed-deals', label: 'Closed', icon: CheckCircle },
              ].map((item) => (
                <button 
                  key={item.id}
                  onClick={() => setCurrentView(item.id as View)}
                  className={cn(
                    "flex items-center gap-2 text-sm font-medium transition-colors",
                    currentView === item.id ? "text-emerald-800" : "text-gray-500 hover:text-gray-900"
                  )}
                >
                  <item.icon size={18} />
                  {item.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-4">
              <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 bg-emerald-50 text-emerald-700 rounded-full text-xs font-bold">
                <ShieldCheck size={14} />
                PRO PLAN
              </div>
              <div className="w-8 h-8 rounded-full bg-gray-200 flex items-center justify-center text-gray-600 font-bold text-sm">C</div>
            </div>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <AnimatePresence mode="wait">
          <motion.div
            key={currentView}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
          >
            {currentView === 'dashboard' && renderDashboard()}
            {currentView === 'properties' && renderProperties()}
            {currentView === 'contracts' && renderContracts()}
            {currentView === 'time-clock' && renderTimeClock()}
            {currentView === 'closed-deals' && renderClosedDeals()}
            {currentView === 'ai-chat' && renderAIChat()}
            {currentView === 'buyer-match' && renderBuyerMatch()}
            {currentView === 'calculator' && renderCalculator()}
            {currentView === 'offers' && renderOffers()}
            {currentView === 'buyers' && renderBuyers()}
            {currentView === 'proof-of-funds' && renderProofOfFunds()}

            {/* Add other views as needed */}
            {['settings'].includes(currentView) && (
              <div className="space-y-6">
                <div className="flex items-center gap-4">
                  <button onClick={() => setCurrentView('dashboard')} className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
                    <ArrowLeft size={20} />
                  </button>
                  <h1 className="text-2xl font-bold text-gray-900 capitalize">{currentView.replace('-', ' ')}</h1>
                </div>
                <Card className="p-20 text-center">
                  <Zap size={48} className="text-gray-200 mx-auto mb-4" />
                  <h3 className="text-xl font-bold text-gray-900">Module Under Construction</h3>
                  <p className="text-gray-500 mt-2">We are working hard to bring you this feature.</p>
                  <Button variant="primary" className="mt-8" onClick={() => setCurrentView('dashboard')}>Return to Dashboard</Button>
                </Card>
              </div>
            )}
            {currentView === 'ai-evaluate' && renderDashboard()} {/* Reusing dashboard layout for evaluate for now */}
            {currentView === 'ai-skip-trace' && renderDashboard()} {/* Reusing dashboard layout for skip trace for now */}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Footer */}
      <footer className="mt-20 border-t border-gray-100 py-12 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row justify-between items-center gap-8">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 bg-emerald-800 rounded flex items-center justify-center text-white font-black text-sm">D</div>
            <span className="font-bold text-gray-900">dealflow.ai</span>
          </div>
          <div className="flex gap-8 text-sm text-gray-500 font-medium">
            <a href="#" className="hover:text-emerald-800 transition-colors">Privacy Policy</a>
            <a href="#" className="hover:text-emerald-800 transition-colors">Terms of Service</a>
            <a href="#" className="hover:text-emerald-800 transition-colors">Help Center</a>
            <a href="#" className="hover:text-emerald-800 transition-colors">API Docs</a>
          </div>
          <p className="text-sm text-gray-400">© 2026 DealFlow AI. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
