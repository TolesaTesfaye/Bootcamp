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
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Users,
  PlayCircle,
  BookOpen,
  Clock,
  ChevronRight,
  GraduationCap,
  Layers,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { useState, useMemo } from "react";

const LEVEL_COLORS: Record<string, string> = {
  Beginner: "bg-emerald-100 text-emerald-700 border-emerald-200 dark:bg-emerald-900/30 dark:text-emerald-400 dark:border-emerald-800",
  Intermediate: "bg-amber-100 text-amber-700 border-amber-200 dark:bg-amber-900/30 dark:text-amber-400 dark:border-amber-800",
  Advanced: "bg-rose-100 text-rose-700 border-rose-200 dark:bg-rose-900/30 dark:text-rose-400 dark:border-rose-800",
};

const LEVELS = ["All", "Beginner", "Intermediate", "Advanced"];
const SORT_OPTIONS = [
  { value: "newest", label: "Newest" },
  { value: "popular", label: "Most Popular" },
  { value: "lessons", label: "Most Lessons" },
];

export default function Home() {
  const userId = getUserId();
  const [search, setSearch] = useState("");
  const [levelFilter, setLevelFilter] = useState("All");
  const [sort, setSort] = useState("newest");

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

  const enrolledIds = new Set(enrollments?.map((e) => e.courseId) || []);

  const filteredCourses = useMemo(() => {
    let result = (courses || []).filter((c) => c.published);

    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter(
        (c) =>
          c.title.toLowerCase().includes(q) ||
          c.instructor.toLowerCase().includes(q) ||
          c.description.toLowerCase().includes(q)
      );
    }

    if (levelFilter !== "All") {
      result = result.filter((c) => c.level === levelFilter);
    }

    if (sort === "popular") {
      result = [...result].sort((a, b) => (b.enrollmentCount ?? 0) - (a.enrollmentCount ?? 0));
    } else if (sort === "lessons") {
      result = [...result].sort((a, b) => (b.totalLessons ?? 0) - (a.totalLessons ?? 0));
    }

    return result;
  }, [courses, search, levelFilter, sort]);

  const hasFilters = search.trim() || levelFilter !== "All";

  return (
    <Layout>
      {/* Hero */}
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
                    <span className="text-2xl font-bold">{summary?.totalEnrollments ?? 0}</span>
                    <span className="text-white/60 text-sm flex items-center gap-1"><Users className="h-4 w-4" /> Enrollments</span>
                  </div>
                  <div className="h-4 w-px bg-white/20" />
                  <div className="flex items-center gap-2">
                    <span className="text-2xl font-bold">{summary?.totalCourses ?? 0}</span>
                    <span className="text-white/60 text-sm flex items-center gap-1"><BookOpen className="h-4 w-4" /> Courses</span>
                  </div>
                  <div className="h-4 w-px bg-white/20" />
                  <div className="flex items-center gap-2">
                    <span className="text-2xl font-bold">{summary?.totalLessons ?? 0}</span>
                    <span className="text-white/60 text-sm flex items-center gap-1"><PlayCircle className="h-4 w-4" /> Lessons</span>
                  </div>
                </>
              )}
            </div>

            <a href="#courses">
              <Button size="lg" className="gap-2 text-base font-semibold shadow-lg shadow-primary/30">
                Browse Courses <ChevronRight className="h-4 w-4" />
              </Button>
            </a>
          </div>
        </div>
      </section>

      {/* Course section */}
      <section id="courses" className="container px-4 md:px-6 py-12 md:py-16">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
          <div>
            <h2 className="text-2xl md:text-3xl font-bold tracking-tight">Available Courses</h2>
            <p className="text-muted-foreground mt-1">Pick a course and start learning today.</p>
          </div>
        </div>

        {/* Search + Filter bar */}
        <div className="flex flex-col sm:flex-row gap-3 mb-6">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search courses, instructors..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 pr-9"
            />
            {search && (
              <button
                onClick={() => setSearch("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <div className="flex gap-2">
            <div className="flex items-center gap-1 bg-muted rounded-lg p-1">
              {LEVELS.map((lvl) => (
                <button
                  key={lvl}
                  onClick={() => setLevelFilter(lvl)}
                  className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
                    levelFilter === lvl
                      ? "bg-background text-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {lvl}
                </button>
              ))}
            </div>

            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="rounded-lg border border-input bg-background px-3 py-1.5 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-ring"
            >
              {SORT_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          </div>
        </div>

        {hasFilters && (
          <div className="flex items-center gap-2 mb-4 text-sm text-muted-foreground">
            <SlidersHorizontal className="h-4 w-4" />
            Showing {filteredCourses.length} result{filteredCourses.length !== 1 ? "s" : ""}
            {search && <span>for "<strong className="text-foreground">{search}</strong>"</span>}
            {levelFilter !== "All" && <span>· <strong className="text-foreground">{levelFilter}</strong></span>}
            <button
              onClick={() => { setSearch(""); setLevelFilter("All"); }}
              className="ml-1 text-primary hover:underline font-medium"
            >
              Clear filters
            </button>
          </div>
        )}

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
        ) : filteredCourses.length === 0 ? (
          <div className="text-center py-20 border-2 border-dashed rounded-2xl bg-muted/20">
            <div className="flex justify-center mb-4">
              <div className="h-16 w-16 rounded-2xl bg-muted flex items-center justify-center">
                {hasFilters ? <Search className="h-8 w-8 text-muted-foreground" /> : <GraduationCap className="h-8 w-8 text-muted-foreground" />}
              </div>
            </div>
            <h3 className="font-semibold text-lg mb-1">
              {hasFilters ? "No matching courses" : "No courses yet"}
            </h3>
            <p className="text-muted-foreground text-sm mb-4">
              {hasFilters ? "Try adjusting your search or filters." : "Check back soon or add one via the admin panel."}
            </p>
            {hasFilters ? (
              <Button variant="outline" size="sm" onClick={() => { setSearch(""); setLevelFilter("All"); }}>
                Clear filters
              </Button>
            ) : (
              <Link href="/admin">
                <Button variant="outline" size="sm">Go to Admin</Button>
              </Link>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredCourses.map((course) => {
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
