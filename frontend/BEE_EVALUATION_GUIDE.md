# Bee React Practical Evaluation Guide

This guide describes the React frontend as it exists in this project. The frontend is a Vite application and the Express/MongoDB backend remains in `../backend`.

## 1. Syllabus audit

| Topic | Implemented? | File name | Component/function | Explanation | Likely viva question |
|---|---|---|---|---|---|
| React introduction | Yes | `src/main.jsx` | `createRoot` | React renders the application into the `#root` element in `index.html`. The UI is split into functional components. | What does React help us build? |
| JSX | Yes | `src/App.jsx` and `src/pages/*.jsx` | Functional components | JSX describes the UI using familiar HTML-like syntax inside JavaScript. Expressions use `{}` and component attributes use React conventions such as `className`. | Is JSX HTML? |
| Virtual DOM | React internal | `src/main.jsx` | React rendering | The Virtual DOM is an internal React representation. React compares render results and updates the browser DOM; this project does not implement a Virtual DOM itself. | What does the Virtual DOM do? |
| React Fragments | Yes | `src/pages/Home.jsx` | `Home` | The `<>...</>` fragment returns several sibling sections without adding an unnecessary wrapper element. | Why use a Fragment instead of a `div`? |
| JSX transformation / Babel | Yes, via Vite tooling | `vite.config.js`, `package.json` | `@vitejs/plugin-react` | Vite and the React plugin handle JSX during development/build. The standard plugin setup uses esbuild for JSX transformation and Babel tooling for React Fast Refresh/custom Babel options. There is no reason to install Babel separately for this app. | Why can the browser run JSX even though browsers do not understand JSX directly? |
| Conditional rendering | Yes | `src/pages/Home.jsx`, `src/pages/RestaurantDetails.jsx`, `src/components/Navbar.jsx` | `Home`, `RestaurantDetails`, `Navbar` | Conditional expressions render loading indicators, errors, empty states, search matches, favorites, owner tools, customer rating controls, and login/logout UI. | How does React conditionally show the owner dashboard? |
| `useState()` | Yes | `src/pages/Home.jsx`, `src/pages/Login.jsx`, `src/pages/Register.jsx`, `src/pages/RestaurantDetails.jsx` | Page components | Local state holds changing UI data, such as a filter, form value, API result, request error, or rating. State updates cause React to render the new UI. | What happens when a state setter runs? |
| Multiple state variables | Yes | `src/pages/Home.jsx` | `Home` | Separate state values hold restaurants, user name, budget, vibe, search, sort, loading, errors, owner records, and owner form drafts. | Why split state by purpose? |
| `useEffect()` | Yes | `src/pages/Home.jsx`, `src/pages/ExploreRestaurants.jsx`, `src/pages/RestaurantDetails.jsx`, `src/pages/RestaurantMap.jsx`, `src/context/*.jsx` | API/map effects | Effects load API data when a page or route ID changes, retrieve favorites when the user changes, and create/destroy the Leaflet map. Dependencies are listed explicitly; asynchronous requests use cleanup flags where stale results could overwrite newer state. | What does the dependency array control? |
| `useContext()` | Yes | `src/context/useAuth.js`, `src/context/useFavorites.js` | `useAuth`, `useFavorites` | The hooks call `useContext` to read account and favorite state without passing it through every unrelated component. | How does `useContext` get a value? |
| Parent-to-child props | Yes | `src/pages/Home.jsx`, `src/pages/ExploreRestaurants.jsx`, `src/components/RestaurantGrid.jsx`, `src/components/RestaurantCard.jsx` | `RestaurantGrid`, `RestaurantCard` | Pages pass a restaurant list to `RestaurantGrid`; the grid passes each restaurant object to `RestaurantCard` as the `restaurant` prop. | How does a card receive its restaurant data? |
| Props drilling | Yes, small meaningful example | `src/pages/Home.jsx`, `src/components/RestaurantGrid.jsx` | `Home` → `RestaurantGrid` → `RestaurantCard` | Home filters its restaurant data, passes the list through the reusable grid, and the grid passes each item onward to a card. Context is used for genuinely global auth/favorites data instead. | What is props drilling, and when might Context be preferable? |
| `createContext()` | Yes | `src/context/auth-context-value.js`, `src/context/favorites-context-value.js` | `AuthContext`, `FavoritesContext` | Each file creates a context for values shared across route components. | What does `createContext` create? |
| Context Provider | Yes | `src/context/AuthContext.jsx`, `src/context/FavoritesContext.jsx`, `src/App.jsx` | `AuthProvider`, `FavoritesProvider` | `App` wraps the router with both providers. Their Provider values make current user/auth actions and the favorites list/actions available to descendants. | Why are providers placed above `Routes`? |
| Global state | Yes | `src/context/AuthContext.jsx`, `src/context/FavoritesContext.jsx` | Providers | Auth context shares `user`, `login`, `register`, `logout`, and `isAuthenticated`. Favorites context shares the current user's favorites, loading/error values, and `toggleFavorite`. | Which state belongs globally rather than in one page? |
| Controlled forms | Yes | `src/pages/Login.jsx`, `src/pages/Register.jsx`, `src/pages/Home.jsx`, `src/pages/RestaurantDetails.jsx` | Form components | Text, select, radio, and numeric inputs use React state with `value` and `onChange`. Owner edit and dish forms are controlled too. Browser file inputs remain browser-managed; the selected file is read on submit and appended to `FormData`. | What makes an input controlled? |
| Synthetic events | Yes | `src/components/Navbar.jsx`, `src/components/RestaurantCard.jsx`, `src/pages/*.jsx` | `onChange`, `onClick`, `onSubmit` handlers | React event handlers receive React's cross-browser Synthetic Event. Examples read `event.target.value`, call `event.preventDefault()` for forms, and stop card navigation with `event.stopPropagation()` for a nested button. No custom event class is needed. | What does `preventDefault()` do in a submit handler? |
| Form validation | Yes | `src/pages/Register.jsx`, `src/pages/Home.jsx`, `src/pages/RestaurantDetails.jsx` | Submit handlers | Native required/email/number constraints are combined with application checks for name length, password length, budget, dish price, and review-comment length. API validation messages are displayed. | Why validate on the client and on the server? |
| `BrowserRouter` | Yes | `src/App.jsx` | `App` | Browser history URLs are handled by React Router. | What does `BrowserRouter` provide? |
| `Routes` and `Route` | Yes | `src/App.jsx` | `App` | Routes map `/`, `/explore`, `/restaurant/:id`, `/map`, `/login`, and `/register` to their pages. A wildcard route renders `NotFound`. | What does a `Route` connect? |
| `Link` / `NavLink` | Yes | `src/components/Navbar.jsx`, `src/components/Footer.jsx`, `src/pages/*.jsx` | Navigation elements | These client-side links navigate without a full-page reload. | Why use `Link` instead of a normal anchor for internal navigation? |
| `useNavigate()` | Yes | `src/components/Navbar.jsx`, `src/components/RestaurantCard.jsx`, `src/pages/Login.jsx`, `src/pages/Register.jsx` | Search, card and auth handlers | Code navigates after a search, card selection, login, or registration. | When would you use `useNavigate`? |
| `useParams()` | Yes | `src/pages/RestaurantDetails.jsx` | `RestaurantDetails` | Reads the `id` from `/restaurant/:id`, and the detail effect reloads restaurant data when that parameter changes. | How does the details page know which restaurant to load? |
| Nested routes | Not used; not needed | `src/App.jsx` | Top-level `Routes` | The app has no child route layouts, so adding nested routes only to demonstrate syntax would add complexity. Shared layout is provided directly around `Routes`. | When would nested routes be useful? |
| Shared layout | Yes | `src/App.jsx`, `src/components/Navbar.jsx`, `src/components/Footer.jsx` | `App` | Navbar and Footer surround every route. The home navbar overlays the hero, while other routes use the shared green top bar styling. | How are common page elements reused? |
| Axios instance | Yes | `src/services/api.js` | `api` | One Axios instance uses the relative `/api` base URL. Vite proxies `/api` and `/uploads` to the Express server at `http://localhost:3001` during development. | Why create one shared Axios instance? |
| Axios request interceptor | Yes | `src/services/api.js` | Request interceptor | Reads `restaurant_vibe_picker_token` from `sessionStorage` and attaches `Authorization: Bearer ...` when a token exists. | How does a protected request include the JWT? |
| Axios response interceptor | Yes | `src/services/api.js` | Response interceptor | A 401 clears both matching session keys and sends `restaurant-auth-expired`, which clears the in-memory auth context. Other errors are rejected for the page to display. | What does the response interceptor do for a 401? |
| API service functions | Yes | `src/services/authService.js`, `src/services/restaurantService.js`, `src/services/userService.js`, `src/services/reviewService.js` | Service functions | API details are grouped by feature and each function returns the backend's `data` value without inventing a response format. | Why keep requests out of large UI components? |
| HTTP methods | Yes | `src/services/*.js` | `get`, `post`, `patch`, `put`, `delete` | The app uses GET for reads, POST for login/register/create/favorite-add/image upload, PATCH for owner edits, PUT for customer review upsert, and DELETE for favorite removal. | Which request changes a customer's rating? |
| Loading and error states | Yes | `src/pages/*.jsx`, `src/components/Loading.jsx`, `src/components/ErrorMessage.jsx` | API pages | Pages display loading indicators and useful API errors; Home, Explore, and Favorites also show empty states. Map tile availability still depends on network access to OpenStreetMap. | How does the UI behave when an API request fails? |
| JWT session | Yes | `src/context/AuthContext.jsx`, `src/services/api.js` | Auth context and Axios interceptors | Login/register store only token and public user data under the existing session keys; passwords are never persisted. Logout clears them. A 401 expires the local session. | Where is the token stored and when is it removed? |
| Role-specific UI | Yes | `src/pages/Home.jsx`, `src/pages/RestaurantDetails.jsx`, `src/components/Navbar.jsx` | Owner dashboard and customer review form | Owner management is shown only for owner users; ratings are offered only to customer users. The backend remains the authority for permissions. | Is hiding an owner button enough to secure an endpoint? |
| Leaflet map | Yes | `src/pages/RestaurantMap.jsx`, `src/main.jsx` | `RestaurantMap` | Leaflet is initialized in an effect, map data is filtered by name/cuisine/vibe/description, markers have safe DOM-built popups, demo coordinates are deterministic, reset clears search, and cleanup removes the map. | Why does the map effect have a cleanup function? |
| Restaurant images | Yes | `src/services/api.js`, `src/pages/Home.jsx`, `src/pages/RestaurantMap.jsx` | `resolveImageUrl`, `uploadRestaurantImage` | Relative uploaded image paths use the Vite `/uploads` proxy. Owner upload uses `FormData` with the exact field name `image`; Axios/browser sets the multipart boundary. | Why should we not manually set multipart Content-Type? |

