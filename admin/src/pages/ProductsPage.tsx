
import { useEffect, useState } from "react";
import { collection, onSnapshot } from "firebase/firestore";
import { db } from "../config/firebase";
import {
  getProducts,
  createProduct,
  updateProduct,
  deleteProduct,
} from "../services/productService";
import type { Product } from "../types/product.types";
import { getCategories, type Category } from "../services/categoryService";

type ProductFormData = {
  name: string;
  sku: string;
  description: string;
  retailPrice: string;
  wholesalePrice: string;
  imageUrl: string;
  categoryId: string;
  retailStock: string;
};

const initialForm: ProductFormData = {
  name: "",
  sku: "",
  description: "",
  retailPrice: "",
  wholesalePrice: "",
  imageUrl: "",
  categoryId: "",
  retailStock: "0",
};

export function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [formData, setFormData] = useState<ProductFormData>(initialForm);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  const [successMessage, setSuccessMessage] = useState("");
  const [confirmProduct, setConfirmProduct] = useState<Product | null>(null);
  const [processingProductId, setProcessingProductId] = useState<string | null>(
    null
  );

  const loadProducts = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const [data, categoryData] = await Promise.all([getProducts(), getCategories()]);
      setProducts(data);
      setCategories(categoryData.filter((category) => category.status === "active"));
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load products."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadProducts();
  }, [loadProducts]);

  function openAddProduct() {
    setEditingProduct(null);
    setFormData(initialForm);
    setFormError("");
    setSuccessMessage("");
    setShowForm(true);
  }

  function openEditProduct(product: Product) {
    setEditingProduct(product);

    setFormData({
      name: product.name,
      sku: product.sku,
      description: product.description ?? "",
      retailPrice: String(product.retailPrice),
      wholesalePrice: String(product.wholesalePrice),
      imageUrl: product.imageUrl ?? "",
      categoryId: product.categoryId ?? "",
      retailStock: String(product.retailStock ?? 0),
    });

    setFormError("");
    setSuccessMessage("");
    setShowForm(true);
  }

  function handleInputChange(
    event: React.ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >
  ) {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  function closeForm() {
    if (saving) return;

    setShowForm(false);
    setEditingProduct(null);
    setFormData(initialForm);
    setFormError("");
  }

  async function handleSaveProduct(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();
    setFormError("");
    setSuccessMessage("");

    const retailPrice = Number(formData.retailPrice);
    const wholesalePrice = Number(formData.wholesalePrice);
    const retailStock = Number(formData.retailStock);

    if (!formData.name.trim() || !formData.sku.trim()) {
      setFormError("Product name and SKU are required.");
      return;
    }

    if (
      formData.retailPrice.trim() === "" ||
      formData.wholesalePrice.trim() === "" ||
      !Number.isFinite(retailPrice) ||
      !Number.isFinite(wholesalePrice) ||
      retailPrice < 0 ||
      wholesalePrice < 0 ||
      !Number.isInteger(retailStock) || retailStock < 0
    ) {
      setFormError("Please enter valid, non-negative prices.");
      return;
    }

    try {
      setSaving(true);

      const productData = {
        name: formData.name.trim(),
        sku: formData.sku.trim(),
        description: formData.description.trim(),
        retailPrice,
        wholesalePrice,
        imageUrl: formData.imageUrl.trim(),
        categoryId: formData.categoryId,
        retailStock,
      };

      if (editingProduct) {
        // Update product details without changing its status.
        await updateProduct(editingProduct.id, productData);
        setSuccessMessage("Product updated successfully!");
      } else {
        // Every newly created product starts as active.
        await createProduct({
          ...productData,
          status: "active",
        });
        setSuccessMessage("Product created successfully!");
      }

      setShowForm(false);
      setEditingProduct(null);
      setFormData(initialForm);


    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Unable to save product."
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleProductStatusChange() {
    if (!confirmProduct) return;

    const product = confirmProduct;
    const isActive = product.status === "active";

    try {
      setProcessingProductId(product.id);
      setError("");
      setSuccessMessage("");

      if (isActive) {
        await deleteProduct(product.id);
        setSuccessMessage("Product deactivated successfully!");
      } else {
        await updateProduct(product.id, { status: "active" });
        setSuccessMessage("Product reactivated successfully!");
      }

      setConfirmProduct(null);
      await loadProducts();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to update product status."
      );
    } finally {
      setProcessingProductId(null);
    }
  }

  const activeCount = products.filter(
    (product) => product.status === "active"
  ).length;

  const inactiveCount = products.filter(
    (product) => product.status === "inactive"
  ).length;

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Product Management
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Manage your Aqua Flow product catalogue.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => void loadProducts()}
            disabled={loading}
            className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
          >
            {loading ? "Loading..." : "Refresh"}
          </button>

          <button
            onClick={openAddProduct}
            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
          >
            + Add Product
          </button>
        </div>
      </div>

      {/* Success Message */}
      {successMessage && (
        <div className="rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-700">
          {successMessage}
        </div>
      )}

      {/* Error Message */}
      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Product Statistics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-gray-200 bg-white p-5">
          <p className="text-sm text-gray-500">Total Products</p>
          <p className="mt-2 text-2xl font-bold text-gray-900">
            {products.length}
          </p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-5">
          <p className="text-sm text-gray-500">Active Products</p>
          <p className="mt-2 text-2xl font-bold text-green-600">
            {activeCount}
          </p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-5">
          <p className="text-sm text-gray-500">Inactive Products</p>
          <p className="mt-2 text-2xl font-bold text-gray-500">
            {inactiveCount}
          </p>
        </div>
      </div>

      {/* Products Table */}
      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
        <div className="border-b border-gray-200 px-5 py-4">
          <h2 className="font-semibold text-gray-900">All Products</h2>
        </div>

        {loading ? (
          <p className="p-8 text-center text-sm text-gray-500">
            Loading products...
          </p>
        ) : products.length === 0 ? (
          <div className="p-8 text-center">
            <p className="text-sm text-gray-500">
              No products found. Add your first product.
            </p>
            <button
              onClick={openAddProduct}
              className="mt-4 text-sm font-medium text-blue-600 hover:text-blue-700"
            >
              + Add your first product
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-50 text-gray-600">
                <tr>
                  <th className="px-5 py-3 font-medium">Product</th>
                  <th className="px-5 py-3 font-medium">Category</th>
                  <th className="px-5 py-3 font-medium">SKU</th>
                  <th className="px-5 py-3 font-medium">Retail Stock</th>
                  <th className="px-5 py-3 font-medium">Retail Price</th>
                  <th className="px-5 py-3 font-medium">Wholesale Price</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                  <th className="px-5 py-3 font-medium">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-gray-100">
                {products.map((product) => (
                  <tr key={product.id} className="hover:bg-gray-50">
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        {product.imageUrl ? (
                          <img
                            src={product.imageUrl}
                            alt={product.name}
                            className="h-12 w-12 rounded-lg border border-gray-200 object-cover"
                          />
                        ) : (
                          <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-gray-100 text-xs text-gray-400">
                            No image
                          </div>
                        )}

                        <div>
                          <div className="font-medium text-gray-900">
                            {product.name}
                          </div>
                          <div className="mt-1 max-w-xs truncate text-xs text-gray-500">
                            {product.description || "No description"}
                          </div>
                        </div>
                      </div>
                    </td>

                    <td className="px-5 py-4 text-gray-600">{categories.find((category) => category.id === product.categoryId)?.name || "Uncategorised"}</td>
                    <td className="px-5 py-4 text-gray-600">{product.sku}</td>
                    <td className="px-5 py-4 font-semibold text-gray-900">{product.retailStock ?? 0}</td>

                    <td className="px-5 py-4 text-gray-900">
                      ₹{product.retailPrice.toLocaleString("en-IN")}
                    </td>

                    <td className="px-5 py-4 text-gray-900">
                      ₹{product.wholesalePrice.toLocaleString("en-IN")}
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-medium ${
                          product.status === "active"
                            ? "bg-green-100 text-green-700"
                            : "bg-gray-100 text-gray-600"
                        }`}
                      >
                        {product.status}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <button
                          onClick={() => openEditProduct(product)}
                          disabled={processingProductId === product.id}
                          className="font-medium text-blue-600 hover:text-blue-800 disabled:opacity-50"
                        >
                          Edit
                        </button>

                        {product.status === "active" ? (
                          <button
                            onClick={() => setConfirmProduct(product)}
                            disabled={processingProductId === product.id}
                            className="font-medium text-red-600 hover:text-red-800 disabled:opacity-50"
                          >
                            Deactivate
                          </button>
                        ) : (
                          <button
                            onClick={() => setConfirmProduct(product)}
                            disabled={processingProductId === product.id}
                            className="font-medium text-green-600 hover:text-green-800 disabled:opacity-50"
                          >
                            Reactivate
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add / Edit Product Modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-gray-200 px-6 py-4">
              <div>
                <h2 className="text-lg font-bold text-gray-900">
                  {editingProduct ? "Edit Product" : "Add New Product"}
                </h2>
                <p className="mt-1 text-sm text-gray-500">
                  Enter the product details below.
                </p>
              </div>

              <button
                type="button"
                onClick={closeForm}
                disabled={saving}
                className="rounded-lg px-3 py-2 text-gray-500 hover:bg-gray-100 disabled:opacity-50"
                aria-label="Close form"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="space-y-5 p-6">
              {formError && (
                <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                  {formError}
                </div>
              )}

              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                {/* Product Name */}
                <div className="sm:col-span-2">
                  <label className="mb-2 block text-sm font-medium text-gray-700">
                    Product Name *
                  </label>
                  <input
                    type="text"
                    name="name"
                    value={formData.name}
                    onChange={handleInputChange}
                    required
                    maxLength={120}
                    placeholder="Example: Aqua Flow RO Water Purifier"
                    className="w-full rounded-lg border border-gray-300 px-4 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                  />
                </div>

                {/* SKU */}
                <div>
                  <label className="mb-2 block text-sm font-medium text-gray-700">
                    SKU *
                  </label>
                  <input
                    type="text"
                    name="sku"
                    value={formData.sku}
                    onChange={handleInputChange}
                    required
                    maxLength={50}
                    placeholder="AF-RO-001"
                    className="w-full rounded-lg border border-gray-300 px-4 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-gray-700">Category *</label>
                  <select name="categoryId" value={formData.categoryId} onChange={handleInputChange} required className="w-full rounded-lg border border-gray-300 px-4 py-2.5 text-sm outline-none focus:border-cyan-600">
                    <option value="">Select category</option>
                    {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="mb-2 block text-sm font-medium text-gray-700">Retail Stock *</label>
                  <input type="number" name="retailStock" min="0" step="1" value={formData.retailStock} onChange={handleInputChange} required className="w-full rounded-lg border border-gray-300 px-4 py-2.5 text-sm outline-none focus:border-cyan-600" />
                </div>

                {/* Retail Price */}
                <div>
                  <label className="mb-2 block text-sm font-medium text-gray-700">
                    Retail Price (₹) *
                  </label>
                  <input
                    type="number"
                    name="retailPrice"
                    value={formData.retailPrice}
                    onChange={handleInputChange}
                    required
                    min="0"
                    step="0.01"
                    placeholder="15000"
                    className="w-full rounded-lg border border-gray-300 px-4 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                  />
                </div>

                {/* Wholesale Price */}
                <div>
                  <label className="mb-2 block text-sm font-medium text-gray-700">
                    Wholesale Price (₹) *
                  </label>
                  <input
                    type="number"
                    name="wholesalePrice"
                    value={formData.wholesalePrice}
                    onChange={handleInputChange}
                    required
                    min="0"
                    step="0.01"
                    placeholder="12000"
                    className="w-full rounded-lg border border-gray-300 px-4 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                  />
                </div>

                {/* Image URL */}
                <div className="sm:col-span-2">
                  <label className="mb-2 block text-sm font-medium text-gray-700">
                    Product Image URL
                  </label>
                  <input
                    type="url"
                    name="imageUrl"
                    value={formData.imageUrl}
                    onChange={handleInputChange}
                    placeholder="https://example.com/product-image.jpg"
                    className="w-full rounded-lg border border-gray-300 px-4 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                  />
                  <p className="mt-1 text-xs text-gray-400">
                    Optional. Provide a publicly accessible image URL.
                  </p>
                </div>

                {/* Description */}
                <div className="sm:col-span-2">
                  <label className="mb-2 block text-sm font-medium text-gray-700">
                    Product Description
                  </label>
                  <textarea
                    name="description"
                    value={formData.description}
                    onChange={handleInputChange}
                    rows={4}
                    maxLength={2000}
                    placeholder="Describe the product features and specifications..."
                    className="w-full resize-y rounded-lg border border-gray-300 px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                  />
                </div>
              </div>

              {/* Form Actions */}
              <div className="flex justify-end gap-3 border-t border-gray-200 pt-5">
                <button
                  type="button"
                  onClick={closeForm}
                  disabled={saving}
                  className="rounded-lg border border-gray-300 px-5 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {saving
                    ? "Saving..."
                    : editingProduct
                      ? "Update Product"
                      : "Save Product"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Deactivate / Reactivate Confirmation */}
      {confirmProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
            <h2 className="text-lg font-bold text-gray-900">
              {confirmProduct.status === "active"
                ? "Deactivate Product?"
                : "Reactivate Product?"}
            </h2>

            <p className="mt-3 text-sm text-gray-600">
              {confirmProduct.status === "active"
                ? `Are you sure you want to deactivate "${confirmProduct.name}"? It will no longer be available as an active product. Existing order records will be preserved.`
                : `Are you sure you want to reactivate "${confirmProduct.name}"? It will become active again.`}
            </p>

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setConfirmProduct(null)}
                disabled={processingProductId !== null}
                className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={() => void handleProductStatusChange()}
                disabled={processingProductId !== null}
                className={`rounded-lg px-4 py-2 text-sm font-medium text-white disabled:opacity-50 ${
                  confirmProduct.status === "active"
                    ? "bg-red-600 hover:bg-red-700"
                    : "bg-green-600 hover:bg-green-700"
                }`}
              >
                {processingProductId !== null
                  ? "Please wait..."
                  : confirmProduct.status === "active"
                    ? "Yes, Deactivate"
                    : "Yes, Reactivate"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
