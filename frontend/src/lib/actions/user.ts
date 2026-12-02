'use server';

import { error } from 'console';
import { authGet, authPatch, authPost } from '../api';

export const sendVerificationOtp = async (
  verificationType: 'EMAIL' | 'PHONE'
) => {
  const res = await authPost('/auth/send-otp', { verificationType });
  if (res.error) {
    return {
      error: true,
      message: res.message,
      url: '/auth/send-otp'
    };
  }
  return res.data;
};

export const verifyUser = async (
  verificationType: 'EMAIL' | 'PHONE',
  verificationValue: string
) => {
  const res = await authPost('/auth/verify-user', {
    verificationType,
    verificationValue
  });
  if (res.error) {
    return res
  }
  return res.data;
};

export const getCurrentUser = async () => {
  const res = await authGet('/users/me');
  if (res.error) {
  return {
    error: true,
    message: res.message,
    url: '/auth/login'
  };
  }
  return res.data;
};

export const registerUser = async (userData: any) => {
  const res = await authPost('/auth/create-user', userData);
  if (res.error) {
    throw new Error(`Failed to register user: ${res.message}`);
  }
  return res.data;
};
export const changePassword = async (userData: any) => {
  const res = await authPost('/auth/update-password', userData);
  if (res.error) {
    return {
      error: true,
      message: res.message,
      url: '/auth/change-password'
    };
  }
  return res.data;
};

export const completeFirstDemo = async (data: any) => {
  const res = await authPatch('/users/complete-first-demo', data);
  return res.data;
}