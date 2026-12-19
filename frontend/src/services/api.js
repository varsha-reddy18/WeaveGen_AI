import axios from 'axios'
import { supabase } from './supabaseClient'

const rawBaseUrl = import.meta.env.VITE_API_URL || 'http://localhost:8000'

const api = axios.create({
  baseURL: rawBaseUrl.replace(/\/+$/, ''),
  timeout: 60000,
})

api.interceptors.request.use(async config => {
  if (supabase) {
    const { data } = await supabase.auth.getSession()
    const token = data?.session?.access_token
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
  }
  return config
})

export default api
