import { useContext } from "react";
import { FavoritesContext } from "./favorites-context-value";

export function useFavorites() {
  return useContext(FavoritesContext);
}
