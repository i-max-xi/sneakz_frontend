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
  Button,
  Modal,
  ModalBody,
  ModalContent,
  ModalHeader,
  ModalFooter,
  Input,
  Textarea,
  Image,
  useDisclosure,
  Select,
  SelectItem,
  Switch,
  Chip,
} from '@nextui-org/react';
import { Icon } from '@iconify/react';
import {
  addProduct,
  deleteProduct,
  fetchAllProducts,
  updateProduct,
} from '@/lib/db/products';
import { supabase } from '@/lib/supabaseClient';
import { Product } from '@/utils/types/product';
import { variables } from '@/utils/env';
import toast from 'react-hot-toast';
import { useCategories } from '@/utils/hooks/categories';
import { getCurrencySymbol, parseToMoney } from '@/utils/helper';
import { AVAILABLE_COLORS, AVAILABLE_SIZES } from './data/data';

export default function AdminProducts() {
  const [products, setProducts] = useState<Product[]>([]);
  const { categories: CATEGORIES } = useCategories();

  const [form, setForm] = useState<
    Partial<Omit<Product, 'id' | 'created_at'>> & {
      image: File | null;
      extra_images: File[];
      sizes?: string[];
      colors?: string[];
    }
  >({
    name: '',
    description: '',
    price: 0,
    image: null,
    discount: 0,
    category: '',
    in_stock: true,
    extra_images: [],
    sizes: [],
    colors: [],
  });

  const [uploading, setUploading] = useState(false);
  const { isOpen, onOpen, onClose, onOpenChange } = useDisclosure();
  const {
    isOpen: isDeleteOpen,
    onOpen: onDeleteOpen,
    onOpenChange: onDeleteOpenChange,
    onClose: onDeleteClose,
  } = useDisclosure();
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [productToDelete, setProductToDelete] = useState<Product | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const handleChange = (e: any) => {
    const { name, value } = e.target;
    setForm({
      ...form,
      [name]:
        name === 'price' || name === 'discount' ? parseFloat(value) : value,
    });
  };

  const handleImageChange = (e: any) => {
    console.log('files', e.target.files);
    setForm({ ...form, image: e.target.files[0] });
  };

  const handleUpload = async () => {
    if (!form.image) {
      toast.error('No image selected.');
      return null;
    }

    setUploading(true);
    const fileName = `${Date.now()}_${form.image.name}`;

    const { data, error } = await supabase.storage
      .from('products')
      .upload(`images/${fileName}`, form.image, { upsert: true });

    setUploading(false);

    if (error) {
      console.error('Upload error:', error.message);
      toast.error('Image upload failed. Check console for details.');
      return null;
    }

    return `${variables.VITE_SUPABASE_URL}/storage/v1/object/public/products/${data?.path}`;
  };

  const uploadMultipleImages = async () => {
    const urls: string[] = [];

    for (const img of form.extra_images || []) {
      const fileName = `${Date.now()}_${img.name}`;
      const { data, error } = await supabase.storage
        .from('products')
        .upload(`extras/${fileName}`, img, { upsert: true });

      if (error) {
        toast.error(`Failed to upload ${img.name}`);
        continue;
      }

      urls.push(
        `${variables.VITE_SUPABASE_URL}/storage/v1/object/public/products/${data.path}`,
      );
    }

    return urls;
  };

  const handleSubmit = async () => {
    let image_url = editingProduct?.image_url as string;

    if (form.image) {
      const uploaded = await handleUpload();
      if (!uploaded) return toast.error('Image upload failed.');
      image_url = uploaded;
    }

    const extra_image_urls = await uploadMultipleImages();

    const payload: Product = {
      name: form.name!,
      description: form.description!,
      price: form.price!,
      image_url,
      discount: form.discount || 0,
      category: form.category || '',
      in_stock: form.in_stock !== false,
      extra_image_urls, // optional
      sizes: form.sizes || [],
      colors: form.colors || [],
    };

    if (editingProduct) {
      await updateProduct(editingProduct?.id as string, payload);
      toast.success('Product updated!');
    } else {
      await addProduct(payload);
      toast.success('Product added!');
    }

    onClose();
    setEditingProduct(null);
    setForm({
      name: '',
      description: '',
      price: 0,
      image: null,
      discount: 0,
      category: '',
      in_stock: true,
      extra_images: [],
      colors: [],
      sizes: [],
    });
    fetchAllProducts().then(setProducts);
  };

  const handleEditProduct = (p: Product) => {
    setEditingProduct(p);
    setForm({
      name: p.name,
      description: p.description,
      price: p.price,
      image: null,
      image_url: p.image_url,
      discount: p.discount,
      category: p.category,
      in_stock: p.in_stock,
      sizes: p.sizes || [],
      extra_images: [],
      colors: p.colors || [],
    });
    onOpen();
  };

  const handleDeleteProduct = (p: Product) => {
    setProductToDelete(p);
    onDeleteOpen();
  };

  useEffect(() => {
    fetchAllProducts().then(setProducts);
  }, []);

  // Mobile Product Card Component
  const ProductCard = ({ product }: { product: Product }) => (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
      {/* Image Header */}
      <div className="relative">
        <Image
          src={product.image_url}
          alt={product.name}
          className="w-full h-40 object-cover cursor-pointer"
          onClick={() => setPreviewUrl(product.image_url)}
        />
        {(product.discount || 0) > 0 && (
          <div className="absolute top-2 left-2">
            <Chip size="sm" color="danger" variant="flat">
              {product.discount}% OFF
            </Chip>
          </div>
        )}
        <div className="absolute top-2 right-2">
          <Chip
            size="sm"
            color={product.in_stock ? 'success' : 'danger'}
            variant="flat"
          >
            {product.in_stock ? 'In Stock' : 'Out of Stock'}
          </Chip>
        </div>
      </div>

      {/* Content */}
      <div className="p-4 space-y-3">
        <div>
          <h3 className="font-semibold text-gray-900 line-clamp-1">
            {product.name}
          </h3>
          <p className="text-xs text-gray-500 capitalize">
            {product.category || 'Uncategorized'}
          </p>
        </div>

        <div className="flex items-center justify-between">
          <p className="text-lg font-bold text-primary">
            {getCurrencySymbol('GHS')} {parseToMoney(product.price)}
          </p>
          <Switch
            size="sm"
            isSelected={product.in_stock}
            onValueChange={async (checked) => {
              await updateProduct(product.id as string, {
                ...product,
                in_stock: checked,
              });
              toast.success('Stock status updated');
              const updated = await fetchAllProducts();
              setProducts(updated);
            }}
            color={product.in_stock ? 'success' : 'danger'}
          />
        </div>

        {/* Colors & Sizes */}
        <div className="flex flex-wrap gap-2">
          {(product.colors || []).slice(0, 5).map((color, i) => (
            <div
              key={i}
              className="w-5 h-5 rounded-full border border-gray-300 shadow-sm"
              style={{ backgroundColor: color.toLowerCase() }}
              title={color}
            />
          ))}
          {(product.colors || []).length > 5 && (
            <span className="text-xs text-gray-400">
              +{(product.colors || []).length - 5}
            </span>
          )}
        </div>

        {product.sizes && product.sizes.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {product.sizes.slice(0, 4).map((size, i) => (
              <span
                key={i}
                className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded"
              >
                {size}
              </span>
            ))}
            {product.sizes.length > 4 && (
              <span className="text-xs text-gray-400">
                +{product.sizes.length - 4}
              </span>
            )}
          </div>
        )}

        {/* Extra Images Preview */}
        {product.extra_image_urls && product.extra_image_urls.length > 0 && (
          <div className="flex gap-1.5 pt-2 border-t border-gray-100">
            {product.extra_image_urls.slice(0, 4).map((url, i) => (
              <Image
                key={i}
                src={url}
                width={40}
                height={40}
                onClick={() => setPreviewUrl(url)}
                className="rounded border border-gray-200 cursor-pointer object-cover"
                alt={`extra-${i}`}
              />
            ))}
            {product.extra_image_urls.length > 4 && (
              <div className="w-10 h-10 rounded border border-gray-200 flex items-center justify-center text-xs text-gray-400">
                +{product.extra_image_urls.length - 4}
              </div>
            )}
          </div>
        )}

        {/* Actions */}
        <div className="flex gap-2 pt-2 border-t border-gray-100">
          <button
            onClick={() => handleEditProduct(product)}
            className="flex-1 flex items-center justify-center gap-1.5 text-blue-600 bg-blue-50 py-2 rounded-lg text-sm font-medium hover:bg-blue-100 transition-colors"
          >
            <Icon icon="meteor-icons:pencil" />
            Edit
          </button>
          <button
            onClick={() => handleDeleteProduct(product)}
            className="flex-1 flex items-center justify-center gap-1.5 text-red-600 bg-red-50 py-2 rounded-lg text-sm font-medium hover:bg-red-100 transition-colors"
          >
            <Icon icon="material-symbols:delete-rounded" />
            Delete
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen text-black">
      <div className="mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
          <h2 className="text-xl md:text-2xl font-bold text-gray-900">
            Product Inventory
          </h2>
          <Button
            color="primary"
            className="bg-yellow-400 text-black w-full sm:w-auto"
            onPress={onOpen}
          >
            <Icon icon="mdi:plus" className="mr-2" /> Add Product
          </Button>
        </div>

        {/* Mobile View - Cards Grid */}
        <div className="block lg:hidden">
          {products.length === 0 ? (
            <p className="text-center text-gray-500 py-8">No products found</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {products.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          )}
        </div>

        {/* Desktop View - Table */}
        <div className="hidden lg:block w-full overflow-x-auto bg-white rounded-lg">
          <Table
            classNames={{
              base: 'bg-white border border-gray-300 text-black rounded-lg',
              tr: 'hover:bg-gray-50 transition-colors border-b',
            }}
            isStriped
            removeWrapper
            aria-label="Product List"
          >
            <TableHeader>
              <TableColumn>ACTIONS</TableColumn>
              <TableColumn>STOCK</TableColumn>
              <TableColumn>IMAGE</TableColumn>
              <TableColumn>EXTRA IMAGES</TableColumn>
              <TableColumn>NAME</TableColumn>
              <TableColumn>PRICE</TableColumn>
              <TableColumn>DISCOUNT</TableColumn>
              <TableColumn>CATEGORY</TableColumn>
              <TableColumn>COLORS</TableColumn>
              <TableColumn>SIZES</TableColumn>
            </TableHeader>
            <TableBody>
              {products.map((p) => (
                <TableRow key={p.id}>
                  <TableCell className="flex gap-2 items-center">
                    <button
                      onClick={() => handleEditProduct(p)}
                      className="text-blue-500 p-1 rounded-md ml-1 bg-blue-200"
                    >
                      <Icon icon="meteor-icons:pencil" />
                    </button>

                    <button
                      onClick={() => handleDeleteProduct(p)}
                      className="text-red-500 p-1 rounded-md ml-1 bg-red-200"
                    >
                      <Icon icon="material-symbols:delete-rounded" />
                    </button>
                  </TableCell>
                  <TableCell>
                    <Switch
                      size="sm"
                      isSelected={p.in_stock}
                      onValueChange={async (checked) => {
                        await updateProduct(p.id as string, {
                          ...p,
                          in_stock: checked,
                        });
                        toast.success('Stock status updated');
                        const updated = await fetchAllProducts();
                        setProducts(updated);
                      }}
                      color={p.in_stock ? 'success' : 'danger'}
                      classNames={{
                        base: 'text-xs font-semibold flex flex-col md:flex-row',
                        thumb: 'bg-white',
                      }}
                    >
                      <span className="text-xs">
                        {p.in_stock ? 'In Stock' : 'Out of Stock'}
                      </span>
                    </Switch>
                  </TableCell>

                  <TableCell>
                    <Image
                      src={p.image_url}
                      alt={p.name}
                      width={60}
                      className="rounded-lg cursor-pointer"
                      onClick={() => setPreviewUrl(p.image_url)}
                    />
                  </TableCell>
                  <TableCell>
                    <div className="flex gap-2 flex-wrap">
                      {p.extra_image_urls?.slice(0, 3).map((url, i) => (
                        <Image
                          key={i}
                          src={url}
                          width={40}
                          height={40}
                          onClick={() => setPreviewUrl(url)}
                          className="rounded border border-gray-300 cursor-pointer"
                          alt={`extra-${i}`}
                        />
                      ))}
                      {(p.extra_image_urls?.length || 0) > 3 && (
                        <div className="w-10 h-10 rounded border border-gray-300 flex items-center justify-center text-xs text-gray-400">
                          +{(p.extra_image_urls?.length || 0) - 3}
                        </div>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>{p.name}</TableCell>
                  <TableCell>
                    {getCurrencySymbol('GHS')} {parseToMoney(p.price)}
                  </TableCell>
                  <TableCell>{p.discount ? `${p.discount}%` : '-'}</TableCell>
                  <TableCell>{p.category || '-'}</TableCell>
                  <TableCell>
                    <div className="flex gap-1 flex-wrap">
                      {(p.colors || []).slice(0, 4).map((color, i) => (
                        <div
                          key={i}
                          className="w-5 h-5 rounded-full border border-gray-300"
                          style={{ backgroundColor: color.toLowerCase() }}
                          title={color}
                        />
                      ))}
                      {(p.colors || []).length > 4 && (
                        <span className="text-xs text-gray-400">
                          +{(p.colors || []).length - 4}
                        </span>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex gap-1 flex-wrap">
                      {p.sizes?.slice(0, 3).join(', ') || '-'}
                      {(p.sizes?.length || 0) > 3 && (
                        <span className="text-xs text-gray-400">
                          +{(p.sizes?.length || 0) - 3}
                        </span>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>

        {/* Add/Edit Modal */}
        <Modal
          onClose={() => {
            onClose();
            setEditingProduct(null);
          }}
          isOpen={isOpen}
          onOpenChange={onOpenChange}
          size="2xl"
          scrollBehavior="inside"
        >
          <ModalContent>
            {(onClose) => (
              <>
                <ModalHeader className="text-yellow-400 font-bold">
                  {editingProduct ? 'Edit Product' : 'Add New Product'}
                </ModalHeader>

                <ModalBody className="space-y-4">
                  {/* Basic Info */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <Input
                      name="name"
                      label="Product Name"
                      value={form.name}
                      onChange={handleChange}
                      className="sm:col-span-2"
                    />
                    <Input
                      name="price"
                      label={`Price ${getCurrencySymbol('GHS')}`}
                      type="number"
                      value={String(form.price)}
                      onChange={handleChange}
                    />
                    <Input
                      name="discount"
                      label="Discount (%)"
                      type="number"
                      value={String(form.discount)}
                      onChange={handleChange}
                    />
                    <Select
                      label="Category"
                      selectedKeys={[form.category || '']}
                      onSelectionChange={(keys) =>
                        setForm({
                          ...form,
                          category: Array.from(keys)[0] as string,
                        })
                      }
                      className="sm:col-span-2"
                    >
                      {CATEGORIES.map((cat) => (
                        <SelectItem key={cat.value} value={cat.value}>
                          {cat.label}
                        </SelectItem>
                      ))}
                    </Select>
                  </div>

                  {/* Images Section */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="flex flex-col gap-2">
                      <p className="text-sm font-medium">Main Image</p>
                      <input
                        key={
                          isOpen
                            ? 'main-image-native-open'
                            : 'main-image-native-closed'
                        }
                        type="file"
                        accept=".webp,image/webp"
                        onChange={handleImageChange}
                        className="border rounded p-2 text-sm w-full"
                      />

                      {(form.image || editingProduct?.image_url) && (
                        <div className="flex items-center gap-4">
                          <Image
                            src={
                              form.image
                                ? URL.createObjectURL(form.image)
                                : editingProduct?.image_url
                            }
                            width={100}
                            className="border border-yellow-400 rounded-lg"
                          />
                          {form.image && (
                            <button
                              className="text-red-500 p-1 rounded-md bg-red-200 flex justify-center items-center hover:text-red-700"
                              onClick={() => setForm({ ...form, image: null })}
                            >
                              <Icon icon="material-symbols:delete-rounded" />
                            </button>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="flex flex-col gap-2">
                      <p className="text-sm font-medium">Extra Images</p>
                      <input
                        key={isOpen ? 'extra-image-open' : 'extra-image-closed'}
                        type="file"
                        multiple
                        accept=".webp,image/webp"
                        onChange={(e) =>
                          setForm({
                            ...form,
                            extra_images: Array.from(e.target.files || []),
                          })
                        }
                        className="border rounded p-2 text-sm w-full"
                      />

                      {form?.extra_images?.length > 0 && (
                        <div className="flex gap-2 flex-wrap">
                          {form.extra_images.map((file, i) => (
                            <Image
                              key={i}
                              src={URL.createObjectURL(file)}
                              width={60}
                              height={60}
                              className="border border-yellow-400 rounded-lg object-cover"
                            />
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Colors & Sizes */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <Select
                      label="Colors"
                      selectionMode="multiple"
                      selectedKeys={new Set(form.colors)}
                      onSelectionChange={(keys) =>
                        setForm({
                          ...form,
                          colors: Array.from(keys) as string[],
                        })
                      }
                    >
                      {AVAILABLE_COLORS.map((color) => (
                        <SelectItem key={color} value={color}>
                          {color}
                        </SelectItem>
                      ))}
                    </Select>

                    <Select
                      label="Sizes"
                      selectionMode="multiple"
                      selectedKeys={new Set(form.sizes)}
                      onSelectionChange={(keys) =>
                        setForm({
                          ...form,
                          sizes: Array.from(keys) as string[],
                        })
                      }
                    >
                      {AVAILABLE_SIZES.map((size) => (
                        <SelectItem key={size} value={size}>
                          {size}
                        </SelectItem>
                      ))}
                    </Select>
                  </div>

                  {/* Description */}
                  <Textarea
                    name="description"
                    label="Description"
                    value={form.description}
                    onChange={handleChange}
                  />
                </ModalBody>
                <ModalFooter className="flex flex-col-reverse sm:flex-row gap-2">
                  <Button
                    variant="light"
                    onPress={onClose}
                    className="w-full sm:w-auto"
                  >
                    Cancel
                  </Button>
                  <Button
                    color="primary"
                    isLoading={uploading}
                    onClick={handleSubmit}
                    className="bg-yellow-400 text-black w-full sm:w-auto"
                  >
                    {editingProduct ? 'Save Changes' : 'Add Product'}
                  </Button>
                </ModalFooter>
              </>
            )}
          </ModalContent>
        </Modal>

        {/* Delete Modal */}
        <Modal isOpen={isDeleteOpen} onOpenChange={onDeleteOpenChange}>
          <ModalContent>
            <ModalHeader className="text-red-500 font-bold">
              Confirm Delete
            </ModalHeader>
            <ModalBody>
              <p>
                Are you sure you want to delete{' '}
                <strong>{productToDelete?.name}</strong>?
              </p>
            </ModalBody>
            <ModalFooter className="flex flex-col-reverse sm:flex-row gap-2">
              <Button
                variant="light"
                onPress={onDeleteClose}
                className="w-full sm:w-auto"
              >
                Cancel
              </Button>
              <Button
                color="danger"
                className="w-full sm:w-auto"
                onClick={async () => {
                  if (productToDelete) {
                    await deleteProduct(productToDelete?.id as string);
                    toast.success('Product deleted!');
                    setProductToDelete(null);
                    fetchAllProducts().then(setProducts);
                    onDeleteClose();
                  }
                }}
              >
                Yes, Delete
              </Button>
            </ModalFooter>
          </ModalContent>
        </Modal>
      </div>

      {/* Image Preview Overlay */}
      {previewUrl && (
        <div
          className="fixed inset-0 bg-black bg-opacity-80 z-50 flex items-center justify-center p-4"
          onClick={() => setPreviewUrl(null)}
        >
          <img
            src={previewUrl}
            alt="Full Preview"
            className="max-h-[90vh] max-w-full rounded-lg object-contain"
          />
          <button
            className="absolute top-4 right-4 text-white bg-black/50 p-2 rounded-full hover:bg-black/70 transition-colors"
            onClick={() => setPreviewUrl(null)}
          >
            <Icon icon="mdi:close" className="text-2xl" />
          </button>
        </div>
      )}
    </div>
  );
}
