import {
  useListCourses,
  useListEnrollments,
  useGetUserProgress,
  getListCoursesQueryKey,
  getListEnrollmentsQueryKey,
  getGetUserProgressQueryKey,
} from "@workspace/api-client-react";
import { getUserId } from "@/lib/user";
import { formatDuration } from "@/lib/format";
import { Link } from "wouter";
import { Layout } from "@/components/layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  BookOpen,
  PlayCircle,
  CheckCircle2,
  Trophy,
  Clock,
  ChevronRight,
  GraduationCap,
  Pencil,
  Flame,
  Target,
  BarChart3,
} from "lucide-react";
import { useState, useEffect, useMemo } from "react";

function getDisplayName(): string {
  return localStorage.getItem("bootcamp_display_name") || "Student";
}
function setDisplayName(name: string) {
  localStorage.setItem("bootcamp_display_name", name);
}

export default function Dashboard() {
  const userId = getUserId();
  const [editingName, setEditingName] = useState(false);
  const [nameInput, setNameInput] = useState(getDisplayName());
  const [displayName, setDisplayNameState] = useState(getDisplayName());

  const { data: courses } = useListCourses({
    query: { queryKey: getListCoursesQueryKey() },
  });

  const { data: enrollments, isLoading: enrollLoading } = useListEnrollments(
    { userId },
    { query: { enabled: !!userId, queryKey: getListEnrollmentsQueryKey({ userId }) } }
  );

  const { data: progress, isLoading: progressLoading } = useGetUserProgress(
    { userId },
    { query: { enabled: !!userId, queryKey: getGetUserProgressQueryKey({ userId }) } }
  );

  function saveName() {
    const trimmed = nameInput.trim() || "Student";
    setDisplayName(trimmed);
    setDisplayNameState(trimmed);
    setEditingName(false);
  }

  const enrolledCourses = useMemo(() => {
    if (!courses || !enrollments) return [];
    const enrolledIds = new Set(enrollments.map((e) => e.courseId));
    return courses.filter((c) => enrolledIds.has(c.id));
  }, [courses, enrollments]);

  const completedLessonIds = useMemo(
    () => new Set(progress?.map((p) => p.lessonId) ?? []),
    [progress]
  );

  const isLoading = enrollLoading || progressLoading;

  const stats = useMemo(() => {
    const totalLessonsAcrossEnrolled = enrolledCourses.reduce(
      (sum, c) => sum + (c.totalLessons ?? 0),
      0
    );
    const completedCount = progress?.length ?? 0;
    const completionPct =
      totalLessonsAcrossEnrolled > 0
        ? Math.round((completedCount / totalLessonsAcrossEnrolled) * 100)
        : 0;
    return {
      enrolled: enrolledCourses.length,
      completed: completedCount,
      totalLessons: totalLessonsAcrossEnrolled,
      completionPct,
    };
  }, [enrolledCourses, progress]);

  const allComplete = enrolledCourses.filter(
    (c) => (c.totalLessons ?? 0) > 0 && completedLessonIds.size >= (c.totalLessons ?? 0)
  );

  return (
    <Layout>
      <div className="container px-4 md:px-6 py-8 md:py-12 max-w-5xl animate-fade-in">

        {/* Profile header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5 mb-10">
          <div className="h-16 w-16 rounded-2xl bg-gradient-to-br from-primary/80 to-primary flex items-center justify-center flex-shrink-0 shadow-lg shadow-primary/20">
            <span className="text-2xl font-extrabold text-white">
              {displayName[0]?.toUpperCase()}
            </span>
          </div>

          <div className="flex-1 min-w-0">
            {editingName ? (
              <div className="flex items-center gap-2">
                <Input
                  autoFocus
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter") saveName(); if (e.key === "Escape") setEditingName(false); }}
                  className="text-xl font-bold h-10 max-w-xs"
                  placeholder="Your name"
                />
                <Button size="sm" onClick={saveName}>Save</Button>
                <Button size="sm" variant="ghost" onClick={() => setEditingName(false)}>Cancel</Button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <h1 className="text-2xl font-extrabold tracking-tight truncate">{displayName}</h1>
                <button
                  onClick={() => { setNameInput(displayName); setEditingName(true); }}
                  className="p-1.5 rounded-md hover:bg-muted transition-colors text-muted-foreground hover:text-foreground"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
            <p className="text-muted-foreground text-sm mt-0.5">Your learning dashboard</p>
          </div>
        </div>

        {/* Stats row */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-10">
          {[
            { label: "Enrolled", value: stats.enrolled, icon: BookOpen, color: "text-blue-500", bg: "bg-blue-500/10" },
            { label: "Lessons Done", value: stats.completed, icon: CheckCircle2, color: "text-emerald-500", bg: "bg-emerald-500/10" },
            { label: "Total Lessons", value: stats.totalLessons, icon: PlayCircle, color: "text-violet-500", bg: "bg-violet-500/10" },
            { label: "Overall Progress", value: `${stats.completionPct}%`, icon: BarChart3, color: "text-primary", bg: "bg-primary/10" },
          ].map((stat) => (
            <div key={stat.label} className="rounded-xl border bg-card p-5 flex items-center gap-3 card-hover">
              <div className={`h-10 w-10 rounded-lg ${stat.bg} flex items-center justify-center flex-shrink-0`}>
                <stat.icon className={`h-5 w-5 ${stat.color}`} />
              </div>
              <div>
                <p className="text-2xl font-extrabold leading-none">{stat.value}</p>
                <p className="text-xs text-muted-foreground mt-0.5">{stat.label}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Overall progress bar */}
        {stats.totalLessons > 0 && (
          <div className="rounded-xl border bg-card p-5 mb-8">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Flame className="h-4 w-4 text-orange-500" />
                <span className="font-semibold text-sm">Overall Progress</span>
              </div>
              <span className="text-sm font-bold text-primary">{stats.completionPct}%</span>
            </div>
            <div className="h-2.5 rounded-full bg-muted overflow-hidden">
              <div
                className="h-full progress-bar rounded-full transition-all duration-700"
                style={{ width: `${stats.completionPct}%` }}
              />
            </div>
            <p className="text-xs text-muted-foreground mt-2">
              {stats.completed} of {stats.totalLessons} lessons completed across {stats.enrolled} course{stats.enrolled !== 1 ? "s" : ""}
            </p>
          </div>
        )}

        {/* Enrolled courses */}
        <div className="mb-10">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-xl font-bold tracking-tight">My Courses</h2>
            <Link href="/">
              <Button variant="outline" size="sm" className="gap-1.5">
                <BookOpen className="h-4 w-4" />
                Browse More
              </Button>
            </Link>
          </div>

          {isLoading ? (
            <div className="space-y-4">
              {[1, 2, 3].map((i) => (
                <div key={i} className="rounded-xl border bg-card p-5 flex gap-4">
                  <Skeleton className="h-20 w-32 rounded-lg flex-shrink-0" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-5 w-1/2" />
                    <Skeleton className="h-4 w-1/3" />
                    <Skeleton className="h-2.5 w-full rounded-full" />
                  </div>
                </div>
              ))}
            </div>
          ) : enrolledCourses.length === 0 ? (
            <div className="text-center py-16 border-2 border-dashed rounded-2xl">
              <div className="h-16 w-16 rounded-2xl bg-muted flex items-center justify-center mx-auto mb-4">
                <GraduationCap className="h-8 w-8 text-muted-foreground" />
              </div>
              <h3 className="font-semibold text-lg mb-1">No courses yet</h3>
              <p className="text-muted-foreground text-sm mb-5">Browse the catalog and enroll in your first course.</p>
              <Link href="/">
                <Button className="gap-2">
                  <BookOpen className="h-4 w-4" />
                  Browse Courses
                </Button>
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              {enrolledCourses.map((course) => {
                const total = course.totalLessons ?? 0;
                const pct = total > 0 ? Math.min(100, Math.round((completedLessonIds.size / total) * 100)) : 0;
                const isComplete = pct === 100 && total > 0;

                return (
                  <div key={course.id} className="rounded-xl border bg-card overflow-hidden flex flex-col sm:flex-row card-hover">
                    <div className="w-full sm:w-36 h-28 sm:h-auto overflow-hidden bg-muted flex-shrink-0">
                      {course.thumbnailUrl ? (
                        <img src={course.thumbnailUrl} alt={course.title} className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full hero-gradient flex items-center justify-center">
                          <PlayCircle className="h-8 w-8 text-white/30" />
                        </div>
                      )}
                    </div>

                    <div className="flex-1 p-5 min-w-0">
                      <div className="flex items-start justify-between gap-3 mb-1">
                        <h3 className="font-bold leading-snug line-clamp-1">{course.title}</h3>
                        {isComplete && (
                          <span className="flex items-center gap-1 text-xs font-semibold text-emerald-600 bg-emerald-100 dark:bg-emerald-900/30 dark:text-emerald-400 px-2 py-0.5 rounded-full flex-shrink-0">
                            <Trophy className="h-3 w-3" />
                            Complete
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-muted-foreground mb-3">by {course.instructor}</p>

                      <div className="flex items-center gap-2 mb-3">
                        <div className="flex-1 h-1.5 rounded-full bg-muted overflow-hidden">
                          <div className="h-full progress-bar rounded-full transition-all duration-500" style={{ width: `${pct}%` }} />
                        </div>
                        <span className="text-xs font-semibold text-primary flex-shrink-0">{pct}%</span>
                      </div>

                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-4 text-xs text-muted-foreground">
                          <span className="flex items-center gap-1"><PlayCircle className="h-3.5 w-3.5" />{total} lessons</span>
                          {course.totalDurationSeconds ? (
                            <span className="flex items-center gap-1"><Clock className="h-3.5 w-3.5" />{formatDuration(course.totalDurationSeconds)}</span>
                          ) : null}
                        </div>
                        <div className="flex gap-2">
                          <Link href={`/courses/${course.id}`}>
                            <Button variant="ghost" size="sm" className="h-8 text-xs">Details</Button>
                          </Link>
                          <Link href={`/courses/${course.id}/learn`}>
                            <Button size="sm" className="h-8 gap-1.5 text-xs">
                              <PlayCircle className="h-3.5 w-3.5" />
                              {isComplete ? "Review" : "Continue"}
                            </Button>
                          </Link>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Achievements */}
        {allComplete.length > 0 && (
          <div className="rounded-2xl border bg-gradient-to-br from-amber-50 to-orange-50 dark:from-amber-950/20 dark:to-orange-950/20 border-amber-200 dark:border-amber-800 p-6">
            <div className="flex items-center gap-2 mb-4">
              <Trophy className="h-5 w-5 text-amber-500" />
              <h2 className="font-bold text-lg">Completed Courses</h2>
            </div>
            <div className="flex flex-wrap gap-3">
              {allComplete.map((c) => (
                <div key={c.id} className="flex items-center gap-2.5 bg-white dark:bg-black/20 rounded-xl px-4 py-2.5 border border-amber-200 dark:border-amber-800">
                  <Trophy className="h-4 w-4 text-amber-500" />
                  <span className="font-semibold text-sm">{c.title}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Quick tips when enrolled but no progress */}
        {enrolledCourses.length > 0 && stats.completed === 0 && (
          <div className="mt-8 rounded-2xl border bg-primary/5 border-primary/20 p-6">
            <div className="flex items-center gap-2 mb-2">
              <Target className="h-5 w-5 text-primary" />
              <h3 className="font-bold">Ready to start?</h3>
            </div>
            <p className="text-sm text-muted-foreground mb-4">
              You are enrolled in {enrolledCourses.length} course{enrolledCourses.length !== 1 ? "s" : ""}. Pick one and watch your first lesson!
            </p>
            <Link href={`/courses/${enrolledCourses[0].id}/learn`}>
              <Button className="gap-2">
                <PlayCircle className="h-4 w-4" />
                Start Learning
                <ChevronRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>
        )}
      </div>
    </Layout>
  );
}
