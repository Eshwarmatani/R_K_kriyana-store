import axios from 'axios';

const fallbackBaseURL = import.meta.env.PROD
  ? 'https://server-virid-kappa-34.vercel.app/api'
  : '/api';
const baseURL = (import.meta.env.VITE_API_BASE_URL || fallbackBaseURL).replace(
  /\/+$/,
  ''
);
export const TOKEN_STORAGE_KEY = 'rkmart_token';

const api = axios.create({
  baseURL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_STORAGE_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error?.code === 'ECONNABORTED' || /timeout/i.test(error?.message || '')) {
      error.message =
        'The store server took too long to respond. Please try again in a moment.';
    } else if (!error?.response && error?.message === 'Network Error') {
      error.message =
        'Unable to reach the store server. Please check your connection and try again.';
    }
    return Promise.reject(error);
  }
);

// Public / Health / Catalog
export const checkApiHealth = async () => {
  const { data } = await api.get('/health');
  return data;
};

export const fetchCategories = async () => {
  const { data } = await api.get('/categories');
  return data.categories || [];
};

export const fetchProducts = async (params = {}) => {
  const cleanParams = Object.fromEntries(
    Object.entries(params).filter(
      ([, value]) => value !== undefined && value !== null && value !== ''
    )
  );
  const { data } = await api.get('/products', { params: cleanParams });
  return {
    products: data.products || [],
    pagination: data.pagination || { page: 1, limit: 20, total: 0, pages: 0 },
  };
};

export const fetchProductByIdOrSlug = async (idOrSlug) => {
  const { data } = await api.get(`/products/${encodeURIComponent(idOrSlug)}`);
  return data.product;
};

// Authentication
export const registerUser = async (payload) => {
  const { data } = await api.post('/auth/register', payload);
  return data;
};

export const loginUser = async (payload) => {
  const { data } = await api.post('/auth/login', payload);
  return data;
};

export const fetchCurrentUser = async () => {
  const { data } = await api.get('/auth/me');
  return data.user;
};

export const updateProfile = async (payload) => {
  const { data } = await api.put('/auth/me', payload);
  return data;
};

export const changeUserPassword = async (payload) => {
  const { data } = await api.put('/auth/password', payload);
  return data;
};

export const logoutUser = async () => {
  const { data } = await api.post('/auth/logout');
  return data;
};

// Addresses
export const fetchAddresses = async () => {
  const { data } = await api.get('/addresses');
  return data.addresses || [];
};

export const createAddress = async (payload) => {
  const { data } = await api.post('/addresses', payload);
  return data;
};

export const updateAddress = async (id, payload) => {
  const { data } = await api.put(`/addresses/${id}`, payload);
  return data;
};

export const deleteAddress = async (id) => {
  const { data } = await api.delete(`/addresses/${id}`);
  return data;
};

// Cart
export const fetchCart = async () => {
  const { data } = await api.get('/cart');
  return data.cart;
};

export const addCartItemApi = async (productId, quantity = 1) => {
  const { data } = await api.post('/cart/items', { productId, quantity });
  return data.cart;
};

export const updateCartItemApi = async (productId, quantity) => {
  const { data } = await api.put(`/cart/items/${productId}`, { quantity });
  return data.cart;
};

export const removeCartItemApi = async (productId) => {
  const { data } = await api.delete(`/cart/items/${productId}`);
  return data.cart;
};

export const clearCartApi = async () => {
  const { data } = await api.delete('/cart');
  return data.cart;
};

// Coupons
export const validateCouponApi = async (code, subtotal) => {
  const { data } = await api.post('/coupons/validate', { code, subtotal });
  return data.coupon;
};

// Orders
export const createOrderApi = async (payload) => {
  const { data } = await api.post('/orders', payload);
  return data;
};

export const fetchMyOrders = async () => {
  const { data } = await api.get('/orders/my');
  return data.orders || [];
};

export const fetchOrderById = async (orderId) => {
  const { data } = await api.get(`/orders/${orderId}`);
  return data;
};

// Admin Dashboard & Management
export const fetchAdminDashboard = async () => {
  const { data } = await api.get('/admin/dashboard');
  return data;
};

export const createProductApi = async (payload) => {
  const { data } = await api.post('/products', payload);
  return data;
};

export const updateProductApi = async (id, payload) => {
  const { data } = await api.put(`/products/${id}`, payload);
  return data;
};

export const archiveProductApi = async (id) => {
  const { data } = await api.delete(`/products/${id}`);
  return data;
};

export const createCategoryApi = async (payload) => {
  const { data } = await api.post('/categories', payload);
  return data;
};

export const updateCategoryApi = async (id, payload) => {
  const { data } = await api.put(`/categories/${id}`, payload);
  return data;
};

export const deleteCategoryApi = async (id) => {
  const { data } = await api.delete(`/categories/${id}`);
  return data;
};

export const fetchAllCategoriesAdmin = async () => {
  const { data } = await api.get('/categories', { params: { includeInactive: 'true' } });
  return data.categories || [];
};

