import type {
  PromptBusiness,
  PromptCatalogItem,
  PromptKnowledge,
} from "../../src/lib/agent/prompt";

// Spice Garden: the fictional BoloLine demo restaurant in Sugar Land.
// It is clearly a demo: the street address is fictional and the menu prices
// are examples. supabase/seed/spice_garden.sql (Wave B) mirrors this data,
// so change both together. Kept consistent with the site copy: open until
// 10 PM, pickup orders, butter chicken / garlic naan / chicken biryani.

export const spiceGardenBusiness: PromptBusiness = {
  name: "Spice Garden",
  type: "restaurant",
  address: "1234 Demo Drive, Sugar Land, TX 77479",
  timezone: "America/Chicago",
  // D3: Spanish is the booth's default second language.
  primary_language: "es",
  offered_languages: ["en", "hi", "ur", "es", "vi", "zh"],
  is_demo: true,
};

const ALL_DAY_OPEN: [string, string][] = [["11:00", "22:00"]];

export const spiceGardenKnowledge: PromptKnowledge = {
  hours: {
    mon: ALL_DAY_OPEN,
    tue: ALL_DAY_OPEN,
    wed: ALL_DAY_OPEN,
    thu: ALL_DAY_OPEN,
    fri: ALL_DAY_OPEN,
    sat: ALL_DAY_OPEN,
    sun: ALL_DAY_OPEN,
  },
  faqs: [
    {
      q: "Where do I park?",
      a: "There is free parking in the lot in front of the restaurant.",
    },
    {
      q: "Do you have vegetarian or halal options?",
      a: "Yes. We have vegetarian dishes, and all of our meat is halal.",
    },
    {
      q: "Do you cater for parties of 40?",
      a: "Yes. We take catering orders for 40 or more people. Leave your date and head count and the owner will call you back.",
    },
  ],
  notes:
    "Phone requests are for pickup only. We do not take delivery orders by phone. No payment is taken over the phone.",
};

export const spiceGardenCatalog: PromptCatalogItem[] = [
  // Starters
  {
    name: "Vegetable Samosa",
    description: "Two crispy pastries filled with spiced potatoes and peas. Vegetarian.",
    price_cents: 599,
    category: "Starters",
    active: true,
  },
  {
    name: "Onion Bhaji",
    description: "Crispy spiced onion fritters. Vegetarian.",
    price_cents: 649,
    category: "Starters",
    active: true,
  },
  {
    name: "Chicken 65",
    description: "Spicy fried chicken bites with curry leaves. Halal.",
    price_cents: 999,
    category: "Starters",
    active: true,
  },
  // Mains
  {
    name: "Butter Chicken",
    description: "Tandoori chicken in a creamy tomato and butter gravy. Halal.",
    price_cents: 1499,
    category: "Mains",
    active: true,
  },
  {
    name: "Chicken Biryani",
    description: "Fragrant basmati rice with spiced chicken. Halal.",
    price_cents: 1399,
    category: "Mains",
    active: true,
  },
  {
    name: "Vegetable Biryani",
    description: "Fragrant basmati rice with mixed vegetables. Vegetarian.",
    price_cents: 1199,
    category: "Mains",
    active: true,
  },
  {
    name: "Palak Paneer",
    description: "Cottage cheese cubes in a creamy spinach gravy. Vegetarian.",
    price_cents: 1299,
    category: "Mains",
    active: true,
  },
  {
    name: "Lamb Rogan Josh",
    description: "Slow-cooked lamb in a rich spiced gravy. Halal.",
    price_cents: 1699,
    category: "Mains",
    active: true,
  },
  {
    name: "Chana Masala",
    description: "Chickpeas in a spiced tomato and onion gravy. Vegetarian.",
    price_cents: 1099,
    category: "Mains",
    active: true,
  },
  // Breads
  {
    name: "Garlic Naan",
    description: "Tandoor-baked flatbread with garlic and butter. Vegetarian.",
    price_cents: 349,
    category: "Breads",
    active: true,
  },
  {
    name: "Butter Naan",
    description: "Soft tandoor-baked flatbread brushed with butter. Vegetarian.",
    price_cents: 299,
    category: "Breads",
    active: true,
  },
  {
    name: "Tandoori Roti",
    description: "Whole wheat flatbread baked in the tandoor. Vegetarian.",
    price_cents: 249,
    category: "Breads",
    active: true,
  },
  // Sides
  {
    name: "Raita",
    description: "Cool yogurt with cucumber and spices. Vegetarian.",
    price_cents: 299,
    category: "Sides",
    active: true,
  },
  {
    name: "Mango Chutney",
    description: "Sweet and tangy mango relish. Vegetarian.",
    price_cents: 199,
    category: "Sides",
    active: true,
  },
  // Drinks
  {
    name: "Mango Lassi",
    description: "Sweet mango yogurt drink. Vegetarian.",
    price_cents: 449,
    category: "Drinks",
    active: true,
  },
  {
    name: "Masala Chai",
    description: "Spiced Indian tea with milk. Vegetarian.",
    price_cents: 249,
    category: "Drinks",
    active: true,
  },
];
