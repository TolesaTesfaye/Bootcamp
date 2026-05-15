import {
  useListCourses,
  useGetEnrollmentSummary,
  useListEnrollments,
  getListCoursesQueryKey,
  getGetEnrollmentSummaryQueryKey,
  getListEnrollmentsQueryKey,
} from "@workspace/api-client-react";
import { getUserId } from "@/lib/user";
import { formatDuration } from "@/lib/format";
import { Link } from "wouter";
import { Layout } from "@/components/layout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Users,
  PlayCircle,
  BookOpen,
  Clock,
  ChevronRight,
  GraduationCap,
  Layers,
} from "lucide-react";

const LEVEL_COLORS: Record<string, string> = {
  Beginner: "bg-emerald-100 text-emerald-700 border-emerald-200",
  Intermediate: "bg-amber-100 text-amber-700 border-amber-200",
  Advanced: "bg-rose-100 text-rose-700 border-rose-200",
};

export default function Home() {
  const userId = getUserId();

  const { data: courses, isLoading: isLoadingCourses } = useListCourses({
    query: { queryKey: getListCoursesQueryKey() },
  });

  const { data: summary, isLoading: isLoadingSummary } = useGetEnrollmentSummary({
    query: { queryKey: getGetEnrollmentSummaryQueryKey() },
  });

  const { data: enrollments } = useListEnrollments(
    { userId },
    { query: { enabled: !!userId, queryKey: getListEnrollmentsQueryKey({ userId }) } }
  );

  const publishedCourses = courses?.filter((c) => c.published) || [];
  const enrolledIds = new Set(enrollments?.map((e) => e.courseId) || []);

  return (
    <Layout>
      <section className="hero-gradient text-white">
        <div className="container px-4 md:px-6 py-16 md:py-24">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/20 text-sm font-medium text-white/80 mb-6">
              <span className="h-2 w-2 rounded-full bg-primary animate-pulse" />
              Learn at your own pace
            </div>
            <h1 className="text-4xl md:text-6xl font-extrabold tracking-tight leading-tight mb-4">
              Master new skills.<br />
              <span className="text-primary">Ship faster.</span>
            </h1>
            <p className="text-lg md:text-xl text-white/70 leading-relaxed mb-8 max-w-2xl">
              Premium, highly-focused courses built for builders. Real video lessons,
              real projects — go from zero to dangerous in record time.
            </p>

            <div className="flex flex-wrap items-center gap-6 mb-8">
              {isLoadingSummary ? (
                [1, 2, 3].map((i) => (
                  <div key={i} className="flex items-center gap-2">
                    <Skeleton className="h-8 w-12 bg-white/10" />
                    <Skeleton className="h-4 w-20 bg-white/10" />
                  </div>
                ))
              ) : (
                <>
                  <div className="flex items-center gap-2">
                    <span className="text-2xl font-bold text-white">{summary?.totalEnrollments ?? 0}</span>
                    <span className="text-white/60 text-sm flex items-center gap-1"><Users className="h-4 w-4" /> Enrollments</span>
                  </div>
                  <div className="h-4 w-px bg-white/20" />
                  <div className="flex items-center gap-2">
                    <span className="text-2xl font-bold text-white">{summary?.totalCourses ?? 0}</span>
                    <span className="text-white/60 text-sm flex items-center gap-1"><BookOpen className="h-4 w-4" /> Courses</span>
                  </div>
                  <div className="h-4 w-px bg-white/20" />
                  <div className="flex items-center gap-2">
                    <span className="text-2xl font-bold text-white">{summary?.totalLessons ?? 0}</span>
                    <span className="text-white/60 text-sm flex items-center gap-1"><PlayCircle className="h-4 w-4" /> Lessons</span>
                  </div>
                </>
              )}
            </div>

            <a href="#courses">
              <Button size="lg" className="gap-2 text-base font-semibold shadow-lg shadow-primary/30">
                Browse Courses
                <ChevronRight className="h-4 w-4" />
              </Button>
            </a>
          </div>
        </div>
      </section>

      <section id="courses" className="container px-4 md:px-6 py-12 md:py-16">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h2 className="text-2xl md:text-3xl font-bold tracking-tight">Available Courses</h2>
            <p className="text-muted-foreground mt-1">Pick a course and start learning today.</p>
          </div>
          {publishedCourses.length > 0 && (
            <span className="text-sm text-muted-foreground font-medium hidden sm:block">
              {publishedCourses.length} course{publishedCourses.length !== 1 ? "s" : ""}
            </span>
          )}
        </div>

        {isLoadingCourses ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <div key={i} className="rounded-xl border bg-card overflow-hidden">
                <Skeleton className="w-full aspect-video" />
                <div className="p-5 space-y-3">
                  <Skeleton className="h-5 w-20" />
                  <Skeleton className="h-6 w-3/4" />
                  <Skeleton className="h-4 w-1/2" />
                  <Skeleton className="h-16 w-full" />
                </div>
              </div>
            ))}
          </div>
        ) : publishedCourses.length === 0 ? (
          <div className="text-center py-20 border-2 border-dashed rounded-2xl bg-muted/20">
            <div className="flex justify-center mb-4">
              <div className="h-16 w-16 rounded-2xl bg-muted flex items-center justify-center">
                <GraduationCap className="h-8 w-8 text-muted-foreground" />
              </div>
            </div>
            <h3 className="font-semibold text-lg mb-1">No courses yet</h3>
            <p className="text-muted-foreground text-sm mb-4">Check back soon or add one via the admin panel.</p>
            <Link href="/admin">
              <Button variant="outline" size="sm">Go to Admin</Button>
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {publishedCourses.map((course) => {
              const isEnrolled = enrolledIds.has(course.id);
              const levelColor = LEVEL_COLORS[course.level] || "bg-secondary text-secondary-foreground border-secondary";

              return (
                <Link key={course.id} href={`/courses/${course.id}`}>
                  <article className="group rounded-xl border bg-card overflow-hidden card-hover cursor-pointer h-full flex flex-col">
                    <div className="relative aspect-video overflow-hidden bg-muted">
                      {course.thumbnailUrl ? (
                        <img
                          src={course.thumbnailUrl}
                          alt={course.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center hero-gradient">
                          <PlayCircle className="h-12 w-12 text-white/30" />
                        </div>
                      )}
                      <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                      <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                        <span className="text-white text-xs font-medium bg-black/50 px-2 py-0.5 rounded-full">
                          {course.totalLessons ?? 0} lessons
                        </span>
                        {course.totalDurationSeconds ? (
                          <span className="text-white text-xs font-medium bg-black/50 px-2 py-0.5 rounded-full flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            {formatDuration(course.totalDurationSeconds)}
                          </span>
                        ) : null}
                      </div>
                      {isEnrolled && (
                        <div className="absolute top-3 right-3">
                          <span className="text-xs font-semibold bg-primary text-primary-foreground px-2.5 py-1 rounded-full">
                            Enrolled
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="flex flex-col flex-1 p-5">
                      <div className="mb-3">
                        <span className={`inline-block text-xs font-semibold px-2.5 py-0.5 rounded-full border ${levelColor}`}>
                          {course.level}
                        </span>
                      </div>
                      <h3 className="font-bold text-lg leading-snug mb-1 group-hover:text-primary transition-colors line-clamp-2">
                        {course.title}
                      </h3>
                      <p className="text-sm text-muted-foreground mb-3">by {course.instructor}</p>
                      <p className="text-sm text-muted-foreground line-clamp-2 flex-1">
                        {course.description}
                      </p>

                      <div className="mt-4 pt-4 border-t flex items-center justify-between text-xs text-muted-foreground">
                        <span className="flex items-center gap-1.5">
                          <Layers className="h-3.5 w-3.5" />
                          {course.totalLessons ?? 0} lessons
                        </span>
                        <span className="flex items-center gap-1.5">
                          <Users className="h-3.5 w-3.5" />
                          {course.enrollmentCount ?? 0} enrolled
                        </span>
                      </div>

                      {isEnrolled && (
                        <div className="mt-3">
                          <Button
                            size="sm"
                            className="w-full gap-1.5"
                            onClick={(e) => {
                              e.preventDefault();
                              window.location.href = `/courses/${course.id}/learn`;
                            }}
                          >
                            <PlayCircle className="h-4 w-4" />
                            Continue Learning
                          </Button>
                        </div>
                      )}
                    </div>
                  </article>
                </Link>
              );
            })}
          </div>
        )}
      </section>
    </Layout>
  );
}
