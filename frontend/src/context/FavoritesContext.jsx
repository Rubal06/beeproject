import { useEffect, useState } from "react";
import { FavoritesContext } from "./favorites-context-value";
import { useAuth } from "./useAuth";
import * as userService from "../services/userService";

export function FavoritesProvider({ children }) {
  const { user } = useAuth();
  const [favoriteState, setFavoriteState] = useState({ userId: null, items: [], error: "" });
  const favorites = user && favoriteState.userId === user.id ? favoriteState.items : [];
  const error = user && favoriteState.userId === user.id ? favoriteState.error : "";
  const loading = Boolean(user && favoriteState.userId !== user.id);

  useEffect(() => {
    let active = true;
    if (!user) return undefined;
    userService.getFavorites()
      .then((items) => {
        if (active) setFavoriteState({ userId: user.id, items, error: "" });
      })
      .catch((requestError) => {
        if (active) setFavoriteState({ userId: user.id, items: [], error: requestError.response?.data?.error?.message || requestError.message });
      });
    return () => { active = false; };
  }, [user]);

  const toggleFavorite = async (id) => {
    if (!user) throw new Error("Sign in to save favorite restaurants.");
    const exists = favorites.some((item) => String(item.id) === String(id));
    try {
      const items = exists
        ? await userService.removeFavorite(id)
        : await userService.addFavorite(id);
      setFavoriteState({ userId: user.id, items, error: "" });
    } catch (requestError) {
      setFavoriteState({
        userId: user.id,
        items: favorites,
        error: requestError.response?.data?.error?.message || requestError.message
      });
      throw requestError;
    }
  };

  return (
    <FavoritesContext.Provider value={{ favorites, toggleFavorite, error, loading }}>
      {children}
    </FavoritesContext.Provider>
  );
}
