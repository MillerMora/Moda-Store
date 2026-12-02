export async function api(path, { method = 'GET', body, form } = {}) {
  const headers = {};
  const token = localStorage.getItem('token');
  if (token) headers.Authorization = 'Bearer ' + token;
  let payload;
  if (form) payload = form;
  else if (body) { headers['Content-Type'] = 'application/json'; payload = JSON.stringify(body); }
  const r = await fetch('/api' + path, { method, headers, body: payload });
  const data = await r.json().catch(() => ({}));
  if (r.status === 401 && token) { // sesión vencida o inválida
    localStorage.removeItem('token'); localStorage.removeItem('user');
    if (location.pathname !== '/ingresar') location.href = '/ingresar';
  }
  if (!r.ok) throw Object.assign(new Error(data.error || 'Error de servidor'), { status: r.status });
  return data;
}
export const money = (n) =>
  new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 }).format(n);
export const fecha = (d) => new Date(d).toLocaleString('es-CO', { dateStyle: 'medium', timeStyle: 'short' });
