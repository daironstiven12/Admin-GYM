import { useEffect, useState, useMemo } from "react";
import { Plus, Search, Pencil, Trash2, Copy, Filter, Download, Users } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { getMembers, addMember, updateMember, deleteMember, generateCode } from "@/lib/storage";
import { Member, PLAN_DURACION } from "@/lib/types";
import { toast } from "sonner";
import * as XLSX from 'xlsx';
import { useAuth } from "@/lib/auth";

function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

function calcVencimiento(fechaInscripcion: string, plan: Member["plan"]): string {
  const d = new Date(fechaInscripcion);
  d.setMonth(d.getMonth() + PLAN_DURACION[plan]);
  return d.toISOString().split("T")[0];
}

function calcEstado(fechaVencimiento: string): Member["estado"] {
  return new Date(fechaVencimiento) >= new Date() ? "activo" : "vencido";
}

const emptyForm = {
  nombre: "",
  apellido: "",
  cedula: "",
  telefono: "",
  email: "",
  plan: "mensual" as Member["plan"],
  diaPago: new Date().getDate(),
  notaMotivacion: "",
};

export default function Miembros() {
  const { session } = useAuth();
  const [members, setMembers] = useState<Member[]>([]);
  const [search, setSearch] = useState("");
  const [filterPlan, setFilterPlan] = useState<string>("todos");
  const [filterStatus, setFilterStatus] = useState<string>("todos");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const loadMembers = () => {
      try {
        const gymId = session?.gymId;
        const loaded = getMembers(gymId).map((m) => ({
          ...m,
          estado: calcEstado(m.fechaVencimiento),
        }));
        setMembers(loaded);
      } catch (error) {
        console.error("Error loading members:", error);
        toast.error("Error al cargar los miembros");
      } finally {
        setIsLoading(false);
      }
    };

    if (session) {
      loadMembers();
    } else {
      setIsLoading(false);
    }
  }, [session]);

  const filtered = useMemo(() => {
    return members.filter((m) => {
      // Búsqueda por texto
      const matchesSearch = 
        m.nombre.toLowerCase().includes(search.toLowerCase()) ||
        m.apellido.toLowerCase().includes(search.toLowerCase()) ||
        m.cedula.includes(search) ||
        m.codigo.includes(search.toUpperCase());
      
      // Filtro por plan
      const matchesPlan = filterPlan === "todos" || m.plan === filterPlan;
      
      // Filtro por estado
      const matchesStatus = filterStatus === "todos" || m.estado === filterStatus;
      
      return matchesSearch && matchesPlan && matchesStatus;
    });
  }, [members, search, filterPlan, filterStatus]);

  const estadisticas = useMemo(() => {
    return {
      total: members.length,
      activos: members.filter(m => m.estado === "activo").length,
      vencidos: members.filter(m => m.estado === "vencido").length,
      porPlan: {
        mensual: members.filter(m => m.plan === "mensual").length,
        trimestral: members.filter(m => m.plan === "trimestral").length,
        semestral: members.filter(m => m.plan === "semestral").length,
        anual: members.filter(m => m.plan === "anual").length,
      }
    };
  }, [members]);

  function resetForm() {
    setForm(emptyForm);
    setEditingId(null);
  }

  function handleOpenNew() {
    resetForm();
    setDialogOpen(true);
  }

  function handleEdit(member: Member) {
    setForm({
      nombre: member.nombre,
      apellido: member.apellido,
      cedula: member.cedula,
      telefono: member.telefono || "",
      email: member.email,
      plan: member.plan,
      diaPago: member.diaPago,
      notaMotivacion: member.notaMotivacion || "",
    });
    setEditingId(member.id);
    setDialogOpen(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      if (!form.nombre.trim() || !form.apellido.trim() || !form.cedula.trim()) {
        toast.error("Nombre, apellido y cédula son obligatorios");
        setIsSubmitting(false);
        return;
      }
      if (!form.email.trim()) {
        toast.error("El email es obligatorio para el acceso del cliente");
        setIsSubmitting(false);
        return;
      }

      const hoy = new Date().toISOString().split("T")[0];

      if (editingId) {
        const existing = members.find((m) => m.id === editingId)!;
        const updated: Member = {
          ...existing,
          ...form,
          fechaVencimiento: calcVencimiento(existing.fechaInscripcion, form.plan),
          estado: calcEstado(calcVencimiento(existing.fechaInscripcion, form.plan)),
        };
        updateMember(updated);
        setMembers((prev) => prev.map((m) => (m.id === editingId ? updated : m)));
        toast.success("Miembro actualizado correctamente");
      } else {
        const fechaVencimiento = calcVencimiento(hoy, form.plan);
        const gymId = session?.gymId || 'default-gym';
        const codigo = generateCode(gymId);
        const newMember: Member = {
          id: uid(),
          gymId,
          codigo,
          ...form,
          fechaInscripcion: hoy,
          fechaVencimiento,
          estado: calcEstado(fechaVencimiento),
        };
        addMember(newMember);
        setMembers((prev) => [...prev, newMember]);
        toast.success(
          <div>
            Miembro inscrito. Código de acceso:{" "}
            <span className="font-mono font-bold bg-primary/10 px-2 py-1 rounded">{codigo}</span>
          </div>
        );
      }

      setDialogOpen(false);
      resetForm();
    } catch (error) {
      console.error("Error saving member:", error);
      toast.error("Error al guardar el miembro");
    } finally {
      setIsSubmitting(false);
    }
  }

  function handleDelete(id: string) {
    if (!confirm("¿Estás seguro de eliminar este miembro? Esta acción no se puede deshacer.")) return;
    
    try {
      deleteMember(id);
      setMembers((prev) => prev.filter((m) => m.id !== id));
      toast.success("Miembro eliminado correctamente");
    } catch (error) {
      console.error("Error deleting member:", error);
      toast.error("Error al eliminar el miembro");
    }
  }

  function copyCode(code: string) {
    navigator.clipboard.writeText(code);
    toast.success("Código copiado al portapapeles");
  }

  function exportToExcel() {
    try {
      const data = filtered.map(m => ({
        Código: m.codigo,
        Nombre: `${m.nombre} ${m.apellido}`,
        Cédula: m.cedula,
        Email: m.email,
        Teléfono: m.telefono || "-",
        Plan: m.plan,
        "Fecha Inscripción": m.fechaInscripcion,
        "Fecha Vencimiento": m.fechaVencimiento,
        Estado: m.estado,
        "Nota Motivación": m.notaMotivacion || "-",
      }));

      const ws = XLSX.utils.json_to_sheet(data);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, "Miembros");
      XLSX.writeFile(wb, `miembros_${new Date().toISOString().split('T')[0]}.xlsx`);
      
      toast.success(`${data.length} miembros exportados correctamente`);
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
          <p className="mt-4 text-muted-foreground">Cargando miembros...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-display font-bold">Miembros</h1>
          <p className="text-muted-foreground mt-1">Gestiona las inscripciones del gimnasio</p>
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
              <Button onClick={handleOpenNew}>
                <Plus className="mr-2 h-4 w-4" /> Nuevo Miembro
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-md max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>{editingId ? "Editar Miembro" : "Inscribir Nuevo Miembro"}</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="nombre">Nombre *</Label>
                    <Input 
                      id="nombre" 
                      value={form.nombre} 
                      onChange={(e) => setForm({ ...form, nombre: e.target.value })} 
                      placeholder="Juan" 
                      maxLength={50} 
                      required 
                      disabled={isSubmitting}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="apellido">Apellido *</Label>
                    <Input 
                      id="apellido" 
                      value={form.apellido} 
                      onChange={(e) => setForm({ ...form, apellido: e.target.value })} 
                      placeholder="Pérez" 
                      maxLength={50} 
                      required 
                      disabled={isSubmitting}
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="cedula">Cédula *</Label>
                  <Input 
                    id="cedula" 
                    value={form.cedula} 
                    onChange={(e) => setForm({ ...form, cedula: e.target.value })} 
                    placeholder="V-12345678" 
                    maxLength={20} 
                    required 
                    disabled={isSubmitting}
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="telefono">Teléfono</Label>
                    <Input 
                      id="telefono" 
                      value={form.telefono} 
                      onChange={(e) => setForm({ ...form, telefono: e.target.value })} 
                      placeholder="0412-1234567" 
                      maxLength={20} 
                      disabled={isSubmitting}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="email">Email *</Label>
                    <Input 
                      id="email" 
                      type="email" 
                      value={form.email} 
                      onChange={(e) => setForm({ ...form, email: e.target.value.toLowerCase() })} 
                      placeholder="juan@email.com" 
                      maxLength={100} 
                      required 
                      disabled={isSubmitting}
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Plan de Membresía</Label>
                    <Select 
                      value={form.plan} 
                      onValueChange={(v) => setForm({ ...form, plan: v as Member["plan"] })}
                      disabled={isSubmitting}
                    >
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="mensual">Mensual — $30</SelectItem>
                        <SelectItem value="trimestral">Trimestral — $80</SelectItem>
                        <SelectItem value="semestral">Semestral — $150</SelectItem>
                        <SelectItem value="anual">Anual — $280</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="diaPago">Día de Pago</Label>
                    <Input 
                      id="diaPago" 
                      type="number" 
                      min={1} 
                      max={31} 
                      value={form.diaPago} 
                      onChange={(e) => setForm({ ...form, diaPago: parseInt(e.target.value) || 1 })} 
                      disabled={isSubmitting}
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="nota">Nota de Motivación</Label>
                  <Textarea 
                    id="nota" 
                    value={form.notaMotivacion} 
                    onChange={(e) => setForm({ ...form, notaMotivacion: e.target.value })} 
                    placeholder="¡Sigue adelante, cada día más fuerte!" 
                    maxLength={200} 
                    rows={2} 
                    disabled={isSubmitting}
                  />
                </div>
                <Button type="submit" className="w-full" disabled={isSubmitting}>
                  {isSubmitting ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                      {editingId ? "Guardando..." : "Inscribiendo..."}
                    </>
                  ) : (
                    editingId ? "Guardar Cambios" : "Inscribir Miembro"
                  )}
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Estadísticas rápidas */}
      <div className="grid gap-4 grid-cols-2 sm:grid-cols-4">
        <Card className="bg-primary/5">
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold">{estadisticas.total}</div>
            <p className="text-xs text-muted-foreground">Total</p>
          </CardContent>
        </Card>
        <Card className="bg-success/5">
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-success">{estadisticas.activos}</div>
            <p className="text-xs text-muted-foreground">Activos</p>
          </CardContent>
        </Card>
        <Card className="bg-destructive/5">
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-destructive">{estadisticas.vencidos}</div>
            <p className="text-xs text-muted-foreground">Vencidos</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold">{estadisticas.porPlan.mensual}</div>
            <p className="text-xs text-muted-foreground">Plan Mensual</p>
          </CardContent>
        </Card>
      </div>

      {/* Búsqueda y filtros */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input 
            placeholder="Buscar por nombre, cédula o código..." 
            value={search} 
            onChange={(e) => setSearch(e.target.value)} 
            className="pl-9" 
          />
        </div>
        <div className="flex gap-2">
          <Select value={filterPlan} onValueChange={setFilterPlan}>
            <SelectTrigger className="w-[130px]">
              <Filter className="h-4 w-4 mr-2" />
              <SelectValue placeholder="Plan" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="todos">Todos los planes</SelectItem>
              <SelectItem value="mensual">Mensual</SelectItem>
              <SelectItem value="trimestral">Trimestral</SelectItem>
              <SelectItem value="semestral">Semestral</SelectItem>
              <SelectItem value="anual">Anual</SelectItem>
            </SelectContent>
          </Select>
          <Select value={filterStatus} onValueChange={setFilterStatus}>
            <SelectTrigger className="w-[130px]">
              <SelectValue placeholder="Estado" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="todos">Todos</SelectItem>
              <SelectItem value="activo">Activos</SelectItem>
              <SelectItem value="vencido">Vencidos</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Lista */}
      <Card>
        <CardHeader>
          <CardTitle>Lista de Miembros ({filtered.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {filtered.length === 0 ? (
            <div className="text-center py-12">
              <Users className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <p className="text-muted-foreground">
                {members.length === 0 
                  ? "No hay miembros registrados. ¡Inscribe al primero!" 
                  : "No se encontraron resultados con los filtros actuales."}
              </p>
              {(filterPlan !== "todos" || filterStatus !== "todos") && (
                <Button 
                  variant="link" 
                  onClick={() => {
                    setFilterPlan("todos");
                    setFilterStatus("todos");
                  }}
                  className="mt-2"
                >
                  Limpiar filtros
                </Button>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left">
                    <th className="pb-3 font-medium text-muted-foreground">Código</th>
                    <th className="pb-3 font-medium text-muted-foreground">Nombre</th>
                    <th className="pb-3 font-medium text-muted-foreground hidden sm:table-cell">Cédula</th>
                    <th className="pb-3 font-medium text-muted-foreground hidden md:table-cell">Plan</th>
                    <th className="pb-3 font-medium text-muted-foreground hidden lg:table-cell">Vencimiento</th>
                    <th className="pb-3 font-medium text-muted-foreground">Estado</th>
                    <th className="pb-3 font-medium text-muted-foreground text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((m) => (
                    <tr key={m.id} className="border-b last:border-0 hover:bg-muted/30 transition-colors">
                      <td className="py-3">
                        <button 
                          onClick={() => copyCode(m.codigo)} 
                          className="font-mono text-xs bg-muted px-2 py-1 rounded hover:bg-muted/80 flex items-center gap-1 transition-colors" 
                          title="Copiar código"
                        >
                          {m.codigo} <Copy className="h-3 w-3" />
                        </button>
                      </td>
                      <td className="py-3 font-medium">{m.nombre} {m.apellido}</td>
                      <td className="py-3 hidden sm:table-cell text-muted-foreground">{m.cedula}</td>
                      <td className="py-3 hidden md:table-cell capitalize">
                        <Badge variant="secondary">{m.plan}</Badge>
                      </td>
                      <td className="py-3 hidden lg:table-cell">
                        <span className={new Date(m.fechaVencimiento) < new Date() ? "text-destructive" : "text-muted-foreground"}>
                          {new Date(m.fechaVencimiento).toLocaleDateString('es-ES')}
                        </span>
                      </td>
                      <td className="py-3">
                        <Badge variant={m.estado === "activo" ? "default" : "destructive"}>
                          {m.estado === "activo" ? "Activo" : "Vencido"}
                        </Badge>
                      </td>
                      <td className="py-3 text-right">
                        <div className="flex justify-end gap-1">
                          <Button 
                            size="icon" 
                            variant="ghost" 
                            onClick={() => handleEdit(m)}
                            title="Editar"
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button 
                            size="icon" 
                            variant="ghost" 
                            onClick={() => handleDelete(m.id)}
                            title="Eliminar"
                          >
                            <Trash2 className="h-4 w-4 text-destructive" />
                          </Button>
                        </div>
                      </td>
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