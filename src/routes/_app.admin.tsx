import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { Shield } from "lucide-react";
import { toast } from "sonner";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export const Route = createFileRoute("/_app/admin")({
  component: AdminPage,
});

interface BookRow {
  id: string;
  title: string;
  author: string;
  genre: string | null;
  status: "owned" | "wishlist" | "lent_out";
  user_id: string;
  created_at: string;
}

interface ProfileRow {
  id: string;
  display_name: string | null;
}

function AdminPage() {
  const { user, loading } = useAuth();
  const [allowed, setAllowed] = useState<boolean | null>(null);
  const [books, setBooks] = useState<BookRow[]>([]);
  const [owners, setOwners] = useState<Record<string, string>>({});
  const [filter, setFilter] = useState("");

  useEffect(() => {
    if (loading || !user) return;
    (async () => {
      const { data } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", user.id)
        .eq("role", "admin")
        .maybeSingle();
      if (!data) {
        setAllowed(false);
        return;
      }
      setAllowed(true);
      const [{ data: bs, error: be }, { data: ps }] = await Promise.all([
        supabase
          .from("books")
          .select("id,title,author,genre,status,user_id,created_at")
          .order("created_at", { ascending: false }),
        supabase.from("profiles").select("id,display_name"),
      ]);
      if (be) toast.error(be.message);
      else setBooks((bs ?? []) as BookRow[]);
      const map: Record<string, string> = {};
      (ps ?? []).forEach((p: ProfileRow) => {
        map[p.id] = p.display_name ?? p.id.slice(0, 8);
      });
      setOwners(map);
    })();
  }, [loading, user]);

  if (allowed === null) {
    return <div className="p-8 text-muted-foreground">Loading…</div>;
  }

  if (!allowed) {
    return (
      <div className="mx-auto max-w-2xl p-8">
        <h1 className="font-display text-3xl text-primary">Access denied</h1>
        <p className="mt-2 text-muted-foreground">
          You need administrator privileges to view this page.
        </p>
        <Link to="/" className="mt-4 inline-block text-primary underline">
          Back to your shelf
        </Link>
      </div>
    );
  }

  const filtered = filter
    ? books.filter(
        (b) =>
          b.title.toLowerCase().includes(filter.toLowerCase()) ||
          b.author.toLowerCase().includes(filter.toLowerCase()) ||
          (owners[b.user_id] ?? "").toLowerCase().includes(filter.toLowerCase()),
      )
    : books;

  const userCount = new Set(books.map((b) => b.user_id)).size;

  return (
    <div className="mx-auto max-w-6xl p-8">
      <header className="mb-8">
        <div className="mb-1 inline-flex items-center gap-2 text-xs uppercase tracking-widest text-primary">
          <Shield className="h-3.5 w-3.5" /> Administrator
        </div>
        <h1 className="font-display text-5xl text-primary">All Books</h1>
        <p className="mt-2 text-muted-foreground">
          {books.length} books across {userCount} {userCount === 1 ? "user" : "users"}.
        </p>
      </header>

      <input
        type="text"
        value={filter}
        onChange={(e) => setFilter(e.target.value)}
        placeholder="Search by title, author, or owner…"
        className="mb-4 w-full max-w-md rounded-md border-2 border-primary bg-card px-4 py-2 text-sm"
      />

      <div className="rounded-md border-2 border-primary bg-card overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="bg-primary/5">
              <TableHead>Title</TableHead>
              <TableHead>Author</TableHead>
              <TableHead>Genre</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Owner</TableHead>
              <TableHead>Added</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center text-muted-foreground py-8">
                  No books found.
                </TableCell>
              </TableRow>
            ) : (
              filtered.map((b) => (
                <TableRow key={b.id}>
                  <TableCell className="font-semibold">{b.title}</TableCell>
                  <TableCell>{b.author}</TableCell>
                  <TableCell className="text-muted-foreground">{b.genre ?? "—"}</TableCell>
                  <TableCell>
                    <span className="inline-block rounded-full border border-primary px-2 py-0.5 text-xs font-semibold text-primary">
                      {b.status.replace("_", " ")}
                    </span>
                  </TableCell>
                  <TableCell className="text-sm">{owners[b.user_id] ?? b.user_id.slice(0, 8)}</TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {new Date(b.created_at).toLocaleDateString()}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
