import type { Metadata } from "next";
import { AccountPage } from "@/components/account-page";
import { ResetForm } from "./form";

export const metadata: Metadata = { title: "Choose a new password" };

export default function Page() {
  return <AccountPage brief><ResetForm /></AccountPage>;
}
