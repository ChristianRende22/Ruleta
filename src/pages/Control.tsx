/**
 * /control: panel del admin (celular, tablet o compu). Login + verificación
 * de admin, y luego las secciones. Nada de esto se ve en el proyector.
 */
import { useState } from 'react';
import { EditorTandas } from '../control/EditorTandas';
import { Historial } from '../control/Historial';
import { Marco, PESTANAS, type Pestana } from '../control/Marco';
import { PanelSorteo } from '../control/PanelSorteo';
import { Participantes } from '../control/Participantes';
import { useControlSorteo } from '../hooks/useControlSorteo';
import { useDispositivo } from '../hooks/useDispositivo';
import { useSesion } from '../hooks/useSesion';
import { Nieve } from '../ui/Decoracion';
import { Login } from './Login';

/** Pantalla de espera o error a pantalla completa. */
function Estado({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-screen place-items-center p-6 text-center">
      <Nieve cantidad={16} />
      <div className="relative flex flex-col items-center gap-4 text-body-lg">{children}</div>
    </div>
  );
}

/** '#tandas' -> 'tandas'; cualquier otra cosa -> 'sorteo'. */
export function pestanaDelHash(hash: string): Pestana {
  const id = hash.replace('#', '');
  return PESTANAS.some((p) => p.id === id) ? (id as Pestana) : 'sorteo';
}

export function Control() {
  const { sesion, esAdmin, cargando, entrar, salir } = useSesion();
  const control = useControlSorteo(Boolean(sesion && esAdmin));
  const dispositivo = useDispositivo();
  // La pestaña vive en el hash (#tandas) para que al recargar no te regrese a Sorteo
  const [pestana, setPestanaEstado] = useState<Pestana>(() => pestanaDelHash(window.location.hash));
  const setPestana = (p: Pestana) => { setPestanaEstado(p); window.history.replaceState(null, '', `#${p}`); };

  if (cargando) return <Estado>Cargando…</Estado>;
  if (!sesion) return <Login onEntrar={entrar} />;
  if (!esAdmin) {
    return (
      <Estado>
        <p>Tu usuario no tiene permiso para controlar el sorteo.</p>
        <button type="button" onClick={salir} className="rounded-full border border-plateado px-5 py-2.5 font-bold">Salir</button>
      </Estado>
    );
  }
  if (!control.estado) return <Estado>{control.error ?? 'Cargando sorteo…'}</Estado>;

  const { estado, despachar } = control;
  return (
    <Marco dispositivo={dispositivo} pestana={pestana} onPestana={setPestana} onSalir={salir} error={control.error}>
      {pestana === 'sorteo' && (
        <PanelSorteo dispositivo={dispositivo} estado={estado} pantalla={control.pantalla} pendiente={control.pendiente}
          guardando={control.guardando} despachar={despachar} girar={control.girar} confirmar={control.confirmar} descartar={control.descartar} />
      )}
      {pestana === 'tandas' && <EditorTandas dispositivo={dispositivo} estado={estado} despachar={despachar} />}
      {pestana === 'personas' && <Participantes dispositivo={dispositivo} estado={estado} despachar={despachar} />}
      {pestana === 'historial' && <Historial estado={estado} despachar={despachar} />}
    </Marco>
  );
}
