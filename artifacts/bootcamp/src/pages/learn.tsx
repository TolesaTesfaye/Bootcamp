import { useParams, useLocation, Link } from "wouter";
import {
  useGetCourse,
  useGetUserProgress,
  useMarkLessonComplete,
  useListEnrollments,
  useListLessonComments,
  useCreateLessonComment,
  getGetCourseQueryKey,
  getGetUserProgressQueryKey,
  getListEnrollmentsQueryKey,
  getListLessonCommentsQueryKey,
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
  Code2,
  MessageSquare,
  Send,
  Notebook,
  Save,
} from "lucide-react";
import { useEffect, useState, useCallback, lazy, Suspense } from "react";

const MonacoEditor = lazy(() => import("@monaco-editor/react"));

type Lesson = {
  id: number;
  title: string;
  description?: string | null;
  youtubeVideoId: string;
  durationSeconds?: number | null;
  codeExercise?: string | null;
  codeLanguage?: string | null;
  expectedOutput?: string | null;
  order: number;
  moduleId: number;
};

type Tab = "video" | "code" | "discussion" | "notes";

function getNoteKey(lessonId: number) { return `bootcamp_note_${lessonId}`; }
function loadNote(lessonId: number) { return localStorage.getItem(getNoteKey(lessonId)) || ""; }
function saveNote(lessonId: number, text: string) { localStorage.setItem(getNoteKey(lessonId), text); }

