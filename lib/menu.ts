export const MENU = [
  { id: 1, name: "Cheese Pizza", price: 249, emoji: "🍕" },
  { id: 2, name: "Veg Burger", price: 149, emoji: "🍔" },
  { id: 3, name: "Masala Dosa", price: 99, emoji: "🥞" },
  { id: 4, name: "French Fries", price: 119, emoji: "🍟" },
  { id: 5, name: "Pasta", price: 199, emoji: "🍝" },
  { id: 6, name: "Ice Cream", price: 89, emoji: "🍨" },
] as const;

export type MenuItem = (typeof MENU)[number];
