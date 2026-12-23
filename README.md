<div align="center">

# CampusSpend-Android

**Smart Expense Tracking & Management for the Modern Campus**

*A comprehensive mobile platform designed to help students track expenses, manage budgets, and optimize their campus spending effortlessly.*

<!-- Professional Badges -->
[![License](https://img.shields.io/badge/License-MIT-blue.svg)](https://opensource.org/licenses/MIT)
[![Version](https://img.shields.io/badge/Version-1.0.0-success.svg)](https://github.com/)
[![Build Status](https://img.shields.io/badge/Build-Passing-brightgreen.svg)](https://github.com/)
[![Top Language](https://img.shields.io/badge/Top_Language-TypeScript-blue.svg)](https://github.com/)
[![Deployment Status](https://img.shields.io/badge/Deployment-Live-success.svg)](https://docflow-2026.vercel.app/)

</div>

---

# Table of Contents
<details>
<summary>Click to expand</summary>

- [Overview](#overview)
- [Problem Statement](#problem-statement)
- [Solution](#solution)
- [Key Features](#key-features)
- [Screenshots](#screenshots)
- [Tech Stack](#tech-stack)
- [Architecture](#architecture)
- [Folder Structure](#folder-structure)
- [API Endpoints](#api-endpoints)
- [Installation](#installation)
- [Environment Variables](#environment-variables)
- [Running the Project](#running-the-project)
- [Project Workflow](#project-workflow)
- [Security Features](#security-features)
- [Performance Optimizations](#performance-optimizations)
- [Scalability](#scalability)
- [Challenges Faced](#challenges-faced)
- [Lessons Learned](#lessons-learned)
- [Future Roadmap](#future-roadmap)
- [Contributing](#contributing)
- [License](#license)
- [Acknowledgements](#acknowledgements)

</details>

---

# Overview

**CampusSpend-Android** is a fully functional, mobile-first financial management application tailored specifically for college and university students. 

Designed for students who struggle to track multiple micro-transactions on and off campus, this platform acts as a centralized financial hub. It was built to solve the modern student's dilemma of budget mismanagement by providing actionable insights, seamless categorization, and an intuitive user interface.

---

# Problem Statement

College students frequently experience financial friction due to managing limited incomes, multiple spending categories (tuition, dining, rent, social), and an inability to visualize their monthly burn rate. Existing financial apps are either overly complex, designed for professionals with mortgages, or fail to cater to the micro-economy of campus life.

---

# Solution

CampusSpend-Android bridges this gap by offering a streamlined, mobile-optimized experience that allows students to log expenses in seconds, set micro-budgets (e.g., "Dining Hall," "Coffee Shop"), and receive real-time visual analytics on their spending habits. By reducing the friction of expense logging, students gain control over their financial health.

---

# Key Features

*   🎯 **AI-Powered Receipt Scanning:** Utilizes Google Generative AI to automatically parse and categorize expenses from uploaded receipts.
*   📊 **Visual Analytics Dashboard:** Interactive charts and graphs powered by Recharts to visualize spending trends over time.
*   🔒 **Secure Authentication:** JWT-based authentication with bcrypt password hashing ensures student financial data remains private.
*   ⚡ **Cross-Platform Mobile App:** Built with Capacitor to deliver a native Android experience using modern web technologies.
*   📱 **Responsive UI:** A beautiful, responsive interface utilizing TailwindCSS, Material-UI, and Radix UI components.
*   🤖 **Automated PDF Reports:** Generate and download detailed financial reports using jsPDF.

---

# Screenshots

<details>
<summary><b>View Screenshots</b></summary>

*Add your application screenshots here (e.g., Dashboard, Login Screen, Analytics View)*

</details>

---

# Tech Stack

| Category | Technology |
| :--- | :--- |
| **Frontend** | React 18, Vite, TailwindCSS, Material-UI, Radix UI, Framer Motion |
| **Backend** | Node.js, Express.js |
| **Database** | PostgreSQL (`pg`) |
| **Authentication** | JSON Web Tokens (JWT), Bcrypt.js |
| **AI/ML** | Google Generative AI SDK (`@google/generative-ai`) |
| **Mobile Runtime**| Capacitor (Android/iOS) |
| **Charting** | Recharts |
| **File Handling** | Multer, jsPDF |

---

# Architecture

**Brief Explanation:**
The application follows a modern client-server architecture. The mobile wrapper (Capacitor) interfaces with a RESTful Node.js backend API. Requests are authenticated using JWT. The backend processes business logic, utilizes Google AI for receipt parsing, and interacts securely with a PostgreSQL database.

---

# Folder Structure

```text
CampusSpend-Android/
├── back-end/               # Node.js/Express backend API
│   ├── src/                # Controllers, Routes, Models
│   └── package.json        # Backend dependencies
├── front-end/              # React/Vite frontend interface
│   ├── src/                # Components, Pages, Assets
│   └── package.json        # Frontend dependencies
├── android/                # Capacitor Android native project
├── README.md               # Project documentation
├── Acknowledgements.txt    # Legal disclaimers & licenses
└── .gitignore              # Ignored files
```

---

# API Endpoints

| Method | Endpoint | Description | Authentication Required |
| :--- | :--- | :--- | :---: |
| `POST` | `/api/auth/register` | Register a new student account | 🔴 No |
| `POST` | `/api/auth/login` | Authenticate user and receive JWT | 🔴 No |
| `GET` | `/api/expenses` | Retrieve user's expense history | 🟢 Yes |
| `POST` | `/api/expenses` | Add a new manual expense | 🟢 Yes |
| `POST` | `/api/expenses/scan` | Upload a receipt for AI processing | 🟢 Yes |
| `GET` | `/api/analytics` | Fetch spending data for charts | 🟢 Yes |

---

# Installation

## Clone Repository

```bash
git clone https://github.com/yourusername/CampusSpend-Android.git
cd CampusSpend-Android
```

## Backend Setup

```bash
cd back-end
npm install
npm run dev
```

## Frontend Setup

```bash
cd front-end
npm install
npm run dev
```

---

# Environment Variables

Create a `.env` file in both `back-end` and `front-end` directories.

**back-end/.env**
```env
PORT=5000
DATABASE_URL=postgresql://user:password@localhost:5432/campusspend
JWT_SECRET=your_super_secret_jwt_key
GEMINI_API_KEY=your_google_generative_ai_key
```

**front-end/.env**
```env
VITE_API_URL=http://localhost:5000/api
```

---

# Running the Project

1.  Ensure your environment variables and PostgreSQL database are configured.
2.  Start the backend server: `cd back-end && npm run dev`
3.  Start the frontend client: `cd front-end && npm run dev`
4.  Navigate to `http://localhost:5173` to view the application locally.
5.  To sync with Android: `npm run cap:sync` followed by `npm run cap:open` from the `front-end` directory.

---

# Project Workflow

1.  **User Onboarding:** Users create an account and authenticate securely.
2.  **Dashboard Initialization:** The client fetches the user's financial profile from the PostgreSQL database.
3.  **Data Entry:** Users input expenses manually or upload a receipt which is parsed by Google Generative AI.
4.  **Processing:** The Express backend validates inputs and updates the corresponding database records.
5.  **Visualization:** The React UI dynamically updates Recharts graphs using optimized state management.

---

# Security Features

*   🔒 **Authentication:** JSON Web Tokens (JWT) for secure session management.
*   🔑 **Password Hashing:** Bcrypt.js used to securely salt and hash passwords before database insertion.
*   🌐 **CORS:** Cross-Origin Resource Sharing configured to prevent unauthorized external requests.
*   📁 **Environment Variables:** Sensitive keys (Gemini API, Database URLs) are kept entirely out of the source code.
*   ✅ **Input Validation:** Backend validation prevents malformed data from reaching the database.

---

# Performance Optimizations

*   ⚡ **Build Tooling:** Utilizing Vite for extremely fast Hot Module Replacement (HMR) and optimized production builds.
*   ✂️ **Code Splitting:** React lazy loading to reduce initial bundle size.
*   🔍 **Optimized Queries:** Efficient PostgreSQL querying ensures fast load times for the analytics dashboard.

---

# Scalability

The architecture is designed to scale horizontally. The Node.js backend is stateless, allowing for deployment across multiple instances. Database schemas are normalized for efficient read/write operations.

---

# Challenges Faced

*   **AI Integration:** Effectively formatting prompts for the Google Generative AI to consistently return parsed receipt data in a structured JSON format.
*   **Mobile Wrapper Integration:** Synchronizing the React frontend routing with Capacitor's native Android back-button behavior to ensure a seamless native feel.

---

# Lessons Learned

*   **Component Architecture:** Gained deep understanding of component lifecycle optimization to reduce unnecessary re-renders in the analytics dashboard.
*   **Security Best Practices:** Learned the critical importance of keeping secrets in `.env` files and utilizing `.gitignore` immediately upon project initialization.

---

# Future Roadmap

- [ ] Push Notifications for budget alerts
- [ ] Bank API integration (Plaid)
- [ ] Export features (CSV/Excel)
- [x] Initial Mobile App Wrapper (Capacitor)
- [x] AI Receipt Parsing

---

# Contributing

Contributions are what make the open source community such an amazing place to learn, inspire, and create. Any contributions you make are **greatly appreciated**.

1. Fork the Project
2. Create your Feature Branch (`git checkout -b feature/AmazingFeature`)
3. Commit your Changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the Branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

---

# License

Distributed under the MIT License. See `LICENSE` for more information.

---

## Recent Improvements

* **Full-Width Mobile Layout**: Removed the legacy left sidebar in favor of a full-width responsive layout with a persistent bottom navigation bar and "More Modules" drawer.
* **Universal Receipt Scanner**: Connected the bottom-bar camera button globally via `ScannerContext` and `campusspend:open-scanner` events, with an upload fallback when camera hardware is unavailable and proper `multipart/form-data` boundary handling for Android WebView.
* **Dynamic Light/Dark & Accent Theming**: Added `ThemeContext` with persistent Light/Dark mode, dynamic CSS accent palettes (`royal`, `coral`, `electric`, `cyan`, `emerald`, `vibrant`), and automatic `@capacitor/status-bar` icon/background synchronization.
* **Event Budgeting**: Added mobile-first Event Budgeting (`/events` and `/events/:id`) with category/payment-mode breakdowns (UPI, Cash, Card, Bank Transfer), partial/full payments, strike-through sorting for settled items, and `Add to Event` from Transactions.
* **Centered Alert Cards**: Styled global Sonner notifications as centered `rounded-2xl` modal-style cards with Light/Dark theme support.
* **Background-Reliable Notifications**: Configured `allowWhileIdle: true` on scheduled local notifications along with `RECEIVE_BOOT_COMPLETED` and `WAKE_LOCK` Android permissions.

---

# Acknowledgements

*   [Capacitor](https://capacitorjs.com/)
*   [Google Generative AI](https://ai.google.dev/)
*   [Tailwind CSS](https://tailwindcss.com/)
*   [Recharts](https://recharts.org/)
*   All open-source tools detailed in `Acknowledgements.txt`

---

<div align="center">
  <i>Thank you for reviewing CampusSpend-Android!</i><br>
  ⭐ If you found this project helpful, please consider giving it a Star.
</div>
