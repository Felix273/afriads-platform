import { redirect } from "next/navigation";

// The public homepage comes later. Until then, start at sign-up.
export default function Home() {
  redirect("/sign-up");
}
