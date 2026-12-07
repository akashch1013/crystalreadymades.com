import React, { createContext, useState, useContext, useEffect } from 'react';
import axios from 'axios';
import { Order, OrderStatus } from '../types';
import { getOrders } from '../data/mockData';
import { useAuth } from './AuthContext';
import { orderLines, useCart } from './CartContext';
import { useNotifications } from './NotificationContext';
import { API_BASE, apiErrorMessage } from '../config';

export interface CreateOrderResult {
  success: boolean;
  orderId?: string;
  /** The order as the server saved it, with the server's totals. */
  order?: Order;
  /** Message from the server when the order was rejected. */
  error?: string;
}

interface OrderContextValue {
  loading: boolean;
  orders: Order[];
  /**
   * Creates the order on the server, which computes all totals itself.
   * Online orders come back status 'pending' / paymentStatus 'pending' until payment is verified.
   */
  createOrder: (paymentMethod: string, addressId: string) => Promise<CreateOrderResult>;
  /** Call after the server verified an online payment: updates the order and notifies the customer. */
  markOrderPaid: (orderId: string) => void;
  refreshOrders: () => Promise<void>;
  cancelOrder: (orderId: string) => Promise<boolean>;
  getOrderById: (orderId: string) => Order | undefined;
  getOrdersByUser: () => Order[];
  updateOrderStatus: (orderId: string, status: OrderStatus) => Promise<boolean>;
  batchUpdateOrderStatus: (orderIds: string[], status: OrderStatus) => Promise<boolean>;
}

const OrderContext = createContext<OrderContextValue>({
  loading: false,
  orders: [],
  createOrder: async () => ({ success: false }),
  markOrderPaid: () => {},
  refreshOrders: async () => {},
  cancelOrder: async () => false,
  getOrderById: () => undefined,
  getOrdersByUser: () => [],
  updateOrderStatus: async () => false,
  batchUpdateOrderStatus: async () => false,
});

const normalizeOrder = (order: any): Order => ({
  id: String(order.id),
  userId: String(order.user_id ?? order.userId ?? ''),
  items: (order.items ?? []).map((item: any) => ({
    ...item,
    price: Number(item.price ?? 0),
    quantity: Number(item.quantity ?? 1),
    size: typeof item.size === 'string' && item.size ? item.size : null,
  })),
  status: order.status ?? 'pending',
  shippingAddress: order.shippingAddressSnapshot ?? order.shipping_address_snapshot ?? order.shippingAddress ?? null,
  paymentMethod: order.payment_method ?? order.paymentMethod ?? 'cod',
  paymentStatus: order.payment_status ?? order.paymentStatus ?? 'pending',
  subtotal: Number(order.subtotal ?? 0),
  tax: Number(order.tax ?? 0),
  shipping: Number(order.shippingCost ?? order.shipping_cost ?? order.shipping ?? 0),
  discount: Number(order.discount ?? 0),
  total: Number(order.total ?? 0),
  trackingNumber: order.tracking_number ?? order.trackingNumber,
  createdAt: order.created_at ?? order.createdAt ?? new Date().toISOString(),
  updatedAt: order.updated_at ?? order.updatedAt ?? new Date().toISOString(),
});

export const useOrders = () => useContext(OrderContext);

