export class ApiClient {
  private baseUrl: string;
  private accessToken: string | null = null;

  constructor(baseUrl: string) {
    this.baseUrl = baseUrl.replace(/\/$/, '');
  }

  setAccessToken(token: string | null) {
    this.accessToken = token;
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const url = `${this.baseUrl}${endpoint}`;
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(options.headers as Record<string, string> || {}),
    };

    if (this.accessToken) {
      headers['Authorization'] = `Bearer ${this.accessToken}`;
    }

    const response = await fetch(url, {
      ...options,
      headers,
      credentials: options.credentials || (options.credentials === undefined ? 'include' : undefined),
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({
        code: 'UNKNOWN_ERROR',
        message: response.statusText,
      }));
      throw error;
    }

    // Handle 204 No Content (common for DELETE requests)
    if (response.status === 204) {
      // 204 No Content - return empty object as T
      return {} as T;
    }

    // Handle responses with content
    const contentType = response.headers.get('content-type');
    if (contentType && contentType.includes('application/json')) {
      const text = await response.text();
      return text ? JSON.parse(text) : ({} as T);
    }

    return response.json();
  }

  // Auth endpoints
  async register(data: { email: string; password: string; name?: string }) {
    return this.request('/auth/register', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async login(data: { email: string; password: string }) {
    return this.request('/auth/login', {
      method: 'POST',
      body: JSON.stringify(data),
      credentials: 'include',
    });
  }

  async logout() {
    return this.request('/auth/logout', {
      method: 'POST',
      credentials: 'include',
    });
  }

  async getMe() {
    return this.request('/auth/me', {
      credentials: 'include',
    });
  }

  async verifyEmail(data: { token: string }) {
    return this.request('/auth/verify-email', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async resendVerification() {
    return this.request('/auth/resend-verification', {
      method: 'POST',
      credentials: 'include',
    });
  }

  async requestPasswordReset(data: { email: string }) {
    return this.request('/auth/request-password-reset', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async resetPassword(data: { token: string; password: string }) {
    return this.request('/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateProfile(data: { name?: string; phone?: string }) {
    return this.request('/auth/me', {
      method: 'PATCH',
      body: JSON.stringify(data),
      credentials: 'include',
    });
  }

  async changePassword(data: { currentPassword: string; newPassword: string }) {
    return this.request('/auth/change-password', {
      method: 'POST',
      body: JSON.stringify(data),
      credentials: 'include',
    });
  }

  async refreshToken() {
    return this.request('/auth/refresh', {
      method: 'POST',
      credentials: 'include',
    });
  }

  // Address endpoints
  async getAddresses() {
    return this.request('/addresses', {
      credentials: 'include',
    });
  }

  async createAddress(data: {
    type: 'shipping' | 'billing';
    line1: string;
    line2?: string;
    city: string;
    region: string;
    zip: string;
    country?: string;
    isDefault?: boolean;
  }) {
    return this.request('/addresses', {
      method: 'POST',
      body: JSON.stringify(data),
      credentials: 'include',
    });
  }

  async updateAddress(id: string, data: Partial<{
    type: 'shipping' | 'billing';
    line1: string;
    line2?: string;
    city: string;
    region: string;
    zip: string;
    country?: string;
    isDefault?: boolean;
  }>) {
    return this.request(`/addresses/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
      credentials: 'include',
    });
  }

  async deleteAddress(id: string) {
    return this.request(`/addresses/${id}`, {
      method: 'DELETE',
      credentials: 'include',
    });
  }

  // Product endpoints
  async getProducts(params?: {
    query?: string;
    category?: string;
    collection?: string;
    page?: number;
    limit?: number;
  }) {
    const searchParams = new URLSearchParams();
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) {
          searchParams.append(key, String(value));
        }
      });
    }
    const queryString = searchParams.toString();
    return this.request(`/products${queryString ? `?${queryString}` : ''}`);
  }

  async getProduct(idOrSlug: string) {
    return this.request(`/products/${idOrSlug}`);
  }

  // Cart endpoints
  async getCart() {
    return this.request('/cart', {
      credentials: 'include',
      ...(this.accessToken && {
        headers: {
          Authorization: `Bearer ${this.accessToken}`,
        } as Record<string, string>,
      }),
    });
  }

  async addCartItem(data: { variantId: string; quantity: number }) {
    return this.request('/cart/items', {
      method: 'POST',
      body: JSON.stringify(data),
      credentials: 'include',
    });
  }

  async updateCartItem(itemId: string, data: { quantity: number }) {
    return this.request(`/cart/items/${itemId}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
      credentials: 'include',
    });
  }

  async removeCartItem(itemId: string) {
    return this.request(`/cart/items/${itemId}`, {
      method: 'DELETE',
      credentials: 'include',
    });
  }

  // Checkout endpoints
  async createOrder(data: {
    shippingAddressId?: string;
    billingAddressId?: string;
    shippingAddress?: {
      line1: string;
      line2?: string | null;
      city: string;
      region: string;
      zip: string;
      country?: string;
    };
    billingAddress?: {
      line1: string;
      line2?: string | null;
      city: string;
      region: string;
      zip: string;
      country?: string;
    };
    email?: string;
  }) {
    return this.request('/checkout/orders', {
      method: 'POST',
      body: JSON.stringify(data),
      credentials: 'include',
    });
  }

  // Admin endpoints - Products
  async getAdminProducts(params?: { page?: number; limit?: number; status?: string; search?: string }) {
    const query = new URLSearchParams();
    if (params?.page) query.append('page', String(params.page));
    if (params?.limit) query.append('limit', String(params.limit));
    if (params?.status && params.status !== 'all') query.append('status', params.status);
    if (params?.search && params.search.trim()) query.append('search', params.search.trim());
    const queryStr = query.toString();
    return this.request(`/admin/products${queryStr ? `?${queryStr}` : ''}`);
  }

  async getAdminProduct(id: string) {
    return this.request(`/admin/products/${id}`);
  }

  async createProduct(data: any) {
    return this.request('/admin/products', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateProduct(id: string, data: any) {
    return this.request(`/admin/products/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async deleteProduct(id: string) {
    return this.request(`/admin/products/${id}`, {
      method: 'DELETE',
    });
  }

  async deleteAdminProduct(id: string) {
    return this.deleteProduct(id);
  }

  // Admin endpoints - Categories
  async getAdminCategories() {
    return this.request('/admin/categories');
  }

  async getAdminCategory(id: string) {
    return this.request(`/admin/categories/${id}`);
  }

  async createCategory(data: { name: string; slug: string; parentId?: string }) {
    return this.request('/admin/categories', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateCategory(id: string, data: { name?: string; slug?: string; parentId?: string }) {
    return this.request(`/admin/categories/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async deleteCategory(id: string) {
    return this.request(`/admin/categories/${id}`, {
      method: 'DELETE',
    });
  }

  // Admin endpoints - Brands
  async getAdminBrands() {
    return this.request('/admin/brands');
  }

  async getAdminBrand(id: string) {
    return this.request(`/admin/brands/${id}`);
  }

  async createBrand(data: { name: string; slug: string }) {
    return this.request('/admin/brands', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateBrand(id: string, data: { name?: string; slug?: string }) {
    return this.request(`/admin/brands/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async deleteBrand(id: string) {
    return this.request(`/admin/brands/${id}`, {
      method: 'DELETE',
    });
  }

  // Order endpoints - Customer
  async getOrders(params?: { page?: number; limit?: number }) {
    const query = new URLSearchParams();
    if (params?.page) query.append('page', String(params.page));
    if (params?.limit) query.append('limit', String(params.limit));
    const queryStr = query.toString();
    return this.request(`/orders${queryStr ? `?${queryStr}` : ''}`);
  }

  async getOrder(id: string) {
    return this.request(`/orders/${id}`);
  }

  // Admin endpoints - Orders
  async getAdminOrders(params?: { page?: number; limit?: number; status?: string; search?: string }) {
    const query = new URLSearchParams();
    if (params?.page) query.append('page', String(params.page));
    if (params?.limit) query.append('limit', String(params.limit));
    if (params?.status && params.status !== 'all') query.append('status', params.status);
    if (params?.search && params.search.trim()) query.append('search', params.search.trim());
    const queryStr = query.toString();
    return this.request(`/admin/orders${queryStr ? `?${queryStr}` : ''}`);
  }

  async getAdminOrder(id: string) {
    return this.request(`/admin/orders/${id}`);
  }

  async updateOrderStatus(id: string, status: string) {
    return this.request(`/admin/orders/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
  }

  // Admin endpoints - Shipments
  async createShipment(data: {
    orderId: string;
    carrier?: string;
    service?: string;
    tracking?: string;
    labelUrl?: string;
  }) {
    return this.request('/admin/shipments', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateShipment(id: string, data: {
    carrier?: string;
    service?: string;
    tracking?: string;
    labelUrl?: string;
    status?: 'pending' | 'in_transit' | 'delivered' | 'failed';
  }) {
    return this.request(`/admin/shipments/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  }

  async getShipment(id: string) {
    return this.request(`/admin/shipments/${id}`);
  }

  // Return endpoints - Customer
  async createReturn(data: { orderId: string; reason?: string }) {
    return this.request('/returns', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async getReturns() {
    return this.request('/returns');
  }

  async getReturn(id: string) {
    return this.request(`/returns/${id}`);
  }

  // Admin endpoints - Returns
  async getAdminReturns(params?: { page?: number; limit?: number; status?: string }) {
    const query = new URLSearchParams();
    if (params?.page) query.append('page', String(params.page));
    if (params?.limit) query.append('limit', String(params.limit));
    if (params?.status && params.status !== 'all') query.append('status', params.status);
    const queryStr = query.toString();
    return this.request(`/admin/returns${queryStr ? `?${queryStr}` : ''}`);
  }

  async getAdminReturn(id: string) {
    return this.request(`/admin/returns/${id}`);
  }

  async processReturn(id: string, data: {
    status: 'pending' | 'approved' | 'rejected' | 'completed';
    refundMinor?: number;
  }) {
    return this.request(`/admin/returns/${id}/process`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  }

  // Wishlist endpoints
  async getWishlist() {
    return this.request('/wishlists');
  }

  async getAllWishlists() {
    return this.request('/wishlists/all');
  }

  async createWishlist(data?: { name?: string }) {
    return this.request('/wishlists', {
      method: 'POST',
      body: JSON.stringify(data || {}),
    });
  }

  async updateWishlist(wishlistId: string, data: { name: string }) {
    return this.request(`/wishlists/${wishlistId}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  }

  async deleteWishlist(wishlistId: string) {
    return this.request(`/wishlists/${wishlistId}`, {
      method: 'DELETE',
    });
  }

  async addWishlistItem(wishlistId: string, variantId: string) {
    return this.request(`/wishlists/${wishlistId}/items`, {
      method: 'POST',
      body: JSON.stringify({ variantId }),
    });
  }

  async removeWishlistItem(wishlistId: string, itemId: string) {
    return this.request(`/wishlists/${wishlistId}/items/${itemId}`, {
      method: 'DELETE',
    });
  }

  // Review endpoints
  async getProductReviews(productId: string, params?: { page?: number; limit?: number }) {
    const query = new URLSearchParams();
    if (params?.page) query.append('page', String(params.page));
    if (params?.limit) query.append('limit', String(params.limit));
    const queryStr = query.toString();
    return this.request(`/reviews/product/${productId}${queryStr ? `?${queryStr}` : ''}`);
  }

  async getProductReviewStats(productId: string) {
    return this.request(`/reviews/product/${productId}/stats`);
  }

  async createReview(data: {
    productId: string;
    rating: number;
    title?: string;
    body?: string;
    photos?: string[];
  }) {
    return this.request('/reviews', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async getMyReviews() {
    return this.request('/reviews/my-reviews');
  }

  // Admin endpoints - Reviews
  async getAdminReviews(params?: { page?: number; limit?: number; status?: string }) {
    const query = new URLSearchParams();
    if (params?.page) query.append('page', String(params.page));
    if (params?.limit) query.append('limit', String(params.limit));
    if (params?.status && params.status !== 'all') query.append('status', params.status);
    const queryStr = query.toString();
    return this.request(`/admin/reviews${queryStr ? `?${queryStr}` : ''}`);
  }

  async getAdminReview(id: string) {
    return this.request(`/admin/reviews/${id}`);
  }

  async updateReviewStatus(id: string, status: 'pending' | 'approved' | 'rejected') {
    return this.request(`/admin/reviews/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
  }

  async deleteReview(id: string) {
    return this.request(`/admin/reviews/${id}`, {
      method: 'DELETE',
    });
  }

  // Search endpoints
  async searchProducts(params: {
    q: string;
    page?: number;
    limit?: number;
    category?: string;
    brand?: string;
    sort?: 'relevance' | 'price-asc' | 'price-desc' | 'newest' | 'oldest';
  }) {
    const query = new URLSearchParams();
    query.append('q', params.q);
    if (params.page) query.append('page', String(params.page));
    if (params.limit) query.append('limit', String(params.limit));
    if (params.category) query.append('category', params.category);
    if (params.brand) query.append('brand', params.brand);
    if (params.sort) query.append('sort', params.sort);
    return this.request(`/search?${query.toString()}`);
  }

  async autocomplete(query: string, limit?: number) {
    const params = new URLSearchParams();
    params.append('q', query);
    if (limit) params.append('limit', String(limit));
    return this.request(`/search/autocomplete?${params.toString()}`);
  }

  // Tax endpoints
  async calculateTax(params: {
    countryCode: string;
    regionCode?: string;
    subtotalMinor: number;
    currency?: string;
  }) {
    return this.request('/taxes/calculate', {
      method: 'POST',
      body: JSON.stringify(params),
    });
  }

  async getTaxRules(countryCode?: string, regionCode?: string) {
    const params = new URLSearchParams();
    if (countryCode) params.append('countryCode', countryCode);
    if (regionCode) params.append('regionCode', regionCode);
    return this.request(`/taxes/rules?${params.toString()}`);
  }

  // Currency endpoints
  async getCurrencyPreference() {
    return this.request('/currency/preference');
  }

  async updateCurrencyPreference(currency: string) {
    return this.request('/currency/preference', {
      method: 'PATCH',
      body: JSON.stringify({ currency }),
    });
  }

  async getSupportedCurrencies() {
    return this.request('/currency/supported');
  }

  // Public Categories
  async getCategories() {
    return this.request('/categories');
  }

  async getCategoryTree() {
    return this.request('/categories/tree');
  }
}

export function createApiClient(baseUrl: string) {
  return new ApiClient(baseUrl);
}

