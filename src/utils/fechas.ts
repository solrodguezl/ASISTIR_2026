// Fechas en la app: se muestran como DD/MM/AAAA (como se escriben en
// Colombia) y se guardan/envían al backend como AAAA-MM-DD.

const ISO_REGEX = /^(\d{4})-(\d{2})-(\d{2})$/;

/** Fecha local de hoy en AAAA-MM-DD (sin el desfase de toISOString en UTC). */
export function hoyISO(): string {
  const d = new Date();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${mm}-${dd}`;
}

/** true si "AAAA-MM-DD" es una fecha que existe en el calendario. */
export function esFechaISOValida(valor: string | null | undefined): boolean {
  const m = ISO_REGEX.exec(valor ?? '');
  if (!m) return false;

  const anio = Number(m[1]);
  const mes = Number(m[2]);
  const dia = Number(m[3]);
  const fecha = new Date(anio, mes - 1, dia);

  return (
    anio >= 1900 &&
    fecha.getFullYear() === anio &&
    fecha.getMonth() === mes - 1 &&
    fecha.getDate() === dia
  );
}

/** "AAAA-MM-DD" -> "DD/MM/AAAA" (deja igual lo que no sea una fecha ISO). */
export function isoADisplay(valor: string | null | undefined): string {
  const m = ISO_REGEX.exec(valor ?? '');
  return m ? `${m[3]}/${m[2]}/${m[1]}` : '';
}

/**
 * Máscara mientras se escribe: solo deja dígitos y pone las barras solas.
 * "18092026" -> "18/09/2026".
 */
export function enmascararFecha(texto: string): string {
  const digitos = texto.replace(/\D/g, '').slice(0, 8);

  if (digitos.length <= 2) return digitos;
  if (digitos.length <= 4) return `${digitos.slice(0, 2)}/${digitos.slice(2)}`;
  return `${digitos.slice(0, 2)}/${digitos.slice(2, 4)}/${digitos.slice(4)}`;
}

/** "DD/MM/AAAA" completa y válida -> "AAAA-MM-DD"; si no, null. */
export function displayAISO(texto: string): string | null {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(texto);
  if (!m) return null;

  const iso = `${m[3]}-${m[2]}-${m[1]}`;
  return esFechaISOValida(iso) ? iso : null;
}

/** Años cumplidos a hoy desde una fecha de nacimiento AAAA-MM-DD; null si no es válida o es futura. */
export function calcularEdad(fechaNacimiento: string | null | undefined): number | null {
  if (!fechaNacimiento || !esFechaISOValida(fechaNacimiento)) return null;

  const [anio, mes, dia] = fechaNacimiento.split('-').map(Number);
  const hoy = new Date();

  let edad = hoy.getFullYear() - anio;
  const yaCumplio =
    hoy.getMonth() + 1 > mes || (hoy.getMonth() + 1 === mes && hoy.getDate() >= dia);
  if (!yaCumplio) edad -= 1;

  return edad >= 0 && edad <= 120 ? edad : null;
}
