# 🎓 ExamFlow – Online Examination Management System

<p align="center">
  A web based application to conduct and manage online examinations.
</p>

---

## 📌 About the Project

**ExamFlow** is an Online Examination Management System developed as a Semester 3 project. It provides a platform where faculty members can create exams and manage questions, while students can attend assigned exams and view their results.

The main aim of this project is to make the examination process easier, faster, and more organized.

## ✨ Features

- 🔐 User Registration and Login
- 👥 Role-based access (Admin, Faculty, Student)
- 📝 Create and manage questions
- 📅 Create and schedule examinations
- 📚 Assign exams to students
- ⏱️ Online exam with a timer
- ✅ Automatic evaluation of answers
- 📊 Result and performance analytics
- 🔄 Live exam submission updates using Socket.IO

## 🛠️ Technologies Used

| Technology | Purpose |
|---|---|
| React.js | Frontend |
| Node.js | Backend |
| Express.js | REST API |
| MongoDB | Database |
| Mongoose | Database management |
| Socket.IO | Real-time communication |
| JWT | Authentication |
| bcrypt | Password hashing |

## 📸 Screenshots

### Application Screenshot 1

![ExamFlow Screenshot 1](images/image1.png)

### Application Screenshot 2

![ExamFlow Screenshot 2](images/image2.png)

## 📂 Project Structure

```text
WD/
│
├── backend/
│   ├── config/
│   ├── controllers/
│   ├── models/
│   ├── routes/
│   ├── middleware/
│   ├── sockets/
│   └── server.js
│
├── frontend/
│   ├── src/
│   ├── public/
│   └── package.json
│
├── images/
│   ├── image1.png
│   └── image2.png
│
└── README.md
```

## 🚀 How to Run the Project

### 1. Clone the Repository

```bash
git clone <your-repository-link>
cd WD
```

### 2. Start the Backend

```bash
cd backend
npm install
```

Create a `.env` file in the backend folder and add your MongoDB connection string and required environment variables.

Start the backend:

```bash
npm run dev
```

### 3. Start the Frontend

Open another terminal:

```bash
cd frontend
npm install
npm run dev
```

Open the local URL shown by Vite in your browser.

## 🗄️ Database

The project uses MongoDB with the following main collections:

- Users
- Questions
- Exams
- Attempts

## 🔮 Future Scope

- Email notifications for scheduled exams
- More question types
- Detailed student performance reports
- Export results as PDF

---

<p align="center">

</p>