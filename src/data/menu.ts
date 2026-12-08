export type DishCategory = 'Bowls' | 'Sandwiches' | 'Sides' | 'Mains' | 'Sweets';

export type OrderStatus = 'Preparing' | 'Out for delivery' | 'Delivered' | 'Cancelled';

export interface Dish {
  id: string;
  name: string;
  category: DishCategory;
  price: number;
  description: string;
  image: string;
  tag: string;
  rating: string;
  reviewCount: string;
  available?: boolean;
}

export interface DishImageChoice {
  label: string;
  path: string;
}

export interface AdminOrderItem {
  id: string;
  name: string;
  price: number;
  quantity: number;
}

export interface AdminOrder {
  orderNumber: string;
  customerName: string;
  customerEmail?: string;
  customerPhone?: string;
  addressSummary: string;
  items: AdminOrderItem[];
  subtotal: number;
  tax: number;
  delivery: number;
  total: number;
  notes?: string;
  status: OrderStatus;
  placedAt: string;
}

export interface CategoryTile {
  name: string;
  filter: DishCategory;
  note: string;
  image: string;
}

export interface CartItem extends Dish {
  quantity: number;
}

export interface ConfirmedOrder {
  orderNumber: string;
  customerName: string;
  addressSummary: string;
  items: CartItem[];
  subtotal: number;
  tax: number;
  delivery: number;
  total: number;
  notes?: string;
}

export const FREE_DELIVERY_THRESHOLD = 35;
export const STANDARD_DELIVERY_FEE = 3.5;
export const TAX_RATE = 0.08;

export const HERO_IMAGE = '/src/assets/images/hero_salmon_table_1796713502865.jpg';
export const STORY_IMAGE = '/src/assets/images/story_home_kitchen_1796713501918.jpg';

export const DISH_IMAGE_CHOICES: DishImageChoice[] = [
  { label: 'Garden Bowl', path: '/src/assets/images/dish_garden_bowl_1796712898910.jpg' },
  { label: 'Crispy Chicken Sando', path: '/src/assets/images/dish_chicken_sando_1796712898746.jpg' },
  { label: 'Rosemary Truffle Fries', path: '/src/assets/images/dish_truffle_fries_1796712898861.jpg' },
  { label: 'Sunday Tomato Pasta', path: '/src/assets/images/dish_tomato_pasta_1796712899210.jpg' },
  { label: 'Maple Miso Salmon', path: '/src/assets/images/dish_miso_salmon_1796712900525.jpg' },
  { label: 'Olive Oil Lemon Cake', path: '/src/assets/images/dish_lemon_cake_1796712900457.jpg' },
];

export const MENU_DISHES: Dish[] = [
  {
    id: 'garden-bowl',
    name: 'The Garden Bowl',
    category: 'Bowls',
    price: 14,
    description: 'Herby grains, roasted greens, avocado & lemon tahini.',
    image: '/src/assets/images/dish_garden_bowl_1796712898910.jpg',
    tag: 'Bestseller',
    rating: '4.9',
    reviewCount: '120+',
  },
  {
    id: 'crisp-chicken',
    name: 'Crispy Chicken Sando',
    category: 'Sandwiches',
    price: 16,
    description: 'Buttermilk chicken, crunchy slaw & house pickles.',
    image: '/src/assets/images/dish_chicken_sando_1796712898746.jpg',
    tag: 'House Favorite',
    rating: '4.8',
    reviewCount: '120+',
  },
  {
    id: 'truffle-fries',
    name: 'Rosemary Truffle Fries',
    category: 'Sides',
    price: 8,
    description: 'Golden shoestring fries, parmesan & fresh rosemary.',
    image: '/src/assets/images/dish_truffle_fries_1796712898861.jpg',
    tag: 'Great for Sharing',
    rating: '4.7',
    reviewCount: '120+',
  },
  {
    id: 'tomato-pasta',
    name: 'Sunday Tomato Pasta',
    category: 'Mains',
    price: 18,
    description: 'Slow-roasted tomatoes, basil & a little parmesan.',
    image: '/src/assets/images/dish_tomato_pasta_1796712899210.jpg',
    tag: 'Slow & Lovely',
    rating: '4.9',
    reviewCount: '120+',
  },
  {
    id: 'miso-salmon',
    name: 'Maple Miso Salmon',
    category: 'Mains',
    price: 22,
    description: 'Sweet miso glaze, sesame rice & seasonal vegetables.',
    image: '/src/assets/images/dish_miso_salmon_1796712900525.jpg',
    tag: "Chef's Pick",
    rating: '4.8',
    reviewCount: '120+',
  },
  {
    id: 'lemon-cake',
    name: 'Olive Oil Lemon Cake',
    category: 'Sweets',
    price: 9,
    description: 'Tender citrus cake, whipped mascarpone & berries.',
    image: '/src/assets/images/dish_lemon_cake_1796712900457.jpg',
    tag: 'Sweet Finish',
    rating: '4.9',
    reviewCount: '120+',
  },
];

export const CATEGORY_TILES: CategoryTile[] = [
  {
    name: 'Bowls & greens',
    filter: 'Bowls',
    note: 'Fresh from the garden',
    image: '/src/assets/images/dish_garden_bowl_1796712898910.jpg',
  },
  {
    name: 'Mains',
    filter: 'Mains',
    note: 'The good stuff',
    image: '/src/assets/images/dish_tomato_pasta_1796712899210.jpg',
  },
  {
    name: 'On the side',
    filter: 'Sides',
    note: 'Little extra love',
    image: '/src/assets/images/dish_truffle_fries_1796712898861.jpg',
  },
  {
    name: 'Something sweet',
    filter: 'Sweets',
    note: 'Save a little room',
    image: '/src/assets/images/dish_lemon_cake_1796712900457.jpg',
  },
];

export const FILTER_OPTIONS: Array<'All' | DishCategory> = [
  'All',
  'Bowls',
  'Sandwiches',
  'Sides',
  'Mains',
  'Sweets',
];

export function formatCurrency(amount: number): string {
  return `$${amount.toFixed(2)}`;
}

export function calculateTotals(items: CartItem[]): {
  subtotal: number;
  tax: number;
  delivery: number;
  total: number;
} {
  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const tax = Math.round(subtotal * TAX_RATE * 100) / 100;
  const delivery =
    subtotal === 0 || subtotal >= FREE_DELIVERY_THRESHOLD ? 0 : STANDARD_DELIVERY_FEE;
  const total = Math.round((subtotal + tax + delivery) * 100) / 100;
  return {
    subtotal,
    tax,
    delivery,
    total,
  };
}
