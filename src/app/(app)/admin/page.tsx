
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { BookOpen, MessageSquare, Users } from "lucide-react";
import { PlaceHolderImages } from "@/lib/placeholder-images";
import { NewUsersChart } from "./new-users-chart";
import { db } from "@/lib/firebase";
import { collection, getCountFromServer } from "firebase/firestore";

const recentUsers = [
    { id: 1, name: "Ana Silva", email: "ana.silva@example.com", avatarId: "avatar1" },
    { id: 2, name: "Carlos Souza", email: "carlos.souza@example.com", avatarId: "avatar2" },
    { id: 3, name: "Beatriz Costa", email: "beatriz.costa@example.com", avatarId: "user-avatar-40" },
];

async function getUserCount() {
  try {
    const usersCollection = collection(db, "users");
    const snapshot = await getCountFromServer(usersCollection);
    return snapshot.data().count;
  } catch (error) {
    // This can happen if the collection 'users' doesn't exist yet,
    // or if Firestore permissions are not set up correctly.
    console.error("Error fetching user count (likely collection not found):", error);
    return 0;
  }
}

export default async function AdminDashboardPage() {
  const totalUsers = await getUserCount();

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
            <div className="text-2xl font-bold">28</div>
            <p className="text-xs text-muted-foreground">
              +2 cursos adicionados este mês
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total de Postagens</CardTitle>
            <MessageSquare className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">1,572</div>
            <p className="text-xs text-muted-foreground">
              +150 novas postagens esta semana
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
            <NewUsersChart />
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
                      <AvatarFallback>{user.name.charAt(0)}</AvatarFallback>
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
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
