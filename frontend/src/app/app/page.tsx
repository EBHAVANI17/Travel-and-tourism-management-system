import type { Metadata } from "next";
import { AppHome } from "@/components/app/AppHome";

export const metadata: Metadata = { title: "Home", robots: { index: false } };

export default function AppPage() { return <AppHome />; }
