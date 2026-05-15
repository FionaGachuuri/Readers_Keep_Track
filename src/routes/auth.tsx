import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { BookOpen } from "lucide-react";
import { toast } from "sonner";
import authBg from "@/assets/auth-bg.jpg";

export const Route = createFileRoute("/auth")({
  component: AuthPage,
});

function AuthPage() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!loading && user) navigate({ to: "/" });
  }, [user, loading, navigate]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      if (mode === "signup") {
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: `${window.location.origin}/` },
        });
        if (error) throw error;
        toast.success("Account created — you're in!");
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
      }
    } catch (err: any) {
      toast.error(err.message ?? "Something went wrong");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="relative flex min-h-screen items-center justify-center px-4 bg-cover bg-center"
      style={{ backgroundImage: `url(${authBg})` }}
    >
      
      <div className="relative w-full max-w-md candy-card overflow-hidden">
        <div className="candy-stripes h-4 w-full" />
        <div className="p-8">
          <div className="mb-6 flex items-center gap-3 text-primary">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-secondary">
              <BookOpen className="h-6 w-6 text-secondary-foreground" />
            </div>
            <div className="leading-tight">
              <h1 className="font-display text-3xl">Gachuuri's</h1>
              <div className="text-xs uppercase tracking-[0.2em] text-muted-foreground">Library</div>
            </div>
          </div>
          <h2 className="text-xl font-bold">
            {mode === "signin" ? "Welcome back" : "Create your library"}
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {mode === "signin" ? "Sign in to your private shelf." : "Start tracking what you read."}
          </p>

        <form onSubmit={submit} className="mt-6 space-y-4">
          <div>
            <Label htmlFor="email">Email</Label>
            <Input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <div>
            <Label htmlFor="password">Password</Label>
            <Input id="password" type="password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} />
          </div>
          <Button type="submit" className="w-full rounded-full bg-primary text-primary-foreground hover:bg-primary/90 shadow-[3px_3px_0_0] shadow-secondary" disabled={busy}>
            {busy ? "…" : mode === "signin" ? "Sign in" : "Create account"}</Button>
        </form>

        <button
          type="button"
          onClick={() => setMode(mode === "signin" ? "signup" : "signin")}
          className="mt-4 w-full text-center text-sm text-secondary hover:underline"
        >
          {mode === "signin" ? "No account? Sign up" : "Have an account? Sign in"}
        </button>
        </div>
      </div>
    </div>
  );
}
