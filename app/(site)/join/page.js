import { redirect } from "next/navigation";

// Old address. Plans and payment now live on /plans and /pay.
export default function JoinPage() {
  redirect("/plans");
}
