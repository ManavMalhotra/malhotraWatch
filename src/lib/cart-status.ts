/** Where an enquiry stands. In a file of its own because the phone needs it too. */
export const CART_STATUS = { new: "New", talking: "Talking", sold: "Sold", lost: "Did not buy" } as const;
export type CartStatus = keyof typeof CART_STATUS;
