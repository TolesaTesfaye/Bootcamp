import { useParams, Link } from "wouter";
import {
  useGetCourse,
  useUpdateCourse,
  useCreateModule,
  useDeleteModule,
  useCreateLesson,
  useUpdateLesson,
  useDeleteLesson,
  getGetCourseQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Layout } from "@/components/layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { useToast } from "@/hooks/use-toast";
import {
  ChevronLeft,
  Plus,
  Trash2,
  Pencil,
  PlayCircle,
  GripVertical,
  Eye,
  EyeOff,
  Save,
  Video,
} from "lucide-react";
import { useEffect, useState } from "react";

const LEVELS = ["Beginner", "Intermediate", "Advanced"];

type LessonForm = {
  title: string;
  description: string;
  youtubeVideoId: string;
  durationSeconds: string;
  order: string;
};

const emptyLessonForm: LessonForm = {
  title: "",
  description: "",
  youtubeVideoId: "",
  durationSeconds: "",
  order: "0",
};

export default function AdminCourse() {
  const params = useParams<{ id: string }>();
  const courseId = parseInt(params.id ?? "");
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: course, isLoading } = useGetCourse(courseId, {
    query: { enabled: !!courseId, queryKey: getGetCourseQueryKey(courseId) },
  });

  const [courseForm, setCourseForm] = useState({
    title: "",
    description: "",
    instructor: "",
    level: "Beginner",
    thumbnailUrl: "",
    published: false,
  });

  const [lessonDialog, setLessonDialog] = useState<{
    open: boolean;
    moduleId: number | null;
    lessonId: number | null;
    form: LessonForm;
  }>({ open: false, moduleId: null, lessonId: null, form: emptyLessonForm });

  const [newModuleTitle, setNewModuleTitle] = useState("");
  const [addingModule, setAddingModule] = useState(false);

  useEffect(() => {
    if (course) {
      setCourseForm({
        title: course.title,
        description: course.description,
        instructor: course.instructor,
        level: course.level,
        thumbnailUrl: course.thumbnailUrl ?? "",
        published: course.published,
      });
    }
  }, [course?.id]);

  function invalidate() {
    queryClient.invalidateQueries({ queryKey: getGetCourseQueryKey(courseId) });
  }

  const updateCourse = useUpdateCourse();
  const createModule = useCreateModule();
  const deleteModule = useDeleteModule();
  const createLesson = useCreateLesson();
  const updateLesson = useUpdateLesson();
  const deleteLesson = useDeleteLesson();

  function handleSaveCourse() {
    updateCourse.mutate(
      { id: courseId, data: { ...courseForm, thumbnailUrl: courseForm.thumbnailUrl || undefined } },
      {
        onSuccess: () => { invalidate(); toast({ title: "Saved!", description: "Course info updated." }); },
        onError: () => toast({ title: "Error", description: "Could not save.", variant: "destructive" }),
      }
    );
  }

  function handleAddModule() {
    if (!newModuleTitle.trim()) return;
    const order = (course?.modules?.length ?? 0);
    createModule.mutate(
      { data: { courseId, title: newModuleTitle, order } },
      {
        onSuccess: () => {
          invalidate();
          setNewModuleTitle("");
          setAddingModule(false);
          toast({ title: "Module added!" });
        },
        onError: () => toast({ title: "Error", description: "Could not add module.", variant: "destructive" }),
      }
    );
  }

  function handleDeleteModule(id: number) {
    deleteModule.mutate(
      { id },
      {
        onSuccess: () => { invalidate(); toast({ title: "Module deleted." }); },
        onError: () => toast({ title: "Error", description: "Could not delete module.", variant: "destructive" }),
      }
    );
  }

  function openAddLesson(moduleId: number) {
    const mod = course?.modules?.find((m) => m.id === moduleId);
    const order = mod?.lessons?.length ?? 0;
    setLessonDialog({ open: true, moduleId, lessonId: null, form: { ...emptyLessonForm, order: String(order) } });
  }

  function openEditLesson(lesson: { id: number; title: string; description?: string | null; youtubeVideoId: string; durationSeconds?: number | null; order: number; moduleId: number }) {
    setLessonDialog({
      open: true,
      moduleId: lesson.moduleId,
      lessonId: lesson.id,
      form: {
        title: lesson.title,
        description: lesson.description ?? "",
        youtubeVideoId: lesson.youtubeVideoId,
        durationSeconds: lesson.durationSeconds ? String(Math.round(lesson.durationSeconds / 60)) : "",
        order: String(lesson.order),
      },
    });
  }

  function handleSaveLesson() {
    const { moduleId, lessonId, form } = lessonDialog;
    if (!form.title.trim() || !form.youtubeVideoId.trim() || !moduleId) return;
    const durationSeconds = form.durationSeconds ? parseInt(form.durationSeconds) * 60 : undefined;
    const order = parseInt(form.order) || 0;

    if (lessonId) {
      updateLesson.mutate(
        { id: lessonId, data: { title: form.title, description: form.description || undefined, youtubeVideoId: form.youtubeVideoId, durationSeconds, order } },
        {
          onSuccess: () => { invalidate(); setLessonDialog((d) => ({ ...d, open: false })); toast({ title: "Lesson updated!" }); },
          onError: () => toast({ title: "Error", description: "Could not update lesson.", variant: "destructive" }),
        }
      );
    } else {
      createLesson.mutate(
        { data: { moduleId, title: form.title, description: form.description || undefined, youtubeVideoId: form.youtubeVideoId, durationSeconds, order } },
        {
          onSuccess: () => { invalidate(); setLessonDialog((d) => ({ ...d, open: false })); toast({ title: "Lesson added!" }); },
          onError: () => toast({ title: "Error", description: "Could not add lesson.", variant: "destructive" }),
        }
      );
    }
  }

  function handleDeleteLesson(id: number) {
    deleteLesson.mutate(
      { id },
      {
        onSuccess: () => { invalidate(); toast({ title: "Lesson deleted." }); },
        onError: () => toast({ title: "Error", description: "Could not delete lesson.", variant: "destructive" }),
      }
    );
  }

  if (isLoading) {
    return (
      <Layout>
        <div className="container px-4 md:px-6 py-8 max-w-4xl space-y-6">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-64 w-full rounded-2xl" />
          <Skeleton className="h-48 w-full rounded-2xl" />
        </div>
      </Layout>
    );
  }

  if (!course) {
    return (
      <Layout>
        <div className="container px-4 md:px-6 py-20 text-center">
          <h2 className="text-xl font-bold mb-2">Course not found</h2>
          <Link href="/admin"><Button variant="outline">Back to Admin</Button></Link>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="container px-4 md:px-6 py-8 max-w-4xl animate-fade-in">
        <div className="flex items-center gap-3 mb-8">
          <Link href="/admin">
            <button className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors font-medium">
              <ChevronLeft className="h-4 w-4" />
              Admin
            </button>
          </Link>
          <span className="text-muted-foreground">/</span>
          <h1 className="font-bold text-lg truncate">{course.title}</h1>
          <span className={`ml-auto text-xs font-semibold px-2.5 py-1 rounded-full ${course.published ? "bg-emerald-100 text-emerald-700" : "bg-muted text-muted-foreground"}`}>
            {course.published ? "Live" : "Draft"}
          </span>
        </div>

        <div className="rounded-2xl border bg-card p-6 mb-6">
          <h2 className="font-bold text-base mb-5 flex items-center gap-2">
            <Pencil className="h-4 w-4 text-primary" />
            Course Info
          </h2>
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium mb-1.5 block">Title *</label>
              <Input value={courseForm.title} onChange={(e) => setCourseForm({ ...courseForm, title: e.target.value })} />
            </div>
            <div>
              <label className="text-sm font-medium mb-1.5 block">Description</label>
              <textarea
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring resize-none"
                rows={3}
                value={courseForm.description}
                onChange={(e) => setCourseForm({ ...courseForm, description: e.target.value })}
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium mb-1.5 block">Instructor</label>
                <Input value={courseForm.instructor} onChange={(e) => setCourseForm({ ...courseForm, instructor: e.target.value })} />
              </div>
              <div>
                <label className="text-sm font-medium mb-1.5 block">Level</label>
                <select
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  value={courseForm.level}
                  onChange={(e) => setCourseForm({ ...courseForm, level: e.target.value })}
                >
                  {LEVELS.map((l) => <option key={l}>{l}</option>)}
                </select>
              </div>
            </div>
            <div>
              <label className="text-sm font-medium mb-1.5 block">Thumbnail URL</label>
              <Input placeholder="https://..." value={courseForm.thumbnailUrl} onChange={(e) => setCourseForm({ ...courseForm, thumbnailUrl: e.target.value })} />
            </div>
            <div className="flex items-center justify-between pt-2">
              <label className="flex items-center gap-2.5 cursor-pointer select-none">
                <div
                  className={`h-5 w-9 rounded-full transition-colors ${courseForm.published ? "bg-primary" : "bg-muted"} relative`}
                  onClick={() => setCourseForm({ ...courseForm, published: !courseForm.published })}
                >
                  <div className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform ${courseForm.published ? "translate-x-4" : "translate-x-0.5"}`} />
                </div>
                <span className="text-sm font-medium flex items-center gap-1.5">
                  {courseForm.published ? <Eye className="h-4 w-4 text-emerald-600" /> : <EyeOff className="h-4 w-4 text-muted-foreground" />}
                  {courseForm.published ? "Published (visible to students)" : "Draft (hidden from students)"}
                </span>
              </label>
              <Button onClick={handleSaveCourse} disabled={updateCourse.isPending} className="gap-2">
                <Save className="h-4 w-4" />
                {updateCourse.isPending ? "Saving..." : "Save Changes"}
              </Button>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border bg-card overflow-hidden">
          <div className="px-6 py-4 border-b flex items-center justify-between">
            <h2 className="font-bold text-base flex items-center gap-2">
              <Video className="h-4 w-4 text-primary" />
              Modules & Lessons
            </h2>
            <Button size="sm" variant="outline" onClick={() => setAddingModule(true)} className="gap-1.5">
              <Plus className="h-4 w-4" />
              Add Module
            </Button>
          </div>

          <div className="divide-y">
            {course.modules?.map((mod, mi) => (
              <div key={mod.id} className="p-5">
                <div className="flex items-center gap-3 mb-3">
                  <div className="flex h-7 w-7 items-center justify-center rounded-full bg-primary/10 text-primary text-xs font-bold flex-shrink-0">
                    {mi + 1}
                  </div>
                  <h3 className="font-semibold flex-1">{mod.title}</h3>
                  <div className="flex gap-2">
                    <Button size="sm" variant="ghost" className="gap-1.5 text-xs" onClick={() => openAddLesson(mod.id)}>
                      <Plus className="h-3.5 w-3.5" />
                      Add Lesson
                    </Button>
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button size="sm" variant="ghost" className="text-destructive hover:bg-destructive/10 px-2">
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Delete module?</AlertDialogTitle>
                          <AlertDialogDescription>
                            This will delete "{mod.title}" and all its lessons.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                          <AlertDialogAction className="bg-destructive hover:bg-destructive/90 text-white" onClick={() => handleDeleteModule(mod.id)}>
                            Delete
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                </div>

                {mod.lessons?.length === 0 ? (
                  <div className="ml-10 text-sm text-muted-foreground py-3 border-l-2 border-dashed border-muted pl-4">
                    No lessons yet.{" "}
                    <button onClick={() => openAddLesson(mod.id)} className="text-primary hover:underline font-medium">
                      Add the first lesson
                    </button>
                  </div>
                ) : (
                  <ul className="ml-10 space-y-1.5">
                    {mod.lessons?.map((lesson, li) => (
                      <li key={lesson.id} className="flex items-center gap-3 p-3 rounded-lg border bg-muted/20 hover:bg-muted/40 transition-colors">
                        <GripVertical className="h-4 w-4 text-muted-foreground/40 flex-shrink-0" />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium truncate">{li + 1}. {lesson.title}</p>
                          <p className="text-xs text-muted-foreground font-mono truncate">ID: {lesson.youtubeVideoId}</p>
                        </div>
                        <div className="flex gap-1.5 flex-shrink-0">
                          <Button size="sm" variant="ghost" className="h-7 px-2" onClick={() => openEditLesson({ ...lesson, moduleId: mod.id })}>
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button size="sm" variant="ghost" className="h-7 px-2 text-destructive hover:bg-destructive/10">
                                <Trash2 className="h-3.5 w-3.5" />
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>Delete lesson?</AlertDialogTitle>
                                <AlertDialogDescription>This will permanently delete "{lesson.title}".</AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                <AlertDialogAction className="bg-destructive hover:bg-destructive/90 text-white" onClick={() => handleDeleteLesson(lesson.id)}>
                                  Delete
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ))}

            {addingModule && (
              <div className="p-5 bg-muted/10">
                <label className="text-sm font-medium mb-2 block">New module title</label>
                <div className="flex gap-2">
                  <Input
                    autoFocus
                    placeholder="e.g. Advanced Hooks"
                    value={newModuleTitle}
                    onChange={(e) => setNewModuleTitle(e.target.value)}
                    onKeyDown={(e) => { if (e.key === "Enter") handleAddModule(); if (e.key === "Escape") setAddingModule(false); }}
                  />
                  <Button onClick={handleAddModule} disabled={!newModuleTitle.trim() || createModule.isPending}>
                    Add
                  </Button>
                  <Button variant="outline" onClick={() => setAddingModule(false)}>Cancel</Button>
                </div>
              </div>
            )}

            {!course.modules?.length && !addingModule && (
              <div className="text-center py-12 text-muted-foreground">
                <PlayCircle className="h-8 w-8 mx-auto mb-2 opacity-40" />
                <p className="text-sm">No modules yet. Add the first module above.</p>
              </div>
            )}
          </div>
        </div>
      </div>

      <Dialog open={lessonDialog.open} onOpenChange={(open) => setLessonDialog((d) => ({ ...d, open }))}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{lessonDialog.lessonId ? "Edit Lesson" : "Add Lesson"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div>
              <label className="text-sm font-medium mb-1.5 block">Lesson Title *</label>
              <Input
                placeholder="e.g. Introduction to Hooks"
                value={lessonDialog.form.title}
                onChange={(e) => setLessonDialog((d) => ({ ...d, form: { ...d.form, title: e.target.value } }))}
              />
            </div>
            <div>
              <label className="text-sm font-medium mb-1.5 block">YouTube Video ID *</label>
              <Input
                placeholder="e.g. dQw4w9WgXcQ"
                value={lessonDialog.form.youtubeVideoId}
                onChange={(e) => setLessonDialog((d) => ({ ...d, form: { ...d.form, youtubeVideoId: e.target.value } }))}
              />
              <p className="text-xs text-muted-foreground mt-1">
                The ID after <code className="bg-muted px-1 rounded">?v=</code> in the YouTube URL. Works with unlisted videos.
              </p>
            </div>
            <div>
              <label className="text-sm font-medium mb-1.5 block">Description</label>
              <textarea
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring resize-none"
                rows={2}
                placeholder="Brief overview of this lesson"
                value={lessonDialog.form.description}
                onChange={(e) => setLessonDialog((d) => ({ ...d, form: { ...d.form, description: e.target.value } }))}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-sm font-medium mb-1.5 block">Duration (minutes)</label>
                <Input
                  type="number"
                  min="0"
                  placeholder="e.g. 15"
                  value={lessonDialog.form.durationSeconds}
                  onChange={(e) => setLessonDialog((d) => ({ ...d, form: { ...d.form, durationSeconds: e.target.value } }))}
                />
              </div>
              <div>
                <label className="text-sm font-medium mb-1.5 block">Order</label>
                <Input
                  type="number"
                  min="0"
                  value={lessonDialog.form.order}
                  onChange={(e) => setLessonDialog((d) => ({ ...d, form: { ...d.form, order: e.target.value } }))}
                />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setLessonDialog((d) => ({ ...d, open: false }))}>Cancel</Button>
            <Button
              onClick={handleSaveLesson}
              disabled={!lessonDialog.form.title.trim() || !lessonDialog.form.youtubeVideoId.trim() || createLesson.isPending || updateLesson.isPending}
            >
              {lessonDialog.lessonId ? "Save Changes" : "Add Lesson"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Layout>
  );
}
