import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSyncExternalStore } from 'react';

import { Brand } from '../../constants/brand';
import { useEstadoSync } from '../../hooks/use-estado-sync';
import {
  obtenerEstadoServidor,
  pingServidor,
  suscribirEstadoServidor,
} from '../../offline/servidor';

/**
 * Indicador de conexión que se ve arriba en Inicio y en todas las pestañas:
 *  - Offline: el teléfono no tiene internet (lo que se guarde queda en el teléfono).
 *  - En línea: hay internet pero el servidor todavía no responde (despertando).
 *  - Conectado: el servidor respondió; los datos se envían de inmediato.
 */
export function IndicadorConexion() {
  const { enLinea } = useEstadoSync();
  const servidor = useSyncExternalStore(
    suscribirEstadoServidor,
    obtenerEstadoServidor,
    obtenerEstadoServidor,
  );

  let color: string;
  let titulo: string;
  let detalle: string;

  if (!enLinea) {
    color = Brand.danger;
    titulo = 'Offline';
    detalle = 'Sin internet · se guarda en el teléfono';
  } else if (servidor === 'conectado') {
    color = Brand.green;
    titulo = 'Conectado';
    detalle = 'Servidor disponible';
  } else if (servidor === 'sin_respuesta') {
    color = Brand.orangeDark;
    titulo = 'En línea';
    detalle = 'El servidor no responde · toca para reintentar';
  } else {
    color = '#E0A100';
    titulo = 'En línea';
    detalle = 'Conectando con el servidor…';
  }

  return (
    <Pressable
      style={styles.barra}
      onPress={() => void pingServidor()}
      accessibilityRole="button"
      accessibilityLabel={`Estado de conexión: ${titulo}. ${detalle}`}
    >
      <View style={[styles.punto, { backgroundColor: color }]} />
      <Text style={[styles.titulo, { color }]}>{titulo}</Text>
      <Text style={styles.detalle} numberOfLines={1}>
        {detalle}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  barra: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 5,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F3',
  },
  punto: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  titulo: {
    fontSize: 13,
    fontWeight: '800',
  },
  detalle: {
    flex: 1,
    fontSize: 13,
    color: Brand.muted,
  },
});
