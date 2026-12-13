import { useState, useEffect } from 'react'
import { useParams } from 'react-router-dom'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api'

function parseFecha(valor) {
  if (!valor) return null
  const soloFecha = String(valor).split('T')[0]
  const d = new Date(`${soloFecha}T12:00:00`)
  return isNaN(d.getTime()) ? null : d
}

function fechaCorta(valor) {
  const d = parseFecha(valor)
  if (!d) return '—'
  return d.toLocaleDateString('es-MX', { day: 'numeric', month: 'short' })
}

function fechaConAnio(valor) {
  const d = parseFecha(valor)
  if (!d) return '—'
  return d.toLocaleDateString('es-MX', { day: 'numeric', month: 'short', year: 'numeric' })
}

function pluralDias(n) {
  const num = Number(n) || 0
  return `${num} ${num === 1 ? 'día' : 'días'}`
}

export default function ReportePublico() {
  const { qrToken } = useParams()
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => { cargarReporte() }, [qrToken])

  const cargarReporte = async () => {
    try {
      setLoading(true)
      setError(null)
      const response = await fetch(`${API_URL}/reporte/${qrToken}`)
      const json = await response.json()
      if (!response.ok || !json.success) {
        setError(json.message || 'No se encontró el reporte')
        return
      }
      setData(json.data)
    } catch {
      setError('No pudimos conectar con el servidor de la escuela. Verifica tu conexión a internet.')
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="rp-page rp-center">
        <div className="rp-loading-card">
          <div className="rp-spinner" />
          <p className="rp-loading-title">Cargando reporte del alumno...</p>
          <p className="rp-loading-sub">Si tarda unos segundos, el sistema se está conectando.</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="rp-page rp-center">
        <div className="rp-error-card">
          <div className="rp-error-icon">⚠️</div>
          <h2 className="rp-error-title">Reporte no disponible</h2>
          <p className="rp-error-text">{error}</p>
          <p className="rp-error-hint">Verifica que el enlace o código QR esté completo.</p>
          <button type="button" onClick={cargarReporte} className="rp-retry-btn">
            🔄 Reintentar
          </button>
        </div>
      </div>
    )
  }

  const { alumno, reporte, historial = [] } = data

  const asistencias = Number(reporte.total_asistencias) || 0
  const faltas = Number(reporte.total_faltas) || 0
  const retardos = Number(reporte.total_retardos) || 0
  const totalDias = asistencias + faltas + retardos
  const pctAsistencia = totalDias > 0 ? Math.round(((asistencias + retardos) / totalDias) * 100) : 0

  const totalTareas = Number(reporte.total_tareas) || 0
  const tareasEntregadas = Number(reporte.tareas_entregadas) || 0
  const tareasPendientes = Math.max(0, totalTareas - tareasEntregadas)
  const pctTareas = totalTareas > 0 ? Math.round((tareasEntregadas / totalTareas) * 100) : 0

  const cVerde = Number(reporte.conducta_verde) || 0
  const cAmarillo = Number(reporte.conducta_amarillo) || 0
  const cRojo = Number(reporte.conducta_rojo) || 0

  const conductaColor = cRojo > 0 ? 'rojo' : cAmarillo > 0 ? 'amarillo' : 'verde'
  const conductaConfig = {
    verde: { label: 'Excelente', color: '#059669', bg: '#ecfdf5', border: '#a7f3d0' },
    amarillo: { label: 'Regular', color: '#d97706', bg: '#fffbeb', border: '#fde68a' },
    rojo: { label: 'Necesita apoyo', color: '#dc2626', bg: '#fef2f2', border: '#fecaca' },
  }
  const conducta = conductaConfig[conductaColor]

  // Filtrar semana actual para no duplicarla en el historial
  const inicioActual = String(reporte.fecha_inicio || '').split('T')[0]
  const historialPrevio = historial.filter(
    (h) => String(h.fecha_inicio || '').split('T')[0] !== inicioActual
  )

  // Resumen general en lenguaje claro para padres
  const tieneAlerta = (totalDias > 0 && pctAsistencia < 60) || (totalTareas > 0 && pctTareas < 50) || cRojo >= 2
  const tieneAtencion = (totalDias > 0 && pctAsistencia < 85) || (totalTareas > 0 && pctTareas < 80) || cRojo > 0 || cAmarillo >= 2
  const resumenGeneral = tieneAlerta
    ? {
        emoji: '🔴',
        titulo: 'Semana con puntos por atender',
        texto: 'Te recomendamos comunicarte con el maestro o maestra para apoyar el seguimiento en casa.',
        bg: '#fef2f2',
        border: '#fecaca',
        textColor: '#991b1b'
      }
    : tieneAtencion
    ? {
        emoji: '🟡',
        titulo: 'Semana regular',
        texto: 'Va avanzando bien, aunque hay pequeños detalles de asistencia, tareas o conducta por reforzar.',
        bg: '#fffbeb',
        border: '#fde68a',
        textColor: '#92400e'
      }
    : {
        emoji: '🟢',
        titulo: '¡Muy buena semana!',
        texto: 'Asistencia, tareas y conducta se encuentran en excelente nivel. ¡Sigan así!',
        bg: '#ecfdf5',
        border: '#a7f3d0',
        textColor: '#065f46'
      }

  const iniciales = `${(alumno.nombre || 'A')[0]}${(alumno.apellidos || '')[0] || ''}`.toUpperCase()
  const fechaInicio = fechaCorta(reporte.fecha_inicio)
  const fechaFin = fechaConAnio(reporte.fecha_fin)

  const prev = historialPrevio.length > 0 ? historialPrevio[0] : null
  const getTrend = (currentVal, prevVal) => {
    if (!prev || prevVal === undefined || prevVal === null) return null
    if (currentVal > prevVal) return 'up'
    if (currentVal < prevVal) return 'down'
    return 'same'
  }
  const prevAsistTotal = prev ? ((Number(prev.total_asistencias) || 0) + (Number(prev.total_faltas) || 0) + (Number(prev.total_retardos) || 0)) : 0
  const prevAsistPct = prevAsistTotal > 0 ? Math.round((((Number(prev.total_asistencias) || 0) + (Number(prev.total_retardos) || 0)) / prevAsistTotal) * 100) : null
  const prevTareasPct = prev && Number(prev.total_tareas) > 0 ? Math.round(((Number(prev.tareas_entregadas) || 0) / Number(prev.total_tareas)) * 100) : null

  const trendAsist = getTrend(pctAsistencia, prevAsistPct)
  const trendTareas = getTrend(pctTareas, prevTareasPct)

  const TrendIcon = ({ trend }) => {
    if (!trend || trend === 'same') return null
    const color = trend === 'up' ? '#059669' : '#dc2626'
    const arrow = trend === 'up' ? '↑' : '↓'
    return <span style={{ color, fontWeight: 700, fontSize: 15, marginLeft: 4 }}>{arrow}</span>
  }

  return (
    <div className="rp-page">
      <div className="rp-container">

        {/* Encabezado escolar tipo credencial */}
        <header className="rp-hero">
          <div className="rp-hero-top">
            <span className="rp-school-pill">🏫 {alumno.escuela || 'Control Escolar'}</span>
            <span className="rp-week-pill">📅 {fechaInicio} — {fechaFin}</span>
          </div>
          <div className="rp-student-row">
            <div className="rp-avatar">{iniciales}</div>
            <div>
              <p className="rp-eyebrow">Reporte Semanal del Alumno</p>
              <h1 className="rp-student-name">{alumno.nombre} {alumno.apellidos}</h1>
              <p className="rp-student-info">{alumno.grado}° Grado · Grupo {alumno.grupo}</p>
            </div>
          </div>
        </header>

        {/* Resumen en lenguaje sencillo */}
        <section
          className="rp-summary-banner"
          style={{ backgroundColor: resumenGeneral.bg, borderColor: resumenGeneral.border }}
        >
          <div className="rp-summary-icon">{resumenGeneral.emoji}</div>
          <div>
            <h2 className="rp-summary-title" style={{ color: resumenGeneral.textColor }}>
              {resumenGeneral.titulo}
            </h2>
            <p className="rp-summary-text" style={{ color: resumenGeneral.textColor }}>
              {resumenGeneral.texto}
            </p>
          </div>
        </section>

        {/* Tarjetas principales */}
        <div className="rp-grid">
          {/* Asistencia */}
          <div className="rp-card">
            <div className="rp-card-top">
              <span className="rp-card-label">📅 Asistencia</span>
              <span
                className="rp-card-pct"
                style={{ color: pctAsistencia >= 85 ? '#059669' : pctAsistencia >= 65 ? '#d97706' : '#dc2626' }}
              >
                {totalDias > 0 ? `${pctAsistencia}%` : '—'}
                <TrendIcon trend={trendAsist} />
              </span>
            </div>
            <p className="rp-card-desc">
              {totalDias > 0
                ? `Asistió ${asistencias + retardos} de ${totalDias} días`
                : 'Sin registros esta semana'}
            </p>
            <div className="rp-bar-bg">
              <div
                className="rp-bar-fill"
                style={{
                  width: `${pctAsistencia}%`,
                  backgroundColor: pctAsistencia >= 85 ? '#059669' : pctAsistencia >= 65 ? '#d97706' : '#dc2626'
                }}
              />
            </div>
            <div className="rp-card-meta">
              <div className="rp-stat">
                <span className="rp-stat-num" style={{ color: '#059669' }}>{asistencias}</span>
                <span className="rp-stat-label">Asistió</span>
              </div>
              <div className="rp-stat">
                <span className="rp-stat-num" style={{ color: faltas > 0 ? '#dc2626' : '#475569' }}>{faltas}</span>
                <span className="rp-stat-label">Faltas</span>
              </div>
              <div className="rp-stat">
                <span className="rp-stat-num" style={{ color: retardos > 0 ? '#d97706' : '#475569' }}>{retardos}</span>
                <span className="rp-stat-label">Retardos</span>
              </div>
            </div>
          </div>

          {/* Tareas */}
          <div className="rp-card">
            <div className="rp-card-top">
              <span className="rp-card-label">📝 Tareas</span>
              <span
                className="rp-card-pct"
                style={{ color: pctTareas >= 80 ? '#059669' : pctTareas >= 50 ? '#d97706' : '#dc2626' }}
              >
                {totalTareas > 0 ? `${tareasEntregadas}/${totalTareas}` : '—'}
                <TrendIcon trend={trendTareas} />
              </span>
            </div>
            <p className="rp-card-desc">
              {totalTareas > 0
                ? `Entregó ${tareasEntregadas} de ${totalTareas} tareas`
                : 'Sin tareas asignadas esta semana'}
            </p>
            <div className="rp-bar-bg">
              <div
                className="rp-bar-fill"
                style={{
                  width: `${pctTareas}%`,
                  backgroundColor: pctTareas >= 80 ? '#059669' : pctTareas >= 50 ? '#d97706' : '#dc2626'
                }}
              />
            </div>
            <div className="rp-card-meta">
              <div className="rp-stat">
                <span className="rp-stat-num" style={{ color: '#059669' }}>{tareasEntregadas}</span>
                <span className="rp-stat-label">Entregadas</span>
              </div>
              <div className="rp-stat">
                <span className="rp-stat-num" style={{ color: tareasPendientes > 0 ? '#dc2626' : '#475569' }}>
                  {tareasPendientes}
                </span>
                <span className="rp-stat-label">Pendientes</span>
              </div>
            </div>
          </div>
        </div>

        {/* Conducta (Semáforo) */}
        <section className="rp-card rp-conducta-card" style={{ borderColor: conducta.border, backgroundColor: conducta.bg }}>
          <div className="rp-card-top">
            <span className="rp-card-label">🚦 Conducta en clase</span>
            <span className="rp-conducta-badge" style={{ backgroundColor: conducta.color }}>{conducta.label}</span>
          </div>
          <div className="rp-semaforo-grid">
            <div className="rp-semaforo-box">
              <div className="rp-semaforo-dot" style={{ backgroundColor: '#059669' }}>{cVerde}</div>
              <span className="rp-semaforo-title">Bien (Verde)</span>
              <span className="rp-semaforo-days">{pluralDias(cVerde)}</span>
            </div>
            <div className="rp-semaforo-box">
              <div className="rp-semaforo-dot" style={{ backgroundColor: '#d97706' }}>{cAmarillo}</div>
              <span className="rp-semaforo-title">Atención (Amarillo)</span>
              <span className="rp-semaforo-days">{pluralDias(cAmarillo)}</span>
            </div>
            <div className="rp-semaforo-box">
              <div className="rp-semaforo-dot" style={{ backgroundColor: '#dc2626' }}>{cRojo}</div>
              <span className="rp-semaforo-title">Reporte (Rojo)</span>
              <span className="rp-semaforo-days">{pluralDias(cRojo)}</span>
            </div>
          </div>
        </section>

        {/* Observaciones */}
        <section className="rp-observaciones">
          <span className="rp-obs-label">💬 Observaciones del maestro</span>
          <p className="rp-obs-text">
            {reporte.observaciones_conducta
              ? reporte.observaciones_conducta
              : 'Sin observaciones negativas registradas esta semana.'}
          </p>
        </section>

        {/* Historial de semanas anteriores */}
        {historialPrevio.length > 0 && (
          <section className="rp-historial">
            <h2 className="rp-historial-title">🗓️ Semanas anteriores</h2>
            <div className="rp-historial-list">
              {historialPrevio.map((h, i) => {
                const hAsist = Number(h.total_asistencias) || 0
                const hFalta = Number(h.total_faltas) || 0
                const hRet = Number(h.total_retardos) || 0
                const hDias = hAsist + hFalta + hRet
                const hPctA = hDias > 0 ? Math.round(((hAsist + hRet) / hDias) * 100) : 0

                const hTotT = Number(h.total_tareas) || 0
                const hEntT = Number(h.tareas_entregadas) || 0
                const hPctT = hTotT > 0 ? Math.round((hEntT / hTotT) * 100) : 0

                const hConducta = (Number(h.conducta_rojo) || 0) > 0
                  ? 'rojo'
                  : (Number(h.conducta_amarillo) || 0) > 0
                  ? 'amarillo'
                  : 'verde'
                const hConf = conductaConfig[hConducta]

                return (
                  <div key={i} className="rp-historial-item">
                    <div className="rp-historial-header">
                      <span className="rp-historial-dates">
                        {fechaCorta(h.fecha_inicio)} — {fechaConAnio(h.fecha_fin)}
                      </span>
                      <span className="rp-hist-conducta" style={{ backgroundColor: hConf.color }}>
                        {hConf.label}
                      </span>
                    </div>
                    <div className="rp-historial-stats">
                      <div className="rp-historial-stat">
                        <span className="rp-hl">Asistencia</span>
                        <span className="rp-hv" style={{ color: hPctA >= 85 ? '#059669' : hPctA >= 65 ? '#d97706' : '#dc2626' }}>
                          {hDias > 0 ? `${hPctA}% (${hAsist + hRet}/${hDias})` : '—'}
                        </span>
                      </div>
                      <div className="rp-historial-stat">
                        <span className="rp-hl">Tareas</span>
                        <span className="rp-hv" style={{ color: hPctT >= 80 ? '#059669' : hPctT >= 50 ? '#d97706' : '#dc2626' }}>
                          {hTotT > 0 ? `${hEntT} de ${hTotT}` : '—'}
                        </span>
                      </div>
                    </div>
                    {h.observaciones_conducta && (
                      <p className="rp-hist-obs">Nota: {h.observaciones_conducta}</p>
                    )}
                  </div>
                )
              })}
            </div>
          </section>
        )}

        {/* Footer */}
        <footer className="rp-footer">
          <p className="rp-footer-school">Escuela Primaria {alumno.escuela || 'Control Escolar'}</p>
          <p className="rp-footer-date">
            Consultado el {new Date().toLocaleDateString('es-MX', { day: 'numeric', month: 'long', year: 'numeric' })}
          </p>
        </footer>
      </div>

      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap');
        .rp-page { min-height: 100vh; background: #f1f5f9; font-family: 'Inter', -apple-system, system-ui, sans-serif; color: #1e293b; -webkit-font-smoothing: antialiased; }
        .rp-center { display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 24px; }
        .rp-loading-card { text-align: center; background: #fff; border: 1px solid #e2e8f0; border-radius: 18px; padding: 32px 24px; max-width: 360px; width: 100%; box-shadow: 0 8px 24px rgba(15,23,42,0.06); }
        .rp-spinner { width: 38px; height: 38px; border: 3.5px solid #e2e8f0; border-top-color: #2563eb; border-radius: 50%; animation: rp-spin 0.7s linear infinite; margin: 0 auto; }
        @keyframes rp-spin { to { transform: rotate(360deg); } }
        .rp-loading-title { margin: 16px 0 6px; color: #1e293b; font-size: 15px; font-weight: 600; }
        .rp-loading-sub { margin: 0; color: #64748b; font-size: 13px; line-height: 1.4; }
        .rp-error-card { text-align: center; background: #fff; border: 1px solid #e2e8f0; border-radius: 18px; padding: 32px 24px; max-width: 380px; width: 100%; box-shadow: 0 8px 24px rgba(15,23,42,0.06); }
        .rp-error-icon { font-size: 40px; margin-bottom: 8px; }
        .rp-error-title { font-size: 19px; font-weight: 700; margin: 0 0 8px; color: #1e293b; }
        .rp-error-text { font-size: 14px; color: #dc2626; margin: 0 0 8px; line-height: 1.45; }
        .rp-error-hint { font-size: 13px; color: #64748b; margin: 0 0 18px; }
        .rp-retry-btn { background: #2563eb; color: #fff; border: none; border-radius: 10px; padding: 10px 20px; font-size: 14px; font-weight: 600; cursor: pointer; }
        .rp-retry-btn:hover { background: #1d4ed8; }

        .rp-container { max-width: 500px; margin: 0 auto; padding: 16px 14px 40px; }

        .rp-hero { background: linear-gradient(135deg, #1e40af 0%, #2563eb 60%, #3b82f6 100%); color: #fff; border-radius: 20px; padding: 18px 18px 20px; margin-bottom: 14px; box-shadow: 0 10px 25px rgba(37, 99, 235, 0.22); }
        .rp-hero-top { display: flex; flex-wrap: wrap; gap: 8px; justify-content: space-between; align-items: center; margin-bottom: 16px; }
        .rp-school-pill, .rp-week-pill { font-size: 12px; font-weight: 600; background: rgba(255,255,255,0.16); padding: 5px 10px; border-radius: 999px; backdrop-filter: blur(4px); }
        .rp-student-row { display: flex; align-items: center; gap: 14px; }
        .rp-avatar { width: 52px; height: 52px; border-radius: 50%; background: rgba(255,255,255,0.22); border: 2px solid rgba(255,255,255,0.55); display: flex; align-items: center; justify-content: center; font-size: 19px; font-weight: 800; flex-shrink: 0; }
        .rp-eyebrow { font-size: 11px; text-transform: uppercase; letter-spacing: 0.6px; opacity: 0.85; margin: 0 0 3px; font-weight: 600; }
        .rp-student-name { font-size: 21px; font-weight: 800; margin: 0 0 4px; line-height: 1.2; color: #fff; }
        .rp-student-info { font-size: 13px; margin: 0; opacity: 0.92; font-weight: 500; }

        .rp-summary-banner { display: flex; align-items: flex-start; gap: 12px; border: 1.5px solid; border-radius: 14px; padding: 14px 16px; margin-bottom: 14px; }
        .rp-summary-icon { font-size: 22px; line-height: 1; margin-top: 2px; }
        .rp-summary-title { font-size: 15px; font-weight: 700; margin: 0 0 3px; }
        .rp-summary-text { font-size: 13px; margin: 0; line-height: 1.45; }

        .rp-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-bottom: 12px; }
        @media (max-width: 440px) { .rp-grid { grid-template-columns: 1fr; } }

        .rp-card { background: #fff; border: 1px solid #e2e8f0; border-radius: 16px; padding: 16px; box-shadow: 0 2px 8px rgba(15,23,42,0.04); }
        .rp-card-top { display: flex; align-items: center; justify-content: space-between; margin-bottom: 4px; }
        .rp-card-label { font-size: 14px; font-weight: 700; color: #334155; }
        .rp-card-pct { font-size: 21px; font-weight: 800; display: flex; align-items: center; }
        .rp-card-desc { font-size: 12.5px; color: #64748b; margin: 0 0 10px; }
        .rp-bar-bg { height: 8px; background: #f1f5f9; border-radius: 99px; overflow: hidden; margin-bottom: 14px; }
        .rp-bar-fill { height: 8px; border-radius: 99px; transition: width 0.5s ease; }
        .rp-card-meta { display: flex; gap: 8px; }
        .rp-stat { display: flex; flex-direction: column; align-items: center; flex: 1; background: #f8fafc; border-radius: 10px; padding: 8px 4px; }
        .rp-stat-num { font-size: 18px; font-weight: 800; line-height: 1.1; }
        .rp-stat-label { font-size: 11.5px; color: #475569; margin-top: 3px; font-weight: 600; }

        .rp-conducta-card { margin-bottom: 12px; border-width: 1.5px; }
        .rp-conducta-badge { font-size: 12px; font-weight: 700; color: #fff; padding: 4px 12px; border-radius: 99px; }
        .rp-semaforo-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin-top: 12px; }
        .rp-semaforo-box { background: rgba(255,255,255,0.85); border-radius: 12px; padding: 10px 6px; display: flex; flex-direction: column; align-items: center; text-align: center; gap: 4px; }
        .rp-semaforo-dot { width: 38px; height: 38px; border-radius: 50%; color: #fff; font-size: 17px; font-weight: 800; display: flex; align-items: center; justify-content: center; }
        .rp-semaforo-title { font-size: 11.5px; font-weight: 700; color: #334155; }
        .rp-semaforo-days { font-size: 11.5px; color: #64748b; font-weight: 500; }

        .rp-observaciones { background: #fff; border: 1px solid #e2e8f0; border-left: 4px solid #2563eb; border-radius: 14px; padding: 14px 16px; margin-bottom: 14px; box-shadow: 0 2px 8px rgba(15,23,42,0.04); }
        .rp-obs-label { font-size: 13px; font-weight: 700; color: #334155; display: block; margin-bottom: 6px; }
        .rp-obs-text { font-size: 14px; color: #334155; line-height: 1.55; margin: 0; }

        .rp-historial { background: #fff; border: 1px solid #e2e8f0; border-radius: 16px; padding: 16px; margin-bottom: 14px; box-shadow: 0 2px 8px rgba(15,23,42,0.04); }
        .rp-historial-title { font-size: 15px; font-weight: 700; color: #1e293b; margin: 0 0 12px; }
        .rp-historial-list { display: flex; flex-direction: column; gap: 10px; }
        .rp-historial-item { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 12px 14px; }
        .rp-historial-header { display: flex; justify-content: space-between; align-items: center; gap: 8px; margin-bottom: 8px; }
        .rp-historial-dates { font-size: 12.5px; font-weight: 700; color: #334155; }
        .rp-hist-conducta { font-size: 11px; font-weight: 700; color: #fff; padding: 3px 9px; border-radius: 99px; }
        .rp-historial-stats { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
        .rp-historial-stat { display: flex; flex-direction: column; gap: 2px; }
        .rp-hl { font-size: 11.5px; color: #64748b; font-weight: 600; }
        .rp-hv { font-size: 14px; font-weight: 700; }
        .rp-hist-obs { font-size: 12.5px; color: #475569; margin: 8px 0 0; padding-top: 8px; border-top: 1px dashed #cbd5e1; line-height: 1.4; }

        .rp-footer { text-align: center; padding-top: 16px; margin-top: 4px; }
        .rp-footer-school { font-size: 13px; font-weight: 700; color: #475569; margin: 0 0 3px; }
        .rp-footer-date { font-size: 12px; color: #64748b; margin: 0; }
      `}</style>
    </div>
  )
}
