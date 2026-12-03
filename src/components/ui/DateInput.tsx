import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Brand } from '../../constants/brand';
import {
  displayAISO,
  enmascararFecha,
  hoyISO,
  isoADisplay,
} from '../../utils/fechas';
import { FormInput } from './FormInput';

interface DateInputProps {
  label: string;
  /** Fecha en AAAA-MM-DD, o '' si todavía no hay una fecha completa y válida. */
  value: string;
  onChange: (iso: string) => void;
  editable?: boolean;
  highlighted?: boolean;
  /** Rechaza fechas posteriores a hoy (ej. fecha de nacimiento). */
  noFutura?: boolean;
  ayuda?: string;
}

/**
 * Campo de fecha con formato automático: se escriben solo los números y las
 * barras aparecen solas (DD/MM/AAAA). Hacia afuera siempre entrega
 * AAAA-MM-DD, que es lo que espera el backend.
 */
export function DateInput({
  label,
  value,
  onChange,
  editable = true,
  highlighted = false,
  noFutura = false,
  ayuda,
}: DateInputProps) {
  const [texto, setTexto] = useState(isoADisplay(value));
  const ultimoEmitido = useRef(value);

  // Si el valor cambia desde afuera (autorrelleno por documento, limpiar
  // formulario), se refleja en el campo. Lo que la persona va escribiendo no
  // se pisa mientras la fecha está incompleta.
  useEffect(() => {
    if (value !== ultimoEmitido.current) {
      ultimoEmitido.current = value;
      setTexto(isoADisplay(value));
    }
  }, [value]);

  const completa = texto.length === 10;
  const iso = completa ? displayAISO(texto) : null;
  const esFutura = Boolean(iso && noFutura && iso > hoyISO());

  let error = '';
  if (completa && !iso) error = 'Esa fecha no existe. Revisa el día y el mes.';
  else if (esFutura) error = 'La fecha no puede ser posterior a hoy.';

  const handleChange = (nuevo: string) => {
    const enmascarado = enmascararFecha(nuevo);
    setTexto(enmascarado);

    const convertido = displayAISO(enmascarado);
    const valido = convertido && !(noFutura && convertido > hoyISO()) ? convertido : '';

    ultimoEmitido.current = valido;
    onChange(valido);
  };

  return (
    <View>
      <FormInput
        label={`${label} (DD/MM/AAAA)`}
        value={texto}
        onChangeText={handleChange}
        placeholder="DD/MM/AAAA"
        keyboardType="number-pad"
        maxLength={10}
        editable={editable}
        highlighted={highlighted}
        containerStyle={error || ayuda ? styles.conAyuda : undefined}
      />
      {error ? (
        <Text style={styles.error}>{error}</Text>
      ) : ayuda ? (
        <Text style={styles.ayuda}>{ayuda}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  conAyuda: {
    marginBottom: 4,
  },
  error: {
    color: Brand.danger,
    fontSize: 13,
    marginBottom: 14,
  },
  ayuda: {
    color: Brand.muted,
    fontSize: 13,
    marginBottom: 14,
  },
});
