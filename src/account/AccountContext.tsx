import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { OrderRecord } from '../types/store';

export interface Usuario {
  id: number;
  email: string;
  rol: 'cliente' | 'admin';
  nombre: string;
  telefono: string;
  ciudad: string;
  direccion: string;
  creado_en?: string;
  /** Dueño de la tienda (cuenta de ADMIN_EMAIL) */
  dueno?: boolean;
}

export interface PerfilInput {
  nombre: string;
  telefono: string;
  ciudad: string;
  direccion: string;
}

async function request<T>(url: string, method = 'GET', body?: unknown): Promise<T> {
  const r = await fetch(url, {
    method,
    credentials: 'same-origin',
    headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  let data: any = null;
  try {
    data = await r.json();
  } catch {
    // respuesta sin JSON
  }
  if (!r.ok) throw new Error(data?.error || 'No se pudo conectar con la tienda. Intenta de nuevo.');
  return data as T;
}

interface AccountState {
  user: Usuario | null;
  loading: boolean;
  orders: OrderRecord[];
  login: (email: string, password: string) => Promise<void>;
  register: (data: PerfilInput & { email: string; password: string }) => Promise<void>;
  logout: () => Promise<void>;
  updateProfile: (data: PerfilInput) => Promise<void>;
  changePassword: (actual: string, nueva: string) => Promise<void>;
  saveOrder: (order: OrderRecord) => Promise<void>;
}

const AccountContext = createContext<AccountState | null>(null);

export function AccountProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<Usuario | null>(null);
  const [loading, setLoading] = useState(true);
  const [orders, setOrders] = useState<OrderRecord[]>([]);

  const loadOrders = useCallback(async () => {
    try {
      const r = await request<{ pedidos: OrderRecord[] }>('/api/cuenta/pedidos');
      setOrders(r.pedidos);
    } catch {
      setOrders([]);
    }
  }, []);

  useEffect(() => {
    request<{ usuario: Usuario }>('/api/cuenta/me')
      .then((r) => {
        setUser(r.usuario);
        loadOrders();
      })
      .catch(() => setUser(null))
      .finally(() => setLoading(false));
  }, [loadOrders]);

  const value: AccountState = {
    user,
    loading,
    orders,
    login: async (email, password) => {
      const r = await request<{ usuario: Usuario }>('/api/cuenta/login', 'POST', { email, password });
      setUser(r.usuario);
      loadOrders();
    },
    register: async (data) => {
      const r = await request<{ usuario: Usuario }>('/api/cuenta/registro', 'POST', data);
      setUser(r.usuario);
      setOrders([]);
    },
    logout: async () => {
      await request('/api/cuenta/logout', 'POST').catch(() => {});
      setUser(null);
      setOrders([]);
    },
    updateProfile: async (data) => {
      const r = await request<{ usuario: Usuario }>('/api/cuenta/perfil', 'PUT', data);
      setUser(r.usuario);
    },
    changePassword: async (actual, nueva) => {
      await request('/api/cuenta/password', 'PUT', { actual, nueva });
    },
    saveOrder: async (order) => {
      // Sin cuenta también se guarda: el pedido llega al panel del administrador
      if (!user) {
        await request('/api/pedidos', 'POST', order);
        return;
      }
      await request('/api/cuenta/pedidos', 'POST', order);
      setUser((u) => (u ? { ...u, ciudad: order.city, direccion: order.address, telefono: u.telefono || order.phone } : u));
      loadOrders();
    },
  };

  return <AccountContext.Provider value={value}>{children}</AccountContext.Provider>;
}

export function useAccount() {
  const ctx = useContext(AccountContext);
  if (!ctx) throw new Error('useAccount debe usarse dentro de AccountProvider');
  return ctx;
}
