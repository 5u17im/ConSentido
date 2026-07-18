const $ = (id) => document.getElementById(id)
const api = async (method, path, body, auth) => {
  const headers = {}
  if (body) headers['Content-Type'] = 'application/json'
  if (auth) headers['Authorization'] = `Bearer ${auth}`
  const res = await fetch(path, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  })
  let data = null
  try { data = await res.json() } catch {}
  return { status: res.status, data }
}

const state = { token: null, userEmail: null, freeLimit: 3 }

const show = (id) => $(id).classList.remove('hidden')
const hide = (id) => $(id).classList.add('hidden')
const notice = (id, msg, type) => {
  const el = $(id)
  el.textContent = msg
  el.className = 'notice' + (type ? ' ' + type : '')
}

async function loadAlerts() {
  const { data } = await api('GET', '/api/alerts', null, state.token)
  if (!data || !data.ok) return
  const list = $('alertsList')
  if (!data.items.length) {
    list.innerHTML = '<p class="hint">No tienes vencimientos proximos. &#128077;</p>'
    return
  }
  list.innerHTML = data.items
    .map(
      (a) => `
    <div class="history-item">
      <div class="row">
        <strong>${typeLabel(a.docType)}</strong>
        <span class="countdown">&#9203; ${a.daysLeft} dia(s)</span>
      </div>
      ${a.riskAmount ? `<span class="risk">En riesgo: $${a.riskAmount.toLocaleString()}</span>` : ''}
      <button class="secondary" onclick="viewResult('${a.id}')">Ver</button>
    </div>`,
    )
    .join('')
  show('alerts')
}

function typeLabel(t) {
  const m = {
    medical_bill: 'Recibo medico',
    job_offer: 'Oferta de trabajo',
    utility_bill: 'Factura de servicio',
    contract: 'Contrato',
    bank_charge: 'Recargo bancario',
    suspicious_message: 'Mensaje sospechoso',
  }
  return m[t] || 'Documento'
}

async function loadHistory() {
  const { data } = await api('GET', '/api/history', null, state.token)
  if (!data || !data.ok) return
  const list = $('historyList')
  if (!data.items.length) {
    list.innerHTML = '<p class="hint">Aun no tienes analisis.</p>'
    hide('history')
    return
  }
  list.innerHTML = data.items
    .map((a) => {
      const chip = a.verdict
        ? `<span class="chip ${a.verdict}">${verdictLabel(a.verdict)}</span>`
        : ''
      const risk = a.riskAmount
        ? `<span class="risk">En riesgo: $${a.riskAmount.toLocaleString()}</span>`
        : ''
      const cd = a.deadline
        ? `<span class="countdown">&#9203; ${daysLeft(a.deadline)} dia(s)</span>`
        : ''
      return `<div class="history-item">
        <div class="row"><strong>${typeLabel(a.docType)}</strong> ${chip}</div>
        ${risk} ${cd}
        <button class="secondary" onclick="viewResult('${a.id}')">Ver</button>
      </div>`
    })
    .join('')
  show('history')
}

function verdictLabel(v) {
  return { ok: 'OK', atencion: 'Atencion', riesgo: 'Riesgo' }[v] || v
}
function daysLeft(ts) {
  return Math.ceil((ts - Date.now()) / (24 * 60 * 60 * 1000))
}

window.viewResult = async (id) => {
  const { data } = await api('GET', `/api/result/${id}`, null, state.token)
  if (!data || !data.ok) return
  if (!data.paid) {
    $('resultBody').innerHTML = '<p class="notice">Este analisis esta pendiente de pago.</p>'
    show('result')
    return
  }
  renderResult(data.result)
  show('result')
}

