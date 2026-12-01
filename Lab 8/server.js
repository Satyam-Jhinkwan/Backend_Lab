const express = require("express");
const jwt = require("jsonwebtoken");
require("dotenv").config();

const app = express();
const PORT = process.env.PORT || 3000;
const SECRET = process.env.JWT_SECRET;

if (!SECRET) {
  throw new Error("JWT_SECRET is missing from .env");
}

app.use(express.json());

// ---------- In-memory data ----------
const users = [
  { username: "anita", password: "pass123", role: "student" },
  { username: "rahul", password: "pass123", role: "faculty" },
  { username: "admin", password: "pass123", role: "admin" },
];

const marks = {
  101: 80,
  102: 90,
};

// ---------- Home route ----------
app.get("/", (req, res) => {
  res.status(200).json({
    message: "Student Portal API is running",
  });
});

// ---------- Login ----------
app.post("/login", (req, res) => {
  const { username, password } = req.body || {};

  const user = users.find(
    (u) => u.username === username && u.password === password,
  );

  if (!user) {
    return res.status(401).json({
      message: "Invalid username or password",
    });
  }

  const token = jwt.sign({ username: user.username, role: user.role }, SECRET, {
    expiresIn: "15m",
  });

  res.status(200).json({
    message: "Login successful",
    role: user.role,
    token,
  });
});

// ---------- Authentication middleware ----------
function authenticate(req, res, next) {
  const header = req.headers.authorization;

  if (!header || !header.startsWith("Bearer ")) {
    return res.status(401).json({
      message: "Token missing",
    });
  }

  const token = header.slice(7);

  if (!token) {
    return res.status(401).json({
      message: "Token missing",
    });
  }

  try {
    req.user = jwt.verify(token, SECRET);

    // Confirm that this user still exists
    const userExists = users.some(
      (u) => u.username === req.user.username && u.role === req.user.role,
    );

    if (!userExists) {
      return res.status(401).json({
        message: "User no longer exists",
      });
    }

    next();
  } catch (error) {
    return res.status(401).json({
      message: "Invalid or expired token",
    });
  }
}

// ---------- Authorization middleware ----------
function allowRoles(...allowedRoles) {
  return (req, res, next) => {
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        message: "Access forbidden",
      });
    }

    next();
  };
}

// ---------- Protected routes ----------

// Dashboard: student, faculty, admin
app.get(
  "/dashboard",
  authenticate,
  allowRoles("student", "faculty", "admin"),
  (req, res) => {
    res.status(200).json({
      message: "Dashboard accessed successfully",
      user: req.user,
    });
  },
);

// Profile: any authenticated user
app.get("/profile", authenticate, (req, res) => {
  res.status(200).json({
    message: "Profile accessed successfully",
    user: req.user,
  });
});

// Update marks: faculty and admin only
app.put(
  "/marks/:studentId",
  authenticate,
  allowRoles("faculty", "admin"),
  (req, res) => {
    const { studentId } = req.params;
    const { marks: newMarks } = req.body || {};

    if (
      typeof newMarks !== "number" ||
      !Number.isFinite(newMarks) ||
      newMarks < 0 ||
      newMarks > 100
    ) {
      return res.status(400).json({
        message: "Marks must be a number between 0 and 100",
      });
    }

    marks[studentId] = newMarks;

    res.status(200).json({
      message: "Marks updated successfully",
      studentId,
      marks: newMarks,
    });
  },
);

// Delete user: admin only
app.delete(
  "/users/:username",
  authenticate,
  allowRoles("admin"),
  (req, res) => {
    const { username } = req.params;

    const index = users.findIndex((u) => u.username === username);

    if (index === -1) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    users.splice(index, 1);

    res.status(200).json({
      message: "User deleted successfully",
      username,
    });
  },
);

// ---------- Start server ----------
app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
