import { useListCourses, useGetEnrollmentSummary, useListEnrollments, getListCoursesQueryKey, getGetEnrollmentSummaryQueryKey } from "@workspace/api-client-react";
import { getUserId } from "@/lib/user";
import { Link } from "wouter";
import { Layout } from "@/components/layout";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Users, PlayCircle, BookCheck } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

export default function Home() {
  const userId = getUserId();
  
  const { data: courses, isLoading: isLoadingCourses } = useListCourses({
    query: { queryKey: getListCoursesQueryKey() }
  });
  
  const { data: summary, isLoading: isLoadingSummary } = useGetEnrollmentSummary({
    query: { queryKey: getGetEnrollmentSummaryQueryKey() }
  });

  const { data: enrollments } = useListEnrollments({ userId });

  const publishedCourses = courses?.filter((c) => c.published) || [];

  return (
    <Layout>
      <div className="container py-8 md:py-12 px-4 md:px-6">
        <div className="flex flex-col md:flex-row gap-8 items-start justify-between mb-12">
          <div className="space-y-4 max-w-2xl">
            <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight">Master new skills.</h1>
            <p className="text-xl text-muted-foreground leading-relaxed">
              Premium, highly-focused courses designed to get you from zero to dangerous in record time.
            </p>
          </div>
          
          <Card className="w-full md:w-auto bg-primary/5 border-primary/20">
            <CardContent className="p-6 flex gap-6">
              <div className="flex flex-col items-center justify-center">
                <span className="text-3xl font-bold text-primary">{summary?.totalStudents || summary?.totalEnrollments || 0}</span>
                <span className="text-sm text-muted-foreground font-medium flex items-center gap-1"><Users className="w-4 h-4"/> Enrollments</span>
              </div>
              <div className="w-px bg-border"></div>
              <div className="flex flex-col items-center justify-center">
                <span className="text-3xl font-bold">{summary?.totalCourses || 0}</span>
                <span className="text-sm text-muted-foreground font-medium flex items-center gap-1"><BookCheck className="w-4 h-4"/> Courses</span>
              </div>
            </CardContent>
          </Card>
        </div>

        <h2 className="text-2xl font-bold mb-6">Available Courses</h2>
        
        {isLoadingCourses ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <Card key={i} className="overflow-hidden">
                <Skeleton className="w-full aspect-video" />
                <CardHeader>
                  <Skeleton className="h-6 w-2/3 mb-2" />
                  <Skeleton className="h-4 w-1/2" />
                </CardHeader>
              </Card>
            ))}
          </div>
        ) : publishedCourses.length === 0 ? (
          <div className="text-center py-12 border rounded-lg bg-muted/20">
            <p className="text-muted-foreground">No courses available right now.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {publishedCourses.map((course) => {
              const isEnrolled = enrollments?.some((e) => e.courseId === course.id);
              
              return (
                <Link key={course.id} href={`/courses/${course.id}`}>
                  <Card className="overflow-hidden h-full flex flex-col hover:border-primary/50 transition-colors group cursor-pointer">
                    {course.thumbnailUrl ? (
                      <div className="aspect-video w-full overflow-hidden bg-muted">
                        <img 
                          src={course.thumbnailUrl} 
                          alt={course.title} 
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" 
                        />
                      </div>
                    ) : (
                      <div className="aspect-video w-full bg-muted flex items-center justify-center group-hover:bg-muted/80 transition-colors">
                        <PlayCircle className="w-12 h-12 text-muted-foreground/50" />
                      </div>
                    )}
                    <CardHeader>
                      <div className="flex justify-between items-start mb-2">
                        <Badge variant="secondary" className="font-semibold">{course.level}</Badge>
                        {isEnrolled && <Badge variant="default">Enrolled</Badge>}
                      </div>
                      <CardTitle className="line-clamp-2">{course.title}</CardTitle>
                      <CardDescription>by {course.instructor}</CardDescription>
                    </CardHeader>
                    <CardContent className="flex-1">
                      <p className="text-sm text-muted-foreground line-clamp-3">
                        {course.description}
                      </p>
                    </CardContent>
                    <CardFooter className="text-sm text-muted-foreground border-t bg-muted/10 pt-4 flex justify-between">
                      <div className="flex items-center gap-1">
                        <BookCheck className="w-4 h-4" />
                        {course.totalLessons || 0} lessons
                      </div>
                      <div className="flex items-center gap-1">
                        <Users className="w-4 h-4" />
                        {course.enrollmentCount || 0} enrolled
                      </div>
                    </CardFooter>
                  </Card>
                </Link>
              )
            })}
          </div>
        )}
      </div>
    </Layout>
  );
}