## 2. Project structure

```text
frontend/
├── index.html
├── package.json
├── package-lock.json
├── vite.config.js
├── README.md
├── BEE_EVALUATION_GUIDE.md
├── public/
│   └── images/
│       └── hero-banner.jpg
└── src/
    ├── App.jsx
    ├── main.jsx
    ├── index.css
    ├── App.css
    ├── assets/                 # Vite starter assets; not used by app UI
    ├── components/
    │   ├── ErrorMessage.jsx
    │   ├── Footer.jsx
    │   ├── Loading.jsx
    │   ├── Navbar.jsx
    │   ├── RestaurantCard.jsx
    │   └── RestaurantGrid.jsx
    ├── context/
    │   ├── AuthContext.jsx
    │   ├── FavoritesContext.jsx
    │   ├── auth-context-value.js
    │   ├── favorites-context-value.js
    │   ├── useAuth.js
    │   └── useFavorites.js
    ├── pages/
    │   ├── ExploreRestaurants.jsx
    │   ├── Home.jsx
    │   ├── Login.jsx
    │   ├── NotFound.jsx
    │   ├── Register.jsx
    │   ├── RestaurantDetails.jsx
    │   └── RestaurantMap.jsx
    └── services/
        ├── api.js
        ├── authService.js
        ├── restaurantService.js
        ├── reviewService.js
        └── userService.js
```