export const fetchAllOrdersAdmin = async (params = {}) => {
  const { data } = await api.get('/orders', { params });
  return data;
};

export const updateOrderStatusApi = async (id, payload) => {
  const { data } = await api.patch(`/orders/${id}/status`, payload);
  return data;
};

export const fetchUsersAdmin = async (role = '') => {
  const { data } = await api.get('/users', { params: role ? { role } : {} });
  return data.users || [];
};

export const updateUserStatusAdmin = async (id, payload) => {
  const { data } = await api.patch(`/users/${id}/status`, payload);
  return data;
};

// Inventory Management
export const fetchInventoryOverview = async (params = {}) => {
  const cleanParams = Object.fromEntries(
    Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== '')
  );
  const { data } = await api.get('/inventory', { params: cleanParams });
  return data;
};

export const fetchStockMovements = async (params = {}) => {
  const cleanParams = Object.fromEntries(
    Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== '')
  );
  const { data } = await api.get('/inventory/movements', { params: cleanParams });
  return data;
};

export const adjustInventoryStock = async (payload) => {
  const { data } = await api.post('/inventory/adjust', payload);
  return data;
};

// Physical Store POS
export const fetchPOSConfig = async () => {
  const { data } = await api.get('/pos/config');
  return data.config;
};

export const updatePOSConfigApi = async (payload) => {
  const { data } = await api.put('/pos/config', payload);
  return data;
};

export const lookupProductByBarcode = async (barcode) => {
  const { data } = await api.get(`/products/barcode/${encodeURIComponent(barcode)}`);
  return data.product;
};

export const createPOSSaleApi = async (payload) => {
  const { data } = await api.post('/pos/sales', payload);
  return data;
};

export const fetchPOSSalesApi = async (params = {}) => {
  const cleanParams = Object.fromEntries(
    Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== '')
  );
  const { data } = await api.get('/pos/sales', { params: cleanParams });
  return data;
};

export const fetchPOSSaleByIdApi = async (id) => {
  const { data } = await api.get(`/pos/sales/${id}`);
  return data.sale;
};

export const refundPOSSaleApi = async (id, payload) => {
  const { data } = await api.post(`/pos/sales/${id}/refund`, payload);
  return data;
};

// Suppliers & Purchases (Admin / Manager)
export const fetchSuppliersAdmin = async (params = {}) => {
  const cleanParams = Object.fromEntries(
    Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== '')
  );
  const { data } = await api.get('/suppliers', { params: cleanParams });
  return data.suppliers || [];
};

export const fetchSupplierByIdAdmin = async (id) => {
  const { data } = await api.get(`/suppliers/${id}`);
  return data;
};

export const createSupplierApi = async (payload) => {
  const { data } = await api.post('/suppliers', payload);
  return data;
};

export const updateSupplierApi = async (id, payload) => {
  const { data } = await api.put(`/suppliers/${id}`, payload);
  return data;
};

export const deleteSupplierApi = async (id) => {
  const { data } = await api.delete(`/suppliers/${id}`);
  return data;
};

export const fetchPurchasesAdmin = async (params = {}) => {
  const cleanParams = Object.fromEntries(
    Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== '')
  );
  const { data } = await api.get('/purchases', { params: cleanParams });
  return data.purchases || [];
};

export const fetchPurchaseByIdAdmin = async (id) => {
  const { data } = await api.get(`/purchases/${id}`);
  return data;
};

export const createPurchaseApi = async (payload) => {
  const { data } = await api.post('/purchases', payload);
  return data;
};

export const receivePurchaseApi = async (id, payload = {}) => {
  const { data } = await api.post(`/purchases/${id}/receive`, payload);
  return data;
};

export const cancelPurchaseApi = async (id) => {
  const { data } = await api.patch(`/purchases/${id}/cancel`);
  return data;
};

export const recordPurchasePaymentApi = async (id, payload) => {
  const { data } = await api.patch(`/purchases/${id}/payment`, payload);
  return data;
};

// Reports & Analytics (Admin / Manager)
const cleanQueryParams = (params = {}) =>
  Object.fromEntries(
    Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== '')
  );

export const fetchSalesAndProfitReport = async (params = {}) => {
  const { data } = await api.get('/reports/sales', { params: cleanQueryParams(params) });
  return data;
};

export const fetchProductSalesReport = async (params = {}) => {
  const { data } = await api.get('/reports/products', { params: cleanQueryParams(params) });
  return data;
};

export const fetchInventoryReport = async (params = {}) => {
  const { data } = await api.get('/reports/inventory', { params: cleanQueryParams(params) });
  return data;
};

export const fetchPurchasesReport = async (params = {}) => {
  const { data } = await api.get('/reports/purchases', { params: cleanQueryParams(params) });
  return data;
};

export const fetchPOSReport = async (params = {}) => {
  const { data } = await api.get('/reports/pos', { params: cleanQueryParams(params) });
  return data;
};

export const fetchOnlineOrdersReport = async (params = {}) => {
  const { data } = await api.get('/reports/orders', { params: cleanQueryParams(params) });
  return data;
};

export default api;
