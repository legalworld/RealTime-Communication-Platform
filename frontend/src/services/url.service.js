import axios from 'axios';

const apiUrl = `${import.meta.env.VITE_API_URL}/api`;

const getToken = () => localStorage.getItem('auth_token');

const axiosInstance = axios.create({
  baseURL: apiUrl,
  // withCredentials: true, // because we are not using cookies to store token, we comment out this line... when deploying on vercel the cookies should be in localStorage...cause in case of vercel storing in cookies makes some issues...
});

axiosInstance.interceptors.request.use((config) => {
  const token = getToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export default axiosInstance;
