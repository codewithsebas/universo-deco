"use client";

import { useState, useTransition } from "react";
import { login } from "@/lib/actions/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Spinner } from "./ui";

export default function LoginForm() {
  const [pending, start] = useTransition();
  const [error, setError] = useState("");
  const [fe, setFe] = useState<Record<string, string>>({});

  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        setError("");
        start(async () => {
          const res = await login({ email: String(f.get("email") ?? ""), password: String(f.get("password") ?? "") });
          if (res && !res.ok) {
            setError(res.error);
            setFe(res.fieldErrors ?? {});
          }
        });
      }}
    >
      <div className="space-y-1.5">
        <Label htmlFor="email">Correo</Label>
        <Input id="email" name="email" type="email" autoComplete="username" required aria-invalid={Boolean(fe.email)} />
        {fe.email && <p className="text-xs text-danger">{fe.email}</p>}
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="password">Contraseña</Label>
        <Input id="password" name="password" type="password" autoComplete="current-password" required aria-invalid={Boolean(fe.password)} />
        {fe.password && <p className="text-xs text-danger">{fe.password}</p>}
      </div>
      {error && (
        <p className="animate-fade-in rounded-xl bg-danger/10 px-3 py-2 text-sm text-danger" role="alert">
          {error}
        </p>
      )}
      <Button type="submit" className="h-11 w-full" disabled={pending}>
        {pending && <Spinner />} Ingresar
      </Button>
    </form>
  );
}
