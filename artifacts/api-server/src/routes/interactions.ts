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

router.post("/understand", requireAuth, async (req, res) => {
  try {
    const userId = (req as any).user.userId;
    const { messageId, sessionId } = req.body as { messageId: string; sessionId: string };

    const supabase = getSupabaseClient();
    await supabase.from("chat_interactions").insert({
      user_id: userId,
      session_id: sessionId,
      message_id: messageId,
      interaction_type: "understand",
    });

    res.json({ success: true, message: "Great! Keep it up." });
  } catch (err) {
    req.log.error({ err }, "Understand interaction error");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/dont-understand", requireAuth, async (req, res) => {
  try {
    const userId = (req as any).user.userId;
    const { messageId, sessionId, clarificationNeeded } = req.body as {
      messageId: string;
      sessionId: string;
      clarificationNeeded: string;
    };

    const supabase = getSupabaseClient();

    await supabase.from("chat_interactions").insert({
      user_id: userId,
      session_id: sessionId,
      message_id: messageId,
      interaction_type: "dont_understand",
      clarification_needed: clarificationNeeded,
    });

    const { data: original } = await supabase
      .from("chat_messages")
      .select("content")
      .eq("id", messageId)
      .single();

    const originalContent = original?.content ?? "";

    const openai = getOpenAIClient();
    const completion = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        {
          role: "system",
          content: "You are a helpful tutor. The user didn't understand part of a previous response. Re-explain clearly and simply.",
        },
        { role: "assistant", content: originalContent },
        {
          role: "user",
          content: `I didn't understand: ${clarificationNeeded}. Can you explain this part more clearly?`,
        },
      ],
    });

    const clarificationContent = completion.choices[0]?.message?.content ?? "";

    const { data: saved } = await supabase
      .from("chat_messages")
      .insert({
        user_id: userId,
        session_id: sessionId,
        role: "assistant",
        content: clarificationContent,
      })
      .select()
      .single();

    res.json({
      message: {
        id: saved.id,
        role: saved.role,
        content: saved.content,
        sessionId: saved.session_id,
        createdAt: saved.created_at,
      },
    });
  } catch (err) {
    req.log.error({ err }, "Don't understand interaction error");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/translate", requireAuth, async (req, res) => {
  try {
    const userId = (req as any).user.userId;
    const { messageId, sessionId } = req.body as { messageId: string; sessionId: string };

    const supabase = getSupabaseClient();

    await supabase.from("chat_interactions").insert({
      user_id: userId,
      session_id: sessionId,
      message_id: messageId,
      interaction_type: "translate",
    });

    const { data: original } = await supabase
      .from("chat_messages")
      .select("content")
      .eq("id", messageId)
      .single();

    const originalContent = original?.content ?? "";

    const openai = getOpenAIClient();
    const completion = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        {
          role: "system",
          content: "Translate the following text to English. Only output the translation, nothing else.",
        },
        { role: "user", content: originalContent },
      ],
    });

    const translatedContent = completion.choices[0]?.message?.content ?? "";

    const { data: saved } = await supabase
      .from("chat_messages")
      .insert({
        user_id: userId,
        session_id: sessionId,
        role: "assistant",
        content: translatedContent,
      })
      .select()
      .single();

    res.json({
      message: {
        id: saved.id,
        role: saved.role,
        content: saved.content,
        sessionId: saved.session_id,
        createdAt: saved.created_at,
      },
    });
  } catch (err) {
    req.log.error({ err }, "Translate interaction error");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/tutor", requireAuth, async (req, res) => {
  try {
    const userId = (req as any).user.userId;
    const { messageId, sessionId, reason } = req.body as {
      messageId: string;
      sessionId: string;
      reason: string;
    };

    const supabase = getSupabaseClient();
    await supabase.from("chat_interactions").insert({
      user_id: userId,
      session_id: sessionId,
      message_id: messageId,
      interaction_type: "tutor_request",
      tutor_reason: reason,
    });

    res.json({
      success: true,
      message: "Your tutor request has been submitted. A tutor will be in touch soon.",
    });
  } catch (err) {
    req.log.error({ err }, "Tutor request error");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
