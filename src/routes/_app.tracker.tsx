import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CheckCircle2, BookOpen, Target } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/_app/tracker")({
  component: TrackerPage,
});

interface Book {
  id: string;
  title: string;
  author: string;
  status: "owned" | "wishlist" | "lent_out";
  is_currently_reading: boolean;
  progress: number;
  finished_at: string | null;
}

function TrackerPage() {
  const { user } = useAuth();
  const [books, setBooks] = useState<Book[]>([]);
  const [goal, setGoal] = useState(5);
  const [editGoal, setEditGoal] = useState(false);

  const load = async () => {
    const [{ data: bs }, { data: p }] = await Promise.all([
      supabase.from("books").select("id,title,author,status,is_currently_reading,progress,finished_at"),
      supabase.from("profiles").select("monthly_goal").maybeSingle(),
    ]);
    if (bs) setBooks(bs as Book[]);
    if (p) setGoal(p.monthly_goal);
  };

  useEffect(() => { load(); }, []);

  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();

  const currentlyReading = books.filter((b) => b.is_currently_reading);
  const ownedNotReading = books.filter((b) => b.status === "owned" && !b.is_currently_reading && !b.finished_at);
  const finishedThisMonth = books.filter((b) => b.finished_at && b.finished_at >= monthStart);
  const pct = Math.min(100, Math.round((finishedThisMonth.length / Math.max(goal, 1)) * 100));

  const setReading = async (id: string, val: boolean) => {
    const { error } = await supabase.from("books").update({ is_currently_reading: val, progress: val ? 1 : 0 }).eq("id", id);
    if (error) return toast.error(error.message);
    load();
  };

  const updateProgress = async (id: string, progress: number) => {
    const updates: any = { progress };
    if (progress >= 100) {
      updates.is_currently_reading = false;
      updates.finished_at = new Date().toISOString();
      toast.success("Book finished — nice!");
    }
    const { error } = await supabase.from("books").update(updates).eq("id", id);
    if (error) return toast.error(error.message);
    load();
  };

  const saveGoal = async (val: number) => {
    if (!user) return;
    const { error } = await supabase.from("profiles").update({ monthly_goal: val }).eq("id", user.id);
    if (error) return toast.error(error.message);
    setGoal(val);
    setEditGoal(false);
    toast.success("Goal updated");
  };

  return (
    <div className="mx-auto max-w-6xl p-8">
      <header className="mb-8">
        <div className="mb-1 inline-flex items-center gap-2 candy-chip text-xs uppercase tracking-widest text-primary">This month</div>
        <h1 className="font-display text-5xl text-primary">Monthly Tracker</h1>
        <p className="mt-2 text-muted-foreground">
          {now.toLocaleString("default", { month: "long", year: "numeric" })} — keep your reading streak going.
        </p>
      </header>

      {/* Goal card */}
      <section className="mb-8 candy-card p-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Target className="h-6 w-6 text-secondary" />
            <div>
              <h2 className="font-display text-xl font-semibold">Monthly Goal</h2>
              <p className="text-sm text-muted-foreground">
                <span className="font-semibold text-primary">{finishedThisMonth.length}</span> of{" "}
                <span className="font-semibold text-secondary">{goal}</span> books read this month
              </p>
            </div>
          </div>
          {editGoal ? (
            <GoalEditor initial={goal} onSave={saveGoal} onCancel={() => setEditGoal(false)} />
          ) : (
            <Button variant="outline" className="border-2 border-primary text-primary" onClick={() => setEditGoal(true)}>
              Edit goal
            </Button>
          )}
        </div>
        <div className="mt-4">
        <div className="mt-4 rounded-full border-2 border-primary bg-card p-1">
          <Progress value={pct} className="h-4 [&>*]:bg-secondary" />
        </div>
        <p className="mt-2 text-right text-xs font-bold text-primary">{pct}% complete</p>
        </div>
      </section>

      {/* Currently reading */}
      <section className="mb-8">
        <h2 className="mb-4 flex items-center gap-2 font-display text-2xl font-semibold">
          <BookOpen className="h-5 w-5 text-secondary" /> Currently Reading
        </h2>
        {currentlyReading.length === 0 ? (
          <div className="candy-card-pink p-8 text-center text-muted-foreground">
            Nothing in progress yet. Pick a book to start below.
          </div>
        ) : (
          <div className="space-y-4">
            {currentlyReading.map((b) => (
              <div key={b.id} className="candy-card-pink p-5">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h3 className="font-display text-lg font-semibold">{b.title}</h3>
                    <p className="text-sm text-muted-foreground">by {b.author}</p>
                  </div>
                  <Button
                    size="sm"
                    className="bg-primary text-primary-foreground"
                    onClick={() => updateProgress(b.id, 100)}
                  >
                    <CheckCircle2 className="mr-1 h-4 w-4" /> Mark finished
                  </Button>
                </div>
                <div className="mt-4 flex items-center gap-3">
                  <Progress value={b.progress} className="h-2 flex-1" />
                  <Select
                    value={String(b.progress)}
                    onValueChange={(v) => updateProgress(b.id, Number(v))}
                  >
                    <SelectTrigger className="h-8 w-[90px]"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {[0, 10, 25, 50, 75, 90, 100].map((n) => (
                        <SelectItem key={n} value={String(n)}>{n}%</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Start reading */}
      <section className="mb-8">
        <h2 className="mb-4 font-display text-2xl font-semibold">Start a Book</h2>
        {ownedNotReading.length === 0 ? (
          <p className="text-sm text-muted-foreground">No owned books available to start.</p>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {ownedNotReading.map((b) => (
              <button
                key={b.id}
                onClick={() => setReading(b.id, true)}
                className="rounded-2xl border-2 border-primary bg-card p-4 text-left transition-all hover:-translate-y-1 hover:shadow-[4px_4px_0_0] hover:shadow-secondary"
              >
                <div className="font-bold text-primary">{b.title}</div>
                <div className="text-sm text-muted-foreground">{b.author}</div>
                <div className="mt-2 text-xs font-bold text-secondary">+ Start reading</div>
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Finished this month */}
      {finishedThisMonth.length > 0 && (
        <section>
          <h2 className="mb-4 font-display text-2xl font-semibold">Finished This Month</h2>
          <ul className="space-y-2">
            {finishedThisMonth.map((b) => (
              <li key={b.id} className="flex items-center gap-3 rounded-full border-2 border-secondary bg-card px-5 py-3">
                <CheckCircle2 className="h-5 w-5 text-secondary" />
                <div>
                  <div className="font-semibold">{b.title}</div>
                  <div className="text-xs text-muted-foreground">by {b.author}</div>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function GoalEditor({ initial, onSave, onCancel }: { initial: number; onSave: (n: number) => void; onCancel: () => void }) {
  const [val, setVal] = useState(initial);
  return (
    <div className="flex items-center gap-2">
      <Label htmlFor="g" className="sr-only">Goal</Label>
      <Input id="g" type="number" min={1} max={100} value={val} onChange={(e) => setVal(Number(e.target.value))} className="w-20" />
      <Button size="sm" className="bg-primary text-primary-foreground" onClick={() => onSave(val)}>Save</Button>
      <Button size="sm" variant="outline" onClick={onCancel}>Cancel</Button>
    </div>
  );
}
