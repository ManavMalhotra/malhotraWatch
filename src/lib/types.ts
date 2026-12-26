export type WatchStatus = "in_shop" | "on_order" | "sold" | "hidden";

export type Watch = {
  id: number;
  slug: string;
  name: string;
  brand: string;
  reference: string;
  gender: string;
  basePrice: number;
  price: number;
  mrp: number | null;
  promoTitle: string | null;
  warranty: string;
  bill: boolean;
  description: string;
  specs: string;
  status: WatchStatus;
  orderDays: number | null;
  featured: boolean;
  images: string[];
  /** What each photo shows, in the same order. Empty when he did not say. */
  kinds: string[];
  /** Where the dial is in the first photo. See frame.ts. */
  frame: string;
  /** A short film, under the number of its still picture. Empty when there is none. */
  video: string;
  collectionIds: number[];
  pieces: number;
  /** What the shop paid. For the admin only: never give it to a public page. */
  cost: number | null;
};

export type Collection = {
  id: number;
  slug: string;
  title: string;
  description: string;
  imageId: string | null;
  cover: string | null;
  visible: boolean;
  total: number;
};

export type Promo = {
  id: number;
  title: string;
  body: string;
  percent: number;
  collectionId: number | null;
  collectionSlug: string | null;
  imageId: string | null;
  startsOn: string;
  endsOn: string;
  active: boolean;
};

export type Settings = {
  shopName: string;
  /** One line at the top of every page, such as a holiday. */
  notice: string;
  whatsapp: string;
  phone: string;
  address: string;
  hours: string;
  replyNote: string;
  instagram: string;
  heroTitle: string;
  heroText: string;
  about: string;
  payment: string;
  delivery: string;
  returns: string;
  grievance: string;
  /** Photo numbers with commas between them. The first one is the shop front. */
  shopPhotos: string;
};

/** What the browser needs to draw a watch in a list or cart. */
export type WatchSummary = Pick<
  Watch,
  "id" | "slug" | "brand" | "name" | "reference" | "gender" | "price" | "status" | "orderDays" | "frame"
> & { was: number | null; image: string | null; film: boolean };

export type CartItem = { id: number; brand: string; name: string; reference: string; price: number };
