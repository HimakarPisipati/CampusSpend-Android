import axios from "axios";

// 1. Create the Axios instance
const API = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "https://campusspend-backend.onrender.com/api",
  timeout: 60000, // 60 seconds timeout for AI tasks
});

// 2. Add the Interceptor
API.interceptors.request.use((req) => {
  const token = localStorage.getItem("token");

  if (token) {
    req.headers.Authorization = `Bearer ${token}`;
  }

  return req;
}, (error) => {
  return Promise.reject(error);
});

export default API;