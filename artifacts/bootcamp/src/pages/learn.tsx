import { useParams, useLocation, Link } from "wouter";
import {
  useGetCourse,
  useGetUserProgress,
  useMarkLessonComplete,
  useListEnrollments,
  getGetCourseQueryKey,
  getGetUserProgressQueryKey,
  getListEnrollmentsQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { getUserId } from "@/lib/user";
import { formatDuration } from "@/lib/format";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  ChevronLeft,
  CheckCircle2,
  Circle,
  PlayCircle,
  ChevronRight,
  Menu,
  X,
  BookOpen,
} from "lucide-react";
import { useEffect, useState } from "react";

type Lesson = {
  id: number;
  title: string;
  description?: string | null;
  youtubeVideoId: string;
  durationSeconds?: number | null;
  order: number;
  moduleId: number;
};

export default function Learn() {
  const params = useParams<{ id: string }>();
  const courseId = parseInt(params.id ?? "");
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const userId = getUserId();

  const [selectedLessonId, setSelectedLessonId] = useState<number | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const { data: course, isLoading: courseLoading } = useGetCourse(courseId, {
    query: { enabled: !!courseId, queryKey: getGetCourseQueryKey(courseId) },
  });

  const { data: enrollments } = useListEnrollments(
    { userId },
    { query: { enabled: !!userId, queryKey: getListEnrollmentsQueryKey({ userId }) } }
  );

  const { data: progress, isLoading: progressLoading } = useGetUserProgress(
    { userId },
    { query: { enabled: !!userId, queryKey: getGetUserProgressQueryKey({ userId }) } }
  );

  const markComplete = useMarkLessonComplete();

  const isEnrolled = enrollments?.some((e) => e.courseId === courseId) ?? false;

  const allLessons: Lesson[] = course?.modules?.flatMap((m) =>
    m.lessons.map((l) => ({ ...l, moduleId: m.id }))
  ) ?? [];

  const completedIds = new Set(progress?.map((p) => p.lessonId) ?? []);

  useEffect(() => {
    if (allLessons.length > 0 && selectedLessonId === null) {
      const firstIncomplete = allLessons.find((l) => !completedIds.has(l.id));
      setSelectedLessonId(firstIncomplete?.id ?? allLessons[0].id);
    }
  }, [allLessons.length, completedIds.size]);

  useEffect(() => {
    if (enrollments && !isEnrolled && !courseLoading) {
      navigate(`/courses/${courseId}`);
    }
  }, [enrollments, isEnrolled, courseLoading]);

  const selectedLesson = allLessons.find((l) => l.id === selectedLessonId);
  const selectedModule = course?.modules?.find((m) => m.id === selectedLesson?.moduleId);
  const completedCount = allLessons.filter((l) => completedIds.has(l.id)).length;
  const progressPct = allLessons.length > 0 ? Math.round((completedCount / allLessons.length) * 100) : 0;

  const currentIdx = allLessons.findIndex((l) => l.id === selectedLessonId);
  const nextLesson = currentIdx >= 0 && currentIdx < allLessons.length - 1 ? allLessons[currentIdx + 1] : null;

  function handleMarkComplete() {
    if (!selectedLessonId) return;
    markComplete.mutate(
      { data: { userId, lessonId: selectedLessonId } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getGetUserProgressQueryKey({ userId }) });
          toast({ title: "Lesson complete!", description: nextLesson ? "Move on to the next lesson." : "You finished the course!" });
          if (nextLesson) {
            setTimeout(() => setSelectedLessonId(nextLesson.id), 800);
          }
        },
        onError: () => {
          toast({ title: "Error", description: "Could not save progress.", variant: "destructive" });
        },
      }
    );
  }

  const isCurrentComplete = selectedLessonId ? completedIds.has(selectedLessonId) : false;

  if (courseLoading || progressLoading) {
    return (
      <div className="flex h-screen bg-background">
        <div className="w-72 border-r flex flex-col p-4 gap-4 hidden md:flex">
          {[1, 2, 3, 4, 5].map((i) => <Skeleton key={i} className="h-10 w-full rounded-lg" />)}
        </div>
        <div className="flex-1 p-6 space-y-4">
          <Skeleton className="w-full aspect-video rounded-2xl" />
          <Skeleton className="h-8 w-1/2" />
          <Skeleton className="h-4 w-full" />
        </div>
      </div>
    );
  }

  if (!course) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-center">
          <h2 className="text-xl font-bold mb-2">Course not found</h2>
          <Link href="/"><Button variant="outline">Back to Catalog</Button></Link>
        </div>
      </div>
    );
  }

  const Sidebar = () => (
    <div className="flex flex-col h-full">
      <div className="p-4 border-b">
        <Link href={`/courses/${courseId}`}>
          <button className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors mb-3 font-medium">
            <ChevronLeft className="h-4 w-4" />
            Back to Course
          </button>
        </Link>
        <h2 className="font-bold text-sm leading-snug line-clamp-2">{course.title}</h2>

        <div className="mt-3">
          <div className="flex items-center justify-between text-xs text-muted-foreground mb-1.5">
            <span>{completedCount} / {allLessons.length} complete</span>
            <span className="font-semibold text-primary">{progressPct}%</span>
          </div>
          <div className="h-1.5 rounded-full bg-muted overflow-hidden">
            <div
              className="h-full progress-bar rounded-full transition-all duration-500"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto py-2">
        {course.modules?.map((mod, mi) => (
          <div key={mod.id}>
            <div className="px-4 py-2 text-xs font-bold text-muted-foreground uppercase tracking-wider">
              {mi + 1}. {mod.title}
            </div>
            {mod.lessons.map((lesson, li) => {
              const isComplete = completedIds.has(lesson.id);
              const isSelected = lesson.id === selectedLessonId;
              return (
                <button
                  key={lesson.id}
                  onClick={() => { setSelectedLessonId(lesson.id); setSidebarOpen(false); }}
                  className={`w-full flex items-start gap-3 px-4 py-3 text-left text-sm transition-colors ${
                    isSelected
                      ? "bg-primary/10 text-primary font-semibold"
                      : "hover:bg-muted/60 text-foreground/80"
                  }`}
                >
                  {isComplete ? (
                    <CheckCircle2 className="h-4 w-4 text-primary flex-shrink-0 mt-0.5" />
                  ) : (
                    <Circle className={`h-4 w-4 flex-shrink-0 mt-0.5 ${isSelected ? "text-primary" : "text-muted-foreground/50"}`} />
                  )}
                  <span className="flex-1 leading-snug">
                    {li + 1}. {lesson.title}
                  </span>
                  {lesson.durationSeconds ? (
                    <span className="text-xs text-muted-foreground flex-shrink-0 mt-0.5">
                      {formatDuration(lesson.durationSeconds)}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>
        ))}
      </nav>
    </div>
  );

  return (
    <div className="flex h-screen bg-background overflow-hidden">
      <aside className="hidden md:flex w-72 flex-col border-r bg-card flex-shrink-0 overflow-hidden">
        <Sidebar />
      </aside>

      {sidebarOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div className="absolute inset-0 bg-black/50" onClick={() => setSidebarOpen(false)} />
          <aside className="absolute left-0 top-0 bottom-0 w-80 bg-card flex flex-col shadow-2xl animate-in slide-in-from-left duration-200">
            <div className="flex items-center justify-between p-4 border-b">
              <span className="font-bold text-sm">Lessons</span>
              <button onClick={() => setSidebarOpen(false)} className="p-1 rounded-md hover:bg-muted transition-colors">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 overflow-hidden">
              <Sidebar />
            </div>
          </aside>
        </div>
      )}

      <div className="flex-1 flex flex-col overflow-hidden">
        <header className="flex items-center gap-3 px-4 py-3 border-b bg-background/95 backdrop-blur flex-shrink-0">
          <button
            className="md:hidden p-2 rounded-md hover:bg-muted transition-colors"
            onClick={() => setSidebarOpen(true)}
          >
            <Menu className="h-5 w-5" />
          </button>
          {selectedModule && selectedLesson && (
            <div className="flex items-center gap-2 text-sm text-muted-foreground min-w-0">
              <span className="truncate">{selectedModule.title}</span>
              <ChevronRight className="h-4 w-4 flex-shrink-0" />
              <span className="text-foreground font-medium truncate">{selectedLesson.title}</span>
            </div>
          )}
          <Link href={`/courses/${courseId}`} className="ml-auto">
            <Button variant="ghost" size="sm" className="gap-1.5 text-muted-foreground">
              <BookOpen className="h-4 w-4" />
              <span className="hidden sm:inline">Course</span>
            </Button>
          </Link>
        </header>

        <div className="flex-1 overflow-y-auto">
          {selectedLesson ? (
            <div className="max-w-4xl mx-auto px-4 md:px-6 py-6 space-y-6">
              <div className="w-full aspect-video rounded-2xl overflow-hidden bg-black shadow-2xl">
                <iframe
                  key={selectedLesson.youtubeVideoId}
                  src={`https://www.youtube.com/embed/${selectedLesson.youtubeVideoId}?rel=0&modestbranding=1`}
                  title={selectedLesson.title}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  allowFullScreen
                  className="w-full h-full"
                />
              </div>

              <div className="space-y-4">
                <div className="flex items-start justify-between gap-4 flex-wrap">
                  <div>
                    <h1 className="text-2xl font-bold tracking-tight">{selectedLesson.title}</h1>
                    {selectedLesson.durationSeconds ? (
                      <p className="text-sm text-muted-foreground mt-0.5">
                        {formatDuration(selectedLesson.durationSeconds)}
                      </p>
                    ) : null}
                  </div>

                  <div className="flex items-center gap-3 flex-shrink-0">
                    {nextLesson && (
                      <Button
                        variant="outline"
                        size="sm"
                        className="gap-2"
                        onClick={() => setSelectedLessonId(nextLesson.id)}
                      >
                        Next
                        <ChevronRight className="h-4 w-4" />
                      </Button>
                    )}
                    {isCurrentComplete ? (
                      <Button variant="outline" size="sm" className="gap-2 text-primary border-primary/30 bg-primary/5">
                        <CheckCircle2 className="h-4 w-4" />
                        Completed
                      </Button>
                    ) : (
                      <Button
                        size="sm"
                        className="gap-2"
                        onClick={handleMarkComplete}
                        disabled={markComplete.isPending}
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        {markComplete.isPending ? "Saving..." : "Mark Complete"}
                      </Button>
                    )}
                  </div>
                </div>

                {selectedLesson.description && (
                  <div className="rounded-xl border bg-muted/20 p-5">
                    <h3 className="font-semibold mb-2 text-sm">About this lesson</h3>
                    <p className="text-sm text-muted-foreground leading-relaxed">{selectedLesson.description}</p>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-center h-full">
              <div className="text-center">
                <PlayCircle className="h-12 w-12 text-muted-foreground mx-auto mb-3" />
                <p className="text-muted-foreground">Select a lesson to start watching</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