`src/App.css` and `src/assets/` are unused Vite starter files and are not required at runtime.

## 3. Application entry and routing

`index.html` supplies the `root` element. `src/main.jsx` imports the global application stylesheet and Leaflet stylesheet, then calls `createRoot(document.getElementById("root")).render(...)`. `StrictMode` helps surface unsafe side effects during development.

`src/App.jsx` wraps all pages in `BrowserRouter`, then `AuthProvider` and `FavoritesProvider`. It renders a shared `Navbar`, the route selected by `Routes`, and a shared `Footer`. Paths are:

- `/` — Home
- `/explore` — Explore Restaurants
- `/restaurant/:id` — Restaurant Details (`useParams` reads `id`)
- `/map` — Restaurant Map
- `/login` — Login
- `/register` — Register
- Any other path — NotFound

There are no nested routes because pages do not need nested route segments. The shared layout is straightforward and uses the same providers around the route table. Vite serves `index.html` for a development nested-route refresh; a production static host must also be configured with an SPA fallback to `index.html`.

## 4. Components, state, and props

- `Navbar` uses `useAuth`, local search state, `NavLink`, `Link`, and `useNavigate`. It displays login or logout based on the global user.
- `Footer` is shared across routes and uses internal `Link`s.
- `Home` loads restaurant and owner data, and manages vibe, budget, search, sort, owner form drafts, loading, and error state.
- `ExploreRestaurants` loads a searchable listing.
- `RestaurantDetails` loads the selected ID, menu/dishes, public reviews, the signed-in customer's existing review, and handles customer rating submission.
- `RestaurantMap` bridges React effects with Leaflet, supports search/reset, and removes Leaflet resources on unmount.
- `Login` and `Register` use controlled inputs and report backend errors.
- `RestaurantGrid` receives a `restaurants` prop from Home or Explore and passes each `restaurant` prop to `RestaurantCard`. This is a small practical example of data flowing through component props.
- `RestaurantCard` receives one restaurant, navigates to its details, and uses favorites/auth context for the save-heart action.
- `Loading` and `ErrorMessage` are small reusable display components.

