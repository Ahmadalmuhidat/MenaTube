import axios, { AxiosError, InternalAxiosRequestConfig, AxiosResponse } from "axios";

// Create instance
const apiClient = axios.create({
  baseURL: import.meta.env.VITE_BACKEND_URL ?? '/api',
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 15000, // 15 seconds timeout
});

// Simple retry helper
const MAX_RETRIES = 2;
interface CustomConfig extends InternalAxiosRequestConfig {
  _retryCount?: number;
}

// Request Interceptor
apiClient.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    return config;
  },
  (error: AxiosError) => {
    return Promise.reject(error);
  }
);

// Response Interceptor
apiClient.interceptors.response.use(
  (response: AxiosResponse) => {
    return response;
  },
  async (error: AxiosError) => {
    const config = error.config as CustomConfig;

    if (
      config &&
      (!error.response || error.response.status >= 500) &&
      (config._retryCount ?? 0) < MAX_RETRIES &&
      !axios.isCancel(error)
    ) {
      config._retryCount = (config._retryCount ?? 0) + 1;
      const delay = Math.pow(2, config._retryCount) * 1000;
      await new Promise((resolve) => setTimeout(resolve, delay));
      return apiClient(config);
    }

    if (error.response) {
      console.error(`API Error [${error.response.status}]:`, error.response.data);
    } else if (error.request) {
      console.error("API Error: No response received from server", error.request);
    } else {
      console.error("API Request Setup Error:", error.message);
    }

    return Promise.reject(error);
  }
);

export default apiClient;
