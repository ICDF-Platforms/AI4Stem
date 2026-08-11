import { Router, type IRouter } from "express";
import { getSupabaseClient } from "../lib/supabase";
import { signToken, verifyToken } from "../lib/jwt";
import { requireAuth } from "../middlewares/requireAuth";

const router: IRouter = Router();

router.post("/login", async (req, res) => {
  try {
    const { username, password } = req.body as { username: string; password: string };

    if (!username || !password) {
      res.status(400).json({ error: "Username and password are required" });
      return;
    }

    const supabase = getSupabaseClient();

    const { data, error } = await supabase
      .from("custom_users")
      .select("id, username, password")
      .eq("username", username)
      .single();

    if (error || !data) {
      res.status(401).json({ error: "Invalid username or password" });
      return;
    }

    if (data.password !== password) {
      res.status(401).json({ error: "Invalid username or password" });
      return;
    }

    const token = signToken({ userId: data.id, username: data.username });

    res.json({
      success: true,
      token,
      user: {
        id: data.id,
        username: data.username,
      },
    });
  } catch (err) {
    req.log.error({ err }, "Login error");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/logout", (_req, res) => {
  res.json({ success: true, message: "Logged out" });
});

router.get("/me", requireAuth, (req, res) => {
  const user = (req as any).user;
  res.json({
    user: {
      id: user.userId,
      username: user.username,
    },
  });
});

export default router;
