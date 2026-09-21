'use client';

import { useDispatch, useSelector } from 'react-redux';
import { RootState } from '@/store/store';
import { PaystackButton } from 'react-paystack';
import { useState } from 'react';
import { variables } from '@/utils/env';
import toast from 'react-hot-toast';
import {
  CartItem,
  decreaseQuantity,
  increaseQuantity,
  removeFromCart,
  resetCart,
} from '@/store/features/cart';
import { Link, useNavigate } from 'react-router-dom';
import { LogoComponent } from '@/components/logo-componanent';
import { Button } from '@nextui-org/react';
import { getCurrencySymbol, parseToMoney } from '@/utils/helper';
import { Icon } from '@iconify/react/dist/iconify.js';
import { addOrder } from '@/lib/db/orders';

const publicKey = variables.VITE_PAYSTACK_PUBLIC_KEY;

const Checkout = () => {
  const { items } = useSelector((state: RootState) => state.cart);
  const [email, setEmail] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [tel, setTel] = useState('');
  const [city, setCity] = useState('');
  const navigate = useNavigate();

  const dispatch = useDispatch();

  const totalAmount = items.reduce((acc, item) => {
    const finalPrice = item.discount
      ? item.price - item.price * (item.discount / 100)
      : item.price;
    return acc + finalPrice * item.quantity;
  }, 0);

  const paystackProps = {
    currency: 'GHS',
    email,
    amount: totalAmount * 100,
    publicKey,
    text: 'Pay Now',
    onSuccess: async () => {
      dispatch(resetCart());

      toast.success('Payment successful! Your order is placed.', {
        duration: 6000,
      });

      const userInfo = {
        firstName,
        lastName,
        email,
        tel,
        location: city,
        // items: items.map((item: CartItem) => ({
        //   name: item.name,
        //   price: item.price,
        //   quantity: item.quantity,
        //   discount: item.discount,
        //   size: item.selectedSize,
        //   color: item.selectedColor,
        // })),
        subject: 'New Product Order',
        dateTime: new Date().toLocaleString('en-US', {
          year: 'numeric',
          month: 'long',
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hour12: true,
        }),
        total: totalAmount,
      };

      const now = new Date().toISOString();

      const order_info = {
        first_name: firstName,
        last_name: lastName,
        email,
        tel,
        location: city,
        items: items.map((item: CartItem) => ({
          name: item.name,
          price: item.price,
          quantity: item.quantity,
          discount: item.discount,
          size: item.selectedSize,
          color: item.selectedColor,
          image: item.image_url,
        })),
        total: totalAmount,
        created_at: now,
        updated_at: now,
      };

      await fetch(variables.VITE_FORMSPREE, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(userInfo),
      });

      await addOrder(order_info);
    },
    onClose: () =>
      toast.error('Payment was not completed.', {
        duration: 5000,
      }),
  };

  return (
    <div className="min-h-screen px-6 py-12 bg-[rgba(197,195,195,0.165)] text-black">
      {items.length === 0 ? (
        <div className="flex flex-col gap-4 items-center justify-center">
          <LogoComponent />
          <p>You have no products in cart</p>
          <Button onPress={() => navigate('/')}>Go Home</Button>
        </div>
      ) : (
        <div className="max-w-3xl mx-auto bg-white p-8 rounded-xl shadow-lg">
          <h1 className="text-2xl font-bold mb-6 text-primary">Checkout</h1>

          {/* Cart Summary */}
          <div className="space-y-4">
            {items.map((item) => (
              <div
                key={`${item.id}-${item.selectedSize}-${item.selectedColor}`}
                className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3 border-b pb-3"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <button
                    onClick={() =>
                      dispatch(removeFromCart(item.id as string))
                    }
                  >
                    <Icon icon="mdi:bin-outline" className="text-red-400" />
                  </button>
                  <img
                    className="w-14 h-14 rounded object-cover shrink-0"
                    src={item.image_url}
                    alt={item.name}
                  />
                  <div className="min-w-0">
                    <p className="font-semibold capitalize truncate">
                      {item.name}
                    </p>
                    <p className="text-sm text-gray-600">
                      Qty: {item.quantity} | {getCurrencySymbol('GHS')}{' '}
                      {parseToMoney(item.price)}
                    </p>
                    {(item.selectedSize || item.selectedColor) && (
                      <div className="flex flex-wrap items-center gap-2 mt-1">
                        {item.selectedSize && (
                          <span className="text-xs bg-gray-100 text-gray-700 px-2 py-0.5 rounded">
                            Size:{' '}
                            <span className="font-semibold">
                              {item.selectedSize}
                            </span>
                          </span>
                        )}
                        {item.selectedColor && (
                          <span className="text-xs bg-gray-100 text-gray-700 px-2 py-0.5 rounded inline-flex items-center gap-1.5">
                            Color:
                            <span
                              className="w-3 h-3 rounded-full border border-gray-300 inline-block"
                              style={{
                                backgroundColor: item.selectedColor,
                              }}
                              title={item.selectedColor}
                            />
                            <span className="font-semibold capitalize">
                              {item.selectedColor}
                            </span>
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-4">
                  <div className="flex items-center gap-3">
                    <Button
                      isIconOnly
                      size="sm"
                      variant="flat"
                      onPress={() =>
                        dispatch(
                          decreaseQuantity({
                            id: item.id!,
                            selectedSize: item.selectedSize,
                            selectedColor: item.selectedColor,
                          }),
                        )
                      }
                    >
                      <Icon icon="charm:minus" />
                    </Button>
                    <span className="font-medium">{item.quantity}</span>
                    <Button
                      isIconOnly
                      size="sm"
                      variant="flat"
                      onPress={() =>
                        dispatch(
                          increaseQuantity({
                            id: item.id!,
                            selectedSize: item.selectedSize,
                            selectedColor: item.selectedColor,
                          }),
                        )
                      }
                    >
                      <Icon icon="stash:plus-solid" />
                    </Button>
                  </div>

                  <div className="text-sm font-bold text-primary whitespace-nowrap">
                    {getCurrencySymbol('GHS')}{' '}
                    {parseToMoney(
                      item.quantity *
                        (item.discount
                          ? item.price - item.price * (item.discount / 100)
                          : item.price),
                    )}
                  </div>
                </div>
              </div>
            ))}
            <p className="flex items-center justify-center">
              <button
                onClick={() => dispatch(resetCart())}
                className="flex items-center gap-2"
              >
                Clear Cart{' '}
                <Icon icon="mdi:bin-outline" className="text-red-400" />
              </button>
            </p>
          </div>

          {/* Total */}
          <div className="mt-6 text-right font-bold text-lg">
            Total: {getCurrencySymbol('GHS')} {parseToMoney(totalAmount)}
          </div>

          {/* User Details Form */}
          <div className="mt-8 space-y-4">
            <input
              type="text"
              placeholder="First Name"
              className="w-full border px-4 py-2 rounded-lg"
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              required
            />
            <input
              type="text"
              placeholder="Last Name"
              className="w-full border px-4 py-2 rounded-lg"
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              required
            />
            <input
              type="email"
              placeholder="Email"
              className="w-full border px-4 py-2 rounded-lg"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            <input
              type="text"
              placeholder="Phone Number"
              className="w-full border px-4 py-2 rounded-lg"
              value={tel}
              onChange={(e) => setTel(e.target.value)}
            />
            <input
              type="text"
              placeholder="Location"
              className="w-full border px-4 py-2 rounded-lg"
              value={city}
              onChange={(e) => setCity(e.target.value)}
            />
            <PaystackButton
              {...paystackProps}
              disabled={!email || !firstName || !city || !tel}
              className="w-full bg-primary py-2 rounded-lg text-white font-semibold hover:opacity-90 transition disabled:bg-opacity-70"
            />
            <p className="text-xs text-gray-500 mt-2 text-center">
              By clicking pay, you agree to our{' '}
              <Link
                to="/terms-of-service"
                className="underline text-primary hover:text-primary/80"
              >
                Terms of Service
              </Link>{' '}
            </p>{' '}
          </div>
        </div>
      )}
    </div>
  );
};

export default Checkout;
