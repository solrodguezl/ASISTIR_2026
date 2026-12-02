import { Ionicons } from '@expo/vector-icons';
import { router, type Href } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { ApiError } from '../../api/client';
import { AppButton } from '../../components/ui/AppButton';
import { AppBottomNav } from '../../components/ui/BottomNavigation';
import { FormInput } from '../../components/ui/FormInput';
import { ScreenContainer } from '../../components/ui/ScreenContainer';
import { Brand, ROL_COLOR, ROL_LABEL } from '../../constants/brand';
import { NIVEL_ROL, nivelDe, ROL_SOLICITABLE_LABEL } from '../../constants/roles';
import { useAuth } from '../../context/AuthContext';
import { useSesion } from '../../hooks/use-sesion';
import { useYo } from '../../hooks/use-yo';
import {
  nombreCompleto,
  obtenerResumenYo,
  type ResumenActividad,
} from '../../services/miembrosService';
import {
  actualizarMiPerfil,
  obtenerMiPerfil,
} from '../../services/perfilesService';
import {
  listarSolicitudesAdmin,
  marcarSolicitudesVistas,
  misSolicitudes,
  type Solicitud,
} from '../../services/solicitudesRolService';
import { colorAvatar, iniciales } from '../../utils/avatar';

const formatearFecha = (fecha: string | null) => (fecha ? fecha : 'Sin registros aún');

