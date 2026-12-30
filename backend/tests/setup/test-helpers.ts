/**
 * Test helpers for API integration tests
 */

const BASE_URL = process.env.TEST_BASE_URL || 'http://localhost:3000';

export interface TestUser {
  email: string;
  password: string;
  token?: string;
}

export interface ApiResponse<T = any> {
  data: T;
  status: number;
  headers: Headers;
}

/**
 * Make an authenticated API request
 */
export async function apiRequest<T = any>(
  endpoint: string,
  options: RequestInit & { token?: string } = {}
): Promise<ApiResponse<T>> {
  const { token, ...fetchOptions } = options;
  const url = endpoint.startsWith('http') ? endpoint : `${BASE_URL}${endpoint}`;
  
  const headers = new Headers(fetchOptions.headers as HeadersInit);
  headers.set('Content-Type', 'application/json');
  
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const response = await fetch(url, {
    ...fetchOptions,
    headers,
  });

  const data = await response.json().catch(() => ({}));
  
  return {
    data,
    status: response.status,
    headers: response.headers,
  };
}

/**
 * Register a new user
 */
export async function registerUser(
  email: string,
  password: string
): Promise<ApiResponse<{ token?: string; user?: any }>> {
  return apiRequest('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
}

/**
 * Login and get token
 */
export async function loginUser(
  email: string,
  password: string
): Promise<ApiResponse<{ token?: string }>> {
  return apiRequest('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
}

/**
 * Authenticate user (register or login)
 */
export async function authenticateUser(
  email: string = 'toonami@test.com',
  password: string = 'password123'
): Promise<string> {
  // Try to register first
  const registerResponse = await registerUser(email, password);
  
  if (registerResponse.data.token) {
    return registerResponse.data.token;
  }
  
  // If registration fails (user exists), try login
  const loginResponse = await loginUser(email, password);
  
  if (!loginResponse.data.token) {
    throw new Error('Failed to authenticate user');
  }
  
  return loginResponse.data.token;
}

/**
 * Fetch and cache content from TMDB
 */
export async function fetchContent(
  tmdbId: number,
  token: string
): Promise<ApiResponse<{ id: string; tmdb_id: number; title: string }>> {
  return apiRequest(`/api/content/${tmdbId}`, {
    method: 'GET',
    token,
  });
}

/**
 * Fetch episodes for content
 */
export async function fetchEpisodes(
  tmdbId: number,
  token: string,
  season?: number
): Promise<ApiResponse<any[]>> {
  const url = season 
    ? `/api/content/${tmdbId}/episodes?season=${season}`
    : `/api/content/${tmdbId}/episodes`;
  
  return apiRequest(url, {
    method: 'GET',
    token,
  });
}
