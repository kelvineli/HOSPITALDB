// ─────────────────────────────────────────────
// Hook de validación de formularios
// Espeja las mismas reglas del backend
// ─────────────────────────────────────────────
import { useState, useCallback } from 'react'

// ── Reglas de validación (exportadas para reusar) ──
export const reglas = {
  dpi: (v) => {
    if (!v) return 'El DPI es requerido.'
    const limpio = v.replace(/[^\d]/g, '')
    if (limpio.length !== 13) return `El DPI debe tener 13 dígitos (tienes ${limpio.length}).`
    return null
  },
  nombres: (v) => {
    if (!v?.trim()) return 'Los nombres son requeridos.'
    if (v.trim().length < 2) return 'Los nombres deben tener al menos 2 caracteres.'
    if (!/^[a-záéíóúñüA-ZÁÉÍÓÚÑÜ\s\-']+$/.test(v.trim())) return 'Los nombres contienen caracteres inválidos.'
    return null
  },
  apellidos: (v) => {
    if (!v?.trim()) return 'Los apellidos son requeridos.'
    if (v.trim().length < 2) return 'Los apellidos deben tener al menos 2 caracteres.'
    if (!/^[a-záéíóúñüA-ZÁÉÍÓÚÑÜ\s\-']+$/.test(v.trim())) return 'Los apellidos contienen caracteres inválidos.'
    return null
  },
  fechaNacimiento: (v) => {
    if (!v) return 'La fecha de nacimiento es requerida.'
    const d = new Date(v)
    if (isNaN(d)) return 'Fecha inválida.'
    if (d > new Date()) return 'La fecha no puede ser en el futuro.'
    const hace1 = new Date(); hace1.setFullYear(hace1.getFullYear() - 1)
    if (d > hace1) return 'El paciente debe tener al menos 1 año.'
    const hace150 = new Date(); hace150.setFullYear(hace150.getFullYear() - 150)
    if (d < hace150) return 'Fecha inválida (más de 150 años).'
    return null
  },
  telefono: (v) => {
    if (!v) return null
    const limpio = v.replace(/[^\d]/g, '')
    if (limpio.length !== 8) return `El teléfono debe tener 8 dígitos (tienes ${limpio.length}).`
    return null
  },
  email: (v) => {
    if (!v) return null
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) return 'Formato de correo inválido.'
    if (v.length > 100) return 'El correo no puede exceder 100 caracteres.'
    return null
  },
}

// ── Hook principal ────────────────────────────
export function useFormValidacion(reglasFormulario) {
  const [errores, setErrores] = useState({})
  const [tocados, setTocados] = useState({})

  const validarCampo = useCallback((nombre, valor) => {
    return reglasFormulario[nombre]?.(valor) ?? null
  }, [reglasFormulario])

  const onBlur = useCallback((nombre, valor) => {
    setTocados(t => ({ ...t, [nombre]: true }))
    setErrores(e => ({ ...e, [nombre]: validarCampo(nombre, valor) }))
  }, [validarCampo])

  const onChange = useCallback((nombre, valor) => {
    if (tocados[nombre]) {
      setErrores(e => ({ ...e, [nombre]: validarCampo(nombre, valor) }))
    }
  }, [tocados, validarCampo])

  const validarTodo = useCallback((valores) => {
    const nuevos = {}
    let valido = true
    for (const nombre of Object.keys(reglasFormulario)) {
      const err = validarCampo(nombre, valores[nombre])
      nuevos[nombre] = err
      if (err) valido = false
    }
    setErrores(nuevos)
    setTocados(Object.fromEntries(Object.keys(reglasFormulario).map(k => [k, true])))
    return valido
  }, [reglasFormulario, validarCampo])

  const resetValidacion = useCallback(() => {
    setErrores({})
    setTocados({})
  }, [])

  return { errores, onBlur, onChange, validarTodo, resetValidacion }
}
