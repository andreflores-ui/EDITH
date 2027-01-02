# Voz do JARVIS

## Aplicativo Windows

A voz usa Piper nativo com o modelo masculino brasileiro Faber. O iniciador instala automaticamente cerca de 86 MB uma única vez em `%LOCALAPPDATA%\JARVIS\voice-v1`, fora do cache do navegador e dos modelos do Ollama. Depois, a fala funciona offline, sem conta, chave ou créditos. Não é uma cópia da voz de um ator: é um timbre original com interpretação firme, calma, mais rápida e pausas curtas. O ritmo base usa escala de duração 0,89 e pausa entre frases de 0,13 s; o tom escolhido modifica levemente a reprodução. A saudação é preparada como áudio completo e respostas longas têm trechos preparados durante a leitura; se o motor falhar, a voz instalada no Windows é usada. O desempenho real depende da CPU.

## Site no navegador

Abra a prévia por HTTPS em um navegador atualizado, toque no menu e escolha **Testar voz**. A primeira execução baixa a voz [Faber](https://huggingface.co/rhasspy/piper-voices/tree/main/pt/pt_BR/faber/medium) e os componentes de síntese. Use Wi-Fi. O navegador pode guardar o modelo para as próximas sessões.

O modo Automático prioriza vozes masculinas brasileiras naturais de alta qualidade instaladas no dispositivo, sem Google. Caso contrário, usa Piper no aparelho, sem conta ou chave. Se preferir, escolha Faber nas configurações. As respostas são lidas por inteiro, sem resumo automático. O primeiro trecho começa assim que estiver pronto, e os demais são sintetizados em sequência; na voz nativa, a leitura também é dividida em pequenos trechos para evitar o limite do navegador. A qualidade e velocidade dependem do aparelho. A disponibilidade do reconhecimento pelo microfone depende do navegador e pode envolver o serviço de reconhecimento do sistema. Se a síntese falhar, o JARVIS procura uma voz masculina brasileira instalada, excluindo as identificadas como Google. Se não encontrar uma voz masculina, tenta outra voz brasileira instalada; se não houver, mantém a resposta em texto.

Dependências do navegador: @mintplex-labs/piper-tts-web 1.0.3, ONNX Runtime Web 1.18.0, WebAssembly e Web Audio.

O núcleo da Central de Operações acompanha a intensidade do áudio gerado localmente via Web Audio. Em vozes nativas, reage a eventos de palavras quando disponíveis; na escuta, reage aos eventos de reconhecimento, sem pedir uma segunda captura de microfone. Os anéis giram com animações CSS independentes e o áudio modifica somente a escala e a luminosidade do núcleo. Em repouso não há redesenho do canvas nem medição de áudio. O navegador respeita a preferência por movimento reduzido. O acesso é exclusivamente pelo código digitado; o microfone permanece disponível após entrar.
