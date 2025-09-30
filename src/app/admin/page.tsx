
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { BookOpen, MessageSquare, Users } from "lucide-react";
import { NewUsersChart } from "./new-users-chart";
import { db } from "@/lib/firebase";
import { collection, getDocs, getCountFromServer, query, orderBy, limit, where, Timestamp } from "firebase/firestore";
import { subMonths, format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { cn } from "@/lib/utils";

async function getAdminDashboardData() {
  try {
    const usersCollection = collection(db, "users");
    const coursesCollection = collection(db, "courses");
    const postsCollection = collection(db, "posts");

    const usersCountSnapshot = await getCountFromServer(usersCollection);
    const coursesCountSnapshot = await getCountFromServer(query(coursesCollection, where("status", "==", "Publicado")));
    const postsCountSnapshot = await getCountFromServer(postsCollection);
    
    const totalUsers = usersCountSnapshot.data().count;
    const totalCourses = coursesCountSnapshot.data().count;
    const totalPosts = postsCountSnapshot.data().count;

    const recentUsersQuery = query(usersCollection, orderBy("createdAt", "desc"), limit(5));
    const recentUsersSnapshot = await getDocs(recentUsersQuery);
    const recentUsers = recentUsersSnapshot.docs.map(doc => {
        const data = doc.data();
        const createdAt = data.createdAt;
        // Handle both ISO string and Firestore Timestamp
        const date = createdAt?.toDate ? createdAt.toDate() : (typeof createdAt === 'string' ? new Date(createdAt) : new Date());
        return {
            id: doc.id,
            name: data.name,
            email: data.email,
            avatarUrl: data.avatarUrl,
            createdAt: date,
        };
    });

    // Fetch all users to process chart data
    const allUsersSnapshot = await getDocs(query(usersCollection, orderBy("createdAt", "asc")));
    const allUsers = allUsersSnapshot.docs.map(doc => {
        const data = doc.data();
        const createdAt = data.createdAt;
        // Handle both ISO string and Firestore Timestamp
        const date = createdAt?.toDate ? createdAt.toDate() : (typeof createdAt === 'string' ? new Date(createdAt) : new Date());
        return { createdAt: date };
    });

    // Generate real chart data for the last 6 months
    const chartData = Array.from({ length: 6 }).map((_, i) => {
        const date = subMonths(new Date(), 5 - i);
        const monthName = format(date, 'MMM', { locale: ptBR });
        const monthKey = format(date, 'yyyy-MM');
        
        return {
            month: monthName.charAt(0).toUpperCase() + monthName.slice(1).replace('.', ''),
            newUsers: 0,
            monthKey: monthKey,
        };
    });

    const monthlyCounts: { [key: string]: number } = {};

    allUsers.forEach(user => {
      if(user.createdAt && !isNaN(user.createdAt.getTime())) {
        const monthKey = format(user.createdAt, 'yyyy-MM');
        if (monthlyCounts[monthKey]) {
            monthlyCounts[monthKey]++;
        } else {
            monthlyCounts[monthKey] = 1;
        }
      }
    });

    chartData.forEach(data => {
        if(monthlyCounts[data.monthKey]) {
            data.newUsers = monthlyCounts[data.monthKey];
        }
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
            error: "Permissão negada. Verifique as regras de segurança do Firestore para garantir que os administradores tenham permissão para ler as coleções 'users', 'courses' e 'posts'." 
        };
    }
     if (error instanceof Error && 'code' in error && (error as any).code === 'failed-precondition') {
        return { 
            totalUsers: 0, 
            totalCourses: 0,
            totalPosts: 0,
            recentUsers: [],
            chartData: [],
            error: "A consulta requer um índice que não existe. Por favor, crie o índice necessário no console do Firebase, conforme indicado na mensagem de erro no console do navegador." 
        };
    }
    return { totalUsers: 0, totalCourses: 0, totalPosts: 0, recentUsers: [], chartData: [], error: "Falha ao buscar dados. Verifique o console para mais detalhes." };
  }
}

export default async function AdminDashboardPage() {
  const { totalUsers, totalCourses, totalPosts, recentUsers, chartData, error } = await getAdminDashboardData();

  if (error && totalUsers === 0 && totalCourses === 0 && totalPosts === 0) {
    return (
        <div className="flex items-center justify-center h-full">
            <Card className="w-full max-w-lg bg-destructive/10 border-destructive/30">
                <CardHeader>
                    <CardTitle className="text-destructive">Erro de Acesso ao Banco de Dados</CardTitle>
                    <CardDescription className="text-destructive/90">Não foi possível carregar os dados do painel.</CardDescription>
                </CardHeader>
                <CardContent>
                    <p className="text-sm font-semibold">Causa Provável:</p>
                    <p className="text-sm text-destructive/90">{error}</p>
                    <p className="text-sm font-semibold mt-4">Solução:</p>
                    <p className="text-sm text-destructive/90">
                        Por favor, verifique se as regras de segurança do seu Firestore permitem que um administrador autenticado leia as coleções 'users', 'courses' e 'posts', ou se algum índice composto precisa ser criado.
                    </p>
                </CardContent>
            </Card>
        </div>
    )
  }


  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">Painel do Administrador</h1>
      
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Card className="rounded-2xl">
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
        <Card className="rounded-2xl">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Cursos Publicados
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
        <Card className="rounded-2xl">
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

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2 rounded-2xl">
          <CardHeader>
            <CardTitle>Novos Usuários</CardTitle>
            <CardDescription>Gráfico de novos usuários nos últimos 6 meses.</CardDescription>
          </CardHeader>
          <CardContent className="pl-2">
            <NewUsersChart data={chartData} />
          </CardContent>
        </Card>
        
        <Card className="lg:col-span-1 rounded-2xl">
          <CardHeader>
            <CardTitle>Inscrições Recentes</CardTitle>
            <CardDescription>
              Os usuários mais recentes que se juntaram à plataforma.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {recentUsers.map(user => {
                const formattedDate = format(user.createdAt, "HH:mm dd/MM", { locale: ptBR });
                return (
                  <div key={user.id} className="flex items-center gap-4">
                    <Avatar className="h-9 w-9 flex-shrink-0">
                      <AvatarImage src={user.avatarUrl} alt={user.name} />
                      <AvatarFallback>{user.name ? user.name.charAt(0) : 'U'}</AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium leading-none truncate">{user.name}</p>
                      <p className="text-sm text-muted-foreground truncate">
                        {user.email}
                      </p>
                    </div>
                    <div className="flex-shrink-0 ml-auto text-right">
                       <p className="text-sm font-medium whitespace-nowrap text-muted-foreground">{formattedDate}</p>
                    </div>
                  </div>
                );
              })}
               {recentUsers.length === 0 && !error && (
                  <p className="text-sm text-muted-foreground text-center py-4">Nenhum usuário recente.</p>
              )}
               {error && recentUsers.length === 0 && (
                  <p className="text-sm text-destructive text-center py-4">Não foi possível carregar usuários recentes.</p>
               )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

    