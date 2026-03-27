import { Switch, Route, Router as WouterRouter, Redirect } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider, useAuth } from "@/lib/auth";

import { Layout } from "@/components/layout";
import NotFound from "@/pages/not-found";

import Login from "@/pages/login";
import Dashboard from "@/pages/dashboard";
import LiveSales from "@/pages/live-sales";
import StrategySimulation from "@/pages/strategy-simulation";
import Reports from "@/pages/reports";
import PredictiveAnalytics from "@/pages/predictive-analytics";
import RiskAnalysis from "@/pages/risk-analysis";
import MarketImpact from "@/pages/market-impact";
import LocationAnalysis from "@/pages/location-analysis";
import CalendarPage from "@/pages/calendar-page";
import DataUpload from "@/pages/data-upload";
import SearchPage from "@/pages/search-page";
import DecisionsPage from "@/pages/decisions-page";
import SettingsPage from "@/pages/settings";
import AdminUsers from "@/pages/admin-users";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: false,
      refetchOnWindowFocus: false,
    },
  },
});

function ProtectedRoute({ component: Component, ...rest }: any) {
  const { user, isLoading } = useAuth();
  
  if (isLoading) return <div className="h-screen w-full flex items-center justify-center bg-background"><div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full"></div></div>;
  if (!user) return <Redirect to="/login" />;
  
  return (
    <Layout>
      <Component {...rest} />
    </Layout>
  );
}

function Router() {
  const { user, isLoading } = useAuth();

  if (isLoading) return null;

  return (
    <Switch>
      <Route path="/">
        {user ? <Redirect to="/dashboard" /> : <Redirect to="/login" />}
      </Route>
      
      <Route path="/login" component={Login} />
      
      <Route path="/dashboard"><ProtectedRoute component={Dashboard} /></Route>
      <Route path="/live-sales"><ProtectedRoute component={LiveSales} /></Route>
      <Route path="/strategy-simulation"><ProtectedRoute component={StrategySimulation} /></Route>
      <Route path="/reports"><ProtectedRoute component={Reports} /></Route>
      <Route path="/predictive-analytics"><ProtectedRoute component={PredictiveAnalytics} /></Route>
      <Route path="/risk-analysis"><ProtectedRoute component={RiskAnalysis} /></Route>
      <Route path="/market-impact"><ProtectedRoute component={MarketImpact} /></Route>
      <Route path="/location-analysis"><ProtectedRoute component={LocationAnalysis} /></Route>
      <Route path="/calendar"><ProtectedRoute component={CalendarPage} /></Route>
      <Route path="/data-upload"><ProtectedRoute component={DataUpload} /></Route>
      <Route path="/search"><ProtectedRoute component={SearchPage} /></Route>
      <Route path="/decisions"><ProtectedRoute component={DecisionsPage} /></Route>
      <Route path="/settings"><ProtectedRoute component={SettingsPage} /></Route>
      <Route path="/admin/users"><ProtectedRoute component={AdminUsers} /></Route>
      <Route path="/admin/data"><ProtectedRoute component={AdminUsers} /></Route>
      
      <Route component={NotFound} />
    </Switch>
  );
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <AuthProvider>
          <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
            <Router />
          </WouterRouter>
        </AuthProvider>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}
