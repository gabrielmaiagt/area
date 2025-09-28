
import "dotenv/config";

const API_ENDPOINT = "http://127.0.0.1:9002/api/create-user";

const usersToCreate = [
  { email: "admin@exemplo.com", name: "Admin User" },
  { email: "usuario@exemplo.com", name: "Regular User" },
  { email: "jane.doe@exemplo.com", name: "Jane Doe" },
  { email: "john.smith@exemplo.com", name: "John Smith" },
];

async function seedUsers() {
  const apiSecret = process.env.API_SECRET_KEY;

  if (!apiSecret) {
    console.error("API_SECRET_KEY não encontrada no seu arquivo .env.local");
    console.error("Por favor, adicione a chave secreta para continuar.");
    return;
  }

  console.log("Iniciando o processo de criação de usuários...");

  for (const user of usersToCreate) {
    console.log(`- Tentando criar o usuário: ${user.email}`);
    try {
      const response = await fetch(`${API_ENDPOINT}?secret=${apiSecret}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email: user.email, name: user.name }),
      });

      const data = await response.json();

      if (response.ok) {
        console.log(`  - SUCESSO: Usuário ${user.email} criado com UID: ${data.uid}`);
        console.log(`  - Senha padrão: 123456`);
      } else {
        if (response.status === 409) {
          console.warn(`  - AVISO: Usuário ${user.email} já existe. Pulando.`);
        } else {
          console.error(`  - ERRO ${response.status}: Falha ao criar ${user.email}. Mensagem: ${data.message}`);
        }
      }
    } catch (error) {
      console.error(`  - ERRO CRÍTICO: Falha na requisição para criar ${user.email}.`, error);
      console.error("  - Verifique se o servidor de desenvolvimento (npm run dev) está rodando na porta 9002.");
    }
     // Adiciona um pequeno delay para não sobrecarregar
    await new Promise(resolve => setTimeout(resolve, 500));
  }
  
  console.log("\nProcesso de criação de usuários finalizado.");
}

seedUsers();
