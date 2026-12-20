/**
 * What FoodLoop simulates, and what the official Swiggy MCP docs say exists.
 * Documentation read on 20 December 2026. FoodLoop makes NO calls to Swiggy.
 */
export const DOCS = {
  home: 'https://mcp.swiggy.com/builders/docs/',
  food: 'https://mcp.swiggy.com/builders/docs/reference/food/',
  instamart: 'https://mcp.swiggy.com/builders/docs/reference/instamart/',
  access: 'https://mcp.swiggy.com/builders/docs/operate/access/',
  manifest: 'https://github.com/Swiggy/swiggy-mcp-server-manifest',
}

export interface Capability {
  feature: string
  /** Documented tools that could support it, or null when the pages we read list none. */
  tools: string[] | null
  docs?: string
  note: string
}

export const CAPABILITIES: Capability[] = [
  {
    feature: 'Browse restaurant menus',
    tools: ['search_restaurants', 'get_restaurant_menu', 'search_menu'],
    docs: DOCS.food,
    note: 'Consumer menus. No surplus or end-of-day listings are documented.',
  },
  {
    feature: 'Order and track food',
    tools: ['update_food_cart', 'place_food_order', 'track_food_order'],
    docs: DOCS.food,
    note: 'Places real Swiggy orders. No tool for setting a rescue price is documented.',
  },
  {
    feature: 'Order groceries',
    tools: ['search_products', 'update_cart', 'checkout'],
    docs: DOCS.instamart,
    note: 'Consumer product search, cart and checkout only.',
  },
  {
    feature: 'Restaurant surplus and pricing',
    tools: null,
    note: 'No partner-side tools documented. Needs a Swiggy partnership or a direct link to outlets.',
  },
  {
    feature: 'Instamart stock and expiry dates',
    tools: null,
    note: 'No inventory, batch or expiry data documented.',
  },
  {
    feature: 'NGO donations and logistics',
    tools: null,
    note: 'No donation tools documented. Needs NGO onboarding and separate logistics.',
  },
]
