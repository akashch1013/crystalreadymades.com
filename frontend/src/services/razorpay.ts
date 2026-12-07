import axios from 'axios';
import { API_BASE, apiErrorMessage } from '../config';

const API_BASE_URL = API_BASE;

const getAuthHeaders = (): Record<string, string> => {
  const token = localStorage.getItem('token');
  return token ? { Authorization: `Bearer ${token}` } : {};
};

interface RazorpayOrderResponse {
  order: {
    id: string;
    amount: number;
    currency: string;
  };
  keyId?: string;
}

interface RazorpayOptions {
  key: string;
  amount: number;
  currency: string;
  name: string;
  description: string;
  order_id: string;
  handler: (response: any) => void;
  prefill?: {
    name?: string;
    email?: string;
    contact?: string;
  };
  notes?: Record<string, string>;
  theme?: {
    color: string;
  };
  modal?: {
    ondismiss?: () => void;
  };
}

/**
 * Creates a Razorpay order on the backend.
 * The backend derives the amount from the DB order's server-computed total; we only pass our order_id.
 * Returns { razorpayOrderId, amount } (amount in paise) to pass to the Razorpay SDK unchanged.
 * Throws an Error whose message is safe to show the customer.
 */
export const createRazorpayOrder = async (
  dbOrderId: string
): Promise<{ razorpayOrderId: string; amount: number; keyId?: string }> => {
  try {
    const response = await axios.post<RazorpayOrderResponse>(
      `${API_BASE_URL}/api/payment/create-order`,
      { order_id: dbOrderId },
      { headers: getAuthHeaders() }
    );

    const razorpayOrderId = response.data?.order?.id;
    const amount = response.data?.order?.amount; // amount in paise from Razorpay

    if (!razorpayOrderId) {
      console.error('Invalid Razorpay order response:', response.data);
      throw new Error('Invalid Razorpay order response');
    }

    return { razorpayOrderId, amount, keyId: response.data?.keyId };
  } catch (error) {
    console.error('Failed to create Razorpay order:', error);
    throw new Error(apiErrorMessage(error, 'Could not start the payment. Please try again.'));
  }
};

/**
 * Verifies the Razorpay payment signature on the backend.
 * Also passes our DB order_id so backend can mark it as paid.
 */
export const verifyPayment = async (
  razorpay_payment_id: string,
  razorpay_order_id: string,
  razorpay_signature: string,
  dbOrderId: string
): Promise<{ success: boolean; onHold?: boolean; detail?: string }> => {
  try {
    const response = await axios.post<{ success: boolean; onHold?: boolean; detail?: string }>(
      `${API_BASE_URL}/api/payment/verify-payment`,
      {
        razorpay_payment_id,
        razorpay_order_id,
        razorpay_signature,
        order_id: dbOrderId,
      },
      { headers: getAuthHeaders() }
    );

    return { success: !!response.data.success, onHold: !!response.data.onHold, detail: response.data.detail };
  } catch (error) {
    console.error('Failed to verify Razorpay payment:', error);
    return { success: false };
  }
};

export const initRazorpay = (options: RazorpayOptions): Promise<any> => {
  return new Promise((resolve, reject) => {
    if ((window as any).Razorpay) {
      const razorpay = new (window as any).Razorpay(options);
      return resolve(razorpay);
    }

    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => {
      if ((window as any).Razorpay) {
        const razorpay = new (window as any).Razorpay(options);
        resolve(razorpay);
      } else {
        reject(new Error('Razorpay SDK not loaded properly'));
      }
    };
    script.onerror = () => reject(new Error('Failed to load Razorpay SDK'));
    document.body.appendChild(script);
  });
};
