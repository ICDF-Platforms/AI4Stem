import { Router, type IRouter } from "express";
import OpenAI from "openai";
import { getSupabaseClient } from "../lib/supabase";
import { requireAuth } from "../middlewares/requireAuth";

const router: IRouter = Router();

function getOpenAIClient() {
  const key = process.env.OPENAI_API_KEY;
  if (!key) throw new Error("OPENAI_API_KEY must be set");
  return new OpenAI({ apiKey: key });
}

function stripHtml(html: string): string {
  return html
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, " ")
    .trim();
}

const SYSTEM_PROMPT = `You are an Afrikaans assistant. You must make sure you are not using Dutch or German in your responses. Use html to help manage your responses format. You must always explain the concept in Afrikaans unless requested by the user. Make use of STOMPI regarding sentence structure.`;

router.post("/message", requireAuth, async (req, res) => {
  try {
    const userId = (req as any).user.userId;
    const { message, sessionId } = req.body as { message: string; sessionId: string };

    if (!message || !sessionId) {
      res.status(400).json({ error: "message and sessionId are required" });
      return;
    }

    const supabase = getSupabaseClient();

    await supabase.from("chat_messages").insert({
      user_id: userId,
      session_id: sessionId,
      role: "user",
      content: message,
    });

    const { data: history } = await supabase
      .from("chat_messages")
      .select("role, content")
      .eq("session_id", sessionId)
      .order("created_at", { ascending: true });

    const openai = getOpenAIClient();
    const completion = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        ...(history ?? []).map((m: any) => ({
          role: m.role as "user" | "assistant",
          content: m.content,
        })),
      ],
    });

    const assistantHtml = completion.choices[0]?.message?.content ?? "";
    const assistantPlain = stripHtml(assistantHtml);

    const { data: saved } = await supabase
      .from("chat_messages")
      .insert({
        user_id: userId,
        session_id: sessionId,
        role: "assistant",
        content: assistantPlain,
      })
      .select()
      .single();

    res.json({
      message: {
        id: saved.id,
        role: saved.role,
        content: assistantHtml,
        sessionId: saved.session_id,
        createdAt: saved.created_at,
      },
    });
  } catch (err) {
    req.log.error({ err }, "Chat message error");
    res.status(500).json({ error: "Internal server error" });
  }
});

// router.get("/history", requireAuth, async (req, res) => {
//   try {
//     const userId = (req as any).user.userId;
//     const supabase = getSupabaseClient();

//     const { data: messages } = await supabase
//       .from("chat_messages")
//       .select("*")
//       .eq("user_id", userId)
//       .order("created_at", { ascending: true });

//     res.json({
//       messages: (messages ?? []).map((m: any) => ({
//         id: m.id,
//         role: m.role,
//         content: m.content,
//         sessionId: m.session_id,
//         createdAt: m.created_at,
//       })),
//     });
//   } catch (err) {
//     req.log.error({ err }, "Chat history error");
//     res.status(500).json({ error: "Internal server error" });
//   }
// });

export default router;
