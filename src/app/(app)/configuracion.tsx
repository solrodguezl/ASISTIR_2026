import { Redirect } from 'expo-router';

// Esta pantalla ya no se usa: la gestión de permisos y organizaciones ahora
// se abre desde el menú desplegable en Perfil (ver app/(app)/perfil.tsx), no
// desde una pantalla aparte. Se deja este redirect por si algo todavía
// apunta a "/configuracion", en vez de borrar el archivo.
export default function ConfiguracionScreen() {
  return <Redirect href="/perfil" />;
}
