/** Login del panel (diseño Stitch "Login"). Usuario o correo + contraseña. */
import { useState, type FormEvent } from 'react';
import { Copo, Guirnalda, Nieve } from '../ui/Decoracion';
import { Icono } from '../ui/Icono';

interface Props { onEntrar: (usuario: string, contrasena: string) => Promise<void> }

const campo = 'w-full rounded-md border border-plateado/35 bg-azul-noche px-4 py-3 text-body-lg text-blanco-nieve placeholder:text-plateado/60 focus:outline-none focus:ring-2 focus:ring-azul-principal';

export function Login({ onEntrar }: Props) {
  const [usuario, setUsuario] = useState('');
  const [contrasena, setContrasena] = useState('');
  const [verContrasena, setVerContrasena] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    setEnviando(true);
    setError(null);
    try { await onEntrar(usuario, contrasena); } catch (err) { setError((err as Error).message); } finally { setEnviando(false); }
  };

  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden">
      <Nieve cantidad={20} />
      <Copo className="-left-10 top-4 h-40 w-40 text-plateado opacity-10" />
      <Copo className="-bottom-10 -right-10 h-48 w-48 text-blanco-nieve opacity-10" />
      <Guirnalda />
      <main className="relative z-10 flex flex-1 items-center justify-center px-4 pb-12">
        <form onSubmit={enviar} className="flex w-full max-w-[360px] flex-col gap-4 rounded-lg border border-plateado/35 bg-azul-profundo p-6">
          <div className="flex flex-col items-center gap-3 text-center">
            <div className="rounded-md border border-plateado/35 bg-blanco-nieve px-4 py-2">
              <img src="/logo-multicom.jpeg" alt="Multicom 10 años" className="h-10 w-auto object-contain" />
            </div>
            <h1 className="font-headline text-headline-lg">Panel de control</h1>
            <span className="rounded-full bg-azul-noche px-3 py-1 text-label-sm font-semibold text-celeste-claro">Solo organizadores</span>
          </div>

          <label className="flex flex-col gap-2 text-label-lg font-bold">
            Usuario o correo
            <input className={campo} value={usuario} onChange={(e) => setUsuario(e.target.value)} autoComplete="username" placeholder="organizador@multicom.com" required />
          </label>
          <label className="flex flex-col gap-2 text-label-lg font-bold">
            Contraseña
            <span className="relative">
              <input className={`${campo} pr-12`} type={verContrasena ? 'text' : 'password'} value={contrasena}
                onChange={(e) => setContrasena(e.target.value)} autoComplete="current-password" required />
              <button type="button" onClick={() => setVerContrasena((v) => !v)} aria-label={verContrasena ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-celeste-claro hover:text-blanco-nieve">
                <Icono nombre={verContrasena ? 'visibility_off' : 'visibility'} className="text-[22px]" />
              </button>
            </span>
          </label>

          <button disabled={enviando} className="w-full rounded-full bg-dorado-suave py-3.5 text-label-lg font-bold text-azul-noche transition-colors hover:bg-blanco-nieve">
            {enviando ? 'Entrando…' : 'Entrar'}
          </button>

          <p role={error ? 'alert' : undefined} className="flex items-center gap-2 rounded-md border border-plateado/35 bg-azul-noche px-3 py-2.5 text-label-sm font-semibold text-dorado-suave">
            <Icono nombre={error ? 'error' : 'info'} className="text-[18px]" />
            {error ?? 'Ingresa tus credenciales de organizador.'}
          </p>
        </form>
      </main>
    </div>
  );
}
