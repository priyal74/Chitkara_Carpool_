# 🚗 Chitkara Carpool

**A Smart Student Carpooling Platform**

Chitkara Carpool is a full-stack web application designed to make student transportation easier by connecting students travelling to similar destinations. The platform provides ride coordination and convenient digital payment options.

---

## 📌 About the Project

Travelling to and from university can be expensive and inconvenient, especially for students who commute daily.

Chitkara Carpool aims to solve this problem by providing a common platform where students can coordinate shared rides and make digital payments.

The application combines a React-based frontend, Node.js backend, MongoDB database, and integrated payment functionality to provide a convenient carpooling experience.

## ✨ Key Features

- **Student Carpooling:** A platform for students to coordinate shared rides.
- **User Authentication:** Secure user authentication and account management.
- **Ride Management:** Features to manage and coordinate rides.
- **Online Payments:** Integrated Razorpay payment gateway.
- **QR Code Payments:** QR code-based digital payment option.
- **Responsive Interface:** User-friendly React-based interface.
- **Database Integration:** MongoDB for storing application data.
- **Backend API:** REST API functionality using Node.js and Express.js.

## 💳 Payment Integration

The application includes digital payment functionality to make ride payments more convenient.

Payment features include:

- Razorpay payment gateway integration.
- QR code-based payment option.
- Online digital payment processing.
- Convenient payment experience for students.

## 🛠️ Technologies Used

| Category | Technologies |
|---|---|
| Frontend | React.js, JavaScript, HTML5, CSS3 |
| Frontend Tool | Vite |
| Backend | Node.js, Express.js |
| Database | MongoDB |
| Payment Gateway | Razorpay |
| Authentication | JSON Web Token (JWT) |
| Version Control | Git and GitHub |

## 📂 Project Structure

```text
Chitkara_Carpool_/
│
├── chitkara-carpool/
│   │
│   ├── backend/
│   │   ├── Routes/
│   │   ├── Models/
│   │   ├── Middleware/
│   │   ├── Controllers/
│   │   └── server.js
│   │
│   ├── frontend/
│   │
│   ├── frontend-react/
│   │
│   ├── README.md
│   └── README-REACT-SETUP.md
│
├── package.json
├── package-lock.json
└── .gitignore
```

*Note: The folder structure above is a simplified overview. Actual filenames and subfolders may vary.*

## ⚙️ Installation and Setup

Follow these steps to run the project locally.

### 1. Clone the Repository

```bash
git clone https://github.com/priyal74/Chitkara_Carpool_.git
```

### 2. Navigate to the Project Directory

```bash
cd Chitkara_Carpool_/chitkara-carpool
```

### 3. Install Dependencies

```bash
npm.cmd run install:all
```

This installs the required dependencies for the backend and React frontend.

### 4. Configure Environment Variables

Create a `.env` file inside the `backend` directory.

Add your local configuration:

```env
PORT=5000
NODE_ENV=development
MONGO_URI=mongodb://127.0.0.1:27017/chitkara_carpool
JWT_SECRET=your_secure_secret
JWT_EXPIRES_IN=7d
```

Add other required credentials, including Razorpay credentials, according to your backend configuration.

**Important:** Never upload your actual `.env` file, API secrets, passwords, or private credentials to GitHub.

### 5. Start MongoDB

Make sure MongoDB is installed and running on your system.

### 6. Start the Backend Server

Open a terminal:

```bash
cd backend
npm.cmd run dev
```

The backend server will run on port 5000.

### 7. Start the React Frontend

Open another terminal:

```bash
cd frontend-react
npm.cmd run dev
```

Open the local URL displayed in your terminal, usually:

```text
http://localhost:5173
```

The application should now be accessible in your browser.

---

## 🎯 Project Objectives

- Provide a convenient platform for student transportation.
- Encourage shared rides among students.
- Make commuting more affordable and accessible.
- Provide convenient digital payment options.
- Apply full-stack web development concepts to solve a real-world problem.

## 🚀 Future Enhancements

- Improved ride-matching functionality.
- Real-time ride tracking.
- Enhanced mobile responsiveness.
- Additional notification features.
- More advanced ride recommendations.
- Further improvements to payment and booking workflows.

## 👩‍💻 Developer

**Priyal**

GitHub: [@priyal74](https://github.com/priyal74)

Project Repository: [Chitkara Carpool](https://github.com/priyal74/Chitkara_Carpool_)

---

**Developed as a student project at Chitkara University.**

