
"use client";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { db, storage } from "@/lib/firebase";
import { collection, addDoc, query, where, getDocs, serverTimestamp, doc, updateDoc } from "firebase/firestore";
import { ref as storageRef, uploadBytes, getDownloadURL } from "firebase/storage";
import { useToast } from "@/hooks/use-toast";
import { useState, useRef } from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Camera, User } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";

export default function RegisterPage() {
  const router = useRouter();
  const { toast } = useToast();
  const { login } = useAuth();
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isRegistering, setIsRegistering] = useState(false);
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleAvatarChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setAvatarFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setAvatarPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleUsernameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, '');
    setUsername(value);
  }

  const handleRegister = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!name.trim() || !username.trim() || !email.trim() || !password.trim()) {
           toast({
            variant: "destructive",
            title: "Campos obrigatórios",
            description: "Por favor, preencha todos os campos.",
        });
        return;
      }
      setIsRegistering(true);
      
      try {
        const usersRef = collection(db, "users");

        // Verificar se o email já existe
        const emailQuery = query(usersRef, where("email", "==", email));
        const emailSnapshot = await getDocs(emailQuery);

        if (!emailSnapshot.empty) {
            toast({
                variant: "destructive",
                title: "Erro no Cadastro",
                description: "Este endereço de e-mail já está em uso.",
            });
            setIsRegistering(false);
            return;
        }

        // Verificar se o nome de usuário já existe
        const usernameQuery = query(usersRef, where("username", "==", username));
        const usernameSnapshot = await getDocs(usernameQuery);

        if (!usernameSnapshot.empty) {
            toast({
                variant: "destructive",
                title: "Erro no Cadastro",
                description: "Este nome de usuário já está em uso. Por favor, escolha outro.",
            });
            setIsRegistering(false);
            return;
        }

        const adminEmails = ["admin@exemplo.com", "gabrielmaiaads1@gmail.com", "lohansantosborges@gmail.com"];
        const userRole = adminEmails.includes(email.toLowerCase()) ? "Admin" : "Usuário";

        // Criar novo usuário no Firestore 
        const newUserDoc = await addDoc(usersRef, {
            name: name.trim(),
            username: username.trim(),
            email: email.trim(),
            password: password, // AVISO: Armazenando senha em texto simples
            role: userRole,
            status: "Ativo",
            createdAt: serverTimestamp(),
            bio: "Bem-vindo(a) ao meu perfil!",
            avatarUrl: null,
            likedPosts: [],
            savedPosts: [],
            enrolledCourses: [],
        });
        
        // Fazer upload do avatar se um arquivo foi selecionado
        if (avatarFile) {
            const filePath = `avatars/${newUserDoc.id}/${avatarFile.name}`;
            const fileRef = storageRef(storage, filePath);
            const snapshot = await uploadBytes(fileRef, avatarFile);
            const avatarUrl = await getDownloadURL(snapshot.ref);

            // Atualizar o documento do usuário com a URL do avatar
            await updateDoc(doc(db, "users", newUserDoc.id), { avatarUrl });
        }


        login(newUserDoc.id);
        
        toast({
            title: "Bem-vindo(a)!",
            description: "Sua conta foi criada com sucesso.",
        });
        
        router.push("/");

      } catch (error: any) {
        console.error("Error during registration:", error);
        toast({
            variant: "destructive",
            title: "Erro no Cadastro",
            description: "Ocorreu um erro inesperado. Tente novamente.",
        });
      } finally {
        setIsRegistering(false);
      }
  }

  return (
    <Card className="w-full max-w-sm rounded-2xl">
      <CardHeader className="text-center space-y-2">
        { /* eslint-disable-next-line @next/next/no-img-element */ }
        <img src="https://i.postimg.cc/qRMw2F8T/logo-escura.png" alt="Fluxo de Pagina Logo" className="w-12 h-12 mx-auto text-primary" />
        <CardTitle className="text-2xl font-bold">Crie sua Conta</CardTitle>
        <CardDescription>
          Junte-se à comunidade Fluxo de Pagina hoje mesmo.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleRegister} className="space-y-4">
          <div className="flex justify-center">
            <div className="relative group">
              <Avatar className="h-24 w-24">
                <AvatarImage src={avatarPreview || undefined} alt="Avatar" />
                <AvatarFallback>
                  <User className="h-12 w-12 text-muted-foreground" />
                </AvatarFallback>
              </Avatar>
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleAvatarChange}
                className="hidden"
                accept="image/png, image/jpeg"
                disabled={isRegistering}
              />
              <Button
                type="button"
                variant="outline"
                size="icon"
                onClick={() => fileInputRef.current?.click()}
                className="absolute bottom-0 right-0 rounded-full h-8 w-8 group-hover:bg-primary group-hover:text-primary-foreground"
                disabled={isRegistering}
              >
                <Camera className="h-4 w-4" />
              </Button>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="name">Nome Completo</Label>
            <Input id="name" placeholder="Seu nome completo" required value={name} onChange={(e) => setName(e.target.value)} disabled={isRegistering} />
          </div>
           <div className="space-y-2">
            <Label htmlFor="username">Nome de Usuário</Label>
            <div className="relative">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-muted-foreground">@</span>
                <Input 
                    id="username" 
                    placeholder="seunome" 
                    required 
                    value={username} 
                    onChange={handleUsernameChange} 
                    disabled={isRegistering} 
                    className="pl-7"
                />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input id="email" type="email" placeholder="m@exemplo.com" required value={email} onChange={(e) => setEmail(e.target.value)} disabled={isRegistering} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="password">Senha</Label>
            <Input id="password" type="password" placeholder="Mínimo de 6 caracteres" required value={password} onChange={(e) => setPassword(e.target.value)} disabled={isRegistering} />
          </div>
          <Button type="submit" className="w-full" disabled={isRegistering}>
            {isRegistering ? "Criando conta..." : "Cadastrar"}
          </Button>
        </form>
      </CardContent>
       <CardFooter className="text-center text-sm text-muted-foreground block">
          Já tem uma conta?{' '}
          <Link href="/entrar" className="underline hover:text-primary">
              Entrar
          </Link>
      </CardFooter>
    </Card>
  );
}
