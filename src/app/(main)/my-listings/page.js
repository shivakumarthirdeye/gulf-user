import { redirect } from "next/navigation";

export default function LegacyMyListingsPage() {
  redirect("/profile/my-listings");
}
