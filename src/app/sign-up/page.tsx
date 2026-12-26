import type { Metadata } from "next";
import { AccountPage } from "@/components/account-page";
import { SignUpForm } from "./form";

export const metadata: Metadata = { title: "Create an account" };

export default function Page() {
  return <AccountPage><SignUpForm /></AccountPage>;
}
