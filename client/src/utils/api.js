import axios from 'axios';

// Create axios instance with base URL
const api = axios.create({
  baseURL: '/api/v1', // This will be proxied to http://localhost:5000/api/v1 in development
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true, // Important for sending cookies with requests
});

// Add a request interceptor to include the auth token in requests
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor to handle errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Handle unauthorized access (e.g., redirect to login)
      localStorage.removeItem('token');
      window.location.href = '/login'; // You'll need to create a login route
    }
    return Promise.reject(error);
  }
);

// Auth API
export const authAPI = {
  register: (userData) => api.post('/auth/register', userData),
  login: (credentials) => api.post('/auth/login', credentials),
  getMe: () => api.get('/auth/me'),
  getNotifications: () => api.get('/auth/notifications'),
  forgotPassword: (data) => api.post('/auth/forgotpassword', data),
};

// Users API
export const usersAPI = {
  getAll: (params) => api.get('/users', { params }),
  delete: (id) => api.delete(`/users/${id}`),
  update: (id, userData) => api.put(`/users/${id}`, userData),
};

// Medicines API
export const medicinesAPI = {
  getAll: (params) => api.get('/medicines', { params }),
  getById: (id) => api.get(`/medicines/${id}`),
  create: (medicineData) => api.post('/medicines', medicineData),
  update: (id, medicineData) => api.put(`/medicines/${id}`, medicineData),
  delete: (id) => api.delete(`/medicines/${id}`),
  getByCategory: (category, params) => api.get(`/medicines/category/${category}`, { params }),
  search: (q) => api.get(`/medicines/search?q=${q}`),
};

// Orders API
export const ordersAPI = {
  getAll: () => api.get('/orders'),
  getMyOrders: () => api.get('/orders/myorders'),
  getById: (id) => api.get(`/orders/${id}`),
  create: (orderData) => api.post('/orders', orderData),
  cancel: (id) => api.put(`/orders/${id}/cancel`),
  updateStatus: (id, status) => api.patch(`/orders/${id}/status`, { status }),
  delete: (id) => api.delete(`/orders/${id}`),
  getStats: () => api.get('/orders/stats'),
};

// Upload API
export const uploadAPI = {
  uploadPrescription: (formData) =>
    api.post('/upload/prescription', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    }),
  uploadMedicineImage: (formData) =>
    api.post('/upload/medicine', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    }),
  getStats: () => api.get('/upload/stats'),
};



// Recognition API
export const recognitionAPI = {
  identify: (formData) => api.post('/recognition/identify', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  }),
};

// Settings API
export const settingsAPI = {
  get: () => api.get('/settings'),
  update: (data) => api.put('/settings', data),
};

// Super Admin endpoints
export const superAdminAPI = {
  getStats: () => api.get('/superadmin/stats'),
  getAuditLogs: () => api.get('/superadmin/audit-logs'),
  getNotifications: () => api.get('/superadmin/notifications'),
  createNotification: (data) => api.post('/superadmin/notifications', data),
  deleteNotification: (id) => api.delete(`/superadmin/notifications/${id}`),
};

export default api;
