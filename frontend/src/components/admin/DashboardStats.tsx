import React, { useMemo } from 'react';
import {
  ShoppingBag,
  Users,
  DollarSign,
  ShoppingCart,
} from 'lucide-react';
import { useOrders } from '../../contexts/OrderContext';
import { useProducts } from '../../contexts/ProductContext';
import { formatPrice } from '../../config';

const DashboardStats: React.FC = () => {
  const { orders } = useOrders();
  const { products } = useProducts();

  const stats = useMemo(() => {
    const totalRevenue = orders
      .filter(o => o.status !== 'cancelled')
      .reduce((sum, o) => sum + o.total, 0);

    const totalOrders = orders.length;
    const uniqueCustomers = new Set(orders.map(o => o.userId)).size;
    const iconClass = 'text-brand';

    return [
      {
        id: 1,
        title: 'Total Revenue',
        value: `${formatPrice(totalRevenue)}`,
        note: 'Excluding cancelled orders',
        icon: <DollarSign size={22} className={iconClass} />,
      },
      {
        id: 2,
        title: 'Total Orders',
        value: totalOrders.toString(),
        note: 'All time',
        icon: <ShoppingBag size={22} className={iconClass} />,
      },
      {
        id: 3,
        title: 'Total Customers',
        value: uniqueCustomers.toString(),
        note: 'Customers who have ordered',
        icon: <Users size={22} className={iconClass} />,
      },
      {
        id: 4,
        title: 'Total Products',
        value: products.length.toString(),
        note: 'Live in the catalog',
        icon: <ShoppingCart size={22} className={iconClass} />,
      },
    ];
  }, [orders, products]);

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
      {stats.map(stat => (
        <div key={stat.id} className="card card-hover p-5">
          <div className="mb-4 flex items-center justify-between">
            <div className="text-sm font-medium text-muted">{stat.title}</div>
            <div className="rounded-full bg-surface-muted p-2.5">{stat.icon}</div>
          </div>

          <div className="mb-2 text-2xl font-semibold tracking-tight text-text">{stat.value}</div>

          <div className="text-sm text-muted">{stat.note}</div>
        </div>
      ))}
    </div>
  );
};

export default DashboardStats;
