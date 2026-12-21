export type CategorySlug =
  | "cleansers"
  | "serums"
  | "moisturizers"
  | "sun-care"
  | "mists-toners"
  | "masks"
  | "wellness";

export interface Product {
  id: string;
  slug: string;
  name: string;
  shortTagline: string;
  category: CategorySlug;
  categoryLabel: string;
  price: number; // INR
  compareAtPrice?: number;
  size: string;
  sizes: { label: string; price: number }[];
  stock: number;
  featured: boolean;
  skinTypes: string[];
  keyActives: string[];
  ingredients: string;
  howToUse: string;
  description: string;
  images: string[];
  rating: number;
  reviewCount: number;
  createdAt: string;
}

export interface Review {
  id: string;
  productId: string;
  authorName: string;
  skinType: string;
  rating: number;
  title: string;
  comment: string;
  verifiedPurchase: boolean;
  createdAt: string;
}

export interface Coupon {
  id: string;
  code: string;
  type: "percent" | "fixed" | "shipping";
  value: number;
  minSubtotal: number;
  description: string;
  active: boolean;
  createdAt: string;
}

export type OrderStatus =
  | "Pending"
  | "Packed"
  | "Shipped"
  | "Delivered"
  | "Cancelled";

export type PaymentMethod = "upi" | "card" | "cod";

export type PaymentStatus =
  | "paid"
  | "demo_paid"
  | "cod_pending"
  | "pending"
  | "failed";

export type EmailStatus = "sent" | "demo_preview" | "failed";

export interface OrderItem {
  productId: string;
  slug: string;
  name: string;
  size: string;
  price: number;
  quantity: number;
  image: string;
}

export interface ShippingAddress {
  fullName: string;
  email: string;
  phone: string;
  line1: string;
  line2?: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  userId: string | null;
  items: OrderItem[];
  address: ShippingAddress;
  deliveryMethod: "standard" | "express";
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  paymentReference: string;
  razorpayOrderId?: string | null;
  razorpayPaymentId?: string | null;
  couponCode: string | null;
  subtotal: number;
  discount: number;
  shipping: number;
  tax: number;
  total: number;
  status: OrderStatus;
  emailHtml: string;
  emailStatus: EmailStatus;
  emailProviderId?: string | null;
  createdAt: string;
}

export interface User {
  id: string;
  name: string;
  email: string;
  passwordHash: string; // `${salt}:${hash}`
  role: "customer" | "admin";
  phone?: string;
  savedAddress?: Omit<ShippingAddress, "email" | "fullName" | "phone">;
  wishlist: string[]; // product IDs
  createdAt: string;
}

export type PublicUser = Omit<User, "passwordHash">;

export interface CartItem {
  productId: string;
  slug: string;
  name: string;
  size: string;
  price: number;
  quantity: number;
  image: string;
  maxStock: number;
}
