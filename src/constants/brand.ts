export const Brand = {
  orange: '#F58A07',
  orangeDark: '#D9761E',
  orangeSoft: '#F8CD94',
  navy: '#1B2233',
  green: '#2E7D32',
  greenSoft: '#E3F1E4',
  maroon: '#8B1220',
  cream: '#FDF6EC',
  white: '#FFFFFF',
  border: '#D9D9DE',
  muted: '#6B7080',
  danger: '#C0392B',
} as const;

export const ROL_LABEL: Record<string, string> = {
  DIRECTOR: 'Director',
  COORDINADOR: 'Coordinador',
  GESTOR: 'Gestor',
  'ADMINISTRADOR INVESTIGATIVO': 'Administrador investigativo',
};

export const ROL_COLOR: Record<string, string> = {
  DIRECTOR: Brand.maroon,
  COORDINADOR: '#2E6B3F',
  GESTOR: Brand.orangeDark,
  'ADMINISTRADOR INVESTIGATIVO': Brand.navy,
};

// Qué puede hacer cada rol en la app hoy (para mostrarlo en el selector de
// rol al crear/editar un miembro). No es un catálogo nuevo de permisos: es
// una descripción fiel de lo que ya hace cumplir el backend (rolesAsignablesPara,
// membresiaPara, y el permiso 'solicitud_rol.revisar' que solo tiene
// ADMINISTRADOR INVESTIGATIVO).
export const ROL_DESCRIPCION: Record<string, string> = {
  GESTOR:
    'Registra asistencia y caracterización de la comunidad en su organización. No puede crear, editar ni gestionar otros usuarios.',
  COORDINADOR:
    'Todo lo que puede hacer un Gestor, además de crear, editar, activar/desactivar y restablecer la contraseña de los Gestores de su organización.',
  DIRECTOR:
    'Todo lo que puede hacer un Coordinador, además de crear y gestionar Coordinadores y Gestores de su organización, y ver el resumen de actividad de cada uno.',
  'ADMINISTRADOR INVESTIGATIVO':
    'Acceso a todas las organizaciones: puede ver y gestionar cualquier organización y sus miembros (crear, editar, activar/desactivar, restablecer contraseña, sin importar su rol), y revisar, aprobar o rechazar las solicitudes de ascenso de rol de cualquier usuario.',
};

// Jerarquía de roles (debe reflejar rol.nivel en la base de datos): GESTOR <
// COORDINADOR < DIRECTOR < ADMINISTRADOR INVESTIGATIVO. Se usa en el front
// solo para no ofrecer opciones que el backend igual rechazaría (HU-03); la
// regla real se aplica siempre en el servidor.
export const NIVEL_ROL: Record<string, number> = {
  GESTOR: 1,
  COORDINADOR: 2,
  DIRECTOR: 3,
  'ADMINISTRADOR INVESTIGATIVO': 4,
};

/** Roles que alguien con este rol puede crear/editar: los de nivel menor al suyo. */
export const rolesAsignablesPara = (rol: string | undefined | null): string[] => {
  const nivel = rol ? NIVEL_ROL[rol] : undefined;
  if (!nivel) return [];
  return ['DIRECTOR', 'COORDINADOR', 'GESTOR'].filter((r) => NIVEL_ROL[r] < nivel);
};