function renderResult(r) {
  const verdict = r.veredicto
    ? `<div class="verdict-box"><span class="chip ${r.veredicto}">${verdictLabel(r.veredicto)}</span></div>`
    : ''
  const money = r.monto_en_riesgo
    ? `<div class="money-flag">&#128176; En riesgo estimado: $${Number(r.monto_en_riesgo).toLocaleString()}</div>`
    : ''
  const abuse = r.por_que_abusivo
    ? `<div class="result-section"><h3>&#9888; Por que es abusivo</h3><p>${esc(r.por_que_abusivo)}</p></div>`
    : ''
  const deadline = r.fecha_limite
    ? `<div class="result-section"><h3>&#9203; Fecha limite</h3><p>${esc(r.fecha_limite)}</p></div>`
    : ''
  const templates = (r.plantillas_accion || [])
    .map(
      (t, i) => `<div class="template">
        <div class="tpl-title">${esc(t.titulo)}</div>
        <div class="tpl-text">${esc(t.texto)}</div>
        <button class="secondary btn-copy" onclick="copyText(${i})" data-text="${escAttr(t.texto)}">Copiar</button>
      </div>`,
    )
    .join('')
  $('resultBody').innerHTML = `
    ${verdict}
    ${money}
    <div class="result-section"><h3>Resumen</h3><p>${esc(r.resumen_ejecutivo)}</p></div>
    <div class="result-section"><h3>Explicacion</h3><p>${esc(r.explicacion)}</p></div>
    <div class="result-section"><h3>Puntos clave</h3><ul>${r.puntos_clave.map((p) => `<li>${esc(p)}</li>`).join('')}</ul></div>
    ${abuse}
    ${deadline}
    <div class="result-section"><h3>Proximos pasos</h3><ul>${r.proximos_pasos.map((p) => `<li>${esc(p)}</li>`).join('')}</ul></div>
    <div class="result-section"><h3>Plantillas de accion</h3>${templates}</div>
    <button class="secondary" onclick="downloadResult()">Descargar</button>
  `
  window._lastResult = r
}

function esc(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
}
function escAttr(s) {
  return String(s).replace(/"/g, '&quot;')
}
window.copyText = (i) => {
  const t = window._lastResult?.plantillas_accion?.[i]?.texto
  if (t) navigator.clipboard.writeText(t)
}
window.downloadResult = () => {
  const r = window._lastResult
  if (!r) return
  const text = `ConSentido (by Nothing Sense)\n\n${r.resumen_ejecutivo}\n\n${r.explicacion}\n\nRiesgo: ${r.monto_en_riesgo ?? 'N/A'}\n\n${r.puntos_clave.map((p) => '- ' + p).join('\n')}`
  const blob = new Blob([text], { type: 'text/plain' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = 'consentido-analisis.txt'
  a.click()
}

// Auth
$('requestBtn').onclick = async () => {
  const email = $('email').value.trim()
  if (!email) return notice('authNotice', 'Ingresa tu correo.', 'error')
  const { data } = await api('POST', '/api/auth/request', { email })
  if (data?.ok) {
    notice('authNotice', 'Revisa tu correo (o la consola en dev) para el codigo.', 'ok')
    show('otpBox')
  } else {
    notice('authNotice', data?.error || 'Error.', 'error')
  }
}

$('verifyBtn').onclick = async () => {
  const email = $('email').value.trim()
  const code = $('code').value.trim()
  const { data } = await api('POST', '/api/auth/verify', { email, code })
  if (data?.ok) {
    state.token = data.token
    show('app')
    show('alerts')
    show('history')
    loadAlerts()
    loadHistory()
    hide('auth')
  } else {
    notice('authNotice', data?.error || 'Codigo invalido.', 'error')
  }
}

$('analyzeBtn').onclick = async () => {
  let content = $('content').value.trim()
  const file = $('fileInput').files[0]
  if (!content && file) {
    content = await file.text()
  }
  if (content.length < 20) return notice('analyzeNotice', 'Pega o sube un documento mas largo.', 'error')
  const docType = $('docType').value
  notice('analyzeNotice', 'Analizando...')
  const { status, data } = await api('POST', '/api/analyze', { docType, content }, state.token)
  if (status === 402) {
    openUpgrade(data)
    return
  }
  if (data?.ok) {
    const { data: co } = await api('POST', '/api/checkout', { analysisId: data.analysisId }, state.token)
    if (co?.ok && co.url) {
      window.location.href = co.url
    } else {
      notice('analyzeNotice', 'No se pudo iniciar el pago.', 'error')
    }
  } else {
    notice('analyzeNotice', data?.error || 'Error.', 'error')
  }
}

function openUpgrade(data) {
  const amount = data?.price || 17000
  const currency = data?.currency || 'ars'
  let price
  try {
    price = new Intl.NumberFormat('es-AR', { style: 'currency', currency: currency.toUpperCase(), maximumFractionDigits: 0 }).format(amount)
  } catch {
    price = `$${amount}`
  }
  $('upgradePrice').textContent = `${price} / mes`
  show('upgradeModal')
}
$('closeModalBtn').onclick = () => hide('upgradeModal')
$('subscribeBtn').onclick = async () => {
  const { data } = await api('POST', '/api/subscribe', {}, state.token)
  if (data?.ok && data.url) window.location.href = data.url
}

$('aboutLink').onclick = (e) => {
  e.preventDefault()
  alert('Nothing Sense es la empresa detras de ConSentido: proteccion financiera para consumidores.')
}
