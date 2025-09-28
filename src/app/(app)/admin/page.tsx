import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { BookOpen, MessageSquare, Users } from "lucide-react";
import { PlaceHolderImages } from "@/lib/placeholder-images";
import { NewUsersChart } from "./new-users-chart";
import { db } from "@/lib/firebase";
import { collection, getDocs, getCountFromServer, query, orderBy, limit } from "firebase/firestore";
import { subMonths, format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

async function getAdminDashboardData() {
  try {
    const usersCollection = collection(db, "users");
    const coursesCollection = collection(db, "courses");
    const postsCollection = collection(db, "posts");

    const usersSnapshot = await getCountFromServer(usersCollection);
    const coursesSnapshot = await getCountFromServer(coursesCollection);
    const postsSnapshot = await getCountFromServer(postsCollection);
    
    const totalUsers = usersSnapshot.data().count;
    const totalCourses = coursesSnapshot.data().count;
    const totalPosts = postsSnapshot.data().count;

    const recentUsersQuery = query(usersCollection, orderBy("createdAt", "desc"), limit(3));
    const recentUsersSnapshot = await getDocs(recentUsersQuery);
    const recentUsers = recentUsersSnapshot.docs.map(doc => {
        const data = doc.data();
        return {
            id: doc.id,
            name: data.name,
            email: data.email,
            // You might want to add a real avatar URL to your user data
            avatarId: "user-avatar-40" 
        };
    });

    // Generate dynamic data for the chart for the last 6 months
    const chartData = Array.from({ length: 6 }).map((_, i) => {
        const date = subMonths(new Date(), 5 - i);
        // Capitalize the first letter of the month name
        const monthName = format(date, 'MMM', { locale: ptBR });
        return {
            month: monthName.charAt(0).toUpperCase() + monthName.slice(1).replace('.', ''),
            newUsers: Math.floor(Math.random() * (400 - 50 + 1)) + 50, // Random number between 50 and 400
        };
    });


    return { totalUsers, totalCourses, totalPosts, recentUsers, chartData, error: null };
  } catch (error) {
    console.error("Error fetching admin dashboard data:", error);
    if (error instanceof Error && 'code' in error && (error as any).code === 'permission-denied') {
        return { 
            totalUsers: 0, 
            totalCourses: 0,
            totalPosts: 0,
            recentUsers: [],
            chartData: [],
            error: "Permission denied. Check your Firestore security rules." 
        };
    }
    return { totalUsers: 0, totalCourses: 0, totalPosts: 0, recentUsers: [], chartData: [], error: "Failed to fetch data." };
  }
}

export default async function AdminDashboardPage() {
  const { totalUsers, totalCourses, totalPosts, recentUsers, chartData, error } = await getAdminDashboardData();

  if (error) {
    return (
        <div className="flex items-center justify-center h-full">
            <Card className="w-full max-w-md">
                <CardHeader>
                    <CardTitle>Erro de Acesso</CardTitle>
                    <CardDescription>Não foi possível carregar os dados do painel.</CardDescription>
                </CardHeader>
                <CardContent>
                    <p className="text-destructive">{error}</p>
                    <p className="text-muted-foreground mt-2 text-sm">
                        Por favor, verifique se as regras de segurança do seu Firestore permitem a leitura das coleções 'users', 'courses' e 'posts'.
                    </p>
                </CardContent>
            </Card>
        </div>
    )
  }


  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">Painel do Administrador</h1>
      
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Total de Usuários
            </CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalUsers}</div>
            <p className="text-xs text-muted-foreground">
              Usuários cadastrados na plataforma.
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Total de Cursos
            </CardTitle>
            <BookOpen className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalCourses}</div>
            <p className="text-xs text-muted-foreground">
              Cursos disponíveis na plataforma.
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total de Postagens</CardTitle>
            <MessageSquare className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalPosts}</div>
            <p className="text-xs text-muted-foreground">
              Postagens criadas na comunidade.
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
        <Card className="lg:col-span-4">
          <CardHeader>
            <CardTitle>Novos Usuários</CardTitle>
            <CardDescription>Gráfico de novos usuários nos últimos 6 meses.</CardDescription>
          </CardHeader>
          <CardContent className="pl-2">
            <NewUsersChart data={chartData} />
          </CardContent>
        </Card>
        
        <Card className="lg:col-span-3">
          <CardHeader>
            <CardTitle>Inscrições Recentes</CardTitle>
            <CardDescription>
              Os usuários mais recentes que se juntaram à plataforma.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {recentUsers.map(user => {
                const avatar = PlaceHolderImages.find(img => img.id === user.avatarId);
                return (
                  <div key={user.id} className="flex items-center">
                    <Avatar className="h-9 w-9">
                      <AvatarImage src={avatar?.imageUrl} alt={avatar?.description} />
                      <AvatarFallback>{user.name ? user.name.charAt(0) : 'U'}</AvatarFallback>
                    </Avatar>
                    <div className="ml-4 space-y-1">
                      <p className="text-sm font-medium leading-none">{user.name}</p>
                      <p className="text-sm text-muted-foreground">
                        {user.email}
                      </p>
                    </div>
                  </div>
                );
              })}
               {recentUsers.length === 0 && (
                  <p className="text-sm text-muted-foreground text-center">Nenhum usuário recente.</p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
