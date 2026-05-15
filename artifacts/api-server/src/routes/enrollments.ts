import { Router } from "express";
import { db } from "@workspace/db";
import { enrollmentsTable, coursesTable, lessonsTable, modulesTable } from "@workspace/db";
import { eq, count, sql } from "drizzle-orm";

const router = Router();

// GET /enrollments?userId=xxx
router.get("/enrollments", async (req, res) => {
  try {
    const userId = req.query.userId as string;
    if (!userId) return res.status(400).json({ error: "userId required" });

    const enrollments = await db
      .select()
      .from(enrollmentsTable)
      .where(eq(enrollmentsTable.userId, userId));

    res.json(enrollments.map((e) => ({ ...e, enrolledAt: e.enrolledAt.toISOString() })));
  } catch (err) {
    req.log.error({ err }, "listEnrollments error");
    res.status(500).json({ error: "Internal server error" });
  }
});

// POST /enrollments
router.post("/enrollments", async (req, res) => {
  try {
    const { userId, courseId } = req.body;

    // Check if already enrolled
    const [existing] = await db
      .select()
      .from(enrollmentsTable)
      .where(
        sql`${enrollmentsTable.userId} = ${userId} AND ${enrollmentsTable.courseId} = ${courseId}`
      );

    if (existing) {
      return res.status(201).json({ ...existing, enrolledAt: existing.enrolledAt.toISOString() });
    }

    const [enrollment] = await db
      .insert(enrollmentsTable)
      .values({ userId, courseId })
      .returning();

    res.status(201).json({ ...enrollment, enrolledAt: enrollment.enrolledAt.toISOString() });
  } catch (err) {
    req.log.error({ err }, "enrollInCourse error");
    res.status(500).json({ error: "Internal server error" });
  }
});

// GET /enrollments/summary
router.get("/enrollments/summary", async (req, res) => {
  try {
    const [enrollRow] = await db.select({ count: count() }).from(enrollmentsTable);
    const [courseRow] = await db.select({ count: count() }).from(coursesTable);
    const [lessonRow] = await db.select({ count: count() }).from(lessonsTable);

    res.json({
      totalEnrollments: Number(enrollRow?.count ?? 0),
      totalCourses: Number(courseRow?.count ?? 0),
      totalLessons: Number(lessonRow?.count ?? 0),
    });
  } catch (err) {
    req.log.error({ err }, "getEnrollmentSummary error");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
