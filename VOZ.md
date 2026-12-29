# Voz Jarvis em português

[Ouvir o modelo no Fish Audio](https://fish.audio/pt/m/a5b93aeddcc948c19ea04f0afe9d178c/)

Para ativar, hospede esta branch na Vercel com a pasta raiz do projeto e a função Node em api/voz.mjs. GitHub Pages sozinho só oferece a voz local.

Defina dois segredos nas variáveis de ambiente do servidor e faça um novo deploy.

- FISH_API_KEY — chave de síntese do Fish Audio com crédito disponível.
- EDITH_ACCESS — senha aleatória exclusiva de pelo menos 24 caracteres, diferente da chave do Fish Audio. Gere em um gerenciador de senhas.

Abra o site por HTTPS, entre no painel, digite somente a senha EDITH_ACCESS e toque em Testar e usar Jarvis. A senha fica na memória da aba. Para desconectar, selecione Usar voz do aparelho ou recarregue a página. Nunca envie chaves pelo chat nem as salve no GitHub.

A síntese envia o texto das respostas, inclusive tarefas lidas, ao Fish Audio e pode gerar custos. Restrinja o acesso ao site e configure limites de uso no provedor. Respostas com mais de 800 caracteres usam a voz local.
