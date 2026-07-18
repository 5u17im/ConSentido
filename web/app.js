const API = ''
let token = localStorage.getItem('dtd_token') || ''

const $ = (id) => document.getElementById(id)

function showNotice(el, message, kind) {
  el.className = `notice ${kind}`
  el.textContent = message
}

function setToken(t) {
  token = t
  if (t) localStorage.setItem('dtd_token', t)
  else localStorage.removeItem('dtd_token')
}

function authHeaders() {
  return { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }
}

function revealApp() {
  if (!token) return
  $('auth').classList.add('hidden')
  $('app').classList.remove('hidden')
  $('history').classList.remove('hidden')
  loadHistory()
}

async function requestOtp() {
  const email = $('email').value.trim()
  const res = await fetch(`${API}/api/auth/request`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email }),
  })
  if (!res.ok) {
    const e = await res.json().catch(() => ({}))
    showNotice($('authNotice'), e.error || 'No se pudo enviar el codigo.', 'error')
    return
  }
  $('otpBox').classList.remove('hidden')
  showNotice($('authNotice'), 'Revisa tu correo. (En desarrollo, el codigo aparece en la consola del servidor.)', 'info')
}

async function verifyOtp() {
  const email = $('email').value.trim()
  const code = $('code').value.trim()
  const res = await fetch(`${API}/api/auth/verify`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, code }),
  })
  if (!res.ok) {
    const e = await res.json().catch(() => ({}))
    showNotice($('authNotice'), e.error || 'Codigo incorrecto.', 'error')
    return
  }
  const data = await res.json()
  setToken(data.token)
  revealApp()
}

async function runAnalysis() {
  const docType = $('docType').value
  const content = $('content').value
  const res = await fetch(`${API}/api/analyze`, {
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify({ docType, content }),
  })
  if (!res.ok) {
    const e = await res.json().catch(() => ({}))
    showNotice($('analyzeNotice'), e.error || 'No se pudo analizar.', 'error')
    return
  }
  const data = await res.json()
  const co = await fetch(`${API}/api/checkout`, {
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify({ analysisId: data.analysisId }),
  })
  if (!co.ok) {
    showNotice($('analyzeNotice'), 'No se pudo iniciar el pago.', 'error')
    return
  }
  const coData = await co.json()
  window.location.href = coData.url
}

async function loadHistory() {
  const res = await fetch(`${API}/api/history`, { headers: authHeaders() })
  if (!res.ok) return
  const data = await res.json()
  const list = $('historyList')
  if (!data.items.length) {
    list.innerHTML = '<p class="notice info">Aun no tienes analisis.</p>'
    return
  }
  list.innerHTML = data.items
    .map(
      (i) =>
        `<div class="card"><strong>${i.docType}</strong> ${i.paid ? '[pagado]' : '[pendiente]'} <button class="secondary" onclick="viewResult('${i.id}')">Ver</button></div>`,
    )
    .join('')
}

async function viewResult(id) {
  const res = await fetch(`${API}/api/result/${id}`, { headers: authHeaders() })
  if (!res.ok) return
  const data = await res.json()
  $('result').classList.remove('hidden')
  if (!data.paid) {
    $('resultBody').innerHTML = '<p class="notice warn">Este analisis esta pendiente de pago.</p>'
    return
  }
  const r = data.result
  $('resultBody').innerHTML = `
    <div class="card"><h2>Explicacion</h2><p>${r.explicacion}</p></div>
    <div class="card"><h2>Puntos clave</h2><ul>${r.puntos_clave.map((p) => `<li>${p}</li>`).join('')}</ul></div>
    <div class="card"><h2>Proximos pasos</h2><ul>${r.proximos_pasos.map((p) => `<li>${p}</li>`).join('')}</ul></div>
    <div class="card"><h2>Bandera de riesgo</h2><p>${r.bandera_riesgo}</p></div>
  `
  window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' })
}
window.viewResult = viewResult

$('requestBtn').addEventListener('click', requestOtp)
$('verifyBtn').addEventListener('click', verifyOtp)
$('analyzeBtn').addEventListener('click', runAnalysis)

revealApp()
