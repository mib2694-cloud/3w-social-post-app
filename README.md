# 3W Social Post App

A MERN mini social feed built for the 3W Full Stack Internship Assignment.

## Features
- Email/password signup and login (JWT)
- Create text posts, image posts, or both
- Public feed with author, post date, likes and comments
- Like/unlike and add comments
- Usernames are stored with likes and comments
- Responsive React UI using plain CSS (no Tailwind)
- Exactly two MongoDB collections: `users` and `posts`
- Pagination endpoint for the feed

## Requirements
- Node.js 18+
- MongoDB local or MongoDB Atlas connection string

## 1. Run the backend

```bash
cd backend
cp .env.example .env
# Edit .env and set MONGO_URI and JWT_SECRET
npm install
npm run dev
```

Backend runs at `http://localhost:5000`.

## 2. Run the frontend

In another terminal:

```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

Open the Vite URL shown in the terminal (usually `http://localhost:5173`).

## Environment variables

### backend/.env
- `PORT=5000`
- `MONGO_URI=mongodb://127.0.0.1:27017/threew_social`
- `JWT_SECRET=replace-with-a-long-random-secret`
- `CLIENT_URL=http://localhost:5173`

### frontend/.env
- `VITE_API_URL=http://localhost:5000/api`

## API overview
- `POST /api/auth/signup`
- `POST /api/auth/login`
- `GET /api/auth/me` (authenticated)
- `GET /api/posts?page=1&limit=10`
- `POST /api/posts` (authenticated; multipart fields: `text`, optional `image`)
- `POST /api/posts/:id/like` (authenticated)
- `POST /api/posts/:id/comments` (authenticated; JSON `{ "text": "..." }`)

## Database design
Only two collections are used:
1. `users`: name, email, password hash, timestamps
2. `posts`: author snapshot, text, image path, likes array and comments array

Likes and comments are embedded in each post, so no extra collections are created.

## Deployment notes
- Database: create a MongoDB Atlas database and set `MONGO_URI` on Render.
- Backend: deploy the `backend` folder to Render; set `CLIENT_URL` to your deployed frontend URL.
- Frontend: deploy the `frontend` folder to Vercel or Netlify; set `VITE_API_URL` to `https://YOUR-RENDER-SERVICE.onrender.com/api`.
- This starter stores uploaded images in `backend/uploads`. Render's local filesystem may be ephemeral. For reliable production image hosting, connect Cloudinary or another object-storage provider before final deployment.
- Set `JWT_SECRET` to a long, random value. Never commit `.env` files.

## Before submission
1. Test signup, login, text post, image post, likes and comments with two accounts.
2. Confirm the deployed frontend can reach the deployed backend.
3. Add your public GitHub repository URL and deployed URLs to your submission form.
