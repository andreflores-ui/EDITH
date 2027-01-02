# JARVIS

Na tela de abertura, digite o código `00` para entrar no JARVIS. É um bloqueio visual público, não uma senha segura. Se já houver memórias protegidas pela senha antiga neste navegador, informe também a senha anterior uma vez para migrar os dados. Se não souber a senha antiga, escolha **Apagar memórias antigas e entrar** e confirme a exclusão do perfil local (memórias, conversas, tarefas e preferências). O site e suas funções permanecem intactos. O endereço com `?reiniciar=1` também permite entrar diretamente com o código 00 e confirmar a limpeza, sem pedir a senha anterior. O primeiro resumo falado e exibido informa a hora do aparelho, o clima da cidade configurada, se há tarefas na agenda e o estado da conexão à IA externa após a tentativa de reconexão.

1. Diga ou digite **configurações** e abra **Clima**. Digite sua cidade, toque em **Buscar cidade** e selecione o resultado. A previsão usa [Open-Meteo](https://open-meteo.com/).
2. Para falar, toque no microfone. Para digitar, toque no teclado. Experimente “papai chegou”, “anotar estudar às 17 horas”, “lembre que gosto de astronomia” e “minhas memórias”.
3. Para conversar sem conta, abra **Ativar IA no aparelho** no Wi-Fi. A opção padrão SmolLM2 360M baixa cerca de 365 MB de pesos (mais o motor e tokenizador), mas é limitada em português. Llama 3.2 1B baixa cerca de 1,7 GB; 3B baixa cerca de 3,4 GB de pesos e exige mais memória RAM. Se já baixou, selecione o modelo e use **Reutilizar modelo baixado (sem baixar pesos)**. A execução pode usar CPU ou GPU; no modo automático, se a inicialização ou o teste da GPU falhar, o JARVIS tenta a CPU usando apenas os pesos em cache. A opção de armazenamento mostra o total estimado do site, não apaga arquivos. Consultas não baixam pesos ausentes automaticamente. O progresso exibe bytes reais de todos os arquivos, inclusive pesos externos, e separa download, inicialização e teste de inferência. Cancele a qualquer momento. Um download sem avanço por dois minutos é encerrado com diagnóstico. O navegador pode perder o cache ao fechar uma sessão no modo visitante. Cálculos aritméticos e modelos de planilha locais funcionam sem baixar um modelo. A [voz](VOZ.md) tem download próprio.

Por privacidade, escolha a cidade no aparelho. Apenas o nome pesquisado e as coordenadas da cidade são usados para a busca e previsão. A agenda é uma lista de tarefas própria, sem sincronização com outros calendários.

## Central de Operações

Após o acesso, a central mostra o relógio do aparelho, clima da cidade configurada, agenda, memórias e estado da IA. Toque em um cartão para consultar os dados ou abrir as configurações. O núcleo holográfico continua reagindo à voz; o fabricador foi removido da interface.

## Vídeos

Diga **Jarvis, vamos criar vídeos** para abrir o estúdio. Revise ou cole a história e toque em **Criar vídeo**. Aguarde com a página visível e baixe o resultado antes de fechar.

## Memória

O navegador guarda o perfil, as tarefas, as notas explícitas e até 40 trocas de conversa neste endereço. Limpar dados do site, mudar de domínio ou usar uma aba privada pode fazer a memória desaparecer. Os dados do perfil ficam criptografados neste navegador, mas qualquer pessoa que conheça o código público `00` pode acessá-los; não guarde dados confidenciais. Bloqueie pelo botão de energia antes de deixar o aparelho. A senha é a mesma em todos os dispositivos, mas o conteúdo local não é sincronizado. O código do site é público e o bloqueio é local. Evite salvar segredos. Para apagar, use os controles no menu.

As respostas de IA usam o nome, até 12 notas recentes abreviadas e as últimas seis perguntas e respostas, com limite de tamanho. A troca de modelo preserva esse contexto. Não há importação de conversas do ChatGPT.

## IA externa no GitHub Pages

Em **Configurações**, abra **Inteligência artificial** e escolha **Conectar IA externa** e depois **Entrar no Puter**. O JARVIS tenta reutilizar a sessão válida do Puter neste navegador. Use **Desconectar IA externa** para desativar a reconexão. A senha não é armazenada pelo JARVIS. Se a sessão expirar, entre novamente. A seleção aceita variantes `:free` e serviços com preços de entrada, saída e demais cobranças declarados como zero, sem aceitar preços desconhecidos. Use **Testar Puter** para validar a sessão com uma consulta curta. O catálogo de modelos é reutilizado por cinco minutos e o último modelo gratuito que respondeu é priorizado. O JARVIS tenta no máximo dois modelos por consulta, com 25 segundos para iniciar a resposta, 15 segundos de inatividade durante o streaming e até 65 segundos por tentativa. A opção de fallback interno do Puter é desativada para manter a seleção gratuita. A consulta usa resposta normalizada e o identificador exato do modelo; se a configuração de streaming for rejeitada antes do início, tenta o mesmo modelo no modo convencional. A resposta de conversa aparece aos poucos sem esperar a voz; é possível cancelar a consulta. Se o serviço interromper uma resposta parcial, ela é preservada, sem repetir a consulta em outro modelo. O tempo real depende do provedor. Ative também a IA no aparelho para continuar quando as cotas acabarem. Não é preciso comprar créditos.

O texto das perguntas, nome, notas e contexto recente podem ser compartilhados com o Puter e os provedores escolhidos. Para evitar o envio, fique no modo local.

## Servidor opcional

O site estático funciona por HTTPS, inclusive no GitHub Pages, em navegadores modernos. A troca entre APIs externas requer um servidor que execute `api/chat.mjs`. O modo local funciona separadamente.

Para um administrador elegível, importe o repositório pela Vercel como projeto sem framework, na raiz. Configure as variáveis privadas do servidor e publique de novo.

- `JARVIS_ACCESS` é uma senha exclusiva e aleatória de pelo menos 24 caracteres para o servidor opcional do JARVIS (não use `00`). A variável anterior continua aceita para instalações existentes.
- `GROQ_FREE_KEY` é opcional e deve ser de uma conta Groq no plano gratuito. Não use uma chave paga. O servidor não verifica o plano.
- `OPENROUTER_API_KEY` é opcional. As requisições usam somente `openrouter/free`, com preço máximo de entrada e saída zero.

Verifique as condições de idade e utilização dos provedores. Não coloque chaves no GitHub nem no navegador. O administrador deve configurar as duas APIs para usar a troca entre elas. No painel, em **Servidor de IA opcional**, use apenas a senha privada do servidor, diferente de `00`. Ela vale até fechar ou recarregar a aba.

Se a Groq atingir o limite, o servidor tenta o OpenRouter e respeita o tempo de espera indicado pelo serviço na mesma instância. Se ambos estiverem indisponíveis, o aparelho assume quando a IA local estiver habilitada. As conversas e o contexto podem ser transmitidos a ambos os provedores nesse modo. Desconecte o servidor para usar só o modelo local.

## Verificação

Execute `node tests/check.mjs` com Node 22 ou superior para validar os fluxos com serviços simulados.

## Planilhas Excel

Diga “Jarvis, crie uma planilha de notas” ou “Jarvis, faça uma planilha de controle financeiro com receitas, despesas, saldo mensal e gráficos”. O comando por voz ou texto abre o acompanhamento da criação, solicita a planilha estruturada à IA conectada, valida os dados e gera o Excel (.xlsx) automaticamente. O download é solicitado ao navegador quando pronto; se o navegador bloquear, o botão Baixar Excel continua disponível. Os gráficos de colunas, linhas ou pizza ficam incorporados ao arquivo, assim como fórmulas suportadas e formatação monetária/percentual. Revise dados e fórmulas. Sem IA, os modelos locais de notas, orçamento (inclusive mensal), estoque ou tarefas são gerados com campos vazios para os dados ausentes; solicitações específicas que não cabem nos modelos precisam de IA. O JARVIS identifica explicitamente quando usou um modelo local, não a IA. Para ajustes manuais, abra Opções e edição da planilha.

### Geração avançada de planilhas

O arquivo pode conter até oito abas, gráficos por aba, fórmulas entre abas existentes, cabeçalhos destacados, filtros, moeda e porcentagens. O editor mostra uma prévia de cada aba. Na geração com IA, uma resposta inválida ou incompleta não é baixada; o roteador tenta mais um modelo gratuito antes de informar a falha. Sem IA externa, o gerador local especializado cria controles mensais com lançamento e resumo vinculado, notas com quantidade de alunos e avaliações solicitada, estoque e vendas com totais. Dados não explicitamente reconhecidos não são inventados. Os modelos locais não interpretam qualquer pedido livre.

## OpenRouter, alternativa ao Puter

Abra **Configurações → Inteligência artificial → Conectar OpenRouter gratuito**. Autorize no site do OpenRouter e volte ao JARVIS (código 00). A autorização usa OAuth PKCE com verificador temporário e a chave permanece apenas na memória desta aba. Não é necessário colar uma chave no GitHub; ao recarregar, será necessário autorizar de novo. O JARVIS envia apenas solicitações ao roteador `openrouter/free`, com limites máximos de preço zero por entrada e saída; não solicita compra de créditos. O OpenRouter impõe cotas e pode falhar. O cartão Sistema distingue autorização de uma resposta efetivamente recebida. O botão **Testar OpenRouter** envia uma pergunta curta exclusivamente a esse serviço. Se houver uma sessão Puter autorizada, ela continua disponível como alternativa.

## JARVIS Desktop (Windows)

A versão desktop usa o mesmo painel e código 00, mas o Llama 3.2 1B é executado pelo Ollama nativo, com armazenamento permanente fora do cache do Chrome. Extraia a distribuição e abra **INICIAR JARVIS.bat**. O iniciador detecta uma instalação existente do Ollama, prepara o Node.js LTS 22 oficial (com verificação SHA-256) e baixa o modelo apenas se ele ainda não estiver registrado no Ollama. O instalador oficial, se necessário, é autorizado pelo usuário e tem assinatura verificada antes de executar. O ZIP não contém os pesos nem os binários de terceiros; a primeira instalação requer internet e espaço livre. Não exige assinatura de IA.

O servidor escuta somente em `127.0.0.1:17892`, rejeita origens externas e permite apenas consultas ao identificador local fixo `llama3.2:1b`. Conversas e geração de planilhas usam este modelo por padrão, sem enviar dados a provedores externos automaticamente; a análise de imagens ainda exige uma conexão externa explícita. O perfil desktop é separado do perfil do site, que permanece intacto. Os recursos de clima e algumas vozes precisam de internet. O modelo 1B é limitado: valide o conteúdo de planilhas e respostas. Windows 10 22H2 ou superior em 64 bits; mantenha a janela do iniciador aberta. Documentação no arquivo **LEIA-ME WINDOWS.txt**. Testes: `node tests/desktop.mjs`.

### Instalação em um clique e atualizações

A distribuição `Instalar_JARVIS.cmd` é um instalador autocontido: prepara a pasta `%LOCALAPPDATA%\JARVIS`, registra atalhos no menu Iniciar e na área de trabalho, tenta compilar um pequeno iniciador Windows com ícone próprio e abre o JARVIS. O usuário confirma a instalação inicial do Ollama e dos pesos quando necessários. Para fixar o iniciador, pesquise JARVIS no menu Iniciar e escolha **Fixar na barra de tarefas** (o Windows exige uma ação do usuário). O iniciador estável verifica a versão do repositório GitHub na abertura e baixa apenas arquivos alterados da lista permitida, conferindo o SHA do blob. Se a internet estiver indisponível ou a atualização falhar, mantém a versão anterior. A IA e o armazenamento do perfil não são alterados. A atualização é de código do repositório autorizado; o instalador não altera políticas globais do Windows ou o registro da barra de tarefas. Construa o instalador a partir do código com `python desktop/build-installer.py`; valide o atualizador com `node tests/update.mjs`.
