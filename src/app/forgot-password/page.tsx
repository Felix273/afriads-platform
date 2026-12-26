import type { Metadata } from "next";
import { AccountPage } from "@/components/account-page";
import { ForgotForm } from "./form";

export const metadata: Metadata = { title: "Forgot password" };

export default function Page() {
  return <AccountPage brief><ForgotForm /></AccountPage>;
}
