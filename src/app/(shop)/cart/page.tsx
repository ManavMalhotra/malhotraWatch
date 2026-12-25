import type { Metadata } from "next";
import { CartView } from "@/components/cart-view";

export const metadata: Metadata = { title: "Your cart", robots: { index: false } };

export default function Cart() {
  return (
    <div className="section page narrow">
      <h1>Your cart</h1>
      <CartView />
    </div>
  );
}
