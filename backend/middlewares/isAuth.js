import jwt from "jsonwebtoken";
import { User } from "../models/User.js";

export const isAuth = async (req, res, next) => {
  try {
    let token;

    // 1. Check for the standard 'authorization' header
    if (
      req.headers.authorization &&
      req.headers.authorization.startsWith("Bearer")
    ) {
      // 2. Extract the token from the "Bearer <token>" string
      token = req.headers.authorization.split(" ")[1];
    }

    if (!token) {
      return res.status(401).json({ // Use 401 for unauthorized access
        message: "Not authorized, no token",
      });
    }

    const decoded = jwt.verify(token, process.env.Jwt_sec);

    req.user = await User.findById(decoded._id).select("-password"); // Also good practice to exclude the password

    next();
  } catch (error) {
    res.status(401).json({
      message: "Not authorized, token failed",
    });
  }
};