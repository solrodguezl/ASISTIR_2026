import { nombreCompleto, type Miembro } from '../services/miembrosService';

// Mismos colores/estilo de avatar usados en Miembros y en el perfil que ve el
// administrador de cada registrado — un solo lugar para no repetirlo.
const AVATAR_COLORS = ['#B0463C', '#2E6B3F', '#D9761E', '#6B4C9A', '#2F6F8F'];

export function colorAvatar(id: string): string {
  let hash = 0;
  for (const ch of id) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return AVATAR_COLORS[hash % AVATAR_COLORS.length];
}

export function iniciales(m: Pick<Miembro, 'id' | 'nombres' | 'apellidos'>): string {
  const texto = nombreCompleto(m as Miembro);
  const partes = texto.split(/\s+/).filter(Boolean);
  return ((partes[0]?.[0] ?? '') + (partes[1]?.[0] ?? '')).toUpperCase() || '?';
}
