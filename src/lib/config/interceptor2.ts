import axios from 'axios';

const baseURL =
  process.env.NODE_ENV === 'development'
    ? 'http://localhost:3001/api/next'
    : 'https://dms-dev.ramaputrafoods.co.id/api/next/next';

const apiClient2 = axios.create({
  baseURL,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});

export default apiClient2;
