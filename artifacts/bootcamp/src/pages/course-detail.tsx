import { useParams, useLocation, Link } from "wouter";
import {
  useGetCourse,
  useEnrollInCourse,
  useGetCourseStats,
  useListEnrollments,
  useGetUserProgress,
  getGetCourseQueryKey,
  getListEnrollmentsQueryKey,
  getGetUserProgressQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { getUserId } from "@/lib/user";
import { formatDuration } from "@/lib/format";
import { Layout } from "@/components/layout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import {
  ChevronLeft,
  PlayCircle,
  Users,
  BookOpen,
  Clock,
  Lock,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  GraduationCap,
} from "lucide-react";
import { useState } from "react";

const LEVEL_COLORS: Record<string, string> = {
  Beginner: "bg-emerald-100 text-emerald-700 border-emerald-200",
  Intermediate: "bg-amber-100 text-amber-700 border-amber-200",
  Advanced: "bg-rose-100 text-rose-700 border-rose-200",
};

export default function CourseDetail() {
  const params = useParams<{ id: string }>();
  const courseId = parseInt(params.id ?? "");
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const userId = getUserId();
  const [expandedModules, setExpandedModules] = useState<Set<number>>(new Set([0]));

  const { data: course, isLoading } = useGetCourse(courseId, {
    query: { enabled: !!courseId, queryKey: getGetCourseQueryKey(courseId) },
  });

  const { data: stats } = useGetCourseStats(courseId, {
    query: { enabled: !!courseId },
  });

  const { data: enrollments } = useListEnrollments(
    { userId },
    { query: { enabled: !!userId, queryKey: getListEnrollmentsQueryKey({ userId }) } }
  );

  const { data: progress } = useGetUserProgress(
    { userId },
    { query: { enabled: !!userId, queryKey: getGetUserProgressQueryKey({ userId }) } }
  );

  const enrollMutation = useEnrollInCourse();

  const isEnrolled = enrollments?.some((e) => e.courseId === courseId) ?? false;

  const allLessons = course?.modules?.flatMap((m) => m.lessons) ?? [];
  const completedLessonIds = new Set(progress?.map((p) => p.lessonId) ?? []);
  const completedCount = allLessons.filter((l) => completedLessonIds.has(l.id)).length;
  const progressPct = allLessons.length > 0 ? Math.round((completedCount / allLessons.length) * 100) : 0;

  const totalDuration = allLessons.reduce((s, l) => s + (l.durationSeconds ?? 0), 0);

  function toggleModule(idx: number) {
    setExpandedModules((prev) => {
      const next = new Set(prev);
      if (next.has(idx)) next.delete(idx);
      else next.add(idx);
      return next;
    });
  }

  function handleEnroll() {
    enrollMutation.mutate(
      { data: { userId, courseId } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListEnrollmentsQueryKey({ userId }) });
          toast({ title: "Enrolled!", description: "You are now enrolled in this course." });
        },
        onError: () => {
          toast({ title: "Error", description: "Could not enroll. Please try again.", variant: "destructive" });
        },
      }
    );
  }

  if (isLoading) {
    return (
      <Layout>
        <div className="container px-4 md:px-6 py-8 max-w-6xl">
          <Skeleton className="h-64 w-full rounded-2xl mb-8" />
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 space-y-4">
              {[1, 2, 3].map((i) => <Skeleton key={i} className="h-16 w-full rounded-xl" />)}
            </div>
            <Skeleton className="h-64 w-full rounded-xl" />
          </div>
        </div>
      </Layout>
    );
  }

  if (!course) {
    return (
      <Layout>
        <div className="container px-4 md:px-6 py-20 text-center">
          <h2 className="text-2xl font-bold mb-2">Course not found</h2>
          <Link href="/"><Button variant="outline">Back to Catalog</Button></Link>
        </div>
      </Layout>
    );
  }

  const levelColor = LEVEL_COLORS[course.level] || "bg-secondary text-secondary-foreground";

  return (
    <Layout>
      <div className="relative">
        <div className="relative hero-gradient text-white overflow-hidden">
          {course.thumbnailUrl && (
            <div
              className="absolute inset-0 bg-cover bg-center opacity-10"
              style={{ backgroundImage: `url(${course.thumbnailUrl})` }}
            />
          )}
          <div className="relative container px-4 md:px-6 py-10 md:py-16 max-w-6xl">
            <Link href="/">
              <button className="flex items-center gap-1.5 text-white/70 hover:text-white text-sm font-medium mb-6 transition-colors">
                <ChevronLeft className="h-4 w-4" />
                Back to Catalog
              </button>
            </Link>

            <div className="mb-4">
              <span className={`inline-block text-xs font-semibold px-2.5 py-1 rounded-full border ${levelColor}`}>
                {course.level}
              </span>
            </div>

            <h1 className="text-3xl md:text-5xl font-extrabold tracking-tight mb-3 max-w-3xl leading-tight">
              {course.title}
            </h1>
            <p className="text-white/70 mb-6 text-lg">by {course.instructor}</p>

            <div className="flex flex-wrap gap-6 text-sm text-white/70">
              <span className="flex items-center gap-1.5">
                <BookOpen className="h-4 w-4" />
                {allLessons.length} lessons
              </span>
              {totalDuration > 0 && (
                <span className="flex items-center gap-1.5">
                  <Clock className="h-4 w-4" />
                  {formatDuration(totalDuration)} total
                </span>
              )}
              <span className="flex items-center gap-1.5">
                <Users className="h-4 w-4" />
                {stats?.enrollmentCount ?? 0} students enrolled
              </span>
            </div>
          </div>
        </div>

        <div className="container px-4 md:px-6 py-10 max-w-6xl">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 space-y-8">
              <div>
                <h2 className="text-xl font-bold mb-3">About this course</h2>
                <p className="text-muted-foreground leading-relaxed">{course.description}</p>
              </div>

              <div>
                <h2 className="text-xl font-bold mb-4">Course Content</h2>
                <div className="space-y-2">
                  {course.modules?.map((mod, idx) => {
                    const isExpanded = expandedModules.has(idx);
                    return (
                      <div key={mod.id} className="border rounded-xl overflow-hidden">
                        <button
                          className="w-full flex items-center justify-between px-5 py-4 bg-muted/30 hover:bg-muted/50 transition-colors font-semibold text-left"
                          onClick={() => toggleModule(idx)}
                        >
                          <div className="flex items-center gap-3">
                            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-primary/10 text-primary text-sm font-bold">
                              {idx + 1}
                            </span>
                            {mod.title}
                          </div>
                          <div className="flex items-center gap-3 text-sm text-muted-foreground font-normal">
                            <span>{mod.lessons?.length ?? 0} lessons</span>
                            {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                          </div>
                        </button>

                        {isExpanded && (
                          <ul className="divide-y">
                            {mod.lessons?.map((lesson, li) => {
                              const isDone = completedLessonIds.has(lesson.id);
                              return (
                                <li
                                  key={lesson.id}
                                  className="flex items-center gap-4 px-5 py-3.5 hover:bg-muted/20 transition-colors"
                                >
                                  {isDone ? (
                                    <CheckCircle2 className="h-5 w-5 text-primary flex-shrink-0" />
                                  ) : isEnrolled ? (
                                    <PlayCircle className="h-5 w-5 text-muted-foreground flex-shrink-0" />
                                  ) : (
                                    <Lock className="h-5 w-5 text-muted-foreground/50 flex-shrink-0" />
                                  )}
                                  <span className="flex-1 text-sm font-medium">
                                    {li + 1}. {lesson.title}
                                  </span>
                                  {lesson.durationSeconds ? (
                                    <span className="text-xs text-muted-foreground flex-shrink-0">
                                      {formatDuration(lesson.durationSeconds)}
                                    </span>
                                  ) : null}
                                </li>
                              );
                            })}
                          </ul>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            <aside className="lg:sticky lg:top-24 self-start">
              <div className="rounded-2xl border bg-card shadow-lg overflow-hidden">
                {course.thumbnailUrl && (
                  <div className="aspect-video overflow-hidden">
                    <img src={course.thumbnailUrl} alt={course.title} className="w-full h-full object-cover" />
                  </div>
                )}

                <div className="p-6 space-y-5">
                  {isEnrolled && allLessons.length > 0 && (
                    <div>
                      <div className="flex items-center justify-between text-sm mb-2">
                        <span className="font-medium">Your progress</span>
                        <span className="text-primary font-bold">{progressPct}%</span>
                      </div>
                      <div className="h-2 rounded-full bg-muted overflow-hidden">
                        <div
                          className="h-full progress-bar rounded-full transition-all duration-500"
                          style={{ width: `${progressPct}%` }}
                        />
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">
                        {completedCount} of {allLessons.length} lessons complete
                      </p>
                    </div>
                  )}

                  <div className="space-y-2.5 text-sm">
                    <div className="flex items-center gap-2.5 text-muted-foreground">
                      <GraduationCap className="h-4 w-4" />
                      <span className="font-medium text-foreground">{course.instructor}</span>
                    </div>
                    <div className="flex items-center gap-2.5 text-muted-foreground">
                      <BookOpen className="h-4 w-4" />
                      {allLessons.length} lessons
                    </div>
                    {totalDuration > 0 && (
                      <div className="flex items-center gap-2.5 text-muted-foreground">
                        <Clock className="h-4 w-4" />
                        {formatDuration(totalDuration)}
                      </div>
                    )}
                    <div className="flex items-center gap-2.5 text-muted-foreground">
                      <Users className="h-4 w-4" />
                      {stats?.enrollmentCount ?? 0} enrolled
                    </div>
                  </div>

                  {isEnrolled ? (
                    <Button
                      className="w-full gap-2 text-base font-semibold"
                      size="lg"
                      onClick={() => navigate(`/courses/${courseId}/learn`)}
                    >
                      <PlayCircle className="h-5 w-5" />
                      Continue Learning
                    </Button>
                  ) : (
                    <Button
                      className="w-full gap-2 text-base font-semibold shadow-lg shadow-primary/20"
                      size="lg"
                      onClick={handleEnroll}
                      disabled={enrollMutation.isPending}
                    >
                      {enrollMutation.isPending ? "Enrolling..." : "Enroll Now — Free"}
                    </Button>
                  )}

                  <p className="text-center text-xs text-muted-foreground">
                    Free access. No credit card required.
                  </p>
                </div>
              </div>
            </aside>
          </div>
        </div>
      </div>
    </Layout>
  );
}
