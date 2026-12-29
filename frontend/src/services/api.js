const BASE = (process.env.REACT_APP_API_URL || 'http://localhost:5000/api').replace(/\/$/, '');
export const imageUrl = (id) => `${BASE}/images/${id}`;
const TOKEN_KEY = 'faris_admin_token';

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

let onUnauthorized = () => { };
export const setUnauthorizedHandler = (fn) => {
  onUnauthorized = fn;
};

export const getToken = () => {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
};

export const setToken = (token) => {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    /* التخزين غير متاح */
  }
};

async function request(path, { method = 'GET', body, auth = false } = {}) {
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (auth && getToken()) headers.Authorization = `Bearer ${getToken()}`;

  let res;
  try {
    res = await fetch(`${BASE}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError('تعذّر الاتصال بالخادم. تأكد أنه يعمل ثم حاول مرة أخرى.', 0);
  }

  const data = res.status === 204 ? null : await res.json().catch(() => null);
  if (!res.ok) {
    if (res.status === 401 && auth) onUnauthorized();
    throw new ApiError((data && data.error) || 'حدث خطأ غير متوقع', res.status);
  }
  return data;
}

export const api = {
  login: (password) => request('/auth/login', { method: 'POST', body: { password } }),
  me: () => request('/auth/me', { auth: true }),

  getSchedule: () => request('/schedule'),
  saveSchedule: (data) => request('/schedule', { method: 'PUT', body: data, auth: true }),

  getAnnouncements: () => request('/announcements'),
  createAnnouncement: (data) => request('/announcements', { method: 'POST', body: data, auth: true }),
  updateAnnouncement: (id, data) => request(`/announcements/${id}`, { method: 'PUT', body: data, auth: true }),
  deleteAnnouncement: (id) => request(`/announcements/${id}`, { method: 'DELETE', auth: true }),

  getMeals: () => request('/meals'),
  createMeal: (data) => request('/meals', { method: 'POST', body: data, auth: true }),
  updateMeal: (id, data) => request(`/meals/${id}`, { method: 'PUT', body: data, auth: true }),
  deleteMeal: (id) => request(`/meals/${id}`, { method: 'DELETE', auth: true }),

  getDesserts: () => request('/desserts'),
  createDessert: (data) => request('/desserts', { method: 'POST', body: data, auth: true }),
  updateDessert: (id, data) => request(`/desserts/${id}`, { method: 'PUT', body: data, auth: true }),
  deleteDessert: (id) => request(`/desserts/${id}`, { method: 'DELETE', auth: true }),

  getEmployees: () => request('/employees'),
  saveEmployees: (employees) => request('/employees', { method: 'PUT', body: { employees }, auth: true }),

  getInstructions: () => request('/instructions'),
  createInstruction: (data) => request('/instructions', { method: 'POST', body: data, auth: true }),
  updateInstruction: (id, data) => request(`/instructions/${id}`, { method: 'PUT', body: data, auth: true }),
  deleteInstruction: (id) => request(`/instructions/${id}`, { method: 'DELETE', auth: true }),
  getFeedback: (params) => request(`/feedback?${new URLSearchParams(params)}`, { auth: Boolean(getToken()) }),

  getFeedbackSummary: () => request('/feedback/summary', { auth: Boolean(getToken()) }),
  createFeedback: (data) => request('/feedback', { method: 'POST', body: data }),
  deleteFeedback: (id) => request(`/feedback/${id}`, { method: 'DELETE', auth: true }),
  getSectors: () => request('/sectors'),
  saveSectors: (data) => request('/sectors', { method: 'PUT', body: data, auth: true }),
  uploadImage: async (blob) => {
    let res;
    try {
      res = await fetch(`${BASE}/images`, {
        method: 'POST',
        headers: { 'Content-Type': blob.type, Authorization: `Bearer ${getToken()}` },
        body: blob,
      });
    } catch {
      throw new ApiError('تعذّر الاتصال بالخادم. تأكد أنه يعمل ثم حاول مرة أخرى.', 0);
    }
    const data = await res.json().catch(() => null);
    if (!res.ok) {
      if (res.status === 401) onUnauthorized();
      throw new ApiError((data && data.error) || 'تعذّر رفع الصورة', res.status);
    }
    return data; // { id }
  },
  deleteImage: (id) => request(`/images/${id}`, { method: 'DELETE', auth: true }),
};
