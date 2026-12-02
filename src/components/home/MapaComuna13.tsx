import { Ionicons } from '@expo/vector-icons';
import { useMemo, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';
import Svg, { Circle, G, Polygon, Text as SvgText } from 'react-native-svg';

import { BARRIOS_COMUNA_13 } from '../../constants/barriosComuna13';
import { Brand } from '../../constants/brand';

// Ancho fijo del sistema de coordenadas del dibujo; el alto sale de la forma
// real de la comuna, y el SVG se escala al ancho de la pantalla.
const ANCHO_VISTA = 1000;
const MARGEN = 20;

const normalizar = (texto: string) => texto.normalize('NFC').trim().toLowerCase();

// Proyección simple (equirectangular) de [longitud, latitud] al plano del
// dibujo. Para un área del tamaño de una comuna la distorsión es despreciable;
// se corrige la longitud por cos(latitud) para que las formas no se estiren.
function construirProyeccion() {
  let minLon = Infinity;
  let maxLon = -Infinity;
  let minLat = Infinity;
  let maxLat = -Infinity;

  for (const barrio of BARRIOS_COMUNA_13) {
    for (const anillo of barrio.anillos) {
      for (const [lon, lat] of anillo) {
        minLon = Math.min(minLon, lon);
        maxLon = Math.max(maxLon, lon);
        minLat = Math.min(minLat, lat);
        maxLat = Math.max(maxLat, lat);
      }
    }
  }

  const factorLon = Math.cos((((minLat + maxLat) / 2) * Math.PI) / 180);
  const anchoGeo = (maxLon - minLon) * factorLon;
  const altoGeo = maxLat - minLat;
  const escala = (ANCHO_VISTA - MARGEN * 2) / anchoGeo;
  const altoVista = altoGeo * escala + MARGEN * 2;

  const proyectar = ([lon, lat]: [number, number]): [number, number] => [
    MARGEN + (lon - minLon) * factorLon * escala,
    MARGEN + (maxLat - lat) * escala,
  ];

  return { proyectar, altoVista };
}

interface Props {
  /** Personas caracterizadas por nombre de barrio (los que no vengan cuentan 0). */
  conteos: Record<string, number>;
  cargando: boolean;
  error: string;
}

export function MapaComuna13({ conteos, cargando, error }: Props) {
  const [anchoPantalla, setAnchoPantalla] = useState(0);
  const [seleccionado, setSeleccionado] = useState<string | null>(null);

  const { formas, altoVista } = useMemo(() => {
    const { proyectar, altoVista: alto } = construirProyeccion();

    return {
      altoVista: alto,
      formas: BARRIOS_COMUNA_13.map((barrio) => ({
        nombre: barrio.nombre,
        puntos: barrio.anillos.map((anillo) =>
          anillo.map((p) => proyectar(p).map((v) => v.toFixed(1)).join(',')).join(' '),
        ),
        centro: proyectar(barrio.centro),
      })),
    };
  }, []);

  const conteoNormalizado = useMemo(() => {
    const mapa = new Map<string, number>();
    for (const [nombre, total] of Object.entries(conteos)) {
      mapa.set(normalizar(nombre), total);
    }
    return mapa;
  }, [conteos]);

  const totalDe = (nombre: string) => conteoNormalizado.get(normalizar(nombre)) ?? 0;
  const maximo = Math.max(1, ...formas.map((f) => totalDe(f.nombre)));
  const totalComuna = formas.reduce((suma, f) => suma + totalDe(f.nombre), 0);

  // Más intensidad de naranja = más personas caracterizadas en ese barrio.
  const colorDe = (nombre: string) => {
    const total = totalDe(nombre);
    if (total === 0) return { fill: '#E9E9EE', opacidad: 1 };
    return { fill: Brand.orange, opacidad: 0.25 + 0.65 * (total / maximo) };
  };

  const onLayout = (e: LayoutChangeEvent) => setAnchoPantalla(e.nativeEvent.layout.width);
  const altoPantalla = anchoPantalla > 0 ? (anchoPantalla * altoVista) / ANCHO_VISTA : 0;

  const alternar = (nombre: string) =>
    setSeleccionado((actual) => (actual === nombre ? null : nombre));

  return (
    <View style={styles.card}>
      <Text style={styles.titulo}>Mapa de la Comuna 13</Text>
      <Text style={styles.subtitulo}>
        Personas caracterizadas por barrio · Total: {totalComuna}
      </Text>

      <View style={styles.mapa} onLayout={onLayout}>
        {anchoPantalla > 0 ? (
          <Svg
            width={anchoPantalla}
            height={altoPantalla}
            viewBox={`0 0 ${ANCHO_VISTA} ${altoVista.toFixed(1)}`}
          >
            {/* onPress va solo en cada forma (no también en el <G>): en web el
                clic sube al grupo y se dispararía dos veces, abriendo y
                cerrando el detalle a la vez. */}
            {formas.map((forma) => {
              const { fill, opacidad } = colorDe(forma.nombre);
              const activo = seleccionado === forma.nombre;

              return (
                <G key={forma.nombre}>
                  {forma.puntos.map((puntos, i) => (
                    <Polygon
                      key={i}
                      points={puntos}
                      fill={fill}
                      fillOpacity={opacidad}
                      stroke={activo ? Brand.navy : '#FFFFFF'}
                      strokeWidth={activo ? 5 : 2.5}
                      onPress={() => alternar(forma.nombre)}
                    />
                  ))}
                </G>
              );
            })}

            {/* Etiquetas con el número, encima de todas las formas para que
                ningún barrio vecino las tape. */}
            {formas.map((forma) => {
              const [cx, cy] = forma.centro;
              const activo = seleccionado === forma.nombre;

              return (
                <G key={`n-${forma.nombre}`}>
                  <Circle
                    cx={cx}
                    cy={cy}
                    r={activo ? 26 : 20}
                    fill={activo ? Brand.navy : '#FFFFFF'}
                    stroke={Brand.navy}
                    strokeWidth={2}
                    onPress={() => alternar(forma.nombre)}
                  />
                  <SvgText
                    x={cx}
                    y={cy + 7}
                    fontSize={activo ? 22 : 19}
                    fontWeight="bold"
                    textAnchor="middle"
                    fill={activo ? '#FFFFFF' : Brand.navy}
                    onPress={() => alternar(forma.nombre)}
                  >
                    {String(totalDe(forma.nombre))}
                  </SvgText>
                </G>
              );
            })}
          </Svg>
        ) : null}

        {cargando ? (
          <View style={styles.cargando}>
            <ActivityIndicator color={Brand.orange} />
          </View>
        ) : null}
      </View>

      {error ? <Text style={styles.error}>{error}</Text> : null}

      {seleccionado ? (
        <View style={styles.detalle}>
          <Ionicons name="location" size={20} color={Brand.orangeDark} />
          <Text style={styles.detalleTexto}>
            <Text style={styles.detalleBarrio}>{seleccionado}</Text>
            {': '}
            {totalDe(seleccionado)} persona{totalDe(seleccionado) === 1 ? '' : 's'} caracterizada
            {totalDe(seleccionado) === 1 ? '' : 's'}
          </Text>
        </View>
      ) : (
        <Text style={styles.ayuda}>Toca un barrio para ver su detalle.</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1.5,
    borderColor: Brand.navy,
    borderRadius: 20,
    padding: 16,
    marginBottom: 16,
  },
  titulo: {
    fontSize: 20,
    fontWeight: '800',
    textAlign: 'center',
    color: Brand.navy,
  },
  subtitulo: {
    fontSize: 13,
    textAlign: 'center',
    color: Brand.muted,
    marginTop: 2,
    marginBottom: 10,
  },
  mapa: {
    width: '100%',
  },
  cargando: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  error: {
    color: Brand.danger,
    textAlign: 'center',
    marginTop: 8,
  },
  detalle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 10,
    backgroundColor: Brand.cream,
    borderRadius: 12,
    padding: 10,
  },
  detalleTexto: {
    flex: 1,
    fontSize: 15,
    color: Brand.navy,
  },
  detalleBarrio: {
    fontWeight: '800',
  },
  ayuda: {
    fontSize: 13,
    color: Brand.muted,
    textAlign: 'center',
    marginTop: 10,
    fontStyle: 'italic',
  },
});
