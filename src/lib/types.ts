/** Tipos del sistema de gestión del gimnasio */

export interface Member {
  id: string;
  gymId: string; // Identificador del gimnasio al que pertenece
  codigo: string;
  nombre: string;
  apellido: string;
  cedula: string;
  telefono: string;
  email: string;
  fechaInscripcion: string;
  fechaVencimiento: string;
  plan: "mensual" | "trimestral" | "semestral" | "anual";
  estado: "activo" | "vencido";
  diaPago: number;
  notaMotivacion: string;
}

export interface Payment {
  id: string;
  gymId: string; // Identificador del gimnasio
  miembroId: string;
  miembroNombre: string;
  monto: number;
  fechaPago: string;
  metodoPago: "efectivo" | "transferencia" | "tarjeta";
  concepto: string;
}

export interface AdminCredentials {
  id: string;          // Identificador único del admin
  gymId: string;       // Gimnasio al que pertenece
  username: string;
  password: string;
}

export type AuthSession =
  | { role: "admin"; gymId: string }
  | { role: "client"; memberId: string; gymId: string }
  | null;

/** Duración en meses según el plan */
export const PLAN_DURACION: Record<Member["plan"], number> = {
  mensual: 1,
  trimestral: 3,
  semestral: 6,
  anual: 12,
};

export const PLAN_PRECIO: Record<Member["plan"], number> = {
  mensual: 30,
  trimestral: 80,
  semestral: 150,
  anual: 280,
};

export interface Trainer {
  id: string;
  nombre: string;
  apellido: string;
  especialidad: string;
  email: string;
  telefono?: string;
  foto?: string;
}