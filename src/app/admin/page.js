"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Package, ShoppingCart, Star, Users,
  TrendingUp, ArrowUpRight, ArrowDownRight, Loader2,
} from "lucide-react";
import { PRODUCTS } from "@/lib/products";

const STATUS_COLORS = {
  delivered:  "bg-green-100 text-green-700",
  shipped:    "bg-blue-100 text-blue-700",
  processing: "bg-yellow-100 text-yellow-700",
  pending:    "bg-orange-100 text-orange-700",
  cancelled:  "bg-red-100 text-red-700",
};
const STATUS_MN = {
  delivered:  "Хүргэсэн",
  shipped:    "Хүргэж байна",
  processing: "Боловсруулж байна",
  pending:    "Хүлээгдэж байна",
  cancelled:  "Цуцалсан",
};

// Admin dashboard — fetches live counts from the API
export default function AdminDashboard() {
  const [orderCount,  setOrderCount]  = useState("...");
  const [reviewCount, setReviewCount] = useState("...");
  const [recentOrders, setRecentOrders] = useState([]);
  const [loadingOrders, setLoadingOrders] = useState(true);

  // Fetch order count + recent orders from /api/orders
  useEffect(() => {
    async function fetchOrders() {
      setLoadingOrders(true);
      try {
        const res  = await fetch("/api/orders?limit=5");
        const json = await res.json();
        setOrderCount(json.pagination?.total ?? 0);
        setRecentOrders(json.data ?? []);
      } catch (err) {
        console.error("Failed to fetch orders:", err);
        setOrderCount("–");
      } finally {
        setLoadingOrders(false);
      }
    }

    async function fetchReviewCount() {
      try {
        const res  = await fetch("/api/reviews?limit=1");
        const json = await res.json();
        setReviewCount(json.pagination?.total ?? 0);
      } catch {
        setReviewCount("–");
      }
    }

    fetchOrders();
    fetchReviewCount();
  }, []);

  // Build stats with live data mixed with static data
  const STATS = [
    { label: "Нийт бараа",   value: `${PRODUCTS.length}`, icon: Package,      change: "+2 энэ сард",           up: true  },
    { label: "Захиалгууд",   value: `${orderCount}`,      icon: ShoppingCart, change: "Нийт захиалга",          up: true  },
    { label: "Сэтгэгдэл",   value: `${reviewCount}`,     icon: Star,         change: "Нийт сэтгэгдэл",         up: true  },
    { label: "Хэрэглэгчид", value: "1,240",               icon: Users,        change: "-3% өмнөх сараас",      up: false },
  ];

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <div>
        <h1 className="text-2xl font-semibold text-foreground">Самбар</h1>
        <p className="text-sm text-muted-foreground mt-1">AURA SKIN — Нийт тойм</p>
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {STATS.map(({ label, value, icon: Icon, change, up }) => (
          <div key={label} className="bg-card border border-border rounded-xl p-5">
            <div className="flex items-center justify-between mb-3">
              <p className="text-sm text-muted-foreground">{label}</p>
              <div className="w-8 h-8 rounded-lg bg-muted flex items-center justify-center">
                <Icon size={15} className="text-muted-foreground" />
              </div>
            </div>
            <p className="text-2xl font-bold text-foreground mb-1">{value}</p>
            <p className={`text-xs flex items-center gap-1 ${up ? "text-green-600" : "text-red-500"}`}>
              {up ? <ArrowUpRight size={12} /> : <ArrowDownRight size={12} />}
              {change}
            </p>
          </div>
        ))}
      </div>

      {/* Revenue chart */}
      <div className="bg-card border border-border rounded-xl p-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-sm font-semibold text-foreground">Орлогын тойм</h2>
            <p className="text-xs text-muted-foreground">Сүүлийн 30 хоног</p>
          </div>
          <div className="flex items-center gap-1.5">
            <TrendingUp size={16} className="text-green-600" />
            <span className="text-sm font-semibold text-green-600">+24.5%</span>
          </div>
        </div>
        <div className="flex items-end gap-1.5 h-28">
          {[40,65,55,80,60,90,75,85,70,95,88,100,78,92,65,75,88,70,82,95,60,78,84,90,72,88,75,93,80,97].map((h, i) => (
            <div
              key={i}
              className="flex-1 bg-foreground/10 hover:bg-foreground/30 rounded-t transition-colors cursor-default"
              style={{ height: `${h}%` }}
              title={`${(h * 250).toLocaleString("mn-MN")}₮`}
            />
          ))}
        </div>
        <div className="flex justify-between text-[10px] text-muted-foreground mt-2">
          <span>1-р сар</span>
          <span>Өнөөдөр</span>
        </div>
      </div>

      {/* Recent orders + Top products */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Recent orders — live from API */}
        <div className="lg:col-span-2 bg-card border border-border rounded-xl overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-border">
            <h2 className="text-sm font-semibold text-foreground">Сүүлийн захиалгууд</h2>
            <Link href="/admin/orders" className="text-xs text-muted-foreground hover:text-foreground transition-colors">
              Бүгдийг харах →
            </Link>
          </div>
          {loadingOrders ? (
            <div className="flex items-center justify-center py-10">
              <Loader2 size={22} className="animate-spin text-muted-foreground" />
            </div>
          ) : recentOrders.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-10">
              Одоогоор захиалга алга.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border">
                    {["Захиалга", "Харилцагч", "Нийт", "Байдал"].map((h) => (
                      <th key={h} className="text-left px-5 py-3 text-xs text-muted-foreground font-medium">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {recentOrders.map((order) => (
                    <tr key={order.id} className="border-b border-border/40 last:border-0 hover:bg-muted/30 transition-colors">
                      <td className="px-5 py-3 font-mono text-xs text-foreground">{order.order_id}</td>
                      <td className="px-5 py-3 text-sm text-foreground">{order.customer_name}</td>
                      <td className="px-5 py-3 text-sm font-medium text-foreground hidden sm:table-cell">
                        {order.total?.toLocaleString("mn-MN")}₮
                      </td>
                      <td className="px-5 py-3">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium ${STATUS_COLORS[order.status] ?? "bg-muted text-muted-foreground"}`}>
                          {STATUS_MN[order.status] ?? order.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Top products — static */}
        <div className="bg-card border border-border rounded-xl overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-border">
            <h2 className="text-sm font-semibold text-foreground">Шилдэг бараа</h2>
            <Link href="/admin/products" className="text-xs text-muted-foreground hover:text-foreground transition-colors">
              Бүгд →
            </Link>
          </div>
          <div className="divide-y divide-border/40">
            {PRODUCTS.slice(0, 5).map((p, i) => (
              <div key={p.id} className="flex items-center gap-3 px-5 py-3">
                <span className="text-xs text-muted-foreground w-4 shrink-0">{i + 1}</span>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-medium text-foreground truncate">{p.nameMn}</p>
                  <p className="text-[11px] text-muted-foreground">{p.reviews} сэтгэгдэл</p>
                </div>
                <p className="text-xs font-semibold text-foreground shrink-0">
                  {p.price.toLocaleString("mn-MN")}₮
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
