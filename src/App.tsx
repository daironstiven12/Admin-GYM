import { useState, useEffect } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "@/lib/auth";
import AppLayout from "@/components/AppLayout";
import Dashboard from "@/pages/Dashboard";
import Miembros from "@/pages/Miembros";
import Pagos from "@/pages/Pagos";
import Login from "@/pages/Login";
import ClientPortal from "@/pages/ClientPortal";
import NotFound from "./pages/NotFound";
import Loader from "@/components/Loader"; // <-- Importamos el loader

const queryClient = new QueryClient();

function AppRoutes() {
  const { session } = useAuth();

  if (!session) return <Login />;

  if (session.role === "client") return <ClientPortal />;

  // Admin routes
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route path="/" element={<Dashboard />} />
        <Route path="/miembros" element={<Miembros />} />
        <Route path="/pagos" element={<Pagos />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

const App = () => {
  const [loading, setLoading] = useState(true);

  // Simulamos una carga inicial (por ejemplo, restauración de sesión, carga de recursos, etc.)
  useEffect(() => {
    // Aquí podrías esperar a que el auth se inicialice
    const timer = setTimeout(() => setLoading(false), 2000); // 2 segundos de carga
    return () => clearTimeout(timer);
  }, []);

  if (loading) {
    return <Loader onComplete={() => setLoading(false)} />;
  }

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <AuthProvider>
          <BrowserRouter>
            <AppRoutes />
          </BrowserRouter>
        </AuthProvider>
      </TooltipProvider>
    </QueryClientProvider>
  );
};

export default App;