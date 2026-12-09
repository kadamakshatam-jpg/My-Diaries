import { notFound, redirect } from "next/navigation";
import FortEditor from "@/components/admin/fort-editor";
import { isAdmin } from "@/lib/auth";
import { getFort } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function EditFortPage({ params }: { params: Promise<{ slug: string }> }) {
  if (!(await isAdmin())) redirect("/admin/login");
  const { slug } = await params;
  const fort = await getFort(slug);
  if (!fort) notFound();
  return <FortEditor fort={fort} />;
}