export default function PerfilScreen() {
  const { logout } = useAuth();
  const { sesion } = useSesion();
  const { yo } = useYo();

  const nivelActual = nivelDe(sesion?.rol);
  const puedeSolicitar = nivelActual > 0 && nivelActual < NIVEL_ROL.DIRECTOR;
  const esAdmin = Boolean(sesion?.permisos.includes('solicitud_rol.revisar'));
  const puedeConfigurar = puedeSolicitar || esAdmin;

  // Datos editables del perfil (tabla "perfiles"): nombres, apellidos y
  // teléfono. El resto (rol, organización, documento) no se edita aquí.
  const [nombres, setNombres] = useState('');
  const [apellidos, setApellidos] = useState('');
  const [telefono, setTelefono] = useState('');
  const [loadingPerfil, setLoadingPerfil] = useState(true);
  const [saving, setSaving] = useState(false);
  const [mensaje, setMensaje] = useState<{ tipo: 'ok' | 'error'; texto: string } | null>(null);
  const [editVisible, setEditVisible] = useState(false);

  // Resumen de actividad propio (lo que organiza esta persona), para el
  // "Resumen rápido" y las "Actividades organizadas" del mockup.
  const [resumen, setResumen] = useState<ResumenActividad | null>(null);
  const [loadingResumen, setLoadingResumen] = useState(true);

  // Menú desplegable (reemplaza la rueda de configuración) y la campanita de
  // al lado: para un admin avisa de solicitudes nuevas por revisar; para
  // quien puede pedir un rol, avisa cuando YA le respondieron la suya.
  const [menuAbierto, setMenuAbierto] = useState(false);
  const [avisoAbierto, setAvisoAbierto] = useState(false);
  const [pendientesAdmin, setPendientesAdmin] = useState(0);
  const [respuestasSinVer, setRespuestasSinVer] = useState<Solicitud[]>([]);

  useEffect(() => {
    let activo = true;

    if (esAdmin) {
      listarSolicitudesAdmin('pendiente')
        .then((lista) => {
          if (activo) setPendientesAdmin(lista.length);
        })
        .catch(() => {
          // Si falla, simplemente no se muestra número en la campanita.
        });
    } else if (puedeSolicitar) {
      misSolicitudes()
        .then((lista) => {
          if (activo) {
            setRespuestasSinVer(
              lista.filter((s) => s.estado !== 'pendiente' && !s.vista_por_usuario),
            );
          }
        })
        .catch(() => {
          // Igual: sin número en la campanita si falla.
        });
    }

    return () => {
      activo = false;
    };
  }, [esAdmin, puedeSolicitar]);

  const abrirAviso = () => {
    setAvisoAbierto((v) => !v);
    setMenuAbierto(false);

    // Al ver la respuesta se marca como vista, para que la campanita se
    // apague (el mensaje sigue mostrándose mientras el aviso esté abierto).
    if (!esAdmin && respuestasSinVer.length > 0) {
      void marcarSolicitudesVistas().catch(() => {
        // Si falla, no pasa nada grave: se reintentará en la próxima visita.
      });
    }
  };

  const mensajeAviso = esAdmin
    ? pendientesAdmin > 0
      ? `${pendientesAdmin} solicitud${pendientesAdmin === 1 ? '' : 'es'} pendiente${pendientesAdmin === 1 ? '' : 's'} por revisar.`
      : 'No hay solicitudes pendientes.'
    : respuestasSinVer.length > 0
      ? (() => {
          const ultima = respuestasSinVer[0];
          const rolTexto = ROL_SOLICITABLE_LABEL[ultima.rol_solicitado] ?? ultima.rol_solicitado;
          const base = `Tu solicitud de ${rolTexto} fue ${ultima.estado === 'aprobada' ? 'aprobada' : 'rechazada'}.`;
          return respuestasSinVer.length > 1
            ? `${base} (+${respuestasSinVer.length - 1} más)`
            : base;
        })()
      : 'No tienes novedades.';

  const huboAviso = esAdmin ? pendientesAdmin > 0 : respuestasSinVer.length > 0;

  const cargarPerfil = useCallback(async () => {
    try {
      const perfil = await obtenerMiPerfil();
      setNombres(perfil.nombres);
      setApellidos(perfil.apellidos);
      setTelefono(perfil.telefono ?? '');
    } catch (error) {
      if (error instanceof ApiError && error.status === 404) {
        // El usuario todavía no tiene perfil. Dejamos el formulario vacío.
        return;
      }

      const message = error instanceof Error ? error.message : 'No fue posible cargar el perfil.';
      setMensaje({ tipo: 'error', texto: message });
    } finally {
      setLoadingPerfil(false);
    }
  }, []);

  useEffect(() => {
    void cargarPerfil();
  }, [cargarPerfil]);

  useEffect(() => {
    let activo = true;

    obtenerResumenYo()
      .then((datos) => {
        if (activo) setResumen(datos.resumen);
      })
      .catch(() => {
        // Si no hay resumen disponible simplemente no se muestra esa sección.
      })
      .finally(() => {
        if (activo) setLoadingResumen(false);
      });

    return () => {
      activo = false;
    };
  }, []);

  const handleGuardar = async () => {
    const nombresLimpios = nombres.trim();
    const apellidosLimpios = apellidos.trim();
    const telefonoLimpio = telefono.trim();

    setMensaje(null);

    if (!nombresLimpios || !apellidosLimpios) {
      setMensaje({ tipo: 'error', texto: 'Nombres y apellidos son obligatorios.' });
      return;
    }

    try {
      setSaving(true);

      await actualizarMiPerfil({
        nombres: nombresLimpios,
        apellidos: apellidosLimpios,
        telefono: telefonoLimpio || null,
      });

      setMensaje({ tipo: 'ok', texto: 'Perfil guardado correctamente.' });
      setEditVisible(false);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'No fue posible actualizar el perfil.';
      setMensaje({ tipo: 'error', texto: message });
    } finally {
      setSaving(false);
    }
  };

  const nombreMostrado =
    [nombres, apellidos].filter(Boolean).join(' ').trim() || (yo ? nombreCompleto(yo) : '');

  if (loadingPerfil || !yo) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={Brand.orange} />
      </View>
    );
  }

  return (
    <ScreenContainer style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.headerRow}>
          <Text style={styles.title}>Mi perfil</Text>

          {puedeConfigurar ? (
            <View style={styles.headerAcciones}>
              <View>
                <Pressable
                  style={styles.menuBoton}
                  onPress={() => {
                    setMenuAbierto((v) => !v);
                    setAvisoAbierto(false);
                  }}
                  hitSlop={10}
                >
                  <Text style={styles.menuBotonTexto}>Menú</Text>
                  <Ionicons name="chevron-down" size={16} color={Brand.navy} />
                </Pressable>

                {menuAbierto ? (
                  <View style={styles.dropdown}>
                    {esAdmin ? (
                      <>
                        <Pressable
                          style={styles.dropdownItem}
                          onPress={() => {
                            setMenuAbierto(false);
                            router.push('/admin-organizaciones' as Href);
                          }}
                        >
                          <Ionicons name="business-outline" size={18} color={Brand.navy} />
                          <Text style={styles.dropdownItemTexto}>Ver organizaciones</Text>
                        </Pressable>

                        <Pressable
                          style={styles.dropdownItem}
                          onPress={() => {
                            setMenuAbierto(false);
                            router.push('/admin-solicitudes' as Href);
                          }}
                        >
                          <Ionicons
                            name="checkmark-done-circle-outline"
                            size={18}
                            color={Brand.navy}
                          />
                          <Text style={styles.dropdownItemTexto}>Ver solicitudes</Text>
                        </Pressable>
                      </>
                    ) : (
                      <Pressable
                        style={styles.dropdownItem}
                        onPress={() => {
                          setMenuAbierto(false);
                          router.push('/permisos' as Href);
                        }}
                      >
                        <Ionicons name="arrow-up-circle-outline" size={18} color={Brand.navy} />
                        <Text style={styles.dropdownItemTexto}>Solicitudes</Text>
                      </Pressable>
                    )}
                  </View>
                ) : null}
              </View>

              <View>
                <Pressable style={styles.campanaBoton} onPress={abrirAviso} hitSlop={10}>
                  <Ionicons name="notifications-outline" size={22} color={Brand.navy} />
                  {huboAviso ? <View style={styles.campanaPunto} /> : null}
                </Pressable>

                {avisoAbierto ? (
                  <Pressable style={styles.aviso} onPress={() => setAvisoAbierto(false)}>
                    <Text style={styles.avisoTexto}>{mensajeAviso}</Text>
                  </Pressable>
                ) : null}
              </View>
            </View>
          ) : null}
        </View>

        {mensaje ? (
          <Text style={mensaje.tipo === 'ok' ? styles.mensajeOk : styles.mensajeError}>
            {mensaje.texto}
          </Text>
        ) : null}

        {/* Tarjeta de perfil, estilo DATAFRO: avatar, nombre, rol y organización. */}
        <View style={styles.card}>
          <View style={styles.perfilFila}>
            <View style={[styles.avatar, { backgroundColor: colorAvatar(yo.id) }]}>
              <Text style={styles.avatarText}>{iniciales({ id: yo.id, nombres, apellidos })}</Text>
            </View>

            <View style={styles.perfilDatos}>
              <Text style={styles.nombre}>{nombreMostrado}</Text>
              <View style={[styles.badge, { backgroundColor: ROL_COLOR[yo.rol] }]}>
                <Text style={styles.badgeText}>{ROL_LABEL[yo.rol] ?? yo.rol}</Text>
              </View>
              <Text style={styles.meta}>{yo.organizacion.nombre}</Text>
              <Text style={styles.meta}>Documento: {yo.documento}</Text>
              {telefono ? <Text style={styles.meta}>Tel: {telefono}</Text> : null}
            </View>

            <Pressable style={styles.editIcon} onPress={() => setEditVisible(true)} hitSlop={10}>
              <Ionicons name="create-outline" size={20} color={Brand.navy} />
            </Pressable>
          </View>
        </View>

        {/* "Histórico de Asistencias" del mockup: como esta cuenta organiza
            actividades y registra la asistencia de otras personas (no es
            alguien que asiste), aquí se muestra lo que de verdad existe en la
            base de datos para una cuenta de organización: las actividades que
            ha organizado, en vez de una asistencia personal que este modelo
            de datos no registra para estas cuentas. */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Actividades organizadas</Text>

          {loadingResumen ? (
            <ActivityIndicator color={Brand.orange} style={styles.cardLoading} />
          ) : resumen && resumen.actividadesRecientes.length > 0 ? (
            resumen.actividadesRecientes.map((a) => (
              <View key={a.id_actividad} style={styles.actividadFila}>
                <View style={styles.actividadIcono}>
                  <Ionicons name="calendar" size={18} color={Brand.green} />
                </View>

                <View style={styles.actividadTexto}>
                  <Text style={styles.actividadNombre}>{a.nombre}</Text>
                  <Text style={styles.actividadMeta}>
                    {a.fecha}
                    {a.barrio ? ` · ${a.barrio}` : ''}
                  </Text>
                </View>

                <View style={styles.asistentesBadge}>
                  <Text style={styles.asistentesTexto}>{a.total_asistentes} asist.</Text>
                </View>
              </View>
            ))
          ) : (
            <Text style={styles.vacio}>Aún no has organizado actividades.</Text>
          )}
        </View>

        {/* "Resumen Rápido" del mockup. */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Resumen rápido</Text>

          <View style={styles.statsGrid}>
            <View style={styles.statItem}>
              <Ionicons name="people" size={22} color={Brand.orangeDark} />
              <Text style={styles.statLabel}>Asistencias registradas</Text>
              <Text style={styles.statValor}>{resumen?.totalAsistenciasRegistradas ?? 0}</Text>
            </View>

            <View style={styles.statItem}>
              <Ionicons name="calendar" size={22} color={Brand.orangeDark} />
              <Text style={styles.statLabel}>Actividades creadas</Text>
              <Text style={styles.statValor}>{resumen?.actividadesCreadas ?? 0}</Text>
            </View>

            <View style={styles.statItem}>
              <Ionicons name="trending-up" size={22} color={Brand.orangeDark} />
              <Text style={styles.statLabel}>Prom. asistentes</Text>
              <Text style={styles.statValor}>{resumen?.promedioAsistentes ?? 0}</Text>
            </View>

            <View style={styles.statItem}>
              <Ionicons name="time" size={22} color={Brand.orangeDark} />
              <Text style={styles.statLabel}>Última actividad</Text>
              <Text style={styles.statValorChico}>
                {formatearFecha(resumen?.ultimaActividadFecha ?? null)}
              </Text>
            </View>
          </View>
        </View>

        <AppButton
          title="Cerrar sesión"
          variant="danger"
          onPress={logout}
          icon="log-out-outline"
          style={styles.buttonLogout}
        />
      </ScrollView>

      <Modal visible={editVisible} transparent animationType="fade" onRequestClose={() => setEditVisible(false)}>
        <Pressable style={styles.backdrop} onPress={() => setEditVisible(false)}>
          <Pressable style={styles.modalCard} onPress={(e) => e.stopPropagation()}>
            <Text style={styles.modalTitulo}>Editar mis datos</Text>

            <FormInput
              label="Nombres"
              value={nombres}
              onChangeText={setNombres}
              placeholder="Nombres"
              editable={!saving}
            />

            <FormInput
              label="Apellidos"
              value={apellidos}
              onChangeText={setApellidos}
              placeholder="Apellidos"
              editable={!saving}
            />

            <FormInput
              label="Teléfono"
              value={telefono}
              onChangeText={setTelefono}
              placeholder="Teléfono"
              keyboardType="phone-pad"
              editable={!saving}
            />

            {mensaje && mensaje.tipo === 'error' ? (
              <Text style={styles.mensajeError}>{mensaje.texto}</Text>
            ) : null}

            <AppButton title="Guardar" onPress={handleGuardar} loading={saving} disabled={saving} />
            <AppButton
              title="Cancelar"
              variant="outline"
              onPress={() => setEditVisible(false)}
              style={styles.espacio}
              disabled={saving}
            />
          </Pressable>
        </Pressable>
      </Modal>

      <AppBottomNav active="/perfil" />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  screen: {
    backgroundColor: Brand.cream,
  },
  content: {
    padding: 20,
    paddingBottom: 96,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#ffffff',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    color: Brand.navy,
  },
  headerAcciones: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  menuBoton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#ffffff',
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  menuBotonTexto: {
    fontSize: 14,
    fontWeight: '700',
    color: Brand.navy,
  },
  dropdown: {
    position: 'absolute',
    top: 46,
    right: 0,
    minWidth: 190,
    backgroundColor: '#ffffff',
    borderRadius: 14,
    paddingVertical: 6,
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
    zIndex: 20,
  },
  dropdownItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  dropdownItemTexto: {
    fontSize: 14,
    fontWeight: '600',
    color: Brand.navy,
  },
  campanaBoton: {
    width: 40,
    height: 40,
    borderRadius: 14,
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  campanaPunto: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: Brand.danger,
  },
  aviso: {
    position: 'absolute',
    top: 46,
    right: 0,
    minWidth: 220,
    maxWidth: 260,
    backgroundColor: Brand.navy,
    borderRadius: 14,
    padding: 12,
    zIndex: 20,
  },
  avisoTexto: {
    color: '#ffffff',
    fontSize: 13,
    lineHeight: 18,
  },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 20,
    padding: 18,
    marginBottom: 16,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: Brand.navy,
    marginBottom: 12,
  },
  cardLoading: {
    paddingVertical: 8,
  },
  perfilFila: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  avatar: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: '#ffffff',
    fontSize: 28,
    fontWeight: '700',
  },
  perfilDatos: {
    flex: 1,
    gap: 4,
  },
  nombre: {
    fontSize: 20,
    fontWeight: '800',
    color: Brand.navy,
  },
  badge: {
    alignSelf: 'flex-start',
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 4,
    marginVertical: 2,
  },
  badgeText: {
    color: '#ffffff',
    fontWeight: '700',
    fontSize: 13,
  },
  meta: {
    fontSize: 14,
    color: Brand.muted,
  },
  editIcon: {
    alignSelf: 'flex-start',
    padding: 6,
  },
  actividadFila: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: Brand.border,
    gap: 10,
  },
  actividadIcono: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Brand.greenSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actividadTexto: {
    flex: 1,
  },
  actividadNombre: {
    fontSize: 15,
    fontWeight: '700',
    color: Brand.navy,
  },
  actividadMeta: {
    fontSize: 13,
    color: Brand.muted,
    marginTop: 2,
  },
  asistentesBadge: {
    backgroundColor: Brand.orangeSoft,
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  asistentesTexto: {
    fontSize: 12,
    fontWeight: '700',
    color: Brand.orangeDark,
  },
  vacio: {
    color: Brand.muted,
    fontSize: 14,
    textAlign: 'center',
    paddingVertical: 8,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 14,
  },
  statItem: {
    width: '45%',
    alignItems: 'center',
    gap: 4,
  },
  statLabel: {
    fontSize: 12,
    color: Brand.muted,
    textAlign: 'center',
  },
  statValor: {
    fontSize: 22,
    fontWeight: '800',
    color: Brand.navy,
  },
  statValorChico: {
    fontSize: 15,
    fontWeight: '700',
    color: Brand.navy,
    textAlign: 'center',
  },
  buttonLogout: {
    marginTop: 4,
  },
  mensajeOk: {
    color: '#1e8449',
    fontWeight: '600',
    marginBottom: 12,
  },
  mensajeError: {
    color: '#c0392b',
    marginBottom: 12,
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    padding: 28,
  },
  modalCard: {
    backgroundColor: '#ffffff',
    borderRadius: 20,
    padding: 20,
  },
  modalTitulo: {
    fontSize: 19,
    fontWeight: '800',
    color: Brand.navy,
    marginBottom: 10,
  },
  espacio: {
    marginTop: 10,
  },
});
