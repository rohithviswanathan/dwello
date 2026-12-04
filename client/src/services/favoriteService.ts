import api from "./api";

export interface FavoriteProperty {
  id: string;
  title: string;
  description: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  rent: number | string;
  deposit: number | string;
  bedrooms: number;
  bathrooms: number;
  areaSqFt: number;
  propertyType: string;
  furnishing: string;
  status: string;
  images: {
    id: string;
    url: string;
    publicId: string | null;
    isPrimary: boolean;
    sortOrder: number;
    propertyId: string;
    createdAt: string;
  }[];
  landlord?: {
    id: string;
    name: string;
    avatarUrl?: string | null;
  };
  _count?: {
    favorites: number;
    enquiries: number;
  };
}

export interface Favorite {
  id: string;
  propertyId: string;
  createdAt: string;
  property: FavoriteProperty;
}

export interface AddedFavorite {
  id: string;
  propertyId: string;
  createdAt: string;
}

interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data?: T;
}

function unwrapResponse<T>(responseData: ApiResponse<T> | T): T {
  if (
    responseData &&
    typeof responseData === "object" &&
    "data" in responseData &&
    responseData.data !== undefined
  ) {
    return responseData.data;
  }

  return responseData as T;
}

// GET /api/favorites
export async function getMyFavorites(): Promise<Favorite[]> {
  const response = await api.get("/favorites");

  const data = unwrapResponse<{
    favorites: Favorite[];
  }>(response.data);

  return data.favorites;
}

// POST /api/favorites/:propertyId
export async function addFavorite(propertyId: string): Promise<AddedFavorite> {
  const response = await api.post(`/favorites/${propertyId}`);

  const data = unwrapResponse<{
    favorite: AddedFavorite;
  }>(response.data);

  return data.favorite;
}

// DELETE /api/favorites/:propertyId
export async function removeFavorite(propertyId: string): Promise<void> {
  await api.delete(`/favorites/${propertyId}`);
}
