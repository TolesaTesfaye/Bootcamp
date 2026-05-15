import { Router } from "express";
import { db } from "@workspace/db";
import {
  coursesTable,
  modulesTable,
  lessonsTable,
  enrollmentsTable,
  lessonProgressTable,
} from "@workspace/db";
import { eq, sql, count } from "drizzle-orm";

const router = Router();

// GET /courses
router.get("/courses", async (req, res) => {
  try {
    const courses = await db.select().from(coursesTable).orderBy(coursesTable.createdAt);

    const result = await Promise.all(
      courses.map(async (course) => {
        const modules = await db
          .select()
          .from(modulesTable)
          .where(eq(modulesTable.courseId, course.id));

        const moduleIds = modules.map((m) => m.id);
        let totalLessons = 0;
        let totalDurationSeconds = 0;

        if (moduleIds.length > 0) {
          const lessons = await db
            .select()
            .from(lessonsTable)
            .where(
              sql`${lessonsTable.moduleId} IN (${sql.join(moduleIds.map(id => sql`${id}`), sql`, `)})`
            );
          totalLessons = lessons.length;
          totalDurationSeconds = lessons.reduce((sum, l) => sum + (l.durationSeconds ?? 0), 0);
        }

        const [enrollRow] = await db
          .select({ count: count() })
          .from(enrollmentsTable)
          .where(eq(enrollmentsTable.courseId, course.id));

        return {
          ...course,
          totalLessons,
          totalDurationSeconds,
          enrollmentCount: enrollRow?.count ?? 0,
          createdAt: course.createdAt.toISOString(),
        };
      })
    );

    res.json(result);
  } catch (err) {
    req.log.error({ err }, "listCourses error");
    res.status(500).json({ error: "Internal server error" });
  }
});

// POST /courses
router.post("/courses", async (req, res) => {
  try {
    const { title, description, instructor, level, thumbnailUrl, published } = req.body;
    const [course] = await db
      .insert(coursesTable)
      .values({ title, description, instructor, level: level ?? "Beginner", thumbnailUrl, published: published ?? false })
      .returning();
    res.status(201).json({ ...course, createdAt: course.createdAt.toISOString() });
  } catch (err) {
    req.log.error({ err }, "createCourse error");
    res.status(500).json({ error: "Internal server error" });
  }
});

// GET /courses/:id
router.get("/courses/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const [course] = await db.select().from(coursesTable).where(eq(coursesTable.id, id));
    if (!course) return res.status(404).json({ error: "Not found" });

    const modules = await db
      .select()
      .from(modulesTable)
      .where(eq(modulesTable.courseId, id))
      .orderBy(modulesTable.order);

    const modulesWithLessons = await Promise.all(
      modules.map(async (mod) => {
        const lessons = await db
          .select()
          .from(lessonsTable)
          .where(eq(lessonsTable.moduleId, mod.id))
          .orderBy(lessonsTable.order);
        return {
          ...mod,
          lessons: lessons.map((l) => ({
            ...l,
          })),
        };
      })
    );

    res.json({
      ...course,
      createdAt: course.createdAt.toISOString(),
      modules: modulesWithLessons,
    });
  } catch (err) {
    req.log.error({ err }, "getCourse error");
    res.status(500).json({ error: "Internal server error" });
  }
});

// PATCH /courses/:id
router.patch("/courses/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const { title, description, instructor, level, thumbnailUrl, published } = req.body;
    const [course] = await db
      .update(coursesTable)
      .set({ title, description, instructor, level, thumbnailUrl, published })
      .where(eq(coursesTable.id, id))
      .returning();
    if (!course) return res.status(404).json({ error: "Not found" });
    res.json({ ...course, createdAt: course.createdAt.toISOString() });
  } catch (err) {
    req.log.error({ err }, "updateCourse error");
    res.status(500).json({ error: "Internal server error" });
  }
});

// DELETE /courses/:id
router.delete("/courses/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    await db.delete(coursesTable).where(eq(coursesTable.id, id));
    res.status(204).send();
  } catch (err) {
    req.log.error({ err }, "deleteCourse error");
    res.status(500).json({ error: "Internal server error" });
  }
});

// GET /courses/:id/stats
router.get("/courses/:id/stats", async (req, res) => {
  try {
    const id = parseInt(req.params.id);

    const [enrollRow] = await db
      .select({ count: count() })
      .from(enrollmentsTable)
      .where(eq(enrollmentsTable.courseId, id));

    const modules = await db.select().from(modulesTable).where(eq(modulesTable.courseId, id));
    const moduleIds = modules.map((m) => m.id);

    let totalLessons = 0;
    let avgCompletionPercent = 0;

    if (moduleIds.length > 0) {
      const lessons = await db
        .select()
        .from(lessonsTable)
        .where(
          sql`${lessonsTable.moduleId} IN (${sql.join(moduleIds.map(id => sql`${id}`), sql`, `)})`
        );
      totalLessons = lessons.length;

      const lessonIds = lessons.map((l) => l.id);
      const enrollCount = enrollRow?.count ?? 0;

      if (enrollCount > 0 && lessonIds.length > 0) {
        const [progressRow] = await db
          .select({ count: count() })
          .from(lessonProgressTable)
          .where(
            sql`${lessonProgressTable.lessonId} IN (${sql.join(lessonIds.map(id => sql`${id}`), sql`, `)})`
          );
        const completedCount = progressRow?.count ?? 0;
        avgCompletionPercent = Math.round((Number(completedCount) / (Number(enrollCount) * totalLessons)) * 100);
      }
    }

    res.json({
      courseId: id,
      enrollmentCount: Number(enrollRow?.count ?? 0),
      totalLessons,
      avgCompletionPercent,
    });
  } catch (err) {
    req.log.error({ err }, "getCourseStats error");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
