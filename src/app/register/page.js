"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Eye, EyeOff, UserPlus, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Checkbox } from "@/components/ui/checkbox";
import Navbar from "@/components/Navbar";

const PASSWORD_RULES = [
  { label: "8+ тэмдэгт", test: (v) => v.length >= 8 },
  { label: "Том үсэг", test: (v) => /[A-Z]/.test(v) },
  { label: "Жижиг үсэг", test: (v) => /[a-z]/.test(v) },
  { label: "Тоо", test: (v) => /\d/.test(v) },
  { label: "Тусгай тэмдэгт", test: (v) => /[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/.test(v) },
];

export default function RegisterPage() {
  const router = useRouter();
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [agree, setAgree] = useState(false);
  const [apiError, setApiError] = useState("");
  const [form, setForm] = useState({ firstName: "", lastName: "", email: "", password: "", confirmPassword: "" });
  const [errors, setErrors] = useState({});

  function validate() {
    const e = {};
    if (!form.firstName.trim()) e.firstName = "Заавал бөглөнө";
    if (!form.lastName.trim()) e.lastName = "Заавал бөглөнө";
    if (!/\S+@\S+\.\S+/.test(form.email)) e.email = "Имэйл буруу байна";
    if (!PASSWORD_RULES.every((r) => r.test(form.password))) e.password = "Нууц үг дүрмийн шаардлага хангахгүй";
    if (form.password !== form.confirmPassword) e.confirmPassword = "Нууц үг таарахгүй байна";
    if (!agree) e.agree = "Нөхцөлийг зөвшөөрнө үү";
    return e;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length) { setErrors(errs); return; }
    setErrors({});
    setApiError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: form.email, password: form.password, firstName: form.firstName, lastName: form.lastName }),
      });
      const json = await res.json();
      if (!res.ok) { setApiError(json.error || "Бүртгэлд алдаа гарлаа."); return; }
      router.push("/login?registered=1");
    } catch {
      setApiError("Сервертэй холбогдоход алдаа гарлаа.");
    } finally {
      setLoading(false);
    }
  }

  const update = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  return (
    <>
      <Navbar />
      <main className="min-h-[calc(100vh-57px)] flex items-center justify-center px-4 py-12 bg-muted/20">
        <div className="w-full max-w-sm">
          <div className="text-center mb-6">
            <h1 className="text-2xl font-semibold text-foreground mt-4 mb-1">Бүртгүүлэх</h1>
          </div>
          <div className="bg-card border border-border rounded-2xl p-8 shadow-sm">
            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              {apiError && (
                <div className="rounded-xl bg-destructive/10 border border-destructive/30 px-4 py-3 text-sm text-destructive">{apiError}</div>
              )}
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="reg-first">Овог</Label>
                  <Input id="reg-first" required value={form.firstName} onChange={update("firstName")} placeholder="Батаа" className="rounded-xl h-10" />
                  {errors.firstName && <p className="text-xs text-destructive">{errors.firstName}</p>}
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="reg-last">Нэр</Label>
                  <Input id="reg-last" required value={form.lastName} onChange={update("lastName")} placeholder="Болд" className="rounded-xl h-10" />
                  {errors.lastName && <p className="text-xs text-destructive">{errors.lastName}</p>}
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="reg-email">Имэйл</Label>
                <Input id="reg-email" type="email" required value={form.email} onChange={update("email")} placeholder="example@mail.com" className="rounded-xl h-10" />
                {errors.email && <p className="text-xs text-destructive">{errors.email}</p>}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="reg-pass">Нууц үг</Label>
                <div className="relative">
                  <Input id="reg-pass" type={showPass ? "text" : "password"} required value={form.password} onChange={update("password")} placeholder="••••••••" className="rounded-xl h-10 pr-10" />
                  <button type="button" onClick={() => setShowPass(!showPass)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground" aria-label={showPass ? "Нуух" : "Харуулах"}>
                    {showPass ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
                {form.password && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {PASSWORD_RULES.map((r) => {
                      const ok = r.test(form.password);
                      return (
                        <span key={r.label} className={`flex items-center gap-1 text-[11px] ${ok ? "text-green-600" : "text-muted-foreground"}`}>
                          <Check size={10} className={ok ? "opacity-100" : "opacity-30"} />
                          {r.label}
                        </span>
                      );
                    })}
                  </div>
                )}
                {errors.password && <p className="text-xs text-destructive">{errors.password}</p>}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="reg-confirm">Нууц үг давтах</Label>
                <Input id="reg-confirm" type="password" required value={form.confirmPassword} onChange={update("confirmPassword")} placeholder="••••••••" className="rounded-xl h-10" />
                {errors.confirmPassword && <p className="text-xs text-destructive">{errors.confirmPassword}</p>}
              </div>
              <div className="space-y-1">
                <label className="flex items-start gap-2.5 cursor-pointer">
                  <Checkbox id="terms-agree" checked={agree} onCheckedChange={setAgree} className="mt-0.5 rounded" />
                  <span className="text-xs text-muted-foreground leading-relaxed">
                    <Link href="/privacy" className="text-foreground underline underline-offset-2">Нууцлалын бодлого</Link>{" "}болон{" "}
                    <Link href="/terms" className="text-foreground underline underline-offset-2">Үйлчилгээний нөхцөл</Link>-ийг зөвшөөрч байна
                  </span>
                </label>
                {errors.agree && <p className="text-xs text-destructive ml-6">{errors.agree}</p>}
              </div>
              <Button type="submit" size="lg" id="register-submit-btn" className="w-full rounded-full h-10 text-sm font-medium mt-2" disabled={loading}>
                {loading ? "Бүртгэж байна..." : (<><UserPlus size={15} className="mr-2" />Бүртгүүлэх</>)}
              </Button>
            </form>
            <div className="relative my-5"><Separator /></div>
          </div>
          <p className="text-center text-sm text-muted-foreground mt-6">
            Бүртгэлтэй юу?{" "}
            <Link href="/login" className="font-medium text-foreground hover:underline underline-offset-2">Нэвтрэх</Link>
          </p>
        </div>
      </main>
    </>
  );
}
