# Blog Platform Backend

Production-grade REST API backend for a blogging platform, built with **Node.js, Express and MongoDB (Mongoose)**, following a strict **MVC architecture**.

## Tech Stack

- **Runtime:** Node.js 18+
- **Framework:** Express 4
- **Database:** MongoDB + Mongoose 8
- **Auth:** JWT (jsonwebtoken)
- **Validation:** Joi
- **File Uploads:** Multer
- **Email:** Nodemailer
- **Security:** helmet, cors, express-rate-limit
- **Password Hashing:** bcryptjs (in dedicated middleware, not a Mongoose hook)

## Folder Structure

```
blog-platform-backend/
├── config/
│   └── db.js                  # MongoDB connection setup
├── controllers/
│   ├── authController.js      # signup, verify email, login
│   ├── userController.js      # get/update profile
│   ├── categoryController.js  # create + list categories (aggregation)
│   ├── postController.js      # full post CRUD + like toggle (aggregation)
│   └── commentController.js   # add / list / delete comments (aggregation)
├── helper/
│   ├── validation.js           # ALL Joi schemas for every model
│   ├── fileHelper.js           # delete/build paths for uploaded files
│   ├── emailHelper.js          # nodemailer transporter + verification email
│   ├── tokenHelper.js          # JWT + email verification token generation
│   └── apiResponse.js          # standardized success/error JSON envelope
├── middleware/
│   ├── hashPassword.js         # standalone bcrypt hashing middleware
│   ├── auth.js                 # protect (JWT) + restrictTo (roles)
│   ├── validate.js             # generic Joi-validation middleware factory
│   ├── uploadMiddleware.js     # multer config (profile pics / post images)
│   └── errorHandler.js         # centralized error handler + 404 handler
├── models/
│   ├── User.js
│   ├── Category.js
│   ├── Post.js
│   └── Comment.js
├── routes/
│   ├── authRoutes.js
│   ├── userRoutes.js
│   ├── categoryRoutes.js
│   ├── postRoutes.js
│   └── commentRoutes.js
├── seeder/
│   └── seed.js                 # seeds an admin user + sample categories
├── uploads/
│   ├── profile/                # uploaded profile pictures
│   └── posts/                  # uploaded post cover images
├── .env                        # environment variables (already filled with defaults)
├── .env.example                # blank template for the above
├── .gitignore
├── app.js                      # Express app: middleware + route mounting
├── server.js                   # entry point: connects DB, starts server
└── package.json
```

## Setup

```bash
npm install
cp .env.example .env   # then fill in real values (Mongo URI, JWT secret, SMTP creds)
npm run dev             # nodemon
# or
npm start                # node
```

Optional: seed an admin user + sample categories:

```bash
npm run seed
```
Seeded admin login: `admin@blogplatform.com` / `Admin@12345`

## Environment Variables (`.env`)

| Variable | Description |
|---|---|
| `PORT` | Port the server listens on |
| `BASE_URL` | Public base URL, used to build the email verification link and file URLs |
| `MONGO_URI` | MongoDB connection string |
| `JWT_SECRET` / `JWT_EXPIRES_IN` | JWT signing secret and token lifetime |
| `EMAIL_TOKEN_EXPIRES_IN_MINUTES` | Email verification link lifetime |
| `SMTP_HOST` / `SMTP_PORT` / `SMTP_USER` / `SMTP_PASS` / `EMAIL_FROM` | Nodemailer SMTP config |
| `MAX_FILE_SIZE_MB` | Max upload size for profile pictures / post images |

## Database Collections

- **users** — name, email, password (hashed), bio, profilePicture, role, isVerified, verificationToken, verificationTokenExpires
- **posts** — title, content, author (ref User), category (ref Category), tags[], coverImage, likes[] (ref User)
- **categories** — name, description, createdBy (ref User)
- **comments** — post (ref Post), author (ref User), content

## API Endpoints

All responses use a consistent envelope: `{ success, message, data?, errors?, meta? }`.

### Auth — `/api/auth`
| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/signup` | Public | Register a user; sends verification email |
| GET | `/verify-email/:token` | Public | Verifies the account via emailed token |
| POST | `/login` | Public | Authenticates via email + password, returns JWT |

### Users — `/api/users`
| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/profile` | Private | Returns logged-in user's profile (bio, picture, post count) via aggregation |
| PUT | `/profile` | Private | Updates name/bio and optionally uploads a new profile picture (`multipart/form-data`, field `profilePicture`) |

### Categories — `/api/categories`
| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/` | Private | Create a category (name + description) |
| GET | `/` | Public | List all categories with `totalPosts` and the posts in each, built entirely via aggregation `$lookup` |

### Posts — `/api/posts`
| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/` | Private | Create a post (title, content, category, tags); author auto-linked. Accepts `multipart/form-data` with optional `coverImage` file |
| GET | `/` | Public | List posts **sorted by number of likes** (aggregation `$addFields` + `$sort`), paginated |
| GET | `/:id` | Public | Single post with author, category, and comments (aggregation) |
| PUT | `/:id` | Private (author only) | Edit title/content/category/tags/cover image |
| DELETE | `/:id` | Private (author/admin) | Delete a post (and its comments + cover image) |
| PATCH | `/:id/like` | Private | Toggle a like on a post |

### Comments — `/api/comments`
| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/:postId` | Private | Add a comment to a post |
| GET | `/post/:postId` | Public | List comments for a post (aggregation) |
| DELETE | `/:id` | Private (author/admin) | Delete a comment |

## Design Notes / Requirements Compliance

- **MVC structure**: Models / Controllers / Routes are strictly separated; `helper/` and `middleware/` hold cross-cutting logic.
- **No `.populate()` and no raw in-memory JS query for reads**: every "fetch/list" endpoint (`getProfile`, `getCategories`, `getPosts`, `getPostById`, `getCommentsForPost`) uses a MongoDB **aggregation pipeline** (`$lookup`, `$addFields`, `$project`, `$sort`, `$map`, `$filter`) to join and shape data server-side.
- **Password hashing** lives in `middleware/hashPassword.js` as standalone Express middleware (`hashPassword`) — **not** a Mongoose `pre('save')` hook — and is only wired into the signup route (never login, since login needs to compare the plain-text password against the stored hash).
- **Joi validation** for every model's write operations lives centrally in `helper/validation.js` and is applied through the generic `middleware/validate.js` factory.
- **File uploads** (`middleware/uploadMiddleware.js`) use disk storage with MIME-type and size restrictions; `helper/fileHelper.js` handles safe deletion of replaced/old files.
- **Every controller function uses explicit `try/catch`** (no `catchAsync`/wrapper utilities), forwarding unexpected errors to the centralized `errorHandler` middleware via `next(err)`.
- **JWT auth** (`middleware/auth.js`) protects private routes and exposes `req.user`; `restrictTo(...)` is available for role-gated routes (e.g. admin-only actions) if needed.

## Postman / Testing Tips

- For `POST /api/posts` and `PUT /api/users/profile`, send `multipart/form-data` (not raw JSON) since they accept file uploads.
- Include `Authorization: Bearer <token>` header for all `Private` routes.
- `tags` can be sent either as a JSON array or a comma-separated string in form-data (e.g. `nodejs,mongodb,api`).
