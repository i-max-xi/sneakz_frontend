/* eslint-disable @typescript-eslint/no-explicit-any */
'use client';

import { useEffect, useState } from 'react';
import {
  Table,
  TableHeader,
  TableColumn,
  TableBody,
  TableRow,
  TableCell,
  Chip,
  Modal,
  ModalContent,
  ModalHeader,
  ModalBody,
  ModalFooter,
  Button,
  Select,
  SelectItem,
  useDisclosure,
  Input,
} from '@nextui-org/react';
import {
  fetchOrders,
  updateOrder,
  addOrder,
  Order,
  OrderItem,
} from '@/lib/db/orders';
import toast from 'react-hot-toast';
import { Icon } from '@iconify/react';
import { useNavigate } from 'react-router-dom';
import { AVAILABLE_COLORS, AVAILABLE_SIZES } from './data/data';

const initialOrderForm = {
  first_name: '',
  last_name: '',
  email: '',
  tel: '',
  location: '',
  items: [] as OrderItem[],
  total: 0,
  status: 'pending' as Order['status'],
};

const initialItemForm: OrderItem = {
  image: '',
  name: '',
  price: 0,
  quantity: 1,
  subtotal: 0,
  size: '',
  color: '',
};

const getItemUnitPrice = (item: OrderItem) =>
  item.discount ? item.price - item.price * (item.discount / 100) : item.price;

const ItemChoices = ({ item }: { item: OrderItem }) => {
  if (!item.size && !item.color && !item.discount) return null;

  return (
    <div className="flex flex-wrap items-center gap-2 mt-1">
      {item.size && (
        <span className="text-xs bg-gray-100 text-gray-700 px-2 py-0.5 rounded">
          Size: <span className="font-medium">{item.size}</span>
        </span>
      )}
      {item.color && (
        <span className="text-xs bg-gray-100 text-gray-700 px-2 py-0.5 rounded inline-flex items-center gap-1.5">
          Color:
          <span
            className="w-3 h-3 rounded-full border border-gray-300 inline-block shrink-0"
            style={{ backgroundColor: item.color }}
            title={item.color}
          />
          <span className="font-medium capitalize">{item.color}</span>
        </span>
      )}
      {item.discount ? (
        <span className="text-xs bg-green-50 text-green-700 px-2 py-0.5 rounded">
          {item.discount}% off
        </span>
      ) : null}
    </div>
  );
};

