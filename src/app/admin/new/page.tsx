import { redirect } from "next/navigation";
import FortEditor from "@/components/admin/fort-editor";
import { isAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function NewFortPage() {
  if (!(await isAdmin())) redirect("/admin/login?next=/admin/new");
  return <FortEditor />;
}
