// Estado del servidor (backend en Render) para el indicador de conexión.
// Distinto de "hay internet": en el plan gratuito de Render el servidor se
// duerme y tarda varios segundos en despertar aunque el teléfono tenga red.

export type EstadoServidor = 'desconocido' | 'conectando' | 'conectado' | 'sin_respuesta';

let estado: EstadoServidor = 'desconocido';
const listeners = new Set<() => void>();

export const obtenerEstadoServidor = () => estado;

export function suscribirEstadoServidor(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function marcarServidor(nuevo: EstadoServidor) {
  if (estado === nuevo) return;
  estado = nuevo;
  listeners.forEach((l) => l());
}

const TIMEOUT_PING_MS = 60_000;
let pingEnCurso: Promise<void> | null = null;

/**
 * Pregunta a /health si el servidor responde. De paso lo mantiene despierto
 * mientras la app está abierta, así las pantallas cargan más rápido.
 */
export function pingServidor(): Promise<void> {
  pingEnCurso ??= ejecutarPing().finally(() => {
    pingEnCurso = null;
  });
  return pingEnCurso;
}

async function ejecutarPing(): Promise<void> {
  const apiUrl = (process.env.EXPO_PUBLIC_API_URL ?? '').trim().replace(/\/+$/, '');
  if (!apiUrl) return;

  // /health vive en la raíz del backend, no bajo /api.
  const healthUrl = `${apiUrl.replace(/\/api$/, '')}/health`;

  if (estado !== 'conectado') marcarServidor('conectando');

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_PING_MS);

  try {
    const res = await fetch(healthUrl, { signal: controller.signal });
    marcarServidor(res.ok ? 'conectado' : 'sin_respuesta');
  } catch {
    marcarServidor('sin_respuesta');
  } finally {
    clearTimeout(timer);
  }
}
