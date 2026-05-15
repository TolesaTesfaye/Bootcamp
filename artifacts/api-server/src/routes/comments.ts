import { Router } from "express";
import { db } from "@workspace/db";
import { lessonCommentsTable } from "@workspace/db";
import { eq } from "drizzle-orm";

const router = Router();

// GET /lessons/:id/comments
router.get("/lessons/:id/comments", async (req, res) => {
  try {
    const lessonId = parseInt(req.params.id);
    const comments = await db
      .select()
      .from(lessonCommentsTable)
      .where(eq(lessonCommentsTable.lessonId, lessonId))
      .orderBy(lessonCommentsTable.createdAt);

    res.json(comments.map((c) => ({ ...c, createdAt: c.createdAt.toISOString() })));
  } catch (err) {
    req.log.error({ err }, "listComments error");
    res.status(500).json({ error: "Internal server error" });
  }
});

// POST /lessons/:id/comments
router.post("/lessons/:id/comments", async (req, res) => {
  try {
    const lessonId = parseInt(req.params.id);
    const { userId, displayName, content } = req.body;

    if (!content?.trim()) {
      return res.status(400).json({ error: "Content is required" });
    }

    const [comment] = await db
      .insert(lessonCommentsTable)
      .values({ lessonId, userId, displayName: displayName || "Student", content: content.trim() })
      .returning();

    res.status(201).json({ ...comment, createdAt: comment.createdAt.toISOString() });
  } catch (err) {
    req.log.error({ err }, "createComment error");
    res.status(500).json({ error: "Internal server error" });
  }
});

// DELETE /comments/:id
router.delete("/comments/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    await db.delete(lessonCommentsTable).where(eq(lessonCommentsTable.id, id));
    res.status(204).send();
  } catch (err) {
    req.log.error({ err }, "deleteComment error");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