export default function AdminOrders() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [editingOrder, setEditingOrder] = useState<Order | null>(null);
  const [form, setForm] = useState<Partial<Order>>({});
  const [uploading, setUploading] = useState(false);
  const { isOpen, onOpen, onClose, onOpenChange } = useDisclosure();

  const navigate = useNavigate();

  // Add order modal state
  const {
    isOpen: isAddOpen,
    onOpen: onAddOpen,
    onClose: onAddClose,
    onOpenChange: onAddOpenChange,
  } = useDisclosure();
  const [newOrderForm, setNewOrderForm] = useState(initialOrderForm);
  const [currentItem, setCurrentItem] = useState<OrderItem>(initialItemForm);
  const [addingOrder, setAddingOrder] = useState(false);

  const loadOrders = async () => {
    try {
      const data = await fetchOrders();
      setOrders(data);
    } catch (err) {
      toast.error('Failed to load orders');
    }
  };

  useEffect(() => {
    loadOrders();
  }, []);

  const handleEditClick = (order: Order) => {
    setEditingOrder(order);
    setForm({
      status: order.status,
      delivered_at: order.delivered_at || '',
    });
    onOpen();
  };

  const handleUpdate = async () => {
    if (!editingOrder) return;
    try {
      setUploading(true);
      await updateOrder(editingOrder.id, form);
      toast.success('Order updated');
      setEditingOrder(null);
      setForm({});
      onClose();
      loadOrders();
    } catch (err) {
      toast.error('Update failed');
    } finally {
      setUploading(false);
    }
  };

  // Add item to order
  const handleAddItem = () => {
    if (
      !currentItem.name ||
      currentItem.price <= 0 ||
      currentItem.quantity <= 0
    ) {
      toast.error('Please fill in all item fields');
      return;
    }

    const subtotal = currentItem.price * currentItem.quantity;
    const newItem = { ...currentItem, subtotal };

    setNewOrderForm((prev) => ({
      ...prev,
      items: [...prev.items, newItem],
      total: prev.total + subtotal,
    }));

    setCurrentItem(initialItemForm);
  };

  // Remove item from order
  const handleRemoveItem = (index: number) => {
    setNewOrderForm((prev) => {
      const items = [...prev.items];
      const removed = items.splice(index, 1)[0];
      return {
        ...prev,
        items,
        total: prev.total - removed.subtotal,
      };
    });
  };

  // Submit new order
  const handleAddOrder = async () => {
    if (
      !newOrderForm.first_name ||
      // !newOrderForm.last_name ||
      !newOrderForm.tel
    ) {
      toast.error('Please fill in customer details');
      return;
    }

    if (newOrderForm.items.length === 0) {
      toast.error('Please add at least one item');
      return;
    }

    try {
      setAddingOrder(true);
      await addOrder({
        first_name: newOrderForm.first_name,
        last_name: newOrderForm.last_name,
        email: newOrderForm.email,
        tel: newOrderForm.tel,
        location: newOrderForm.location,
        items: newOrderForm.items,
        total: newOrderForm.total,
      });
      toast.success('Order added successfully');
      setNewOrderForm(initialOrderForm);
      onAddClose();
      loadOrders();
    } catch (err) {
      toast.error('Failed to add order');
    } finally {
      setAddingOrder(false);
    }
  };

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

  // Mobile Card Component
  const OrderCard = ({ order, index }: { order: Order; index: number }) => (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 space-y-3">
      <div className="flex justify-between items-start">
        <div>
          <p className="text-xs text-gray-500">Order #{index + 1}</p>
          <p className="font-semibold text-gray-900">
            {order.first_name} {order.last_name}
          </p>
        </div>
        <Chip
          className="capitalize"
          color={getStatusColor(order.status)}
          size="sm"
        >
          {order.status || 'pending'}
        </Chip>
      </div>

      <div className="grid grid-cols-2 gap-2 text-sm">
        <div className="col-span-2">
          <p className="text-gray-500 text-xs">Email</p>
          <p className="text-gray-800 break-all">{order.email || '—'}</p>
        </div>
        <div>
          <p className="text-gray-500 text-xs">Phone</p>
          <p className="text-gray-800">{order.tel}</p>
        </div>
        <div>
          <p className="text-gray-500 text-xs">Location</p>
          <p className="text-gray-800">{order.location || '—'}</p>
        </div>
      </div>

      <div className="border-t border-gray-100 pt-3">
        <p className="text-gray-500 text-xs mb-2">Products</p>
        <div className="space-y-3">
          {(order.items || []).map((item, i) => {
            const unitPrice = getItemUnitPrice(item);
            const lineTotal = unitPrice * item.quantity;

            return (
              <div key={i} className="flex items-start gap-3 text-sm">
                {item.image ? (
                  <img
                    src={item.image}
                    alt={item.name}
                    className="w-12 h-12 rounded-md object-cover shrink-0 border border-gray-100"
                  />
                ) : null}
                <div className="min-w-0 flex-1">
                  <p className="text-gray-800">
                    {item.name} × {item.quantity}
                  </p>
                  <p className="text-xs text-gray-500">
                    ₵{unitPrice.toFixed(2)} each
                    {item.discount ? (
                      <span className="ml-1 line-through text-gray-400">
                        ₵{item.price.toFixed(2)}
                      </span>
                    ) : null}
                  </p>
                  <ItemChoices item={item} />
                </div>
                <span className="text-gray-700 font-medium shrink-0">
                  ₵{lineTotal.toFixed(2)}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      <div className="flex justify-between items-center border-t border-gray-100 pt-3">
        <div>
          <p className="text-gray-500 text-xs">Total</p>
          <p className="font-bold text-lg text-primary">
            ₵{order.total.toFixed(2)}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => navigate(`/admin/orders/${order.id}`)}
            className="flex items-center gap-1.5 text-primary bg-primary/10 px-3 py-1.5 rounded-lg text-sm font-medium hover:bg-primary/20 transition-colors"
          >
            <Icon icon="material-symbols:visibility" />
            View
          </button>
          <button
            onClick={() => handleEditClick(order)}
            className="flex items-center gap-1.5 text-blue-600 bg-blue-50 px-3 py-1.5 rounded-lg text-sm font-medium hover:bg-blue-100 transition-colors"
          >
            <Icon icon="meteor-icons:pencil" />
            Edit
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2 text-xs text-gray-500 border-t border-gray-100 pt-3">
        <div>
          <p className="font-medium">Order Date</p>
          <p>{new Date(order.created_at).toLocaleString()}</p>
        </div>
        <div>
          <p className="font-medium">Delivered</p>
          <p>
            {order.delivered_at
              ? new Date(order.delivered_at).toLocaleString()
              : '—'}
          </p>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen text-black ">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 mb-4">
        <h2 className="text-xl md:text-2xl font-bold text-gray-900">Orders</h2>
        <Button
          color="primary"
          className="bg-yellow-400 text-black w-full sm:w-auto"
          onPress={onAddOpen}
        >
          <Icon icon="mdi:plus" className="mr-2" /> Add Order
        </Button>
      </div>

      {/* Mobile View - Cards */}
      <div className="block md:hidden space-y-4">
        {orders.length === 0 ? (
          <p className="text-center text-gray-500 py-8">No orders found</p>
        ) : (
          orders.map((order, index) => (
            <OrderCard key={order.id} order={order} index={index} />
          ))
        )}
      </div>

      {/* Desktop View - Table */}
      <div className="hidden md:block overflow-x-auto">
        <Table
          classNames={{
            base: 'bg-white border border-gray-300 text-black rounded-lg',
            tr: 'hover:bg-gray-50 transition-colors border-b',
          }}
          isStriped
          removeWrapper
          aria-label="Order List"
        >
          <TableHeader>
            <TableColumn>No.</TableColumn>
            <TableColumn>ACTIONS</TableColumn>
            <TableColumn>NAME</TableColumn>
            <TableColumn>EMAIL</TableColumn>
            <TableColumn>PHONE</TableColumn>
            <TableColumn>LOCATION</TableColumn>
            {/* <TableColumn>PRODUCTS</TableColumn> */}
            <TableColumn>TOTAL</TableColumn>
            <TableColumn>STATUS</TableColumn>
            <TableColumn>ORDER DATE</TableColumn>
            <TableColumn>DELIVERED AT</TableColumn>
            {/* <TableColumn>UPDATED AT</TableColumn> */}
          </TableHeader>
          <TableBody>
            {orders.map((order, index) => (
              <TableRow key={order.id}>
                <TableCell>{index + 1}</TableCell>
                <TableCell className="flex items-center gap-1 mt-5">
                  <button
                    onClick={() => {
                      navigate(`/admin/orders/${order.id}`);
                    }}
                    className="text-primary-dark p-1 rounded-md ml-1 bg-primary-light"
                  >
                    <Icon icon="material-symbols:visibility" />
                  </button>

                  <button
                    onClick={() => handleEditClick(order)}
                    className="text-blue-500 p-1 rounded-md ml-1 bg-blue-200"
                  >
                    <Icon icon="meteor-icons:pencil" />
                  </button>
                </TableCell>
                <TableCell>
                  {order.first_name} {order.last_name}
                </TableCell>
                <TableCell>{order.email}</TableCell>
                <TableCell>{order.tel}</TableCell>
                <TableCell>{order.location}</TableCell>
                {/* <TableCell>
                  {(order.items || []).map((item, i) => (
                    <div key={i} className="mb-1">
                      <span className="font-semibold">{item.name}</span> ×{' '}
                      {item.quantity}
                    </div>
                  ))}
                </TableCell> */}
                <TableCell>₵{order.total.toFixed(2)}</TableCell>
                <TableCell>
                  <Chip
                    className="capitalize"
                    color={getStatusColor(order.status)}
                    size="sm"
                  >
                    {order.status || 'pending'}
                  </Chip>
                </TableCell>
                <TableCell>
                  {new Date(order.created_at).toLocaleString()}
                </TableCell>
                <TableCell>
                  {order.delivered_at
                    ? new Date(order.delivered_at).toLocaleString()
                    : '—'}
                </TableCell>
                {/* <TableCell>
                  {new Date(order.updated_at).toLocaleString()}
                </TableCell> */}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {/* Edit Order Modal */}
      <Modal
        onClose={() => {
          onClose();
          setEditingOrder(null);
          setForm({});
        }}
        isOpen={isOpen}
        onOpenChange={onOpenChange}
        size="md"
      >
        <ModalContent>
          <ModalHeader>Edit Order Status</ModalHeader>
          <ModalBody>
            <Select
              label="Order Status"
              selectedKeys={form.status ? [form.status] : []}
              onChange={(e) =>
                setForm((prev: any) => ({ ...prev, status: e.target.value }))
              }
              fullWidth
            >
              <SelectItem key="pending" value="pending">
                Pending
              </SelectItem>
              <SelectItem key="delivered" value="delivered">
                Delivered
              </SelectItem>
              <SelectItem key="returned" value="returned">
                Returned
              </SelectItem>
              <SelectItem key="cancelled" value="cancelled">
                Cancelled
              </SelectItem>
            </Select>

            {form.status === 'delivered' && (
              <div className="flex flex-col gap-1">
                <p>Date Delivered</p>
                <input
                  type="datetime-local"
                  className="border border-gray-300 rounded-md p-2 w-full"
                  value={
                    form.delivered_at
                      ? new Date(form.delivered_at).toISOString().slice(0, 16)
                      : ''
                  }
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      delivered_at: new Date(e.target.value).toISOString(),
                    }))
                  }
                />
              </div>
            )}
          </ModalBody>
          <ModalFooter>
            <Button onClick={onClose} variant="light">
              Cancel
            </Button>
            <Button
              color="primary"
              onClick={handleUpdate}
              isLoading={uploading}
              isDisabled={!form.status}
            >
              Save
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>

      {/* Add Order Modal */}
      <Modal
        isOpen={isAddOpen}
        onOpenChange={onAddOpenChange}
        onClose={() => {
          onAddClose();
          setNewOrderForm(initialOrderForm);
          setCurrentItem(initialItemForm);
        }}
        size="2xl"
        scrollBehavior="inside"
      >
        <ModalContent>
          <ModalHeader className="text-yellow-500 font-bold">
            Add New Order
          </ModalHeader>
          <ModalBody className="space-y-4">
            {/* Customer Details */}
            <div className="space-y-3">
              <p className="font-semibold text-gray-700">Customer Details</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Input
                  label="First Name"
                  placeholder="Enter first name"
                  value={newOrderForm.first_name}
                  onChange={(e) =>
                    setNewOrderForm((prev) => ({
                      ...prev,
                      first_name: e.target.value,
                    }))
                  }
                  isRequired
                />
                <Input
                  label="Last Name"
                  placeholder="Enter last name"
                  value={newOrderForm.last_name}
                  onChange={(e) =>
                    setNewOrderForm((prev) => ({
                      ...prev,
                      last_name: e.target.value,
                    }))
                  }
                  // isRequired
                />
                <Input
                  label="Email"
                  placeholder="customer@email.com"
                  type="email"
                  value={newOrderForm.email}
                  onChange={(e) =>
                    setNewOrderForm((prev) => ({
                      ...prev,
                      email: e.target.value,
                    }))
                  }
                />
                <Input
                  label="Phone"
                  placeholder="Enter phone number"
                  value={newOrderForm.tel}
                  onChange={(e) =>
                    setNewOrderForm((prev) => ({
                      ...prev,
                      tel: e.target.value,
                    }))
                  }
                  isRequired
                />
                <Input
                  label="Location"
                  placeholder="Enter delivery location"
                  value={newOrderForm.location}
                  onChange={(e) =>
                    setNewOrderForm((prev) => ({
                      ...prev,
                      location: e.target.value,
                    }))
                  }
                  className="sm:col-span-2"
                />
              </div>
            </div>

            {/* Add Items Section */}
            <div className="space-y-3 border-t pt-4">
              <p className="font-semibold text-gray-700">Order Items</p>
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
                <Input
                  label="Product Name"
                  placeholder="Product name"
                  value={currentItem.name}
                  onChange={(e) =>
                    setCurrentItem((prev) => ({
                      ...prev,
                      name: e.target.value,
                    }))
                  }
                  className="sm:col-span-2"
                />
                <Input
                  label="Price (₵)"
                  placeholder="0.00"
                  type="number"
                  value={currentItem.price ? String(currentItem.price) : ''}
                  onChange={(e) =>
                    setCurrentItem((prev) => ({
                      ...prev,
                      price: parseFloat(e.target.value) || 0,
                    }))
                  }
                />
                <Input
                  label="Qty"
                  placeholder="1"
                  type="number"
                  value={
                    currentItem.quantity ? String(currentItem.quantity) : ''
                  }
                  onChange={(e) =>
                    setCurrentItem((prev) => ({
                      ...prev,
                      quantity: parseInt(e.target.value) || 0,
                    }))
                  }
                />
                <div className="sm:col-span-2">
                  <p className="text-sm text-gray-600 mb-2">Size</p>
                  <div className="flex flex-wrap gap-2 max-h-32 overflow-y-auto">
                    {AVAILABLE_SIZES.map((size) => (
                      <button
                        key={size}
                        type="button"
                        onClick={() =>
                          setCurrentItem((prev) => ({
                            ...prev,
                            size: prev.size === size ? '' : size,
                          }))
                        }
                        className={`px-3 py-1 text-sm rounded border transition ${
                          currentItem.size === size
                            ? 'bg-primary text-white border-primary'
                            : 'bg-gray-50 text-gray-800 border-gray-300'
                        }`}
                      >
                        {size}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="sm:col-span-2">
                  <p className="text-sm text-gray-600 mb-2">Color</p>
                  <div className="flex flex-wrap gap-2">
                    {AVAILABLE_COLORS.map((color) => (
                      <button
                        key={color}
                        type="button"
                        onClick={() =>
                          setCurrentItem((prev) => ({
                            ...prev,
                            color: prev.color === color ? '' : color,
                          }))
                        }
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-sm rounded border transition ${
                          currentItem.color === color
                            ? 'bg-primary text-white border-primary'
                            : 'bg-gray-50 text-gray-800 border-gray-300'
                        }`}
                      >
                        <span
                          className="w-3.5 h-3.5 rounded-full border border-gray-300 shrink-0"
                          style={{ backgroundColor: color }}
                        />
                        {color}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
              <Button
                color="primary"
                variant="flat"
                size="sm"
                onPress={handleAddItem}
                className="w-full sm:w-auto"
              >
                <Icon icon="mdi:plus" /> Add Item
              </Button>

              {/* Items List */}
              {newOrderForm.items.length > 0 && (
                <div className="bg-gray-50 rounded-lg p-3 space-y-2">
                  {newOrderForm.items.map((item, index) => (
                    <div
                      key={index}
                      className="flex justify-between items-center bg-white p-2 rounded-md shadow-sm"
                    >
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-sm">{item.name}</p>
                        <ItemChoices item={item} />
                        <p className="text-xs text-gray-500">
                          ₵{item.price.toFixed(2)} × {item.quantity} ={' '}
                          <span className="font-semibold">
                            ₵{item.subtotal.toFixed(2)}
                          </span>
                        </p>
                      </div>
                      <button
                        onClick={() => handleRemoveItem(index)}
                        className="text-red-500 p-1.5 rounded-md bg-red-100 hover:bg-red-200 transition-colors"
                      >
                        <Icon icon="material-symbols:delete-rounded" />
                      </button>
                    </div>
                  ))}
                  <div className="flex justify-between items-center pt-2 border-t border-gray-200">
                    <span className="font-semibold">Total:</span>
                    <span className="font-bold text-lg text-primary">
                      ₵{newOrderForm.total.toFixed(2)}
                    </span>
                  </div>
                </div>
              )}
            </div>
          </ModalBody>
          <ModalFooter>
            <Button
              variant="light"
              onPress={() => {
                onAddClose();
                setNewOrderForm(initialOrderForm);
                setCurrentItem(initialItemForm);
              }}
            >
              Cancel
            </Button>
            <Button
              color="primary"
              className="bg-yellow-400 text-black"
              onClick={handleAddOrder}
              isLoading={addingOrder}
              isDisabled={
                !newOrderForm.first_name ||
                !newOrderForm.last_name ||
                !newOrderForm.tel ||
                newOrderForm.items.length === 0
              }
            >
              Create Order
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>
    </div>
  );
}
