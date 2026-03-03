/**
 * Módulo centralizado de localStorage
 * Todas las operaciones de persistencia pasan por aquí
 */

import { Member, Payment, AdminCredentials, AuthSession } from "./types";

const KEYS = {
  members: "gym_members",
  payments: "gym_payments",
  admins: "gym_admins",   // Lista de administradores (cada uno con su gymId)
  gyms: "gym_gyms",       // Lista de gimnasios (opcional)
  session: "gym_session",
} as const;

// --- Helpers genéricos ---
function getItem<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function setItem<T>(key: string, value: T): void {
  localStorage.setItem(key, JSON.stringify(value));
}

// --- Administradores ---
export function getAdmins(): AdminCredentials[] {
  return getItem<AdminCredentials[]>(KEYS.admins, []);
}

export function saveAdmins(admins: AdminCredentials[]): void {
  setItem(KEYS.admins, admins);
}

// Inicializa un admin por defecto si no existe ninguno (gimnasio 'default-gym')
export function initializeDefaultAdmin() {
  const admins = getAdmins();
  if (admins.length === 0) {
    admins.push({
      id: '1',
      gymId: 'default-gym',
      username: 'admin',
      password: 'admin123',
    });
    saveAdmins(admins);
  }
}

/**
 * Valida credenciales de administrador.
 * @returns Objeto con validación y el gymId si es válido.
 */
export function validateAdmin(username: string, password: string): { valid: boolean; gymId?: string } {
  const admins = getAdmins();
  const admin = admins.find(a => a.username === username && a.password === password);
  if (admin) {
    return { valid: true, gymId: admin.gymId };
  }
  return { valid: false };
}

// --- Sesión ---
export function getSession(): AuthSession {
  return getItem<AuthSession>(KEYS.session, null);
}

export function setSession(session: AuthSession): void {
  if (session) {
    setItem(KEYS.session, session);
  } else {
    localStorage.removeItem(KEYS.session);
  }
}

// --- Código único de cliente (ahora depende del gymId) ---
export function generateCode(gymId?: string): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  // Verificar unicidad dentro del mismo gimnasio
  const members = gymId ? getMembers(gymId) : getMembers();
  if (members.some((m) => m.codigo === code)) return generateCode(gymId);
  return code;
}

// --- Miembros (con soporte multi-gimnasio) ---
export function getMembers(gymId?: string): Member[] {
  const members = getItem<Member[]>(KEYS.members, []);
  // Migración: asignar gymId por defecto a los que no tengan
  const migrated = members.map(m => {
    if (!m.gymId) {
      return { ...m, gymId: 'default-gym' };
    }
    return m;
  });
  if (JSON.stringify(members) !== JSON.stringify(migrated)) {
    saveMembers(migrated);
  }
  if (gymId) {
    return migrated.filter(m => m.gymId === gymId);
  }
  return migrated;
}

export function saveMembers(members: Member[]): void {
  setItem(KEYS.members, members);
}

export function addMember(member: Member): void {
  if (!member.gymId) {
    member.gymId = 'default-gym';
  }
  const members = getMembers();
  members.push(member);
  saveMembers(members);
}

export function updateMember(updated: Member): void {
  if (!updated.gymId) {
    updated.gymId = 'default-gym';
  }
  const members = getMembers().map((m) =>
    m.id === updated.id ? updated : m
  );
  saveMembers(members);
}

export function deleteMember(id: string): void {
  saveMembers(getMembers().filter((m) => m.id !== id));
}

export function findMemberByCodeAndEmail(codigo: string, email: string, gymId?: string): Member | undefined {
  const members = gymId ? getMembers(gymId) : getMembers();
  return members.find(
    (m) => m.codigo.toUpperCase() === codigo.toUpperCase() && m.email.toLowerCase() === email.toLowerCase()
  );
}

// --- Pagos (con soporte multi-gimnasio) ---
export function getPayments(gymId?: string): Payment[] {
  const payments = getItem<Payment[]>(KEYS.payments, []);
  // Migración
  const migrated = payments.map(p => {
    if (!p.gymId) {
      return { ...p, gymId: 'default-gym' };
    }
    return p;
  });
  if (JSON.stringify(payments) !== JSON.stringify(migrated)) {
    savePayments(migrated);
  }
  if (gymId) {
    return migrated.filter(p => p.gymId === gymId);
  }
  return migrated;
}

export function savePayments(payments: Payment[]): void {
  setItem(KEYS.payments, payments);
}

export function addPayment(payment: Payment): void {
  if (!payment.gymId) {
    payment.gymId = 'default-gym';
  }
  const payments = getPayments();
  payments.push(payment);
  savePayments(payments);
}