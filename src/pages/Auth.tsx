import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { MobileLayout } from "@/components/MobileLayout";
import { api } from "@/platform/api";
import type { User } from "@/features/auth/session";

export default function Auth() {
  const cache = useQueryClient();
  const [signup, setSignup] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const title = signup ? "Create account" : "Sign in";

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const fields = Object.fromEntries(new FormData(event.currentTarget));
    try {
      const user = await api<User>(signup ? "signup" : "login", fields);
      const session = await api<User>("me");
      if (session?.id !== user.id)
        throw new Error("Enable cookies and open this app over HTTPS.");
      cache.removeQueries({ queryKey: ["attendance"] });
      cache.setQueryData(["session"], user);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <MobileLayout className="gradient-hero justify-center p-5">
      <Card className="p-6 space-y-5">
        <p className="text-primary font-bold">Attendify</p>
        <h1 className="text-2xl font-bold">{title}</h1>
        <form className="space-y-4" onSubmit={submit}>
          {signup && (
            <label className="block">
              Full name
              <Input name="name" autoComplete="name" required maxLength={80} />
            </label>
          )}
          <label className="block">
            Email
            <Input type="email" name="email" autoComplete="username" required />
          </label>
          <label className="block">
            Password
            <Input
              type="password"
              name="password"
              autoComplete={signup ? "new-password" : "current-password"}
              minLength={12}
              maxLength={256}
              required
            />
          </label>
          {signup && (
            <p className="text-sm text-muted-foreground">
              Use at least 12 characters.
            </p>
          )}
          {error && (
            <p role="alert" className="text-destructive">
              {error}
            </p>
          )}
          <Button className="w-full" disabled={busy}>
            {busy ? "Please wait…" : title}
          </Button>
        </form>
        <Button
          variant="ghost"
          className="w-full"
          disabled={busy}
          onClick={() => {
            setError("");
            setSignup(!signup);
          }}
        >
          {signup ? "Sign in instead" : "Create account"}
        </Button>
      </Card>
    </MobileLayout>
  );
}