export const OrderProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [allOrders, setAllOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const { user, isAdmin, loading: authLoading } = useAuth();
  const { items, couponCode } = useCart();
  const { addNotification } = useNotifications();

  // Load orders from API when user authentication changes
  useEffect(() => {
    const loadOrders = async () => {
      // If user isn't logged in, clear orders
      if (!user) {
        setAllOrders([]);
        // Stay "loading" until auth has finished restoring the session.
        setLoading(authLoading);
        return;
      }
      try {
        setLoading(true);
        const fetchedOrders = await getOrders();
        setAllOrders(fetchedOrders.map(normalizeOrder));
      } catch (error) {
        console.error('Failed to load orders:', error);
        setAllOrders([]);
      } finally {
        setLoading(false);
      }
    };
    loadOrders();
  }, [user?.id, authLoading]);

  const notifyOrderPlaced = (orderId: string) => {
    addNotification({
      userId: String(user?.id ?? ''),
      title: 'Order Placed',
      message: `Your order #${orderId} has been placed and is being processed.`,
      type: 'order',
      read: false,
    });
  };

  const refreshOrders = async () => {
    if (!user) return;
    try {
      const fetchedOrders = await getOrders();
      setAllOrders(fetchedOrders.map(normalizeOrder));
    } catch (error) {
      console.error('Failed to refresh orders:', error);
    }
  };

  const createOrder = async (paymentMethod: string, addressId: string): Promise<CreateOrderResult> => {
    if (!user || items.length === 0) {
      return { success: false };
    }

    try {
      const token = localStorage.getItem('token');
      // Only what the customer chose is sent: the server prices the items, applies the coupon
      // and computes tax, shipping and the total itself.
      const body: Record<string, unknown> = {
        payment_method: paymentMethod,
        address_id: addressId,
        // product_id, quantity and (for products that come in sizes) the chosen size.
        items: orderLines(items),
      };
      if (couponCode) body.coupon_code = couponCode;

      const response = await axios.post(`${API_BASE}/api/orders`, body, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });

      const createdOrder: Order = normalizeOrder(response.data);
      setAllOrders(prev => [createdOrder, ...prev.filter(o => o.id !== createdOrder.id)]);
      // Online orders are not "placed" until the payment is verified (see markOrderPaid).
      if (paymentMethod === 'cod') {
        notifyOrderPlaced(createdOrder.id);
      }

      return { success: true, orderId: createdOrder.id, order: createdOrder };
    } catch (error) {
      console.error('Error creating order:', error);
      return { success: false, error: apiErrorMessage(error, 'Failed to create order. Please try again.') };
    }
  };

  const markOrderPaid = (orderId: string) => {
    setAllOrders(prev =>
      prev.map(order =>
        order.id === orderId
          ? {
              ...order,
              paymentStatus: 'paid',
              status: order.status === 'pending' ? 'processing' : order.status,
              updatedAt: new Date().toISOString(),
            }
          : order
      )
    );
    notifyOrderPlaced(orderId);
    // Pick up the server's view of the order (status, payment status) in the background.
    void refreshOrders();
  };

  // Simulates cancelling an order
  const cancelOrder = async (orderId: string): Promise<boolean> => {
    try {
      // This would be an API call in a real app
      await new Promise(resolve => setTimeout(resolve, 1000));

      const orderToCancel = allOrders.find(order => order.id === orderId);
      
      if (!orderToCancel) {
        return false;
      }

      // Only allow cancellation if order is pending or processing
      if (!['pending', 'processing'].includes(orderToCancel.status)) {
        return false;
      }

      // Check if user is authorized to cancel (user's own order or admin)
      if (String(orderToCancel.userId) !== String(user?.id) && !isAdmin) {
        return false;
      }

      setAllOrders(prev => 
        prev.map(order => 
          order.id === orderId 
            ? { 
                ...order, 
                status: 'cancelled',
                updatedAt: new Date().toISOString()
              } 
            : order
        )
      );
      
      // Add a notification
      addNotification({
        userId: String(user?.id ?? ''),
        title: 'Order Cancelled',
        message: `Your order #${orderId} has been cancelled.`,
        type: 'order',
        read: false,
      });

      return true;
    } catch (error) {
      console.error('Error cancelling order:', error);
      return false;
    }
  };

  const getOrderById = (orderId: string): Order | undefined => {
    const normalizedOrderId = String(orderId);

    // For admin, return any order. For users, only return their own orders
    if (isAdmin) {
      return allOrders.find(order => String(order.id) === normalizedOrderId);
    }

    return allOrders.find(
      order => String(order.id) === normalizedOrderId && String(order.userId) === String(user?.id)
    );
  };

  const getOrdersByUser = (): Order[] => {
    if (!user) return [];

    // For admin, return all orders. For users, only return their own orders
    if (isAdmin) {
      return allOrders;
    }

    return allOrders.filter(order => String(order.userId) === String(user.id));
  };

  // Admin function to update order status
  const updateOrderStatus = async (orderId: string, status: OrderStatus): Promise<boolean> => {
    if (!isAdmin) {
      return false;
    }

    try {
      const apiUrl = API_BASE;
      const token = localStorage.getItem('token');
      
      const response = await axios.patch(
        `${apiUrl}/api/orders/${orderId}/status`,
        { status },
        { headers: token ? { Authorization: `Bearer ${token}` } : {} }
      );

      // If backend call succeeds, update local state
      setAllOrders(prev => 
        prev.map(order => 
          order.id === orderId 
            ? { 
                ...order, 
                status,
                updatedAt: new Date().toISOString(),
                ...(status === 'shipped' ? { 
                  trackingNumber: response.data.tracking_number || `TRK${Math.floor(Math.random() * 90000000) + 10000000}` 
                } : {})
              } 
            : order
        )
      );

      // Find the order to get the user ID
      const updatedOrder = allOrders.find(order => order.id === orderId);
      
      if (updatedOrder) {
        // Add a notification for the user
        const statusMessages: Partial<Record<OrderStatus, string>> = {
          processing: 'is now being processed',
          shipped: 'has been shipped',
          delivered: 'has been delivered',
          cancelled: 'has been cancelled'
        };
        
        const message = statusMessages[status] || 'status has been updated';
        
        addNotification({
          userId: updatedOrder.userId,
          title: 'Order Update',
          message: `Your order #${orderId} ${message}.`,
          type: 'order',
          read: false,
        });
      }

      return true;
    } catch (error) {
      console.error('Error updating order status:', error);
      return false;
    }
  };

  const batchUpdateOrderStatus = async (orderIds: string[], status: OrderStatus): Promise<boolean> => {
    if (!isAdmin || orderIds.length === 0) return false;
    
    try {
      // Run updates in parallel
      const results = await Promise.all(
        orderIds.map(id => updateOrderStatus(id, status))
      );
      
      const successCount = results.filter(r => r).length;
      if (successCount > 0) {
         // Show a combined notification for admin
         addNotification({
          userId: user?.id || '',
          title: 'Batch Update Complete',
          message: `Successfully updated ${successCount} orders to ${status}.`,
          type: 'system',
          read: false,
        });
      }
      return successCount === orderIds.length;
    } catch (error) {
      console.error('Error in batch update:', error);
      return false;
    }
  };

  return (
    <OrderContext.Provider value={{
      loading,
      orders: allOrders,
      createOrder,
      markOrderPaid,
      refreshOrders,
      cancelOrder,
      getOrderById,
      getOrdersByUser,
      updateOrderStatus,
      batchUpdateOrderStatus
    }}>
      {children}
    </OrderContext.Provider>
  );
};
