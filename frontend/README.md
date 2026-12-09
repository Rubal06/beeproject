# Restaurant Vibe Picker React Frontend

This React/Vite frontend communicates with the unchanged Express and MongoDB backend in `../backend`.

## Requirements

- Node.js and npm
- MongoDB configured for the backend
- Backend running on port 3001

## Start the backend

```powershell
cd ..\backend
npm install
npm start
```

## Start the frontend

```powershell
npm install
npm run dev
```

Open `http://localhost:5173`. Vite proxies `/api` and `/uploads` to `http://localhost:3001`.

## Build

```powershell
npm run build
npm run preview
```

## Dependencies

- React 18
- React Router DOM 6
- Axios
- Leaflet
- Vite

Authentication uses the existing session storage keys `restaurant_vibe_picker_token` and `restaurant_vibe_picker_user`.
