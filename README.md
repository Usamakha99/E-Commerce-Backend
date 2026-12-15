# V Cloud Tech - CRM & E-commerce Platform

A comprehensive CRM and E-commerce management system with AI Agent marketplace capabilities. Built with modern web technologies for managing products, AI agents, customers, orders, and business operations.

## 🚀 Features

- **Product Management**: Complete CRUD operations for products with categories, brands, tags, pricing, and inventory management
- **AI Agent Marketplace**: Manage AI agents with categories, delivery methods, publishers, and detailed agent profiles
- **Admin Dashboard**: Real-time analytics and statistics for products and AI agents
- **E-commerce Operations**: Product inquiries, customer management, seller management, and order processing
- **Content Management**: Rich text editing, image galleries, document management, and resource links/videos
- **Advanced Search & Filtering**: Multi-criteria search with pagination and sorting
- **Responsive Design**: Modern UI built with React Bootstrap and custom components

## 🛠️ Tech Stack

### Frontend
- **React 18** with Vite
- **React Router** for navigation
- **React Bootstrap** for UI components
- **React Hook Form** for form management
- **Axios** for API calls
- **React Query** for data fetching and caching
- **ApexCharts** for data visualization

### Backend
- **Node.js** with Express.js
- **Sequelize ORM** with PostgreSQL/MySQL
- **JWT** for authentication
- **Multer** for file uploads
- **Node Cron** for scheduled tasks
- **Offline payments** recorded by staff

## 📦 Installation

### Prerequisites
- Node.js (v20+)
- PostgreSQL or MySQL
- npm or yarn

### Backend Setup
```bash
cd backend
npm install
# Configure .env file with database credentials
npm run dev
```

### Frontend Setup
```bash
cd frontend
npm ci --legacy-peer-deps
npm run dev
```

### Security configuration

- SMTP, public account registration, and verification emails are disabled. Existing verified accounts can sign in. Quote requests are saved in the CRM inquiry inbox without sending email.
- For the public quote form, configure `TURNSTILE_SECRET_KEY` and `TURNSTILE_HOSTNAMES` on the API. The storefront widget must submit a token with the `quote` action. The backend creates the `public_form_quotas` table to enforce daily limits across server instances.

- Set backend `CORS_ORIGIN` to the comma-separated, exact origins of the deployed dashboard and any browser storefront. Set frontend `VITE_API_URL` to the API URL before building. The local defaults are `http://localhost:5174` for the dashboard and `http://localhost:5051` for the API. The Vite production build includes a Content Security Policy using the configured API origin.
- Use HTTPS in production. CRM uses HttpOnly session cookies. Put the dashboard and API on the same site to use the default `SameSite=Lax`. For a cross-site deployment, `CRM_COOKIE_SAME_SITE=none` requires HTTPS and browser support for cross-site cookies. Set `CRM_TRUST_PROXY` only to the actual reverse proxy addresses or trusted subnets so IP limits use the correct client IP.
- Set `JWT_SECRET` to a strong random secret. The backend creates the `auth_sessions` table during startup, so the database role needs permission to create it on the first deploy. Existing sessions require a fresh login. Review existing elevated accounts before deployment and assign staff roles through an authorized administrative process.
- CRM accepts offline orders with cash, bank transfer, or check. Staff manage payment status in CRM. Reconcile historical online payments through their original provider.
- Manual import triggers use authenticated `POST` requests under `/api/cron`. Existing in-process schedules still run automatically. Carts require a signed-in customer account. Checkout uses the current catalog price and the previously configured defaults of 10% tax and $10 shipping, calculated on the server.
- Rate limits use memory per server instance. Multiple instances need shared limits at the proxy or a shared rate-limit store. Run the backend regression checks with `cd backend` and `node --test test/security.test.js`.

## 📁 Project Structure

```
CRM/
├── backend/          # Express.js API server
│   ├── controllers/  # Route controllers
│   ├── models/       # Sequelize models
│   ├── routes/       # API routes
│   └── middleware/   # Custom middleware
├── frontend/         # React application
│   ├── src/
│   │   ├── app/      # Page components
│   │   ├── components/ # Reusable components
│   │   ├── http/     # API service layer
│   │   └── assets/   # Static assets
└── README.md
```

## 🔑 Key Modules

- **Products**: Full product lifecycle management
- **AI Agents**: AI tool marketplace with detailed profiles
- **Categories & Tags**: Hierarchical categorization system
- **Dashboard**: Analytics and business insights
- **User Management**: Authentication and authorization
- **File Management**: Image and document handling

## 📝 License

ISC

## 👥 Contributors

V Cloud Tech Team