export default function Learn() {
  const params = useParams<{ id: string }>();
  const courseId = parseInt(params.id ?? "");
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const userId = getUserId();

  const [selectedLessonId, setSelectedLessonId] = useState<number | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<Tab>("video");
  const [userCode, setUserCode] = useState("");
  const [codeOutput, setCodeOutput] = useState<string | null>(null);
  const [commentText, setCommentText] = useState("");
  const [noteText, setNoteText] = useState("");
  const [noteSaved, setNoteSaved] = useState(false);

  const { data: course, isLoading: courseLoading } = useGetCourse(courseId, {
    query: { enabled: !!courseId, queryKey: getGetCourseQueryKey(courseId) },
  });

  const { data: enrollments } = useListEnrollments(
    { userId },
    { query: { enabled: !!userId, queryKey: getListEnrollmentsQueryKey({ userId }) } }
  );

  const { data: progress } = useGetUserProgress(
    { userId },
    { query: { enabled: !!userId, queryKey: getGetUserProgressQueryKey({ userId }) } }
  );

  const { data: comments } = useListLessonComments(
    selectedLessonId ?? 0,
    { query: { enabled: !!selectedLessonId, queryKey: getListLessonCommentsQueryKey(selectedLessonId ?? 0) } }
  );

  const markComplete = useMarkLessonComplete();
  const createComment = useCreateLessonComment();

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

  useEffect(() => {
    const lesson = allLessons.find((l) => l.id === selectedLessonId);
    if (lesson?.codeExercise) {
      setUserCode(lesson.codeExercise);
    } else {
      setUserCode("// Write your code here\n");
    }
    setCodeOutput(null);
    setActiveTab("video");
    if (selectedLessonId) {
      setNoteText(loadNote(selectedLessonId));
      setNoteSaved(false);
    }
  }, [selectedLessonId]);

  function handleSaveNote() {
    if (!selectedLessonId) return;
    saveNote(selectedLessonId, noteText);
    setNoteSaved(true);
    setTimeout(() => setNoteSaved(false), 2000);
  }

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
          toast({ title: "Lesson complete!", description: nextLesson ? "Moving to next lesson." : "You finished the course!" });
          if (nextLesson) setTimeout(() => setSelectedLessonId(nextLesson.id), 600);
        },
        onError: () => toast({ title: "Error", description: "Could not save progress.", variant: "destructive" }),
      }
    );
  }

  function handleRunCode() {
    if (!selectedLesson) return;
    try {
      const logs: string[] = [];
      const fakeConsole = { log: (...args: unknown[]) => logs.push(args.map(String).join(" ")) };
      // eslint-disable-next-line no-new-func
      new Function("console", userCode)(fakeConsole);
      const output = logs.join("\n") || "(no output)";
      setCodeOutput(output);

      if (selectedLesson.expectedOutput && output.trim() === selectedLesson.expectedOutput.trim()) {
        toast({ title: "Correct!", description: "Your output matches the expected result." });
      }
    } catch (err) {
      setCodeOutput(`Error: ${(err as Error).message}`);
    }
  }

  function handlePostComment() {
    if (!commentText.trim() || !selectedLessonId) return;
    createComment.mutate(
      { id: selectedLessonId, data: { userId, displayName: "Student", content: commentText.trim() } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListLessonCommentsQueryKey(selectedLessonId) });
          setCommentText("");
        },
        onError: () => toast({ title: "Error", description: "Could not post comment.", variant: "destructive" }),
      }
    );
  }

  const isCurrentComplete = selectedLessonId ? completedIds.has(selectedLessonId) : false;

  const TABS: { id: Tab; label: string; icon: typeof PlayCircle; show: boolean }[] = [
    { id: "video", label: "Lesson", icon: PlayCircle, show: true },
    { id: "code", label: "Code", icon: Code2, show: !!(selectedLesson?.codeExercise) },
    { id: "notes", label: `Notes${noteText ? " ·" : ""}`, icon: Notebook, show: true },
    { id: "discussion", label: `Discussion${comments?.length ? ` (${comments.length})` : ""}`, icon: MessageSquare, show: true },
  ];

  if (courseLoading) {
    return (
      <div className="flex h-screen bg-background">
        <div className="hidden md:flex w-72 border-r flex-col p-4 gap-3">
          {[1, 2, 3, 4, 5].map((i) => <Skeleton key={i} className="h-10 w-full rounded-lg" />)}
        </div>
        <div className="flex-1 p-6 space-y-4">
          <Skeleton className="w-full aspect-video rounded-2xl" />
          <Skeleton className="h-8 w-1/2" />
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
        <h2 className="font-bold text-sm leading-snug line-clamp-2">{course?.title}</h2>
        <div className="mt-3">
          <div className="flex items-center justify-between text-xs text-muted-foreground mb-1.5">
            <span>{completedCount} / {allLessons.length} complete</span>
            <span className="font-semibold text-primary">{progressPct}%</span>
          </div>
          <div className="h-1.5 rounded-full bg-muted overflow-hidden">
            <div className="h-full progress-bar rounded-full transition-all duration-500" style={{ width: `${progressPct}%` }} />
          </div>
        </div>
      </div>
      <nav className="flex-1 overflow-y-auto py-2">
        {course?.modules?.map((mod, mi) => (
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
                    isSelected ? "bg-primary/10 text-primary font-semibold" : "hover:bg-muted/60 text-foreground/80"
                  }`}
                >
                  {isComplete ? (
                    <CheckCircle2 className="h-4 w-4 text-primary flex-shrink-0 mt-0.5" />
                  ) : (
                    <Circle className={`h-4 w-4 flex-shrink-0 mt-0.5 ${isSelected ? "text-primary" : "text-muted-foreground/50"}`} />
                  )}
                  <span className="flex-1 leading-snug">{li + 1}. {lesson.title}</span>
                  {lesson.durationSeconds ? (
                    <span className="text-xs text-muted-foreground flex-shrink-0 mt-0.5">{formatDuration(lesson.durationSeconds)}</span>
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
      {/* Desktop sidebar */}
      <aside className="hidden md:flex w-72 flex-col border-r bg-card flex-shrink-0 overflow-hidden">
        <Sidebar />
      </aside>

      {/* Mobile sidebar drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div className="absolute inset-0 bg-black/50" onClick={() => setSidebarOpen(false)} />
          <aside className="absolute left-0 top-0 bottom-0 w-80 bg-card flex flex-col shadow-2xl">
            <div className="flex items-center justify-between p-4 border-b">
              <span className="font-bold text-sm">Lessons</span>
              <button onClick={() => setSidebarOpen(false)} className="p-1 rounded-md hover:bg-muted transition-colors">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 overflow-hidden"><Sidebar /></div>
          </aside>
        </div>
      )}

      {/* Main content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Top bar */}
        <header className="flex items-center gap-3 px-4 py-3 border-b bg-background/95 backdrop-blur flex-shrink-0">
          <button className="md:hidden p-2 rounded-md hover:bg-muted transition-colors" onClick={() => setSidebarOpen(true)}>
            <Menu className="h-5 w-5" />
          </button>
          {selectedModule && selectedLesson && (
            <div className="flex items-center gap-2 text-sm text-muted-foreground min-w-0">
              <span className="truncate hidden sm:block">{selectedModule.title}</span>
              <ChevronRight className="h-4 w-4 flex-shrink-0 hidden sm:block" />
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
            <div className="max-w-4xl mx-auto px-4 md:px-6 py-6 space-y-5">

              {/* Tab bar */}
              <div className="flex items-center gap-1 border-b">
                {TABS.filter((t) => t.show).map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 -mb-px transition-colors ${
                      activeTab === tab.id
                        ? "border-primary text-primary"
                        : "border-transparent text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    <tab.icon className="h-4 w-4" />
                    {tab.label}
                  </button>
                ))}
              </div>

              {/* VIDEO TAB */}
              {activeTab === "video" && (
                <div className="space-y-5">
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

                  <div className="flex items-start justify-between gap-4 flex-wrap">
                    <div>
                      <h1 className="text-2xl font-bold tracking-tight">{selectedLesson.title}</h1>
                      {selectedLesson.durationSeconds && (
                        <p className="text-sm text-muted-foreground mt-0.5">{formatDuration(selectedLesson.durationSeconds)}</p>
                      )}
                    </div>
                    <div className="flex items-center gap-3 flex-shrink-0">
                      {nextLesson && (
                        <Button variant="outline" size="sm" className="gap-2" onClick={() => setSelectedLessonId(nextLesson.id)}>
                          Next <ChevronRight className="h-4 w-4" />
                        </Button>
                      )}
                      {isCurrentComplete ? (
                        <Button variant="outline" size="sm" className="gap-2 text-primary border-primary/30 bg-primary/5">
                          <CheckCircle2 className="h-4 w-4" /> Completed
                        </Button>
                      ) : (
                        <Button size="sm" className="gap-2" onClick={handleMarkComplete} disabled={markComplete.isPending}>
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
              )}

              {/* CODE TAB */}
              {activeTab === "code" && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="font-bold text-lg">Code Practice</h2>
                      <p className="text-sm text-muted-foreground">Write and run JavaScript code in the browser.</p>
                    </div>
                    <Button onClick={handleRunCode} className="gap-2">
                      <PlayCircle className="h-4 w-4" /> Run Code
                    </Button>
                  </div>

                  {selectedLesson.codeExercise && (
                    <div className="rounded-xl border bg-amber-50 dark:bg-amber-950/20 border-amber-200 dark:border-amber-800 p-4">
                      <p className="text-sm font-semibold text-amber-800 dark:text-amber-400 mb-1">Exercise</p>
                      <p className="text-sm text-amber-700 dark:text-amber-300 whitespace-pre-wrap">{selectedLesson.codeExercise}</p>
                    </div>
                  )}

                  <div className="rounded-xl border overflow-hidden shadow-sm">
                    <div className="flex items-center justify-between px-4 py-2 bg-muted/80 border-b">
                      <span className="text-xs font-mono font-semibold text-muted-foreground uppercase">
                        {selectedLesson.codeLanguage || "javascript"}
                      </span>
                    </div>
                    <Suspense fallback={<div className="h-64 flex items-center justify-center text-sm text-muted-foreground">Loading editor...</div>}>
                      <MonacoEditor
                        height="320px"
                        language={selectedLesson.codeLanguage || "javascript"}
                        value={userCode}
                        onChange={(v) => setUserCode(v || "")}
                        theme="vs-dark"
                        options={{
                          fontSize: 14,
                          minimap: { enabled: false },
                          lineNumbers: "on",
                          scrollBeyondLastLine: false,
                          wordWrap: "on",
                          padding: { top: 12, bottom: 12 },
                          fontFamily: "Menlo, Monaco, 'Courier New', monospace",
                        }}
                      />
                    </Suspense>
                  </div>

                  {codeOutput !== null && (
                    <div className="rounded-xl border overflow-hidden">
                      <div className="px-4 py-2 bg-muted/80 border-b flex items-center justify-between">
                        <span className="text-xs font-mono font-semibold text-muted-foreground uppercase">Output</span>
                        <button onClick={() => setCodeOutput(null)} className="text-xs text-muted-foreground hover:text-foreground">Clear</button>
                      </div>
                      <pre className={`px-4 py-3 text-sm font-mono whitespace-pre-wrap ${codeOutput.startsWith("Error:") ? "text-destructive bg-destructive/5" : "text-foreground"}`}>
                        {codeOutput}
                      </pre>
                      {selectedLesson.expectedOutput && (
                        <div className="px-4 py-2 border-t bg-muted/30 text-xs text-muted-foreground">
                          Expected: <code className="font-mono">{selectedLesson.expectedOutput}</code>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* NOTES TAB */}
              {activeTab === "notes" && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="font-bold text-lg">My Notes</h2>
                      <p className="text-sm text-muted-foreground">Personal notes for this lesson — saved locally in your browser.</p>
                    </div>
                    <Button
                      onClick={handleSaveNote}
                      variant={noteSaved ? "outline" : "default"}
                      size="sm"
                      className="gap-2"
                    >
                      {noteSaved ? (
                        <><CheckCircle2 className="h-4 w-4 text-emerald-500" /> Saved!</>
                      ) : (
                        <><Save className="h-4 w-4" /> Save Notes</>
                      )}
                    </Button>
                  </div>

                  <textarea
                    className="w-full rounded-xl border border-input bg-background px-4 py-4 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring resize-none font-mono leading-relaxed"
                    rows={16}
                    placeholder={`Take notes on "${selectedLesson?.title}"...\n\nYour notes are saved locally and persist across sessions.`}
                    value={noteText}
                    onChange={(e) => setNoteText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "s" && (e.metaKey || e.ctrlKey)) {
                        e.preventDefault();
                        handleSaveNote();
                      }
                    }}
                  />
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span>Tip: Press Cmd+S to save</span>
                    <span>{noteText.length} characters</span>
                  </div>
                </div>
              )}

              {/* DISCUSSION TAB */}
              {activeTab === "discussion" && (
                <div className="space-y-5">
                  <div>
                    <h2 className="font-bold text-lg">Discussion</h2>
                    <p className="text-sm text-muted-foreground">Ask questions or share insights about this lesson.</p>
                  </div>

                  <div className="flex gap-3">
                    <div className="flex-1">
                      <textarea
                        className="w-full rounded-xl border border-input bg-background px-4 py-3 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring resize-none"
                        rows={3}
                        placeholder="Ask a question or share a thought..."
                        value={commentText}
                        onChange={(e) => setCommentText(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) handlePostComment();
                        }}
                      />
                      <p className="text-xs text-muted-foreground mt-1">Press Cmd+Enter to post</p>
                    </div>
                    <Button
                      onClick={handlePostComment}
                      disabled={!commentText.trim() || createComment.isPending}
                      className="self-start gap-2"
                    >
                      <Send className="h-4 w-4" />
                      Post
                    </Button>
                  </div>

                  {!comments?.length ? (
                    <div className="text-center py-12 border-2 border-dashed rounded-2xl">
                      <MessageSquare className="h-8 w-8 text-muted-foreground mx-auto mb-2 opacity-40" />
                      <p className="text-sm text-muted-foreground">No comments yet. Be the first to ask a question!</p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {comments.map((comment) => (
                        <div key={comment.id} className="rounded-xl border bg-card p-4">
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex items-center gap-2.5 mb-2">
                              <div className="h-7 w-7 rounded-full bg-primary/20 flex items-center justify-center flex-shrink-0">
                                <span className="text-xs font-bold text-primary">
                                  {comment.displayName?.[0]?.toUpperCase() || "S"}
                                </span>
                              </div>
                              <div>
                                <span className="text-sm font-semibold">{comment.displayName}</span>
                                <span className="text-xs text-muted-foreground ml-2">
                                  {new Date(comment.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                                </span>
                              </div>
                            </div>
                          </div>
                          <p className="text-sm text-foreground/90 leading-relaxed">{comment.content}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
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
