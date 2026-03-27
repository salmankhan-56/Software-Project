import { ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import {
  Activity, Calendar, Database, FileText, Globe, History, 
  Home, MapPin, Search, Settings, Shield, Sliders, TrendingUp, 
  Upload, Users, LogOut, Bell
} from "lucide-react";
import { useAuth } from "@/lib/auth";

const navItems = [
  { path: "/dashboard", label: "Dashboard", icon: Home },
  { path: "/live-sales", label: "Live Sales", icon: Activity },
  { path: "/predictive-analytics", label: "Forecasts", icon: TrendingUp },
  { path: "/strategy-simulation", label: "Strategy Sim", icon: Sliders },
  { path: "/market-impact", label: "Market Impact", icon: Globe },
  { path: "/risk-analysis", label: "Risk Analysis", icon: Shield },
  { path: "/location-analysis", label: "Locations", icon: MapPin },
  { path: "/reports", label: "Reports", icon: FileText },
  { path: "/calendar", label: "Calendar", icon: Calendar },
  { path: "/data-upload", label: "Data Upload", icon: Upload },
  { path: "/search", label: "Search", icon: Search },
  { path: "/decisions", label: "Decisions", icon: History },
];

export function Layout({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  const { user, logout } = useAuth();

  return (
    <div className="flex h-screen w-full bg-background overflow-hidden text-foreground">
      {/* Sidebar */}
      <aside className="w-64 border-r border-white/5 bg-card/30 backdrop-blur-xl flex flex-col z-20 hidden md:flex">
        <div className="p-6 border-b border-white/5">
          <div className="flex items-center gap-3">
            <div className="h-8 w-8 rounded-lg bg-primary flex items-center justify-center shadow-lg shadow-primary/25">
              <Activity className="h-5 w-5 text-primary-foreground" />
            </div>
            <span className="font-display font-bold text-lg tracking-wide bg-gradient-to-br from-white to-white/60 bg-clip-text text-transparent">Nexus<span className="text-primary">AI</span></span>
          </div>
        </div>
        
        <div className="flex-1 overflow-y-auto py-6 px-3 custom-scrollbar">
          <div className="space-y-1">
            <div className="px-3 pb-2 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Analytics</div>
            {navItems.map((item) => {
              const isActive = location === item.path;
              return (
                <Link key={item.path} href={item.path} className={
                  `flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-200 group ${
                    isActive 
                    ? "bg-primary/10 text-primary font-medium" 
                    : "text-muted-foreground hover:bg-white/5 hover:text-foreground"
                  }`
                }>
                  <item.icon className={`h-5 w-5 ${isActive ? "text-primary" : "group-hover:text-foreground transition-colors"}`} />
                  {item.label}
                </Link>
              );
            })}
          </div>

          {user?.role === "admin" && (
            <div className="mt-8 space-y-1">
              <div className="px-3 pb-2 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Administration</div>
              <Link href="/admin/users" className={`flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-200 group ${location === "/admin/users" ? "bg-primary/10 text-primary font-medium" : "text-muted-foreground hover:bg-white/5 hover:text-foreground"}`}>
                <Users className="h-5 w-5" /> Users
              </Link>
              <Link href="/admin/data" className={`flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-200 group ${location === "/admin/data" ? "bg-primary/10 text-primary font-medium" : "text-muted-foreground hover:bg-white/5 hover:text-foreground"}`}>
                <Database className="h-5 w-5" /> Data Manager
              </Link>
            </div>
          )}
        </div>
        
        <div className="p-4 border-t border-white/5">
          <Link href="/settings" className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-muted-foreground hover:bg-white/5 transition-all`}>
            <Settings className="h-5 w-5" /> Settings
          </Link>
          <button onClick={() => logout()} className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-red-400 hover:bg-red-400/10 transition-all mt-1">
            <LogOut className="h-5 w-5" /> Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col h-full overflow-hidden relative">
        <header className="h-16 border-b border-white/5 bg-background/50 backdrop-blur-md flex items-center justify-between px-6 z-10">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <span className="font-medium">{user?.name}</span>
            <span className="px-2 py-0.5 rounded-full bg-primary/20 text-primary text-xs capitalize">{user?.role}</span>
          </div>
          
          <div className="flex items-center gap-4">
            <button className="p-2 rounded-full hover:bg-white/10 transition-colors relative">
              <Bell className="h-5 w-5 text-muted-foreground" />
              <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-primary animate-pulse"></span>
            </button>
            <div className="h-8 w-8 rounded-full bg-gradient-to-tr from-primary to-accent border border-white/20"></div>
          </div>
        </header>
        
        <main className="flex-1 overflow-y-auto p-6 md:p-8 custom-scrollbar">
          <AnimatePresence mode="wait">
            <motion.div
              key={location}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
              className="h-full max-w-7xl mx-auto"
            >
              {children}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
}
