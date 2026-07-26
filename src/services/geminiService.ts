import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });

export interface Recommendation {
  name: string;
  price: number;
  reason: string;
  restaurantId?: string;
  itemId?: string;
}

export async function getPersonalizedRecommendation(
  userProfile: { displayName?: string | null; loyaltyPoints?: number },
  restaurants: { id: string; name: string; category: string; description?: string; rating?: string | number }[],
  pastOrders: { items: { name: string }[]; total: number }[]
): Promise<Recommendation> {
  const model = "gemini-3-flash-preview";
  
  const userName = userProfile?.displayName || 'Elite Guest';
  const points = userProfile?.loyaltyPoints || 0;
  
  // Format restaurant data for context
  const restaurantContext = restaurants.map(r => ({
    id: r.id,
    name: r.name,
    category: r.category,
    description: r.description,
    rating: r.rating
  }));

  const orderHistoryContext = pastOrders.slice(0, 5).map(o => ({
    items: o.items.map(i => i.name),
    total: o.total
  }));

  const prompt = `You are Nocturne AI, an elite culinary concierge for CraveDash. 
  A guest named ${userName} with ${points} loyalty points is looking for a recommendation.
  
  User Profile: ${JSON.stringify(userProfile)}
  Recent Orders: ${JSON.stringify(orderHistoryContext)}
  Available Restaurants: ${JSON.stringify(restaurantContext)}
  
  Analyze the user's preference patterns (e.g. favorite categories, expensive vs cheap orders) and the current curated collection.
  Suggest ONE specific dish from one of the restaurants provided.
  
  Return a JSON object in the following format:
  {
    "name": "Exact dish name (e.g. Spicy Miso Ramen)",
    "price": numerical price,
    "reason": "A sophisticated, personalized 1-sentence explanation mentioning their name or specific past preference",
    "restaurantId": "The ID of the restaurant from context",
    "itemId": "A generated ID if item ID is not in context (e.g. 'dish-name-sanitized')"
  }
  
  Be witty, minimalist, and upscale in your tone.`;

  try {
    const response = await ai.models.generateContent({
      model,
      contents: [{ parts: [{ text: prompt }] }],
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            name: { type: Type.STRING },
            price: { type: Type.NUMBER },
            reason: { type: Type.STRING },
            restaurantId: { type: Type.STRING },
            itemId: { type: Type.STRING }
          },
          required: ["name", "price", "reason", "restaurantId"]
        }
      }
    });

    const result = JSON.parse(response.text || '{}');
    return result;
  } catch (error) {
    console.error("Gemini Recommendation Error:", error);
    throw error;
  }
}

export async function getRestaurantMenuSuggestion(
  userProfile: { displayName?: string | null; loyaltyPoints?: number },
  restaurant: { name: string; category: string; description?: string },
  menuItems: { id: string; name: string; description: string; price: number; category: string }[],
  pastOrders: { items: { name: string }[]; total: number }[]
): Promise<Recommendation> {
  const model = "gemini-3-flash-preview";
  
  const userName = userProfile?.displayName || 'Elite Guest';
  
  const menuContext = menuItems.map(i => ({
    id: i.id,
    name: i.name,
    description: i.description,
    price: i.price,
    category: i.category
  }));

  const orderHistoryContext = pastOrders.slice(0, 5).map(o => ({
    items: o.items.map(i => i.name),
    total: o.total
  }));

  const prompt = `You are Nocturne AI, an elite culinary concierge.
  A guest named ${userName} is dining at ${restaurant.name} (${restaurant.category}).
  
  Restaurant Description: ${restaurant.description || 'Exclusive dining'}
  Menu Items: ${JSON.stringify(menuContext)}
  Guest's Recent Orders: ${JSON.stringify(orderHistoryContext)}
  
  Analyze the guest's past flavors and the current menu. 
  Suggest the BEST dish from this specific menu for them.
  
  Return a JSON object:
  {
    "name": "Exact item name from menu",
    "price": numerical price,
    "reason": "A sophisticated, personalized 1-sentence reason",
    "itemId": "The ID of the item from the menu context"
  }
  
  Tone: Upscale, minimalist, evocative.`;

  try {
    const response = await ai.models.generateContent({
      model,
      contents: [{ parts: [{ text: prompt }] }],
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            name: { type: Type.STRING },
            price: { type: Type.NUMBER },
            reason: { type: Type.STRING },
            itemId: { type: Type.STRING }
          },
          required: ["name", "price", "reason", "itemId"]
        }
      }
    });

    const result = JSON.parse(response.text || '{}');
    return result;
  } catch (error) {
    console.error("Gemini Menu Suggestion Error:", error);
    throw error;
  }
}
