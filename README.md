# JARVIS

Na tela de abertura, toque em **Ativar por toque**. O primeiro resumo usa o relógio do aparelho e a agenda do JARVIS.

1. Abra **☰**. Em **Meu resumo**, escreva como quer ser chamado. Digite sua cidade, toque em **Buscar cidade** e selecione o resultado. A previsão usa [Open-Meteo](https://open-meteo.com/).
2. Para falar, toque no microfone. Para digitar, toque no teclado. Experimente “papai chegou”, “anotar estudar às 17 horas”, “lembre que gosto de astronomia” e “minhas memórias”.
3. Para conversar sem conta, use **Ativar IA no aparelho** no Wi-Fi. O Qwen 2.5 de 0,5 bilhão de parâmetros baixa cerca de 512 MB mais o programa de execução e exige memória livre. O modelo é pequeno, pode errar e pode levar tempo para responder. A [voz](VOZ.md) tem download próprio.

Por privacidade, escolha a cidade no aparelho. Apenas o nome pesquisado e as coordenadas da cidade são usados para a busca e previsão. A agenda é uma lista de tarefas própria, sem sincronização com outros calendários.

## Memória

O navegador guarda o perfil, as tarefas, as notas explícitas e até 40 trocas de conversa neste endereço. Limpar dados do site, mudar de domínio ou usar uma aba privada pode fazer a memória desaparecer. Qualquer pessoa com acesso ao mesmo perfil do navegador pode ler as notas. Evite salvar segredos. Para apagar, use os controles no menu.

As respostas de IA usam o nome, até 12 notas recentes abreviadas e as últimas seis perguntas e respostas, com limite de tamanho. A troca de modelo preserva esse contexto. Não há importação de conversas do ChatGPT.

## IA externa no GitHub Pages

No menu, escolha **Conectar IA externa** e depois **Entrar no Puter**. O JARVIS tenta reutilizar a sessão válida do Puter neste navegador. Use **Desconectar IA externa** para desativar a reconexão. A senha não é armazenada pelo JARVIS. Se a sessão expirar, entre novamente. Apenas modelos marcados com `:free` entram na seleção. O JARVIS tenta até três por pergunta quando há falhas temporárias. Ative também a IA no aparelho para continuar quando as cotas acabarem. Não é preciso comprar créditos.

O texto das perguntas, nome, notas e contexto recente podem ser compartilhados com o Puter e os provedores escolhidos. Para evitar o envio, fique no modo local.

## Servidor opcional

O site estático funciona por HTTPS, inclusive no GitHub Pages, em navegadores modernos. A troca entre APIs externas requer um servidor que execute `api/chat.mjs`. O modo local funciona separadamente.

Para um administrador elegível, importe o repositório pela Vercel como projeto sem framework, na raiz. Configure as variáveis privadas do servidor e publique de novo.

- `EDITH_ACCESS` é uma senha exclusiva e aleatória de pelo menos 24 caracteres para o painel do JARVIS.
- `GROQ_FREE_KEY` é opcional e deve ser de uma conta Groq no plano gratuito. Não use uma chave paga. O servidor não verifica o plano.
- `OPENROUTER_API_KEY` é opcional. As requisições usam somente `openrouter/free`, com preço máximo de entrada e saída zero.

Verifique as condições de idade e utilização dos provedores. Não coloque chaves no GitHub nem no navegador. O administrador deve configurar as duas APIs para usar a troca entre elas. No painel, em **Servidor de IA opcional**, use apenas a senha JARVIS. Ela vale até fechar ou recarregar a aba.

Se a Groq atingir o limite, o servidor tenta o OpenRouter e respeita o tempo de espera indicado pelo serviço na mesma instância. Se ambos estiverem indisponíveis, o aparelho assume quando a IA local estiver habilitada. As conversas e o contexto podem ser transmitidos a ambos os provedores nesse modo. Desconecte o servidor para usar só o modelo local.

## Verificação

Execute `node tests/check.mjs` com Node 22 ou superior para validar os fluxos com serviços simulados.
