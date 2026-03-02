import axios from 'axios';
import { supabase } from './supabase';

const API_URL = process.env.REACT_APP_API_URL || '/api';

// Utiliser axios avec interceptor pour Supabase token
const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Intercepteur pour ajouter le token Supabase depuis le bon client
api.interceptors.request.use(
  async (config) => {
    // S'assurer que config.headers existe
    if (!config.headers) {
      config.headers = {};
    }
    
    // Ne pas écraser un Authorization existant
    if (!config.headers.Authorization) {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (session?.access_token) {
          config.headers.Authorization = `Bearer ${session.access_token}`;
        }
      } catch (error) {
        console.error('Error getting session in interceptor:', error);
      }
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Créer une demande d'audience (Public - pas d'auth)
export const createAudienceRequest = async (requestData) => {
  // Utiliser l'URL de base de la fenêtre courante pour que ça fonctionne en dev et prod
  const baseUrl = typeof window !== 'undefined' ? window.location.origin : '';
  const response = await axios.post(`${baseUrl}/api/audiences`, {
    action: 'create',
    ...requestData
  });
  return response.data;
};

// Récupérer la liste des audiences
export const getAudiences = async (filters = {}, supabaseClient = null) => {
  const params = new URLSearchParams();
  if (filters.status) params.append('status', filters.status);
  if (filters.service_id) params.append('service_id', filters.service_id);
  if (filters.date) params.append('date', filters.date);

  // Toujours essayer de récupérer le token, soit depuis supabaseClient soit depuis le client par défaut
  const config = {};
  const clientToUse = supabaseClient || supabase;
  
  try {
    const { data: { session } } = await clientToUse.auth.getSession();
    if (session?.access_token) {
      config.headers = { Authorization: `Bearer ${session.access_token}` };
    }
  } catch (error) {
    console.error('Error getting session for getAudiences:', error);
    // Si l'intercepteur fonctionne, ça devrait quand même marcher
  }

  const response = await api.get(`/audiences?${params.toString()}`, config);
  return response.data;
};

// Valider et programmer une demande
export const validateAudience = async (id, scheduled_date, scheduled_time, notes, supabaseClient = null) => {
  const config = {};
  if (supabaseClient) {
    const { data: { session } } = await supabaseClient.auth.getSession();
    if (session?.access_token) {
      config.headers = { Authorization: `Bearer ${session.access_token}` };
    }
  }

  const response = await api.post('/audiences', {
    action: 'validate',
    id,
    scheduled_date,
    scheduled_time,
    notes
  }, config);
  return response.data;
};

// Décliner une demande
export const declineAudience = async (id, reason, supabaseClient = null) => {
  const config = {};
  if (supabaseClient) {
    const { data: { session } } = await supabaseClient.auth.getSession();
    if (session?.access_token) {
      config.headers = { Authorization: `Bearer ${session.access_token}` };
    }
  }

  const response = await api.post('/audiences', {
    action: 'decline',
    id,
    reason
  }, config);
  return response.data;
};

// Marquer le check-in
export const checkInAudience = async (id, method = 'manual', supabaseClient = null) => {
  const config = {};
  if (supabaseClient) {
    const { data: { session } } = await supabaseClient.auth.getSession();
    if (session?.access_token) {
      config.headers = { Authorization: `Bearer ${session.access_token}` };
    }
  }

  const response = await api.post('/audiences', {
    action: 'checkin',
    id,
    method
  }, config);
  return response.data;
};

// Vérifier via QR code
export const verifyQRCode = async (qrCodeData) => {
  const baseUrl = typeof window !== 'undefined' ? window.location.origin : '';
  const response = await axios.post(`${baseUrl}/api/audiences?data=${encodeURIComponent(qrCodeData)}`, {
    action: 'verify-qr'
  });
  return response.data;
};

// Récupérer le QR code image
export const getQRCodeImage = (requestId) => {
  const baseUrl = typeof window !== 'undefined' ? window.location.origin : '';
  return `${baseUrl}/api/audiences/qrcode/${requestId}`;
};

// Supprimer une audience
export const deleteAudience = async (id, supabaseClient = null) => {
  const config = {};
  if (supabaseClient) {
    const { data: { session } } = await supabaseClient.auth.getSession();
    if (session?.access_token) {
      config.headers = { Authorization: `Bearer ${session.access_token}` };
    }
  }

  const response = await api.post('/audiences', {
    action: 'delete',
    id
  }, config);
  return response.data;
};

// Vérifier une audience par code
export const verifyAudienceByCode = async (code, supabaseClient = null) => {
  const config = {};
  if (supabaseClient) {
    const { data: { session } } = await supabaseClient.auth.getSession();
    if (session?.access_token) {
      config.headers = { Authorization: `Bearer ${session.access_token}` };
    }
  }

  const response = await api.post('/audiences', {
    action: 'verify-code',
    code
  }, config);
  return response.data;
};

