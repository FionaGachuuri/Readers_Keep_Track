import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Plus, Trash2, BookMarked, Heart, ArrowRight } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/_app/")({
  component: ShelfPage,
});

type Status = "owned" | "wishlist" | "lent_out";
interface Book {
  id: string;
  title: string;
  author: string;
  genre: string | null;
  status: Status;
  is_currently_reading: boolean;
  progress: number;
}

const statusMeta: Record<Status, { label: string; icon: any; color: string }> = {
  owned: { label: "Owned", icon: BookMarked, color: "bg-primary text-primary-foreground" },
  wishlist: { label: "Wishlist", icon: Heart, color: "bg-secondary text-secondary-foreground" },
  lent_out: { label: "Lent Out", icon: ArrowRight, color: "bg-card text-primary border-2 border-primary" },
};

function ShelfPage() {
  const { user } = useAuth();
  const [books, setBooks] = useState<Book[]>([]);
  const [filter, setFilter] = useState<Status | "all">("all");
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ title: "", author: "", genre: "", status: "owned" as Status });

  const load = async () => {
    const { data, error } = await supabase
      .from("books")
      .select("id,title,author,genre,status,is_currently_reading,progress")
      .order("created_at", { ascending: false });
    if (error) toast.error(error.message);
    else setBooks(data as Book[]);
  };

  useEffect(() => { load(); }, []);

  const addBook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    const { error } = await supabase.from("books").insert({
      user_id: user.id,
      title: form.title,
      author: form.author,
      genre: form.genre || null,
      status: form.status,
    });
    if (error) return toast.error(error.message);
    toast.success("Book added");
    setOpen(false);
    setForm({ title: "", author: "", genre: "", status: "owned" });
    load();
  };

  const remove = async (id: string) => {
    const { error } = await supabase.from("books").delete().eq("id", id);
    if (error) return toast.error(error.message);
    setBooks(books.filter((b) => b.id !== id));
  };

  const updateStatus = async (id: string, status: Status) => {
    const { error } = await supabase.from("books").update({ status }).eq("id", id);
    if (error) return toast.error(error.message);
    setBooks(books.map((b) => (b.id === id ? { ...b, status } : b)));
  };

  const filtered = filter === "all" ? books : books.filter((b) => b.status === filter);
  const counts = {
    all: books.length,
    owned: books.filter((b) => b.status === "owned").length,
    wishlist: books.filter((b) => b.status === "wishlist").length,
    lent_out: books.filter((b) => b.status === "lent_out").length,
  };

  return (
    <div className="mx-auto max-w-6xl p-8">
      <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="mb-1 inline-flex items-center gap-2 candy-chip text-xs uppercase tracking-widest text-primary">Your shelf</div>
          <h1 className="font-display text-5xl text-primary">The Shelf</h1>
          <p className="mt-2 text-muted-foreground">Owned, wishlist, and lent out — your full library at a glance.</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button className="rounded-full bg-secondary text-secondary-foreground hover:bg-secondary/90 shadow-[4px_4px_0_0] shadow-primary">
              <Plus className="mr-2 h-4 w-4" /> Add Book
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Add a book</DialogTitle></DialogHeader>
            <form onSubmit={addBook} className="space-y-4">
              <div>
                <Label>Title</Label>
                <Input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
              </div>
              <div>
                <Label>Author</Label>
                <Input required value={form.author} onChange={(e) => setForm({ ...form, author: e.target.value })} />
              </div>
              <div>
                <Label>Genre</Label>
                <Input value={form.genre} onChange={(e) => setForm({ ...form, genre: e.target.value })} placeholder="Fiction, Sci-fi…" />
              </div>
              <div>
                <Label>Status</Label>
                <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v as Status })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="owned">Owned</SelectItem>
                    <SelectItem value="wishlist">Wishlist</SelectItem>
                    <SelectItem value="lent_out">Lent Out</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <DialogFooter>
                <Button type="submit" className="bg-primary text-primary-foreground">Save</Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </header>

      <div className="mb-6 flex flex-wrap gap-2">
        {(["all", "owned", "wishlist", "lent_out"] as const).map((k) => (
          <button
            key={k}
            onClick={() => setFilter(k)}
            className={`rounded-full border-2 px-4 py-1.5 text-sm font-bold transition-all ${
              filter === k
                ? "border-primary bg-primary text-primary-foreground shadow-[3px_3px_0_0] shadow-secondary"
                : "border-primary bg-card text-primary hover:-translate-y-0.5"
            }`}
          >
            {k === "all" ? "All" : statusMeta[k].label} <span className="ml-1 opacity-80">({counts[k]})</span>
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="candy-card-pink p-12 text-center">
          <p className="text-muted-foreground">No books yet — add your first one above.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((b, i) => {
            const meta = statusMeta[b.status];
            const Icon = meta.icon;
            const cardClass = i % 2 === 0 ? "candy-card" : "candy-card-pink";
            return (
              <article key={b.id} className={`flex flex-col p-5 ${cardClass}`}>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="truncate font-display text-lg font-semibold">{b.title}</h3>
                    <p className="truncate text-sm text-muted-foreground">by {b.author}</p>
                  </div>
                  <button onClick={() => remove(b.id)} className="text-muted-foreground hover:text-destructive">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                {b.genre && <span className="mt-2 inline-block w-fit rounded-full border-2 border-secondary bg-card px-2.5 py-0.5 text-xs font-semibold text-secondary">{b.genre}</span>}
                <div className="mt-4 flex items-center justify-between">
                  <span className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold ${meta.color}`}>
                    <Icon className="h-3 w-3" /> {meta.label}
                  </span>
                  <Select value={b.status} onValueChange={(v) => updateStatus(b.id, v as Status)}>
                    <SelectTrigger className="h-8 w-[120px] text-xs"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="owned">Owned</SelectItem>
                      <SelectItem value="wishlist">Wishlist</SelectItem>
                      <SelectItem value="lent_out">Lent Out</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
