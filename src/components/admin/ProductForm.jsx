"use client";

// ProductForm — used by /admin/products/new and /admin/products/[id]/edit
// isEdit=false → POST /api/products (create)
// isEdit=true  → PUT  /api/products/:id (update)
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Save, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";

const CATEGORIES = [
  { value: "serum",        label: "Серум" },
  { value: "moisturizer",  label: "Чийгшүүлэгч" },
  { value: "cleanser",     label: "Цэвэрлэгч" },
  { value: "toner",        label: "Тонер" },
  { value: "mask",         label: "Маск" },
  { value: "sunscreen",    label: "Нарны хамгаалалт" },
  { value: "eye",          label: "Нүдний тойрог" },
  { value: "lip",          label: "Уруул" },
  { value: "body",         label: "Биеийн арьс" },
  { value: "set",          label: "Иж бүрдэл" },
];

// Нэмэх болон засах хоёр урсгалыг нэг form-оор ажиллуулах компонент.
export default function ProductForm({ product, isEdit }) {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // State uses snake_case to match the DB/API schema
  const [form, setForm] = useState({
    slug:           product?.slug           ?? "",
    brand:          product?.brand          ?? "",
    name:           product?.name           ?? "",
    name_mn:        product?.name_mn        ?? "",
    description:    product?.description    ?? "",
    price:          product?.price          ?? "",
    original_price: product?.original_price ?? "",
    image:          product?.image          ?? "",
    badge:          product?.badge          ?? "",
    rating:         product?.rating         ?? "0",
    category:       product?.category       ?? "",
    category_mn:    product?.category_mn    ?? "",
    in_stock:       product?.in_stock       ?? true,
  });

  function handleChange(e) {
    const { name, value, type, checked } = e.target;
    setForm((prev) => ({ ...prev, [name]: type === "checkbox" ? checked : value }));
  }

  // Auto-generate slug from English name on create
  function handleNameChange(e) {
    const val = e.target.value;
    setForm((prev) => ({
      ...prev,
      name: val,
      slug: isEdit
        ? prev.slug
        : val.toLowerCase().replace(/\s+/g, "-").replace(/[^a-z0-9-]/g, ""),
    }));
  }

  function handleCategoryChange(e) {
    const val = e.target.value;
    const found = CATEGORIES.find((c) => c.value === val);
    setForm((prev) => ({
      ...prev,
      category: val,
      category_mn: prev.category_mn || (found ? found.label : ""),
    }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    setError("");
    setSuccess("");

    const payload = {
      slug:           form.slug.trim(),
      brand:          form.brand.trim(),
      name:           form.name.trim(),
      name_mn:        form.name_mn.trim() || form.name.trim(),
      description:    form.description.trim() || null,
      price:          parseFloat(form.price),
      original_price: form.original_price ? parseFloat(form.original_price) : null,
      image:          form.image.trim() || null,
      badge:          form.badge.trim() || null,
      rating:         parseFloat(form.rating) || 0,
      category:       form.category,
      category_mn:    form.category_mn.trim() || form.category,
      in_stock:       form.in_stock,
    };

    const url    = isEdit ? `/api/products/${product.id}` : "/api/products";
    const method = isEdit ? "PUT" : "POST";

    try {
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();

      if (!res.ok) {
        setError(json.error || "Алдаа гарлаа.");
      } else {
        setSuccess(isEdit ? "Амжилттай шинэчлэгдлээ!" : "Бараа амжилттай нэмэгдлээ!");
        setTimeout(() => router.push("/admin/products"), 900);
      }
    } catch {
      setError("Сервертэй холбогдоход алдаа гарлаа.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Button
          variant="ghost"
          size="icon"
          asChild
          className="h-8 w-8 rounded-lg"
        >
          <Link href="/admin/products">
            <ArrowLeft size={15} />
          </Link>
        </Button>
        <div>
          <h1 className="text-2xl font-semibold text-foreground">
            {isEdit ? "Бараа засах" : "Шинэ бараа нэмэх"}
          </h1>
          <p className="text-sm text-muted-foreground">
            {isEdit ? `#${product?.id} засварлаж байна` : "Шинэ бараа бүртгэх"}
          </p>
        </div>
      </div>

      {/* Feedback banners */}
      {error && (
        <div className="rounded-xl bg-destructive/10 border border-destructive/30 px-4 py-3 text-sm text-destructive">{error}</div>
      )}
      {success && (
        <div className="rounded-xl bg-green-50 border border-green-200 px-4 py-3 text-sm text-green-700">{success}</div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Basic info */}
        <div className="bg-card border border-border rounded-xl p-6 space-y-5">
          <h2 className="text-sm font-semibold text-foreground">Үндсэн мэдээлэл</h2>
          <Separator />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="name">Англи нэр *</Label>
              <Input id="name" name="name" required value={form.name}
                onChange={handleNameChange} placeholder="Advanced Snail Serum" className="rounded-xl" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="name_mn">Монгол нэр</Label>
              <Input id="name_mn" name="name_mn" value={form.name_mn}
                onChange={handleChange} placeholder="Аглар мэлхийн серум" className="rounded-xl" />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="slug">Slug * <span className="text-muted-foreground text-xs">(URL)</span></Label>
              <Input id="slug" name="slug" required value={form.slug}
                onChange={handleChange} placeholder="advanced-snail-serum" className="rounded-xl" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="brand">Брэнд *</Label>
              <Input id="brand" name="brand" required value={form.brand}
                onChange={handleChange} placeholder="COSRX" className="rounded-xl" />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Тайлбар</Label>
            <textarea id="description" name="description" rows={3} value={form.description}
              onChange={handleChange} placeholder="Бүтээгдэхүүний тайлбар..."
              className="w-full rounded-xl border border-input bg-background px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-ring resize-none" />
          </div>

          <div className="space-y-2">
            <Label htmlFor="image">Зургийн URL</Label>
            <Input id="image" name="image" value={form.image}
              onChange={handleChange} placeholder="https://example.com/image.jpg" className="rounded-xl" />
            {form.image && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={form.image} alt="preview" className="mt-2 h-20 w-20 rounded-lg object-cover border border-border" />
            )}
          </div>
        </div>

        {/* Pricing */}
        <div className="bg-card border border-border rounded-xl p-6 space-y-5">
          <h2 className="text-sm font-semibold text-foreground">
            Үнэ ба ангилал
          </h2>
          <Separator />

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label htmlFor="price">Үнэ (₮) *</Label>
              <Input id="price" name="price" type="number" required min="0"
                value={form.price} onChange={handleChange} placeholder="49900" className="rounded-xl" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="original_price">Хуучин үнэ (₮)</Label>
              <Input id="original_price" name="original_price" type="number" min="0"
                value={form.original_price} onChange={handleChange} placeholder="69900" className="rounded-xl" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="category">Ангилал *</Label>
              <select id="category" name="category" required value={form.category}
                onChange={handleCategoryChange}
                className="w-full rounded-xl border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring h-10">
                <option value="">— Сонгох —</option>
                {CATEGORIES.map((c) => (
                  <option key={c.value} value={c.value}>{c.label}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label htmlFor="badge">Шошго</Label>
              <select id="badge" name="badge" value={form.badge} onChange={handleChange}
                className="w-full rounded-xl border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring h-10">
                <option value="">—</option>
                <option value="New">Шинэ</option>
                <option value="Bestseller">Бестселлер</option>
                <option value="Sale">Хямдрал</option>
              </select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="rating">Үнэлгээ (0–5)</Label>
              <Input id="rating" name="rating" type="number" min="0" max="5" step="0.1"
                value={form.rating} onChange={handleChange} className="rounded-xl" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="category_mn">Ангилал (монгол)</Label>
              <Input id="category_mn" name="category_mn" value={form.category_mn}
                onChange={handleChange} placeholder="Серум" className="rounded-xl" />
            </div>
          </div>
        </div>


        {/* Status */}
        <div className="bg-card border border-border rounded-xl p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-foreground">
                Нөөцөд байгаа
              </p>
              <p className="text-xs text-muted-foreground mt-0.5">
                Идэвхгүй болгосон бараа худалдан авах боломжгүй болно
              </p>
            </div>
            <Switch
              id="in_stock"
              checked={form.in_stock}
              onCheckedChange={(v) => setForm((prev) => ({ ...prev, in_stock: v }))}
            />
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center justify-between">
          <Button
            type="button"
            variant="outline"
            asChild
            className="rounded-full"
          >
            <Link href="/admin/products">Болих</Link>
          </Button>
          <Button
            type="submit"
            disabled={saving}
            className="rounded-full px-8 gap-2"
            id="save-product-btn"
          >
            {saving ? (
              <><Loader2 size={14} className="animate-spin" /> Хадгалж байна...</>
            ) : (
              <><Save size={14} /> {isEdit ? "Хадгалах" : "Нэмэх"}</>
            )}
          </Button>
        </div>
      </form>
    </div>
  );
}
