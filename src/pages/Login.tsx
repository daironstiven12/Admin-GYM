import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dumbbell, Activity } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { validateAdmin, findMemberByCodeAndEmail } from "@/lib/storage";
import { toast } from "sonner";
import "./login.css";

export default function Login() {
  const { login } = useAuth();

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!identifier.trim() || !password.trim()) {
      toast.error("Por favor completa todos los campos");
      return;
    }

    setIsLoading(true);

    setTimeout(() => {
      try {
        // Primero intentar como admin (usuario y contraseña)
        const adminResult = validateAdmin(identifier.trim(), password);

        if (adminResult.valid) {
          login('admin', { gymId: adminResult.gymId! });
          toast.success("Bienvenido, Administrador");
          return;
        }

        // Si no es admin, intentar como cliente (código y email)
        // Buscar sin gymId inicialmente, luego obtendremos el gymId del miembro encontrado
        const member = findMemberByCodeAndEmail(
          password.trim().toUpperCase(),
          identifier.trim().toLowerCase()
        );

        if (member) {
          login('client', { memberId: member.id, gymId: member.gymId });
          toast.success(`Bienvenido, ${member.nombre}`);
        } else {
          toast.error("Credenciales inválidas");
          setIsLoading(false);
        }
      } catch (error) {
        console.error("Login error:", error);
        toast.error("Error al iniciar sesión");
        setIsLoading(false);
      }
    }, 500);
  };

  return (
    <div className="login-container min-h-screen flex items-center justify-center p-4 relative overflow-hidden">
      {/* Fondo animado con figuras */}
      <div className="animated-bg">
        <div className="shape shape-1"></div>
        <div className="shape shape-2"></div>
        <div className="shape shape-3"></div>
        <div className="shape shape-4"></div>
        <div className="shape shape-5"></div>
      </div>

      <div className="w-full max-w-md space-y-6 relative z-10 animate-fade-in">
        {/* Logo con efecto mejorado */}
        <div className="text-center space-y-2 logo-container">
          <div className="mx-auto w-20 h-20 rounded-3xl bg-gradient-to-br from-primary to-primary/60 flex items-center justify-center shadow-2xl logo-icon">
            <Dumbbell className="h-10 w-10 text-primary-foreground" />
          </div>
          <h1 className="text-4xl font-display font-bold gym-title">
            GymPro
          </h1>
          <p className="text-muted-foreground">Sistema de Gestión de Gimnasios</p>
        </div>

        {/* Formulario único con mejoras visuales */}
        <Card className="border-0 shadow-2xl backdrop-blur-md bg-background/70 glass-card card-animate">
          <CardHeader>
            <CardTitle className="text-2xl">Iniciar Sesión</CardTitle>
            <CardDescription>Ingresa tus credenciales para acceder</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="space-y-2">
                <Label htmlFor="identifier" className="text-sm font-medium">
                  Usuario o correo electrónico
                </Label>
                <Input
                  id="identifier"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="ejemplo@correo.com"
                  required
                  disabled={isLoading}
                  autoComplete="username"
                  className="input-enhanced"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="password" className="text-sm font-medium">
                  Contraseña o código de acceso
                </Label>
                <Input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  disabled={isLoading}
                  autoComplete="current-password"
                  className="input-enhanced"
                />
              </div>
              <Button
                type="submit"
                className="w-full btn-primary-enhanced"
                disabled={isLoading}
              >
                {isLoading ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                    Verificando...
                  </>
                ) : (
                  "Acceder"
                )}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Mensaje sutil con icono */}
        <div className="helper-text">
          <Activity className="h-4 w-4" />
          <span>Los clientes usan su código y correo registrado</span>
        </div>
      </div>
    </div>
  );
}