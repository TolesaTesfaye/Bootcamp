import {
  useListCourses,
  useCreateCourse,
  useDeleteCourse,
  useUpdateCourse,
  useGetEnrollmentSummary,
  getListCoursesQueryKey,
  getGetEnrollmentSummaryQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Link, useLocation } from "wouter";
import { Layout } from "@/components/layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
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
  Plus,
  Pencil,
  Trash2,
  Users,
  BookOpen,
  PlayCircle,
  Eye,
  EyeOff,
  ShieldCheck,
  LayoutDashboard,
} from "lucide-react";
import { useState } from "react";

const LEVELS = ["Beginner", "Intermediate", "Advanced"];
const LEVEL_COLORS: Record<string, string> = {
  Beginner: "bg-emerald-100 text-emerald-700 border-emerald-200",
  Intermediate: "bg-amber-100 text-amber-700 border-amber-200",
  Advanced: "bg-rose-100 text-rose-700 border-rose-200",
};

type CourseForm = {
  title: string;
  description: string;
  instructor: string;
  level: string;
  thumbnailUrl: string;
  published: boolean;
};

const emptyForm: CourseForm = {
  title: "",
  description: "",
  instructor: "",
  level: "Beginner",
  thumbnailUrl: "",
  published: false,
};

export default function Admin() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [, navigate] = useLocation();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [form, setForm] = useState<CourseForm>(emptyForm);

  const { data: courses, isLoading } = useListCourses({
    query: { queryKey: getListCoursesQueryKey() },
  });

  const { data: summary } = useGetEnrollmentSummary({
    query: { queryKey: getGetEnrollmentSummaryQueryKey() },
  });

  const createMutation = useCreateCourse();
  const deleteMutation = useDeleteCourse();
  const updateMutation = useUpdateCourse();

  function invalidate() {
    queryClient.invalidateQueries({ queryKey: getListCoursesQueryKey() });
    queryClient.invalidateQueries({ queryKey: getGetEnrollmentSummaryQueryKey() });
  }

  function handleCreate() {
    if (!form.title.trim()) return;
    createMutation.mutate(
      { data: { ...form, thumbnailUrl: form.thumbnailUrl || undefined } },
      {
        onSuccess: (course) => {
          invalidate();
          setDialogOpen(false);
          setForm(emptyForm);
          toast({ title: "Course created!", description: form.title });
          navigate(`/admin/courses/${course.id}`);
        },
        onError: () => toast({ title: "Error", description: "Could not create course.", variant: "destructive" }),
      }
    );
  }

  function handleDelete(id: number, title: string) {
    deleteMutation.mutate(
      { id },
      {
        onSuccess: () => {
          invalidate();
          toast({ title: "Deleted", description: `"${title}" has been removed.` });
        },
        onError: () => toast({ title: "Error", description: "Could not delete course.", variant: "destructive" }),
      }
    );
  }

  function togglePublished(id: number, published: boolean) {
    updateMutation.mutate(
      { id, data: { published: !published } },
      {
        onSuccess: () => {
          invalidate();
          toast({ title: !published ? "Published" : "Unpublished", description: "Course visibility updated." });
        },
        onError: () => toast({ title: "Error", description: "Could not update course.", variant: "destructive" }),
      }
    );
  }

  return (
    <Layout>
      <div className="container px-4 md:px-6 py-8 md:py-12 max-w-5xl animate-fade-in">
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center">
              <LayoutDashboard className="h-5 w-5 text-primary" />
            </div>
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight">Admin Dashboard</h1>
              <p className="text-sm text-muted-foreground">Manage your courses and content</p>
            </div>
          </div>
          <Button onClick={() => setDialogOpen(true)} className="gap-2 shadow-sm">
            <Plus className="h-4 w-4" />
            New Course
          </Button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-10">
          {[
            { label: "Total Courses", value: summary?.totalCourses ?? 0, icon: BookOpen },
            { label: "Total Enrollments", value: summary?.totalEnrollments ?? 0, icon: Users },
            { label: "Total Lessons", value: summary?.totalLessons ?? 0, icon: PlayCircle },
          ].map((stat) => (
            <div key={stat.label} className="rounded-xl border bg-card p-5 flex items-center gap-4">
              <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                <stat.icon className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-extrabold">{stat.value}</p>
                <p className="text-sm text-muted-foreground">{stat.label}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="rounded-2xl border overflow-hidden">
          <div className="px-5 py-4 border-b bg-muted/30 flex items-center justify-between">
            <h2 className="font-bold text-sm uppercase tracking-wider text-muted-foreground">All Courses</h2>
            <span className="text-sm text-muted-foreground">{courses?.length ?? 0} total</span>
          </div>

          {isLoading ? (
            <div className="divide-y">
              {[1, 2, 3].map((i) => (
                <div key={i} className="flex items-center gap-4 p-5">
                  <Skeleton className="h-14 w-20 rounded-lg flex-shrink-0" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-5 w-1/2" />
                    <Skeleton className="h-4 w-1/3" />
                  </div>
                  <div className="flex gap-2">
                    <Skeleton className="h-8 w-20 rounded-md" />
                    <Skeleton className="h-8 w-8 rounded-md" />
                  </div>
                </div>
              ))}
            </div>
          ) : !courses?.length ? (
            <div className="text-center py-16">
              <BookOpen className="h-10 w-10 text-muted-foreground mx-auto mb-3 opacity-50" />
              <p className="font-medium mb-1">No courses yet</p>
              <p className="text-sm text-muted-foreground mb-4">Create your first course to get started.</p>
              <Button size="sm" onClick={() => setDialogOpen(true)} className="gap-2">
                <Plus className="h-4 w-4" />
                New Course
              </Button>
            </div>
          ) : (
            <ul className="divide-y">
              {courses.map((course) => (
                <li key={course.id} className="flex items-center gap-4 p-5 hover:bg-muted/20 transition-colors">
                  <div className="h-14 w-20 rounded-lg overflow-hidden bg-muted flex-shrink-0">
                    {course.thumbnailUrl ? (
                      <img src={course.thumbnailUrl} alt={course.title} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full hero-gradient flex items-center justify-center">
                        <PlayCircle className="h-6 w-6 text-white/30" />
                      </div>
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-0.5 flex-wrap">
                      <h3 className="font-semibold truncate">{course.title}</h3>
                      <span className={`text-xs font-semibold px-2 py-0.5 rounded-full border ${LEVEL_COLORS[course.level] || "bg-secondary text-secondary-foreground"}`}>
                        {course.level}
                      </span>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      {course.instructor} · {course.totalLessons ?? 0} lessons · {course.enrollmentCount ?? 0} enrolled
                    </p>
                  </div>

                  <div className="flex items-center gap-2 flex-shrink-0">
                    <button
                      onClick={() => togglePublished(course.id, course.published)}
                      title={course.published ? "Unpublish" : "Publish"}
                      className={`flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-md border transition-colors ${
                        course.published
                          ? "bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100"
                          : "bg-muted text-muted-foreground border-border hover:bg-muted/80"
                      }`}
                    >
                      {course.published ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                      <span className="hidden sm:inline">{course.published ? "Live" : "Draft"}</span>
                    </button>

                    <Link href={`/admin/courses/${course.id}`}>
                      <Button variant="outline" size="sm" className="gap-1.5">
                        <Pencil className="h-3.5 w-3.5" />
                        <span className="hidden sm:inline">Edit</span>
                      </Button>
                    </Link>

                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button variant="outline" size="sm" className="text-destructive hover:bg-destructive/10 hover:border-destructive/30">
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Delete course?</AlertDialogTitle>
                          <AlertDialogDescription>
                            This will permanently delete "{course.title}" and all its modules, lessons, and enrollments. This cannot be undone.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                          <AlertDialogAction
                            className="bg-destructive hover:bg-destructive/90 text-white"
                            onClick={() => handleDelete(course.id, course.title)}
                          >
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
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Create New Course</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div>
              <label className="text-sm font-medium mb-1.5 block">Title *</label>
              <Input
                placeholder="e.g. Full-Stack Web Development"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
              />
            </div>
            <div>
              <label className="text-sm font-medium mb-1.5 block">Description</label>
              <textarea
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring resize-none"
                rows={3}
                placeholder="What will students learn?"
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-sm font-medium mb-1.5 block">Instructor</label>
                <Input
                  placeholder="Instructor name"
                  value={form.instructor}
                  onChange={(e) => setForm({ ...form, instructor: e.target.value })}
                />
              </div>
              <div>
                <label className="text-sm font-medium mb-1.5 block">Level</label>
                <select
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  value={form.level}
                  onChange={(e) => setForm({ ...form, level: e.target.value })}
                >
                  {LEVELS.map((l) => <option key={l}>{l}</option>)}
                </select>
              </div>
            </div>
            <div>
              <label className="text-sm font-medium mb-1.5 block">Thumbnail URL</label>
              <Input
                placeholder="https://..."
                value={form.thumbnailUrl}
                onChange={(e) => setForm({ ...form, thumbnailUrl: e.target.value })}
              />
            </div>
            <label className="flex items-center gap-2.5 cursor-pointer select-none">
              <div
                className={`h-5 w-9 rounded-full transition-colors ${form.published ? "bg-primary" : "bg-muted"} relative`}
                onClick={() => setForm({ ...form, published: !form.published })}
              >
                <div className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform ${form.published ? "translate-x-4" : "translate-x-0.5"}`} />
              </div>
              <span className="text-sm font-medium">Publish immediately</span>
            </label>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
            <Button onClick={handleCreate} disabled={!form.title.trim() || createMutation.isPending} className="gap-2">
              {createMutation.isPending ? "Creating..." : "Create & Edit"}
              <ChevronRight className="h-4 w-4" />
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Layout>
  );
}

function ChevronRight(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg {...props} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="m9 18 6-6-6-6" />
    </svg>
  );
}