## 5. Context API

`auth-context-value.js` calls `createContext`. `AuthContext.jsx` exports `AuthProvider`, and `useAuth.js` exports a small hook that reads the context with `useContext`. `App` places the provider above the routes. Its value includes the current user, `login`, `register`, `logout`, and `isAuthenticated`. Login and registration use backend responses, then store the JWT and public user object using the existing session storage keys. Logout clears those keys.

`favorites-context-value.js`, `FavoritesContext.jsx`, and `useFavorites.js` follow the same provider/hook pattern for a user's favorite restaurant documents. The provider effect fetches favorites when the authenticated user changes. It exposes the list, loading/error status, and `toggleFavorite`. Favorite data is associated with the current `user.id`; old data is not displayed while a different account is active.

Backend role checks remain authoritative. Context/UI checks improve the experience but are not a security boundary.

## 6. Forms and React events

Login, registration, filters, map search, restaurant search, review rating/comment, owner edits, new restaurant creation, and dish addition use React event handlers. Text/select/radio/number values are kept in state and updated from `event.target.value`. Submit handlers call `event.preventDefault()` to prevent a browser page reload. Clicking a favorite button stops propagation so the card does not also navigate.

React's Synthetic Event is the event object passed to handlers such as `onChange`, `onClick`, and `onSubmit`. For example, `Navbar` reads the search field from `event.target.value`; `Register` uses the event target's `name` to update the matching form field. React normalizes browser events; the app does not create its own Synthetic Event type.

File inputs are an exception to ordinary controlled text fields: browsers do not permit setting a local file value from React. The owner selects a file, and the submit handler appends it to `FormData` under `image`.

## 7. Axios, Express, and MongoDB flow

1. A page or context calls a service function, such as `getRestaurants()` or `saveMyReview()`.
2. The service uses the shared Axios instance in `services/api.js`.
3. During local development, the Axios base path `/api` and image path `/uploads` are proxied by Vite to `http://localhost:3001`.
4. The request interceptor attaches the session JWT as a Bearer token when present.
5. Express receives the same existing API request, checks input/auth/role as applicable, and uses its controller/model to read or update MongoDB.
6. The API returns `{ success: true, data: ... }`; services return the `data` field to the component.
7. React stores the result in state and renders it. Failures are shown via `ErrorMessage`; a 401 clears the session through the Axios response interceptor.

No backend files, API paths, request field names, or response shapes were changed for this frontend audit.

### Endpoints called by the frontend

| Feature | Endpoint(s) |
|---|---|
| Home discovery | `GET /api/restaurants` |
| Explore and search | `GET /api/restaurants` with the existing `search` query |
| Restaurant details | `GET /api/restaurants/:id` |
| Login | `POST /api/auth/login` |
| Registration | `POST /api/auth/register` (`ownerRegistrationCode` is sent only for owner registration) |
| Favorites | `GET /api/users/me/favorites`, `POST /api/users/me/favorites/:restaurantId`, `DELETE /api/users/me/favorites/:restaurantId` |
| Customer review | `GET /api/restaurants/:id/reviews/me`, `PUT /api/restaurants/:id/reviews/me` |
| Owner dashboard | `GET /api/restaurants/mine` |
| Owner create/edit | `POST /api/restaurants`, `PATCH /api/restaurants/:id` |
| Owner image upload | `POST /api/restaurants/:id/image` using multipart field `image` |
| Map | `GET /api/restaurants` |

`GET /api/auth/me` exists in the backend but this frontend does not call it. The authenticated public user returned by login/register is stored for the current browser session; protected API requests are validated by the backend.

## 8. Start and build

Configure MongoDB and the backend environment as documented in `../backend/README.md`.

Start the backend in one terminal:

```powershell
cd C:\Users\ACER\Desktop\beeproject\beeproject\backend
npm install
npm start
```

Start the Vite app in another terminal:

```powershell
cd C:\Users\ACER\Desktop\beeproject\beeproject\frontend
npm install
npm run dev
```

Open `http://localhost:5173`.

Validation commands:

```powershell
npm run build
npm run lint
```

The backend tests can be run separately from `backend/` with `npm test`. A production deployment must provide an API reverse proxy and an SPA fallback; the Vite development proxy is not a production server configuration.
