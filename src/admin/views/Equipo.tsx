import React, { useEffect, useState } from 'react';
import { Eye, EyeOff, Loader2, ShieldCheck, UserPlus } from 'lucide-react';
import { Admin, adminApi } from '../api';
import { PageHeader, Spinner, btnGhost, btnPrimary, card, input, label, useConfirm, useToast } from '../ui';

const desde = (v: string) => new Date(v).toLocaleDateString('es-CO', { day: 'numeric', month: 'short', year: 'numeric' });

export function Equipo({ email: miCorreo, dueno }: { email: string; dueno: boolean }) {
  const [equipo, setEquipo] = useState<Admin[] | null>(null);
  const [nuevo, setNuevo] = useState({ email: '', nombre: '', password: '' });
  const [verPw, setVerPw] = useState(false);
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  const confirm = useConfirm();

  const cargar = () =>
    adminApi
      .equipo()
      .then((r) => setEquipo(r.equipo))
      .catch((e) => toast(e.message, 'error'));
  useEffect(() => {
    cargar();
  }, []);

  const agregar = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const r = await adminApi.agregarAdmin({ ...nuevo, email: nuevo.email.trim() });
      toast(r.existia ? `${r.admin.email} ya tenía cuenta: ahora es administrador` : `${r.admin.email} ya puede entrar al panel`);
      setNuevo({ email: '', nombre: '', password: '' });
      setVerPw(false);
      cargar();
    } catch (err) {
      toast((err as Error).message, 'error');
    } finally {
      setBusy(false);
    }
  };

  const quitar = async (a: Admin) => {
    const ok = await confirm({
      title: `Quitar a ${a.nombre || a.email} del equipo`,
      body: 'Pierde el acceso al panel al instante. Su cuenta sigue existiendo como cliente.',
      confirm: 'Quitar acceso',
      danger: true,
    });
    if (!ok) return;
    try {
      await adminApi.quitarAdmin(a.id);
      toast('Acceso quitado');
      cargar();
    } catch (e) {
      toast((e as Error).message, 'error');
    }
  };

  if (!equipo) return <Spinner />;

  return (
    <div className="max-w-3xl">
      <PageHeader
        title="Equipo"
        subtitle="Personas que pueden entrar al panel: ven y editan pedidos, productos y clientes."
      />

      <ul className={`${card} divide-y divide-border-subtle overflow-hidden`}>
        {equipo.map((a) => (
          <li key={a.id} className="flex items-center gap-3 p-4">
            <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-on-surface font-display font-extrabold text-white">
              {(a.nombre || a.email).charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold">
                {a.nombre || a.email}
                {a.email === miCorreo && <span className="font-normal text-secondary"> (tú)</span>}
              </p>
              <p className="truncate text-[13px] text-secondary">
                {a.email}, desde {desde(a.creado_en)}
              </p>
            </div>
            {a.dueno ? (
              <span className="flex items-center gap-1 rounded-full bg-surface-container px-2.5 py-1 text-xs font-bold">
                <ShieldCheck className="h-3.5 w-3.5" /> Dueño
              </span>
            ) : (
              dueno && (
                <button onClick={() => quitar(a)} className={`${btnGhost} text-primary`}>
                  Quitar
                </button>
              )
            )}
          </li>
        ))}
      </ul>

      {dueno ? (
        <form onSubmit={agregar} className={`${card} mt-6 p-5`}>
          <h2 className="flex items-center gap-2 font-display text-base font-bold">
            <UserPlus className="h-5 w-5" /> Agregar administrador
          </h2>
          <p className="mt-0.5 text-[13px] text-secondary">
            Si el correo ya tiene cuenta en la tienda, se le da acceso al panel y la contraseña solo cambia si escribes una.
          </p>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label className={label} htmlFor="eq-email">Correo</label>
              <input
                id="eq-email"
                type="email"
                required
                autoComplete="off"
                autoCapitalize="none"
                className={input}
                value={nuevo.email}
                onChange={(e) => setNuevo((n) => ({ ...n, email: e.target.value.replace(/\s/g, '') }))}
              />
            </div>
            <div>
              <label className={label} htmlFor="eq-nombre">Nombre</label>
              <input id="eq-nombre" className={input} value={nuevo.nombre} onChange={(e) => setNuevo((n) => ({ ...n, nombre: e.target.value }))} />
            </div>
            <div className="sm:col-span-2">
              <label className={label} htmlFor="eq-pw">Contraseña</label>
              <div className="relative max-w-sm">
                <input
                  id="eq-pw"
                  type={verPw ? 'text' : 'password'}
                  autoComplete="new-password"
                  minLength={8}
                  className={`${input} pr-11`}
                  value={nuevo.password}
                  onChange={(e) => setNuevo((n) => ({ ...n, password: e.target.value }))}
                />
                <button
                  type="button"
                  onClick={() => setVerPw((v) => !v)}
                  className="absolute right-1.5 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-lg text-secondary hover:bg-surface-container cursor-pointer"
                  aria-label={verPw ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                >
                  {verPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              <p className="mt-1.5 text-xs text-secondary">Mínimo 8 caracteres. Después la persona puede cambiarla en Mi cuenta, Seguridad.</p>
            </div>
          </div>
          <button className={`${btnPrimary} mt-5`} disabled={busy}>
            {busy && <Loader2 className="h-4 w-4 animate-spin" />} Agregar al equipo
          </button>
        </form>
      ) : (
        <p className="mt-4 text-sm text-secondary">Solo el dueño de la tienda puede agregar o quitar administradores.</p>
      )}
    </div>
  );
}
