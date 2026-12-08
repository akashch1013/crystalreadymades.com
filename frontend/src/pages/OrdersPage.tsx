import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ShoppingBag } from 'lucide-react';
import { useOrders } from '../contexts/OrderContext';
import { Order } from '../types';
import { formatPrice, statusBadgeClass, orderStatusLabel } from '../config';
import { usePrivatePageMeta } from '../hooks/usePageMeta';

const OrdersPage: React.FC = () => {
  const { getOrdersByUser, orders: contextOrders, loading: ordersLoading } = useOrders();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  
  usePrivatePageMeta('My Orders');

  useEffect(() => {
    if (ordersLoading) return;
    setOrders(getOrdersByUser());
    setLoading(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ordersLoading, contextOrders]);
  
  
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };
  
  if (loading) {
    return (
      <div className="page">
        <div className="section">
          <div className="container mx-auto">
            <h1 className="h1 mb-6">My Orders</h1>
            <div className="animate-pulse space-y-4">
              {[1, 2, 3].map(i => (
                <div key={i} className="card p-6">
                  <div className="flex justify-between items-center mb-4">
                    <div className="w-1/3 h-6 bg-surface-muted rounded"></div>
                    <div className="w-1/4 h-6 bg-surface-muted rounded"></div>
                  </div>
                  <div className="w-1/2 h-5 bg-surface-muted rounded mb-4"></div>
                  <div className="w-1/4 h-5 bg-surface-muted rounded"></div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="page">
      <div className="section">
        <div className="container mx-auto">
      <h1 className="h1 mb-6">My Orders</h1>
      
      {orders.length > 0 ? (
        <div className="space-y-6">
          {orders.map(order => (
            <div key={order.id} className="card overflow-hidden">
              <div className="p-6 border-b border-line">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-4">
                  <div>
                    <h2 className="text-lg font-semibold text-text">
                      Order #{String(order.id).slice(-8)}
                    </h2>
                    <p className="text-muted text-sm">
                      Placed on {formatDate(order.createdAt)}
                    </p>
                  </div>
                  <div className="mt-2 sm:mt-0">
                    <span className={statusBadgeClass(order.status)}>
                      {orderStatusLabel(order)}
                    </span>
                  </div>
                </div>
                
                <div className="divider py-4 my-4">
                  <div className="flex items-center justify-between text-sm text-muted mb-2">
                    <span>{order.items.length} {order.items.length === 1 ? 'item' : 'items'}</span>
                    <span>Total: {formatPrice(order.total)}</span>
                  </div>
                  
                  <div className="flex overflow-x-auto py-2 space-x-4">
                    {order.items.slice(0, 4).map(item => (
                      <div key={item.id} className="flex-shrink-0 w-16 h-16 relative">
                        <img
                          src={item.image}
                          alt={item.size ? `${item.name}, size ${item.size}` : item.name}
                          className="w-full h-full object-cover rounded-xl border border-line"
                        />
                        {item.size && (
                          <span
                            className="absolute inset-x-0 bottom-0 truncate rounded-b-xl bg-text/75 px-1 py-0.5 text-center text-[10px] font-medium leading-tight text-white"
                            aria-hidden="true"
                          >
                            {item.size}
                          </span>
                        )}
                        {item.quantity > 1 && (
                          <span className="absolute -top-2 -right-2 bg-text flex h-[18px] min-w-[18px] items-center justify-center rounded-full px-1 text-[10px] font-semibold leading-none tabular-nums text-white ring-2 ring-surface">
                            {item.quantity}
                          </span>
                        )}
                      </div>
                    ))}
                    {order.items.length > 4 && (
                      <div className="flex-shrink-0 w-16 h-16 bg-surface-muted rounded-xl border border-line flex items-center justify-center text-muted text-sm">
                        +{order.items.length - 4} more
                      </div>
                    )}
                  </div>
                </div>
                
                <div className="flex items-center justify-between">
                  <div>
                    {order.status === 'shipped' && order.trackingNumber && (
                      <p className="text-sm text-muted">
                        Tracking: <span className="font-medium">{order.trackingNumber}</span>
                      </p>
                    )}
                  </div>
                  <div>
                    <Link
                      to={`/orders/${order.id}`}
                      className="text-brand hover:text-brand-strong text-sm font-medium"
                    >
                      View Order Details
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-16 bg-surface-muted rounded-2xl border border-line">
          <div className="flex justify-center mb-4">
            <ShoppingBag size={48} className="text-muted" />
          </div>
          <h2 className="h3 mb-2">No orders yet</h2>
          <p className="text-muted mb-6">
            You haven't placed any orders yet. Start shopping to see your orders here.
          </p>
          <Link
            to="/products"
            className="btn btn-primary"
          >
            Start Shopping
          </Link>
        </div>
      )}
        </div>
      </div>
    </div>
  );
};

export default OrdersPage;
