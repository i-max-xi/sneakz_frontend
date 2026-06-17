'use client';

import { useEffect, useState } from 'react';
import { Image, Spinner, Chip } from '@nextui-org/react';
import { getOrderById, Order, OrderItem } from '@/lib/db/orders';
import { Link, useParams } from 'react-router-dom';
import { Icon } from '@iconify/react';

export default function OrderViewPage() {
  const params = useParams();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);

  const orderId = params.id;

  useEffect(() => {
    const loadOrder = async () => {
      try {
        const data = await getOrderById(orderId as string);
        setOrder(data);
      } catch (err) {
        console.error('Failed to fetch order', err);
      } finally {
        setLoading(false);
      }
    };

    loadOrder();
  }, [orderId]);

  const getItemUnitPrice = (item: OrderItem) =>
    item.discount
      ? item.price - item.price * (item.discount / 100)
      : item.price;

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'delivered':
        return 'success';
      case 'pending':
        return 'warning';
      case 'returned':
        return 'secondary';
      default:
        return 'danger';
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center flex-col gap-3 justify-center bg-gray-50">
        <Spinner size="lg" color="warning" />
        <p className="text-gray-600 font-medium">Loading order details...</p>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50 px-4">
        <div className="bg-white rounded-2xl shadow-lg p-8 text-center max-w-md w-full">
          <div className="w-16 h-16 mx-auto mb-4 bg-red-100 rounded-full flex items-center justify-center">
            <Icon icon="mdi:alert-circle" className="text-red-500 text-3xl" />
          </div>
          <h2 className="text-xl font-bold text-gray-800 mb-2">
            Order Not Found
          </h2>
          <p className="text-gray-500 mb-6">
            The order you're looking for doesn't exist or has been removed.
          </p>
          <Link
            to="/admin?tab=orders"
            className="inline-flex items-center gap-2 bg-yellow-400 text-black font-semibold px-6 py-2.5 rounded-lg hover:bg-yellow-500 transition-colors"
          >
            <Icon icon="mdi:arrow-left" />
            Back to Orders
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-4 md:p-6 lg:p-8">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <Link
              to="/admin?tab=orders"
              className="inline-flex items-center gap-1.5 text-gray-500 hover:text-gray-700 text-sm mb-2 transition-colors"
            >
              <Icon icon="mdi:arrow-left" />
              Back to Orders
            </Link>
            <h1 className="text-2xl md:text-3xl font-bold text-gray-900">
              Order Details
            </h1>
          </div>
          <Chip
            className="capitalize self-start sm:self-auto"
            color={getStatusColor(order.status)}
            size="lg"
            variant="flat"
          >
            {order.status || 'pending'}
          </Chip>
        </div>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Customer Info Card */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5 h-full">
              <h3 className="font-semibold text-gray-800 mb-4 flex items-center gap-2">
                <Icon icon="mdi:account" className="text-yellow-500" />
                Customer Information
              </h3>
              <div className="space-y-4">
                <div>
                  <p className="text-xs text-gray-400 uppercase tracking-wider mb-1">
                    Name
                  </p>
                  <p className="font-medium text-gray-800">
                    {order.first_name} {order.last_name}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-gray-400 uppercase tracking-wider mb-1">
                    Email
                  </p>
                  <p className="text-gray-700 break-all">
                    {order.email || '—'}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-gray-400 uppercase tracking-wider mb-1">
                    Phone
                  </p>
                  <p className="text-gray-700">{order.tel}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-400 uppercase tracking-wider mb-1">
                    Delivery Location
                  </p>
                  <p className="text-gray-700">{order.location || '—'}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Order Timeline Card */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5 h-full">
              <h3 className="font-semibold text-gray-800 mb-4 flex items-center gap-2">
                <Icon icon="mdi:clock-outline" className="text-yellow-500" />
                Order Timeline
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="bg-gray-50 rounded-lg p-4">
                  <p className="text-xs text-gray-400 uppercase tracking-wider mb-1">
                    Order Placed
                  </p>
                  <p className="font-medium text-gray-800">
                    {new Date(order.created_at).toLocaleDateString()}
                  </p>
                  <p className="text-sm text-gray-500">
                    {new Date(order.created_at).toLocaleTimeString()}
                  </p>
                </div>
                <div className="bg-gray-50 rounded-lg p-4">
                  <p className="text-xs text-gray-400 uppercase tracking-wider mb-1">
                    Last Updated
                  </p>
                  <p className="font-medium text-gray-800">
                    {new Date(order.updated_at).toLocaleDateString()}
                  </p>
                  <p className="text-sm text-gray-500">
                    {new Date(order.updated_at).toLocaleTimeString()}
                  </p>
                </div>
                <div className="bg-gray-50 rounded-lg p-4">
                  <p className="text-xs text-gray-400 uppercase tracking-wider mb-1">
                    Delivered At
                  </p>
                  {order.delivered_at ? (
                    <>
                      <p className="font-medium text-gray-800">
                        {new Date(order.delivered_at).toLocaleDateString()}
                      </p>
                      <p className="text-sm text-gray-500">
                        {new Date(order.delivered_at).toLocaleTimeString()}
                      </p>
                    </>
                  ) : (
                    <p className="text-gray-400 italic">Not yet delivered</p>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Items Card */}
        <div className="mt-6">
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
            <div className="p-5 border-b border-gray-100">
              <h3 className="font-semibold text-gray-800 flex items-center gap-2">
                <Icon icon="mdi:package-variant" className="text-yellow-500" />
                Items Ordered ({order.items?.length || 0})
              </h3>
            </div>

            {/* Items List */}
            <div className="divide-y divide-gray-100">
              {order.items?.map((item, i) => (
                <div
                  key={i}
                  className="p-4 md:p-5 flex flex-col sm:flex-row gap-4"
                >
                  {/* Product Image */}
                  <div className="flex-shrink-0">
                    <Image
                      src={item?.image || 'https://placehold.co/400'}
                      alt={item?.name || 'Product Image'}
                      width={100}
                      height={100}
                      className="rounded-lg object-cover w-[80px] h-[80px] sm:w-[100px] sm:h-[100px]"
                    />
                  </div>

                  {/* Product Details */}
                  <div className="flex-1 min-w-0">
                    <h4 className="font-semibold text-gray-900 mb-1 truncate capitalize">
                      {item.name}
                    </h4>
                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-gray-500">
                      <span>Qty: {item.quantity}</span>
                      <span>
                        Unit Price: ₵{getItemUnitPrice(item).toFixed(2)}
                        {item.discount ? (
                          <span className="ml-1 line-through text-gray-400">
                            ₵{item.price.toFixed(2)}
                          </span>
                        ) : null}
                      </span>
                      {item.discount ? (
                        <span className="text-green-600">
                          {item.discount}% off
                        </span>
                      ) : null}
                    </div>
                    {(item.size || item.color) && (
                      <div className="flex flex-wrap items-center gap-4 mt-2">
                        {item.size && (
                          <span className="text-sm text-gray-500">
                            Size:{' '}
                            <span className="font-medium text-gray-700">
                              {item.size}
                            </span>
                          </span>
                        )}
                        {item.color && (
                          <span className="text-sm text-gray-500 flex items-center gap-1.5">
                            Color:
                            <span
                              className="w-4 h-4 rounded-full border border-gray-300 inline-block"
                              style={{ backgroundColor: item.color }}
                              title={item.color}
                            />
                            <span className="font-medium text-gray-700 capitalize">
                              {item.color}
                            </span>
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Subtotal */}
                  <div className="sm:text-right flex-shrink-0">
                    <p className="text-xs text-gray-400 uppercase tracking-wider mb-1">
                      Subtotal
                    </p>
                    <p className="font-bold text-lg text-gray-900">
                      ₵{(getItemUnitPrice(item) * item.quantity).toFixed(2)}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            {/* Order Summary */}
            <div className="bg-gray-50 p-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="text-sm text-gray-500">
                  <span className="font-medium text-gray-700">
                    {order.items?.length || 0}
                  </span>{' '}
                  item(s) in this order
                </div>
                <div className="flex items-baseline gap-2">
                  <span className="text-gray-500">Grand Total:</span>
                  <span className="text-2xl md:text-3xl font-bold text-primary">
                    ₵{order.total.toFixed(2)}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
