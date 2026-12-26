import User from "../models/User.js";

// Requires an authenticated Clerk session (clerkMiddleware() runs globally in server.js).
// Returns 401 JSON instead of requireAuth()'s 302 redirect, which causes CORS "Network Error" on XHR/Axios calls.
export const protectRoute = [
  async (req, res, next) => {
    try {
      //userId from clerk
      const clerkId = req.auth().userId;

      if (!clerkId)
        return res
          .status(401)
          .json({ msg: "Unauthorized - invalid token", error: "Unauthorized - please sign in" });

      //find user in db by clerkId
      const user = await User.findOne({ clerkId });

      if (!user)
        return res
          .status(404)
          .json({ msg: "User not found", error: "User not found" });

      //attach user to request
      req.user = user;
      next();
    } catch (error) {
      console.error("Error in protect route middleware", error);
      res.status(500).json({ msg: "Internal server error", error: "Internal server error" });
    }
  },
];