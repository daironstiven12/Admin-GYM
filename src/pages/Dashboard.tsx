import { useEffect, useState } from "react";
import { Users, UserCheck, UserX, DollarSign, TrendingUp, Calendar } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getMembers, getPayments } from "@/lib/storage";
import { Member, Payment } from "@/lib/types";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { useAuth } from "@/lib/auth";

/** Tarjeta de estadística reutilizable */
function StatCard({
  title,
  value,
  icon: Icon,
  color,
  trend,
}: {
  title: string;
  value: string | number;
  icon: React.ElementType;
  color: string;
  trend?: { value: number; label: string };
}) {
  return (
    <Card className="stat-card-gradient animate-fade-in hover:shadow-lg transition-shadow">
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">{title}</CardTitle>
        <div className={`p-2 rounded-lg ${color}`}>
          <Icon className="h-4 w-4 text-primary-foreground" />
        </div>
      </CardHeader>
      <CardContent>
        <div className="text-3xl font-display font-bold">{value}</div>
        {trend && (
          <div className="flex items-center gap-1 mt-2 text-xs">
            <TrendingUp className="h-3 w-3 text-success" />
            <span className="text-success">+{trend.value}%</span>
            <span className="text-muted-foreground">{trend.label}</span>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export default function Dashboard() {
  const { session } = useAuth();
  const [members, setMembers] = useState<Member[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Cargar datos al montar el componente
  useEffect(() => {
    const loadData = () => {
      try {
        const gymId = session?.gymId;
        setMembers(getMembers(gymId));
        setPayments(getPayments(gymId));
      } catch (error) {
        console.error("Error loading dashboard data:", error);
      } finally {
        setIsLoading(false);
      }
    };

    if (session) {
      loadData();
    } else {
      setIsLoading(false);
    }
  }, [session]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
          <p className="mt-4 text-muted-foreground">Cargando dashboard...</p>
        </div>
      </div>
    );
  }

  const activos = members.filter((m) => m.estado === "activo").length;
  const vencidos = members.filter((m) => m.estado === "vencido").length;
  const ingresos = payments.reduce((sum, p) => sum + p.monto, 0);
  const ingresosMesActual = payments
    .filter(p => {
      const fecha = new Date(p.fechaPago);
      const ahora = new Date();
      return fecha.getMonth() === ahora.getMonth() && fecha.getFullYear() === ahora.getFullYear();
    })
    .reduce((sum, p) => sum + p.monto, 0);

  // Datos para el gráfico de pagos por mes
  const paymentsByMonth = payments.reduce((acc: any[], payment) => {
    const date = new Date(payment.fechaPago);
    const monthYear = date.toLocaleDateString('es-ES', { month: 'short', year: 'numeric' });
    const existing = acc.find(item => item.month === monthYear);
    if (existing) {
      existing.amount += payment.monto;
    } else {
      acc.push({ month: monthYear, amount: payment.monto });
    }
    return acc;
  }, []).slice(-6); // Últimos 6 meses

  // Últimos 5 pagos
  const recentPayments = [...payments]
    .sort((a, b) => new Date(b.fechaPago).getTime() - new Date(a.fechaPago).getTime())
    .slice(0, 5);

  // Próximos a vencer (próximos 7 días)
  const proximosVencer = members.filter(m => {
    const vencimiento = new Date(m.fechaVencimiento);
    const hoy = new Date();
    const diffDays = Math.ceil((vencimiento.getTime() - hoy.getTime()) / (1000 * 60 * 60 * 24));
    return diffDays > 0 && diffDays <= 7 && m.estado === "activo";
  }).length;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-display font-bold">Panel de Control</h1>
        <p className="text-muted-foreground mt-1">
          {new Date().toLocaleDateString('es-ES', { 
            weekday: 'long', 
            year: 'numeric', 
            month: 'long', 
            day: 'numeric' 
          })}
        </p>
      </div>

      {/* Tarjetas de estadísticas */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard 
          title="Total Miembros" 
          value={members.length} 
          icon={Users} 
          color="bg-primary" 
          trend={{ value: 12, label: "vs mes anterior" }}
        />
        <StatCard 
          title="Miembros Activos" 
          value={activos} 
          icon={UserCheck} 
          color="bg-success" 
        />
        <StatCard 
          title="Miembros Vencidos" 
          value={vencidos} 
          icon={UserX} 
          color="bg-destructive" 
        />
        <StatCard 
          title="Ingresos Totales" 
          value={`$${ingresos.toLocaleString()}`} 
          icon={DollarSign} 
          color="bg-primary" 
        />
      </div>

      {/* Métricas adicionales */}
      <div className="grid gap-4 sm:grid-cols-2">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Calendar className="h-4 w-4" /> Próximos a vencer
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{proximosVencer}</div>
            <p className="text-xs text-muted-foreground mt-1">
              miembros con membresía por vencer en los próximos 7 días
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <DollarSign className="h-4 w-4" /> Ingresos del mes
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-primary">${ingresosMesActual.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground mt-1">
              {payments.length} pagos registrados en total
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Gráfico de pagos */}
      {paymentsByMonth.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Historial de Ingresos</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={paymentsByMonth}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                  <XAxis dataKey="month" className="text-xs" />
                  <YAxis className="text-xs" />
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: 'hsl(var(--background))',
                      border: '1px solid hsl(var(--border))',
                      borderRadius: '8px'
                    }}
                  />
                  <Bar dataKey="amount" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Pagos recientes */}
      <Card>
        <CardHeader>
          <CardTitle>Pagos Recientes</CardTitle>
        </CardHeader>
        <CardContent>
          {recentPayments.length === 0 ? (
            <div className="text-center py-8">
              <DollarSign className="h-12 w-12 text-muted-foreground mx-auto mb-3" />
              <p className="text-muted-foreground">No hay pagos registrados aún.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {recentPayments.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between p-3 rounded-lg bg-muted/50 hover:bg-muted/70 transition-colors"
                >
                  <div>
                    <p className="font-medium">{p.miembroNombre}</p>
                    <p className="text-sm text-muted-foreground">
                      {p.concepto} · {new Date(p.fechaPago).toLocaleDateString('es-ES')}
                    </p>
                  </div>
                  <span className="font-display font-bold text-primary">${p.monto}</span>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}