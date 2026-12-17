"use client";

import { useState, useTransition } from "react";
import { registerOwner } from "@/lib/actions/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Spinner } from "./ui";

export default function RegisterForm() {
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
          const res = await registerOwner({
            fullName: String(f.get("fullName") ?? ""),
            email: String(f.get("email") ?? ""),
            password: String(f.get("password") ?? ""),
          });
          if (res && !res.ok) {
            setError(res.error);
            setFe(res.fieldErrors ?? {});
          }
        });
      }}
    >
      {(
        [
          ["fullName", "Nombre completo", "text", "name"],
          ["email", "Correo", "email", "username"],
          ["password", "Contraseña (mín. 10 caracteres, letras y números)", "password", "new-password"],
        ] as const
      ).map(([name, label, type, auto]) => (
        <div key={name} className="space-y-1.5">
          <Label htmlFor={name}>{label}</Label>
          <Input id={name} name={name} type={type} autoComplete={auto} required aria-invalid={Boolean(fe[name])} />
          {fe[name] && <p className="text-xs text-danger">{fe[name]}</p>}
        </div>
      ))}
      {error && (
        <p className="rounded-xl bg-danger/10 px-3 py-2 text-sm text-danger" role="alert">
          {error}
        </p>
      )}
      <Button type="submit" className="h-11 w-full" disabled={pending}>
        {pending && <Spinner />} Crear cuenta de propietario
      </Button>
    </form>
  );
}
