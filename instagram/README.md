# Instagram do JARVIS

Este servidor atende um perfil profissional e publica uma foto JPEG com legenda no feed. Não lê mensagens nem comentários.

1. Em [Meta for Developers](https://developers.facebook.com/apps/), configure o Instagram com Instagram Login para o perfil profissional. Autorize apenas instagram_business_basic e instagram_business_content_publish. Na configuração da API do Instagram, adicione a conta, aceite o convite de teste se necessário e gere o token do perfil. Use uma conta com função no aplicativo em desenvolvimento.
2. [Configurar o servidor Cloudflare](https://deploy.workers.cloudflare.com/?url=https://github.com/andreflores-ui/EDITH/tree/main/instagram). Configure os segredos IG_TOKEN com o token da Meta, IG_ACCESS com uma chave aleatória exclusiva de pelo menos 32 caracteres gerada no gerenciador de senhas e IG_VERSION com a versão indicada no app da Meta, por exemplo v24.0. Nunca envie esses valores para o GitHub ou o chat. Renove o token na Meta e atualize o segredo quando expirar.
3. No JARVIS, abra o menu e escolha Instagram · Criar publicação. Em Conectar servidor do Instagram, informe o endereço HTTPS workers.dev da sua implantação e a chave IG_ACCESS. Confira o perfil antes de confirmar. Não coloque o token ou a senha do Instagram no JARVIS.
4. Diga “Jarvis, crie uma publicação sobre Natal”. A IA configurada recebe o tema. Edite a legenda, a arte e a foto. A prévia é recortada em 4 por 5. A chave do servidor fica na sessão, e quem a possuir poderá publicar. Bloqueie o JARVIS ao terminar.

Após confirmação, a Meta recebe um link público aleatório para a imagem. O servidor tenta removê-la ao terminar e limita o acesso a cinco minutos. Em caso de falha, consulte o feed antes de repetir. Para suspender o acesso, revogue a autorização na Meta e troque a chave no servidor.
