import { useEffect, useState, useMemo } from "react";
import { Plus, Filter, Download, Calendar } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { getMembers, getPayments, addPayment } from "@/lib/storage";
import { Member, Payment, PLAN_PRECIO } from "@/lib/types";
import { toast } from "sonner";
import * as XLSX from 'xlsx';
import { useAuth } from "@/lib/auth";

function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

export default function Pagos() {
  const { session } = useAuth();
  const [payments, setPayments] = useState<Payment[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedMember, setSelectedMember] = useState("");
  const [monto, setMonto] = useState("");
  const [metodoPago, setMetodoPago] = useState<Payment["metodoPago"]>("efectivo");
  const [concepto, setConcepto] = useState("Mensualidad");
  const [filterMetodo, setFilterMetodo] = useState<string>("todos");
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const loadData = () => {
      try {
        const gymId = session?.gymId;
        setPayments(getPayments(gymId));
        setMembers(getMembers(gymId));
      } catch (error) {
        console.error("Error loading payments data:", error);
        toast.error("Error al cargar los datos");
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

  const sortedPayments = useMemo(() => {
    let filtered = [...payments];
    
    if (filterMetodo !== "todos") {
      filtered = filtered.filter(p => p.metodoPago === filterMetodo);
    }
    
    return filtered.sort(
      (a, b) => new Date(b.fechaPago).getTime() - new Date(a.fechaPago).getTime()
    );
  }, [payments, filterMetodo]);

  const estadisticas = useMemo(() => {
    const hoy = new Date();
    const mesActual = hoy.getMonth();
    const añoActual = hoy.getFullYear();

    const pagosMesActual = payments.filter(p => {
      const fecha = new Date(p.fechaPago);
      return fecha.getMonth() === mesActual && fecha.getFullYear() === añoActual;
    });

    const ingresosMesActual = pagosMesActual.reduce((s, p) => s + p.monto, 0);
    const totalIngresos = payments.reduce((s, p) => s + p.monto, 0);

    return {
      totalPagos: payments.length,
      pagosMesActual: pagosMesActual.length,
      ingresosMesActual,
      totalIngresos,
      promedioPorPago: payments.length > 0 ? totalIngresos / payments.length : 0,
    };
  }, [payments]);

  function handleMemberChange(memberId: string) {
    setSelectedMember(memberId);
    const member = members.find((m) => m.id === memberId);
    if (member) {
      setMonto(PLAN_PRECIO[member.plan].toString());
      setConcepto(`Membresía ${member.plan}`);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      if (!selectedMember) {
        toast.error("Selecciona un miembro");
        setIsSubmitting(false);
        return;
      }
      
      const montoNum = parseFloat(monto);
      if (isNaN(montoNum) || montoNum <= 0) {
        toast.error("Ingresa un monto válido");
        setIsSubmitting(false);
        return;
      }
      
      if (!concepto.trim()) {
        toast.error("El concepto es obligatorio");
        setIsSubmitting(false);
        return;
      }

      const member = members.find((m) => m.id === selectedMember)!;
      const gymId = session?.gymId || 'default-gym';
      const payment: Payment = {
        id: uid(),
        gymId,
        miembroId: member.id,
        miembroNombre: `${member.nombre} ${member.apellido}`,
        monto: montoNum,
        fechaPago: new Date().toISOString().split("T")[0],
        metodoPago,
        concepto: concepto.trim(),
      };

      addPayment(payment);
      setPayments((prev) => [...prev, payment]);
      toast.success("Pago registrado exitosamente");
      
      // Reset form
      setDialogOpen(false);
      setSelectedMember("");
      setMonto("");
      setConcepto("Mensualidad");
      setMetodoPago("efectivo");
    } catch (error) {
      console.error("Error saving payment:", error);
      toast.error("Error al registrar el pago");
    } finally {
      setIsSubmitting(false);
    }
  }

  function exportToExcel() {
    try {
      const data = sortedPayments.map(p => ({
        Miembro: p.miembroNombre,
        Concepto: p.concepto,
        Monto: `$${p.monto}`,
        "Método de Pago": p.metodoPago,
        "Fecha de Pago": p.fechaPago,
      }));

      const ws = XLSX.utils.json_to_sheet(data);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, "Pagos");
      XLSX.writeFile(wb, `pagos_${new Date().toISOString().split('T')[0]}.xlsx`);
      
      toast.success(`${data.length} pagos exportados correctamente`);
    } catch (error) {
      console.error("Error exporting to Excel:", error);
      toast.error("Error al exportar los datos");
    }
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
          <p className="mt-4 text-muted-foreground">Cargando pagos...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-display font-bold">Pagos</h1>
          <p className="text-muted-foreground mt-1">Registro y control de mensualidades</p>
        </div>
        <div className="flex gap-2">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline">
                <Download className="mr-2 h-4 w-4" /> Exportar
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuItem onClick={exportToExcel}>
                Exportar a Excel
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="mr-2 h-4 w-4" /> Registrar Pago
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle>Registrar Nuevo Pago</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-2">
                  <Label>Miembro *</Label>
                  <Select value={selectedMember} onValueChange={handleMemberChange} disabled={isSubmitting}>
                    <SelectTrigger>
                      <SelectValue placeholder="Seleccionar miembro" />
                    </SelectTrigger>
                    <SelectContent>
                      {members.map((m) => (
                        <SelectItem key={m.id} value={m.id}>
                          {m.nombre} {m.apellido} — {m.cedula}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="monto">Monto ($) *</Label>
                    <Input
                      id="monto"
                      type="number"
                      min="1"
                      step="0.01"
                      value={monto}
                      onChange={(e) => setMonto(e.target.value)}
                      placeholder="30.00"
                      required
                      disabled={isSubmitting}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Método de Pago</Label>
                    <Select
                      value={metodoPago}
                      onValueChange={(v) => setMetodoPago(v as Payment["metodoPago"])}
                      disabled={isSubmitting}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="efectivo">Efectivo</SelectItem>
                        <SelectItem value="transferencia">Transferencia</SelectItem>
                        <SelectItem value="tarjeta">Tarjeta</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="concepto">Concepto *</Label>
                  <Input
                    id="concepto"
                    value={concepto}
                    onChange={(e) => setConcepto(e.target.value)}
                    placeholder="Mensualidad, inscripción, etc."
                    maxLength={100}
                    required
                    disabled={isSubmitting}
                  />
                </div>
                <Button type="submit" className="w-full" disabled={isSubmitting}>
                  {isSubmitting ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                      Registrando...
                    </>
                  ) : (
                    "Registrar Pago"
                  )}
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Resumen */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="stat-card-gradient">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total de Pagos</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-display font-bold">{estadisticas.totalPagos}</div>
          </CardContent>
        </Card>
        <Card className="stat-card-gradient">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Pagos del Mes</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-display font-bold">{estadisticas.pagosMesActual}</div>
          </CardContent>
        </Card>
        <Card className="stat-card-gradient">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Ingresos Totales</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-display font-bold text-primary">
              ${estadisticas.totalIngresos.toLocaleString()}
            </div>
          </CardContent>
        </Card>
        <Card className="stat-card-gradient">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Ingresos del Mes</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-display font-bold text-primary">
              ${estadisticas.ingresosMesActual.toLocaleString()}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filtros */}
      <div className="flex justify-between items-center">
        <div className="flex gap-2">
          <Select value={filterMetodo} onValueChange={setFilterMetodo}>
            <SelectTrigger className="w-[180px]">
              <Filter className="h-4 w-4 mr-2" />
              <SelectValue placeholder="Filtrar por método" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="todos">Todos los métodos</SelectItem>
              <SelectItem value="efectivo">Efectivo</SelectItem>
              <SelectItem value="transferencia">Transferencia</SelectItem>
              <SelectItem value="tarjeta">Tarjeta</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <p className="text-sm text-muted-foreground">
          Mostrando {sortedPayments.length} de {payments.length} pagos
        </p>
      </div>

      {/* Historial */}
      <Card>
        <CardHeader>
          <CardTitle>Historial de Pagos</CardTitle>
        </CardHeader>
        <CardContent>
          {sortedPayments.length === 0 ? (
            <div className="text-center py-12">
              <Calendar className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <p className="text-muted-foreground">
                {payments.length === 0 
                  ? "No hay pagos registrados aún." 
                  : "No se encontraron pagos con el filtro actual."}
              </p>
              {filterMetodo !== "todos" && (
                <Button 
                  variant="link" 
                  onClick={() => setFilterMetodo("todos")}
                  className="mt-2"
                >
                  Limpiar filtro
                </Button>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left">
                    <th className="pb-3 font-medium text-muted-foreground">Miembro</th>
                    <th className="pb-3 font-medium text-muted-foreground hidden sm:table-cell">Concepto</th>
                    <th className="pb-3 font-medium text-muted-foreground hidden md:table-cell">Método</th>
                    <th className="pb-3 font-medium text-muted-foreground">Fecha</th>
                    <th className="pb-3 font-medium text-muted-foreground text-right">Monto</th>
                  </tr>
                </thead>
                <tbody>
                  {sortedPayments.map((p) => (
                    <tr key={p.id} className="border-b last:border-0 hover:bg-muted/30 transition-colors">
                      <td className="py-3 font-medium">{p.miembroNombre}</td>
                      <td className="py-3 hidden sm:table-cell text-muted-foreground">{p.concepto}</td>
                      <td className="py-3 hidden md:table-cell">
                        <Badge variant="secondary" className="capitalize">{p.metodoPago}</Badge>
                      </td>
                      <td className="py-3 text-muted-foreground">
                        {new Date(p.fechaPago).toLocaleDateString('es-ES')}
                      </td>
                      <td className="py-3 text-right font-display font-bold text-primary">${p.monto}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}