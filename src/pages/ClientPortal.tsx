import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { CalendarDays, Clock, CreditCard, Heart, LogOut, User, Dumbbell, Phone, Mail, MessageSquare } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { getMembers, getPayments } from "@/lib/storage";
import { Member, Payment, PLAN_PRECIO, Trainer } from "@/lib/types";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";

// Datos mock de entrenadores (luego se puede conectar a storage, idealmente también con gymId)
const trainersMock: Trainer[] = [
  {
    id: "1",
    nombre: "Carlos",
    apellido: "Rodríguez",
    especialidad: "Entrenador personal y musculación",
    email: "carlos@gympro.com",
    telefono: "0412-1234567",
  },
  {
    id: "2",
    nombre: "María",
    apellido: "González",
    especialidad: "Yoga y flexibilidad",
    email: "maria@gympro.com",
    telefono: "0414-7654321",
  },
  {
    id: "3",
    nombre: "José",
    apellido: "Martínez",
    especialidad: "CrossFit y entrenamiento funcional",
    email: "jose@gympro.com",
    telefono: "0426-9876543",
  },
];

export default function ClientPortal() {
  const { session, logout } = useAuth();
  const [member, setMember] = useState<Member | null>(null);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [trainers] = useState<Trainer[]>(trainersMock);
  const [contactDialogOpen, setContactDialogOpen] = useState(false);
  const [selectedTrainer, setSelectedTrainer] = useState<Trainer | null>(null);
  const [contactMessage, setContactMessage] = useState("");
  const [contactName, setContactName] = useState("");
  const [contactEmail, setContactEmail] = useState("");

  useEffect(() => {
    const loadMemberData = () => {
      if (session?.role !== "client") {
        setIsLoading(false);
        return;
      }
      
      try {
        const gymId = session.gymId;
        const m = getMembers(gymId).find((m) => m.id === session.memberId);
        if (m) {
          setMember({ 
            ...m, 
            estado: new Date(m.fechaVencimiento) >= new Date() ? "activo" : "vencido" 
          });
          setPayments(getPayments(gymId).filter((p) => p.miembroId === m.id));
          // Prellenar datos de contacto con los del miembro
          setContactName(`${m.nombre} ${m.apellido}`);
          setContactEmail(m.email);
        } else {
          toast.error("No se pudo cargar la información del miembro");
        }
      } catch (error) {
        console.error("Error loading member data:", error);
        toast.error("Error al cargar los datos");
      } finally {
        setIsLoading(false);
      }
    };

    loadMemberData();
  }, [session]);

  const handleLogout = () => {
    logout();
    toast.success("Sesión cerrada correctamente");
  };

  const handleContactSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!contactMessage.trim()) {
      toast.error("Por favor escribe un mensaje");
      return;
    }
    // Simular envío
    toast.success(`Mensaje enviado a ${selectedTrainer?.nombre}`);
    setContactDialogOpen(false);
    setContactMessage("");
    setSelectedTrainer(null);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
          <p className="mt-4 text-muted-foreground">Cargando tu información...</p>
        </div>
      </div>
    );
  }

  if (!member) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardContent className="pt-6 text-center">
            <User className="h-12 w-12 text-destructive mx-auto mb-4" />
            <h2 className="text-xl font-bold mb-2">Miembro no encontrado</h2>
            <p className="text-muted-foreground mb-4">
              No se pudo encontrar la información del miembro.
            </p>
            <Button onClick={logout} className="w-full sm:w-auto">Volver al inicio</Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const proximoPago = new Date();
  proximoPago.setDate(member.diaPago);
  if (proximoPago < new Date()) proximoPago.setMonth(proximoPago.getMonth() + 1);

  const recentPayments = [...payments]
    .sort((a, b) => new Date(b.fechaPago).getTime() - new Date(a.fechaPago).getTime())
    .slice(0, 5);

  return (
    <div className="min-h-screen bg-background">
      {/* Header responsivo */}
      <header className="border-b bg-card px-4 py-3 flex items-center justify-between sticky top-0 z-10 backdrop-blur-sm bg-card/95">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
            <Dumbbell className="h-4 w-4 text-primary-foreground" />
          </div>
          <span className="font-display font-bold text-base sm:text-lg">GymPro</span>
        </div>
        
        <div className="flex items-center gap-2">
          {member.estado === "vencido" && (
            <Badge variant="destructive" className="mr-2 hidden sm:inline-flex">
              Membresía vencida
            </Badge>
          )}
          <Button variant="ghost" size="sm" onClick={handleLogout} className="px-2 sm:px-3">
            <LogOut className="h-4 w-4 sm:mr-2" />
            <span className="hidden sm:inline">Cerrar Sesión</span>
          </Button>
        </div>
      </header>

      <main className="max-w-4xl mx-auto p-3 sm:p-4 md:p-8 space-y-4 sm:space-y-6">
        {/* Bienvenida */}
        <div className="text-center space-y-1 animate-fade-in">
          <h1 className="text-2xl sm:text-3xl font-display font-bold break-words">
            Hola, {member.nombre}!
          </h1>
          <p className="text-sm sm:text-base text-muted-foreground">
            Código: <span className="font-mono font-bold bg-muted px-2 py-1 rounded text-xs sm:text-sm">{member.codigo}</span>
          </p>
        </div>

        {/* Estado de membresía */}
        <Card className="stat-card-gradient">
          <CardContent className="pt-4 sm:pt-6 text-center space-y-2">
            <Badge
              variant={member.estado === "activo" ? "default" : "destructive"}
              className="text-sm sm:text-base px-3 sm:px-4 py-1"
            >
              {member.estado === "activo" ? "Membresía Activa" : "Membresía Vencida"}
            </Badge>
            <p className="text-xs sm:text-sm text-muted-foreground capitalize">
              Plan {member.plan} — ${PLAN_PRECIO[member.plan]}
            </p>
          </CardContent>
        </Card>

        {/* Nota motivacional */}
        {member.notaMotivacion && (
          <Card className="border-primary/30 bg-primary/5">
            <CardContent className="pt-4 sm:pt-6 flex gap-3 items-start">
              <Heart className="h-5 w-5 text-primary mt-0.5 shrink-0" />
              <div>
                <p className="italic text-sm sm:text-base text-foreground">{member.notaMotivacion}</p>
                <p className="text-xs text-muted-foreground mt-2">Tu entrenador</p>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Info cards */}
        <div className="grid gap-3 sm:gap-4 grid-cols-1 sm:grid-cols-2">
          <Card>
            <CardContent className="pt-4 sm:pt-6 flex items-center gap-3">
              <CalendarDays className="h-5 w-5 text-primary shrink-0" />
              <div className="min-w-0">
                <p className="text-xs sm:text-sm text-muted-foreground">Fecha de Inicio</p>
                <p className="font-bold text-sm sm:text-base truncate">
                  {new Date(member.fechaInscripcion).toLocaleDateString("es-ES")}
                </p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-4 sm:pt-6 flex items-center gap-3">
              <Clock className="h-5 w-5 text-primary shrink-0" />
              <div className="min-w-0">
                <p className="text-xs sm:text-sm text-muted-foreground">Fecha de Vencimiento</p>
                <p className="font-bold text-sm sm:text-base truncate">
                  {new Date(member.fechaVencimiento).toLocaleDateString("es-ES")}
                </p>
              </div>
            </CardContent>
          </Card>
          <Card className="sm:col-span-2">
            <CardContent className="pt-4 sm:pt-6 flex items-center gap-3">
              <CreditCard className="h-5 w-5 text-primary shrink-0" />
              <div className="min-w-0">
                <p className="text-xs sm:text-sm text-muted-foreground">Próximo Día de Pago</p>
                <p className="font-bold text-sm sm:text-base break-words">
                  Día {member.diaPago} — {proximoPago.toLocaleDateString("es-ES", { 
                    month: "long", 
                    year: "numeric",
                    day: "numeric"
                  })}
                </p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Datos personales */}
        <Card>
          <CardHeader className="p-4 sm:p-6">
            <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
              <User className="h-5 w-5" /> Datos Personales
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 sm:p-6 pt-0 sm:pt-0 space-y-2 text-sm">
            <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center border-b border-border/50 pb-2 gap-1">
              <span className="text-muted-foreground text-xs sm:text-sm">Nombre completo</span>
              <span className="font-medium break-words">{member.nombre} {member.apellido}</span>
            </div>
            <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center border-b border-border/50 pb-2 gap-1">
              <span className="text-muted-foreground text-xs sm:text-sm">Cédula</span>
              <span className="font-medium break-words">{member.cedula}</span>
            </div>
            <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center border-b border-border/50 pb-2 gap-1">
              <span className="text-muted-foreground text-xs sm:text-sm">Email</span>
              <span className="font-medium break-words">{member.email}</span>
            </div>
            <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-1">
              <span className="text-muted-foreground text-xs sm:text-sm">Teléfono</span>
              <span className="font-medium break-words">{member.telefono || "No registrado"}</span>
            </div>
          </CardContent>
        </Card>

        {/* Entrenadores */}
        <Card>
          <CardHeader className="p-4 sm:p-6">
            <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
              <Dumbbell className="h-5 w-5" /> Nuestros Entrenadores
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 sm:p-6 pt-0 sm:pt-0">
            <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
              {trainers.map((trainer) => (
                <Card key={trainer.id} className="overflow-hidden hover:shadow-lg transition-shadow">
                  <CardContent className="p-4 space-y-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                        <User className="h-5 w-5 sm:h-6 sm:w-6 text-primary" />
                      </div>
                      <div className="min-w-0">
                        <h3 className="font-bold text-sm sm:text-base truncate">{trainer.nombre} {trainer.apellido}</h3>
                        <p className="text-xs text-muted-foreground truncate">{trainer.especialidad}</p>
                      </div>
                    </div>
                    <div className="space-y-1 text-xs sm:text-sm">
                      <div className="flex items-center gap-2 text-muted-foreground">
                        <Mail className="h-3 w-3 shrink-0" />
                        <span className="truncate">{trainer.email}</span>
                      </div>
                      {trainer.telefono && (
                        <div className="flex items-center gap-2 text-muted-foreground">
                          <Phone className="h-3 w-3 shrink-0" />
                          <span className="truncate">{trainer.telefono}</span>
                        </div>
                      )}
                    </div>
                    <Button 
                      variant="outline" 
                      size="sm" 
                      className="w-full text-xs sm:text-sm py-2"
                      onClick={() => {
                        setSelectedTrainer(trainer);
                        setContactDialogOpen(true);
                      }}
                    >
                      <MessageSquare className="h-4 w-4 mr-2 shrink-0" />
                      Contactar
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Modal de contacto */}
        <Dialog open={contactDialogOpen} onOpenChange={setContactDialogOpen}>
          <DialogContent className="sm:max-w-md w-[95vw] sm:w-full">
            <DialogHeader>
              <DialogTitle className="text-base sm:text-lg">Contactar a {selectedTrainer?.nombre}</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleContactSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="contact-name" className="text-sm">Tu nombre</Label>
                <Input
                  id="contact-name"
                  value={contactName}
                  onChange={(e) => setContactName(e.target.value)}
                  readOnly
                  className="bg-muted text-sm"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="contact-email" className="text-sm">Tu email</Label>
                <Input
                  id="contact-email"
                  type="email"
                  value={contactEmail}
                  onChange={(e) => setContactEmail(e.target.value)}
                  readOnly
                  className="bg-muted text-sm"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="contact-message" className="text-sm">Mensaje</Label>
                <Textarea
                  id="contact-message"
                  value={contactMessage}
                  onChange={(e) => setContactMessage(e.target.value)}
                  placeholder="Escribe tu consulta..."
                  rows={4}
                  required
                  className="text-sm"
                />
              </div>
              <Button type="submit" className="w-full text-sm">
                Enviar mensaje
              </Button>
            </form>
          </DialogContent>
        </Dialog>

        {/* Historial de pagos */}
        <Card>
          <CardHeader className="p-4 sm:p-6">
            <CardTitle className="text-base sm:text-lg">Últimos Pagos</CardTitle>
          </CardHeader>
          <CardContent className="p-4 sm:p-6 pt-0 sm:pt-0">
            {recentPayments.length === 0 ? (
              <div className="text-center py-6 sm:py-8">
                <CreditCard className="h-10 w-10 sm:h-12 sm:w-12 text-muted-foreground mx-auto mb-3" />
                <p className="text-sm sm:text-base text-muted-foreground">No hay pagos registrados.</p>
              </div>
            ) : (
              <div className="space-y-2">
                {recentPayments.map((p) => (
                  <div key={p.id} className="flex flex-col sm:flex-row sm:justify-between sm:items-center p-3 rounded-lg bg-muted/50 hover:bg-muted/70 transition-colors gap-2">
                    <div className="min-w-0">
                      <p className="font-medium text-xs sm:text-sm truncate">{p.concepto}</p>
                      <p className="text-xs text-muted-foreground">
                        {new Date(p.fechaPago).toLocaleDateString("es-ES")} · {p.metodoPago}
                      </p>
                    </div>
                    <span className="font-display font-bold text-primary text-sm sm:text-base self-end sm:self-auto">
                      ${p.monto}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  );
}